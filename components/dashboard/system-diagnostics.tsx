"use client"

import * as React from "react"
import {
  Cpu,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Terminal,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { SystemDiagnostics } from "@/lib/system/binaries"
import { useI18n } from "@/lib/i18n/context"

export function SystemDiagnosticsModal({
  triggerLabel,
  triggerClassName,
}: {
  triggerLabel?: string
  triggerClassName?: string
} = {}) {
  const { t } = useI18n()
  const [open, setOpen] = React.useState(false)
  const [data, setData] = React.useState<SystemDiagnostics | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const fetchDiagnostics = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/system/diagnostics")
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || "Impossible de lire les diagnostics")
        return
      }
      setData(json)
    } catch {
      setError("Erreur de communication avec le serveur")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (open) {
      fetchDiagnostics()
    }
  }, [open, fetchDiagnostics])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          title={t.diagnostics.title}
          aria-label={triggerLabel || t.diagnostics.title}
          className={triggerClassName || "nl-nav-tool-btn"}
        >
          <Cpu className="size-3.5 text-[#b11226]" aria-hidden="true" />
          {triggerLabel ? (
            <span>{triggerLabel}</span>
          ) : (
            <span className="sr-only">{t.diagnostics.title}</span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto border-primary/20 bg-card sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base text-primary">
            <Terminal className="size-4" />
            {t.diagnostics.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.diagnostics.desc}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-4 py-1 font-mono text-xs">
            <div className="grid grid-cols-2 gap-3 border border-border/60 bg-muted/30 p-3">
              <div>
                <span className="block text-[10px] text-muted-foreground uppercase">
                  {t.diagnostics.osLabel}
                </span>
                <span className="font-semibold text-foreground">
                  {data.os.prettyName}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-muted-foreground uppercase">
                  {t.diagnostics.runtimeLabel}
                </span>
                <span className="font-semibold text-foreground">
                  {data.nodeVersion} {data.isRoot ? "(root)" : "(non-root)"}
                </span>
              </div>
              <div className="col-span-2 flex items-center justify-between border-t border-border/40 pt-2">
                <span className="text-muted-foreground">
                  {t.diagnostics.nmLabel}
                </span>
                <Badge
                  variant={
                    data.networkManagerRunning ? "outline" : "destructive"
                  }
                  className={
                    data.networkManagerRunning
                      ? "border-emerald-500/40 text-emerald-500"
                      : ""
                  }
                >
                  {data.networkManagerRunning
                    ? t.diagnostics.active
                    : t.diagnostics.inactive}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-heading text-xs font-semibold text-foreground uppercase">
                {t.diagnostics.binariesTitle}
              </h4>
              {data.binaries.map((bin) => (
                <div
                  key={bin.name}
                  className="flex items-center justify-between gap-2 border border-border/60 bg-card p-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {bin.available ? (
                        <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                      ) : bin.required ? (
                        <XCircle className="size-3.5 shrink-0 text-rose-500" />
                      ) : (
                        <AlertTriangle className="size-3.5 shrink-0 text-amber-500" />
                      )}
                      <span className="font-bold text-foreground">
                        {bin.name}
                      </span>
                      <Badge
                        variant="secondary"
                        className="px-1.5 py-0 text-[10px]"
                      >
                        {bin.required
                          ? t.diagnostics.required
                          : t.diagnostics.optional}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {bin.role}
                      {bin.path ? ` • ${bin.path}` : ""}
                    </p>
                    {bin.capabilities && (
                      <p className="mt-0.5 text-[10px] text-emerald-500">
                        Capabilities: {bin.capabilities}
                      </p>
                    )}
                  </div>

                  <Badge
                    variant={bin.available ? "outline" : "secondary"}
                    className={
                      bin.available
                        ? "border-emerald-500/40 text-[10px] text-emerald-500"
                        : "text-[10px]"
                    }
                  >
                    {bin.available ? "OK" : "ABSENT"}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="space-y-2 border border-border/60 bg-muted/20 p-3">
              <div className="text-[11px] font-semibold text-foreground uppercase">
                {t.diagnostics.installTitle} ({data.installHints.distroLabel})
              </div>
              <pre className="overflow-x-auto bg-background p-2 text-[11px] text-primary">
                {data.installHints.packagesCommand}
              </pre>
              <div className="text-[10px] text-muted-foreground">
                {t.diagnostics.capsHint}
              </div>
              <pre className="overflow-x-auto bg-background p-2 text-[11px] text-muted-foreground">
                {data.installHints.capabilitiesCommand}
              </pre>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="outline"
            size="xs"
            onClick={fetchDiagnostics}
            disabled={loading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw
              className={`size-3.5 ${loading ? "animate-spin" : ""}`}
            />
            {t.common.refresh}
          </Button>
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
