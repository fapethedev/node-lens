"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { DeviceRecord } from "@/lib/db"
import { DeviceCategoryIcon } from "@/components/dashboard/device-category-icon"
import { HostInspectorPane } from "@/components/dashboard/host-inspector-pane"
import { useI18n } from "@/lib/i18n/context"

interface DeviceDetailModalProps {
  device: DeviceRecord | null
  open: boolean
  isAuthenticated?: boolean
  onClose: () => void
  onDeviceUpdated: (updated: DeviceRecord) => void
  onDeviceDeleted?: (mac: string) => void
}

export function DeviceDetailModal({
  device,
  open,
  isAuthenticated = false,
  onClose,
  onDeviceUpdated,
  onDeviceDeleted,
}: DeviceDetailModalProps) {
  const { t } = useI18n()

  if (!device) return null

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-[rgba(239,239,239,0.18)] bg-[#0d0e11] text-[#efefef] sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle className="flex items-center gap-2 font-sans text-base font-medium text-[#efefef]">
              <DeviceCategoryIcon category={device.device_type} />
              <span>{device.custom_name || device.hostname || device.ip}</span>
            </DialogTitle>
            <div className="flex items-center gap-1.5">
              {device.device_type && device.device_type !== "unknown" && (
                <span className="nl-status-pill">{device.device_type}</span>
              )}
              <span
                className={`nl-status-pill ${
                  device.is_known
                    ? "nl-status-pill--ok"
                    : "nl-status-pill--crit"
                }`}
              >
                {device.is_known
                  ? t.detail.trustBadgeApproved
                  : t.detail.trustBadgeUnknown}
              </span>
            </div>
          </div>
          <DialogDescription className="font-mono text-xs text-[#98989e]">
            MAC: {device.mac} · {device.vendor || t.common.genericVendor}
          </DialogDescription>
        </DialogHeader>

        <HostInspectorPane
          device={device}
          isAuthenticated={isAuthenticated}
          onDeviceUpdated={onDeviceUpdated}
          onDeviceDeleted={onDeviceDeleted}
          onRequestClose={onClose}
        />

        <DialogFooter className="border-t border-[rgba(239,239,239,0.12)] pt-3">
          <button type="button" onClick={onClose} className="nl-filter-chip">
            {t.common.close}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
