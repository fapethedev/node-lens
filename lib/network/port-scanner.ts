import net from "node:net"

export type PortProfile = "quick" | "iot" | "server" | "custom"

export interface PortDefinition {
  port: number
  service: string
  isRisky?: boolean
  description?: string
}

export interface OpenPort extends PortDefinition {
  banner?: string | null
}

export const PORT_DEFINITIONS: Record<number, PortDefinition> = {
  21: {
    port: 21,
    service: "FTP",
    isRisky: true,
    description: "Transfert de fichiers non chiffré",
  },
  22: { port: 22, service: "SSH", description: "Accès console sécurisé" },
  23: {
    port: 23,
    service: "Telnet",
    isRisky: true,
    description: "Protocole non chiffré - Risque d'interception",
  },
  25: { port: 25, service: "SMTP", description: "Serveur de messagerie" },
  53: { port: 53, service: "DNS", description: "Service de noms de domaine" },
  80: {
    port: 80,
    service: "HTTP",
    description: "Serveur Web standard (non chiffré)",
  },
  111: { port: 111, service: "RPCbind", description: "Portmapper NFS/RPC" },
  139: {
    port: 139,
    service: "NetBIOS",
    isRisky: true,
    description: "Partage réseau hérité",
  },
  443: { port: 443, service: "HTTPS", description: "Serveur Web SSL/TLS" },
  445: {
    port: 445,
    service: "SMB / Windows Share",
    isRisky: true,
    description: "Partage de fichiers / Vulnérabilités potentielles",
  },
  548: { port: 548, service: "AFP", description: "Partage Apple Filing" },
  554: { port: 554, service: "RTSP", description: "Flux vidéo caméra IP" },
  631: {
    port: 631,
    service: "IPP / CUPS",
    description: "Serveur d'impression",
  },
  1883: { port: 1883, service: "MQTT", description: "Courtier messages IoT" },
  1900: {
    port: 1900,
    service: "UPnP / SSDP",
    description: "Découverte multimédia",
  },
  2049: {
    port: 2049,
    service: "NFS",
    description: "Système de fichiers réseau",
  },
  2375: {
    port: 2375,
    service: "Docker API",
    isRisky: true,
    description: "API Docker non chiffrée exposée",
  },
  2376: { port: 2376, service: "Docker TLS", description: "API Docker TLS" },
  3000: {
    port: 3000,
    service: "Node / Web Dev",
    description: "Serveur applicatif ou de développement",
  },
  3306: {
    port: 3306,
    service: "MySQL / MariaDB",
    description: "Base de données",
  },
  3389: {
    port: 3389,
    service: "RDP",
    description: "Bureau à distance Windows",
  },
  5000: {
    port: 5000,
    service: "UPnP / Flask",
    description: "Service UPnP ou API locale",
  },
  5353: {
    port: 5353,
    service: "mDNS",
    description: "Découverte Bonjour/Avahi",
  },
  5432: { port: 5432, service: "PostgreSQL", description: "Base de données" },
  5683: { port: 5683, service: "CoAP", description: "Protocole IoT contraint" },
  5900: {
    port: 5900,
    service: "VNC",
    isRisky: true,
    description: "Bureau à distance VNC",
  },
  6379: {
    port: 6379,
    service: "Redis",
    isRisky: true,
    description: "Cache mémoire (souvent sans auth)",
  },
  6668: {
    port: 6668,
    service: "Tuya / IoT",
    description: "Contrôle local Tuya",
  },
  8000: {
    port: 8000,
    service: "HTTP-Alt",
    description: "Serveur web alternatif",
  },
  8008: { port: 8008, service: "Chromecast / HTTP", description: "Cast / Web" },
  8080: {
    port: 8080,
    service: "HTTP-Proxy / Admin",
    description: "Interface de gestion ou proxy",
  },
  8443: {
    port: 8443,
    service: "HTTPS-Alt",
    description: "Interface web sécurisée alternative",
  },
  8883: {
    port: 8883,
    service: "MQTT-TLS",
    description: "Courtier IoT chiffré",
  },
  9000: {
    port: 9000,
    service: "Portainer / API",
    description: "Gestionnaire de conteneurs",
  },
  9090: {
    port: 9090,
    service: "Cockpit / Prometheus",
    description: "Admin / Metrics",
  },
  9100: {
    port: 9100,
    service: "JetDirect (Imprimante)",
    description: "Port d'impression réseau brut",
  },
  27017: {
    port: 27017,
    service: "MongoDB",
    description: "Base de données NoSQL",
  },
}

export const PORT_PROFILES: Record<Exclude<PortProfile, "custom">, number[]> = {
  quick: [
    21, 22, 23, 53, 80, 443, 445, 554, 1883, 3000, 3389, 5000, 8000, 8080, 8443,
    9000, 9100,
  ],
  iot: [
    23, 80, 443, 554, 1883, 1900, 5000, 5353, 5683, 6668, 8008, 8080, 8443,
    8883, 9000,
  ],
  server: [
    21, 22, 25, 53, 80, 111, 139, 443, 445, 548, 631, 2049, 2375, 2376, 3306,
    3389, 5432, 5900, 6379, 8080, 8443, 9090, 27017,
  ],
}

export const COMMON_PORTS: PortDefinition[] = PORT_PROFILES.quick.map(
  (p) => PORT_DEFINITIONS[p]
)

export const RISKY_PORT_NUMBERS = new Set(
  Object.values(PORT_DEFINITIONS)
    .filter((d) => d.isRisky)
    .map((d) => d.port)
)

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
      `${statusLine ? `${statusLine} • ` : ""}${serverMatch[1]}`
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
