import { NextRequest, NextResponse } from "next/server"
import { getAllDevices, getScanSessions } from "@/lib/db"
import { getWifiStatus } from "@/lib/network/wifi"
import {
  exportDevicesAsCsv,
  exportDevicesAsJson,
  exportAuditAsMarkdown,
} from "@/lib/export/reports"
import { checkReadAuth, unauthorizedResponse } from "@/lib/security/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  const { searchParams } = new URL(req.url)
  const format = (searchParams.get("format") || "json").toLowerCase()

  const devices = getAllDevices()
  const wifiStatus = await getWifiStatus()
  const stamp = new Date().toISOString().slice(0, 10)

  if (format === "csv") {
    const csv = exportDevicesAsCsv(devices)
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="nodelens-devices-${stamp}.csv"`,
      },
    })
  }

  if (format === "md" || format === "markdown") {
    const sessions = getScanSessions(20)
    const md = exportAuditAsMarkdown(devices, wifiStatus, sessions)
    return new NextResponse(md, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="nodelens-audit-${stamp}.md"`,
      },
    })
  }

  const json = exportDevicesAsJson(devices, wifiStatus)
  return new NextResponse(json, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nodelens-inventory-${stamp}.json"`,
    },
  })
}
