import { describe, expect, it } from "vitest"
import {
  COMMON_PORTS,
  PORT_DEFINITIONS,
  PORT_PROFILES,
  RISKY_PORT_NUMBERS,
  extractHttpBanner,
  sanitizeBanner,
} from "@/lib/network/port-scanner"

describe("Port scanner definitions and banner helpers", () => {
  it("provides quick, iot, and server port profiles", () => {
    expect(PORT_PROFILES.quick.length).toBeGreaterThan(10)
    expect(PORT_PROFILES.iot).toContain(1883)
    expect(PORT_PROFILES.server).toContain(5432)
    expect(COMMON_PORTS.length).toBe(PORT_PROFILES.quick.length)
  })

  it("identifies risky cleartext ports accurately", () => {
    expect(RISKY_PORT_NUMBERS.has(21)).toBe(true)
    expect(RISKY_PORT_NUMBERS.has(23)).toBe(true)
    expect(RISKY_PORT_NUMBERS.has(445)).toBe(true)
    expect(RISKY_PORT_NUMBERS.has(443)).toBe(false)
    expect(PORT_DEFINITIONS[22].service).toBe("SSH")
  })

  it("sanitizes binary noise and caps banner length to 120 chars", () => {
    const clean = sanitizeBanner("SSH-2.0-OpenSSH_9.6\x00\x01\r\nExtra   text")
    expect(clean).toBe("SSH-2.0-OpenSSH_9.6 Extra text")
    expect(sanitizeBanner("\x00\x07\x1b")).toBeNull()
    const longBanner = sanitizeBanner("A".repeat(200))
    expect(longBanner?.length).toBe(120)
  })

  it("extracts HTTP status line and Server header cleanly", () => {
    const raw =
      "HTTP/1.1 200 OK\r\nDate: Thu, 01 Jan 2026\r\nServer: nginx/1.26.1\r\nContent-Length: 42\r\n\r\n"
    expect(extractHttpBanner(raw)).toBe("HTTP/1.1 200 OK | nginx/1.26.1")
    expect(extractHttpBanner("HTTP/1.1 404 Not Found\r\n\r\n")).toBe(
      "HTTP/1.1 404 Not Found"
    )
  })
})
