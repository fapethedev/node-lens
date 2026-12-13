"use client"

import * as React from "react"
import {
  Search,
  ShieldAlert,
  Copy,
  Check,
  Maximize2,
  AlertTriangle,
  Network,
} from "lucide-react"
import type { DeviceRecord } from "@/lib/db"
import type { NetworkInterfaceInfo } from "@/lib/network/interfaces"
import { RISKY_PORT_NUMBERS } from "@/lib/network/port-constants"
import { DeviceCategoryIcon } from "@/components/dashboard/device-category-icon"
import { HostInspectorPane } from "@/components/dashboard/host-inspector-pane"
import { useI18n } from "@/lib/i18n/context"

interface DeviceInventoryProps {
  devices: DeviceRecord[]
  interfaces?: NetworkInterfaceInfo[]
  selectedInterface?: string
  customCidr?: string
  activeDevice?: DeviceRecord | null
  isAuthenticated?: boolean
  onSelectInterface?: (iface: string) => void
  onCustomCidrChange?: (cidr: string) => void
  onSelectDevice: (device: DeviceRecord) => void
  onOpenModal?: (device: DeviceRecord) => void
  onDeviceUpdated: (updated: DeviceRecord) => void
  onDeviceDeleted?: (mac: string) => void
  onTriggerScan: () => void
  isScanning: boolean
}

