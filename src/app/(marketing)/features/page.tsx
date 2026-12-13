"use client"

import * as React from "react"
import Link from "next/link"
import { Layers, Terminal } from "lucide-react"
import { useI18n } from "@/lib/i18n/context"

const LANES_DIAGRAM_SPEC = JSON.stringify({
  layout: "lanes",
  ground: "dots",
  alt: "Adaptive Linux scanner routes ARP, ip neigh, and nmap outputs into SQLite WAL.",
  in: { label: "arp / ip", icon: "ui:network" },
  core: { label: "NodeLens", icon: "linux-tux" },
  lanes: [
    { label: "OUI Vendor", sub: "40,423 IDs", icon: "ui:cpu" },
    { label: "TCP Ports", sub: "Banners", icon: "ui:terminal" },
    { label: "Audit", sub: "Alerts", icon: "ui:shield-alert" },
  ],
  out: { label: "SQLite WAL", icon: "sqlite" },
})

const HUB_DIAGRAM_SPEC = JSON.stringify({
  layout: "hub",
  ground: "rings",
  alt: "NodeLens connects Linux NetworkManager, SQLite, Wake-on-LAN, and ICMP ping tools.",
  center: { label: "NodeLens", icon: "linux-tux" },
  spokes: [
    { label: "SQLite", icon: "sqlite" },
    { label: "Next.js", icon: "nextjs" },
    { label: "Node.js", icon: "nodejs" },
    { label: "Bash", icon: "bash" },
    { label: "Tailscale", icon: "tailscale" },
    { label: "Wi-Fi", icon: "ui:wifi" },
  ],
})

