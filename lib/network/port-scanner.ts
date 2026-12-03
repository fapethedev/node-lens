import net from "node:net"

export interface OpenPort {
  port: number
  service: string
  isRisky?: boolean
  description?: string
}

export const COMMON_PORTS: {
  port: number
  service: string
  isRisky?: boolean
  description?: string
}[] = [
  {
    port: 21,
    service: "FTP",
    isRisky: true,
    description: "Transfert de fichiers non chiffré",
  },
  { port: 22, service: "SSH", description: "Accès console sécurisé" },
  {
    port: 23,
    service: "Telnet",
    isRisky: true,
    description: "Protocole non chiffré - Risque d'interception",
  },
  { port: 53, service: "DNS", description: "Service de noms de domaine" },
  {
    port: 80,
    service: "HTTP",
    description: "Serveur Web standard (non chiffré)",
  },
  { port: 443, service: "HTTPS", description: "Serveur Web sécurisé SSL/TLS" },
  {
    port: 445,
    service: "SMB / Windows Share",
    isRisky: true,
    description: "Partage de fichiers / Vulnérabilités potentielles",
  },
  { port: 554, service: "RTSP", description: "Flux vidéo caméra IP" },
  { port: 1883, service: "MQTT", description: "Courtier messages IoT" },
  {
    port: 3000,
    service: "Node / Web Dev",
    description: "Serveur applicatif ou de développement",
  },
  { port: 3389, service: "RDP", description: "Bureau à distance Windows" },
  {
    port: 5000,
    service: "UPnP / Docker / Flask",
    description: "Service UPnP ou API locale",
  },
  { port: 8000, service: "HTTP-Alt", description: "Serveur web alternatif" },
  {
    port: 8080,
    service: "HTTP-Proxy / Admin",
    description: "Interface de gestion ou proxy",
  },
  {
    port: 8443,
    service: "HTTPS-Alt",
    description: "Interface web sécurisée alternative",
  },
  {
    port: 9000,
    service: "Portainer / API",
    description: "Gestionnaire de conteneurs",
  },
  {
    port: 9100,
    service: "JetDirect (Imprimante)",
    description: "Port d'impression réseau brut",
  },
]

function checkPort(
  host: string,
  port: number,
  timeoutMs: number = 500
): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket()
    let resolved = false

    socket.setTimeout(timeoutMs)

    socket.on("connect", () => {
      if (!resolved) {
        resolved = true
        socket.destroy()
        resolve(true)
      }
    })

    socket.on("timeout", () => {
      if (!resolved) {
        resolved = true
        socket.destroy()
        resolve(false)
      }
    })

    socket.on("error", () => {
      if (!resolved) {
        resolved = true
        socket.destroy()
        resolve(false)
      }
    })

    try {
      socket.connect(port, host)
    } catch {
      resolve(false)
    }
  })
}

export async function scanPorts(
  host: string,
  targetPorts?: number[],
  concurrency: number = 8
): Promise<OpenPort[]> {
  const portsToScan =
    targetPorts && targetPorts.length > 0
      ? targetPorts.map((p) => {
          const found = COMMON_PORTS.find((cp) => cp.port === p)
          return found || { port: p, service: `TCP-${p}` }
        })
      : COMMON_PORTS

  const results: OpenPort[] = []
  const queue = [...portsToScan]

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift()
      if (!item) break

      const isOpen = await checkPort(host, item.port, 600)
      if (isOpen) {
        results.push(item)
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
