"use client"

import * as React from "react"
import {
  Bell,
  BellRing,
  CheckCheck,
  Trash2,
  Play,
  AlertTriangle,
  Wifi,
  WifiOff,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { WatchdogStatus } from "@/lib/network/watchdog"
import { useI18n } from "@/lib/i18n/context"

interface WatchdogModalProps {
  status: WatchdogStatus | null
  isAuthenticated: boolean
  onRefresh: () => void
  onDevicesNeedRefresh: () => void
  triggerLabel?: string
  triggerClassName?: string
}

export function WatchdogModal({
  status,
  isAuthenticated,
  onRefresh,
  onDevicesNeedRefresh,
  triggerLabel,
  triggerClassName,
}: WatchdogModalProps) {
  const { t } = useI18n()
  const [open, setOpen] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [browserNotif, setBrowserNotif] = React.useState(false)
  const lastAlertIdRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (
      browserNotif &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted" &&
      status?.alerts &&
      status.alerts.length > 0
    ) {
      const latest = status.alerts[0]
      if (latest && latest.id !== lastAlertIdRef.current && !latest.read) {
        lastAlertIdRef.current = latest.id
        new Notification("NodeLens Watchdog", { body: latest.message })
      }
    }
  }, [status?.alerts, browserNotif])

  const sendAction = async (payload: Record<string, unknown>) => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/watchdog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Action Watchdog refusée")
        return
      }
      onRefresh()
      if (payload.action === "run_now") {
        onDevicesNeedRefresh()
      }
    } catch {
      setError("Erreur réseau lors de la mise à jour du Watchdog")
    } finally {
      setBusy(false)
    }
  }

  const toggleBrowserNotifs = async (checked: boolean) => {
    if (!checked) {
      setBrowserNotif(false)
      return
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      const perm = await Notification.requestPermission()
      setBrowserNotif(perm === "granted")
    }
  }

  const unread = status?.unreadCount || 0

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          title={t.watchdog.title}
          aria-label={triggerLabel || t.watchdog.title}
          className={triggerClassName || "nl-nav-tool-btn relative"}
        >
          {status?.enabled ? (
            <BellRing className="size-3.5 text-[#b11226]" aria-hidden="true" />
          ) : (
            <Bell className="size-3.5" aria-hidden="true" />
          )}
          {triggerLabel && <span>{triggerLabel}</span>}
          {unread > 0 && (
            <span className="inline-flex min-w-4 items-center justify-center bg-[#b11226] px-1 font-mono text-[10px] font-medium text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto border-primary/20 bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base text-primary">
            <BellRing className="size-4" />
            {t.watchdog.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.watchdog.desc}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="border border-destructive/30 bg-destructive/10 p-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-4 py-1 font-mono text-xs">
          <div className="space-y-3 border border-border/60 bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="block font-semibold text-foreground">
                  {t.watchdog.autoMonitor}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {status?.enabled
                    ? `${status.intervalMinutes} min`
                    : t.watchdog.disabled}
                </span>
              </div>
              <Switch
                checked={!!status?.enabled}
                disabled={busy || !isAuthenticated}
                onCheckedChange={(checked) =>
                  sendAction({
                    action: "configure",
                    enabled: checked,
                    intervalMinutes: status?.intervalMinutes || 5,
                  })
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-2">
              <span className="text-[11px] text-muted-foreground">
                {t.watchdog.intervalLabel}
              </span>
              <div className="flex items-center gap-1.5">
                {[2, 5, 15].map((mins) => (
                  <Button
                    key={mins}
                    size="xs"
                    variant={
                      status?.intervalMinutes === mins ? "default" : "outline"
                    }
                    disabled={busy || !isAuthenticated}
                    onClick={() =>
                      sendAction({
                        action: "configure",
                        enabled: status?.enabled ?? true,
                        intervalMinutes: mins,
                      })
                    }
                    className="text-[11px]"
                  >
                    {mins} min
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border/40 pt-2">
              <span className="text-[11px] text-muted-foreground">
                {t.watchdog.browserNotif}
              </span>
              <Switch
                checked={browserNotif}
                onCheckedChange={toggleBrowserNotifs}
              />
            </div>

            <div className="flex items-center justify-between border-t border-border/40 pt-2 text-[10px] text-muted-foreground">
              <span>
                {t.watchdog.lastScan}{" "}
                {status?.lastRunAt
                  ? new Date(status.lastRunAt).toLocaleTimeString()
                  : t.watchdog.never}
              </span>
              <Button
                size="xs"
                variant="outline"
                disabled={busy || !isAuthenticated || status?.running}
                onClick={() => sendAction({ action: "run_now" })}
                className="gap-1 text-[11px]"
              >
                <Play className="size-3" />
                {status?.running ? t.watchdog.running : t.watchdog.testNow}
              </Button>
            </div>
          </div>

          {/* Alerts list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-heading text-xs font-semibold text-foreground uppercase">
                {t.watchdog.alertsTitle} ({status?.alerts.length || 0})
              </h4>
              <div className="flex items-center gap-1.5">
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={busy || !isAuthenticated || unread === 0}
                  onClick={() => sendAction({ action: "mark_read" })}
                  className="gap-1 text-[11px]"
                >
                  <CheckCheck className="size-3" />
                  {t.watchdog.markRead}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={busy || !isAuthenticated || !status?.alerts.length}
                  onClick={() => sendAction({ action: "clear_alerts" })}
                  className="gap-1 text-[11px] text-destructive"
                >
                  <Trash2 className="size-3" />
                  {t.watchdog.clear}
                </Button>
              </div>
            </div>

            <div className="max-h-56 space-y-1.5 overflow-y-auto">
              {(status?.alerts || []).map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-start gap-2 border p-2 text-xs ${
                    alert.read
                      ? "border-border/50 bg-muted/10 text-muted-foreground"
                      : "border-amber-500/40 bg-amber-500/5 text-foreground"
                  }`}
                >
                  {alert.type === "new_device" ? (
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                  ) : alert.type === "device_offline" ? (
                    <WifiOff className="mt-0.5 size-3.5 shrink-0 text-rose-500" />
                  ) : (
                    <Wifi className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{alert.message}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {new Date(alert.createdAt).toLocaleString()}
                    </div>
                  </div>
                  {!alert.read && (
                    <Badge
                      variant="destructive"
                      className="px-1 py-0 text-[9px]"
                    >
                      NEW
                    </Badge>
                  )}
                </div>
              ))}

              {(!status?.alerts || status.alerts.length === 0) && (
                <p className="py-4 text-center text-xs text-muted-foreground italic">
                  {t.watchdog.noAlerts}
                </p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            size="xs"
            onClick={() => setOpen(false)}
            className="text-xs"
          >
            {t.common.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
