import { getAllDevices } from "../db"
import { runAdaptiveNetworkScan } from "./scanner"

export type WatchdogAlertType =
  "new_device" | "device_offline" | "device_online"

export interface WatchdogAlert {
  id: string
  type: WatchdogAlertType
  mac: string
  ip: string
  label: string
  message: string
  createdAt: string
  read: boolean
}

export interface WatchdogStatus {
  enabled: boolean
  intervalMinutes: number
  running: boolean
  lastRunAt: string | null
  nextRunAt: string | null
  alerts: WatchdogAlert[]
  unreadCount: number
}

const MAX_ALERTS = 50
let timerHandle: NodeJS.Timeout | null = null
let enabled = false
let intervalMinutes = 5
let running = false
let lastRunAt: string | null = null
let nextRunAt: string | null = null
let alerts: WatchdogAlert[] = []

function pushAlert(alert: Omit<WatchdogAlert, "id" | "createdAt" | "read">) {
  const entry: WatchdogAlert = {
    ...alert,
    id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    read: false,
  }
  alerts = [entry, ...alerts].slice(0, MAX_ALERTS)
}

export async function runWatchdogTick(): Promise<void> {
  if (running) return
  running = true

  try {
    const previousDevices = getAllDevices()
    const prevByMac = new Map(previousDevices.map((d) => [d.mac, d]))

    const discovered = await runAdaptiveNetworkScan()
    const discoveredMacs = new Set(discovered.map((d) => d.mac))

    for (const dev of discovered) {
      const prev = prevByMac.get(dev.mac)
      const label = dev.custom_name || dev.hostname || dev.ip
      if (!prev && dev.is_known === 0) {
        pushAlert({
          type: "new_device",
          mac: dev.mac,
          ip: dev.ip,
          label,
          message: `Nouvel appareil inconnu détecté : ${label} (${dev.mac})`,
        })
      } else if (prev && prev.status === "offline") {
        pushAlert({
          type: "device_online",
          mac: dev.mac,
          ip: dev.ip,
          label,
          message: `Appareil de retour en ligne : ${label}`,
        })
      }
    }

    for (const prev of previousDevices) {
      if (
        prev.status === "online" &&
        !discoveredMacs.has(prev.mac) &&
        prev.is_known === 1
      ) {
        const label = prev.custom_name || prev.hostname || prev.ip
        pushAlert({
          type: "device_offline",
          mac: prev.mac,
          ip: prev.ip,
          label,
          message: `Appareil approuvé passé hors ligne : ${label}`,
        })
      }
    }

    lastRunAt = new Date().toISOString()
    if (enabled) {
      nextRunAt = new Date(Date.now() + intervalMinutes * 60_000).toISOString()
    }
  } catch (err) {
    console.error("Erreur lors du cycle Watchdog:", err)
  } finally {
    running = false
  }
}

export function configureWatchdog(options: {
  enabled: boolean
  intervalMinutes?: number
}): WatchdogStatus {
  if (timerHandle) {
    clearInterval(timerHandle)
    timerHandle = null
  }

  enabled = options.enabled
  if (options.intervalMinutes !== undefined) {
    intervalMinutes = Math.max(1, Math.min(60, options.intervalMinutes))
  }

  if (enabled) {
    nextRunAt = new Date(Date.now() + intervalMinutes * 60_000).toISOString()
    timerHandle = setInterval(() => {
      void runWatchdogTick()
    }, intervalMinutes * 60_000)
    if (typeof timerHandle.unref === "function") {
      timerHandle.unref()
    }
  } else {
    nextRunAt = null
  }

  return getWatchdogStatus()
}

export function markAllWatchdogAlertsRead(): WatchdogStatus {
  alerts = alerts.map((a) => ({ ...a, read: true }))
  return getWatchdogStatus()
}

export function clearWatchdogAlerts(): WatchdogStatus {
  alerts = []
  return getWatchdogStatus()
}

export function getWatchdogStatus(): WatchdogStatus {
  return {
    enabled,
    intervalMinutes,
    running,
    lastRunAt,
    nextRunAt,
    alerts,
    unreadCount: alerts.filter((a) => !a.read).length,
  }
}
