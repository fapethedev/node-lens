import fs from "node:fs"
import path from "node:path"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

export interface BinaryInfo {
  name: string
  path: string | null
  available: boolean
  required: boolean
  role: string
  capabilities: string | null
}

export interface OsReleaseInfo {
  id: string
  name: string
  prettyName: string
}

export interface SystemDiagnostics {
  os: OsReleaseInfo
  nodeVersion: string
  uid: number | null
  isRoot: boolean
  networkManagerRunning: boolean
  binaries: BinaryInfo[]
  installHints: {
    distroLabel: string
    packagesCommand: string
    capabilitiesCommand: string
  }
}

const STANDARD_SEARCH_DIRS = [
  "/usr/local/sbin",
  "/usr/local/bin",
  "/usr/sbin",
  "/usr/bin",
  "/sbin",
  "/bin",
  "/run/current-system/sw/bin",
]

const binaryCache = new Map<string, string | null>()

function isExecutable(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath)
    if (!stat.isFile()) return false
    fs.accessSync(filePath, fs.constants.X_OK)
    return true
  } catch {
    return false
  }
}

/**
 * Resolve a Linux system binary across PATH and standard system directories.
 */
export function resolveBinary(name: string): string | null {
  const envKey = `NODELENS_BIN_${name.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`
  const override = process.env[envKey]?.trim()
  if (override && isExecutable(override)) {
    return override
  }

  if (binaryCache.has(name)) {
    return binaryCache.get(name) ?? null
  }

  const pathDirs = (process.env.PATH || "")
    .split(path.delimiter)
    .filter(Boolean)
  const searchDirs = Array.from(new Set([...pathDirs, ...STANDARD_SEARCH_DIRS]))

  for (const dir of searchDirs) {
    const candidate = path.join(dir, name)
    if (isExecutable(candidate)) {
      binaryCache.set(name, candidate)
      return candidate
    }
  }

  binaryCache.set(name, null)
  return null
}

export function clearBinaryCache(): void {
  binaryCache.clear()
}

export function parseOsRelease(content: string): OsReleaseInfo {
  const map: Record<string, string> = {}
  for (const line of content.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIndex = trimmed.indexOf("=")
    if (eqIndex <= 0) continue
    const key = trimmed.slice(0, eqIndex).trim()
    const rawVal = trimmed.slice(eqIndex + 1).trim()
    map[key] = rawVal.replace(/^["']|["']$/g, "")
  }

  return {
    id: (map.ID || "linux").toLowerCase(),
    name: map.NAME || "Linux",
    prettyName: map.PRETTY_NAME || map.NAME || "Linux",
  }
}

export function detectOsRelease(): OsReleaseInfo {
  try {
    const content = fs.readFileSync("/etc/os-release", "utf-8")
    return parseOsRelease(content)
  } catch {
    return { id: "linux", name: "Linux", prettyName: "Linux" }
  }
}

async function getBinaryCapabilities(
  binPath: string | null
): Promise<string | null> {
  if (!binPath) return null
  const getcap = resolveBinary("getcap")
  if (!getcap) return null

  try {
    const { stdout } = await execFileAsync(getcap, [binPath])
    const trimmed = stdout.trim()
    return trimmed.length > 0 ? trimmed : null
  } catch {
    return null
  }
}

async function checkNetworkManagerRunning(): Promise<boolean> {
  const nmcli = resolveBinary("nmcli")
  if (!nmcli) return false

  try {
    const { stdout } = await execFileAsync(nmcli, [
      "-t",
      "-f",
      "RUNNING",
      "general",
    ])
    return stdout.trim().toLowerCase().includes("running")
  } catch {
    return false
  }
}

function buildInstallHints(osInfo: OsReleaseInfo) {
  const id = osInfo.id
  if (
    id === "ubuntu" ||
    id === "debian" ||
    id === "raspbian" ||
    id === "linuxmint"
  ) {
    return {
      distroLabel: "Debian / Ubuntu / Raspberry Pi OS",
      packagesCommand:
        "sudo apt update && sudo apt install -y network-manager iproute2 iputils-ping avahi-utils fping nmap arp-scan",
      capabilitiesCommand:
        "sudo setcap cap_net_raw+ep $(which nmap arp-scan fping 2>/dev/null)",
    }
  }

  if (id === "arch" || id === "manjaro" || id === "endeavouros") {
    return {
      distroLabel: "Arch Linux / Manjaro",
      packagesCommand:
        "sudo pacman -S --needed networkmanager iproute2 iputils avahi fping nmap arp-scan",
      capabilitiesCommand:
        "sudo setcap cap_net_raw+ep $(which nmap arp-scan fping 2>/dev/null)",
    }
  }

  return {
    distroLabel: "Fedora / RHEL / Atomic",
    packagesCommand:
      "sudo dnf install -y NetworkManager iproute iputils avahi-tools fping nmap arp-scan",
    capabilitiesCommand:
      "sudo setcap cap_net_raw+ep $(which nmap arp-scan fping 2>/dev/null)",
  }
}

export async function getSystemDiagnostics(): Promise<SystemDiagnostics> {
  const osInfo = detectOsRelease()
  const specs: { name: string; required: boolean; role: string }[] = [
    {
      name: "nmcli",
      required: true,
      role: "Wi-Fi management (NetworkManager)",
    },
    {
      name: "ip",
      required: true,
      role: "Interface & ARP neighbor table (iproute2)",
    },
    { name: "ping", required: true, role: "ICMP subnet sweep & latency tests" },
    {
      name: "avahi-resolve",
      required: false,
      role: "mDNS (.local) hostname resolution",
    },
    { name: "fping", required: false, role: "Ultra-fast parallel ICMP sweep" },
    {
      name: "nmap",
      required: false,
      role: "Fast ARP/ICMP host & service discovery",
    },
    {
      name: "arp-scan",
      required: false,
      role: "Layer-2 ARP local network discovery",
    },
  ]

  const binaries: BinaryInfo[] = await Promise.all(
    specs.map(async (spec) => {
      const binPath = resolveBinary(spec.name)
      const cap =
        spec.name === "nmap" ||
        spec.name === "arp-scan" ||
        spec.name === "fping"
          ? await getBinaryCapabilities(binPath)
          : null

      return {
        name: spec.name,
        path: binPath,
        available: binPath !== null,
        required: spec.required,
        role: spec.role,
        capabilities: cap,
      }
    })
  )

  const uid = typeof process.getuid === "function" ? process.getuid() : null

  return {
    os: osInfo,
    nodeVersion: process.version,
    uid,
    isRoot: uid === 0,
    networkManagerRunning: await checkNetworkManagerRunning(),
    binaries,
    installHints: buildInstallHints(osInfo),
  }
}
