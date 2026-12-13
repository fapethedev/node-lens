"use client"

import Link from "next/link"
import { ArrowUpRight, Shield, Terminal, Cpu } from "lucide-react"
import { useI18n } from "@/lib/i18n/context"

export default function MarketingHomePage() {
  const { locale, t } = useI18n()

  const arrowIcon = (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  )

  return (
    <>
      {/* HERO: Centred promotional headline over obsidian silk-folds capability frame */}
      <section
        className="hero hero--centred"
        data-enter=""
        aria-labelledby="hero-h"
      >
        <div className="wrap">
          <div className="hero-text">
            <div className="hero__c">
              <Link className="pill" href="/features">
                <span>{t.marketing.badgePill}</span>
                <span className="muted">{t.marketing.badgeExplore}</span>
              </Link>

              <h1 id="hero-h" key={locale} aria-label={t.hero.h1}>
                {t.hero.h1}
              </h1>

              <p className="hero__lead">{t.hero.lead}</p>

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

            <div
              className="hero__window"
              data-fx="silk-folds"
              data-fx-seed="7"
              role="region"
              aria-label={t.marketing.previewBarLeft}
            >
              <div className="ly-piece d-win d-win--dark nl-reticle">
                <div className="d-win__bar">
                  <span>
                    <b>{t.marketing.previewBarLeft}</b>
                  </span>
                  <span className="sp" />
                  <span className="tabular-nums">
                    {t.marketing.previewBarRight}
                  </span>
                </div>

                <div className="d-win__body">
                  <div className="nl-hero-sidebar">
                    <div className="nl-hero-kv">
                      <span>{t.marketing.previewKeyIface}</span>
                      <strong>{t.marketing.previewValIface}</strong>
                    </div>
                    <div className="nl-hero-kv">
                      <span>{t.marketing.previewKeyOui}</span>
                      <strong>{t.marketing.previewValOui}</strong>
                    </div>
                    <div className="nl-hero-kv">
                      <span>{t.marketing.previewKeyStorage}</span>
                      <strong>{t.marketing.previewValStorage}</strong>
                    </div>
                    <div className="nl-hero-kv">
                      <span>{t.marketing.previewKeyRuntime}</span>
                      <strong>{t.marketing.previewValRuntime}</strong>
                    </div>
                  </div>

                  <div className="nl-hero-feed">
                    <Link href="/features" className="nl-hero-node">
                      <span className="size-2 bg-[#b11226]" />
                      <span className="truncate font-medium">
                        {t.marketing.previewNode1Title}
                      </span>
                      <span className="nl-hero-node__mac truncate text-[#98989e]">
                        {t.marketing.previewNode1Sub}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#b11226]">
                        <span>{t.marketing.previewNode1Tag}</span>
                        <ArrowUpRight className="size-3" />
                      </span>
                    </Link>

                    <Link href="/features" className="nl-hero-node">
                      <span className="size-2 bg-emerald-400" />
                      <span className="truncate font-medium">
                        {t.marketing.previewNode2Title}
                      </span>
                      <span className="nl-hero-node__mac truncate text-[#98989e]">
                        {t.marketing.previewNode2Sub}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#b11226]">
                        <span>{t.marketing.previewNode2Tag}</span>
                        <ArrowUpRight className="size-3" />
                      </span>
                    </Link>

                    <Link href="/dashboard/wifi" className="nl-hero-node">
                      <span className="size-2 bg-emerald-400" />
                      <span className="truncate font-medium">
                        {t.marketing.previewNode3Title}
                      </span>
                      <span className="nl-hero-node__mac truncate text-[#98989e]">
                        {t.marketing.previewNode3Sub}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#b11226]">
                        <span>{t.marketing.previewNode3Tag}</span>
                        <ArrowUpRight className="size-3" />
                      </span>
                    </Link>

                    <Link href="/security" className="nl-hero-node">
                      <span className="size-2 bg-[#b11226]" />
                      <span className="truncate font-medium">
                        {t.marketing.previewNode4Title}
                      </span>
                      <span className="nl-hero-node__mac truncate text-[#98989e]">
                        {t.marketing.previewNode4Sub}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#b11226]">
                        <span>{t.marketing.previewNode4Tag}</span>
                        <ArrowUpRight className="size-3" />
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATEMENT: Dealt Moment (letters-assemble) */}
      <section
        className="section"
        id="architecture"
        key={`arch-${locale}`}
        data-moment="letters-assemble"
        data-moment-opts='{"spread":0.9}'
        aria-labelledby="arch-h"
      >
        <div className="wrap">
          <h2 id="arch-h" className="mo-la__type">
            {t.architecture.statement}
          </h2>
          <p className="mo-la__sub">{t.architecture.sub}</p>
        </div>
      </section>

      {/* PILLARS: Route overview connecting Marketing pages and Admin Workbench */}
      <section className="section bg-dots" aria-labelledby="pillars-h">
        <div className="wrap">
          <div className="section-head grid">
            <div className="span-6">
              <h2 id="pillars-h">{t.marketing.pillarsHeading}</h2>
            </div>
            <div className="span-6">
              <p className="t-body muted">{t.marketing.pillarsSub}</p>
            </div>
          </div>

          <div className="mt-8 grid">
            <Link
              href="/features"
              className="card nl-reticle span-4 flex flex-col justify-between gap-6 transition-colors hover:border-[#b11226]"
            >
              <div>
                <Cpu
                  className="mb-4 size-5 text-[#b11226]"
                  aria-hidden="true"
                />
                <h3>{t.marketing.pillar1Title}</h3>
                <p className="muted mt-2">{t.marketing.pillar1Desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#efefef]">
                {t.marketing.ctaFeatures}
                <ArrowUpRight className="size-3.5 text-[#b11226]" />
              </span>
            </Link>

            <Link
              href="/security"
              className="card nl-reticle span-4 flex flex-col justify-between gap-6 transition-colors hover:border-[#b11226]"
            >
              <div>
                <Shield
                  className="mb-4 size-5 text-[#b11226]"
                  aria-hidden="true"
                />
                <h3>{t.marketing.pillar2Title}</h3>
                <p className="muted mt-2">{t.marketing.pillar2Desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#efefef]">
                {t.marketing.ctaSecurity}
                <ArrowUpRight className="size-3.5 text-[#b11226]" />
              </span>
            </Link>

            <Link
              href="/dashboard"
              className="card nl-reticle span-4 flex flex-col justify-between gap-6 transition-colors hover:border-[#b11226]"
            >
              <div>
                <Terminal
                  className="mb-4 size-5 text-[#b11226]"
                  aria-hidden="true"
                />
                <h3>{t.marketing.pillar3Title}</h3>
                <p className="muted mt-2">{t.marketing.pillar3Desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#b11226]">
                {t.marketing.ctaConsole}
                <ArrowUpRight className="size-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
