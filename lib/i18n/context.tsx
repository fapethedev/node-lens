"use client"

import * as React from "react"
import {
  getDictionary,
  resolveLocale,
  type Dictionary,
  type Locale,
} from "./index"

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  t: Dictionary
}

const STORAGE_KEY = "nodelens_locale"

const I18nContext = React.createContext<I18nContextValue>({
  locale: "fr",
  setLocale: () => {},
  toggleLocale: () => {},
  t: getDictionary("fr"),
})

export function I18nProvider({
  children,
  defaultLocale = "fr",
}: {
  children: React.ReactNode
  defaultLocale?: Locale
}) {
  const [locale, setLocaleState] = React.useState<Locale>(defaultLocale)

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const resolved = resolveLocale(saved)
      setLocaleState(resolved)
      document.documentElement.lang = resolved
      return
    }
    const navLang = resolveLocale(window.navigator.language)
    setLocaleState(navLang)
    document.documentElement.lang = navLang
  }, [])

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next)
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next)
      document.documentElement.lang = next
    }
  }, [])

  const toggleLocale = React.useCallback(() => {
    setLocale(locale === "fr" ? "en" : "fr")
  }, [locale, setLocale])

  const value = React.useMemo(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: getDictionary(locale),
    }),
    [locale, setLocale, toggleLocale]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  return React.useContext(I18nContext)
}
