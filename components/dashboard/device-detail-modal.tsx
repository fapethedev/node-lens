"use client"

import * as React from "react"
import {
  Activity,
  Tag,
  Save,
  Scan,
  AlertTriangle,
  Power,
  Gauge,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { DeviceRecord } from "@/lib/db"
import {
  OpenPort,
  PortProfile,
  RISKY_PORT_NUMBERS,
} from "@/lib/network/port-scanner"
import type { PingResult } from "@/lib/network/tools"
import { DeviceCategoryIcon } from "@/components/dashboard/device-category-icon"

interface DeviceDetailModalProps {
  device: DeviceRecord | null
  open: boolean
  isAuthenticated?: boolean
  onClose: () => void
  onDeviceUpdated: (updated: DeviceRecord) => void
  onDeviceDeleted?: (mac: string) => void
}

function parseCustomPortsInput(raw: string): number[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 65535)
    )
  ).slice(0, 128)
}

export function DeviceDetailModal({
  device,
  open,
  isAuthenticated = false,
  onClose,
  onDeviceUpdated,
  onDeviceDeleted,
}: DeviceDetailModalProps) {
  const [customName, setCustomName] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [isKnown, setIsKnown] = React.useState(false)
  const [savingInfo, setSavingInfo] = React.useState(false)
  const [saveFeedback, setSaveFeedback] = React.useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  // Outils réseau (Ping, WoL, Suppression)
  const [pinging, setPinging] = React.useState(false)
  const [pingResult, setPingResult] = React.useState<PingResult | null>(null)
  const [wolSending, setWolSending] = React.useState(false)
  const [toolMessage, setToolMessage] = React.useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)

  // Scan de ports & profils
  const [portProfile, setPortProfile] = React.useState<PortProfile>("quick")
  const [customPortsText, setCustomPortsText] =
    React.useState("22, 80, 443, 8080")
  const [scanningPorts, setScanningPorts] = React.useState(false)
  const [openPorts, setOpenPorts] = React.useState<OpenPort[]>([])
  const [newlyOpenedPorts, setNewlyOpenedPorts] = React.useState<number[]>([])
  const [portScanError, setPortScanError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (device) {
      setCustomName(device.custom_name || "")
      setNotes(device.notes || "")
      setIsKnown(device.is_known === 1)
      setSaveFeedback(null)
      setPortScanError(null)
      setNewlyOpenedPorts([])
      setPingResult(null)
      setToolMessage(null)
      setConfirmDelete(false)
      if (device.open_ports) {
        setOpenPorts(
          device.open_ports.map((p) => ({
            port: p.port,
            service: p.service,
            banner: p.banner || null,
            isRisky: RISKY_PORT_NUMBERS.has(p.port),
          }))
        )
      } else {
        setOpenPorts([])
      }
    }
  }, [device])

  if (!device) return null

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingInfo(true)
    setSaveFeedback(null)
    try {
      const res = await fetch(
        `/api/devices/${encodeURIComponent(device.mac)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customName: customName.trim() || null,
            notes: notes.trim() || null,
            isKnown,
          }),
        }
      )
      const data = await res.json()
      if (!res.ok) {
        setSaveFeedback({
          type: "error",
          message: data.error || "Erreur lors de la sauvegarde",
        })
        return
      }
      onDeviceUpdated(data)
      setSaveFeedback({
        type: "success",
        message: "Modifications enregistrées avec succès",
      })
    } catch {
      setSaveFeedback({
        type: "error",
        message: "Erreur réseau lors de la sauvegarde",
      })
    } finally {
      setSavingInfo(false)
    }
  }

  const handleRunPortScan = async () => {
    setScanningPorts(true)
    setPortScanError(null)
    setNewlyOpenedPorts([])

    const customPorts =
      portProfile === "custom"
        ? parseCustomPortsInput(customPortsText)
        : undefined
    if (
      portProfile === "custom" &&
      (!customPorts || customPorts.length === 0)
    ) {
      setPortScanError("Veuillez saisir au moins un port TCP valide (1-65535)")
      setScanningPorts(false)
      return
    }

    try {
      const res = await fetch("/api/devices/port-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ip: device.ip,
          profile: portProfile,
          ports: customPorts,
          grabBanners: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPortScanError(data.error || "Échec du scan de ports")
        return
      }

      setOpenPorts(data.openPorts || [])
      setNewlyOpenedPorts(data.newlyOpenedPorts || [])
      onDeviceUpdated({
        ...device,
        open_ports: (data.openPorts || []).map((p: OpenPort) => ({
          port: p.port,
          service: p.service,
          banner: p.banner || null,
          scanned_at: new Date().toISOString(),
        })),
      })
    } catch {
      setPortScanError("Erreur réseau lors du scan de ports")
    } finally {
      setScanningPorts(false)
    }
  }

  const handlePingTest = async () => {
    setPinging(true)
    setToolMessage(null)
    try {
      const res = await fetch("/api/tools/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: device.ip, count: 4 }),
      })
      const data = await res.json()
      if (!res.ok) {
        setToolMessage(data.error || "Erreur lors du test Ping")
        return
      }
      setPingResult(data)
    } catch {
      setToolMessage("Erreur réseau lors du test Ping")
    } finally {
      setPinging(false)
    }
  }

  const handleWakeOnLan = async () => {
    setWolSending(true)
    setToolMessage(null)
    try {
      const res = await fetch("/api/tools/wol", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mac: device.mac }),
      })
      const data = await res.json()
      setToolMessage(data.message || data.error || "Magic Packet traité")
    } catch {
      setToolMessage("Erreur lors de l'envoi Wake-on-LAN")
    } finally {
      setWolSending(false)
    }
  }

  const handleDeleteDevice = async () => {
    setDeleting(true)
    try {
      const res = await fetch(
        `/api/devices/${encodeURIComponent(device.mac)}`,
        { method: "DELETE" }
      )
      if (res.ok) {
        onDeviceDeleted?.(device.mac)
        onClose()
      } else {
        const data = await res.json().catch(() => ({}))
        setToolMessage(data.error || "Impossible de supprimer l'appareil")
      }
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  const hasRiskyPorts = openPorts.some((p) => p.isRisky)

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-primary/20 bg-card sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="flex items-center gap-2 font-heading text-base text-foreground">
              <DeviceCategoryIcon category={device.device_type} />
              {device.custom_name || device.hostname || device.ip}
            </DialogTitle>
            <div className="flex items-center gap-1.5">
              {device.device_type && device.device_type !== "unknown" && (
                <Badge
                  variant="secondary"
                  className="font-mono text-[10px] uppercase"
                >
                  {device.device_type}
                </Badge>
              )}
              <Badge
                variant={device.is_known ? "outline" : "destructive"}
                className="font-mono text-[10px] uppercase"
              >
                {device.is_known ? "Approuvé" : "Non Approuvé / Inconnu"}
              </Badge>
            </div>
          </div>
          <DialogDescription className="font-mono text-xs text-muted-foreground">
            MAC: {device.mac} • {device.vendor || "Constructeur générique"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Identity & Technical Metadata */}
          <div className="grid grid-cols-2 gap-3 border border-border/50 bg-muted/40 p-3 font-mono text-xs">
            <div>
              <span className="block text-[10px] text-muted-foreground uppercase">
                Adresse IPv4
              </span>
              <span className="font-bold text-foreground">{device.ip}</span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground uppercase">
                Nom d'hôte (mDNS/DNS)
              </span>
              <span className="block truncate text-foreground">
                {device.hostname || "Non résolu"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground uppercase">
                Premier contact
              </span>
              <span className="text-muted-foreground">
                {new Date(device.first_seen).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground uppercase">
                Dernière activité
              </span>
              <span className="text-muted-foreground">
                {new Date(device.last_seen).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Device Custom Metadata Form */}
          <form
            onSubmit={handleSaveInfo}
            className="space-y-3 border border-border/60 bg-card p-3"
          >
            <h4 className="flex items-center gap-1.5 font-heading text-xs font-semibold text-foreground uppercase">
              <Tag className="size-3.5 text-primary" />
              Classification & Alias Utilisateur
            </h4>

            <div className="space-y-1">
              <label className="text-[11px] text-muted-foreground uppercase">
                Surnom / Alias
              </label>
              <Input
                type="text"
                placeholder="Ex: Mon Laptop, Caméra Salon, NAS Synology..."
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-muted-foreground uppercase">
                Notes de sécurité / Rôle
              </label>
              <textarea
                rows={2}
                placeholder="Remarques de sécurité, propriétaire, équipement autorisé..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-none border border-input bg-background p-2 font-mono text-xs focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <Switch
                  checked={isKnown}
                  onCheckedChange={setIsKnown}
                  disabled={!isAuthenticated}
                  id="is-known-switch"
                />
                <label
                  htmlFor="is-known-switch"
                  className="cursor-pointer text-xs font-medium"
                >
                  Appareil de confiance (approuvé sur ce réseau)
                </label>
              </div>

              <Button
                type="submit"
                size="xs"
                disabled={savingInfo || !isAuthenticated}
                title={
                  !isAuthenticated
                    ? "Connectez-vous en admin pour enregistrer"
                    : ""
                }
                className="gap-1.5 text-xs"
              >
                <Save className="size-3" />
                {savingInfo ? "Sauvegarde..." : "Enregistrer"}
              </Button>
            </div>

            {saveFeedback && (
              <div
                className={`border p-2 text-xs ${
                  saveFeedback.type === "success"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                {saveFeedback.message}
              </div>
            )}
          </form>

          {/* Port Scanning & Cyber Audit Tool */}
          <div className="space-y-3 border border-border/60 bg-card p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="flex items-center gap-1.5 font-heading text-xs font-semibold text-foreground uppercase">
                  <Activity className="size-3.5 text-primary" />
                  Audit des Ports TCP & Bannières
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Scan ciblé par profil avec détection des nouveaux services
                </p>
              </div>
              <Button
                variant="outline"
                size="xs"
                onClick={handleRunPortScan}
                disabled={scanningPorts || !isAuthenticated}
                title={
                  !isAuthenticated
                    ? "Connectez-vous en admin pour scanner les ports"
                    : ""
                }
                className="gap-1.5 self-start border-primary/30 text-xs text-primary hover:border-primary sm:self-auto"
              >
                <Scan
                  className={`size-3.5 ${scanningPorts ? "animate-spin" : ""}`}
                />
                {scanningPorts ? "Scan en cours..." : "Scanner les ports"}
              </Button>
            </div>

            {/* Profile Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "quick", label: "Rapide" },
                  { id: "iot", label: "IoT & Caméras" },
                  { id: "server", label: "Serveurs & DB" },
                  { id: "custom", label: "Personnalisé" },
                ] as const
              ).map((prof) => (
                <Button
                  key={prof.id}
                  type="button"
                  size="xs"
                  variant={portProfile === prof.id ? "default" : "outline"}
                  onClick={() => setPortProfile(prof.id)}
                  className="text-[11px]"
                >
                  {prof.label}
                </Button>
              ))}
            </div>

            {portProfile === "custom" && (
              <Input
                type="text"
                placeholder="Ports séparés par des virgules (ex: 22, 80, 443, 8080)"
                value={customPortsText}
                onChange={(e) => setCustomPortsText(e.target.value)}
                className="font-mono text-xs"
              />
            )}

            {portScanError && (
              <div className="rounded border border-destructive/30 bg-destructive/10 p-2 text-xs text-destructive">
                {portScanError}
              </div>
            )}

            {newlyOpenedPorts.length > 0 && (
              <div className="flex items-center gap-2 border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-500">
                <AlertTriangle className="size-4 shrink-0" />
                <span>
                  Nouveaux ports détectés depuis le dernier scan :{" "}
                  {newlyOpenedPorts.join(", ")}
                </span>
              </div>
            )}

            {hasRiskyPorts && (
              <div className="flex items-center gap-2 border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-500">
                <AlertTriangle className="size-4 shrink-0" />
                <span>
                  Avertissement : des ports potentiellement vulnérables ou non
                  chiffrés sont ouverts sur cet appareil !
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              {openPorts.map((p) => {
                const isNewPort = newlyOpenedPorts.includes(p.port)
                return (
                  <div
                    key={p.port}
                    className={`flex flex-col gap-1 border p-2 font-mono text-xs ${
                      p.isRisky
                        ? "border-rose-500/40 bg-rose-500/5 text-rose-500"
                        : "border-border/60 bg-muted/30 text-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-primary">
                          Port {p.port}
                        </span>
                        <span>•</span>
                        <span className="font-medium">{p.service}</span>
                        {isNewPort && (
                          <Badge
                            variant="outline"
                            className="border-amber-500/50 px-1 py-0 text-[9px] text-amber-500"
                          >
                            NOUVEAU
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {p.isRisky ? (
                          <Badge
                            variant="destructive"
                            className="px-1.5 py-0 text-[10px]"
                          >
                            RISQUE ÉLEVÉ
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/40 px-1.5 py-0 text-[10px] text-emerald-500"
                          >
                            OUVERT
                          </Badge>
                        )}
                      </div>
                    </div>
                    {p.banner && (
                      <div className="truncate text-[10px] text-muted-foreground">
                        Bannière : {p.banner}
                      </div>
                    )}
                  </div>
                )
              })}

              {openPorts.length === 0 && !scanningPorts && (
                <p className="py-3 text-center text-xs text-muted-foreground italic">
                  Aucun port ouvert détecté sur les services scannés, ou aucun
                  scan n'a encore été lancé.
                </p>
              )}
            </div>
          </div>

          {/* Local Diagnostic & Control Tools */}
          <div className="space-y-3 border border-border/60 bg-card p-3">
            <h4 className="font-heading text-xs font-semibold text-foreground uppercase">
              Outils Réseau Locaux
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={pinging || !isAuthenticated}
                onClick={handlePingTest}
                className="gap-1.5 text-xs"
              >
                <Gauge
                  className={`size-3.5 ${pinging ? "animate-spin" : ""}`}
                />
                {pinging ? "Ping en cours..." : "Ping / Latence"}
              </Button>

              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={wolSending || !isAuthenticated}
                onClick={handleWakeOnLan}
                className="gap-1.5 text-xs"
              >
                <Power className="size-3.5" />
                {wolSending ? "Envoi WoL..." : "Wake-on-LAN"}
              </Button>

              {!confirmDelete ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  disabled={!isAuthenticated || device.is_self === 1}
                  onClick={() => setConfirmDelete(true)}
                  className="ml-auto gap-1.5 text-xs text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-3.5" />
                  Supprimer
                </Button>
              ) : (
                <div className="ml-auto flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="xs"
                    variant="destructive"
                    disabled={deleting}
                    onClick={handleDeleteDevice}
                    className="text-xs"
                  >
                    {deleting ? "Suppression..." : "Confirmer"}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs"
                  >
                    Annuler
                  </Button>
                </div>
              )}
            </div>

            {pingResult && (
              <div className="grid grid-cols-3 gap-2 border border-border/50 bg-muted/30 p-2 font-mono text-[11px]">
                <div>
                  <span className="block text-muted-foreground">Paquets</span>
                  <span className="font-semibold text-foreground">
                    {pingResult.received}/{pingResult.transmitted} reçus
                  </span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Perte</span>
                  <span className="font-semibold text-foreground">
                    {pingResult.packetLossPercent}%
                  </span>
                </div>
                <div>
                  <span className="block text-muted-foreground">
                    Latence moy.
                  </span>
                  <span className="font-semibold text-primary">
                    {pingResult.avgMs !== null
                      ? `${pingResult.avgMs.toFixed(1)} ms`
                      : "Injoignable"}
                  </span>
                </div>
              </div>
            )}

            {toolMessage && (
              <div className="border border-primary/30 bg-primary/5 p-2 font-mono text-xs text-foreground">
                {toolMessage}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="text-xs">
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
