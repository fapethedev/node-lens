import dgram from "node:dgram"
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { resolveBinary } from "../system/binaries"
import { computeBroadcastIp } from "./cidr"
import { getWifiStatus } from "./wifi"

const execFileAsync = promisify(execFile)

export interface PingResult {
  ip: string
  reachable: boolean
  transmitted: number
  received: number
  packetLossPercent: number
  minMs: number | null
  avgMs: number | null
  maxMs: number | null
}

/**
 * Construit un Magic Packet Wake-on-LAN (102 octets : 6x 0xFF + 16x MAC)
 */
export function buildMagicPacket(mac: string): Buffer {
  const cleanHex = mac.replace(/[^0-9a-fA-F]/g, "")
  if (cleanHex.length !== 12) {
    throw new Error("Adresse MAC invalide pour Wake-on-LAN")
  }

  const macBytes = Buffer.from(cleanHex, "hex")
  const packet = Buffer.alloc(6 + 16 * 6)
  packet.fill(0xff, 0, 6)

  for (let i = 0; i < 16; i++) {
    macBytes.copy(packet, 6 + i * 6)
  }
  return packet
}

export async function sendWakeOnLan(
  mac: string,
  broadcastIp?: string
): Promise<{ mac: string; broadcastIp: string; sent: boolean }> {
  let targetBroadcast = broadcastIp

  if (!targetBroadcast) {
    const wifi = await getWifiStatus()
    if (wifi.ip) {
      targetBroadcast =
        computeBroadcastIp(wifi.ip, wifi.prefixLen || 24) || "255.255.255.255"
    } else {
      targetBroadcast = "255.255.255.255"
    }
  }

  const packet = buildMagicPacket(mac)

  await new Promise<void>((resolve, reject) => {
    const socket = dgram.createSocket("udp4")
    socket.once("error", (err) => {
      socket.close()
      reject(err)
    })
    socket.bind(() => {
      try {
        socket.setBroadcast(true)
        socket.send(packet, 0, packet.length, 9, targetBroadcast!, (err) => {
          socket.close()
          if (err) reject(err)
          else resolve()
        })
      } catch (err) {
        socket.close()
        reject(err)
      }
    })
  })

  return { mac: mac.toLowerCase(), broadcastIp: targetBroadcast, sent: true }
}

/**
 * Parse la sortie standard de `ping` Linux (supporte sorties EN et FR).
 */
export function parsePingOutput(ip: string, output: string): PingResult {
  const pktMatch = output.match(
    /(\d+)\s+(?:packets transmitted|paquets transmis)[^\d]+(\d+)\s+(?:received|reçus)/i
  )
  const lossMatch = output.match(/(\d+(?:\.\d+)?)%\s+(?:packet loss|perdus)/i)
  const rttMatch = output.match(
    /(?:rtt|round-trip)\s+min\/avg\/max(?:\/mdev)?\s*=\s*([\d.]+)\/([\d.]+)\/([\d.]+)/i
  )

  const transmitted = pktMatch ? Number(pktMatch[1]) : 0
  const received = pktMatch ? Number(pktMatch[2]) : 0
  const packetLossPercent = lossMatch
    ? Number(lossMatch[1])
    : transmitted > 0
      ? Math.round(((transmitted - received) / transmitted) * 100)
      : 100

  return {
    ip,
    reachable: received > 0,
    transmitted,
    received,
    packetLossPercent,
    minMs: rttMatch ? Number(rttMatch[1]) : null,
    avgMs: rttMatch ? Number(rttMatch[2]) : null,
    maxMs: rttMatch ? Number(rttMatch[3]) : null,
  }
}

export async function runPingTest(
  ip: string,
  count: number = 4
): Promise<PingResult> {
  const pingBin = resolveBinary("ping") || "ping"
  const safeCount = Math.max(1, Math.min(10, count))

  try {
    const { stdout } = await execFileAsync(
      pingBin,
      ["-c", String(safeCount), "-W", "1", ip],
      { timeout: safeCount * 1500 + 2000, env: { ...process.env, LC_ALL: "C" } }
    )
    return parsePingOutput(ip, stdout)
  } catch (err: unknown) {
    const stdout =
      err && typeof err === "object" && "stdout" in err
        ? String((err as { stdout?: string }).stdout || "")
        : ""
    if (stdout) {
      return parsePingOutput(ip, stdout)
    }
    return {
      ip,
      reachable: false,
      transmitted: safeCount,
      received: 0,
      packetLossPercent: 100,
      minMs: null,
      avgMs: null,
      maxMs: null,
    }
  }
}
