"use client"

import * as React from "react"
import {
  Lock,
  Unlock,
  LogOut,
  ShieldAlert,
  KeyRound,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n/context"

interface AuthModalProps {
  isAuthenticated: boolean
  needsSetup?: boolean
  localNoAuthActive?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onAuthChange: (
    auth: boolean,
    meta?: { needsSetup?: boolean; localNoAuthActive?: boolean }
  ) => void
}

export function AuthModal({
  isAuthenticated,
  needsSetup = false,
  localNoAuthActive = false,
  open: controlledOpen,
  onOpenChange,
  onAuthChange,
}: AuthModalProps) {
  const { t } = useI18n()
  const [internalOpen, setInternalOpen] = React.useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    setInternalOpen(next)
  }

  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError(t.auth.errMinLength)
      return
    }
    if (password !== confirmPassword) {
      setError(t.auth.errMismatch)
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Échec de la configuration initiale")
        return
      }
      onAuthChange(true, { needsSetup: false })
      setPassword("")
      setConfirmPassword("")
      setOpen(false)
    } catch {
      setError("Erreur de communication avec le serveur")
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()

      if (!res.ok) {
        if (data.needsSetup) {
          onAuthChange(false, { needsSetup: true })
        }
        setError(data.error || "Échec de connexion")
        return
      }

      onAuthChange(true, { needsSetup: false })
      setPassword("")
      setOpen(false)
    } catch {
      setError("Erreur de communication avec le serveur")
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    setLoading(true)
    try {
      await fetch("/api/auth", { method: "DELETE" })
      onAuthChange(false)
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 border-primary/30 text-xs hover:border-primary"
        >
          {isAuthenticated ? (
            <>
              <Unlock className="size-3.5 text-emerald-500" />
              <span className="hidden sm:inline">
                {localNoAuthActive ? t.auth.localNoAuth : t.auth.adminActive}
              </span>
              <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                {localNoAuthActive
                  ? t.auth.loopbackBadge
                  : t.auth.protectedBadge}
              </Badge>
            </>
          ) : needsSetup ? (
            <>
              <ShieldAlert className="size-3.5 text-rose-500" />
              <span className="hidden sm:inline">{t.auth.setupLabel}</span>
              <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                {t.auth.firstRunBadge}
              </Badge>
            </>
          ) : (
            <>
              <Lock className="size-3.5 text-amber-500" />
              <span className="hidden sm:inline">{t.auth.lockedLabel}</span>
              <Badge
                variant="outline"
                className="border-amber-500/50 px-1.5 py-0 text-[10px] text-amber-500"
              >
                {t.auth.readOnlyBadge}
              </Badge>
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="border-primary/20 bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-primary">
            <KeyRound className="size-5" />
            {localNoAuthActive
              ? t.auth.titleLoopback
              : isAuthenticated
                ? t.auth.titleActive
                : needsSetup
                  ? t.auth.titleSetup
                  : t.auth.titleLogin}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {localNoAuthActive
              ? t.auth.descLoopback
              : isAuthenticated
                ? t.auth.descActive
                : needsSetup
                  ? t.auth.descSetup
                  : t.auth.descLogin}
          </DialogDescription>
        </DialogHeader>

        {localNoAuthActive ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="size-4 shrink-0" />
              <span>{t.auth.loopbackNotice}</span>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                className="w-full text-xs"
              >
                {t.common.close}
              </Button>
            </DialogFooter>
          </div>
        ) : isAuthenticated ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400">
              <Unlock className="size-4 shrink-0" />
              <span>{t.auth.activeNotice}</span>
            </div>
            <DialogFooter>
              <Button
                variant="destructive"
                onClick={handleLogout}
                disabled={loading}
                className="w-full gap-2 text-xs"
              >
                <LogOut className="size-3.5" />
                {t.auth.logout}
              </Button>
            </DialogFooter>
          </div>
        ) : needsSetup ? (
          <form onSubmit={handleSetup} className="space-y-4 py-2">
            {error && (
              <div className="flex items-center gap-2 rounded border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <ShieldAlert className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                {t.auth.newPasswordLabel}
              </label>
              <Input
                type="password"
                placeholder={t.auth.newPasswordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className="border-primary/20 font-mono text-sm focus-visible:border-primary"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                {t.auth.confirmPasswordLabel}
              </label>
              <Input
                type="password"
                placeholder={t.auth.confirmPasswordPlaceholder}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="border-primary/20 font-mono text-sm focus-visible:border-primary"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="text-xs"
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={loading || !password || !confirmPassword}
                className="gap-2 text-xs"
              >
                <ShieldCheck className="size-3.5" />
                {loading ? t.auth.submittingSetup : t.auth.submitSetup}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4 py-2">
            {error && (
              <div className="flex items-center gap-2 rounded border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <ShieldAlert className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                {t.auth.passwordLabel}
              </label>
              <Input
                type="password"
                placeholder={t.auth.passwordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className="border-primary/20 font-mono text-sm focus-visible:border-primary"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="text-xs"
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={loading || !password}
                className="gap-2 text-xs"
              >
                <KeyRound className="size-3.5" />
                {loading ? t.auth.verifying : t.auth.unlock}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
