import { describe, expect, it } from "vitest"
import {
  parseNmcliFrequency,
  parseNmcliSecurity,
  splitNmcliLine,
} from "@/lib/network/wifi"

describe("nmcli Wi-Fi parsers", () => {
  it("splits nmcli -t lines respecting escaped colons", () => {
    const parts = splitNmcliLine(
      "*:My\\:Home\\:WiFi:aa\\:bb\\:cc\\:dd\\:ee\\:ff:84"
    )
    expect(parts).toEqual(["*", "My:Home:WiFi", "aa:bb:cc:dd:ee:ff", "84"])
  })

  it("classifies 2.4 GHz, 5 GHz, and 6 GHz frequencies", () => {
    expect(parseNmcliFrequency("2412 MHz")).toBe("2.4 GHz")
    expect(parseNmcliFrequency("5180 MHz")).toBe("5 GHz")
    expect(parseNmcliFrequency("5955 MHz")).toBe("6 GHz")
  })

  it("detects unencrypted and weak Wi-Fi security profiles", () => {
    expect(parseNmcliSecurity("--")).toMatchObject({
      isEncrypted: false,
      isWeakSecurity: true,
    })
    expect(parseNmcliSecurity("WEP")).toMatchObject({
      isEncrypted: true,
      isWeakSecurity: true,
    })
    expect(parseNmcliSecurity("WPA2 WPA3")).toMatchObject({
      isEncrypted: true,
      isWeakSecurity: false,
    })
  })
})
