"use client"

import { Globe } from "lucide-react"
import { useI18n } from "@/lib/i18n/context"

export function LanguageToggle() {
  const { locale, toggleLocale } = useI18n()

  return (
    <button
      type="button"
      onClick={toggleLocale}
      title={locale === "en" ? "Passer en français" : "Switch to English"}
      aria-label={
        locale === "en"
          ? "Switch language to French"
          : "Switch language to English"
      }
      className="nl-nav-tool-btn"
    >
      <Globe className="size-3.5 text-[#b11226]" aria-hidden="true" />
      <span>{locale.toUpperCase()}</span>
    </button>
  )
}
