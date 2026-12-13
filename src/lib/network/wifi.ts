import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { resolveBinary } from "../system/binaries"

const execFileAsync = promisify(execFile)

function nmcliBin(): string {
  return resolveBinary("nmcli") || "nmcli"
}

function ipBin(): string {
  return resolveBinary("ip") || "ip"
}

export interface WifiNetwork {
  bssid: string
  ssid: string
  signal: number // 0 - 100
  frequency: string // "2.4 GHz" | "5 GHz" | "6 GHz"
  channel: number
  security: string
  isEncrypted: boolean
  isWeakSecurity: boolean
  inUse: boolean
  rate: string
}

export interface ActiveWifiStatus {
  connected: boolean
  interface: string | null
  ssid: string | null
  bssid: string | null
  security: string | null
  isEncrypted: boolean
  isWeakSecurity: boolean
  frequency: string | null
  channel: number | null
  ip: string | null
  prefixLen: number | null
  gateway: string | null
  dns: string[]
  signal: number | null
}

export interface SavedConnection {
  name: string
  uuid: string
  type: string
}

/**
 * Découpe une ligne nmcli tabulaire (-t) en respectant les deux-points échappés (\:)
 */
export function splitNmcliLine(line: string): string[] {
  const fields: string[] = []
  let current = ""
  let isEscaped = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (isEscaped) {
      current += char
      isEscaped = false
    } else if (char === "\\") {
      isEscaped = true
    } else if (char === ":") {
      fields.push(current)
      current = ""
    } else {
      current += char
    }
  }
  fields.push(current)
  return fields
}

export function parseNmcliFrequency(freqRaw: string): string {
  const freqNum = parseInt(freqRaw, 10) || 0
  if (freqNum > 5900) return "6 GHz"
  if (freqNum > 4900) return "5 GHz"
  return "2.4 GHz"
}

export function parseNmcliSecurity(securityRaw: string): {
  label: string
  isEncrypted: boolean
  isWeakSecurity: boolean
} {
  const trimmed = securityRaw.trim()
  if (!trimmed || trimmed === "--" || trimmed.toLowerCase() === "none") {
    return {
      label: "Ouvert (Sans mot de passe)",
      isEncrypted: false,
      isWeakSecurity: true,
    }
  }
  const upper = trimmed.toUpperCase()
  const isWeak =
    upper.includes("WEP") ||
    (upper.includes("WPA1") &&
      !upper.includes("WPA2") &&
      !upper.includes("WPA3"))
  return {
    label: trimmed,
    isEncrypted: true,
    isWeakSecurity: isWeak,
  }
}

/**
 * Détecte l'interface Wi-Fi active du système
 */
export async function getActiveWifiDevice(): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(nmcliBin(), [
      "-t",
      "-f",
      "DEVICE,TYPE,STATE",
      "dev",
    ])

    const lines = stdout.trim().split("\n")
    for (const line of lines) {
      const [device, type, state] = splitNmcliLine(line)
      if (
        type === "wifi" &&
        (state === "connected" || state === "connecting")
      ) {
        return device
      }
    }

    for (const line of lines) {
      const [device, type] = splitNmcliLine(line)
      if (type === "wifi") {
        return device
      }
    }
  } catch {
    // nmcli indisponible ou erreur
  }
  return null
}

/**
 * Récupère le statut complet de la connexion Wi-Fi actuelle
 */
