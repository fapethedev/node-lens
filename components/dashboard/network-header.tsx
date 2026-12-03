"use client"

import * as React from "react"
import {
  Wifi,
  WifiOff,
  Radio,
  Server,
  Activity,
  RefreshCw,
  Globe,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageToggle } from "@/components/language-toggle"
import { AuthModal } from "@/components/auth-modal"
import { SystemDiagnosticsModal } from "@/components/dashboard/system-diagnostics"
import { WatchdogModal } from "@/components/dashboard/watchdog-modal"
import { useI18n } from "@/lib/i18n/context"
import { ActiveWifiStatus } from "@/lib/network/wifi"
import type { WatchdogStatus } from "@/lib/network/watchdog"

interface NetworkHeaderProps {
  wifiStatus: ActiveWifiStatus | null
  watchdogStatus?: WatchdogStatus | null
  isScanning: boolean
  scanProgress: number
  scanMessage: string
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
  isAuthenticated,
  needsSetup,
  localNoAuthActive,
  authModalOpen,
  onAuthModalOpenChange,
  onAuthChange,
  onTriggerScan,
  onRefreshWifiStatus,
  onRefreshWatchdog,
  onRefreshDevices,
}: NetworkHeaderProps) {
  const { t } = useI18n()

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/60 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex size-9 items-center justify-center rounded-none border border-primary/30 bg-primary/10 text-primary">
              <Radio className="size-5 animate-pulse" />
              <span className="absolute -top-1 -right-1 flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex size-2 rounded-full bg-primary"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-base font-bold tracking-wider text-foreground uppercase sm:text-lg">
                  Node<span className="text-primary">Lens</span>
                </h1>
                <Badge
                  variant="outline"
                  className="border-primary/30 font-mono text-[10px] tracking-widest text-primary uppercase"
                >
                  CYBER-RECON
                </Badge>
              </div>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                {t.header.subtitle}
              </p>
            </div>
          </div>

          {/* Mobile Right Controls */}
          <div className="flex items-center gap-2 md:hidden">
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
              onAuthChange={onAuthChange}
            />
            <ThemeToggle />
          </div>
        </div>

        {/* Network Active Badge Summary */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-2 rounded-none border border-border bg-muted/60 px-3 py-1.5">
            {wifiStatus?.connected ? (
              <Wifi className="size-3.5 text-primary" />
            ) : (
              <WifiOff className="size-3.5 text-destructive" />
            )}
            <span className="font-semibold text-foreground">
              {wifiStatus?.connected ? wifiStatus.ssid : t.header.notConnected}
            </span>
            {wifiStatus?.signal !== null &&
              wifiStatus?.signal !== undefined && (
                <Badge
                  variant="secondary"
                  className="px-1 py-0 font-mono text-[10px]"
                >
                  {wifiStatus.signal}%
                </Badge>
              )}
          </div>

          {wifiStatus?.ip && (
            <div className="hidden items-center gap-1.5 border border-border bg-muted/40 px-2.5 py-1.5 text-muted-foreground lg:flex">
              <Server className="size-3 text-primary" />
              <span>{t.header.hostIp}</span>
              <span className="font-mono font-medium text-foreground">
                {wifiStatus.ip}
              </span>
            </div>
          )}

          {wifiStatus?.gateway && (
            <div className="hidden items-center gap-1.5 border border-border bg-muted/40 px-2.5 py-1.5 text-muted-foreground xl:flex">
              <Globe className="size-3 text-primary" />
              <span>{t.header.gateway}</span>
              <span className="font-mono font-medium text-foreground">
                {wifiStatus.gateway}
              </span>
            </div>
          )}

          {wifiStatus?.interface && (
            <Badge
              variant="outline"
              className="hidden font-mono text-[10px] text-muted-foreground sm:inline-flex"
            >
              dev: {wifiStatus.interface}
            </Badge>
          )}

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onRefreshWifiStatus}
            title={t.header.refreshStatus}
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="size-3" />
          </Button>
        </div>

        {/* Action Controls & Admin Lock */}
        <div className="flex items-center gap-2.5">
          <Button
            onClick={onTriggerScan}
            disabled={isScanning}
            className="relative gap-2 overflow-hidden text-xs font-semibold tracking-wider uppercase"
          >
            {isScanning ? (
              <>
                <RefreshCw className="size-3.5 animate-spin text-primary-foreground" />
                <span>{t.header.scanning}</span>
              </>
            ) : (
              <>
                <Activity className="size-3.5" />
                <span>{t.header.scanNetwork}</span>
              </>
            )}
          </Button>

          <div className="hidden items-center gap-2 md:flex">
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
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Progress banner when scanning */}
      {isScanning && (
        <div className="mt-3 animate-in space-y-1.5 border-t border-border/40 pt-2 duration-300 fade-in">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="flex max-w-[80%] items-center gap-1.5 truncate text-primary">
              <span className="inline-block size-1.5 animate-ping rounded-full bg-primary" />
              {scanMessage || t.header.scanningFallback}
            </span>
            <span className="font-semibold text-foreground">
              {scanProgress}%
            </span>
          </div>
          <Progress value={scanProgress} className="h-1 bg-muted" />
        </div>
      )}
    </header>
  )
}
