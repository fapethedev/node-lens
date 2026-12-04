import { describe, expect, it } from "vitest"
import {
  parseArpScanOutput,
  parseIpNeighJson,
  parseNmapGrepable,
  parseProcNetArp,
} from "@/lib/network/scanner"

describe("Linux subnet scanner output parsers", () => {
  it("parses `ip -j neigh` filtering FAILED and zeroed MAC entries", () => {
    const sample = JSON.stringify([
      { dst: "192.168.1.1", lladdr: "AA:BB:CC:DD:EE:01", state: ["REACHABLE"] },
      { dst: "192.168.1.2", lladdr: "00:00:00:00:00:00", state: ["STALE"] },
      { dst: "192.168.1.3", lladdr: "11:22:33:44:55:66", state: ["FAILED"] },
    ])
    expect(parseIpNeighJson(sample)).toEqual([
      { ip: "192.168.1.1", mac: "aa:bb:cc:dd:ee:01" },
    ])
  })

  it("parses /proc/net/arp ignoring 0x0 flags and all-zero MAC", () => {
    const content = [
      "IP address       HW type     Flags       HW address            Mask     Device",
      "192.168.1.1      0x1         0x2         aa:bb:cc:11:22:33     *        wlan0",
      "192.168.1.9      0x1         0x0         00:00:00:00:00:00     *        wlan0",
    ].join("\n")
    expect(parseProcNetArp(content)).toEqual([
      { ip: "192.168.1.1", mac: "aa:bb:cc:11:22:33" },
    ])
  })

  it("parses arp-scan stdout lines", () => {
    const out = [
      "Interface: wlan0, type: EN10MB",
      "192.168.1.10\tB8:27:EB:12:34:56\tRaspberry Pi Foundation",
      "192.168.1.11\t24:6f:28:aa:bb:cc\tEspressif Inc.",
    ].join("\n")
    expect(parseArpScanOutput(out)).toEqual([
      { ip: "192.168.1.10", mac: "b8:27:eb:12:34:56" },
      { ip: "192.168.1.11", mac: "24:6f:28:aa:bb:cc" },
    ])
  })

  it("parses nmap -oG grepable hosts marked Up", () => {
    const out = [
      "# Nmap 7.94 scan initiated",
      "Host: 192.168.1.1 (router.lan)\tStatus: Up",
      "Host: 192.168.1.2 ()\tStatus: Up",
      "Host: 192.168.1.3 ()\tStatus: Down",
    ].join("\n")
    expect(parseNmapGrepable(out)).toEqual([
      { ip: "192.168.1.1", hostname: "router.lan" },
      { ip: "192.168.1.2", hostname: undefined },
    ])
  })
})
