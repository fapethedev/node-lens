import { NextRequest, NextResponse } from "next/server"
import { connectWifi } from "@/lib/network/wifi"
import { wifiConnectSchema } from "@/lib/security/validator"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour modifier les connexions réseau"
    )
  }

  const clientKey = getClientKey(req)
  const limiter = rateLimit(`wifi_connect_${clientKey}`, 5, 60_000)
  if (!limiter.success) {
    return NextResponse.json(
      { error: "Trop de tentatives de connexion Wi-Fi. Veuillez patienter." },
      { status: 429 }
    )
  }

  try {
    const body = await req.json()
    const parsed = wifiConnectSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Paramètres de connexion invalides",
        },
        { status: 400 }
      )
    }

    const { ssid, password, hidden, bssid, useSaved } = parsed.data
    const result = await connectWifi(ssid, password, {
      hidden,
      bssid,
      useSaved,
    })

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, message: result.message })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur inattendue"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
