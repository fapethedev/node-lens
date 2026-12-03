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
              Appareils Découverts
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-foreground">
              <span>{devices.length}</span>
              <Server className="size-5 text-primary opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Inventoriés dans la base SQLite locale
          </CardContent>
        </Card>

        {/* Untrusted / Unknown */}
        <Card
          className={`border-border/60 bg-card ${untrustedDevices.length > 0 ? "border-amber-500/40" : ""}`}
        >
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              Appareils Non Approuvés
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-amber-500">
              <span>{untrustedDevices.length}</span>
              <ShieldAlert className="size-5 opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {untrustedDevices.length > 0
              ? "Nouveaux équipements à vérifier ou approuver"
              : "Tous les appareils sont reconnus"}
          </CardContent>
        </Card>

        {/* Risky Ports */}
        <Card
          className={`border-border/60 bg-card ${devicesWithRiskyPorts.length > 0 ? "border-rose-500/40" : ""}`}
        >
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              Ports Critiques Ouverts
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-rose-500">
              <span>{devicesWithRiskyPorts.length}</span>
              <AlertTriangle className="size-5 opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Services non chiffrés (Telnet 23, FTP 21, SMB)
          </CardContent>
        </Card>

        {/* Total Ports Scanned */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs tracking-wider uppercase">
              Services Actifs
            </CardDescription>
            <CardTitle className="flex items-center justify-between font-mono text-2xl font-bold text-foreground">
              <span>{totalOpenPorts}</span>
              <Activity className="size-5 text-emerald-500 opacity-80" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Ports TCP détectés sur l'ensemble du réseau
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
              Surveillance des Nouveaux Appareils ({untrustedDevices.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Équipements détectés sur le réseau Wi-Fi n'ayant pas encore été
              validés par l'administrateur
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
                    Fabricant: {d.vendor || "Inconnu"}
                  </div>
                </div>

                <Button
                  size="xs"
                  variant="outline"
                  className="shrink-0 gap-1 border-amber-500/40 text-xs text-amber-500"
                >
                  Inspecter
                  <ChevronRight className="size-3" />
                </Button>
              </div>
            ))}

            {untrustedDevices.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-6 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="size-6 text-emerald-500" />
                <p>
                  Aucun appareil suspect ou inconnu. Tous les équipements sont
                  approuvés.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security Assessment & Risky Ports */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="border-b border-border/40 pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
              <AlertTriangle className="size-4 text-rose-500" />
              Évaluation des Risques & Vulnérabilités Réseau
            </CardTitle>
            <CardDescription className="text-xs">
              Diagnostics sur les flux de communication et la sécurité des
              protocoles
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
                    Chiffrement du point d'accès Wi-Fi
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {wifiStatus?.connected
                      ? `Connecté à « ${wifiStatus.ssid} » (${wifiStatus.security || "Protocole inconnu"})`
                      : "Non connecté à un réseau Wi-Fi"}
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
                  ? "HORS LIGNE"
                  : !isWifiEncrypted
                    ? "NON CHIFFRÉ"
                    : isWifiWeak
                      ? "CHIFFREMENT FAIBLE"
                      : "SÉCURISÉ"}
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
                <p>
                  Aucun service non chiffré dangereux (Telnet/FTP clair) n'a été
                  détecté.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
