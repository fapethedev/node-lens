import { describe, expect, it } from "vitest"
import {
  cidrSchema,
  interfaceNameSchema,
  macSchema,
  pingTestSchema,
  portScanRequestSchema,
  setupPasswordSchema,
  ssidSchema,
  wifiConnectSchema,
  wolRequestSchema,
} from "@/lib/security/validator"

describe("Zod request & network validators", () => {
  it("validates IPv4 CIDR bounds (/20 to /32) and rejects out-of-range masks", () => {
    expect(cidrSchema.safeParse("192.168.1.0/24").success).toBe(true)
    expect(cidrSchema.safeParse("10.0.0.0/8").success).toBe(false)
    expect(cidrSchema.safeParse("999.0.0.1/24").success).toBe(false)
  })

  it("normalizes valid MAC addresses to lowercase colon format", () => {
    const parsed = macSchema.safeParse("AA-BB-CC-DD-EE-FF")
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data).toBe("aa:bb:cc:dd:ee:ff")
    }
    expect(macSchema.safeParse("bad-mac").success).toBe(false)
  })

  it("rejects shell injection metacharacters in SSID and validates interface names", () => {
    expect(ssidSchema.safeParse("My_Home-WiFi 5G").success).toBe(true)
    expect(ssidSchema.safeParse("Evil;rm -rf /").success).toBe(false)
    expect(interfaceNameSchema.safeParse("wlan0").success).toBe(true)
    expect(interfaceNameSchema.safeParse("eth0;cat /etc/passwd").success).toBe(
      false
    )
  })

  it("validates Wi-Fi connect, port-scan, WoL, ping, and setup schemas", () => {
    expect(
      wifiConnectSchema.safeParse({
        ssid: "CorpNet",
        password: "secret",
        hidden: true,
        bssid: "11:22:33:44:55:66",
      }).success
    ).toBe(true)

    expect(
      portScanRequestSchema.safeParse({
        ip: "192.168.1.50",
        profile: "iot",
      }).success
    ).toBe(true)

    expect(
      wolRequestSchema.safeParse({ mac: "11:22:33:44:55:66" }).success
    ).toBe(true)

    expect(
      pingTestSchema.safeParse({ ip: "192.168.1.1", count: 4 }).success
    ).toBe(true)
    expect(
      pingTestSchema.safeParse({ ip: "192.168.1.1", count: 99 }).success
    ).toBe(false)

    expect(setupPasswordSchema.safeParse({ password: "short" }).success).toBe(
      false
    )
    expect(
      setupPasswordSchema.safeParse({ password: "strong-password-123" }).success
    ).toBe(true)
  })
})
