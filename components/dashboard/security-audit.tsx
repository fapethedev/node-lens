"use client"

import * as React from "react"
import {
  ShieldAlert,
  AlertTriangle,
  Server,
  Activity,
  CheckCircle2,
  Lock,
  Unlock,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { DeviceRecord } from "@/lib/db"
import { ActiveWifiStatus } from "@/lib/network/wifi"
import { RISKY_PORT_NUMBERS } from "@/lib/network/port-scanner"
import { useI18n } from "@/lib/i18n/context"

interface SecurityAuditProps {
  devices: DeviceRecord[]
  wifiStatus: ActiveWifiStatus | null
  onSelectDevice: (device: DeviceRecord) => void
}

export function SecurityAudit({
  devices,
  wifiStatus,
  onSelectDevice,
}: SecurityAuditProps) {
  const { t } = useI18n()
  const untrustedDevices = devices.filter((d) => d.is_known === 0)
  const devicesWithRiskyPorts = devices.filter((d) =>
    d.open_ports?.some((p) => RISKY_PORT_NUMBERS.has(p.port))
  )

  const isWifiEncrypted = Boolean(
    wifiStatus?.connected && wifiStatus.isEncrypted
  )
  const isWifiWeak = Boolean(wifiStatus?.connected && wifiStatus.isWeakSecurity)

  const totalOpenPorts = devices.reduce(
    (acc, d) => acc + (d.open_ports?.length || 0),
    0
  )

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Devices */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              {t.audit.discoveredTitle}
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-foreground">
              <span>{devices.length}</span>
              <Server className="size-5 text-primary opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {t.audit.discoveredDesc}
          </CardContent>
        </Card>

        {/* Untrusted / Unknown */}
        <Card
          className={`border-border/60 bg-card ${untrustedDevices.length > 0 ? "border-amber-500/40" : ""}`}
        >
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              {t.audit.untrustedTitle}
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-amber-500">
              <span>{untrustedDevices.length}</span>
              <ShieldAlert className="size-5 opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {untrustedDevices.length > 0
              ? t.audit.untrustedSome
              : t.audit.untrustedNone}
          </CardContent>
        </Card>

        {/* Risky Ports */}
        <Card
          className={`border-border/60 bg-card ${devicesWithRiskyPorts.length > 0 ? "border-rose-500/40" : ""}`}
        >
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              {t.audit.riskyPortsTitle}
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-rose-500">
              <span>{devicesWithRiskyPorts.length}</span>
              <AlertTriangle className="size-5 opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {t.audit.riskyPortsDesc}
          </CardContent>
        </Card>

        {/* Total Ports Scanned */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              {t.audit.activeServicesTitle}
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-foreground">
              <span>{totalOpenPorts}</span>
              <Activity className="size-5 text-emerald-500 opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {t.audit.activeServicesDesc}
          </CardContent>
        </Card>
      </div>

      {/* Cyber Security Alerts Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Untrusted Devices Column */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="border-b border-border/40 pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
              <ShieldAlert className="size-4 text-amber-500" />
              {t.audit.untrustedFeedTitle} ({untrustedDevices.length})
            </CardTitle>
            <CardDescription className="text-xs">
              {t.audit.untrustedFeedDesc}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            {untrustedDevices.map((d) => (
              <div
                key={d.mac}
                onClick={() => onSelectDevice(d)}
                className="flex cursor-pointer items-center justify-between gap-3 border border-border/60 bg-muted/20 p-3 font-mono text-xs transition-colors hover:border-amber-500/40"
              >
                <div>
                  <div className="font-bold text-foreground">
                    {d.custom_name || d.hostname || d.ip}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    IP: {d.ip} • MAC: {d.mac}
                  </div>
                  <div className="mt-0.5 text-[10px] text-amber-500/90">
                    {d.vendor || t.common.unknown}
                  </div>
                </div>

                <Button
                  size="xs"
                  variant="outline"
                  className="shrink-0 gap-1 border-amber-500/40 text-xs text-amber-500"
                >
                  {t.common.inspect}
                  <ChevronRight className="size-3" />
                </Button>
              </div>
            ))}

            {untrustedDevices.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-6 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="size-6 text-emerald-500" />
                <p>{t.audit.allTrustedMsg}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security Assessment & Risky Ports */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="border-b border-border/40 pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
              <AlertTriangle className="size-4 text-rose-500" />
              {t.audit.riskEvalTitle}
            </CardTitle>
            <CardDescription className="text-xs">
              {t.audit.riskEvalDesc}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {/* Wi-Fi Security Status */}
            <div className="flex items-start justify-between gap-3 border border-border/60 bg-muted/20 p-3 text-xs">
              <div className="flex items-start gap-2.5">
                {isWifiEncrypted ? (
                  <Lock className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                ) : (
                  <Unlock className="mt-0.5 size-4 shrink-0 text-rose-500" />
                )}
                <div>
                  <div className="font-bold text-foreground">
                    {t.audit.wifiEncryptionTitle}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {wifiStatus?.connected
                      ? `${wifiStatus.ssid} (${wifiStatus.security || t.common.unknown})`
                      : t.header.notConnected}
                  </div>
                </div>
              </div>
              <Badge
                variant={
                  !wifiStatus?.connected || !isWifiEncrypted || isWifiWeak
                    ? "destructive"
                    : "outline"
                }
                className="text-[10px]"
              >
                {!wifiStatus?.connected
                  ? t.audit.wifiOffline
                  : !isWifiEncrypted
                    ? t.audit.wifiOpen
                    : isWifiWeak
                      ? t.audit.wifiWeak
                      : t.audit.wifiSecure}
              </Badge>
            </div>

            {/* Risky Ports Found */}
            {devicesWithRiskyPorts.map((d) => (
              <div
                key={d.mac}
                onClick={() => onSelectDevice(d)}
                className="flex cursor-pointer items-center justify-between gap-3 border border-rose-500/30 bg-rose-500/5 p-3 font-mono text-xs"
              >
                <div>
                  <div className="font-bold text-rose-500">
                    {d.custom_name || d.hostname || d.ip}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Ports vulnérables:{" "}
                    {d.open_ports
                      ?.filter((p) => RISKY_PORT_NUMBERS.has(p.port))
                      .map((p) => `${p.service} (${p.port})`)
                      .join(", ")}
                  </div>
                </div>
                <Button
                  size="xs"
                  variant="destructive"
                  className="shrink-0 text-xs"
                >
                  Audit
                </Button>
              </div>
            ))}

            {devicesWithRiskyPorts.length === 0 && (
              <div className="flex flex-col items-center gap-1.5 py-4 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="size-5 text-emerald-500" />
                <p>{t.audit.noRiskyServices}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
