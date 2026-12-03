import dns from "node:dns/promises"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

/**
 * Résolution multi-protocoles du nom d'hôte :
 * 1. DNS inverse classique (PTR)
 * 2. mDNS via avahi-resolve (Linux)
 */
export async function resolveHostname(ip: string): Promise<string | null> {
  // 1. Essai DNS inverse classique avec timeout court (600ms)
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

  // 2. Essai mDNS via avahi-resolve avec AbortSignal timeout
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 600)

    const { stdout } = await execFileAsync(
      "/usr/bin/avahi-resolve",
      ["-a", ip],
      { signal: controller.signal }
    )
    clearTimeout(timer)

    if (stdout) {
      // Format typique: "172.16.30.1\trouter.local"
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
