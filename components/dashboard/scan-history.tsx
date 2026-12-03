"use client"

import * as React from "react"
import {
  History,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ScanSessionRecord } from "@/lib/db"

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
      {/* Export Reports Card */}
      <Card className="border-primary/20 bg-card/60">
        <CardHeader className="border-b border-border/40 pb-3">
          <CardTitle className="flex items-center gap-2 font-heading text-base text-foreground">
            <Download className="size-4 text-primary" />
            Exportation de l&apos;Inventaire & Rapports d&apos;Audit
          </CardTitle>
          <CardDescription className="text-xs">
            Générez un export local complet de vos équipements, ports ouverts et
            contrôles de sécurité.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => triggerDownload("csv")}
            className="gap-2 border-primary/30 text-xs hover:border-primary"
          >
            <FileSpreadsheet className="size-4 text-emerald-500" />
            Exporter CSV (Tableur)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => triggerDownload("json")}
            className="gap-2 border-primary/30 text-xs hover:border-primary"
          >
            <FileJson className="size-4 text-amber-500" />
            Exporter JSON (Brut)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => triggerDownload("md")}
            className="gap-2 border-primary/30 text-xs hover:border-primary"
          >
            <FileText className="size-4 text-primary" />
            Rapport Markdown (.md)
          </Button>
        </CardContent>
      </Card>

      {/* Scan Sessions History */}
      <Card className="border-border/70 bg-card">
        <CardHeader className="border-b border-border/40 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 font-heading text-base text-foreground">
                <History className="size-4 text-primary" />
                Historique des Sessions de Scan ({sessions.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Journal chronologique des découvertes réseau persisté dans
                SQLite
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="xs"
              onClick={onRefresh}
              disabled={loading}
              className="gap-1.5 text-xs"
            >
              <RefreshCw
                className={`size-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {sessions.length > 0 ? (
            <div className="overflow-x-auto border border-border/60">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="border-border/60 hover:bg-transparent">
                    <TableHead className="font-mono text-[11px] uppercase">
                      Date de début
                    </TableHead>
                    <TableHead className="font-mono text-[11px] uppercase">
                      Interface / CIDR
                    </TableHead>
                    <TableHead className="font-mono text-[11px] uppercase">
                      Durée
                    </TableHead>
                    <TableHead className="font-mono text-[11px] uppercase">
                      Appareils
                    </TableHead>
                    <TableHead className="font-mono text-[11px] uppercase">
                      Nouveaux
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((s) => {
                    const durationSec =
                      s.completed_at && s.started_at
                        ? Math.max(
                            0,
                            Math.round(
                              (new Date(s.completed_at).getTime() -
                                new Date(s.started_at).getTime()) /
                                1000
                            )
                          )
                        : null
                    return (
                      <TableRow key={s.id} className="font-mono text-xs">
                        <TableCell>
                          {new Date(s.started_at).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold text-foreground">
                            {s.interface || "N/A"}
                          </span>
                          {s.cidr && (
                            <span className="ml-1.5 text-muted-foreground">
                              ({s.cidr})
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {durationSec !== null ? `${durationSec}s` : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[10px]">
                            {s.devices_count}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {s.new_devices_count > 0 ? (
                            <Badge
                              variant="destructive"
                              className="text-[10px]"
                            >
                              +{s.new_devices_count}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-muted-foreground italic">
              Aucune session de scan enregistrée pour l&apos;instant.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
