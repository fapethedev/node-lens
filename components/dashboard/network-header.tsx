"use client"

import * as React from "react"
import { RefreshCw } from "lucide-react"
import { CyberMark } from "@/components/cyber-mark"
import { LanguageToggle } from "@/components/language-toggle"
import { AuthModal } from "@/components/auth-modal"
import { SystemDiagnosticsModal } from "@/components/dashboard/system-diagnostics"
import { WatchdogModal } from "@/components/dashboard/watchdog-modal"
import { useI18n } from "@/lib/i18n/context"
import type { ActiveWifiStatus } from "@/lib/network/wifi"
import type { WatchdogStatus } from "@/lib/network/watchdog"

interface NetworkHeaderProps {
  wifiStatus: ActiveWifiStatus | null
  watchdogStatus?: WatchdogStatus | null
  isScanning: boolean
  scanProgress: number
  scanMessage: string
  deviceCount?: number
  isAuthenticated: boolean
  needsSetup?: boolean
  localNoAuthActive?: boolean
  authModalOpen?: boolean
  onAuthModalOpenChange?: (open: boolean) => void
  onAuthChange: (
    auth: boolean,
    meta?: { needsSetup?: boolean; localNoAuthActive?: boolean }
  ) => void
  onTriggerScan: () => void
  onRefreshWifiStatus: () => void
  onRefreshWatchdog?: () => void
  onRefreshDevices?: () => void
}

export function NetworkHeader({
  wifiStatus,
  watchdogStatus = null,
  isScanning,
  scanProgress,
  scanMessage,
  deviceCount = 0,
  isAuthenticated,
  needsSetup,
  localNoAuthActive,
  authModalOpen,
  onAuthModalOpenChange,
  onAuthChange,
  onTriggerScan,
  onRefreshWatchdog,
  onRefreshDevices,
}: NetworkHeaderProps) {
  const { t } = useI18n()

  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#console">
          {t.nav.skip}
        </a>

        <a className="nav__logo" href="#top">
          <CyberMark size={20} />
          <span>NodeLens</span>
        </a>

        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <a className="nav__link" href="#console">
              {t.nav.console}{" "}
              <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                <path
                  d="M3 4.5l3 3 3-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
            <button
              className="nav__expand"
              type="button"
              aria-label={`Show ${t.nav.console} links`}
              aria-expanded="false"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M4 6l4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div className="nav__menu">
              <div className="wrap grid">
                <div className="menu-col span-3">
                  <p className="t-label">{t.nav.groupCore}</p>
                  <a href="#console">
                    {t.tabs.devices}
                    <span>{t.nav.descInventory}</span>
                  </a>
                  <a href="#wifi">
                    {t.tabs.wifi}
                    <span>{t.nav.descWifi}</span>
                  </a>
                  <a href="#audit">
                    {t.tabs.security}
                    <span>{t.nav.descAudit}</span>
                  </a>
                </div>

                <div className="menu-col span-3">
                  <p className="t-label">{t.nav.groupTools}</p>
                  <a href="#telemetry">
                    {t.nav.telemetry}
                    <span>{t.nav.descWatchdog}</span>
                  </a>
                  <a href="#history">
                    {t.tabs.history}
                    <span>{t.nav.descHistory}</span>
                  </a>
                </div>

                <a className="menu-card span-3 start-10" href="#console">
                  <div className="panel nl-menu-card-panel">
                    <div className="flex h-full flex-col justify-between p-4 font-mono text-xs text-[#efefef]">
                      <div className="flex items-center justify-between text-[#98989e]">
                        <span>{wifiStatus?.interface || "eth0 / wlan0"}</span>
                        <span className="text-[#b11226]">
                          {wifiStatus?.connected
                            ? `${wifiStatus.signal}%`
                            : t.header.notConnected}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="truncate text-sm font-medium text-[#efefef]">
                          {wifiStatus?.ssid || t.hero.pillDisconnected}
                        </div>
                        <div className="text-[#98989e] tabular-nums">
                          {wifiStatus?.ip || "127.0.0.1"} · {deviceCount}{" "}
                          {t.history.colDevices.toLowerCase()}
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="t-card">{t.nav.megaCardTitle}</span>
                  <span className="t-small muted">{t.nav.megaCardSub}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="nav__item">
            <a className="nav__link" href="#wifi">
              {t.nav.wifi}
            </a>
          </div>

          <div className="nav__item">
            <a className="nav__link" href="#audit">
              {t.nav.audit}
            </a>
          </div>

          <div className="nav__item">
            <a className="nav__link" href="#history">
              {t.nav.history}
            </a>
          </div>
        </nav>

        <div className="nav__actions">
          <LanguageToggle />
          <WatchdogModal
            status={watchdogStatus}
            isAuthenticated={isAuthenticated}
            onRefresh={() => onRefreshWatchdog?.()}
            onDevicesNeedRefresh={() => onRefreshDevices?.()}
          />
          <SystemDiagnosticsModal />
          <AuthModal
            isAuthenticated={isAuthenticated}
            needsSetup={needsSetup}
            localNoAuthActive={localNoAuthActive}
            open={authModalOpen}
            onOpenChange={onAuthModalOpenChange}
            onAuthChange={onAuthChange}
          />
          <button
            type="button"
            onClick={onTriggerScan}
            disabled={isScanning}
            className="btn btn--primary"
            title={scanMessage || t.header.scanNetwork}
          >
            <RefreshCw
              className={`size-3.5 ${isScanning ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{isScanning ? t.header.scanning : t.header.scanNetwork}</span>
          </button>
        </div>

        <button
          className="nav__toggle"
          type="button"
          aria-expanded="false"
          aria-label="Menu"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {isScanning && (
        <div
          className="nl-nav-progress"
          role="progressbar"
          aria-valuenow={scanProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={scanMessage || t.header.scanningFallback}
        >
          <i style={{ width: `${Math.max(4, scanProgress)}%` }} />
        </div>
      )}
    </header>
  )
}
