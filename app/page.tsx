"use client"

import * as React from "react"
import { Wifi, HardDrive, ShieldAlert, Terminal, History } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { NetworkHeader } from "@/components/dashboard/network-header"
import { DeviceInventory } from "@/components/dashboard/device-inventory"
import { WifiManager } from "@/components/dashboard/wifi-manager"
import { SecurityAudit } from "@/components/dashboard/security-audit"
import { ScanHistory } from "@/components/dashboard/scan-history"
import { DeviceDetailModal } from "@/components/dashboard/device-detail-modal"
import { ActiveWifiStatus } from "@/lib/network/wifi"
import type { NetworkInterfaceInfo } from "@/lib/network/interfaces"
import type { WatchdogStatus } from "@/lib/network/watchdog"
import { DeviceRecord, ScanSessionRecord } from "@/lib/db"

export default function NodeLensDashboard() {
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
  const [activeTab, setActiveTab] = React.useState<
    "devices" | "wifi" | "security" | "history"
  >("devices")

  // États du Scan Réseau en direct (SSE)
  const [isScanning, setIsScanning] = React.useState(false)
  const [scanProgress, setScanProgress] = React.useState(0)
  const [scanMessage, setScanMessage] = React.useState("")

  // Modal appareil sélectionné
  const [selectedDevice, setSelectedDevice] =
    React.useState<DeviceRecord | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = React.useState(false)

  // 1. Récupération du statut Wi-Fi
  const fetchWifiStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/wifi/status")
      if (res.ok) {
        const data = await res.json()
        setWifiStatus(data)
      }
    } catch (err) {
      console.error("Erreur statut Wi-Fi:", err)
    }
  }, [])

  // 2. Récupération de l'inventaire des appareils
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
      console.error("Erreur inventaire appareils:", err)
    }
  }, [])

  // 3. Vérification de l'authentification admin
  const checkAuthStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth")
      if (res.ok) {
        const data = await res.json()
        setIsAuthenticated(!!data.authenticated)
        setNeedsSetup(!!data.needsSetup)
        setLocalNoAuthActive(!!data.localNoAuthActive)
        if (data.needsSetup && !data.authenticated) {
          setAuthModalOpen(true)
        }
      }
    } catch {
      setIsAuthenticated(false)
    }
  }, [])

  const handleAuthChange = (
    auth: boolean,
    meta?: { needsSetup?: boolean; localNoAuthActive?: boolean }
  ) => {
    setIsAuthenticated(auth)
    if (meta?.needsSetup !== undefined) setNeedsSetup(meta.needsSetup)
    if (meta?.localNoAuthActive !== undefined) {
      setLocalNoAuthActive(meta.localNoAuthActive)
    }
  }

  // 4. Liste des interfaces réseau (Wi-Fi / Ethernet)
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
      // Ignore
    }
  }, [])

  // 5. Statut du Watchdog
  const fetchWatchdogStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/watchdog")
      if (res.ok) {
        const data = await res.json()
        setWatchdogStatus(data)
      }
    } catch {
      // Ignore
    }
  }, [])

  // 6. Historique des sessions de scan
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
      // Ignore
    } finally {
      setLoadingSessions(false)
    }
  }, [])

  React.useEffect(() => {
    fetchWifiStatus()
    fetchDevices()
    checkAuthStatus()
    fetchInterfaces()
    fetchWatchdogStatus()
    fetchScanSessions()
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

  // Lancement du scan réseau en streaming via SSE
  const startNetworkScan = async () => {
    if (isScanning) return
    if (!isAuthenticated) {
      setAuthModalOpen(true)
      return
    }
    setIsScanning(true)
    setScanProgress(5)
    setScanMessage("Démarrage de la séquence de découverte...")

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
        setScanMessage(errJson.error || "Erreur lors du démarrage du scan")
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

              // Si un appareil a été découvert ou mis à jour, l'intégrer en direct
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
                fetchDevices()
                fetchWifiStatus()
                fetchScanSessions()
              }
            } catch {
              // Erreur de parsing JSON partielle
            }
          }
        }
      }
    } catch (err: unknown) {
      console.error("Erreur de flux SSE:", err)
      setScanMessage("Interruption de la connexion de scan")
    } finally {
      setIsScanning(false)
      fetchDevices()
    }
  }

  const handleDeviceSelected = (device: DeviceRecord) => {
    setSelectedDevice(device)
    setIsDetailModalOpen(true)
  }

  const handleDeviceUpdated = (updated: DeviceRecord) => {
    setDevices((prev) => prev.map((d) => (d.mac === updated.mac ? updated : d)))
    if (selectedDevice?.mac === updated.mac) {
      setSelectedDevice(updated)
    }
  }

  const handleDeviceDeleted = (mac: string) => {
    setDevices((prev) => prev.filter((d) => d.mac !== mac))
    if (selectedDevice?.mac === mac) {
      setSelectedDevice(null)
    }
  }

  const untrustedCount = devices.filter((d) => d.is_known === 0).length

  return (
    <div className="flex min-h-screen flex-col bg-background font-mono text-foreground selection:bg-primary/30">
      {/* Header Unifié */}
      <NetworkHeader
        wifiStatus={wifiStatus}
        watchdogStatus={watchdogStatus}
        isScanning={isScanning}
        scanProgress={scanProgress}
        scanMessage={scanMessage}
        isAuthenticated={isAuthenticated}
        needsSetup={needsSetup}
        localNoAuthActive={localNoAuthActive}
        authModalOpen={authModalOpen}
        onAuthModalOpenChange={setAuthModalOpen}
        onAuthChange={handleAuthChange}
        onTriggerScan={startNetworkScan}
        onRefreshWifiStatus={fetchWifiStatus}
        onRefreshWatchdog={fetchWatchdogStatus}
        onRefreshDevices={fetchDevices}
      />

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
        <Tabs
          value={activeTab}
          onValueChange={(val) =>
            setActiveTab(val as "devices" | "wifi" | "security" | "history")
          }
          className="w-full space-y-6"
        >
          {/* Main Navigation Tabs */}
          <div className="border-b border-border/80 pb-px">
            <TabsList className="h-auto gap-2 border-b border-transparent bg-transparent p-0 sm:gap-6">
              <TabsTrigger
                value="devices"
                className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-3 py-2 font-heading text-xs font-semibold tracking-wider uppercase data-[state=active]:border-primary data-[state=active]:bg-primary/10"
              >
                <HardDrive className="size-4 text-primary" />
                <span>Inventaire Appareils</span>
                <Badge
                  variant="secondary"
                  className="px-1.5 py-0 font-mono text-[10px]"
                >
                  {devices.length}
                </Badge>
              </TabsTrigger>

              <TabsTrigger
                value="wifi"
                className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-3 py-2 font-heading text-xs font-semibold tracking-wider uppercase data-[state=active]:border-primary data-[state=active]:bg-primary/10"
              >
                <Wifi className="size-4 text-primary" />
                <span>Réseaux Wi-Fi</span>
                {wifiStatus?.connected && (
                  <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                )}
              </TabsTrigger>

              <TabsTrigger
                value="security"
                className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-3 py-2 font-heading text-xs font-semibold tracking-wider uppercase data-[state=active]:border-primary data-[state=active]:bg-primary/10"
              >
                <ShieldAlert className="size-4 text-amber-500" />
                <span>Audit Cyber & Alertes</span>
                {untrustedCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="px-1.5 py-0 font-mono text-[10px]"
                  >
                    {untrustedCount}
                  </Badge>
                )}
              </TabsTrigger>

              <TabsTrigger
                value="history"
                onClick={fetchScanSessions}
                className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-3 py-2 font-heading text-xs font-semibold tracking-wider uppercase data-[state=active]:border-primary data-[state=active]:bg-primary/10"
              >
                <History className="size-4 text-primary" />
                <span>Historique & Exports</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1 : Appareils Réseau */}
          <TabsContent
            value="devices"
            className="mt-0 focus-visible:outline-none"
          >
            <DeviceInventory
              devices={devices}
              interfaces={interfaces}
              selectedInterface={selectedInterface}
              customCidr={customCidr}
              onSelectInterface={setSelectedInterface}
              onCustomCidrChange={setCustomCidr}
              onSelectDevice={handleDeviceSelected}
              onTriggerScan={startNetworkScan}
              isScanning={isScanning}
            />
          </TabsContent>

          {/* Tab 2 : Gestionnaire Wi-Fi */}
          <TabsContent value="wifi" className="mt-0 focus-visible:outline-none">
            <WifiManager
              status={wifiStatus}
              isAuthenticated={isAuthenticated}
              onStatusChange={() => {
                fetchWifiStatus()
                startNetworkScan()
              }}
            />
          </TabsContent>

          {/* Tab 3 : Audit & Sécurité */}
          <TabsContent
            value="security"
            className="mt-0 focus-visible:outline-none"
          >
            <SecurityAudit
              devices={devices}
              wifiStatus={wifiStatus}
              onSelectDevice={handleDeviceSelected}
            />
          </TabsContent>

          {/* Tab 4 : Historique & Exports */}
          <TabsContent
            value="history"
            className="mt-0 focus-visible:outline-none"
          >
            <ScanHistory
              sessions={scanSessions}
              onRefresh={fetchScanSessions}
              loading={loadingSessions}
            />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer Cyber */}
      <footer className="mt-auto border-t border-border/60 bg-card/40 px-6 py-4 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <div className="flex items-center gap-2">
            <Terminal className="size-3.5 text-primary" />
            <span>NodeLens — Surveillance Réseau Locale & Audit Cyber</span>
          </div>
          <div className="font-mono text-[11px] text-muted-foreground/80">
            Next.js 16 • React 19 • NetworkManager (nmcli) • SQLite WAL
          </div>
        </div>
      </footer>

      {/* Modal Détail & Port Scan */}
      <DeviceDetailModal
        device={selectedDevice}
        open={isDetailModalOpen}
        isAuthenticated={isAuthenticated}
        onClose={() => {
          setIsDetailModalOpen(false)
          setSelectedDevice(null)
        }}
        onDeviceUpdated={handleDeviceUpdated}
        onDeviceDeleted={handleDeviceDeleted}
      />
    </div>
  )
}
