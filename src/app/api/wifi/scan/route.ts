import { NextRequest, NextResponse } from "next/server"
import { scanWifiNetworks } from "@/lib/network/wifi"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"
import {
  checkAuth,
  checkReadAuth,
  unauthorizedResponse,
} from "@/lib/security/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const rescan = searchParams.get("rescan") !== "false"

  const authorized = rescan ? await checkAuth(req) : await checkReadAuth(req)
  if (!authorized) {
    return unauthorizedResponse(
      "Authentification requise pour lancer un scan Wi-Fi actif"
    )
  }

  const clientKey = getClientKey(req)
  const limiter = rateLimit(`wifi_scan_${clientKey}`, 15, 60_000)

  if (!limiter.success) {
    return NextResponse.json(
      {
        error:
          "Scan Wi-Fi trop fréquent. Veuillez patienter quelques secondes.",
      },
      { status: 429 }
    )
  }

  try {
    const networks = await scanWifiNetworks(rescan)
    return NextResponse.json({ networks, count: networks.length })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur lors du scan Wi-Fi"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