export async function getWifiStatus(): Promise<ActiveWifiStatus> {
  const result: ActiveWifiStatus = {
    connected: false,
    interface: null,
    ssid: null,
    bssid: null,
    security: null,
    isEncrypted: false,
    isWeakSecurity: false,
    frequency: null,
    channel: null,
    ip: null,
    prefixLen: null,
    gateway: null,
    dns: [],
    signal: null,
  }

  try {
    const { stdout: devOut } = await execFileAsync(nmcliBin(), [
      "-t",
      "-f",
      "DEVICE,TYPE,STATE,CONNECTION",
      "dev",
    ])

    let activeDev: string | null = null
    let connectionName: string | null = null

    for (const line of devOut.trim().split("\n")) {
      const [dev, type, state, conn] = splitNmcliLine(line)
      if (type === "wifi" && state === "connected") {
        activeDev = dev
        connectionName = conn
        break
      }
    }

    if (!activeDev) {
      return result
    }

    result.connected = true
    result.interface = activeDev

    try {
      const { stdout: wifiList } = await execFileAsync(nmcliBin(), [
        "-t",
        "-f",
        "IN-USE,BSSID,SSID,CHAN,FREQ,SIGNAL,SECURITY",
        "dev",
        "wifi",
        "list",
        "ifname",
        activeDev,
      ])

      for (const line of wifiList.trim().split("\n")) {
        const [inUse, bssid, ssid, chan, freq, signal, security] =
          splitNmcliLine(line)
        if (inUse === "*") {
          const parsedSec = parseNmcliSecurity(security || "")
          result.ssid = ssid || connectionName
          result.bssid = bssid || null
          result.channel = parseInt(chan, 10) || null
          result.frequency = freq ? parseNmcliFrequency(freq) : null
          result.signal = parseInt(signal, 10) || null
          result.security = parsedSec.label
          result.isEncrypted = parsedSec.isEncrypted
          result.isWeakSecurity = parsedSec.isWeakSecurity
          break
        }
      }
    } catch {
      result.ssid = connectionName
    }

    // Fallback si IN-USE non retourné mais connexion active connue
    if (!result.ssid && connectionName) {
      result.ssid = connectionName
    }

    try {
      const { stdout: ipOut } = await execFileAsync(ipBin(), [
        "-j",
        "addr",
        "show",
        activeDev,
      ])
      const data = JSON.parse(ipOut)
      if (data && data[0]?.addr_info) {
        for (const info of data[0].addr_info) {
          if (info.family === "inet") {
            result.ip = info.local
            result.prefixLen = info.prefixlen
            break
          }
        }
      }

      const { stdout: routeOut } = await execFileAsync(ipBin(), [
        "-j",
        "route",
        "show",
        "default",
        "dev",
        activeDev,
      ])
      const routes = JSON.parse(routeOut)
      if (routes && routes[0]?.gateway) {
        result.gateway = routes[0].gateway
      }
    } catch {
      // Ignorer si la commande échoue
    }

    try {
      const { stdout: devDetails } = await execFileAsync(nmcliBin(), [
        "-t",
        "-f",
        "IP4.DNS",
        "dev",
        "show",
        activeDev,
      ])
      for (const line of devDetails.trim().split("\n")) {
        const parts = line.split(":")
        if (parts.length >= 2 && parts[1]) {
          result.dns.push(parts.slice(1).join(":").trim())
        }
      }
    } catch {
      // Pas de DNS détecté
    }
  } catch (err) {
    console.error("Erreur lors de la récupération du statut Wi-Fi:", err)
  }

  return result
}

/**
 * Scanne les réseaux Wi-Fi environnants
 */
