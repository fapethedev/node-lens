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
import type { DeviceRecord } from "@/lib/db"
import type { ActiveWifiStatus } from "@/lib/network/wifi"
import { RISKY_PORT_NUMBERS } from "@/lib/network/port-constants"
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
      {/* 4 Audit Telemetry Cards on ground-inverse (#efefef parchment) */}
      <div className="grid">
        <div className="nl-audit-card span-3">
          <div className="muted flex items-center justify-between font-mono text-xs uppercase">
            <span>{t.audit.discoveredTitle}</span>
            <Server className="size-4 text-[#0a0a0a]" aria-hidden="true" />
          </div>
          <p className="t-stat mt-3 text-[#0a0a0a]">{devices.length}</p>
          <p className="muted mt-2 font-mono text-xs">
            {t.audit.discoveredDesc}
          </p>
        </div>

        <div className="nl-audit-card span-3">
          <div className="muted flex items-center justify-between font-mono text-xs uppercase">
            <span>{t.audit.untrustedTitle}</span>
            <ShieldAlert className="size-4 text-[#b11226]" aria-hidden="true" />
          </div>
          <p className="t-stat mt-3 text-[#0a0a0a]">
            {untrustedDevices.length}
          </p>
          <p className="muted mt-2 font-mono text-xs">
            {untrustedDevices.length > 0
              ? t.audit.untrustedSome
              : t.audit.untrustedNone}
          </p>
        </div>

        <div className="nl-audit-card span-3">
          <div className="muted flex items-center justify-between font-mono text-xs uppercase">
            <span>{t.audit.riskyPortsTitle}</span>
            <AlertTriangle
              className="size-4 text-[#b11226]"
              aria-hidden="true"
            />
          </div>
          <p className="t-stat mt-3 text-[#0a0a0a]">
            {devicesWithRiskyPorts.length}
          </p>
          <p className="muted mt-2 font-mono text-xs">
            {t.audit.riskyPortsDesc}
          </p>
        </div>

        <div className="nl-audit-card span-3">
          <div className="muted flex items-center justify-between font-mono text-xs uppercase">
            <span>{t.audit.activeServicesTitle}</span>
            <Activity className="size-4 text-[#0a0a0a]" aria-hidden="true" />
          </div>
          <p className="t-stat mt-3 text-[#0a0a0a]">{totalOpenPorts}</p>
          <p className="muted mt-2 font-mono text-xs">
            {t.audit.activeServicesDesc}
          </p>
        </div>
      </div>

      {/* Split Panels: Unknown Device Watchlist & Vulnerability Verdict */}
      <div className="grid">
        <div className="nl-audit-card span-6 space-y-4">
          <div className="border-b border-black/10 pb-3">
            <h3 className="font-sans text-lg font-medium text-[#0a0a0a]">
              {t.audit.untrustedFeedTitle}
            </h3>
            <p className="muted mt-1 font-mono text-xs">
              {t.audit.untrustedFeedDesc}
            </p>
          </div>

          {untrustedDevices.length === 0 ? (
            <div className="flex items-center gap-2 font-mono text-xs text-[#065f46]">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.audit.allTrustedMsg}</span>
            </div>
          ) : (
            <div className="divide-y divide-black/10">
              {untrustedDevices.slice(0, 6).map((device) => (
                <div
                  key={device.mac}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate font-sans text-sm font-medium text-[#0a0a0a]">
                      {device.custom_name ||
                        device.hostname ||
                        t.common.unknownHost}
                    </div>
                    <div className="muted truncate font-mono text-xs">
                      {device.ip} · {device.mac} ·{" "}
                      {device.vendor || t.common.genericVendor}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDevice(device)}
                    className="btn btn--secondary"
                  >
                    <span>{t.common.inspect}</span>
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="nl-audit-card span-6 space-y-4">
          <div className="border-b border-black/10 pb-3">
            <h3 className="font-sans text-lg font-medium text-[#0a0a0a]">
              {t.audit.riskEvalTitle}
            </h3>
            <p className="muted mt-1 font-mono text-xs">
              {t.audit.riskEvalDesc}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between border border-black/10 bg-[#f6f6f3] p-3 font-mono text-xs">
              <div className="flex items-center gap-2.5">
                {isWifiEncrypted ? (
                  <Lock className="size-4 text-[#065f46]" aria-hidden="true" />
                ) : (
                  <Unlock
                    className="size-4 text-[#991b1b]"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <div className="font-medium text-[#0a0a0a]">
                    {t.audit.wifiEncryptionTitle}
                  </div>
                  <div className="muted">
                    {wifiStatus?.ssid || t.header.notConnected}
                    {wifiStatus?.security ? ` (${wifiStatus.security})` : ""}
                  </div>
                </div>
              </div>
              <span
                className={`nl-status-pill ${
                  !wifiStatus?.connected
                    ? ""
                    : !isWifiEncrypted || isWifiWeak
                      ? "nl-status-pill--crit"
                      : "nl-status-pill--ok"
                }`}
              >
                {!wifiStatus?.connected
                  ? t.audit.wifiOffline
                  : !isWifiEncrypted
                    ? t.audit.wifiOpen
                    : isWifiWeak
                      ? t.audit.wifiWeak
                      : t.audit.wifiSecure}
              </span>
            </div>

            {devicesWithRiskyPorts.length > 0 ? (
              <div className="divide-y divide-black/10">
                {devicesWithRiskyPorts.slice(0, 5).map((device) => (
                  <div
                    key={device.mac}
                    className="flex items-center justify-between gap-2 py-2 font-mono text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[#0a0a0a]">
                        {device.custom_name || device.ip}
                      </span>{" "}
                      <span className="text-[#991b1b]">
                        [
                        {device.open_ports
                          ?.filter((p) => RISKY_PORT_NUMBERS.has(p.port))
                          .map((p) => p.port)
                          .join(", ")}
                        ]
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectDevice(device)}
                      className="link font-mono text-xs text-[#0a0a0a]"
                    >
                      {t.common.details}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 font-mono text-xs text-[#065f46]">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.audit.noRiskyServices}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
