"use client"

import Link from "next/link"
import { Lock, ShieldAlert, ShieldCheck, Terminal } from "lucide-react"
import { useI18n } from "@/lib/i18n/context"

export default function SecurityArchitecturePage() {
  const { t } = useI18n()

  const arrowIcon = (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  )

  return (
    <>
      {/* TOP INTRO */}
      <section
        className="section section--hero bg-dots"
        data-enter=""
        aria-labelledby="sec-hero-h"
      >
        <div className="wrap">
          <div className="hero-text flex flex-col justify-center gap-6">
            <div className="hero-copy max-w-3xl">
              <div className="pill">
                <span>{t.marketing.badgePill}</span>
              </div>
              <h1 id="sec-hero-h">{t.marketing.securityHeroTitle}</h1>
              <p className="hero__lead muted">{t.marketing.securityHeroLead}</p>
              <div className="btn-row">
                <Link href="/dashboard" className="btn btn--primary">
                  <span>{t.marketing.ctaConsole}</span>
                  {arrowIcon}
                </Link>
                <Link href="/features" className="btn btn--secondary">
                  {t.marketing.ctaFeatures}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HIGH-CONTRAST ZERO-TRUST MATRIX (ground-inverse + iris-opens moment) */}
      <section
        className="section ground-inverse"
        id="audit"
        data-moment="iris-opens"
        data-moment-opts='{"from":"base"}'
        aria-labelledby="sec-matrix-h"
      >
        <div className="wrap">
          <div className="section-head grid">
            <div className="span-6">
              <h2 id="sec-matrix-h">{t.marketing.securityHeading}</h2>
            </div>
            <div className="span-6">
              <p className="t-body muted">{t.marketing.securitySub}</p>
            </div>
          </div>

          <div className="mt-8 grid">
            <article className="nl-audit-card nl-reticle span-6">
              <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#b11226] uppercase">
                <Lock className="size-4" aria-hidden="true" />
                <span>SESSION / AUTH</span>
              </div>
              <h3 className="t-h3 mt-3">{t.marketing.secCard1Title}</h3>
              <p className="muted mt-2">{t.marketing.secCard1Desc}</p>
            </article>

            <article className="nl-audit-card nl-reticle span-6">
              <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#b11226] uppercase">
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span>NEXT.JS 16 PROXY</span>
              </div>
              <h3 className="t-h3 mt-3">{t.marketing.secCard2Title}</h3>
              <p className="muted mt-2">{t.marketing.secCard2Desc}</p>
            </article>

            <article className="nl-audit-card nl-reticle span-6">
              <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#b11226] uppercase">
                <Terminal className="size-4" aria-hidden="true" />
                <span>EXECFILE / SANITIZATION</span>
              </div>
              <h3 className="t-h3 mt-3">{t.marketing.secCard3Title}</h3>
              <p className="muted mt-2">{t.marketing.secCard3Desc}</p>
            </article>

            <article className="nl-audit-card nl-reticle span-6">
              <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#b11226] uppercase">
                <ShieldAlert className="size-4" aria-hidden="true" />
                <span>LINUX CAPABILITIES</span>
              </div>
              <h3 className="t-h3 mt-3">{t.marketing.secCard4Title}</h3>
              <p className="muted mt-2">{t.marketing.secCard4Desc}</p>
            </article>
          </div>
        </div>
      </section>
    </>
  )
}
