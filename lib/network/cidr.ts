export interface ParsedCidr {
  ip: string
  prefixLen: number
  networkInt: number
  broadcastInt: number
  networkIp: string
  broadcastIp: string
  networkCidr: string
  hostCount: number
}

export function ipToInt(ip: string): number | null {
  const parts = ip.trim().split(".")
  if (parts.length !== 4) return null

  let result = 0
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null
    const num = Number(part)
    if (num < 0 || num > 255) return null
    result = ((result << 8) | num) >>> 0
  }
  return result
}

export function intToIp(num: number): string {
  const unsigned = num >>> 0
  return [
    (unsigned >>> 24) & 0xff,
    (unsigned >>> 16) & 0xff,
    (unsigned >>> 8) & 0xff,
    unsigned & 0xff,
  ].join(".")
}

export function parseCidr(cidr: string): ParsedCidr | null {
  const [ipPart, prefixPart] = cidr.trim().split("/")
  if (!ipPart || !prefixPart || !/^\d+$/.test(prefixPart)) {
    return null
  }

  const ipInt = ipToInt(ipPart)
  const prefixLen = Number(prefixPart)
  if (ipInt === null || prefixLen < 0 || prefixLen > 32) {
    return null
  }

  const mask = prefixLen === 0 ? 0 : (0xffffffff << (32 - prefixLen)) >>> 0
  const networkInt = (ipInt & mask) >>> 0
  const broadcastInt = (networkInt | (~mask >>> 0)) >>> 0

  const hostCount =
    prefixLen === 32
      ? 1
      : prefixLen === 31
        ? 2
        : Math.max(0, broadcastInt - networkInt - 1)

  const networkIp = intToIp(networkInt)
  return {
    ip: ipPart.trim(),
    prefixLen,
    networkInt,
    broadcastInt,
    networkIp,
    broadcastIp: intToIp(broadcastInt),
    networkCidr: `${networkIp}/${prefixLen}`,
    hostCount,
  }
}

export function computeBroadcastIp(
  ip: string,
  prefixLen: number = 24
): string | null {
  const parsed = parseCidr(`${ip}/${prefixLen}`)
  return parsed ? parsed.broadcastIp : null
}

/**
 * Expand all scannable host IPv4 addresses within a CIDR block (bounded by maxHosts).
 */
export function expandCidrHosts(
  cidr: string,
  options?: { excludeIp?: string | null; maxHosts?: number }
): string[] {
  const parsed = parseCidr(cidr)
  if (!parsed) return []

  const maxHosts = options?.maxHosts ?? 4094
  const excludeIp = options?.excludeIp?.trim() || null

  if (parsed.prefixLen === 32) {
    return parsed.ip === excludeIp ? [] : [parsed.ip]
  }

  const start =
    parsed.prefixLen === 31 ? parsed.networkInt : parsed.networkInt + 1
  const end =
    parsed.prefixLen === 31 ? parsed.broadcastInt : parsed.broadcastInt - 1

  const ips: string[] = []
  for (
    let current = start;
    current <= end && ips.length < maxHosts;
    current++
  ) {
    const candidate = intToIp(current)
    if (candidate !== excludeIp) {
      ips.push(candidate)
    }
  }
  return ips
}
