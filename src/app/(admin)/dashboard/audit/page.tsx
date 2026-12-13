"use client"

import { SecurityAudit } from "@/components/dashboard/security-audit"
import { SystemDiagnosticsModal } from "@/components/dashboard/system-diagnostics"
import { WatchdogModal } from "@/components/dashboard/watchdog-modal"
import { useAdmin } from "@/components/admin/admin-context"
import { useI18n } from "@/lib/i18n/context"

export default function AdminAuditPage() {
  const { t } = useI18n()
  const {
    devices,
    wifiStatus,
    watchdogStatus,
    isAuthenticated,
    fetchWatchdogStatus,
    fetchDevices,
    openDeviceModal,
  } = useAdmin()

  return (
    <section
      className="section ground-inverse"
      id="audit"
      aria-labelledby="audit-h"
    >
      <div className="wrap">
        <div className="section-head flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs tracking-widest text-[#b11226] uppercase">
              {t.admin.auditPageTitle}
            </span>
            <h1 id="audit-h" className="t-h2 mt-1">
              {t.audit.riskEvalTitle}
            </h1>
            <p className="t-body muted mt-2">{t.audit.riskEvalDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WatchdogModal
              status={watchdogStatus}
              isAuthenticated={isAuthenticated}
              onRefresh={() => void fetchWatchdogStatus()}
              onDevicesNeedRefresh={() => void fetchDevices()}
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
          onSelectDevice={openDeviceModal}
        />
      </div>
    </section>
  )
}
