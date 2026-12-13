"use client"

import * as React from "react"
import type { DeviceRecord, ScanSessionRecord } from "@/lib/db"
import type { NetworkInterfaceInfo } from "@/lib/network/interfaces"
import type { WatchdogStatus } from "@/lib/network/watchdog"
import type { ActiveWifiStatus } from "@/lib/network/wifi"
import { useI18n } from "@/lib/i18n/context"

interface AdminContextValue {
  wifiStatus: ActiveWifiStatus | null
  devices: DeviceRecord[]
  interfaces: NetworkInterfaceInfo[]
  selectedInterface: string
  setSelectedInterface: React.Dispatch<React.SetStateAction<string>>
  customCidr: string
  setCustomCidr: React.Dispatch<React.SetStateAction<string>>
  watchdogStatus: WatchdogStatus | null
  scanSessions: ScanSessionRecord[]
  loadingSessions: boolean
  isAuthenticated: boolean
  needsSetup: boolean
  localNoAuthActive: boolean
  authModalOpen: boolean
  setAuthModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  isScanning: boolean
  scanProgress: number
  scanMessage: string
  selectedDevice: DeviceRecord | null
  setSelectedDevice: React.Dispatch<React.SetStateAction<DeviceRecord | null>>
  modalDevice: DeviceRecord | null
  isDetailModalOpen: boolean
  setIsDetailModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  fetchWifiStatus: () => Promise<void>
  fetchDevices: () => Promise<void>
  fetchWatchdogStatus: () => Promise<void>
  fetchScanSessions: () => Promise<void>
  handleAuthChange: (
    auth: boolean,
    meta?: { needsSetup?: boolean; localNoAuthActive?: boolean }
  ) => void
  startNetworkScan: () => Promise<void>
  openDeviceModal: (device: DeviceRecord) => void
  closeDeviceModal: () => void
  handleDeviceUpdated: (updated: DeviceRecord) => void
  handleDeviceDeleted: (mac: string) => void
}

