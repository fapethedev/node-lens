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
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import type { DeviceRecord } from "@/lib/db"
import {
  type OpenPort,
  type PortProfile,
  RISKY_PORT_NUMBERS,
} from "@/lib/network/port-constants"
import type { PingResult } from "@/lib/network/tools"
import { DeviceCategoryIcon } from "@/components/dashboard/device-category-icon"
import { useI18n } from "@/lib/i18n/context"

export interface HostInspectorPaneProps {
  device: DeviceRecord | null
  isAuthenticated?: boolean
  onDeviceUpdated: (updated: DeviceRecord) => void
  onDeviceDeleted?: (mac: string) => void
  onRequestClose?: () => void
  compact?: boolean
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

export function HostInspectorPane({
  device,
  isAuthenticated = false,
  onDeviceUpdated,
  onDeviceDeleted,
  onRequestClose,
  compact = false,
}: HostInspectorPaneProps) {
  const { t } = useI18n()
  const [customName, setCustomName] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [isKnown, setIsKnown] = React.useState(false)
  const [savingInfo, setSavingInfo] = React.useState(false)
  const [saveFeedback, setSaveFeedback] = React.useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  const [pinging, setPinging] = React.useState(false)
  const [pingResult, setPingResult] = React.useState<PingResult | null>(null)
  const [wolSending, setWolSending] = React.useState(false)
  const [toolMessage, setToolMessage] = React.useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)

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

