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
      setError("Le mot de passe doit contenir au moins 8 caractères")
      return
    }
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas")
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
                {localNoAuthActive ? "Local Sans Auth" : "Admin Actif"}
              </span>
              <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                {localNoAuthActive ? "LOOPBACK" : "PROTÉGÉ"}
              </Badge>
            </>
          ) : needsSetup ? (
            <>
              <ShieldAlert className="size-3.5 text-rose-500" />
              <span className="hidden sm:inline">Configuration</span>
              <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                1ER LANCEMENT
              </Badge>
            </>
          ) : (
            <>
              <Lock className="size-3.5 text-amber-500" />
              <span className="hidden sm:inline">Verrouillé</span>
              <Badge
                variant="outline"
                className="border-amber-500/50 px-1.5 py-0 text-[10px] text-amber-500"
              >
                LECTURE SEULE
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
              ? "Mode Local Loopback Actif"
              : isAuthenticated
                ? "Session Administrateur Active"
                : needsSetup
                  ? "Configuration Initiale Administrateur"
                  : "Accès Administrateur Cyber"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {localNoAuthActive
              ? "LOCAL_NO_AUTH=true est actif sur localhost (127.0.0.1). Toutes les opérations locales sont autorisées sans session."
              : isAuthenticated
                ? "Vous bénéficiez des privilèges complets (connexion/déconnexion Wi-Fi, scans actifs, édition des appareils)."
                : needsSetup
                  ? "Aucun mot de passe administrateur n'est encore configuré. Définissez un mot de passe robuste (8 caractères minimum) pour sécuriser l'accès."
                  : "La connexion administrateur est requise pour lancer des scans ou modifier la configuration réseau."}
          </DialogDescription>
        </DialogHeader>

        {localNoAuthActive ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="size-4 shrink-0" />
              <span>
                Mode localhost strict activé. Pour exposer NodeLens sur le LAN,
                désactivez LOCAL_NO_AUTH.
              </span>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                className="w-full text-xs"
              >
                Fermer
              </Button>
            </DialogFooter>
          </div>
        ) : isAuthenticated ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400">
              <Unlock className="size-4 shrink-0" />
              <span>
                Votre session est active. Toutes les commandes réseau sont
                autorisées.
              </span>
            </div>
            <DialogFooter>
              <Button
                variant="destructive"
                onClick={handleLogout}
                disabled={loading}
                className="w-full gap-2 text-xs"
              >
                <LogOut className="size-3.5" />
                Se déconnecter de la session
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
                Nouveau mot de passe administrateur
              </label>
              <Input
                type="password"
                placeholder="Minimum 8 caractères..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className="border-primary/20 font-mono text-sm focus-visible:border-primary"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Confirmer le mot de passe
              </label>
              <Input
                type="password"
                placeholder="Répétez le mot de passe..."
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
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={loading || !password || !confirmPassword}
                className="gap-2 text-xs"
              >
                <ShieldCheck className="size-3.5" />
                {loading ? "Enregistrement..." : "Définir et activer"}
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
                Mot de passe administrateur
              </label>
              <Input
                type="password"
                placeholder="Entrez votre mot de passe administrateur"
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
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={loading || !password}
                className="gap-2 text-xs"
              >
                <KeyRound className="size-3.5" />
                {loading ? "Vérification..." : "Déverrouiller"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
