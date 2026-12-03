import { execFile } from "node:child_process"
import { promisify } from "node:util"
import fs from "node:fs"
import os from "node:os"
import { getWifiStatus } from "./wifi"
import { lookupVendor } from "./oui"
import { resolveHostname } from "./dns"
import { inferDeviceCategory } from "./device-category"
import { resolveBinary } from "../system/binaries"
import { expandCidrHosts, parseCidr } from "./cidr"
import { listNetworkInterfaces } from "./interfaces"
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
  interfaceName?: string
  targetCidr?: string
}

export interface NeighborEntry {
  ip: string
  mac: string
  hostname?: string
}

export function parseIpNeighJson(stdout: string): NeighborEntry[] {
  const raw = JSON.parse(stdout) as {
    dst?: string
    lladdr?: string
    state?: string[]
  }[]
  const entries: NeighborEntry[] = []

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
  return entries
}

export function parseProcNetArp(content: string): NeighborEntry[] {
  const entries: NeighborEntry[] = []
  const lines = content.trim().split("\n").slice(1)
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
  return entries
}

export function parseArpScanOutput(output: string): NeighborEntry[] {
  const entries: NeighborEntry[] = []
  const lineRegex =
    /^(\d{1,3}(?:\.\d{1,3}){3})\s+([0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5})/
  for (const line of output.split("\n")) {
    const match = line.trim().match(lineRegex)
    if (match) {
      entries.push({ ip: match[1], mac: match[2].toLowerCase() })
    }
  }
  return entries
}

export function parseNmapGrepable(output: string): {
  ip: string
  hostname?: string
}[] {
  const hosts: { ip: string; hostname?: string }[] = []
  for (const line of output.split("\n")) {
    if (!line.startsWith("Host:")) continue
    const match = line.match(
      /^Host:\s+(\d{1,3}(?:\.\d{1,3}){3})\s+\(([^)]*)\).*Status:\s+Up/i
    )
    if (match) {
      hosts.push({
        ip: match[1],
        hostname: match[2]?.trim() || undefined,
      })
    }
  }
  return hosts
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
    const nets = os.networkInterfaces()
    const entries = nets[iface]
    const ipv4 = entries?.find((e) => e.family === "IPv4")
    if (ipv4?.mac && ipv4.mac !== "00:00:00:00:00:00") {
      return ipv4.mac.toLowerCase()
    }
  }
  return null
}

async function getNeighborEntries(iface?: string): Promise<NeighborEntry[]> {
  let entries: NeighborEntry[] = []
  const ipBin = resolveBinary("ip") || "ip"
  try {
    const args = ["-j", "neigh", "show"]
    if (iface) {
      args.push("dev", iface)
    }
    const { stdout } = await execFileAsync(ipBin, args)
    entries = parseIpNeighJson(stdout)
  } catch {
    try {
      const arpContent = fs.readFileSync("/proc/net/arp", "utf-8")
      entries = parseProcNetArp(arpContent)
    } catch {
      entries = []
    }
  }

  const unique = new Map<string, NeighborEntry>()
  for (const e of entries) {
    unique.set(e.mac, e)
  }
  return Array.from(unique.values())
}