  if (!device) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center font-mono text-xs text-[#98989e]">
        <Scan className="mb-3 size-8 text-[#b11226]" aria-hidden="true" />
        <p className="font-sans text-base font-medium text-[#efefef]">
          {t.console.selectPromptTitle}
        </p>
        <p className="mt-1 max-w-sm text-[#98989e]">
          {t.console.selectPromptDesc}
        </p>
      </div>
    )
  }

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
          message: data.error || "Save failed",
        })
        return
      }
      onDeviceUpdated(data)
      setSaveFeedback({
        type: "success",
        message: t.console.aliasSaved,
      })
    } catch {
      setSaveFeedback({
        type: "error",
        message: t.auth.errServer,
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
      setPortScanError("Enter valid TCP ports (1-65535)")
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
        setPortScanError(data.error || "Port scan failed")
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
      setPortScanError(t.auth.errServer)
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
        setToolMessage(data.error || "Ping failed")
        return
      }
      setPingResult(data)
    } catch {
      setToolMessage(t.auth.errServer)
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
      setToolMessage(data.message || data.error || "Magic packet dispatched")
    } catch {
      setToolMessage(t.auth.errServer)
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
        onRequestClose?.()
      } else {
        const data = await res.json().catch(() => ({}))
        setToolMessage(data.error || "Delete failed")
      }
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  const hasRiskyPorts = openPorts.some((p) => p.isRisky)
  const profileLabels: { id: PortProfile; label: string }[] = [
    { id: "quick", label: t.detail.profileQuick },
    { id: "iot", label: t.detail.profileIot },
    { id: "server", label: t.detail.profileServer },
    { id: "custom", label: t.detail.profileCustom },
  ]

  return (
    <div className={compact ? "flex h-full flex-col" : "space-y-4"}>
      {/* Header bar when embedded in app-frame */}
      {compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(239,239,239,0.12)] bg-[#14151a] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <DeviceCategoryIcon category={device.device_type} />
            <div className="min-w-0">
              <div className="truncate font-sans text-sm font-medium text-[#efefef]">
                {device.custom_name || device.hostname || device.ip}
              </div>
              <div className="truncate font-mono text-[11px] text-[#98989e]">
                {device.ip} · {device.mac} ·{" "}
                {device.vendor || t.common.genericVendor}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`nl-status-pill ${
                device.is_known ? "nl-status-pill--ok" : "nl-status-pill--warn"
              }`}
            >
              {device.is_known
                ? t.detail.trustBadgeApproved
                : t.detail.trustBadgeUnknown}
            </span>
          </div>
        </div>
      )}

      <div className={compact ? "nl-pane-scroll space-y-4 p-4" : "space-y-4"}>
        {/* Metadata Strip */}
        <div className="grid grid-cols-2 gap-3 border border-[rgba(239,239,239,0.12)] bg-[#14151a] p-3 font-mono text-xs sm:grid-cols-4">
          <div>
            <span className="block text-[10px] text-[#98989e] uppercase">
              {t.detail.ipv4Label}
            </span>
            <span className="font-medium text-[#efefef] tabular-nums">
              {device.ip}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#98989e] uppercase">
              {t.detail.hostnameLabel}
            </span>
            <span className="block truncate text-[#efefef]">
              {device.hostname || t.detail.notResolved}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#98989e] uppercase">
              {t.detail.firstSeen}
            </span>
            <span className="text-[#98989e]">
              {new Date(device.first_seen).toLocaleDateString()}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#98989e] uppercase">
              {t.detail.lastSeen}
            </span>
            <span className="text-[#98989e]">
              {new Date(device.last_seen).toLocaleTimeString()}
            </span>
          </div>
        </div>

        {/* Local Network Tools */}
        <div className="space-y-3 border border-[rgba(239,239,239,0.12)] bg-[#14151a] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-mono text-xs font-medium text-[#efefef] uppercase">
              <Gauge className="size-3.5 text-[#b11226]" aria-hidden="true" />
              {t.detail.localToolsTitle}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePingTest}
                disabled={pinging || !isAuthenticated}
                className="nl-filter-chip"
              >
                <Activity className="size-3" aria-hidden="true" />
                {pinging ? t.detail.pinging : t.detail.pingBtn}
              </button>
              <button
                type="button"
                onClick={handleWakeOnLan}
                disabled={wolSending || !isAuthenticated}
                className="nl-filter-chip"
              >
                <Power className="size-3" aria-hidden="true" />
                {wolSending ? t.detail.wolSending : t.detail.wolBtn}
              </button>
              {isAuthenticated &&
                (confirmDelete ? (
                  <span className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDeleteDevice}
                      className="nl-filter-chip is-active"
                    >
                      {t.common.confirm}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="nl-filter-chip"
                    >
                      {t.common.cancel}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    title={t.common.delete}
                    className="nl-filter-chip text-[#ff6b7a]"
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                    {t.common.delete}
                  </button>
                ))}
            </div>
          </div>

          {pingResult && (
            <div className="grid grid-cols-3 gap-2 border border-[rgba(239,239,239,0.08)] bg-[#0b0c0f] p-2.5 font-mono text-xs">
              <div>
                <span className="block text-[10px] text-[#98989e]">
                  {t.detail.packets}
                </span>
                <span className="text-[#efefef]">
                  {pingResult.received}/{pingResult.transmitted}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#98989e]">
                  {t.detail.loss}
                </span>
                <span className="text-[#efefef]">
                  {pingResult.packetLossPercent}%
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#98989e]">
                  {t.detail.avgLatency}
                </span>
                <span className="text-[#34d399]">
                  {pingResult.avgMs !== null
                    ? `${pingResult.avgMs} ms`
                    : t.detail.unreachable}
                </span>
              </div>
            </div>
          )}

          {toolMessage && (
            <div className="border border-[rgba(239,239,239,0.12)] bg-[#0b0c0f] px-3 py-2 font-mono text-xs text-[#efefef]">
              {toolMessage}
            </div>
          )}
        </div>

        {/* TCP Port Scanner */}
        <div className="space-y-3 border border-[rgba(239,239,239,0.12)] bg-[#14151a] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-1.5 font-mono text-xs font-medium text-[#efefef] uppercase">
                <Scan className="size-3.5 text-[#b11226]" aria-hidden="true" />
                {t.detail.portAuditTitle}
              </h4>
              <p className="text-[11px] text-[#98989e]">
                {t.detail.portAuditDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunPortScan}
              disabled={scanningPorts || !isAuthenticated}
              className="btn btn--primary"
            >
              <Scan className="size-3.5" aria-hidden="true" />
              <span>
                {scanningPorts ? t.detail.scanningPorts : t.detail.scanPortsBtn}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {profileLabels.map((prof) => (
              <button
                key={prof.id}
                type="button"
                onClick={() => setPortProfile(prof.id)}
                className={`nl-filter-chip ${
                  portProfile === prof.id ? "is-active" : ""
                }`}
              >
                {prof.label}
              </button>
            ))}
          </div>

          {portProfile === "custom" && (
            <Input
              type="text"
              placeholder={t.detail.customPortsPlaceholder}
              value={customPortsText}
              onChange={(e) => setCustomPortsText(e.target.value)}
              className="h-9 rounded-sm border-[rgba(239,239,239,0.18)] bg-[#0b0c0f] font-mono text-xs text-[#efefef]"
            />
          )}

          {portScanError && (
            <div className="border border-[#b11226]/60 bg-[#b11226]/15 p-2 font-mono text-xs text-[#ff8a96]">
              {portScanError}
            </div>
          )}

          {hasRiskyPorts && (
            <div className="flex items-start gap-2 border border-[#b11226]/60 bg-[#b11226]/15 p-2.5 font-mono text-xs text-[#ff8a96]">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-[#b11226]"
                aria-hidden="true"
              />
              <span>{t.detail.riskyPortWarning}</span>
            </div>
          )}

          {openPorts.length > 0 ? (
            <div className="space-y-1.5">
              {openPorts.map((p) => {
                const isNew = newlyOpenedPorts.includes(p.port)
                return (
                  <div
                    key={p.port}
                    className={`border px-3 py-2 font-mono text-xs ${
                      p.isRisky
                        ? "border-[#b11226]/60 bg-[#b11226]/10"
                        : "border-[rgba(239,239,239,0.1)] bg-[#0b0c0f]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#efefef]">
                        TCP/{p.port} — {p.service}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isNew && (
                          <span className="nl-status-pill nl-status-pill--ok">
                            NEW
                          </span>
                        )}
                        {p.isRisky && (
                          <span className="nl-status-pill nl-status-pill--crit">
                            RISK
                          </span>
                        )}
                      </div>
                    </div>
                    {p.banner && (
                      <div className="mt-1 truncate text-[11px] text-[#98989e]">
                        {p.banner}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="font-mono text-xs text-[#98989e]">
              {t.detail.noPortsMsg}
            </p>
          )}
        </div>

        {/* Metadata Edit Form */}
        <form
          onSubmit={handleSaveInfo}
          className="space-y-3 border border-[rgba(239,239,239,0.12)] bg-[#14151a] p-3"
        >
          <h4 className="flex items-center gap-1.5 font-mono text-xs font-medium text-[#efefef] uppercase">
            <Tag className="size-3.5 text-[#b11226]" aria-hidden="true" />
            {t.detail.classificationTitle}
          </h4>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] text-[#98989e] uppercase">
                {t.detail.aliasLabel}
              </label>
              <Input
                type="text"
                placeholder={t.detail.aliasPlaceholder}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                disabled={!isAuthenticated}
                className="h-9 rounded-sm border-[rgba(239,239,239,0.18)] bg-[#0b0c0f] font-mono text-xs text-[#efefef]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#98989e] uppercase">
                {t.detail.notesLabel}
              </label>
              <Input
                type="text"
                placeholder={t.detail.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={!isAuthenticated}
                className="h-9 rounded-sm border-[rgba(239,239,239,0.18)] bg-[#0b0c0f] font-mono text-xs text-[#efefef]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2 font-mono text-xs text-[#efefef]">
              <Switch
                checked={isKnown}
                onCheckedChange={setIsKnown}
                disabled={!isAuthenticated}
              />
              <span>{t.detail.trustedSwitch}</span>
            </label>

            <button
              type="submit"
              disabled={savingInfo || !isAuthenticated}
              className="nl-filter-chip is-active"
            >
              <Save className="size-3.5" aria-hidden="true" />
              <span>{savingInfo ? t.common.saving : t.common.save}</span>
            </button>
          </div>

          {saveFeedback && (
            <p
              className={`font-mono text-xs ${
                saveFeedback.type === "success"
                  ? "text-[#34d399]"
                  : "text-[#ff6b7a]"
              }`}
            >
              {saveFeedback.message}
            </p>
          )}
        </form>
      </div>
    </div>
  )
}
