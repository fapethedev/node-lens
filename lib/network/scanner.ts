import { execFile } from "node:child_process"
import { promisify } from "node:util"
import fs from "node:fs"
import { getWifiStatus } from "./wifi"
import { lookupVendor } from "./oui"
import { resolveHostname } from "./dns"
import { upsertDiscoveredDevice, recordScanSession, DeviceRecord } from "../db"

const execFileAsync = promisify(execFile)

export interface ScanProgressEvent {
  stage: "init" | "sweeping" | "resolving" | "completed" | "error"
  percent: number
  message: string
  device?: DeviceRecord
  isNew?: boolean
}

/**
 * Calcule la liste des IPs d'un sous-réseau IPv4 /24
 */
function generateIpRange(baseIp: string, prefixLen: number = 24): string[] {
  const parts = baseIp.split(".").map(Number)
  if (parts.length !== 4 || parts.some(isNaN)) return []

  // Pour les sous-réseaux /24 (le cas le plus courant en Wi-Fi)
  if (prefixLen >= 24) {
    const ips: string[] = []
    const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`
    for (let i = 1; i <= 254; i++) {
      ips.push(`${prefix}.${i}`)
    }
    return ips
  }

  // Pour d'autres tailles, limitons à un bloc /24 autour de l'IP hôte pour rester rapide
  const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`
  const ips: string[] = []
  for (let i = 1; i <= 254; i++) {
    ips.push(`${prefix}.${i}`)
  }
  return ips
}

/**
 * Vérifie si nmap est disponible
 */
async function hasNmap(): Promise<boolean> {
  try {
    await execFileAsync("/usr/bin/which", ["nmap"])
    return true
  } catch {
    return false
  }
}

/**
 * Ping rapide d'une adresse IP pour forcer l'enregistrement ARP
 */
async function pingHost(ip: string, timeoutSec: number = 1): Promise<boolean> {
  try {
    await execFileAsync("/usr/bin/ping", [
      "-c",
      "1",
      "-W",
      String(timeoutSec),
      ip,
    ])
    return true
  } catch {
    return false
  }
}

/**
 * Lit la table des voisins ARP via `ip -j neigh`
 */
async function getNeighborEntries(
  iface?: string
): Promise<{ ip: string; mac: string }[]> {
  const entries: { ip: string; mac: string }[] = []
  try {
    const args = ["-j", "neigh", "show"]
    if (iface) {
      args.push("dev", iface)
    }
    const { stdout } = await execFileAsync("/usr/bin/ip", args)
    const raw = JSON.parse(stdout) as {
      dst?: string
      lladdr?: string
      state?: string[]
    }[]

    for (const item of raw) {
      if (
        item.dst &&
        item.lladdr &&
        item.lladdr !== "00:00:00:00:00:00" &&
        !item.state?.includes("FAILED")
      ) {
        entries.push({ ip: item.dst, mac: item.lladdr.toLowerCase() })
      }
    }
  } catch {
    // Fallback: lecture de /proc/net/arp
    try {
      const arpContent = fs.readFileSync("/proc/net/arp", "utf-8")
      const lines = arpContent.trim().split("\n").slice(1)
      for (const line of lines) {
        const parts = line.split(/\s+/)
        if (parts.length >= 4) {
          const ip = parts[0]
          const mac = parts[3].toLowerCase()
          const flags = parts[2]
          if (mac !== "00:00:00:00:00:00" && flags !== "0x0") {
            entries.push({ ip, mac })
          }
        }
      }
    } catch {
      // Pas de fichier arp lisible
    }
  }

  // Déduplication par MAC
  const unique = new Map<string, { ip: string; mac: string }>()
  for (const e of entries) {
    unique.set(e.mac, e)
  }
  return Array.from(unique.values())
}

/**
 * Moteur de découverte adaptatif avec rapport en continu (SSE)
 */
export async function runAdaptiveNetworkScan(
  onProgress?: (event: ScanProgressEvent) => void
): Promise<DeviceRecord[]> {
  const sessionId = `scan_${Date.now()}`
  const startedAt = new Date().toISOString()

  onProgress?.({
    stage: "init",
    percent: 5,
    message: "Initialisation et détection de l'interface réseau...",
  })

  const wifiStatus = await getWifiStatus()
  const iface = wifiStatus.interface || "wlo1"
  const hostIp = wifiStatus.ip || "127.0.0.1"

  onProgress?.({
    stage: "init",
    percent: 10,
    message: `Interface détectée: ${iface} (IP: ${hostIp})`,
  })

  const discoveredDevices: DeviceRecord[] = []

  // 1. Découverte initiale dans le cache ARP
  await getNeighborEntries(iface)

  // 2. Vérifier si nmap est présent
  const canUseNmap = await hasNmap()

  if (canUseNmap && wifiStatus.ip && wifiStatus.prefixLen) {
    onProgress?.({
      stage: "sweeping",
      percent: 25,
      message: "Exécution du scan rapide nmap ARP/Ping...",
    })
    try {
      const cidr = `${wifiStatus.ip}/${wifiStatus.prefixLen}`
      await execFileAsync("/usr/bin/nmap", ["-sn", cidr])
    } catch {
      // Continuer en mode natif en cas d'erreur nmap
    }
  } else if (wifiStatus.ip) {
    onProgress?.({
      stage: "sweeping",
      percent: 20,
      message: "Balayage ping simultané du sous-réseau...",
    })

    const ipList = generateIpRange(wifiStatus.ip, wifiStatus.prefixLen || 24)
    const total = ipList.length
    const concurrency = 25
    let completed = 0

    // Concurrency pool
    const queue = [...ipList]
    const worker = async () => {
      while (queue.length > 0) {
        const ip = queue.shift()
        if (!ip) break
        await pingHost(ip, 1)
        completed++
        if (completed % 25 === 0 || completed === total) {
          const currentPercent = 20 + Math.floor((completed / total) * 50)
          onProgress?.({
            stage: "sweeping",
            percent: Math.min(70, currentPercent),
            message: `Balayage du sous-réseau (${completed}/${total} adresses vérifiées)...`,
          })
        }
      }
    }

    const workers = Array.from({ length: concurrency }, () => worker())
    await Promise.all(workers)
  }

  onProgress?.({
    stage: "resolving",
    percent: 75,
    message:
      "Extraction de la table ARP et enrichissement des informations (OUI, DNS)...",
  })

  // Récupérer la table ARP complète après ping sweep
  const allNeighbors = await getNeighborEntries(iface)

  // Si l'hôte n'est pas dans la liste, on peut ajouter la passerelle et l'hôte
  if (
    wifiStatus.gateway &&
    !allNeighbors.some((n) => n.ip === wifiStatus.gateway)
  ) {
    // Si la passerelle n'avait pas répondu, vérifier avec ping direct
    await pingHost(wifiStatus.gateway, 1)
  }

  const finalNeighbors = await getNeighborEntries(iface)
  const totalToEnrich = finalNeighbors.length

  let enrichedCount = 0
  for (const n of finalNeighbors) {
    const vendor = lookupVendor(n.mac)
    const hostname = await resolveHostname(n.ip)

    const { isNew, device } = upsertDiscoveredDevice({
      mac: n.mac,
      ip: n.ip,
      hostname: hostname,
      vendor: vendor,
    })

    discoveredDevices.push(device)
    enrichedCount++

    onProgress?.({
      stage: "resolving",
      percent:
        75 + Math.floor((enrichedCount / Math.max(1, totalToEnrich)) * 20),
      message: `Appareil analysé : ${device.custom_name || device.hostname || device.ip} (${vendor})`,
      device,
      isNew,
    })
  }

  const completedAt = new Date().toISOString()
  recordScanSession({
    id: sessionId,
    started_at: startedAt,
    completed_at: completedAt,
    devices_count: discoveredDevices.length,
    interface: iface,
  })

  onProgress?.({
    stage: "completed",
    percent: 100,
    message: `Scan terminé : ${discoveredDevices.length} appareil(s) identifié(s).`,
  })

  return discoveredDevices
}