async function runPingSweep(
  ips: string[],
  onProgress?: (event: ScanProgressEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const total = ips.length
  if (total === 0) return

  const fpingBin = resolveBinary("fping")
  if (fpingBin) {
    try {
      await execFileAsync(
        fpingBin,
        ["-a", "-q", "-r", "1", "-t", "300", ...ips.slice(0, 512)],
        {
          signal,
        }
      )
      if (ips.length <= 512) {
        onProgress?.({
          stage: "sweeping",
          percent: 70,
          message: `Balayage rapide fping terminé (${total} adresses).`,
        })
        return
      }
    } catch {
      // fping renvoie code 1 lorsqu'au moins un hôte est injoignable, c'est normal
      if (!signal?.aborted && ips.length <= 512) {
        onProgress?.({
          stage: "sweeping",
          percent: 70,
          message: `Balayage rapide fping terminé (${total} adresses).`,
        })
        return
      }
    }
  }

  const concurrency = 25
  let completed = 0
  const queue = [...ips]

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

  const workers = Array.from({ length: Math.min(concurrency, total) }, () =>
    worker()
  )
  await Promise.all(workers)
}

/**
 * Moteur de découverte adaptatif multi-interfaces & CIDR avec SSE et AbortSignal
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
    message: "Initialisation et détection des interfaces réseau...",
  })

  const [wifiStatus, allInterfaces] = await Promise.all([
    getWifiStatus(),
    listNetworkInterfaces(),
  ])

  const selectedIface = options?.interfaceName
    ? allInterfaces.find((i) => i.name === options.interfaceName)
    : allInterfaces.find((i) => i.name === wifiStatus.interface && i.ip) ||
      allInterfaces.find((i) => !i.isVirtual && i.state === "up" && i.ip) ||
      allInterfaces.find((i) => i.ip)

  const iface = selectedIface?.name || wifiStatus.interface || "wlo1"
  const hostIp = selectedIface?.ip || wifiStatus.ip || null
  const prefixLen = selectedIface?.prefixLen ?? wifiStatus.prefixLen ?? 24

  const effectiveCidr =
    options?.targetCidr ||
    selectedIface?.cidr ||
    (hostIp ? (parseCidr(`${hostIp}/${prefixLen}`)?.networkCidr ?? null) : null)

  onProgress?.({
    stage: "init",
    percent: 10,
    message: `Interface: ${iface}${effectiveCidr ? ` • Plage: ${effectiveCidr}` : ""}`,
  })

  if (signal?.aborted) {
    return []
  }

  const discoveredDevices: DeviceRecord[] = []
  const discoveredMacs: string[] = []
  let newDevicesCount = 0

  const hostMac = selectedIface?.mac || (await getInterfaceMac(iface))
  if (hostMac && hostIp) {
    const hostVendor = lookupVendor(hostMac)
    const hostHostname = os.hostname() || null
    const hostCategory = inferDeviceCategory({
      vendor: hostVendor,
      hostname: hostHostname,
    })
    const { isNew, device } = upsertDiscoveredDevice({
      mac: hostMac,
      ip: hostIp,
      hostname: hostHostname,
      vendor: hostVendor,
      deviceType: hostCategory === "unknown" ? "computer" : hostCategory,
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

  const extraEntries = new Map<string, NeighborEntry>()
  const nmapHostnames = new Map<string, string>()

  if (effectiveCidr && !signal?.aborted) {
    const arpScanBin = resolveBinary("arp-scan")
    const nmapBin = resolveBinary("nmap")
    let sweptByExternal = false

    if (arpScanBin) {
      onProgress?.({
        stage: "sweeping",
        percent: 25,
        message: `Découverte L2 via arp-scan sur ${iface}...`,
      })
      try {
        const { stdout } = await execFileAsync(
          arpScanBin,
          ["--interface", iface, effectiveCidr],
          { signal, timeout: 20_000 }
        )
        for (const entry of parseArpScanOutput(stdout)) {
          extraEntries.set(entry.mac, entry)
        }
        if (extraEntries.size > 0) {
          sweptByExternal = true
        }
      } catch {
        // arp-scan sans CAP_NET_RAW : repli sur nmap ou ping sweep
      }
    }

    if (!sweptByExternal && nmapBin && !signal?.aborted) {
      onProgress?.({
        stage: "sweeping",
        percent: 30,
        message: `Exécution du scan nmap sur ${effectiveCidr}...`,
      })
      try {
        const { stdout } = await execFileAsync(
          nmapBin,
          ["-sn", "-oG", "-", effectiveCidr],
          { signal, timeout: 30_000 }
        )
        for (const h of parseNmapGrepable(stdout)) {
          if (h.hostname) {
            nmapHostnames.set(h.ip, h.hostname)
          }
        }
        sweptByExternal = true
      } catch {
        // Repli sur ping sweep natif
      }
    }

    if (!sweptByExternal && !signal?.aborted) {
      onProgress?.({
        stage: "sweeping",
        percent: 20,
        message: `Balayage du sous-réseau ${effectiveCidr}...`,
      })
      const ipList = expandCidrHosts(effectiveCidr, {
        excludeIp: hostIp,
        maxHosts: 4094,
      })
      await runPingSweep(ipList, onProgress, signal)
    }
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

  const initialNeighbors = await getNeighborEntries(iface)
  if (
    wifiStatus.gateway &&
    wifiStatus.interface === iface &&
    !initialNeighbors.some((n) => n.ip === wifiStatus.gateway)
  ) {
    await pingHost(wifiStatus.gateway, 1, signal)
  }

  const kernelNeighbors = await getNeighborEntries(iface)
  const mergedByMac = new Map<string, NeighborEntry>()
  for (const entry of kernelNeighbors) {
    mergedByMac.set(entry.mac, entry)
  }
  for (const [mac, entry] of extraEntries.entries()) {
    mergedByMac.set(mac, entry)
  }

  const finalNeighbors = Array.from(mergedByMac.values())
  const totalToEnrich = finalNeighbors.length

  let enrichedCount = 0
  for (const n of finalNeighbors) {
    if (signal?.aborted) break
    if (hostMac && n.mac === hostMac) {
      enrichedCount++
      continue
    }

    const vendor = lookupVendor(n.mac)
    const hostname =
      n.hostname || nmapHostnames.get(n.ip) || (await resolveHostname(n.ip))
    const deviceType = inferDeviceCategory({
      vendor,
      hostname,
      isGateway: wifiStatus.gateway === n.ip,
    })

    const { isNew, device } = upsertDiscoveredDevice({
      mac: n.mac,
      ip: n.ip,
      hostname,
      vendor,
      deviceType,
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
      cidr: effectiveCidr,
    })

    onProgress?.({
      stage: "completed",
      percent: 100,
      message: `Scan terminé : ${discoveredDevices.length} appareil(s) identifié(s).`,
    })
  }

  return discoveredDevices
}
