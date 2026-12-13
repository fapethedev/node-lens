"use client"

import { ScanHistory } from "@/components/dashboard/scan-history"
import { useAdmin } from "@/components/admin/admin-context"
import { useI18n } from "@/lib/i18n/context"

export default function AdminHistoryPage() {
  const { t } = useI18n()
  const { scanSessions, loadingSessions, fetchScanSessions } = useAdmin()

  return (
    <section className="section" id="history" aria-labelledby="history-h">
      <div className="wrap">
        <div className="section-head">
          <span className="font-mono text-xs tracking-widest text-[#b11226] uppercase">
            {t.admin.historyPageTitle}
          </span>
          <h1 id="history-h" className="t-h2 mt-1">
            {t.history.sessionsTitle}
          </h1>
          <p className="t-body muted mt-2">{t.history.sessionsDesc}</p>
        </div>

        <ScanHistory
          sessions={scanSessions}
          onRefresh={() => void fetchScanSessions()}
          loading={loadingSessions}
        />
      </div>
    </section>
  )
}
