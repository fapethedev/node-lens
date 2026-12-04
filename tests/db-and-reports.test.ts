import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import {
  closeDatabase,
  deleteDeviceByMac,
  getAllDevices,
  getDeviceByMac,
  getScanSessions,
  markOfflineDevicesExcept,
  recordScanSession,
  savePortScanResults,
  updateDeviceInfo,
  upsertDiscoveredDevice,
} from "@/lib/db"
import {
  exportAuditAsMarkdown,
  exportDevicesAsCsv,
  exportDevicesAsJson,
} from "@/lib/export/reports"

describe("SQLite WAL inventory lifecycle & local export formatters", () => {
  let tmpDir = ""

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nodelens-db-test-"))
    process.env.NODELENS_DATA_DIR = tmpDir
    closeDatabase()
  })

  afterEach(() => {
    closeDatabase()
    delete process.env.NODELENS_DATA_DIR
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })

  it("persists devices, sorts online before offline, diffs newly opened ports, and tracks sessions", () => {
    const first = upsertDiscoveredDevice({
      mac: "AA:BB:CC:11:22:33",
      ip: "192.168.1.10",
      hostname: "nas.lan",
      vendor: "Synology Inc.",
      deviceType: "server",
    })
    expect(first.isNew).toBe(true)

    upsertDiscoveredDevice({
      mac: "24:6f:28:aa:bb:cc",
      ip: "192.168.1.25",
      hostname: "=CMD()formula",
      vendor: "Espressif Inc.",
      deviceType: "iot",
    })

    const offlineChanges = markOfflineDevicesExcept(["aa:bb:cc:11:22:33"])
    expect(offlineChanges).toBe(1)

    const all = getAllDevices()
    expect(all[0].mac).toBe("aa:bb:cc:11:22:33")
    expect(all[0].status).toBe("online")
    expect(all[1].status).toBe("offline")

    updateDeviceInfo("aa:bb:cc:11:22:33", {
      customName: "Core NAS",
      isKnown: true,
    })
    expect(getDeviceByMac("aa:bb:cc:11:22:33")?.custom_name).toBe("Core NAS")

    savePortScanResults("aa:bb:cc:11:22:33", [{ port: 22, service: "SSH" }])
    const diff = savePortScanResults("aa:bb:cc:11:22:33", [
      { port: 22, service: "SSH" },
      { port: 80, service: "HTTP", banner: "nginx" },
    ])
    expect(diff.newlyOpenedPorts).toEqual([80])

    recordScanSession({
      id: "sess-1",
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      devices_count: 2,
      new_devices_count: 2,
      interface: "wlan0",
      cidr: "192.168.1.0/24",
    })
    const sessions = getScanSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0].cidr).toBe("192.168.1.0/24")

    const csv = exportDevicesAsCsv(getAllDevices())
    expect(csv).toContain("'=CMD()formula")
    const json = exportDevicesAsJson(getAllDevices(), null)
    expect(JSON.parse(json).totalDevices).toBe(2)
    const md = exportAuditAsMarkdown(getAllDevices(), null, sessions)
    expect(md).toContain("Core NAS")

    expect(deleteDeviceByMac("24:6f:28:aa:bb:cc")).toBe(true)
    expect(getDeviceByMac("24:6f:28:aa:bb:cc")).toBeNull()
  })
})
