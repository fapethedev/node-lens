import net from "node:net"
import {
  PORT_DEFINITIONS,
  PORT_PROFILES,
  COMMON_PORTS,
  RISKY_PORT_NUMBERS,
  type PortProfile,
  type PortDefinition,
  type OpenPort,
} from "./port-constants"

export {
  PORT_DEFINITIONS,
  PORT_PROFILES,
  COMMON_PORTS,
  RISKY_PORT_NUMBERS,
  type PortProfile,
  type PortDefinition,
  type OpenPort,
}

const HTTP_PROBE_PORTS = new Set([80, 3000, 5000, 8000, 8008, 8080, 9000, 9090])
const GREETING_BANNER_PORTS = new Set([21, 22, 23, 25, 5900, 6379])

export function sanitizeBanner(raw: string): string | null {
  const printable = raw
    .replace(/[^\x20-\x7E\r\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (!printable) return null
  return printable.slice(0, 120)
}

export function extractHttpBanner(raw: string): string | null {
  const serverMatch = raw.match(/^Server:\s*(.+)$/im)
  const statusLine = raw.split(/\r?\n/)[0]?.trim()
  if (serverMatch?.[1]) {
    return sanitizeBanner(
      `${statusLine ? `${statusLine} | ` : ""}${serverMatch[1]}`
    )
  }
  return statusLine ? sanitizeBanner(statusLine) : null
}

function probePort(
  host: string,
  port: number,
  options?: { timeoutMs?: number; grabBanners?: boolean }
): Promise<{ open: boolean; banner?: string | null }> {
  const timeoutMs = options?.timeoutMs ?? 600
  const grabBanners = options?.grabBanners ?? true

  return new Promise((resolve) => {
    const socket = new net.Socket()
    let resolved = false
    let bannerTimeout: NodeJS.Timeout | null = null
    let received = ""

    const finish = (open: boolean, banner?: string | null) => {
      if (resolved) return
      resolved = true
      if (bannerTimeout) clearTimeout(bannerTimeout)
      socket.destroy()
      resolve({ open, banner })
    }

    socket.setTimeout(timeoutMs)

    socket.on("connect", () => {
      if (!grabBanners) {
        finish(true, null)
        return
      }

      if (HTTP_PROBE_PORTS.has(port)) {
        try {
          socket.write("HEAD / HTTP/1.0\r\nHost: localhost\r\n\r\n")
        } catch {
          finish(true, null)
          return
        }
        bannerTimeout = setTimeout(() => {
          finish(true, extractHttpBanner(received))
        }, 400)
      } else if (GREETING_BANNER_PORTS.has(port)) {
        bannerTimeout = setTimeout(() => {
          finish(true, sanitizeBanner(received))
        }, 400)
      } else {
        finish(true, null)
      }
    })

    socket.on("data", (chunk) => {
      received += chunk.toString("utf8")
      if (received.length >= 512) {
        const banner = HTTP_PROBE_PORTS.has(port)
          ? extractHttpBanner(received)
          : sanitizeBanner(received)
        finish(true, banner)
      }
    })

    socket.on("end", () => {
      if (received.length > 0) {
        const banner = HTTP_PROBE_PORTS.has(port)
          ? extractHttpBanner(received)
          : sanitizeBanner(received)
        finish(true, banner)
      }
    })

    socket.on("timeout", () => {
      if (received.length > 0) {
        finish(true, sanitizeBanner(received))
      } else {
        finish(false)
      }
    })

    socket.on("error", () => finish(false))

    try {
      socket.connect(port, host)
    } catch {
      finish(false)
    }
  })
}

export async function scanPorts(
  host: string,
  options?: {
    profile?: PortProfile
    targetPorts?: number[]
    concurrency?: number
    grabBanners?: boolean
  }
): Promise<OpenPort[]> {
  const profile = options?.profile ?? "quick"
  const concurrency = options?.concurrency ?? 8
  const grabBanners = options?.grabBanners ?? true

  let portList: number[]
  if (
    options?.targetPorts &&
    options.targetPorts.length > 0 &&
    (profile === "custom" || !options.profile)
  ) {
    portList = Array.from(new Set(options.targetPorts))
  } else if (profile !== "custom") {
    portList = PORT_PROFILES[profile]
  } else {
    portList = PORT_PROFILES.quick
  }

  const portsToScan: PortDefinition[] = portList.map(
    (p) => PORT_DEFINITIONS[p] || { port: p, service: `TCP-${p}` }
  )

  const results: OpenPort[] = []
  const queue = [...portsToScan]

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift()
      if (!item) break

      const probed = await probePort(host, item.port, {
        timeoutMs: 600,
        grabBanners,
      })
      if (probed.open) {
        results.push({ ...item, banner: probed.banner || null })
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, portsToScan.length) },
    () => worker()
  )
  await Promise.all(workers)

  return results.sort((a, b) => a.port - b.port)
}
