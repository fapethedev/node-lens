import { NextRequest, NextResponse } from "next/server"
import { scanWifiNetworks } from "@/lib/network/wifi"
import { rateLimit } from "@/lib/security/rate-limiter"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1"
  const limiter = rateLimit(`wifi_scan_${ip}`, 15, 60_000)

  if (!limiter.success) {
    return NextResponse.json(
      {
        error:
          "Scan Wi-Fi trop fréquent. Veuillez patienter quelques secondes.",
      },
      { status: 429 }
    )
  }

  const { searchParams } = new URL(req.url)
  const rescan = searchParams.get("rescan") !== "false"

  try {
    const networks = await scanWifiNetworks(rescan)
    return NextResponse.json({ networks, count: networks.length })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur lors du scan Wi-Fi"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
