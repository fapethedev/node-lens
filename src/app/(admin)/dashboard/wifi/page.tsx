"use client"

import { WifiManager } from "@/components/dashboard/wifi-manager"
import { useAdmin } from "@/components/admin/admin-context"
import { useI18n } from "@/lib/i18n/context"

export default function AdminWifiPage() {
  const { t } = useI18n()
  const { wifiStatus, isAuthenticated, fetchWifiStatus, startNetworkScan } =
    useAdmin()

  return (
    <section className="section bg-halo" id="wifi" aria-labelledby="wifi-h">
      <div className="wrap">
        <div className="section-head">
          <span className="font-mono text-xs tracking-widest text-[#b11226] uppercase">
            {t.admin.workspaceBadge}
          </span>
          <h1 id="wifi-h" className="t-h2 mt-1">
            {t.wifi.title}
          </h1>
          <p className="t-body muted mt-2">{t.wifi.subtitle}</p>
        </div>

        <WifiManager
          status={wifiStatus}
          isAuthenticated={isAuthenticated}
          onStatusChange={() => {
            void fetchWifiStatus()
            void startNetworkScan()
          }}
        />
      </div>
    </section>
  )
}
