"use client"

import Link from "next/link"
import { CyberMark } from "@/components/cyber-mark"
import { useI18n } from "@/lib/i18n/context"

export function MarketingFooter() {
  const { t } = useI18n()

  const arrowIcon = (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  )

  return (
    <footer className="footer closing" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">{t.footer.closeHeading}</h2>
            <p className="t-small muted">{t.footer.closeSub}</p>
          </div>
          <Link
            href="/dashboard"
            className="btn btn--primary btn--xl btn--wide"
          >
            <span>{t.marketing.ctaConsole}</span>
            {arrowIcon}
          </Link>
        </div>

        <div className="closing__links">
          <div className="grid">
            <div className="span-4 stack-4">
              <Link className="nav__logo" href="/">
                <CyberMark size={20} />
                <span>NodeLens</span>
              </Link>
              <p className="footer__lede">{t.marketing.footerLede}</p>
            </div>

            <div className="span-2 footer__col">
              <h3>{t.marketing.footerColProduct}</h3>
              <ul>
                <li>
                  <Link href="/">{t.nav.home}</Link>
                </li>
                <li>
                  <Link href="/features">{t.nav.features}</Link>
                </li>
                <li>
                  <Link href="/security">{t.nav.security}</Link>
                </li>
              </ul>
            </div>

            <div className="span-2 footer__col">
              <h3>{t.marketing.footerColConsole}</h3>
              <ul>
                <li>
                  <Link href="/dashboard">{t.tabs.devices}</Link>
                </li>
                <li>
                  <Link href="/dashboard/wifi">{t.tabs.wifi}</Link>
                </li>
              </ul>
            </div>

            <div className="span-2 footer__col">
              <h3>{t.footer.colAudit}</h3>
              <ul>
                <li>
                  <Link href="/dashboard/audit">{t.tabs.security}</Link>
                </li>
                <li>
                  <Link href="/dashboard/history">{t.tabs.history}</Link>
                </li>
              </ul>
            </div>

            <div className="span-2 footer__col">
              <h3>{t.footer.colSystem}</h3>
              <ul>
                <li>
                  <Link href="/security">{t.nav.security}</Link>
                </li>
                <li>
                  <Link href="/dashboard">{t.nav.openConsole}</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer__legal">
            <span>&copy; 2026 {t.footer.legal}</span>
            <span>{t.header.footerRight}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
