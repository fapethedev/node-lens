import { describe, expect, it } from "vitest"
import {
  computeBroadcastIp,
  expandCidrHosts,
  intToIp,
  ipToInt,
  parseCidr,
} from "@/lib/network/cidr"

describe("CIDR & IPv4 utilities", () => {
  it("converts IPv4 dotted strings to 32-bit unsigned ints and back", () => {
    const int = ipToInt("192.168.1.42")
    expect(int).not.toBeNull()
    expect(intToIp(int!)).toBe("192.168.1.42")
    expect(ipToInt("256.0.0.1")).toBeNull()
    expect(ipToInt("not-an-ip")).toBeNull()
  })

  it("parses valid /24 CIDR and computes network, broadcast, and host count", () => {
    const parsed = parseCidr("192.168.10.55/24")
    expect(parsed).not.toBeNull()
    expect(parsed!.networkIp).toBe("192.168.10.0")
    expect(parsed!.broadcastIp).toBe("192.168.10.255")
    expect(parsed!.networkCidr).toBe("192.168.10.0/24")
    expect(parsed!.hostCount).toBe(254)
  })

  it("computes broadcast IP cleanly", () => {
    expect(computeBroadcastIp("10.0.1.5", 24)).toBe("10.0.1.255")
    expect(computeBroadcastIp("invalid", 24)).toBeNull()
  })

  it("expands /30 CIDR hosts excluding self IP when requested", () => {
    const hosts = expandCidrHosts("192.168.1.0/30", {
      excludeIp: "192.168.1.1",
    })
    expect(hosts).toEqual(["192.168.1.2"])
  })
})