export async function scanWifiNetworks(
  rescan: boolean = true
): Promise<WifiNetwork[]> {
  try {
    const args = [
      "-t",
      "-f",
      "IN-USE,BSSID,SSID,MODE,CHAN,FREQ,RATE,SIGNAL,BARS,SECURITY",
      "dev",
      "wifi",
      "list",
    ]
    if (rescan) {
      args.push("--rescan", "yes")
    }

    const { stdout } = await execFileAsync(nmcliBin(), args)
    const lines = stdout.trim().split("\n")

    const networkMap = new Map<string, WifiNetwork>()

    for (const line of lines) {
      if (!line.trim()) continue
      const [inUse, bssid, rawSsid, , chan, freq, rate, signal, , security] =
        splitNmcliLine(line)

      const ssid = rawSsid?.trim()
      if (!ssid) continue

      const parsedSignal = parseInt(signal, 10) || 0
      const parsedChan = parseInt(chan, 10) || 0
      const freqStr = parseNmcliFrequency(freq || "")
      const parsedSec = parseNmcliSecurity(security || "")

      const netObj: WifiNetwork = {
        bssid: bssid || "",
        ssid,
        signal: parsedSignal,
        frequency: freqStr,
        channel: parsedChan,
        security: parsedSec.label,
        isEncrypted: parsedSec.isEncrypted,
        isWeakSecurity: parsedSec.isWeakSecurity,
        inUse: inUse === "*",
        rate: rate || "",
      }

      const existing = networkMap.get(ssid)
      if (!existing || netObj.inUse || netObj.signal > existing.signal) {
        networkMap.set(ssid, netObj)
      }
    }

    return Array.from(networkMap.values()).sort((a, b) => {
      if (a.inUse) return -1
      if (b.inUse) return 1
      return b.signal - a.signal
    })
  } catch (err) {
    console.error("Erreur lors du scan Wi-Fi:", err)
    return []
  }
}

/**
 * Se connecte à un réseau Wi-Fi avec validation et arguments protégés
 */
export async function connectWifi(
  ssid: string,
  password?: string,
  options?: { hidden?: boolean; bssid?: string; useSaved?: boolean }
): Promise<{ success: boolean; message: string }> {
  try {
    if (options?.useSaved) {
      const { stdout } = await execFileAsync(
        nmcliBin(),
        ["connection", "up", ssid],
        { timeout: 25_000 }
      )
      return { success: true, message: stdout.trim() || "Connexion réussie" }
    }

    const args = ["dev", "wifi", "connect", ssid]
    if (password && password.trim().length > 0) {
      args.push("password", password)
    }
    if (options?.hidden) {
      args.push("hidden", "yes")
    }
    if (options?.bssid) {
      args.push("bssid", options.bssid)
    }

    const { stdout } = await execFileAsync(nmcliBin(), args, {
      timeout: 25_000,
    })
    return { success: true, message: stdout.trim() || "Connexion réussie" }
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Échec de connexion au réseau Wi-Fi"
    const sanitizedMsg = errorMsg.replace(
      /password\s+[^\s]+/gi,
      "password [MASQUÉ]"
    )
    return { success: false, message: sanitizedMsg }
  }
}

/**
 * Déconnecte l'interface Wi-Fi
 */
export async function disconnectWifi(): Promise<{
  success: boolean
  message: string
}> {
  try {
    const activeDev = await getActiveWifiDevice()
    if (!activeDev) {
      return {
        success: false,
        message: "Aucune interface Wi-Fi active détectée",
      }
    }

    const { stdout } = await execFileAsync(nmcliBin(), [
      "dev",
      "disconnect",
      activeDev,
    ])
    return { success: true, message: stdout.trim() || "Déconnecté avec succès" }
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Erreur de déconnexion"
    return { success: false, message: errorMsg }
  }
}

/**
 * Liste les connexions Wi-Fi enregistrées sur la machine
 */
export async function getSavedConnections(): Promise<SavedConnection[]> {
  try {
    const { stdout } = await execFileAsync(nmcliBin(), [
      "-t",
      "-f",
      "NAME,TYPE,UUID",
      "connection",
      "show",
    ])

    const saved: SavedConnection[] = []
    for (const line of stdout.trim().split("\n")) {
      const [name, type, uuid] = splitNmcliLine(line)
      if (type === "802-11-wireless" || type === "wifi") {
        saved.push({ name, type, uuid })
      }
    }
    return saved
  } catch {
    return []
  }
}

/**
 * Supprime/Oublie un profil de réseau Wi-Fi enregistré
 */
export async function forgetSavedConnection(
  uuidOrName: string
): Promise<boolean> {
  try {
    await execFileAsync(nmcliBin(), ["connection", "delete", uuidOrName])
    return true
  } catch {
    return false
  }
}
