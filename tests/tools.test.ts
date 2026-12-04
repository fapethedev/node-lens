import { describe, expect, it } from "vitest"
import { buildMagicPacket, parsePingOutput } from "@/lib/network/tools"

describe("Wake-on-LAN & ICMP ping parsers", () => {
  it("builds a 102-byte WoL magic packet (6x FF + 16x MAC bytes)", () => {
    const pkt = buildMagicPacket("aa:bb:cc:11:22:33")
    expect(pkt.length).toBe(102)
    expect(pkt.subarray(0, 6)).toEqual(
      Buffer.from([0xff, 0xff, 0xff, 0xff, 0xff, 0xff])
    )
    expect(pkt.subarray(6, 12)).toEqual(
      Buffer.from([0xaa, 0xbb, 0xcc, 0x11, 0x22, 0x33])
    )
    expect(pkt.subarray(96, 102)).toEqual(
      Buffer.from([0xaa, 0xbb, 0xcc, 0x11, 0x22, 0x33])
    )
  })

  it("rejects malformed MAC addresses for Wake-on-LAN", () => {
    expect(() => buildMagicPacket("invalid-mac")).toThrow()
  })

  it("parses English and French Linux ping summaries", () => {
    const enOut = `PING 192.168.1.1 (192.168.1.1) 56(84) bytes of data.
4 packets transmitted, 4 received, 0% packet loss, time 3004ms
rtt min/avg/max/mdev = 0.410/0.620/0.950/0.210 ms`

    expect(parsePingOutput("192.168.1.1", enOut)).toEqual({
      ip: "192.168.1.1",
      reachable: true,
      transmitted: 4,
      received: 4,
      packetLossPercent: 0,
      minMs: 0.41,
      avgMs: 0.62,
      maxMs: 0.95,
    })

    const downOut = `4 paquets transmis, 0 reçus, 100% perdus, temps 3050ms`
    expect(parsePingOutput("192.168.1.99", downOut)).toEqual({
      ip: "192.168.1.99",
      reachable: false,
      transmitted: 4,
      received: 0,
      packetLossPercent: 100,
      minMs: null,
      avgMs: null,
      maxMs: null,
    })
  })
})
