"use client"

import * as React from "react"
import {
  WifiOff,
  RefreshCw,
  Lock,
  Unlock,
  SignalHigh,
  SignalMedium,
  SignalLow,
  Trash2,
  Eye,
  EyeOff,
  Bookmark,
  Plus,
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type {
  WifiNetwork,
  ActiveWifiStatus,
  SavedConnection,
} from "@/lib/network/wifi"
import { useI18n } from "@/lib/i18n/context"

interface WifiManagerProps {
  status: ActiveWifiStatus | null
  isAuthenticated: boolean
  onStatusChange: () => void
}

export function WifiManager({
  status,
  isAuthenticated,
  onStatusChange,
}: WifiManagerProps) {
  const { t } = useI18n()
  const [networks, setNetworks] = React.useState<WifiNetwork[]>([])
  const [saved, setSaved] = React.useState<SavedConnection[]>([])
  const [scanning, setScanning] = React.useState(false)
  const [scanError, setScanError] = React.useState<string | null>(null)
  const [loadingSaved, setLoadingSaved] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [bandFilter, setBandFilter] = React.useState<"all" | "2.4" | "5">("all")
  const [activeView, setActiveView] = React.useState<"detected" | "saved">(
    "detected"
  )

  const [selectedNetwork, setSelectedNetwork] =
    React.useState<WifiNetwork | null>(null)
  const [hiddenModalOpen, setHiddenModalOpen] = React.useState(false)
  const [hiddenSsid, setHiddenSsid] = React.useState("")
  const [pinBssid, setPinBssid] = React.useState(false)
  const [connectPassword, setConnectPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [connecting, setConnecting] = React.useState(false)
  const [connectError, setConnectError] = React.useState<string | null>(null)
  const [disconnecting, setDisconnecting] = React.useState(false)

  const fetchNetworks = React.useCallback(async (rescan: boolean = true) => {
    setScanning(true)
    setScanError(null)
    try {
      const res = await fetch(`/api/wifi/scan?rescan=${rescan}`)
      const data = await res.json()
      if (!res.ok) {
        setScanError(data.error || "Wi-Fi scan error")
        return
      }
      if (data.networks) {
        setNetworks(data.networks)
      }
    } catch {
      setScanError("Failed to query wireless interfaces")
    } finally {
      setScanning(false)
    }
  }, [])

  const fetchSaved = React.useCallback(async () => {
    setLoadingSaved(true)
    try {
      const res = await fetch("/api/wifi/saved")
      const data = await res.json()
      if (data.connections) {
        setSaved(data.connections)
      }
    } catch {
      // Non-fatal on non-nmcli hosts
    } finally {
      setLoadingSaved(false)
    }
  }, [])

  React.useEffect(() => {
    fetchNetworks(false)
    fetchSaved()
  }, [fetchNetworks, fetchSaved])

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    const targetSsid = hiddenModalOpen
      ? hiddenSsid.trim()
      : selectedNetwork?.ssid
    if (!targetSsid) return

    setConnecting(true)
    setConnectError(null)

    try {
      const res = await fetch("/api/wifi/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ssid: targetSsid,
          password: connectPassword,
          hidden: hiddenModalOpen,
          bssid:
            !hiddenModalOpen && pinBssid && selectedNetwork?.bssid
              ? selectedNetwork.bssid
              : undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setConnectError(data.error || "Connection rejected")
        return
      }

      setSelectedNetwork(null)
      setHiddenModalOpen(false)
      setHiddenSsid("")
      setPinBssid(false)
      setConnectPassword("")
      onStatusChange()
      fetchNetworks(true)
      fetchSaved()
    } catch {
      setConnectError(t.auth.errServer)
    } finally {
      setConnecting(false)
    }
  }

  const handleReconnectSaved = async (profileName: string) => {
    setConnecting(true)
    setScanError(null)
    try {
      const res = await fetch("/api/wifi/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ssid: profileName, useSaved: true }),
      })
      const data = await res.json()
      if (!res.ok) {
        setScanError(data.error || "Failed to reactivate profile")
        return
      }
      onStatusChange()
      fetchNetworks(false)
    } catch {
      setScanError(t.auth.errServer)
    } finally {
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    setDisconnecting(true)
    try {
      const res = await fetch("/api/wifi/disconnect", { method: "POST" })
      if (res.ok) {
        onStatusChange()
        fetchNetworks(false)
      }
    } finally {
      setDisconnecting(false)
    }
  }

  const handleForgetSaved = async (idOrName: string) => {
    try {
      const res = await fetch("/api/wifi/saved", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idOrName }),
      })
      if (res.ok) {
        fetchSaved()
      }
    } catch {
      // Ignore
    }
  }

  const filteredNetworks = networks.filter((net) => {
    const matchesSearch = net.ssid.toLowerCase().includes(search.toLowerCase())
    if (!matchesSearch) return false
    if (bandFilter === "2.4") return net.frequency.includes("2.4")
    if (bandFilter === "5") {
      return net.frequency.includes("5") || net.frequency.includes("6")
    }
    return true
  })

  function renderSignalIcon(signal: number) {
    if (signal >= 75)
      return (
        <SignalHigh className="size-4 text-emerald-400" aria-hidden="true" />
      )
    if (signal >= 45)
      return (
        <SignalMedium className="size-4 text-amber-400" aria-hidden="true" />
      )
    return <SignalLow className="size-4 text-[#ff6b7a]" aria-hidden="true" />
  }

  return (
    <div className="grid--top grid">
      {/* Left 5 cols: Adapter Link Telemetry */}
      <div className="span-5 space-y-4">
        <div className="nl-reticle border border-[rgba(239,239,239,0.14)] bg-[#14151a] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(239,239,239,0.1)] pb-3">
            <div>
              <h3 className="font-sans text-base font-medium text-[#efefef]">
                {t.wifi.activeSsid}
              </h3>
              <p className="font-mono text-xs text-[#98989e]">
                {status?.interface || "wlan0"} · nmcli
              </p>
            </div>
            {status?.connected ? (
              <span className="nl-status-pill nl-status-pill--ok">
                {t.wifi.connectedBadge}
              </span>
            ) : (
              <span className="nl-status-pill">{t.header.notConnected}</span>
            )}
          </div>

          {status?.connected ? (
            <div className="mt-4 space-y-3 font-mono text-xs">
              <div>
                <span className="block text-[10px] text-[#98989e] uppercase">
                  SSID / BSSID
                </span>
                <div className="mt-0.5 text-lg font-medium text-[#efefef]">
                  {status.ssid}
                </div>
                {status.bssid && (
                  <div className="text-[11px] text-[#98989e]">
                    {status.bssid}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[rgba(239,239,239,0.08)] pt-3">
                <div>
                  <span className="block text-[10px] text-[#98989e] uppercase">
                    {t.wifi.localIpv4}
                  </span>
                  <span className="text-[#efefef] tabular-nums">
                    {status.ip || t.wifi.notAssigned}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#98989e] uppercase">
                    {t.wifi.gatewayLabel}
                  </span>
                  <span className="text-[#efefef] tabular-nums">
                    {status.gateway || t.wifi.unknownGateway}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#98989e] uppercase">
                    {t.wifi.signalQuality}
                  </span>
                  <span className="text-[#efefef] tabular-nums">
                    {status.signal}%{" "}
                    {status.frequency ? `(${status.frequency})` : ""}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#98989e] uppercase">
                    Security
                  </span>
                  <span
                    className={
                      status.isWeakSecurity || !status.isEncrypted
                        ? "text-[#ff6b7a]"
                        : "text-emerald-400"
                    }
                  >
                    {status.security || "WPA2/WPA3"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[rgba(239,239,239,0.08)] pt-3">
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={disconnecting || !isAuthenticated}
                  className="nl-filter-chip text-[#ff6b7a]"
                >
                  <WifiOff className="size-3.5" aria-hidden="true" />
                  <span>
                    {disconnecting ? t.wifi.disconnecting : t.wifi.disconnect}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConnectError(null)
                    setHiddenModalOpen(true)
                  }}
                  className="nl-filter-chip"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>{t.wifi.hiddenSsidBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3 font-mono text-xs text-[#98989e]">
              <p className="text-[#efefef]">{t.wifi.disconnectedTitle}</p>
              <p>{t.wifi.disconnectedDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setConnectError(null)
                  setHiddenModalOpen(true)
                }}
                className="nl-filter-chip"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{t.wifi.hiddenSsidBtn}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right 7 cols: Scanned Access Points & Saved Profiles */}
      <div className="span-7 space-y-4">
        <div className="nl-toolbar mt-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveView("detected")}
              className={`nl-filter-chip ${
                activeView === "detected" ? "is-active" : ""
              }`}
            >
              {t.wifi.detectedTab} ({networks.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView("saved")
                fetchSaved()
              }}
              className={`nl-filter-chip ${
                activeView === "saved" ? "is-active" : ""
              }`}
            >
              <Bookmark className="size-3" aria-hidden="true" />
              {t.wifi.savedTab} ({saved.length})
            </button>
          </div>

          <input
            type="text"
            placeholder={t.wifi.searchSsid}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="nl-input min-w-[180px] flex-1"
          />

          <select
            value={bandFilter}
            onChange={(e) =>
              setBandFilter(e.target.value as "all" | "2.4" | "5")
            }
            aria-label={t.wifi.allBands}
            className="nl-select"
          >
            <option value="all">{t.wifi.allBands}</option>
            <option value="2.4">2.4 GHz</option>
            <option value="5">5 / 6 GHz</option>
          </select>

          <button
            type="button"
            onClick={() => fetchNetworks(true)}
            disabled={scanning}
            className="btn btn--primary"
          >
            <RefreshCw
              className={`size-3.5 ${scanning ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{t.wifi.refreshAps}</span>
          </button>
        </div>

        {scanError && (
          <div className="border border-[#b11226]/50 bg-[#b11226]/10 px-4 py-2 font-mono text-xs text-[#ff8a96]">
            {scanError}
          </div>
        )}

        <div className="overflow-x-auto border border-[rgba(239,239,239,0.14)] bg-[#0f1014]">
          {activeView === "detected" ? (
            filteredNetworks.length === 0 ? (
              <div className="p-8 text-center font-mono text-xs text-[#98989e]">
                <p>{t.wifi.noNetworks}</p>
                <button
                  type="button"
                  onClick={() => fetchNetworks(true)}
                  className="nl-filter-chip mt-3"
                >
                  {t.wifi.rescanBtn}
                </button>
              </div>
            ) : (
              <table className="nl-ledger-table">
                <thead>
                  <tr>
                    <th>SSID / BSSID</th>
                    <th>Signal</th>
                    <th>Band</th>
                    <th>Crypto</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNetworks.slice(0, 12).map((net) => {
                    const isOpen =
                      !net.security ||
                      net.security === "--" ||
                      net.security.toLowerCase().includes("open")
                    return (
                      <tr key={`${net.bssid}-${net.ssid}`}>
                        <td>
                          <div className="font-sans text-sm font-medium text-[#efefef]">
                            {net.ssid || "(Hidden SSID)"}
                          </div>
                          <div className="text-[11px] text-[#98989e]">
                            {net.bssid}
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-2 tabular-nums">
                            {renderSignalIcon(net.signal)}
                            <span>{net.signal}%</span>
                          </div>
                        </td>
                        <td className="text-[#98989e]">
                          {net.frequency || "-"}
                        </td>
                        <td>
                          <span
                            className={`nl-status-pill ${
                              isOpen ? "nl-status-pill--crit" : ""
                            }`}
                          >
                            {isOpen ? (
                              <Unlock className="size-3" aria-hidden="true" />
                            ) : (
                              <Lock className="size-3" aria-hidden="true" />
                            )}
                            {isOpen ? "OPEN" : net.security}
                          </span>
                        </td>
                        <td>
                          {net.inUse ? (
                            <span className="nl-status-pill nl-status-pill--ok">
                              {t.wifi.connectedText}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setHiddenModalOpen(false)
                                setSelectedNetwork(net)
                                setConnectPassword("")
                                setConnectError(null)
                              }}
                              className="nl-filter-chip"
                            >
                              {t.wifi.connectBtn}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )
          ) : loadingSaved ? (
            <div className="p-8 text-center font-mono text-xs text-[#98989e]">
              {t.common.loading}
            </div>
          ) : saved.length === 0 ? (
            <div className="p-8 text-center font-mono text-xs text-[#98989e]">
              {t.wifi.noSaved}
            </div>
          ) : (
            <table className="nl-ledger-table">
              <thead>
                <tr>
                  <th>Profile</th>
                  <th>UUID</th>
                  <th>Device</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {saved.map((prof) => (
                  <tr key={prof.uuid}>
                    <td className="font-sans text-sm font-medium text-[#efefef]">
                      {prof.name}
                    </td>
                    <td className="text-[11px] text-[#98989e]">{prof.uuid}</td>
                    <td className="text-[#98989e]">{prof.type || "--"}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={connecting || !isAuthenticated}
                          onClick={() => handleReconnectSaved(prof.name)}
                          className="nl-filter-chip"
                        >
                          {t.wifi.reconnectBtn}
                        </button>
                        <button
                          type="button"
                          disabled={!isAuthenticated}
                          title={t.wifi.forgetTitle}
                          aria-label={t.wifi.forgetTitle}
                          onClick={() => handleForgetSaved(prof.uuid)}
                          className="nl-filter-chip text-[#ff6b7a]"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Connection / Hidden SSID Dialog */}
      <Dialog
        open={Boolean(selectedNetwork) || hiddenModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedNetwork(null)
            setHiddenModalOpen(false)
            setConnectError(null)
          }
        }}
      >
        <DialogContent className="border-[rgba(239,239,239,0.18)] bg-[#0d0e11] text-[#efefef] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans text-base font-medium text-[#efefef]">
              {hiddenModalOpen
                ? t.wifi.connectHiddenTitle
                : `${t.wifi.connectTitlePrefix} ${selectedNetwork?.ssid}`}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs text-[#98989e]">
              {hiddenModalOpen
                ? t.wifi.connectHiddenDesc
                : `${selectedNetwork?.bssid} · ${selectedNetwork?.security || "OPEN"}`}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleConnect}
            className="space-y-4 font-mono text-xs"
          >
            {!isAuthenticated && (
              <div className="border border-amber-500/40 bg-amber-500/10 p-3 text-amber-300">
                {t.wifi.authRequiredNotice}
              </div>
            )}

            {hiddenModalOpen && (
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#98989e] uppercase">
                  {t.wifi.hiddenSsidLabel}
                </label>
                <Input
                  type="text"
                  required
                  placeholder={t.wifi.hiddenSsidPlaceholder}
                  value={hiddenSsid}
                  onChange={(e) => setHiddenSsid(e.target.value)}
                  className="bg-[#090a0d] font-mono text-xs"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] text-[#98989e] uppercase">
                {t.wifi.passwordLabel}
              </label>
              <div className="relative flex items-center">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    hiddenModalOpen
                      ? t.wifi.passwordOptionalPlaceholder
                      : t.wifi.passwordPlaceholder
                  }
                  value={connectPassword}
                  onChange={(e) => setConnectPassword(e.target.value)}
                  className="bg-[#090a0d] pr-10 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle passphrase visibility"
                  className="absolute right-3 text-[#98989e] hover:text-[#efefef]"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {!hiddenModalOpen && selectedNetwork?.bssid && (
              <label className="flex cursor-pointer items-center justify-between border border-[rgba(239,239,239,0.12)] bg-[#14151a] p-2.5">
                <span>
                  {t.wifi.lockBssid} ({selectedNetwork.bssid})
                </span>
                <Switch checked={pinBssid} onCheckedChange={setPinBssid} />
              </label>
            )}

            {connectError && (
              <div className="border border-[#b11226]/50 bg-[#b11226]/15 p-2.5 text-[#ff8a96]">
                {connectError}
              </div>
            )}

            <DialogFooter className="gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedNetwork(null)
                  setHiddenModalOpen(false)
                }}
                className="nl-filter-chip"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={connecting || !isAuthenticated}
                className="btn btn--primary"
              >
                <span>
                  {connecting ? t.wifi.connecting : t.wifi.joinNetwork}
                </span>
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