export default function FeaturesPage() {
  const { t } = useI18n()

  const arrowIcon = (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  )

  return (
    <>
      {/* TOP SHOWCASE: Discovery Engine & Socket Profiles */}
      <section
        className="section section--hero bg-halo"
        data-enter=""
        aria-labelledby="features-h"
      >
        <div className="wrap">
          <div className="hero-text flex flex-col justify-between gap-8">
            <div className="hero-copy max-w-3xl">
              <div className="pill">
                <span>{t.marketing.badgePill}</span>
              </div>
              <h1 id="features-h">{t.marketing.featuresTitle}</h1>
              <p className="hero__lead muted">{t.marketing.featuresLead}</p>
              <div className="btn-row">
                <Link href="/dashboard" className="btn btn--primary">
                  <span>{t.marketing.ctaConsole}</span>
                  {arrowIcon}
                </Link>
                <Link href="/security" className="btn btn--secondary">
                  {t.marketing.ctaSecurity}
                </Link>
              </div>
            </div>

            <div className="grid">
              <article className="card nl-reticle span-6">
                <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#b11226] uppercase">
                  <Layers className="size-4" aria-hidden="true" />
                  <span>{t.marketing.profilesHeading}</span>
                </div>
                <h2 className="t-h3 mt-3">{t.marketing.chainTitle}</h2>
                <p className="muted mt-2">{t.marketing.chainDesc}</p>
              </article>

              <article className="card nl-reticle span-6">
                <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[#b11226] uppercase">
                  <Terminal className="size-4" aria-hidden="true" />
                  <span>{t.marketing.profilesSub}</span>
                </div>
                <h2 className="t-h3 mt-3">{t.marketing.portProfileTitle}</h2>
                <p className="muted mt-2">{t.marketing.portProfileDesc}</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* TELEMETRY PIPELINE: Protocol Telemetry 2x2 (fluted-glass cards + diagram.js) */}
      <section
        className="section g2"
        id="telemetry"
        aria-labelledby="telemetry-h"
      >
        <div className="wrap">
          <div className="group">
            <div className="section-head">
              <h2 id="telemetry-h">
                {t.telemetry.headingStart}{" "}
                <span className="muted">{t.telemetry.headingMuted}</span>
              </h2>
            </div>

            <div className="grid">
              <article className="card card--row card--open span-6">
                <h3>{t.telemetry.card1Title}</h3>
                <p>{t.telemetry.card1Desc}</p>
                <div className="panel" data-fx="fluted-glass" data-fx-seed="21">
                  <div className="stage stage--fade-b">
                    <div
                      className="at-rise fit"
                      style={
                        {
                          "--fit-max": "380px",
                          "--ax": "max(24px, 50% - 190px)",
                          "--ay": "52px",
                          "--ay-sm": "20px",
                        } as React.CSSProperties
                      }
                    >
                      <div className="ui ui-notify" data-ui="notify">
                        <ul className="ui-notify__list" data-notify-list="">
                          <li className="ui-note">
                            <span className="ui-note__text">
                              <span className="ui-note__title">
                                Espressif Inc.<time>24:0A:C4</time>
                              </span>
                              <span className="ui-note__body">
                                192.168.1.44 classified as IoT sensor
                              </span>
                            </span>
                          </li>
                          <li className="ui-note">
                            <span className="ui-note__text">
                              <span className="ui-note__title">
                                Raspberry Pi Ltd<time>B8:27:EB</time>
                              </span>
                              <span className="ui-note__body">
                                192.168.1.18 matched in OUI DB
                              </span>
                            </span>
                          </li>
                          <li className="ui-note">
                            <span className="ui-note__text">
                              <span className="ui-note__title">
                                Intel Corporate<time>A4:5E:60</time>
                              </span>
                              <span className="ui-note__body">
                                Workstation verified on wlan0
                              </span>
                            </span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              <article className="card card--row card--open span-6">
                <h3>{t.telemetry.card2Title}</h3>
                <p>{t.telemetry.card2Desc}</p>
                <div className="panel nl-reticle">
                  <div
                    className="dg"
                    data-icon-base="/assets/icons/demo/"
                    data-diagram={LANES_DIAGRAM_SPEC}
                  />
                </div>
              </article>
            </div>
          </div>

          <div className="grid">
            <article className="card card--row card--open span-6">
              <h3>{t.telemetry.card3Title}</h3>
              <p>{t.telemetry.card3Desc}</p>
              <div className="panel" data-fx="fluted-glass" data-fx-seed="23">
                <div className="stage">
                  <div
                    className="at-rise fit"
                    data-ui-loop=""
                    style={
                      {
                        "--fit-max": "420px",
                        "--ax": "max(24px, 50% - 210px)",
                        "--ay": "40px",
                        "--ay-sm": "16px",
                      } as React.CSSProperties
                    }
                  >
                    <div className="ui ui-panel ui-term" data-ui="terminal-run">
                      <div className="ui-term__head">
                        <span className="ui-dots" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                        <span className="ui-term__title">nodelens/probe</span>
                        <span className="ui-meta">tcp</span>
                        <span className="ui-spacer" />
                        <span className="ui-chip ui-chip--plain ui-term__branch">
                          local
                        </span>
                      </div>
                      <div className="ui-term__screen" data-term-screen="">
                        <div className="ui-term__track" data-term-track="">
                          <div className="ui-term__ln ui-term__cmd">
                            <span className="ui-term__cwd">~/subnet</span>
                            <span className="ui-term__sig">$</span>
                            <span className="ui-term__typed" data-term-cmd="">
                              port-scan --profile server
                            </span>
                          </div>
                          <div
                            className="ui-term__ln ui-term__meter"
                            data-term-out=""
                            data-term-meter=""
                          >
                            <span
                              className="ui-term__bar"
                              style={{ "--p": 1 } as React.CSSProperties}
                            >
                              <i />
                            </span>
                            <span className="ui-term__count" data-term-count="">
                              3 of 3 ports
                            </span>
                          </div>
                          <div
                            className="ui-term__ln ui-term__log"
                            data-term-out=""
                            data-term-step=""
                          >
                            <svg
                              className="ui-term__tick"
                              viewBox="0 0 16 16"
                              aria-hidden="true"
                            >
                              <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
                            </svg>
                            <span className="ui-term__path">22/tcp ssh</span>
                            <span className="ui-term__n">OpenSSH 9.6</span>
                            <span className="ui-term__t">14ms</span>
                          </div>
                          <div
                            className="ui-term__ln ui-term__log"
                            data-term-out=""
                            data-term-step=""
                          >
                            <svg
                              className="ui-term__tick"
                              viewBox="0 0 16 16"
                              aria-hidden="true"
                            >
                              <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
                            </svg>
                            <span className="ui-term__path">80/tcp http</span>
                            <span className="ui-term__n">nginx/1.26</span>
                            <span className="ui-term__t">18ms</span>
                          </div>
                          <div
                            className="ui-term__ln ui-term__log"
                            data-term-out=""
                            data-term-step=""
                          >
                            <svg
                              className="ui-term__tick"
                              viewBox="0 0 16 16"
                              aria-hidden="true"
                            >
                              <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
                            </svg>
                            <span className="ui-term__path">443/tcp https</span>
                            <span className="ui-term__n">TLS 1.3</span>
                            <span className="ui-term__t">21ms</span>
                          </div>
                          <div
                            className="ui-term__ln ui-term__gap"
                            data-term-out=""
                            aria-hidden="true"
                          />
                          <div
                            className="ui-term__ln ui-term__done"
                            data-term-out=""
                            data-term-done=""
                          >
                            <span className="ui-term__ok">
                              <svg viewBox="0 0 16 16" aria-hidden="true">
                                <path d="m4.5 8.3 2.4 2.4 4.6-5" />
                              </svg>
                            </span>
                            <b>Done</b>
                            <span className="ui-term__dim">in 210ms</span>
                          </div>
                          <div
                            className="ui-term__ln ui-term__cmd"
                            data-term-next=""
                          >
                            <span className="ui-term__cwd">~/subnet</span>
                            <span className="ui-term__sig">$</span>
                            <span className="ui-term__typed" />
                            <i className="ui-term__caret" aria-hidden="true" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </article>

            <article className="card card--row card--open span-6">
              <h3>{t.telemetry.card4Title}</h3>
              <p>{t.telemetry.card4Desc}</p>
              <div className="panel nl-reticle">
                <div
                  className="dg"
                  data-icon-base="/assets/icons/demo/"
                  data-diagram={HUB_DIAGRAM_SPEC}
                />
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  )
}
