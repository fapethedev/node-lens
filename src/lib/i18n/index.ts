import { fr, type Dictionary } from "./fr"
import { en } from "./en"

export type Locale = "fr" | "en"
export type { Dictionary }

export const dictionaries: Record<Locale, Dictionary> = { fr, en }

export function resolveLocale(input?: string | null): Locale {
  if (!input) return "fr"
  const lower = input.toLowerCase().trim()
  if (lower.startsWith("en")) return "en"
  return "fr"
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] || fr
}
