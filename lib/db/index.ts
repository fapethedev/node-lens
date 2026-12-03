import Database from "better-sqlite3"
import path from "node:path"
import fs from "node:fs"

export interface DeviceRecord {
  mac: string
  ip: string
  hostname: string | null
  custom_name: string | null
  vendor: string | null
  status: "online" | "offline"
  first_seen: string
  last_seen: string
  is_known: number
  notes: string | null
  open_ports?: { port: number; service: string; scanned_at: string }[]
}

export interface PortScanRecord {
  id?: number
  mac: string
  port: number
  service: string
  status: string
  scanned_at: string
}

let dbInstance: Database.Database | null = null

export function getDatabase(): Database.Database {
  if (dbInstance) return dbInstance

  const dataDir = path.join(process.cwd(), "data")
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }

  const dbPath = path.join(dataDir, "nodelens.db")
  dbInstance = new Database(dbPath)

  dbInstance.pragma("journal_mode = WAL")
  dbInstance.pragma("synchronous = NORMAL")

  // Initialize tables
  dbInstance.exec(`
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

  return dbInstance
}

export function upsertDiscoveredDevice(device: {
  mac: string
  ip: string
  hostname?: string | null
  vendor?: string | null
}): { isNew: boolean; device: DeviceRecord } {
  const db = getDatabase()
  const now = new Date().toISOString()
  const normalizedMac = device.mac.toLowerCase()

  const existing = db
    .prepare("SELECT * FROM devices WHERE mac = ?")
    .get(normalizedMac) as DeviceRecord | undefined

  if (!existing) {
    db.prepare(
      `
      INSERT INTO devices (mac, ip, hostname, vendor, status, first_seen, last_seen, is_known)
      VALUES (?, ?, ?, ?, 'online', ?, ?, 0)
    `
    ).run(
      normalizedMac,
      device.ip,
      device.hostname || null,
      device.vendor || null,
      now,
      now
    )

    const created = db
      .prepare("SELECT * FROM devices WHERE mac = ?")
      .get(normalizedMac) as DeviceRecord

    return { isNew: true, device: created }
  } else {
    db.prepare(
      `
      UPDATE devices
      SET ip = ?,
          hostname = COALESCE(?, hostname),
          vendor = COALESCE(?, vendor),
          status = 'online',
          last_seen = ?
      WHERE mac = ?
    `
    ).run(
      device.ip,
      device.hostname || null,
      device.vendor || null,
      now,
      normalizedMac
    )

    const updated = db
      .prepare("SELECT * FROM devices WHERE mac = ?")
      .get(normalizedMac) as DeviceRecord

    return { isNew: false, device: updated }
  }
}

export function getAllDevices(): DeviceRecord[] {
  const db = getDatabase()
  const devices = db
    .prepare("SELECT * FROM devices ORDER BY status ASC, last_seen DESC")
    .all() as DeviceRecord[]

  const getPorts = db.prepare(
    "SELECT port, service, scanned_at FROM port_scans WHERE mac = ? ORDER BY port ASC"
  )

  return devices.map((d) => ({
    ...d,
    open_ports: getPorts.all(d.mac) as {
      port: number
      service: string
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
      "SELECT port, service, scanned_at FROM port_scans WHERE mac = ? ORDER BY port ASC"
    )
    .all(normalizedMac) as {
    port: number
    service: string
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

  db.prepare(
    `
    UPDATE devices
    SET custom_name = ?, notes = ?, is_known = ?
    WHERE mac = ?
  `
  ).run(newCustomName, newNotes, newIsKnown, normalizedMac)

  return getDeviceByMac(normalizedMac)
}

export function savePortScanResults(
  mac: string,
  openPorts: { port: number; service: string }[]
): void {
  const db = getDatabase()
  const normalizedMac = mac.toLowerCase()
  const now = new Date().toISOString()

  const deleteExisting = db.prepare("DELETE FROM port_scans WHERE mac = ?")
  const insertPort = db.prepare(`
    INSERT INTO port_scans (mac, port, service, status, scanned_at)
    VALUES (?, ?, ?, 'open', ?)
  `)

  const transaction = db.transaction(() => {
    deleteExisting.run(normalizedMac)
    for (const p of openPorts) {
      insertPort.run(normalizedMac, p.port, p.service, now)
    }
  })

  transaction()
}

export function recordScanSession(session: {
  id: string
  started_at: string
  completed_at: string
  devices_count: number
  interface: string
}): void {
  const db = getDatabase()
  db.prepare(
    `
    INSERT OR REPLACE INTO scan_sessions (id, started_at, completed_at, devices_count, interface)
    VALUES (?, ?, ?, ?, ?)
  `
  ).run(
    session.id,
    session.started_at,
    session.completed_at,
    session.devices_count,
    session.interface
  )
}
