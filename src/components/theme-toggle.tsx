"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <Button variant="outline" size="icon-sm" className="opacity-0" />
  }

  return (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      title="Basculer le thème (Touche 'd')"
      className="border-primary/20 text-foreground hover:border-primary/50"
    >
      {theme === "dark" ? (
        <Sun className="size-4 text-primary" />
      ) : (
        <Moon className="size-4 text-foreground" />
      )}
      <span className="sr-only">Basculer le thème</span>
    </Button>
  )
}
