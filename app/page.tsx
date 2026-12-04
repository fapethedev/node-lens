"use client"

import * as React from "react"
import { ArrowUpRight } from "lucide-react"
import { CyberMark } from "@/components/cyber-mark"
import { NetworkHeader } from "@/components/dashboard/network-header"
import { DeviceInventory } from "@/components/dashboard/device-inventory"
import { WifiManager } from "@/components/dashboard/wifi-manager"
import { SecurityAudit } from "@/components/dashboard/security-audit"
import { ScanHistory } from "@/components/dashboard/scan-history"
import { DeviceDetailModal } from "@/components/dashboard/device-detail-modal"
import { WatchdogModal } from "@/components/dashboard/watchdog-modal"
import { SystemDiagnosticsModal } from "@/components/dashboard/system-diagnostics"
import type { ActiveWifiStatus } from "@/lib/network/wifi"
import type { NetworkInterfaceInfo } from "@/lib/network/interfaces"
import type { WatchdogStatus } from "@/lib/network/watchdog"
import { useI18n } from "@/lib/i18n/context"
import type { DeviceRecord, ScanSessionRecord } from "@/lib/db"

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

export default function NodeLensDashboard() {
  const { locale, t } = useI18n()
  const [wifiStatus, setWifiStatus] = React.useState<ActiveWifiStatus | null>(
    null
  )
  const [devices, setDevices] = React.useState<DeviceRecord[]>([])
  const [interfaces, setInterfaces] = React.useState<NetworkInterfaceInfo[]>([])
  const [selectedInterface, setSelectedInterface] = React.useState("")
  const [customCidr, setCustomCidr] = React.useState("")
  const [watchdogStatus, setWatchdogStatus] =
    React.useState<WatchdogStatus | null>(null)
  const [scanSessions, setScanSessions] = React.useState<ScanSessionRecord[]>(
    []
  )
  const [loadingSessions, setLoadingSessions] = React.useState(false)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)
  const [needsSetup, setNeedsSetup] = React.useState(false)
  const [localNoAuthActive, setLocalNoAuthActive] = React.useState(false)
  const [authModalOpen, setAuthModalOpen] = React.useState(false)

  const [isScanning, setIsScanning] = React.useState(false)
  const [scanProgress, setScanProgress] = React.useState(0)
  const [scanMessage, setScanMessage] = React.useState("")

  const [selectedDevice, setSelectedDevice] =
    React.useState<DeviceRecord | null>(null)
  const [modalDevice, setModalDevice] = React.useState<DeviceRecord | null>(
    null
  )
  const [isDetailModalOpen, setIsDetailModalOpen] = React.useState(false)

  const fetchWifiStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/wifi/status")
      if (res.ok) {
        const data = await res.json()
        setWifiStatus(data)
      }
    } catch (err) {
      console.error("Wi-Fi status fetch error:", err)
    }
  }, [])

  const fetchDevices = React.useCallback(async () => {
    try {
      const res = await fetch("/api/devices")
      if (res.ok) {
        const data = await res.json()
        if (data.devices) {
          setDevices(data.devices)
        }
      }
    } catch (err) {
      console.error("Device inventory fetch error:", err)
    }
  }, [])

  const checkAuthStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth")
      if (res.ok) {
        const data = await res.json()
        setIsAuthenticated(Boolean(data.authenticated))
        setNeedsSetup(Boolean(data.needsSetup))
        setLocalNoAuthActive(Boolean(data.localNoAuthActive))
        if (data.needsSetup && !data.authenticated) {
          setAuthModalOpen(true)
        }
      }
    } catch {
      setIsAuthenticated(false)
    }
  }, [])

  const handleAuthChange = (
    auth: boolean,
    meta?: { needsSetup?: boolean; localNoAuthActive?: boolean }
  ) => {
    setIsAuthenticated(auth)
    if (meta?.needsSetup !== undefined) setNeedsSetup(meta.needsSetup)
    if (meta?.localNoAuthActive !== undefined) {
      setLocalNoAuthActive(meta.localNoAuthActive)
    }
  }

  const fetchInterfaces = React.useCallback(async () => {
    try {
      const res = await fetch("/api/network/interfaces")
      if (res.ok) {
        const data = await res.json()
        if (data.interfaces) {
          setInterfaces(data.interfaces)
        }
      }
    } catch {
      // Ignore
    }
  }, [])

  const fetchWatchdogStatus = React.useCallback(async () => {
    try {
      const res = await fetch("/api/watchdog")
      if (res.ok) {
        const data = await res.json()
        setWatchdogStatus(data)
      }
    } catch {
      // Ignore
    }
  }, [])

  const fetchScanSessions = React.useCallback(async () => {
    setLoadingSessions(true)
    try {
      const res = await fetch("/api/scan/sessions")
      if (res.ok) {
        const data = await res.json()
        if (data.sessions) {
          setScanSessions(data.sessions)
        }
      }
    } catch {
      // Ignore
    } finally {
      setLoadingSessions(false)
    }
  }, [])

  React.useEffect(() => {
    fetchWifiStatus()
    fetchDevices()
    checkAuthStatus()
    fetchInterfaces()
    fetchWatchdogStatus()
    fetchScanSessions()
  }, [
    fetchWifiStatus,
    fetchDevices,
    checkAuthStatus,
    fetchInterfaces,
    fetchWatchdogStatus,
    fetchScanSessions,
  ])

  React.useEffect(() => {
    if (!watchdogStatus?.enabled) return
    const id = setInterval(() => {
      void fetchWatchdogStatus()
      void fetchDevices()
    }, 30_000)
    return () => clearInterval(id)
  }, [watchdogStatus?.enabled, fetchWatchdogStatus, fetchDevices])

  const startNetworkScan = async () => {
    if (isScanning) return
    if (!isAuthenticated) {
      setAuthModalOpen(true)
      return
    }
    const consoleEl = document.getElementById("console")
    consoleEl?.scrollIntoView({ behavior: "auto" })

    setIsScanning(true)
    setScanProgress(5)
    setScanMessage(t.header.scanningFallback)

    try {
      const params = new URLSearchParams()
      if (selectedInterface) params.set("iface", selectedInterface)
      if (customCidr.trim()) params.set("cidr", customCidr.trim())
      const query = params.toString()
      const response = await fetch(`/api/scan/live${query ? `?${query}` : ""}`)
      if (!response.ok) {
        if (response.status === 401) {
          setAuthModalOpen(true)
        }
        const errJson = await response.json().catch(() => ({}))
        setScanMessage(errJson.error || "Scan error")
        setIsScanning(false)
        return
      }

      if (!response.body) {
        setIsScanning(false)
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n\n")
        buffer = lines.pop() || ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith("data: ")) {
            try {
              const eventData = JSON.parse(trimmed.slice(6))
              if (eventData.percent !== undefined) {
                setScanProgress(eventData.percent)
              }
              if (eventData.message) {
                setScanMessage(eventData.message)
              }

              if (eventData.device) {
                setDevices((prev) => {
                  const idx = prev.findIndex(
                    (d) => d.mac === eventData.device.mac
                  )
                  if (idx >= 0) {
                    const copy = [...prev]
                    copy[idx] = eventData.device
                    return copy
                  }
                  return [eventData.device, ...prev]
                })
              }

              if (
                eventData.stage === "completed" ||
                eventData.stage === "error"
              ) {
                setIsScanning(false)
                fetchDevices()
                fetchWifiStatus()
                fetchScanSessions()
              }
            } catch {
              // Partial SSE chunk
            }
          }
        }
      }
    } catch (err: unknown) {
      console.error("SSE stream error:", err)
      setScanMessage("Scan connection interrupted")
    } finally {
      setIsScanning(false)
      fetchDevices()
    }
  }

  const handleOpenDeviceModal = (device: DeviceRecord) => {
    setModalDevice(device)
    setSelectedDevice(device)
    setIsDetailModalOpen(true)
  }

  const handleDeviceUpdated = (updated: DeviceRecord) => {
    setDevices((prev) => prev.map((d) => (d.mac === updated.mac ? updated : d)))
    if (selectedDevice?.mac === updated.mac) {
      setSelectedDevice(updated)
    }
    if (modalDevice?.mac === updated.mac) {
      setModalDevice(updated)
    }
  }

  const handleDeviceDeleted = (mac: string) => {
    setDevices((prev) => prev.filter((d) => d.mac !== mac))
    if (selectedDevice?.mac === mac) {
      setSelectedDevice(null)
    }
    if (modalDevice?.mac === mac) {
      setModalDevice(null)
    }
  }

  const onlineDevices = devices.filter((d) => d.status === "online")
  const totalOpenPorts = devices.reduce(
    (acc, d) => acc + (d.open_ports?.length || 0),
    0
  )
  const heroFeedDevices = devices.slice(0, 4)

  const arrowIcon = (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  )

  return (
    <>
      <NetworkHeader
        wifiStatus={wifiStatus}
        watchdogStatus={watchdogStatus}
        isScanning={isScanning}
        scanProgress={scanProgress}
        scanMessage={scanMessage}
        deviceCount={devices.length}
        isAuthenticated={isAuthenticated}
        needsSetup={needsSetup}
        localNoAuthActive={localNoAuthActive}
        authModalOpen={authModalOpen}
        onAuthModalOpenChange={setAuthModalOpen}
        onAuthChange={handleAuthChange}
        onTriggerScan={startNetworkScan}
        onRefreshWifiStatus={fetchWifiStatus}
        onRefreshWatchdog={fetchWatchdogStatus}
        onRefreshDevices={fetchDevices}
      />

      <main id="top">
        {/* HERO: Centred headline over obsidian silk-folds live telemetry window */}
        <section
          className="hero hero--centred"
          data-enter=""
          aria-labelledby="hero-h"
        >
          <div className="wrap">
            <div className="hero-text">
              <div className="hero__c">
                <a className="pill" href="#wifi">
                  <span>
                    {wifiStatus?.connected
                      ? `${wifiStatus.interface} · ${wifiStatus.ssid}`
                      : t.hero.pillDisconnected}
                  </span>
                  <span className="muted">
                    {wifiStatus?.connected
                      ? `${wifiStatus.security || "WPA2"} · ${wifiStatus.signal}%`
                      : t.hero.pillManage}
                  </span>
                </a>

                <h1 id="hero-h" key={locale} aria-label={t.hero.h1}>
                  {t.hero.h1}
                </h1>

                <p className="hero__lead">{t.hero.lead}</p>

                <div className="btn-row">
                  <button
                    type="button"
                    onClick={startNetworkScan}
                    disabled={isScanning}
                    className="btn btn--primary"
                  >
                    <span>
                      {isScanning ? t.header.scanning : t.header.scanNetwork}
                    </span>
                    {arrowIcon}
                  </button>
                  <a className="btn btn--secondary" href="#wifi">
                    {t.hero.ctaSecondary}
                  </a>
                </div>
              </div>

              <div
                className="hero__window"
                data-fx="silk-folds"
                data-fx-seed="7"
                role="region"
                aria-label={t.hero.winTitle}
              >
                <div className="ly-piece d-win d-win--dark nl-reticle">
                  <div className="d-win__bar">
                    <span>
                      <b>{t.hero.winTitle}</b> ·{" "}
                      {wifiStatus?.ssid || "127.0.0.1"}
                    </span>
                    <span className="sp" />
                    <span className="tabular-nums">
                      {onlineDevices.length} {t.hero.winMetaOnline} ·{" "}
                      {totalOpenPorts} {t.hero.winMetaPorts}
                    </span>
                  </div>

                  <div className="d-win__body">
                    <div className="nl-hero-sidebar">
                      <div className="nl-hero-kv">
                        <span>{t.wifi.interfaceLabel}</span>
                        <strong>{wifiStatus?.interface || "auto"}</strong>
                      </div>
                      <div className="nl-hero-kv">
                        <span>{t.header.hostIp}</span>
                        <strong>{wifiStatus?.ip || "127.0.0.1"}</strong>
                      </div>
                      <div className="nl-hero-kv">
                        <span>{t.header.gateway}</span>
                        <strong>{wifiStatus?.gateway || "--"}</strong>
                      </div>
                      <div className="nl-hero-kv">
                        <span>{t.history.colDevices}</span>
                        <strong>{devices.length}</strong>
                      </div>
                    </div>

                    <div className="nl-hero-feed">
                      {heroFeedDevices.length === 0 ? (
                        <div className="nl-hero-node">
                          <span className="size-2 bg-[#b11226]" />
                          <span>127.0.0.1</span>
                          <span className="nl-hero-node__mac">localhost</span>
                          <span className="text-[#98989e]">
                            {t.hero.selectHost}
                          </span>
                        </div>
                      ) : (
                        heroFeedDevices.map((dev) => (
                          <button
                            key={dev.mac}
                            type="button"
                            onClick={() => {
                              setSelectedDevice(dev)
                              document
                                .getElementById("console")
                                ?.scrollIntoView({ behavior: "smooth" })
                            }}
                            className="nl-hero-node"
                          >
                            <span
                              className={`size-2 ${
                                dev.status === "online"
                                  ? "bg-emerald-400"
                                  : "bg-[#56565c]"
                              }`}
                            />
                            <span className="truncate font-medium">
                              {dev.custom_name || dev.hostname || dev.ip}
                            </span>
                            <span className="nl-hero-node__mac truncate text-[#98989e]">
                              {dev.ip} · {dev.mac}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#b11226]">
                              <span>{dev.vendor?.split(" ")[0] || "LAN"}</span>
                              <ArrowUpRight className="size-3" />
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: Split App-Frame Interactive Device Console & Port Scanner */}
        <section
          className="section g2 bg-dots"
          id="console"
          aria-labelledby="console-h"
        >
          <div className="wrap">
            <div className="section-head grid">
              <div className="span-5">
                <h2 id="console-h">
                  {t.console.headingStart}{" "}
                  <span className="muted">{t.console.headingMuted}</span>
                </h2>
              </div>
              <div className="span-6 start-7">
                <p className="t-body muted">{t.console.desc}</p>
              </div>
            </div>

            <DeviceInventory
              devices={devices}
              interfaces={interfaces}
              selectedInterface={selectedInterface}
              customCidr={customCidr}
              activeDevice={selectedDevice}
              isAuthenticated={isAuthenticated}
              onSelectInterface={setSelectedInterface}
              onCustomCidrChange={setCustomCidr}
              onSelectDevice={(dev) => setSelectedDevice(dev)}
              onOpenModal={handleOpenDeviceModal}
              onDeviceUpdated={handleDeviceUpdated}
              onDeviceDeleted={handleDeviceDeleted}
              onTriggerScan={startNetworkScan}
              isScanning={isScanning}
            />
          </div>
        </section>

        {/* SECTION 2: Dealt Moment 1 (letters-assemble statement) */}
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

        {/* SECTION 3: Wireless Interface & AP Control Matrix */}
        <section
          className="section g2 bg-halo"
          id="wifi"
          aria-labelledby="wifi-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="wifi-h">{t.wifi.title}</h2>
              <p className="t-body muted mt-2">{t.wifi.subtitle}</p>
            </div>

            <WifiManager
              status={wifiStatus}
              isAuthenticated={isAuthenticated}
              onStatusChange={() => {
                fetchWifiStatus()
                startNetworkScan()
              }}
            />
          </div>
        </section>

        {/* SECTION 4: Protocol Telemetry 2x2 (fluted-glass cards + diagram.js) */}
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
                  <div
                    className="panel"
                    data-fx="fluted-glass"
                    data-fx-seed="21"
                  >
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
                      <div
                        className="ui ui-panel ui-term"
                        data-ui="terminal-run"
                      >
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
                              <span
                                className="ui-term__count"
                                data-term-count=""
                              >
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
                              <span className="ui-term__path">
                                443/tcp https
                              </span>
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
                              <i
                                className="ui-term__caret"
                                aria-hidden="true"
                              />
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

        {/* SECTION 5: High-Contrast Security Audit (ground-inverse + iris-opens moment) */}
        <section
          className="section g2 ground-inverse"
          id="audit"
          data-moment="iris-opens"
          data-moment-opts='{"from":"base"}'
          aria-labelledby="audit-h"
        >
          <div className="wrap">
            <div className="section-head flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="audit-h">{t.audit.riskEvalTitle}</h2>
                <p className="t-body muted mt-2">{t.audit.riskEvalDesc}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <WatchdogModal
                  status={watchdogStatus}
                  isAuthenticated={isAuthenticated}
                  onRefresh={() => fetchWatchdogStatus()}
                  onDevicesNeedRefresh={() => fetchDevices()}
                  triggerLabel={t.footer.openWatchdog}
                  triggerClassName="btn btn--secondary"
                />
                <SystemDiagnosticsModal
                  triggerLabel={t.footer.openDiagnostics}
                  triggerClassName="btn btn--secondary"
                />
              </div>
            </div>

            <SecurityAudit
              devices={devices}
              wifiStatus={wifiStatus}
              onSelectDevice={handleOpenDeviceModal}
            />
          </div>
        </section>

        {/* SECTION 6: Scan Sessions & Local Exports */}
        <section className="section" id="history" aria-labelledby="history-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="history-h">{t.history.sessionsTitle}</h2>
              <p className="t-body muted mt-2">{t.history.sessionsDesc}</p>
            </div>

            <ScanHistory
              sessions={scanSessions}
              onRefresh={fetchScanSessions}
              loading={loadingSessions}
            />
          </div>
        </section>
      </main>

      {/* CLOSING & FOOTER (close-type + footer-columns) */}
      <footer className="footer closing" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">{t.footer.closeHeading}</h2>
              <p className="t-small muted">{t.footer.closeSub}</p>
            </div>
            <button
              type="button"
              onClick={startNetworkScan}
              disabled={isScanning}
              className="btn btn--primary btn--xl btn--wide"
            >
              <span>
                {isScanning ? t.header.scanning : t.header.scanNetwork}
              </span>
              {arrowIcon}
            </button>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <a className="nav__logo" href="#top">
                  <CyberMark size={20} />
                  <span>NodeLens</span>
                </a>
                <p className="footer__lede">{t.footer.lede}</p>
              </div>

              <div className="span-2 footer__col">
                <h3>{t.footer.colConsole}</h3>
                <ul>
                  <li>
                    <a href="#console">{t.tabs.devices}</a>
                  </li>
                  <li>
                    <a href="#telemetry">{t.nav.telemetry}</a>
                  </li>
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>{t.footer.colWireless}</h3>
                <ul>
                  <li>
                    <a href="#wifi">{t.tabs.wifi}</a>
                  </li>
                  <li>
                    <a href="#architecture">{t.architecture.statement}</a>
                  </li>
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>{t.footer.colAudit}</h3>
                <ul>
                  <li>
                    <a href="#audit">{t.tabs.security}</a>
                  </li>
                  <li>
                    <a href="#history">{t.tabs.history}</a>
                  </li>
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>{t.footer.colSystem}</h3>
                <ul>
                  <li>
                    <a href="#audit">{t.footer.openWatchdog}</a>
                  </li>
                  <li>
                    <a href="#history">{t.footer.exportCsv}</a>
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

      <DeviceDetailModal
        device={modalDevice}
        open={isDetailModalOpen}
        isAuthenticated={isAuthenticated}
        onClose={() => {
          setIsDetailModalOpen(false)
          setModalDevice(null)
        }}
        onDeviceUpdated={handleDeviceUpdated}
        onDeviceDeleted={handleDeviceDeleted}
      />
    </>
  )
}