export function DeviceInventory({
  devices,
  interfaces = [],
  selectedInterface = "",
  customCidr = "",
  activeDevice = null,
  isAuthenticated = false,
  onSelectInterface,
  onCustomCidrChange,
  onSelectDevice,
  onOpenModal,
  onDeviceUpdated,
  onDeviceDeleted,
  onTriggerScan,
  isScanning,
}: DeviceInventoryProps) {
  const { t } = useI18n()
  const [search, setSearch] = React.useState("")
  const [filterMode, setFilterMode] = React.useState<
    "all" | "online" | "untrusted" | "with_ports"
  >("all")
  const [copiedMac, setCopiedMac] = React.useState<string | null>(null)

  const copyToClipboard = async (text: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement("textarea")
        textarea.value = text
        textarea.style.position = "fixed"
        textarea.style.opacity = "0"
        document.body.appendChild(textarea)
        textarea.focus()
        textarea.select()
        document.execCommand("copy")
        document.body.removeChild(textarea)
      }
      setCopiedMac(text)
      setTimeout(() => setCopiedMac(null), 1800)
    } catch {
      // Clipboard blocked
    }
  }

  const filteredDevices = devices.filter((d) => {
    const q = search.toLowerCase()
    const matchesSearch =
      d.ip.toLowerCase().includes(q) ||
      d.mac.toLowerCase().includes(q) ||
      (d.hostname && d.hostname.toLowerCase().includes(q)) ||
      (d.custom_name && d.custom_name.toLowerCase().includes(q)) ||
      (d.vendor && d.vendor.toLowerCase().includes(q))

    if (!matchesSearch) return false
    if (filterMode === "online") return d.status === "online"
    if (filterMode === "untrusted") return d.is_known === 0
    if (filterMode === "with_ports") {
      return Boolean(d.open_ports && d.open_ports.length > 0)
    }
    return true
  })

  const onlineCount = devices.filter((d) => d.status === "online").length
  const untrustedCount = devices.filter((d) => d.is_known === 0).length
  const portsCount = devices.filter(
    (d) => d.open_ports && d.open_ports.length > 0
  ).length

  const inspectedDevice =
    activeDevice || filteredDevices[0] || devices[0] || null

  return (
    <div className="space-y-4">
      {/* Control Toolbar aligned cleanly to .wrap */}
      <div className="nl-toolbar">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 font-mono text-xs text-[#98989e]">
            <Network className="size-3.5 text-[#b11226]" aria-hidden="true" />
            <span>{t.inventory.scanTarget}</span>
          </span>
          <select
            value={selectedInterface}
            onChange={(e) => onSelectInterface?.(e.target.value)}
            aria-label={t.inventory.autoInterface}
            className="nl-select"
          >
            <option value="">{t.inventory.autoInterface}</option>
            {interfaces.map((iface) => (
              <option key={iface.name} value={iface.name}>
                {iface.name} ({iface.ip || "-"}
                {iface.cidr ? ` · ${iface.cidr}` : ""})
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder={t.inventory.cidrPlaceholder}
            value={customCidr}
            onChange={(e) => onCustomCidrChange?.(e.target.value)}
            className="nl-input w-56"
          />
        </div>

        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#98989e]"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder={t.inventory.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="nl-input w-full pl-8"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`nl-filter-chip ${filterMode === "all" ? "is-active" : ""}`}
          >
            {t.inventory.filterAll} ({devices.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("online")}
            className={`nl-filter-chip ${filterMode === "online" ? "is-active" : ""}`}
          >
            {t.inventory.filterOnline} ({onlineCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("untrusted")}
            className={`nl-filter-chip ${
              filterMode === "untrusted" ? "is-active" : ""
            }`}
          >
            {t.inventory.filterUntrusted} ({untrustedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("with_ports")}
            className={`nl-filter-chip ${
              filterMode === "with_ports" ? "is-active" : ""
            }`}
          >
            {t.inventory.filterWithPorts} ({portsCount})
          </button>
        </div>
      </div>

      {untrustedCount > 0 && filterMode !== "untrusted" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-[#b11226]/50 bg-[#b11226]/10 px-4 py-2.5 font-mono text-xs text-[#efefef]">
          <span className="flex items-center gap-2">
            <ShieldAlert
              className="size-4 shrink-0 text-[#b11226]"
              aria-hidden="true"
            />
            <span>
              {untrustedCount} {t.inventory.untrustedBanner}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setFilterMode("untrusted")}
            className="nl-filter-chip"
          >
            {t.inventory.filterUntrustedBtn}
          </button>
        </div>
      )}

      {/* Split App-Frame: Left Inventory Ledger + Right Live Host Inspector */}
      <div className="ui app nl-reticle" aria-label={t.tabs.devices}>
        <div className="app__pane app__pane--list">
          <div className="flex items-center justify-between border-b border-[rgba(239,239,239,0.12)] bg-[#14151a] px-4 py-3 font-mono text-xs text-[#98989e]">
            <span>
              {filteredDevices.length} / {devices.length}{" "}
              {t.history.colDevices.toLowerCase()}
            </span>
            <button
              type="button"
              onClick={onTriggerScan}
              disabled={isScanning}
              className="nl-filter-chip"
            >
              {isScanning ? t.header.scanning : t.inventory.runScanBtn}
            </button>
          </div>

          <div className="nl-pane-scroll">
            {filteredDevices.length === 0 ? (
              <div className="p-8 text-center font-mono text-xs text-[#98989e]">
                <p>{t.inventory.emptyState}</p>
              </div>
            ) : (
              <ul className="divide-y divide-[rgba(239,239,239,0.08)]">
                {filteredDevices.map((device) => {
                  const isSelected = inspectedDevice?.mac === device.mac
                  const isRisky = device.open_ports?.some((p) =>
                    RISKY_PORT_NUMBERS.has(p.port)
                  )
                  return (
                    <li
                      key={device.mac}
                      className={`border-l-2 transition-colors ${
                        isSelected
                          ? "border-l-[#b11226] bg-[#181920]"
                          : "border-l-transparent hover:bg-[#14151a]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDevice(device)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`size-2 shrink-0 ${
                              device.status === "online"
                                ? "bg-emerald-400"
                                : "bg-[#56565c]"
                            }`}
                            aria-hidden="true"
                          />
                          <DeviceCategoryIcon category={device.device_type} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-sans text-sm font-medium text-[#efefef]">
                                {device.custom_name ||
                                  device.hostname ||
                                  device.ip}
                              </span>
                              {device.is_self === 1 && (
                                <span className="nl-status-pill nl-status-pill--ok">
                                  {t.common.thisHost}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 truncate font-mono text-[11px] text-[#98989e] tabular-nums">
                              <span>{device.ip}</span>
                              <span>·</span>
                              <span>{device.mac}</span>
                              <span>·</span>
                              <span className="truncate">
                                {device.vendor || t.common.genericVendor}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {device.open_ports &&
                            device.open_ports.length > 0 && (
                              <span
                                className={`nl-status-pill ${
                                  isRisky ? "nl-status-pill--crit" : ""
                                }`}
                              >
                                {isRisky && (
                                  <AlertTriangle
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                )}
                                {device.open_ports.length}{" "}
                                {t.inventory.portsSuffix}
                              </span>
                            )}
                          <span
                            role="button"
                            tabIndex={0}
                            title={t.inventory.copyMac}
                            aria-label={t.inventory.copyMac}
                            onClick={(e) => copyToClipboard(device.mac, e)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault()
                                void copyToClipboard(
                                  device.mac,
                                  e as unknown as React.MouseEvent
                                )
                              }
                            }}
                            className="inline-flex size-7 items-center justify-center border border-[rgba(239,239,239,0.12)] text-[#98989e] hover:border-[#efefef]/40 hover:text-[#efefef]"
                          >
                            {copiedMac === device.mac ? (
                              <Check className="size-3 text-emerald-400" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="app__pane app__pane--open">
          {inspectedDevice && onOpenModal && (
            <div className="flex items-center justify-end border-b border-[rgba(239,239,239,0.08)] bg-[#111216] px-4 py-1.5">
              <button
                type="button"
                onClick={() => onOpenModal(inspectedDevice)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#98989e] hover:text-[#efefef]"
              >
                <Maximize2 className="size-3" aria-hidden="true" />
                <span>{t.console.openFullModal}</span>
              </button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-hidden">
            <HostInspectorPane
              compact
              device={inspectedDevice}
              isAuthenticated={isAuthenticated}
              onDeviceUpdated={onDeviceUpdated}
              onDeviceDeleted={onDeviceDeleted}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
