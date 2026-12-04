import { describe, expect, it } from "vitest"
import {
  getOuiDatabaseSize,
  isRandomizedMac,
  lookupVendor,
} from "@/lib/network/oui"
import { inferDeviceCategory } from "@/lib/network/device-category"

describe("IEEE OUI lookup & device categorization", () => {
  it("loads the bundled offline IEEE OUI dataset (> 40,000 entries)", () => {
    expect(getOuiDatabaseSize()).toBeGreaterThan(40000)
  })

  it("resolves known vendors and flags locally administered randomized MACs", () => {
    expect(lookupVendor("b8:27:eb:01:02:03").toLowerCase()).toContain(
      "raspberry"
    )
    expect(isRandomizedMac("da:a1:19:11:22:33")).toBe(true)
    expect(isRandomizedMac("b8:27:eb:11:22:33")).toBe(false)
    expect(lookupVendor("02:11:22:33:44:55")).toContain("aléatoire")
  })

  it("infers device categories from gateway, ports, and vendor metadata", () => {
    expect(inferDeviceCategory({ isGateway: true })).toBe("router")
    expect(inferDeviceCategory({ openPorts: [9100] })).toBe("printer")
    expect(inferDeviceCategory({ openPorts: [554] })).toBe("camera")
    expect(inferDeviceCategory({ openPorts: [1883] })).toBe("iot")
    expect(inferDeviceCategory({ openPorts: [5432] })).toBe("server")
    expect(
      inferDeviceCategory({ vendor: "Espressif Inc.", hostname: "sensor" })
    ).toBe("iot")
  })
})
