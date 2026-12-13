import { execFile } from "node:child_process"
import { promisify } from "node:util"
import os from "node:os"
import { resolveBinary } from "../system/binaries"
import { splitNmcliLine } from "./wifi"
import { parseCidr } from "./cidr"

const execFileAsync = promisify(execFile)

export interface NetworkInterfaceInfo {
  name: string
  type: "wifi" | "ethernet" | "bridge" | "other"
  state: "up" | "down" | "unknown"
  ip: string | null
  prefixLen: number | null
  cidr: string | null
  mac: string | null
  isVirtual: boolean
}

interface IpAddrEntry {
  ifname?: string
  operstate?: string
  link_type?: string
  address?: string
  addr_info?: {
    family?: string
    local?: string
    prefixlen?: number
  }[]
}

function classifyInterface(
  name: string,
  nmcliType?: string
): { type: NetworkInterfaceInfo["type"]; isVirtual: boolean } {
  const lower = name.toLowerCase()
  if (
    lower.startsWith("docker") ||
    lower.startsWith("br-") ||
    lower.startsWith("veth") ||
    lower.startsWith("virbr") ||
    nmcliType === "bridge" ||
    nmcliType === "tun"
  ) {
    return { type: "bridge", isVirtual: true }
  }
  if (
    nmcliType === "wifi" ||
    lower.startsWith("wl") ||
    lower.startsWith("wlan")
  ) {
    return { type: "wifi", isVirtual: false }
  }
  if (
    nmcliType === "ethernet" ||
    lower.startsWith("en") ||
    lower.startsWith("eth")
  ) {
    return { type: "ethernet", isVirtual: false }
  }
  return { type: "other", isVirtual: false }
}

export function parseIpAddrJson(
  rawJson: string,
  nmcliTypes?: Map<string, string>
): NetworkInterfaceInfo[] {
  const parsed = JSON.parse(rawJson) as IpAddrEntry[]
  const result: NetworkInterfaceInfo[] = []

  for (const item of parsed) {
    const name = item.ifname
    if (!name || name === "lo" || item.link_type === "loopback") {
      continue
    }

    const ipv4 = item.addr_info?.find((a) => a.family === "inet")
    const ip = ipv4?.local || null
    const prefixLen = ipv4?.prefixlen ?? null
    const parsedCidr =
      ip && prefixLen !== null ? parseCidr(`${ip}/${prefixLen}`) : null
    const { type, isVirtual } = classifyInterface(name, nmcliTypes?.get(name))

    const rawState = (item.operstate || "").toUpperCase()
    const state: NetworkInterfaceInfo["state"] =
      rawState === "UP" ? "up" : rawState === "DOWN" ? "down" : "unknown"

    result.push({
      name,
      type,
      state,
      ip,
      prefixLen,
      cidr: parsedCidr ? parsedCidr.networkCidr : null,
      mac:
        item.address && item.address !== "00:00:00:00:00:00"
          ? item.address.toLowerCase()
          : null,
      isVirtual,
    })
  }

  return result.sort((a, b) => {
    if (a.state === "up" && b.state !== "up") return -1
    if (a.state !== "up" && b.state === "up") return 1
    if (!a.isVirtual && b.isVirtual) return -1
    if (a.isVirtual && !b.isVirtual) return 1
    return a.name.localeCompare(b.name)
  })
}

async function getNmcliDeviceTypes(): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  const nmcli = resolveBinary("nmcli")
  if (!nmcli) return map

  try {
    const { stdout } = await execFileAsync(nmcli, [
      "-t",
      "-f",
      "DEVICE,TYPE",
      "dev",
    ])
    for (const line of stdout.trim().split("\n")) {
      const [dev, type] = splitNmcliLine(line)
      if (dev && type) {
        map.set(dev, type)
      }
    }
  } catch {
    // nmcli indisponible
  }
  return map
}

export async function listNetworkInterfaces(): Promise<NetworkInterfaceInfo[]> {
  const nmcliTypes = await getNmcliDeviceTypes()
  const ipBin = resolveBinary("ip")

  if (ipBin) {
    try {
      const { stdout } = await execFileAsync(ipBin, ["-j", "addr", "show"])
      return parseIpAddrJson(stdout, nmcliTypes)
    } catch {
      // Fallback via os.networkInterfaces()
    }
  }

  const nets = os.networkInterfaces()
  const fallback: NetworkInterfaceInfo[] = []
  for (const [name, entries] of Object.entries(nets)) {
    if (name === "lo" || !entries) continue
    const ipv4 = entries.find((e) => e.family === "IPv4" && !e.internal)
    const { type, isVirtual } = classifyInterface(name, nmcliTypes.get(name))
    const prefixLen = ipv4?.cidr ? Number(ipv4.cidr.split("/")[1]) : 24
    const parsedCidr = ipv4?.address
      ? parseCidr(`${ipv4.address}/${prefixLen}`)
      : null

    fallback.push({
      name,
      type,
      state: ipv4 ? "up" : "unknown",
      ip: ipv4?.address || null,
      prefixLen: ipv4 ? prefixLen : null,
      cidr: parsedCidr ? parsedCidr.networkCidr : null,
      mac:
        ipv4?.mac && ipv4.mac !== "00:00:00:00:00:00"
          ? ipv4.mac.toLowerCase()
          : null,
      isVirtual,
    })
  }
  return fallback
}
