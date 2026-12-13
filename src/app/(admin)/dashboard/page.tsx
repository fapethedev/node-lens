"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { DeviceInventory } from "@/components/dashboard/device-inventory"
import { useAdmin } from "@/components/admin/admin-context"
import { RISKY_PORT_NUMBERS } from "@/lib/network/port-constants"
import { useI18n } from "@/lib/i18n/context"

export default function AdminDashboardPage() {
  const { t } = useI18n()
  const {
    wifiStatus,
    devices,
    interfaces,
    selectedInterface,
    setSelectedInterface,
    customCidr,
    setCustomCidr,
    selectedDevice,
    setSelectedDevice,
    isAuthenticated,
    isScanning,
    openDeviceModal,
    handleDeviceUpdated,
    handleDeviceDeleted,
    startNetworkScan,
  } = useAdmin()

  const onlineCount = devices.filter((d) => d.status === "online").length
  const totalOpenPorts = devices.reduce(
    (acc, d) => acc + (d.open_ports?.length || 0),
    0
  )
  const alertCount = devices.filter(
    (d) =>
      d.is_known === 0 ||
      d.open_ports?.some((p) => RISKY_PORT_NUMBERS.has(p.port))
  ).length

  return (
    <section
      className="section bg-dots"
      id="console"
      aria-labelledby="console-h"
    >
      <div className="wrap">
        <div className="section-head grid">
          <div className="span-6">
            <span className="font-mono text-xs tracking-widest text-[#b11226] uppercase">
              {t.admin.overviewKicker}
            </span>
            <h1 id="console-h" className="t-h2 mt-1">
              {t.console.headingStart}{" "}
              <span className="muted">{t.console.headingMuted}</span>
            </h1>
          </div>
          <div className="span-6 flex items-end">
            <p className="t-body muted">{t.console.desc}</p>
          </div>
        </div>

        <div className="nl-kpi-grid">
          <div className="nl-kpi-card">
            <span className="nl-kpi-card__label">{t.admin.kpiHostIp}</span>
            <strong className="nl-kpi-card__value">
              {wifiStatus?.ip || "127.0.0.1"}
            </strong>
          </div>

          <Link
            href="/dashboard/wifi"
            className="nl-kpi-card transition-colors hover:border-[#b11226]"
          >
            <span className="nl-kpi-card__label">{t.admin.kpiWifi}</span>
            <strong className="nl-kpi-card__value flex items-center justify-between gap-2">
              <span className="truncate">
                {wifiStatus?.connected
                  ? `${wifiStatus.interface} · ${wifiStatus.ssid}`
                  : t.header.notConnected}
              </span>
              <ArrowUpRight
                className="size-3.5 shrink-0 text-[#b11226]"
                aria-hidden="true"
              />
            </strong>
          </Link>

          <div className="nl-kpi-card">
            <span className="nl-kpi-card__label">{t.admin.kpiHosts}</span>
            <strong className="nl-kpi-card__value">
              {onlineCount} / {devices.length}
            </strong>
          </div>

          <div className="nl-kpi-card">
            <span className="nl-kpi-card__label">{t.admin.kpiPorts}</span>
            <strong className="nl-kpi-card__value">{totalOpenPorts}</strong>
          </div>

          <Link
            href="/dashboard/audit"
            className="nl-kpi-card transition-colors hover:border-[#b11226]"
          >
            <span className="nl-kpi-card__label">{t.admin.kpiAlerts}</span>
            <strong className="nl-kpi-card__value flex items-center justify-between gap-2">
              <span
                className={
                  alertCount > 0 ? "text-[#ff6b7a]" : "text-emerald-400"
                }
              >
                {alertCount}
              </span>
              <ArrowUpRight
                className="size-3.5 shrink-0 text-[#b11226]"
                aria-hidden="true"
              />
            </strong>
          </Link>
        </div>

        <DeviceInventory
          devices={devices}
          interfaces={interfaces}
          selectedInterface={selectedInterface}
          customCidr={customCidr}
          activeDevice={selectedDevice}
          isAuthenticated={isAuthenticated}
          onSelectInterface={setSelectedInterface}
          onCustomCidrChange={setCustomCidr}
          onSelectDevice={setSelectedDevice}
          onOpenModal={openDeviceModal}
          onDeviceUpdated={handleDeviceUpdated}
          onDeviceDeleted={handleDeviceDeleted}
          onTriggerScan={() => void startNetworkScan()}
          isScanning={isScanning}
        />
      </div>
    </section>
  )
}
