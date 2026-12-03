import { NextRequest, NextResponse } from "next/server"
import { scanPorts } from "@/lib/network/port-scanner"
import { inferDeviceCategory } from "@/lib/network/device-category"
import { savePortScanResults, getAllDevices, updateDeviceInfo } from "@/lib/db"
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

    const { ip, profile, ports, grabBanners } = parsed.data
    const openPorts = await scanPorts(ip, {
      profile,
      targetPorts: ports,
      grabBanners,
    })

    const all = getAllDevices()
    const matched = all.find((d) => d.ip === ip)
    let newlyOpenedPorts: number[] = []

    if (matched) {
      const saved = savePortScanResults(
        matched.mac,
        openPorts.map((p) => ({
          port: p.port,
          service: p.service,
          banner: p.banner || null,
        }))
      )
      newlyOpenedPorts = saved.newlyOpenedPorts

      const updatedCategory = inferDeviceCategory({
        vendor: matched.vendor,
        hostname: matched.hostname,
        openPorts: openPorts.map((p) => p.port),
      })
      if (
        updatedCategory !== "unknown" &&
        updatedCategory !== matched.device_type
      ) {
        updateDeviceInfo(matched.mac, { deviceType: updatedCategory })
      }
    }

    return NextResponse.json({
      ip,
      mac: matched?.mac || null,
      profile,
      openPorts,
      newlyOpenedPorts,
      count: openPorts.length,
    })
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Erreur lors du scan de ports"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
