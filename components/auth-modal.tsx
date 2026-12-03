"use client"

import * as React from "react"
import { Lock, Unlock, LogOut, ShieldAlert, KeyRound } from "lucide-react"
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
  onAuthChange: (auth: boolean) => void
}

export function AuthModal({ isAuthenticated, onAuthChange }: AuthModalProps) {
  const [open, setOpen] = React.useState(false)
  const [password, setPassword] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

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
        setError(data.error || "Échec de connexion")
        return
      }

      onAuthChange(true)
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
              <span className="hidden sm:inline">Admin Actif</span>
              <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                PROTÉGÉ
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
            {isAuthenticated
              ? "Session Administrateur Active"
              : "Accès Administrateur Cyber"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isAuthenticated
              ? "Vous bénéficiez des privilèges de modification réseau (connexion/déconnexion Wi-Fi, modification des alias et scans)."
              : "La connexion administrateur est requise pour modifier les connexions Wi-Fi et les profils système (mot de passe par défaut : admin123)."}
          </DialogDescription>
        </DialogHeader>

        {isAuthenticated ? (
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
                placeholder="Entrez votre mot de passe (défaut: admin123)"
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
