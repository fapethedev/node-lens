"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Terminal } from "lucide-react"
import { CyberMark } from "@/components/cyber-mark"
import { LanguageToggle } from "@/components/language-toggle"
import { useI18n } from "@/lib/i18n/context"
import { cn } from "@/lib/utils"

export function MarketingHeader() {
  const pathname = usePathname()
  const { t } = useI18n()
  const [mobileOpen, setMobileOpen] = React.useState(false)

  React.useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  React.useEffect(() => {
    document.body.classList.toggle("nav-locked", mobileOpen)
    return () => document.body.classList.remove("nav-locked")
  }, [mobileOpen])

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <header className={cn("nav", mobileOpen && "is-open")}>
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          {t.nav.skip}
        </a>

        <Link className="nav__logo" href="/">
          <CyberMark size={20} />
          <span>NodeLens</span>
        </Link>

        <nav className="nav__links" aria-label="Marketing">
          <div className="nav__item">
            <Link
              className="nav__link"
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {t.nav.home}
            </Link>
          </div>

          <div className="nav__item">
            <Link
              className="nav__link"
              href="/features"
              aria-current={pathname === "/features" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {t.nav.features}
            </Link>
          </div>

          <div className="nav__item">
            <Link
              className="nav__link"
              href="/security"
              aria-current={pathname === "/security" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {t.nav.security}
            </Link>
          </div>
        </nav>

        <div className="nav__actions">
          <LanguageToggle />
          <Link
            href="/dashboard"
            className="btn btn--primary"
            onClick={() => setMobileOpen(false)}
          >
            <Terminal className="size-3.5" aria-hidden="true" />
            <span>{t.nav.openConsole}</span>
          </Link>
        </div>

        <button
          className="nl-mobile-toggle"
          type="button"
          aria-expanded={mobileOpen}
          aria-label="Menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M4 4l10 10M14 4L4 14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          )}
        </button>
      </div>
    </header>
  )
}
