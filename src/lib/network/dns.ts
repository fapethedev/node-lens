import dns from "node:dns/promises"
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { resolveBinary } from "../system/binaries"

const execFileAsync = promisify(execFile)

/**
 * Résolution multi-protocoles du nom d'hôte :
 * 1. DNS inverse classique (PTR)
 * 2. mDNS via avahi-resolve (Linux)
 */
export async function resolveHostname(ip: string): Promise<string | null> {
  try {
    const reversePromise = dns.reverse(ip)
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("DNS timeout")), 600)
    )
    const hostnames = await Promise.race([reversePromise, timeoutPromise])
    if (hostnames && hostnames.length > 0 && hostnames[0]) {
      return hostnames[0]
    }
  } catch {
    // Ignore et passe à la méthode suivante
  }

  const avahiBin = resolveBinary("avahi-resolve")
  if (!avahiBin) {
    return null
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 600)

    const { stdout } = await execFileAsync(avahiBin, ["-a", ip], {
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (stdout) {
      const parts = stdout.trim().split(/\s+/)
      if (parts.length >= 2 && parts[1]) {
        return parts[1]
      }
    }
  } catch {
    // Échec ou timeout mDNS
  }

  return null
}