const AdminContext = React.createContext<AdminContextValue | null>(null)

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const [wifiStatus, setWifiStatus] = React.useState<ActiveWifiStatus | null>(
    null
  )
  const [devices, setDevices] = React.useState<DeviceRecord[]>([])
  const [interfaces, setInterfaces] = React.useState<NetworkInterfaceInfo[]>([])
  const [selectedInterface, setSelectedInterface] = React.useState("")
  const [customCidr, setCustomCidr] = React.useState("")
  const [watchdogStatus, setWatchdogStatus] =
    React.useState<WatchdogStatus | null>(null)
  const [scanSessions, setScanSessions] = React.useState<ScanSessionRecord[]>(
    []
  )
  const [loadingSessions, setLoadingSessions] = React.useState(false)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)
  const [needsSetup, setNeedsSetup] = React.useState(false)
  const [localNoAuthActive, setLocalNoAuthActive] = React.useState(false)
  const [authModalOpen, setAuthModalOpen] = React.useState(false)

  const [isScanning, setIsScanning] = React.useState(false)
  const [scanProgress, setScanProgress] = React.useState(0)
  const [scanMessage, setScanMessage] = React.useState("")

  const [selectedDevice, setSelectedDevice] =
    React.useState<DeviceRecord | null>(null)
  const [modalDevice, setModalDevice] = React.useState<DeviceRecord | null>(
    null
  )
  const [isDetailModalOpen, setIsDetailModalOpen] = React.useState(false)

  const fetchWifiStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/wifi/status")
      if (res.ok) {
        const data = await res.json()
        setWifiStatus(data)
      }
    } catch (err) {
      console.error("Wi-Fi status fetch error:", err)
    }
  }, [])

  const fetchDevices = React.useCallback(async () => {
    try {
      const res = await fetch("/api/devices")
      if (res.ok) {
        const data = await res.json()
        if (data.devices) {
          setDevices(data.devices)
        }
      }
    } catch (err) {
      console.error("Device inventory fetch error:", err)
    }
  }, [])

  const checkAuthStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth")
      if (res.ok) {
        const data = await res.json()
        setIsAuthenticated(Boolean(data.authenticated))
        setNeedsSetup(Boolean(data.needsSetup))
        setLocalNoAuthActive(Boolean(data.localNoAuthActive))
        if (data.needsSetup && !data.authenticated) {
          setAuthModalOpen(true)
        }
      }
    } catch {
      setIsAuthenticated(false)
    }
  }, [])

  const handleAuthChange = React.useCallback(
    (
      auth: boolean,
      meta?: { needsSetup?: boolean; localNoAuthActive?: boolean }
    ) => {
      setIsAuthenticated(auth)
      if (meta?.needsSetup !== undefined) setNeedsSetup(meta.needsSetup)
      if (meta?.localNoAuthActive !== undefined) {
        setLocalNoAuthActive(meta.localNoAuthActive)
      }
    },
    []
  )

  const fetchInterfaces = React.useCallback(async () => {
    try {
      const res = await fetch("/api/network/interfaces")
      if (res.ok) {
        const data = await res.json()
        if (data.interfaces) {
          setInterfaces(data.interfaces)
        }
      }
    } catch {
      // Ignore interface query error on headless environments
    }
  }, [])

  const fetchWatchdogStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/watchdog")
      if (res.ok) {
        const data = await res.json()
        setWatchdogStatus(data)
      }
    } catch {
      // Ignore watchdog status error
    }
  }, [])

  const fetchScanSessions = React.useCallback(async () => {
    setLoadingSessions(true)
    try {
      const res = await fetch("/api/scan/sessions")
      if (res.ok) {
        const data = await res.json()
        if (data.sessions) {
          setScanSessions(data.sessions)
        }
      }
    } catch {
      // Ignore session history error
    } finally {
      setLoadingSessions(false)
    }
  }, [])

  React.useEffect(() => {
    void fetchWifiStatus()
    void fetchDevices()
    void checkAuthStatus()
    void fetchInterfaces()
    void fetchWatchdogStatus()
    void fetchScanSessions()
  }, [
    fetchWifiStatus,
    fetchDevices,
    checkAuthStatus,
    fetchInterfaces,
    fetchWatchdogStatus,
    fetchScanSessions,
  ])

  React.useEffect(() => {
    if (!watchdogStatus?.enabled) return
    const id = setInterval(() => {
      void fetchWatchdogStatus()
      void fetchDevices()
    }, 30_000)
    return () => clearInterval(id)
  }, [watchdogStatus?.enabled, fetchWatchdogStatus, fetchDevices])

  const startNetworkScan = React.useCallback(async () => {
    if (isScanning) return
    if (!isAuthenticated) {
      setAuthModalOpen(true)
      return
    }

    setIsScanning(true)
    setScanProgress(5)
    setScanMessage(t.header.scanningFallback)

    try {
      const params = new URLSearchParams()
      if (selectedInterface) params.set("iface", selectedInterface)
      if (customCidr.trim()) params.set("cidr", customCidr.trim())
      const query = params.toString()
      const response = await fetch(`/api/scan/live${query ? `?${query}` : ""}`)
      if (!response.ok) {
        if (response.status === 401) {
          setAuthModalOpen(true)
        }
        const errJson = await response.json().catch(() => ({}))
        setScanMessage(errJson.error || "Scan error")
        setIsScanning(false)
        return
      }

      if (!response.body) {
        setIsScanning(false)
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n\n")
        buffer = lines.pop() || ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith("data: ")) {
            try {
              const eventData = JSON.parse(trimmed.slice(6))
              if (eventData.percent !== undefined) {
                setScanProgress(eventData.percent)
              }
              if (eventData.message) {
                setScanMessage(eventData.message)
              }

              if (eventData.device) {
                setDevices((prev) => {
                  const idx = prev.findIndex(
                    (d) => d.mac === eventData.device.mac
                  )
                  if (idx >= 0) {
                    const copy = [...prev]
                    copy[idx] = eventData.device
                    return copy
                  }
                  return [eventData.device, ...prev]
                })
              }

              if (
                eventData.stage === "completed" ||
                eventData.stage === "error"
              ) {
                setIsScanning(false)
                void fetchDevices()
                void fetchWifiStatus()
                void fetchScanSessions()
              }
            } catch {
              // Partial SSE chunk
            }
          }
        }
      }
    } catch (err: unknown) {
      console.error("SSE stream error:", err)
      setScanMessage("Scan connection interrupted")
    } finally {
      setIsScanning(false)
      void fetchDevices()
    }
  }, [
    isScanning,
    isAuthenticated,
    t.header.scanningFallback,
    selectedInterface,
    customCidr,
    fetchDevices,
    fetchWifiStatus,
    fetchScanSessions,
  ])

  const openDeviceModal = React.useCallback((device: DeviceRecord) => {
    setModalDevice(device)
    setSelectedDevice(device)
    setIsDetailModalOpen(true)
  }, [])

  const closeDeviceModal = React.useCallback(() => {
    setIsDetailModalOpen(false)
    setModalDevice(null)
  }, [])

  const handleDeviceUpdated = React.useCallback((updated: DeviceRecord) => {
    setDevices((prev) => prev.map((d) => (d.mac === updated.mac ? updated : d)))
    setSelectedDevice((prev) => (prev?.mac === updated.mac ? updated : prev))
    setModalDevice((prev) => (prev?.mac === updated.mac ? updated : prev))
  }, [])

  const handleDeviceDeleted = React.useCallback((mac: string) => {
    setDevices((prev) => prev.filter((d) => d.mac !== mac))
    setSelectedDevice((prev) => (prev?.mac === mac ? null : prev))
    setModalDevice((prev) => (prev?.mac === mac ? null : prev))
  }, [])

  const value: AdminContextValue = {
    wifiStatus,
    devices,
    interfaces,
    selectedInterface,
    setSelectedInterface,
    customCidr,
    setCustomCidr,
    watchdogStatus,
    scanSessions,
    loadingSessions,
    isAuthenticated,
    needsSetup,
    localNoAuthActive,
    authModalOpen,
    setAuthModalOpen,
    isScanning,
    scanProgress,
    scanMessage,
    selectedDevice,
    setSelectedDevice,
    modalDevice,
    isDetailModalOpen,
    setIsDetailModalOpen,
    fetchWifiStatus,
    fetchDevices,
    fetchWatchdogStatus,
    fetchScanSessions,
    handleAuthChange,
    startNetworkScan,
    openDeviceModal,
    closeDeviceModal,
    handleDeviceUpdated,
    handleDeviceDeleted,
  }

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}

export function useAdmin() {
  const ctx = React.useContext(AdminContext)
  if (!ctx) {
    throw new Error("useAdmin must be used within an AdminProvider")
  }
  return ctx
}
