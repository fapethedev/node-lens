import { execFile } from "node:child_process"
import { promisify } from "node:util"
import fs from "node:fs"
import os from "node:os"
import { getWifiStatus } from "./wifi"
import { lookupVendor } from "./oui"
import { resolveHostname } from "./dns"
import { resolveBinary } from "../system/binaries"
import {
  upsertDiscoveredDevice,
  markOfflineDevicesExcept,
  recordScanSession,
  DeviceRecord,
} from "../db"

const execFileAsync = promisify(execFile)

export interface ScanProgressEvent {
  stage: "init" | "sweeping" | "resolving" | "completed" | "error"
  percent: number
  message: string
  device?: DeviceRecord
  isNew?: boolean
}

export interface ScanOptions {
  signal?: AbortSignal
}

/**
 * Calcule la liste des IPs d'un sous-réseau IPv4 /24 (en excluant l'hôte si fourni)
 */
function generateIpRange(
  baseIp: string,
  prefixLen: number = 24,
  excludeIp?: string | null
): string[] {
  const parts = baseIp.split(".").map(Number)
  if (parts.length !== 4 || parts.some(isNaN)) return []

  const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`
  const ips: string[] = []
  const maxHost = prefixLen >= 24 ? 254 : 254
  for (let i = 1; i <= maxHost; i++) {
    const candidate = `${prefix}.${i}`
    if (candidate !== excludeIp) {
      ips.push(candidate)
    }
  }
  return ips
}

async function hasNmap(): Promise<boolean> {
  return resolveBinary("nmap") !== null
}

async function pingHost(
  ip: string,
  timeoutSec: number = 1,
  signal?: AbortSignal
): Promise<boolean> {
  if (signal?.aborted) return false
  const pingBin = resolveBinary("ping") || "ping"
  try {
    await execFileAsync(pingBin, ["-c", "1", "-W", String(timeoutSec), ip], {
      signal,
    })
    return true
  } catch {
    return false
  }
}

async function getInterfaceMac(iface: string): Promise<string | null> {
  const ipBin = resolveBinary("ip") || "ip"
  try {
    const { stdout } = await execFileAsync(ipBin, [
      "-j",
      "link",
      "show",
      "dev",
      iface,
    ])
    const data = JSON.parse(stdout) as { address?: string }[]
    const mac = data?.[0]?.address?.toLowerCase()
    if (mac && mac !== "00:00:00:00:00:00") {
      return mac
    }
  } catch {
    // Fallback to Node os.networkInterfaces()
    const nets = os.networkInterfaces()
    const entries = nets[iface]
    const ipv4 = entries?.find((e) => e.family === "IPv4")
    if (ipv4?.mac && ipv4.mac !== "00:00:00:00:00:00") {
      return ipv4.mac.toLowerCase()
    }
  }
  return null
}

async function getNeighborEntries(
  iface?: string
): Promise<{ ip: string; mac: string }[]> {
  const entries: { ip: string; mac: string }[] = []
  const ipBin = resolveBinary("ip") || "ip"
  try {
    const args = ["-j", "neigh", "show"]
    if (iface) {
      args.push("dev", iface)
    }
    const { stdout } = await execFileAsync(ipBin, args)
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

  const unique = new Map<string, { ip: string; mac: string }>()
  for (const e of entries) {
    unique.set(e.mac, e)
  }
  return Array.from(unique.values())
}

/**
 * Moteur de découverte adaptatif avec rapport en continu (SSE) et support AbortSignal
 */
export async function runAdaptiveNetworkScan(
  onProgress?: (event: ScanProgressEvent) => void,
  options?: ScanOptions
): Promise<DeviceRecord[]> {
  const signal = options?.signal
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
  const cidr = wifiStatus.ip
    ? `${wifiStatus.ip}/${wifiStatus.prefixLen || 24}`
    : null

  onProgress?.({
    stage: "init",
    percent: 10,
    message: `Interface détectée: ${iface} (IP: ${hostIp})`,
  })

  if (signal?.aborted) {
    return []
  }

  const discoveredDevices: DeviceRecord[] = []
  const discoveredMacs: string[] = []
  let newDevicesCount = 0

  // Enregistrer la machine hôte locale dans l'inventaire
  const hostMac = await getInterfaceMac(iface)
  if (hostMac && wifiStatus.ip) {
    const hostVendor = lookupVendor(hostMac)
    const { isNew, device } = upsertDiscoveredDevice({
      mac: hostMac,
      ip: wifiStatus.ip,
      hostname: os.hostname() || null,
      vendor: hostVendor,
      isSelf: true,
    })
    discoveredDevices.push(device)
    discoveredMacs.push(device.mac)
    if (isNew) newDevicesCount++
    onProgress?.({
      stage: "init",
      percent: 15,
      message: `Hôte local enregistré : ${device.hostname || device.ip}`,
      device,
      isNew,
    })
  }

  const canUseNmap = await hasNmap()

  if (canUseNmap && wifiStatus.ip && wifiStatus.prefixLen) {
    onProgress?.({
      stage: "sweeping",
      percent: 25,
      message: "Exécution du scan rapide nmap ARP/Ping...",
    })
    try {
      const nmapBin = resolveBinary("nmap") || "nmap"
      await execFileAsync(
        nmapBin,
        ["-sn", `${wifiStatus.ip}/${wifiStatus.prefixLen}`],
        { signal }
      )
    } catch {
      // Continuer avec le cache ARP / fallback si erreur ou annulation
    }
  } else if (wifiStatus.ip) {
    onProgress?.({
      stage: "sweeping",
      percent: 20,
      message: "Balayage ping simultané du sous-réseau...",
    })

    const ipList = generateIpRange(
      wifiStatus.ip,
      wifiStatus.prefixLen || 24,
      wifiStatus.ip
    )
    const total = ipList.length
    const concurrency = 25
    let completed = 0

    const queue = [...ipList]
    const worker = async () => {
      while (queue.length > 0) {
        if (signal?.aborted) break
        const ip = queue.shift()
        if (!ip) break
        await pingHost(ip, 1, signal)
        if (signal?.aborted) break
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

  if (signal?.aborted) {
    return discoveredDevices
  }

  onProgress?.({
    stage: "resolving",
    percent: 75,
    message:
      "Extraction de la table ARP et enrichissement des informations (OUI, DNS)...",
  })

  const allNeighbors = await getNeighborEntries(iface)

  if (
    wifiStatus.gateway &&
    !allNeighbors.some((n) => n.ip === wifiStatus.gateway)
  ) {
    await pingHost(wifiStatus.gateway, 1, signal)
  }

  const finalNeighbors = await getNeighborEntries(iface)
  const totalToEnrich = finalNeighbors.length

  let enrichedCount = 0
  for (const n of finalNeighbors) {
    if (signal?.aborted) break
    if (hostMac && n.mac === hostMac) {
      enrichedCount++
      continue
    }

    const vendor = lookupVendor(n.mac)
    const hostname = await resolveHostname(n.ip)

    const { isNew, device } = upsertDiscoveredDevice({
      mac: n.mac,
      ip: n.ip,
      hostname,
      vendor,
    })

    discoveredDevices.push(device)
    discoveredMacs.push(device.mac)
    if (isNew) newDevicesCount++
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

  if (!signal?.aborted) {
    markOfflineDevicesExcept(discoveredMacs)

    const completedAt = new Date().toISOString()
    recordScanSession({
      id: sessionId,
      started_at: startedAt,
      completed_at: completedAt,
      devices_count: discoveredDevices.length,
      new_devices_count: newDevicesCount,
      interface: iface,
      cidr,
    })

    onProgress?.({
      stage: "completed",
      percent: 100,
      message: `Scan terminé : ${discoveredDevices.length} appareil(s) identifié(s).`,
    })
  }

  return discoveredDevices
}
