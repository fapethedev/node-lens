"use client"

import * as React from "react"
import Link from "next/link"
import { useSelectedLayoutSegments } from "next/navigation"
import { ArrowLeft, RefreshCw } from "lucide-react"
import { CyberMark } from "@/components/cyber-mark"
import { LanguageToggle } from "@/components/language-toggle"
import { AuthModal } from "@/components/auth-modal"
import { SystemDiagnosticsModal } from "@/components/dashboard/system-diagnostics"
import { WatchdogModal } from "@/components/dashboard/watchdog-modal"
import { useI18n } from "@/lib/i18n/context"
import { useAdmin } from "@/components/admin/admin-context"
import { cn } from "@/lib/utils"

export function AdminHeader() {
  const segments = useSelectedLayoutSegments()
  const { t } = useI18n()
  const {
    wifiStatus,
    watchdogStatus,
    devices,
    isScanning,
    scanProgress,
    scanMessage,
    isAuthenticated,
    needsSetup,
    localNoAuthActive,
    authModalOpen,
    setAuthModalOpen,
    handleAuthChange,
    startNetworkScan,
    fetchWatchdogStatus,
    fetchDevices,
  } = useAdmin()

  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [megaExpanded, setMegaExpanded] = React.useState(false)

  const subSegment = segments[1] ?? null
  const isConsoleActive = segments[0] === "dashboard" && subSegment === null
  const isWifiActive = subSegment === "wifi"
  const isAuditActive = subSegment === "audit"
  const isHistoryActive = subSegment === "history"

  const routeKey = segments.join("/")
  React.useEffect(() => {
    setMobileOpen(false)
    setMegaExpanded(false)
  }, [routeKey])

  React.useEffect(() => {
    document.body.classList.toggle("nav-locked", mobileOpen)
    return () => document.body.classList.remove("nav-locked")
  }, [mobileOpen])

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false)
        setMegaExpanded(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <header className={cn("nav", mobileOpen && "is-open")}>
      <div className="wrap nav__bar">
        <a className="skip-link" href="#admin-content">
          {t.nav.skip}
        </a>

        <Link className="nav__logo" href="/dashboard">
          <CyberMark size={20} />
          <span>NodeLens</span>
          <span className="nl-admin-tag">ADMIN</span>
        </Link>

        <nav className="nav__links" aria-label="Admin Console">
          <div className={cn("nav__item", megaExpanded && "is-expanded")}>
            <Link
              className="nav__link"
              href="/dashboard"
              aria-current={isConsoleActive ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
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
            </Link>
            <button
              className="nav__expand"
              type="button"
              aria-label={`Show ${t.nav.console} links`}
              aria-expanded={megaExpanded}
              onClick={() => setMegaExpanded((prev) => !prev)}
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
                  <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                    {t.tabs.devices}
                    <span>{t.nav.descInventory}</span>
                  </Link>
                  <Link
                    href="/dashboard/wifi"
                    onClick={() => setMobileOpen(false)}
                  >
                    {t.tabs.wifi}
                    <span>{t.nav.descWifi}</span>
                  </Link>
                  <Link
                    href="/dashboard/audit"
                    onClick={() => setMobileOpen(false)}
                  >
                    {t.tabs.security}
                    <span>{t.nav.descAudit}</span>
                  </Link>
                </div>

                <div className="menu-col span-3">
                  <p className="t-label">{t.nav.groupTools}</p>
                  <Link
                    href="/dashboard/history"
                    onClick={() => setMobileOpen(false)}
                  >
                    {t.tabs.history}
                    <span>{t.nav.descHistory}</span>
                  </Link>
                  <Link href="/features" onClick={() => setMobileOpen(false)}>
                    {t.nav.features}
                    <span>{t.nav.descDiagnostics}</span>
                  </Link>
                </div>

                <Link
                  className="menu-card span-3 start-10"
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                >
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
                          {wifiStatus?.ip || "127.0.0.1"} · {devices.length}{" "}
                          {t.history.colDevices.toLowerCase()}
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="t-card">{t.nav.megaCardTitle}</span>
                  <span className="t-small muted">{t.nav.megaCardSub}</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="nav__item">
            <Link
              className="nav__link"
              href="/dashboard/wifi"
              aria-current={isWifiActive ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {t.nav.wifi}
            </Link>
          </div>

          <div className="nav__item">
            <Link
              className="nav__link"
              href="/dashboard/audit"
              aria-current={isAuditActive ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {t.nav.audit}
            </Link>
          </div>

          <div className="nav__item">
            <Link
              className="nav__link"
              href="/dashboard/history"
              aria-current={isHistoryActive ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {t.nav.history}
            </Link>
          </div>
        </nav>

        <div className="nav__actions">
          <Link
            href="/"
            className="nl-nav-tool-btn"
            title={t.nav.backToSite}
            onClick={() => setMobileOpen(false)}
          >
            <ArrowLeft className="size-3.5 text-[#b11226]" aria-hidden="true" />
            <span className="hidden xl:inline">{t.nav.backToSite}</span>
          </Link>
          <LanguageToggle />
          <WatchdogModal
            status={watchdogStatus}
            isAuthenticated={isAuthenticated}
            onRefresh={() => void fetchWatchdogStatus()}
            onDevicesNeedRefresh={() => void fetchDevices()}
          />
          <SystemDiagnosticsModal />
          <AuthModal
            isAuthenticated={isAuthenticated}
            needsSetup={needsSetup}
            localNoAuthActive={localNoAuthActive}
            open={authModalOpen}
            onOpenChange={setAuthModalOpen}
            onAuthChange={handleAuthChange}
          />
          <button
            type="button"
            onClick={() => void startNetworkScan()}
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
          className="nl-mobile-toggle"
          type="button"
          aria-expanded={mobileOpen}
          aria-label="Menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M4 4l10 10M14 4L4 14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          )}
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
