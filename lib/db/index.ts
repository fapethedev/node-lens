import Database from "better-sqlite3"
import path from "node:path"
import fs from "node:fs"
import { getDataDir } from "../security/auth"

export interface DeviceRecord {
  mac: string
  ip: string
  hostname: string | null
  custom_name: string | null
  vendor: string | null
  device_type?: string | null
  is_self?: number
  status: "online" | "offline"
  first_seen: string
  last_seen: string
  is_known: number
  notes: string | null
  open_ports?: {
    port: number
    service: string
    banner?: string | null
    scanned_at: string
  }[]
}

export interface PortScanRecord {
  id?: number
  mac: string
  port: number
  service: string
  banner?: string | null
  status: string
  scanned_at: string
}

export interface ScanSessionRecord {
  id: string
  started_at: string
  completed_at: string | null
  devices_count: number
  new_devices_count: number
  interface: string | null
  cidr: string | null
}

let dbInstance: Database.Database | null = null
let dbInstancePath: string | null = null

function runMigrations(db: Database.Database): void {
  const versionRow = db.pragma("user_version", { simple: true }) as number
  let currentVersion = Number(versionRow) || 0

  if (currentVersion < 1) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS devices (
        mac TEXT PRIMARY KEY,
        ip TEXT NOT NULL,
        hostname TEXT,
        custom_name TEXT,
        vendor TEXT,
        status TEXT DEFAULT 'online',
        first_seen TEXT NOT NULL,
        last_seen TEXT NOT NULL,
        is_known INTEGER DEFAULT 0,
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS port_scans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mac TEXT NOT NULL,
        port INTEGER NOT NULL,
        service TEXT,
        status TEXT NOT NULL,
        scanned_at TEXT NOT NULL,
        FOREIGN KEY(mac) REFERENCES devices(mac) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS scan_sessions (
        id TEXT PRIMARY KEY,
        started_at TEXT NOT NULL,
        completed_at TEXT,
        devices_count INTEGER DEFAULT 0,
        interface TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_devices_last_seen ON devices(last_seen);
      CREATE INDEX IF NOT EXISTS idx_devices_ip ON devices(ip);
      CREATE INDEX IF NOT EXISTS idx_port_scans_mac ON port_scans(mac);
    `)
    db.pragma("user_version = 1")
    currentVersion = 1
  }

  if (currentVersion < 2) {
    const deviceCols = db.prepare("PRAGMA table_info(devices)").all() as {
      name: string
    }[]
    const deviceColNames = new Set(deviceCols.map((c) => c.name))
    if (!deviceColNames.has("device_type")) {
      db.exec("ALTER TABLE devices ADD COLUMN device_type TEXT")
    }
    if (!deviceColNames.has("is_self")) {
      db.exec("ALTER TABLE devices ADD COLUMN is_self INTEGER DEFAULT 0")
    }

    const portCols = db.prepare("PRAGMA table_info(port_scans)").all() as {
      name: string
    }[]
    const portColNames = new Set(portCols.map((c) => c.name))
    if (!portColNames.has("banner")) {
      db.exec("ALTER TABLE port_scans ADD COLUMN banner TEXT")
    }

    const sessionCols = db
      .prepare("PRAGMA table_info(scan_sessions)")
      .all() as { name: string }[]
    const sessionColNames = new Set(sessionCols.map((c) => c.name))
    if (!sessionColNames.has("new_devices_count")) {
      db.exec(
        "ALTER TABLE scan_sessions ADD COLUMN new_devices_count INTEGER DEFAULT 0"
      )
    }
    if (!sessionColNames.has("cidr")) {
      db.exec("ALTER TABLE scan_sessions ADD COLUMN cidr TEXT")
    }

    db.pragma("user_version = 2")
  }
}

export function getDatabase(): Database.Database {
  const dataDir = getDataDir()
  const dbPath = path.join(dataDir, "nodelens.db")

  if (dbInstance && dbInstancePath === dbPath) {
    return dbInstance
  }

  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
  }

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 })
  }

  dbInstance = new Database(dbPath)
  dbInstancePath = dbPath

  dbInstance.pragma("journal_mode = WAL")
  dbInstance.pragma("synchronous = NORMAL")
  dbInstance.pragma("foreign_keys = ON")

  runMigrations(dbInstance)

  return dbInstance
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
    dbInstancePath = null
  }
}

export function upsertDiscoveredDevice(device: {
  mac: string
  ip: string
  hostname?: string | null
  vendor?: string | null
  deviceType?: string | null
  isSelf?: boolean
}): { isNew: boolean; device: DeviceRecord } {
  const db = getDatabase()
  const now = new Date().toISOString()
  const normalizedMac = device.mac.toLowerCase()
  const isSelfFlag = device.isSelf ? 1 : 0

  const existing = db
    .prepare("SELECT * FROM devices WHERE mac = ?")
    .get(normalizedMac) as DeviceRecord | undefined

  if (!existing) {
    db.prepare(
      `
      INSERT INTO devices (
        mac, ip, hostname, vendor, device_type, is_self, status, first_seen, last_seen, is_known
      )
      VALUES (?, ?, ?, ?, ?, ?, 'online', ?, ?, ?)
    `
    ).run(
      normalizedMac,
      device.ip,
      device.hostname || null,
      device.vendor || null,
      device.deviceType || null,
      isSelfFlag,
      now,
      now,
      isSelfFlag
    )

    const created = getDeviceByMac(normalizedMac) as DeviceRecord
    return { isNew: true, device: created }
  }

  db.prepare(
    `
    UPDATE devices
    SET ip = ?,
        hostname = COALESCE(?, hostname),
        vendor = COALESCE(?, vendor),
        device_type = COALESCE(?, device_type),
        is_self = CASE WHEN ? = 1 THEN 1 ELSE is_self END,
        is_known = CASE WHEN ? = 1 THEN 1 ELSE is_known END,
        status = 'online',
        last_seen = ?
    WHERE mac = ?
  `
  ).run(
    device.ip,
    device.hostname || null,
    device.vendor || null,
    device.deviceType || null,
    isSelfFlag,
    isSelfFlag,
    now,
    normalizedMac
  )

  const updated = getDeviceByMac(normalizedMac) as DeviceRecord
  return { isNew: false, device: updated }
}

/**
 * Marks devices absent from the latest full scan as offline.
 */
export function markOfflineDevicesExcept(activeMacs: string[]): number {
  const db = getDatabase()
  const normalized = activeMacs.map((m) => m.toLowerCase())

  if (normalized.length === 0) {
    const info = db
      .prepare("UPDATE devices SET status = 'offline' WHERE status = 'online'")
      .run()
    return info.changes
  }

  const placeholders = normalized.map(() => "?").join(", ")
  const info = db
    .prepare(
      `UPDATE devices SET status = 'offline' WHERE status = 'online' AND mac NOT IN (${placeholders})`
    )
    .run(...normalized)
  return info.changes
}

export function getAllDevices(): DeviceRecord[] {
  const db = getDatabase()
  const devices = db
    .prepare(
      `
      SELECT * FROM devices
      ORDER BY CASE WHEN status = 'online' THEN 0 ELSE 1 END ASC, last_seen DESC
    `
    )
    .all() as DeviceRecord[]

  const getPorts = db.prepare(
    "SELECT port, service, banner, scanned_at FROM port_scans WHERE mac = ? ORDER BY port ASC"
  )

  return devices.map((d) => ({
    ...d,
    open_ports: getPorts.all(d.mac) as {
      port: number
      service: string
      banner?: string | null
      scanned_at: string
    }[],
  }))
}

export function getDeviceByMac(mac: string): DeviceRecord | null {
  const db = getDatabase()
  const normalizedMac = mac.toLowerCase()
  const device = db
    .prepare("SELECT * FROM devices WHERE mac = ?")
    .get(normalizedMac) as DeviceRecord | undefined

  if (!device) return null

  const ports = db
    .prepare(
      "SELECT port, service, banner, scanned_at FROM port_scans WHERE mac = ? ORDER BY port ASC"
    )
    .all(normalizedMac) as {
    port: number
    service: string
    banner?: string | null
    scanned_at: string
  }[]

  return { ...device, open_ports: ports }
}

export function updateDeviceInfo(
  mac: string,
  updates: {
    customName?: string | null
    notes?: string | null
    isKnown?: boolean
    deviceType?: string | null
  }
): DeviceRecord | null {
  const db = getDatabase()
  const normalizedMac = mac.toLowerCase()

  const current = db
    .prepare("SELECT * FROM devices WHERE mac = ?")
    .get(normalizedMac) as DeviceRecord | undefined
  if (!current) return null

  const newCustomName =
    updates.customName !== undefined ? updates.customName : current.custom_name
  const newNotes = updates.notes !== undefined ? updates.notes : current.notes
  const newIsKnown =
    updates.isKnown !== undefined ? (updates.isKnown ? 1 : 0) : current.is_known
  const newDeviceType =
    updates.deviceType !== undefined ? updates.deviceType : current.device_type

  db.prepare(
    `
    UPDATE devices
    SET custom_name = ?, notes = ?, is_known = ?, device_type = ?
    WHERE mac = ?
  `
  ).run(newCustomName, newNotes, newIsKnown, newDeviceType, normalizedMac)

  return getDeviceByMac(normalizedMac)
}

export function deleteDeviceByMac(mac: string): boolean {
  const db = getDatabase()
  const info = db
    .prepare("DELETE FROM devices WHERE mac = ?")
    .run(mac.toLowerCase())
  return info.changes > 0
}

export function savePortScanResults(
  mac: string,
  openPorts: { port: number; service: string; banner?: string | null }[]
): { newlyOpenedPorts: number[] } {
  const db = getDatabase()
  const normalizedMac = mac.toLowerCase()
  const now = new Date().toISOString()

  const previousRows = db
    .prepare("SELECT port FROM port_scans WHERE mac = ?")
    .all(normalizedMac) as { port: number }[]
  const previousSet = new Set(previousRows.map((r) => r.port))
  const newlyOpenedPorts = openPorts
    .map((p) => p.port)
    .filter((port) => previousSet.size > 0 && !previousSet.has(port))

  const deleteExisting = db.prepare("DELETE FROM port_scans WHERE mac = ?")
  const insertPort = db.prepare(`
    INSERT INTO port_scans (mac, port, service, banner, status, scanned_at)
    VALUES (?, ?, ?, ?, 'open', ?)
  `)

  const transaction = db.transaction(() => {
    deleteExisting.run(normalizedMac)
    for (const p of openPorts) {
      insertPort.run(normalizedMac, p.port, p.service, p.banner || null, now)
    }
  })

  transaction()
  return { newlyOpenedPorts }
}

export function recordScanSession(session: {
  id: string
  started_at: string
  completed_at: string
  devices_count: number
  new_devices_count?: number
  interface: string
  cidr?: string | null
}): void {
  const db = getDatabase()
  db.prepare(
    `
    INSERT OR REPLACE INTO scan_sessions (
      id, started_at, completed_at, devices_count, new_devices_count, interface, cidr
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `
  ).run(
    session.id,
    session.started_at,
    session.completed_at,
    session.devices_count,
    session.new_devices_count ?? 0,
    session.interface,
    session.cidr || null
  )
}

export function getScanSessions(limit: number = 30): ScanSessionRecord[] {
  const db = getDatabase()
  return db
    .prepare("SELECT * FROM scan_sessions ORDER BY started_at DESC LIMIT ?")
    .all(limit) as ScanSessionRecord[]
}
