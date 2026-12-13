"use client"

import Link from "next/link"
import { CyberMark } from "@/components/cyber-mark"
import { DeviceDetailModal } from "@/components/dashboard/device-detail-modal"
import { AdminHeader } from "@/components/admin/admin-header"
import { useAdmin } from "@/components/admin/admin-context"
import { useI18n } from "@/lib/i18n/context"

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const {
    modalDevice,
    isDetailModalOpen,
    isAuthenticated,
    closeDeviceModal,
    handleDeviceUpdated,
    handleDeviceDeleted,
  } = useAdmin()

  return (
    <>
      <AdminHeader />
      <main id="admin-content" className="nl-admin-main">
        {children}
      </main>
      <footer className="border-t border-[rgba(239,239,239,0.1)] bg-[#0a0a0a] py-6">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-[#98989e]">
          <div className="flex items-center gap-3">
            <CyberMark size={16} />
            <span>{t.admin.footerNote}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" className="hover:text-[#efefef]">
              {t.nav.backToSite}
            </Link>
            <Link href="/features" className="hover:text-[#efefef]">
              {t.nav.features}
            </Link>
            <Link href="/security" className="hover:text-[#efefef]">
              {t.nav.security}
            </Link>
          </div>
        </div>
      </footer>

      <DeviceDetailModal
        device={modalDevice}
        open={isDetailModalOpen}
        isAuthenticated={isAuthenticated}
        onClose={closeDeviceModal}
        onDeviceUpdated={handleDeviceUpdated}
        onDeviceDeleted={handleDeviceDeleted}
      />
    </>
  )
}
