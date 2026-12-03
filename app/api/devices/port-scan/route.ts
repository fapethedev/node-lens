import { NextRequest, NextResponse } from "next/server"
import { scanPorts } from "@/lib/network/port-scanner"
import { savePortScanResults, getAllDevices } from "@/lib/db"
import { portScanRequestSchema } from "@/lib/security/validator"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour lancer un scan de ports"
    )
  }

  const clientKey = getClientKey(req)
  const limiter = rateLimit(`port_scan_${clientKey}`, 10, 60_000)

  if (!limiter.success) {
    return NextResponse.json(
      {
        error:
          "Limite de scans de ports atteinte. Veuillez patienter une minute.",
      },
      { status: 429 }
    )
  }

  try {
    const body = await req.json()
    const parsed = portScanRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Paramètres invalides" },
        { status: 400 }
      )
    }

    const { ip, ports } = parsed.data
    const openPorts = await scanPorts(ip, ports)

    const all = getAllDevices()
    const matched = all.find((d) => d.ip === ip)
    if (matched) {
      savePortScanResults(
        matched.mac,
        openPorts.map((p) => ({ port: p.port, service: p.service }))
      )
    }

    return NextResponse.json({
      ip,
      mac: matched?.mac || null,
      openPorts,
      count: openPorts.length,
    })
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Erreur lors du scan de ports"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
