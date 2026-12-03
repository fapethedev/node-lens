import { execFile } from "node:child_process"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

export interface WifiNetwork {
  bssid: string
  ssid: string
  signal: number // 0 - 100
  frequency: string // e.g. "2.4 GHz" or "5.0 GHz"
  channel: number
  security: string // e.g. "WPA2", "WPA3", "Open"
  inUse: boolean
  rate: string
}

export interface ActiveWifiStatus {
  connected: boolean
  interface: string | null
  ssid: string | null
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
function splitNmcliLine(line: string): string[] {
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

/**
 * Détecte l'interface Wi-Fi active du système
 */
export async function getActiveWifiDevice(): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync("/usr/bin/nmcli", [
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

    // Si aucune n'est connectée, retourne la première interface Wi-Fi disponible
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
    ip: null,
    prefixLen: null,
    gateway: null,
    dns: [],
    signal: null,
  }

  try {
    const { stdout: devOut } = await execFileAsync("/usr/bin/nmcli", [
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

    // Récupérer le SSID et signal via `nmcli -t -f ACTIVE,SSID,SIGNAL dev wifi`
    try {
      const { stdout: wifiList } = await execFileAsync("/usr/bin/nmcli", [
        "-t",
        "-f",
        "IN-USE,SSID,SIGNAL",
        "dev",
        "wifi",
        "list",
        "ifname",
        activeDev,
      ])

      for (const line of wifiList.trim().split("\n")) {
        const [inUse, ssid, signal] = splitNmcliLine(line)
        if (inUse === "*") {
          result.ssid = ssid || connectionName
          result.signal = parseInt(signal, 10) || null
          break
        }
      }
    } catch {
      result.ssid = connectionName
    }

    // Récupérer l'IP et la passerelle via `ip -j`
    try {
      const { stdout: ipOut } = await execFileAsync("/usr/bin/ip", [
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

      // Passerelle par défaut
      const { stdout: routeOut } = await execFileAsync("/usr/bin/ip", [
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

    // Récupérer les serveurs DNS
    try {
      const { stdout: devDetails } = await execFileAsync("/usr/bin/nmcli", [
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

    const { stdout } = await execFileAsync("/usr/bin/nmcli", args)
    const lines = stdout.trim().split("\n")

    const networkMap = new Map<string, WifiNetwork>()

    for (const line of lines) {
      if (!line.trim()) continue
      const [inUse, bssid, rawSsid, , chan, freq, rate, signal, , security] =
        splitNmcliLine(line)

      const ssid = rawSsid?.trim()
      if (!ssid) continue // Ignorer les réseaux masqués sans nom

      const parsedSignal = parseInt(signal, 10) || 0
      const parsedChan = parseInt(chan, 10) || 0
      const freqNum = parseInt(freq, 10) || 0

      let freqStr = "2.4 GHz"
      if (freqNum > 5900) freqStr = "6 GHz"
      else if (freqNum > 4900) freqStr = "5 GHz"

      const netObj: WifiNetwork = {
        bssid: bssid || "",
        ssid,
        signal: parsedSignal,
        frequency: freqStr,
        channel: parsedChan,
        security:
          security && security.trim().length > 0
            ? security.trim()
            : "Ouvert (Sans mot de passe)",
        inUse: inUse === "*",
        rate: rate || "",
      }

      // Si le SSID existe déjà, garder celui avec le signal le plus fort ou celui actif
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
  password?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const args = ["dev", "wifi", "connect", ssid]
    if (password && password.trim().length > 0) {
      args.push("password", password)
    }

    // Exécution avec execFile (protégé contre l'injection de commandes)
    const { stdout } = await execFileAsync("/usr/bin/nmcli", args, {
      timeout: 25_000,
    })
    return { success: true, message: stdout.trim() || "Connexion réussie" }
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Échec de connexion au réseau Wi-Fi"
    // Ne jamais faire fuiter le mot de passe dans les erreurs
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

    const { stdout } = await execFileAsync("/usr/bin/nmcli", [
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
    const { stdout } = await execFileAsync("/usr/bin/nmcli", [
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
    await execFileAsync("/usr/bin/nmcli", ["connection", "delete", uuidOrName])
    return true
  } catch {
    return false
  }
}
