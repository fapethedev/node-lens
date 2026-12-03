"use client"

import * as React from "react"
import {
  HardDrive,
  Search,
  ShieldAlert,
  ShieldCheck,
  Activity,
  Copy,
  Check,
  ChevronRight,
  Tag,
  AlertTriangle,
  LayoutGrid,
  List,
  Network,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DeviceRecord } from "@/lib/db"
import type { NetworkInterfaceInfo } from "@/lib/network/interfaces"
import { RISKY_PORT_NUMBERS } from "@/lib/network/port-scanner"
import { DeviceCategoryIcon } from "@/components/dashboard/device-category-icon"
import { useI18n } from "@/lib/i18n/context"

interface DeviceInventoryProps {
  devices: DeviceRecord[]
  interfaces?: NetworkInterfaceInfo[]
  selectedInterface?: string
  customCidr?: string
  onSelectInterface?: (iface: string) => void
  onCustomCidrChange?: (cidr: string) => void
  onSelectDevice: (device: DeviceRecord) => void
  onTriggerScan: () => void
  isScanning: boolean
}

export function DeviceInventory({
  devices,
  interfaces = [],
  selectedInterface = "",
  customCidr = "",
  onSelectInterface,
  onCustomCidrChange,
  onSelectDevice,
  onTriggerScan,
  isScanning,
}: DeviceInventoryProps) {
  const { t } = useI18n()
  const [search, setSearch] = React.useState("")
  const [filterMode, setFilterMode] = React.useState<
    "all" | "online" | "untrusted" | "with_ports"
  >("all")
  const [viewMode, setViewMode] = React.useState<"table" | "cards">("table")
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
      setTimeout(() => setCopiedMac(null), 2000)
    } catch {
      // Clipboard blocked by browser policy
    }
  }

  const filteredDevices = devices.filter((d) => {
    const searchLower = search.toLowerCase()
    const matchesSearch =
      d.ip.toLowerCase().includes(searchLower) ||
      d.mac.toLowerCase().includes(searchLower) ||
      (d.hostname && d.hostname.toLowerCase().includes(searchLower)) ||
      (d.custom_name && d.custom_name.toLowerCase().includes(searchLower)) ||
      (d.vendor && d.vendor.toLowerCase().includes(searchLower))

    if (!matchesSearch) return false

    if (filterMode === "online") return d.status === "online"
    if (filterMode === "untrusted") return d.is_known === 0
    if (filterMode === "with_ports") return (d.open_ports?.length || 0) > 0

    return true
  })

  const countUntrusted = devices.filter((d) => d.is_known === 0).length
  const countOnline = devices.filter((d) => d.status === "online").length
  const countWithPorts = devices.filter(
    (d) => (d.open_ports?.length || 0) > 0
  ).length

  return (
    <div className="space-y-4">
      {/* Target Interface & CIDR Selector */}
      {interfaces.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border border-border/60 bg-muted/20 p-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Network className="size-3.5 text-primary" />
            <span className="tracking-wider uppercase">
              {t.inventory.scanTarget}
            </span>
          </div>
          <select
            value={selectedInterface}
            onChange={(e) => onSelectInterface?.(e.target.value)}
            className="h-8 border border-input bg-background px-2 font-mono text-xs focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none"
          >
            <option value="">{t.inventory.autoInterface}</option>
            {interfaces.map((iface) => (
              <option key={iface.name} value={iface.name}>
                {iface.name} ({iface.type}
                {iface.cidr ? ` • ${iface.cidr}` : ""})
              </option>
            ))}
          </select>
          <Input
            type="text"
            placeholder={t.inventory.cidrPlaceholder}
            value={customCidr}
            onChange={(e) => onCustomCidrChange?.(e.target.value)}
            className="h-8 max-w-[230px] border-input font-mono text-xs"
          />
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative max-w-sm min-w-[240px]">
            <Search className="absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t.inventory.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 border-primary/20 pl-8 font-mono text-xs"
            />
          </div>

          {/* Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant={filterMode === "all" ? "default" : "outline"}
              size="xs"
              onClick={() => setFilterMode("all")}
              className="text-xs"
            >
              {t.inventory.filterAll} ({devices.length})
            </Button>
            <Button
              variant={filterMode === "online" ? "default" : "outline"}
              size="xs"
              onClick={() => setFilterMode("online")}
              className="text-xs"
            >
              {t.inventory.filterOnline} ({countOnline})
            </Button>
            <Button
              variant={filterMode === "untrusted" ? "default" : "outline"}
              size="xs"
              onClick={() => setFilterMode("untrusted")}
              className={`text-xs ${
                countUntrusted > 0 && filterMode !== "untrusted"
                  ? "border-amber-500/50 text-amber-500"
                  : ""
              }`}
            >
              {t.inventory.filterUntrusted} ({countUntrusted})
            </Button>
            <Button
              variant={filterMode === "with_ports" ? "default" : "outline"}
              size="xs"
              onClick={() => setFilterMode("with_ports")}
              className="text-xs"
            >
              {t.inventory.filterWithPorts} ({countWithPorts})
            </Button>
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 self-end sm:self-auto">
          <Button
            variant={viewMode === "table" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => setViewMode("table")}
            title={t.inventory.tableView}
          >
            <List className="size-3.5" />
          </Button>
          <Button
            variant={viewMode === "cards" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => setViewMode("cards")}
            title={t.inventory.cardsView}
          >
            <LayoutGrid className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Untrusted devices warning banner */}
      {countUntrusted > 0 && filterMode !== "untrusted" && (
        <div className="flex items-center justify-between gap-3 border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              <strong>{t.inventory.untrustedBannerTitle}</strong>{" "}
              {countUntrusted} {t.inventory.untrustedBanner}
            </span>
          </div>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setFilterMode("untrusted")}
            className="shrink-0 border-amber-500/40 text-[11px] text-amber-500 hover:bg-amber-500/10"
          >
            {t.inventory.filterUntrustedBtn}
          </Button>
        </div>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <div className="overflow-x-auto border border-border/70 bg-card">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="border-border/60 hover:bg-transparent">
                <TableHead className="w-8 font-mono text-[11px] uppercase">
                  {t.inventory.colState}
                </TableHead>
                <TableHead className="font-mono text-[11px] uppercase">
                  {t.inventory.colDevice}
                </TableHead>
                <TableHead className="font-mono text-[11px] uppercase">
                  {t.inventory.colIp}
                </TableHead>
                <TableHead className="font-mono text-[11px] uppercase">
                  {t.inventory.colMacVendor}
                </TableHead>
                <TableHead className="font-mono text-[11px] uppercase">
                  {t.inventory.colTrust}
                </TableHead>
                <TableHead className="font-mono text-[11px] uppercase">
                  {t.inventory.colPorts}
                </TableHead>
                <TableHead className="text-right font-mono text-[11px] uppercase">
                  {t.inventory.colAction}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDevices.map((device) => {
                const isOnline = device.status === "online"
                const riskyPorts = device.open_ports?.filter((p) =>
                  RISKY_PORT_NUMBERS.has(p.port)
                )

                return (
                  <TableRow
                    key={device.mac}
                    onClick={() => onSelectDevice(device)}
                    className="cursor-pointer border-border/50 font-mono text-xs transition-colors hover:bg-primary/5"
                  >
                    {/* Status Dot */}
                    <TableCell className="w-8">
                      <div className="flex items-center justify-center">
                        <span
                          className={`size-2.5 rounded-full ${
                            isOnline
                              ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                              : "bg-muted-foreground/40"
                          }`}
                          title={isOnline ? t.common.online : t.common.offline}
                        />
                      </div>
                    </TableCell>

                    {/* Device Name */}
                    <TableCell>
                      <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        <DeviceCategoryIcon
                          category={device.device_type}
                          className="size-3.5 shrink-0 text-primary/80"
                        />
                        {device.custom_name ? (
                          <>
                            <Tag className="size-3 shrink-0 text-primary" />
                            <span>{device.custom_name}</span>
                          </>
                        ) : (
                          <span>{device.hostname || t.common.unknownHost}</span>
                        )}
                        {device.is_self === 1 && (
                          <Badge
                            variant="outline"
                            className="border-primary/40 px-1 py-0 text-[9px] text-primary"
                          >
                            {t.common.thisHost}
                          </Badge>
                        )}
                      </div>
                      {device.custom_name && device.hostname && (
                        <span className="block truncate text-[10px] text-muted-foreground">
                          mDNS: {device.hostname}
                        </span>
                      )}
                    </TableCell>

                    {/* IP Address */}
                    <TableCell>
                      <span className="font-bold text-foreground">
                        {device.ip}
                      </span>
                    </TableCell>

                    {/* MAC & Vendor */}
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">
                          {device.mac}
                        </span>
                        <button
                          onClick={(e) => copyToClipboard(device.mac, e)}
                          title={t.inventory.copyMac}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          {copiedMac === device.mac ? (
                            <Check className="size-3 text-emerald-500" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>
                      <Badge
                        variant="secondary"
                        className="mt-1 max-w-[160px] truncate text-[10px] font-normal"
                      >
                        {device.vendor || t.common.genericVendor}
                      </Badge>
                    </TableCell>

                    {/* Trust status */}
                    <TableCell>
                      {device.is_known ? (
                        <Badge
                          variant="outline"
                          className="gap-1 border-emerald-500/40 text-[10px] text-emerald-500"
                        >
                          <ShieldCheck className="size-3" />
                          {t.common.approved}
                        </Badge>
                      ) : (
                        <Badge
                          variant="destructive"
                          className="gap-1 text-[10px]"
                        >
                          <ShieldAlert className="size-3" />
                          {t.common.unknown}
                        </Badge>
                      )}
                    </TableCell>

                    {/* Open ports */}
                    <TableCell>
                      {device.open_ports && device.open_ports.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge
                            variant={
                              riskyPorts && riskyPorts.length > 0
                                ? "destructive"
                                : "default"
                            }
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {device.open_ports.length} {t.inventory.portsSuffix}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground/60">
                          —
                        </span>
                      )}
                    </TableCell>

                    {/* Action */}
                    <TableCell className="text-right">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectDevice(device)
                        }}
                        className="gap-1 text-xs text-primary hover:bg-primary/10 hover:text-primary"
                      >
                        {t.common.inspect}
                        <ChevronRight className="size-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Cards View */}
      {viewMode === "cards" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filteredDevices.map((device) => {
            const isOnline = device.status === "online"
            const riskyPorts = device.open_ports?.filter((p) =>
              RISKY_PORT_NUMBERS.has(p.port)
            )

            return (
              <div
                key={device.mac}
                onClick={() => onSelectDevice(device)}
                className="flex cursor-pointer flex-col justify-between gap-3 border border-border/70 bg-card p-4 font-mono transition-all hover:border-primary/40"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`size-2.5 shrink-0 rounded-full ${
                          isOnline
                            ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                            : "bg-muted-foreground/40"
                        }`}
                      />
                      <h4 className="max-w-[180px] truncate text-sm font-bold text-foreground">
                        {device.custom_name || device.hostname || device.ip}
                      </h4>
                    </div>

                    {device.is_known ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-500/40 text-[10px] text-emerald-500"
                      >
                        {t.common.approved}
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[10px]">
                        {t.common.unknown}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>IP:</span>
                      <span className="font-bold text-foreground">
                        {device.ip}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>MAC:</span>
                      <span>{device.mac}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Vendor:</span>
                      <span className="max-w-[160px] truncate text-foreground">
                        {device.vendor || t.common.genericVendor}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border/50 pt-2 text-xs">
                  {device.open_ports && device.open_ports.length > 0 ? (
                    <Badge
                      variant={riskyPorts?.length ? "destructive" : "secondary"}
                      className="text-[10px]"
                    >
                      {device.open_ports.length} {t.inventory.portsOpenSuffix}
                    </Badge>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">
                      {t.inventory.noPortsScanned}
                    </span>
                  )}

                  <Button
                    size="xs"
                    variant="ghost"
                    className="gap-1 text-xs text-primary"
                  >
                    {t.common.details} <ChevronRight className="size-3" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Empty State */}
      {filteredDevices.length === 0 && (
        <div className="border border-dashed border-border/60 py-12 text-center text-muted-foreground">
          <HardDrive className="mx-auto mb-2 size-8 opacity-50" />
          <p className="text-sm font-medium">{t.inventory.emptyState}</p>
          <Button
            size="sm"
            onClick={onTriggerScan}
            disabled={isScanning}
            className="mt-3 gap-1.5 text-xs"
          >
            <Activity className="size-3.5" />
            {t.inventory.runScanBtn}
          </Button>
        </div>
      )}
    </div>
  )
}
