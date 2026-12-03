"use client"

import { Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n/context"

export function LanguageToggle() {
  const { locale, toggleLocale } = useI18n()

  return (
    <Button
      variant="outline"
      size="xs"
      onClick={toggleLocale}
      title="Switch language (FR / EN)"
      className="h-9 gap-1 border-primary/20 px-2 font-mono text-[11px] uppercase hover:border-primary/50"
    >
      <Globe className="size-3.5 text-primary" />
      <span>{locale.toUpperCase()}</span>
    </Button>
  )
}
