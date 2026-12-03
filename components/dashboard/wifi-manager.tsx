"use client"

import * as React from "react"
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Lock,
  Unlock,
  Radio,
  Signal,
  SignalHigh,
  SignalMedium,
  SignalLow,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Bookmark,
  Plus,
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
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

  // Modal de connexion (réseau détecté ou SSID masqué)
  const [selectedNetwork, setSelectedNetwork] =
    React.useState<WifiNetwork | null>(null)
  const [hiddenModalOpen, setHiddenModalOpen] = React.useState(false)
  const [hiddenSsid, setHiddenSsid] = React.useState("")
  const [pinBssid, setPinBssid] = React.useState(false)
  const [connectPassword, setConnectPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [connecting, setConnecting] = React.useState(false)
  const [connectError, setConnectError] = React.useState<string | null>(null)

  // Déconnexion
  const [disconnecting, setDisconnecting] = React.useState(false)

  // Charger les réseaux Wi-Fi disponibles
  const fetchNetworks = React.useCallback(async (rescan: boolean = true) => {
    setScanning(true)
    setScanError(null)
    try {
      const res = await fetch(`/api/wifi/scan?rescan=${rescan}`)
      const data = await res.json()
      if (!res.ok) {
        setScanError(data.error || "Erreur lors du scan Wi-Fi")
        return
      }
      if (data.networks) {
        setNetworks(data.networks)
      }
    } catch (err) {
      console.error("Erreur lors de la récupération des réseaux:", err)
      setScanError("Erreur de communication lors du scan Wi-Fi")
    } finally {
      setScanning(false)
    }
  }, [])

  // Charger les profils enregistrés
  const fetchSaved = React.useCallback(async () => {
    setLoadingSaved(true)
    try {
      const res = await fetch("/api/wifi/saved")
      const data = await res.json()
      if (data.connections) {
        setSaved(data.connections)
      }
    } catch (err) {
      console.error(
        "Erreur lors de la récupération des connexions enregistrées:",
        err
      )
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
        setConnectError(data.error || "Impossible de se connecter à ce réseau")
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
      setConnectError("Erreur lors de la communication avec le service réseau")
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
        setScanError(data.error || "Impossible de réactiver ce profil")
        return
      }
      onStatusChange()
      fetchNetworks(false)
    } catch {
      setScanError("Erreur lors de la reconnexion au profil enregistré")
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
    } catch (err) {
      console.error("Erreur d'oubli de réseau:", err)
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

  function getSignalIcon(signal: number) {
    if (signal >= 75) return <SignalHigh className="size-4 text-emerald-500" />
    if (signal >= 45) return <SignalMedium className="size-4 text-amber-500" />
    return <SignalLow className="size-4 text-rose-500" />
  }

  return (
    <div className="space-y-6">
      {/* Active Wi-Fi Connection Card */}
      <Card className="border-primary/20 bg-card/60 backdrop-blur-sm">
        <CardHeader className="border-b border-border/40 pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 font-heading text-base text-foreground">
                <Radio className="size-4 text-primary" />
                {t.wifi.title}
              </CardTitle>
              <CardDescription className="text-xs">
                {t.wifi.subtitle}
              </CardDescription>
            </div>
            {status?.connected && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnect}
                disabled={disconnecting || !isAuthenticated}
                className="gap-1.5 self-start border-destructive/30 text-xs text-destructive hover:bg-destructive/10 sm:self-auto"
              >
                <WifiOff className="size-3.5" />
                {disconnecting ? t.wifi.disconnecting : t.wifi.disconnect}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {status?.connected ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-border/50 bg-muted/40 p-3">
                <span className="block text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t.wifi.activeSsid}
                </span>
                <span className="mt-1 block truncate font-mono text-base font-bold text-foreground">
                  {status.ssid}
                </span>
                <Badge
                  variant="default"
                  className="mt-2 border-primary/30 bg-primary/20 text-[10px] text-primary"
                >
                  {t.wifi.connectedBadge}
                </Badge>
              </div>

              <div className="border border-border/50 bg-muted/40 p-3">
                <span className="block text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t.wifi.localIpv4}
                </span>
                <span className="mt-1 block font-mono text-base font-bold text-foreground">
                  {status.ip
                    ? `${status.ip}/${status.prefixLen || 24}`
                    : t.wifi.notAssigned}
                </span>
                <span className="mt-2 block text-[11px] text-muted-foreground">
                  {t.wifi.interfaceLabel}{" "}
                  <span className="font-mono text-foreground">
                    {status.interface}
                  </span>
                </span>
              </div>

              <div className="border border-border/50 bg-muted/40 p-3">
                <span className="block text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t.wifi.gatewayLabel}
                </span>
                <span className="mt-1 block font-mono text-base font-bold text-foreground">
                  {status.gateway || t.wifi.unknownGateway}
                </span>
                <span className="mt-2 block truncate text-[11px] text-muted-foreground">
                  DNS:{" "}
                  {status.dns.length > 0
                    ? status.dns.slice(0, 2).join(", ")
                    : "Auto"}
                </span>
              </div>

              <div className="border border-border/50 bg-muted/40 p-3">
                <span className="block text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t.wifi.signalQuality}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  {getSignalIcon(status.signal || 0)}
                  <span className="font-mono text-base font-bold text-foreground">
                    {status.signal !== null ? `${status.signal}%` : "N/A"}
                  </span>
                </div>
                <span className="mt-2 block text-[11px] text-muted-foreground">
                  {t.wifi.activeLink}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-muted-foreground">
              <WifiOff className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">{t.wifi.disconnectedTitle}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.wifi.disconnectedDesc}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Tabs: Available Networks vs Saved Profiles */}
      <Tabs defaultValue="available" className="w-full">
        <div className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="bg-muted/80 p-1">
            <TabsTrigger value="available" className="gap-1.5 text-xs">
              <Radio className="size-3.5" />
              {t.wifi.detectedTab} ({filteredNetworks.length})
            </TabsTrigger>
            <TabsTrigger
              value="saved"
              className="gap-1.5 text-xs"
              onClick={fetchSaved}
            >
              <Bookmark className="size-3.5" />
              {t.wifi.savedTab} ({saved.length})
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedNetwork(null)
                setHiddenModalOpen(true)
                setHiddenSsid("")
                setConnectPassword("")
                setConnectError(null)
              }}
              className="gap-1.5 border-border text-xs hover:border-primary"
            >
              <Plus className="size-3.5" />
              {t.wifi.hiddenSsidBtn}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchNetworks(true)}
              disabled={scanning}
              className="gap-1.5 border-primary/30 text-xs hover:border-primary"
            >
              <RefreshCw
                className={`size-3.5 ${scanning ? "animate-spin text-primary" : ""}`}
              />
              {scanning ? t.header.scanning : t.wifi.refreshAps}
            </Button>
          </div>
        </div>

        {/* Available Networks List */}
        <TabsContent value="available" className="mt-0 space-y-4">
          {scanError && (
            <div className="border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
              {scanError}
            </div>
          )}
          {/* Search & Band Filters */}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="text"
              placeholder={t.wifi.searchSsid}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm font-mono text-xs"
            />
            <div className="flex items-center gap-1.5">
              <Button
                variant={bandFilter === "all" ? "default" : "outline"}
                size="xs"
                onClick={() => setBandFilter("all")}
                className="text-xs"
              >
                {t.wifi.allBands}
              </Button>
              <Button
                variant={bandFilter === "2.4" ? "default" : "outline"}
                size="xs"
                onClick={() => setBandFilter("2.4")}
                className="text-xs"
              >
                2.4 GHz
              </Button>
              <Button
                variant={bandFilter === "5" ? "default" : "outline"}
                size="xs"
                onClick={() => setBandFilter("5")}
                className="text-xs"
              >
                5 GHz / 6 GHz
              </Button>
            </div>
          </div>

          {/* Network Cards Grid */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredNetworks.map((net) => {
              const isOpen =
                net.security.toLowerCase().includes("ouvert") ||
                net.security.trim() === ""
              const isCurrent = net.inUse

              return (
                <div
                  key={`${net.bssid}_${net.ssid}`}
                  className={`flex flex-col justify-between gap-3 border p-4 transition-all ${
                    isCurrent
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "border-border/70 bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {getSignalIcon(net.signal)}
                        <h3
                          className="max-w-[200px] truncate font-mono text-sm font-bold text-foreground"
                          title={net.ssid}
                        >
                          {net.ssid}
                        </h3>
                      </div>
                      {isCurrent && (
                        <Badge
                          variant="default"
                          className="gap-1 bg-primary px-1.5 py-0 text-[10px] text-primary-foreground"
                        >
                          <CheckCircle2 className="size-3" />
                          ACTIF
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <Badge
                        variant="secondary"
                        className="px-1.5 font-mono text-[10px]"
                      >
                        {net.frequency} (Ch. {net.channel})
                      </Badge>

                      <Badge
                        variant="outline"
                        className={`flex items-center gap-1 px-1.5 font-mono text-[10px] ${
                          isOpen
                            ? "border-amber-500/50 text-amber-500"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {isOpen ? (
                          <Unlock className="size-2.5" />
                        ) : (
                          <Lock className="size-2.5" />
                        )}
                        {net.security}
                      </Badge>
                    </div>

                    <div className="truncate font-mono text-[10px] text-muted-foreground">
                      BSSID: {net.bssid} • Vitesse max: {net.rate || "N/A"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/40 pt-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Signal:{" "}
                      <span className="font-semibold text-foreground">
                        {net.signal}%
                      </span>
                    </span>

                    {isCurrent ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-primary">
                        {t.wifi.connectedText}
                      </span>
                    ) : (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setSelectedNetwork(net)
                          setConnectPassword("")
                          setConnectError(null)
                        }}
                        className="border-primary/30 text-xs text-primary hover:border-primary hover:bg-primary/10"
                      >
                        {t.wifi.connectBtn}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {filteredNetworks.length === 0 && !scanning && (
            <div className="border border-dashed border-border/60 py-12 text-center text-muted-foreground">
              <Signal className="mx-auto mb-2 size-8 opacity-50" />
              <p className="text-sm">{t.wifi.noNetworks}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchNetworks(true)}
                className="mt-3 text-xs"
              >
                {t.wifi.rescanBtn}
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Saved Connections List */}
        <TabsContent value="saved" className="mt-0 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {saved.map((conn) => (
              <div
                key={conn.uuid}
                className="flex items-center justify-between gap-3 border border-border/70 bg-card p-3.5"
              >
                <div>
                  <h4 className="font-mono text-sm font-bold text-foreground">
                    {conn.name}
                  </h4>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    UUID: {conn.uuid}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleReconnectSaved(conn.name)}
                    disabled={!isAuthenticated || connecting}
                    className="border-primary/30 text-xs text-primary hover:bg-primary/10"
                  >
                    {t.wifi.reconnectBtn}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleForgetSaved(conn.uuid)}
                    disabled={!isAuthenticated}
                    title={t.wifi.forgetTitle}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {saved.length === 0 && !loadingSaved && (
            <div className="border border-dashed border-border/60 py-8 text-center text-muted-foreground">
              <Bookmark className="mx-auto mb-2 size-6 opacity-50" />
              <p className="text-xs">{t.wifi.noSaved}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Connect Modal Dialog (Standard or Hidden SSID) */}
      <Dialog
        open={!!selectedNetwork || hiddenModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedNetwork(null)
            setHiddenModalOpen(false)
          }
        }}
      >
        <DialogContent className="border-primary/20 bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-base text-primary">
              <Wifi className="size-4" />
              {hiddenModalOpen
                ? t.wifi.connectHiddenTitle
                : `${t.wifi.connectTitlePrefix} ${selectedNetwork?.ssid}`}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {hiddenModalOpen
                ? t.wifi.connectHiddenDesc
                : `${selectedNetwork?.security} (${selectedNetwork?.frequency})`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConnect} className="space-y-4 py-2">
            {!isAuthenticated && (
              <div className="flex items-center gap-2 rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-600 dark:text-amber-400">
                <Lock className="size-3.5 shrink-0" />
                <span>{t.wifi.authRequiredNotice}</span>
              </div>
            )}

            {connectError && (
              <div className="rounded border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                {connectError}
              </div>
            )}

            {hiddenModalOpen && (
              <div className="space-y-2">
                <label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  {t.wifi.hiddenSsidLabel}
                </label>
                <Input
                  type="text"
                  placeholder={t.wifi.hiddenSsidPlaceholder}
                  value={hiddenSsid}
                  onChange={(e) => setHiddenSsid(e.target.value)}
                  autoFocus
                  className="border-primary/20 font-mono text-sm focus-visible:border-primary"
                />
              </div>
            )}

            {(hiddenModalOpen ||
              !(
                selectedNetwork?.security.toLowerCase().includes("ouvert") ||
                selectedNetwork?.security === ""
              )) && (
              <div className="space-y-2">
                <label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  {t.wifi.passwordLabel}
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      hiddenModalOpen
                        ? t.wifi.passwordOptionalPlaceholder
                        : t.wifi.passwordPlaceholder
                    }
                    value={connectPassword}
                    onChange={(e) => setConnectPassword(e.target.value)}
                    autoFocus={!hiddenModalOpen}
                    className="border-primary/20 pr-9 font-mono text-sm focus-visible:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-2.5 right-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {!hiddenModalOpen && selectedNetwork?.bssid && (
              <div className="flex items-center justify-between border border-border/50 bg-muted/30 p-2.5 text-xs">
                <div>
                  <span className="block font-medium text-foreground">
                    {t.wifi.lockBssid}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {selectedNetwork.bssid}
                  </span>
                </div>
                <Switch checked={pinBssid} onCheckedChange={setPinBssid} />
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSelectedNetwork(null)
                  setHiddenModalOpen(false)
                }}
                className="text-xs"
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={
                  connecting ||
                  !isAuthenticated ||
                  (hiddenModalOpen && !hiddenSsid.trim())
                }
                className="gap-1.5 text-xs"
              >
                <Wifi className="size-3.5" />
                {connecting ? t.wifi.connecting : t.wifi.joinNetwork}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
