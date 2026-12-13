"use client"

import * as React from "react"
import { FileJson, FileSpreadsheet, FileText, RefreshCw } from "lucide-react"
import type { ScanSessionRecord } from "@/lib/db"
import { useI18n } from "@/lib/i18n/context"

interface ScanHistoryProps {
  sessions: ScanSessionRecord[]
  onRefresh: () => void
  loading?: boolean
}

export function ScanHistory({
  sessions,
  onRefresh,
  loading = false,
}: ScanHistoryProps) {
  const { t } = useI18n()

  const triggerDownload = async (format: "json" | "csv" | "md") => {
    const res = await fetch(`/api/export?format=${format}`)
    if (!res.ok) return
    const blob = await res.blob()
    const ext = format === "md" ? "md" : format
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `nodelens-report-${new Date().toISOString().slice(0, 10)}.${ext}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Export Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[rgba(239,239,239,0.14)] bg-[#14151a] p-5">
        <div>
          <h3 className="font-sans text-base font-medium text-[#efefef]">
            {t.history.exportTitle}
          </h3>
          <p className="mt-1 font-mono text-xs text-[#98989e]">
            {t.history.exportDesc}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => triggerDownload("csv")}
            className="btn btn--secondary"
          >
            <FileSpreadsheet
              className="size-4 text-emerald-400"
              aria-hidden="true"
            />
            <span>{t.history.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => triggerDownload("json")}
            className="btn btn--secondary"
          >
            <FileJson className="size-4 text-amber-400" aria-hidden="true" />
            <span>{t.history.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={() => triggerDownload("md")}
            className="btn btn--secondary"
          >
            <FileText className="size-4 text-[#b11226]" aria-hidden="true" />
            <span>{t.history.exportMd}</span>
          </button>
        </div>
      </div>

      {/* Sessions Ledger Table */}
      <div className="border border-[rgba(239,239,239,0.14)] bg-[#0e0e11]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(239,239,239,0.1)] bg-[#14151a] px-5 py-3">
          <div>
            <h3 className="font-sans text-base font-medium text-[#efefef]">
              {t.history.sessionsTitle}
            </h3>
            <p className="font-mono text-xs text-[#98989e]">
              {t.history.sessionsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="nl-filter-chip"
          >
            <RefreshCw
              className={`size-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{t.common.refresh}</span>
          </button>
        </div>

        {sessions.length === 0 ? (
          <div className="p-8 text-center font-mono text-xs text-[#98989e]">
            {t.history.emptySessions}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="nl-ledger-table">
              <thead>
                <tr>
                  <th>{t.history.colStart}</th>
                  <th>{t.history.colIfaceCidr}</th>
                  <th>{t.history.colDuration}</th>
                  <th>{t.history.colDevices}</th>
                  <th>{t.history.colNew}</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 12).map((session) => {
                  const started = new Date(session.started_at).getTime()
                  const ended = session.completed_at
                    ? new Date(session.completed_at).getTime()
                    : started
                  const durationSec = Math.max(
                    0,
                    Math.round((ended - started) / 1000)
                  )
                  return (
                    <tr key={session.id}>
                      <td className="tabular-nums">
                        {new Date(session.started_at).toLocaleString()}
                      </td>
                      <td>
                        <span className="nl-status-pill">
                          {session.interface || "auto"} · {session.cidr || "-"}
                        </span>
                      </td>
                      <td className="text-[#98989e] tabular-nums">
                        {durationSec}s
                      </td>
                      <td className="font-medium text-[#efefef] tabular-nums">
                        {session.devices_count}
                      </td>
                      <td>
                        <span
                          className={`nl-status-pill ${
                            session.new_devices_count > 0
                              ? "nl-status-pill--warn"
                              : ""
                          }`}
                        >
                          +{session.new_devices_count}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
