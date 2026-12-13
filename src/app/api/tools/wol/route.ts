import { NextRequest, NextResponse } from "next/server"
import { sendWakeOnLan } from "@/lib/network/tools"
import { wolRequestSchema } from "@/lib/security/validator"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour envoyer un paquet Wake-on-LAN"
    )
  }

  const limiter = rateLimit(`wol_${getClientKey(req)}`, 10, 60_000)
  if (!limiter.success) {
    return NextResponse.json(
      { error: "Trop de requêtes Wake-on-LAN. Veuillez patienter." },
      { status: 429 }
    )
  }

  try {
    const body = await req.json()
    const parsed = wolRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Paramètres WoL invalides",
        },
        { status: 400 }
      )
    }

    const result = await sendWakeOnLan(parsed.data.mac, parsed.data.broadcastIp)
    return NextResponse.json({
      success: true,
      ...result,
      message: `Magic Packet envoyé à ${result.mac} via ${result.broadcastIp}`,
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Échec d'envoi Wake-on-LAN"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
