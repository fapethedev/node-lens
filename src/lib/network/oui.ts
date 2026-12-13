import fs from "node:fs"
import path from "node:path"

/**
 * Résolution OUI IEEE complète embarquée (src/lib/network/data/oui.json)
 * avec repli statique minimal et détection des adresses MAC privées / aléatoires.
 */

const FALLBACK_OUI_MAP: Record<string, string> = {
  "0017f2": "Apple, Inc.",
  a483e7: "Apple, Inc.",
  b827eb: "Raspberry Pi Foundation",
  dca632: "Raspberry Pi Trading Ltd",
  e45f01: "Raspberry Pi Trading Ltd",
  "246f28": "Espressif Inc.",
  "50c7bf": "TP-Link Corporation",
  "001422": "Dell Inc.",
  "00000c": "Cisco Systems, Inc",
}

let ouiCache: Map<string, string> | null = null

function loadOuiDatabase(): Map<string, string> {
  if (ouiCache) return ouiCache

  const map = new Map<string, string>()
  const jsonPath = path.join(
    process.cwd(),
    "src",
    "lib",
    "network",
    "data",
    "oui.json"
  )

  if (fs.existsSync(jsonPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(jsonPath, "utf-8")) as Record<
        string,
        string
      >
      for (const [k, v] of Object.entries(parsed)) {
        map.set(k.toLowerCase(), v)
      }
    } catch {
      // Fallback to minimal map
    }
  }

  if (map.size === 0) {
    for (const [k, v] of Object.entries(FALLBACK_OUI_MAP)) {
      map.set(k, v)
    }
  }

  ouiCache = map
  return ouiCache
}

export function getOuiDatabaseSize(): number {
  return loadOuiDatabase().size
}

export function isRandomizedMac(mac: string): boolean {
  const cleanMac = mac.toLowerCase().replace(/[^0-9a-f]/g, "")
  if (cleanMac.length < 2) return false
  const firstByte = parseInt(cleanMac.slice(0, 2), 16)
  return !isNaN(firstByte) && (firstByte & 0x02) !== 0
}

export function lookupVendor(mac: string): string {
  if (!mac) return "Inconnu"
  const cleanMac = mac.toLowerCase().replace(/[^0-9a-f]/g, "")
  if (cleanMac.length < 6) return "Inconnu"

  const db = loadOuiDatabase()
  const prefix = cleanMac.slice(0, 6)
  const exact = db.get(prefix)
  if (exact) {
    return exact
  }

  if (isRandomizedMac(cleanMac)) {
    return "Adresse MAC aléatoire (Privée / iOS / Android)"
  }

  return "Périphérique générique"
}
