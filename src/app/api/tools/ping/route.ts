import { NextRequest, NextResponse } from "next/server"
import { runPingTest } from "@/lib/network/tools"
import { pingTestSchema } from "@/lib/security/validator"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour exécuter un test Ping"
    )
  }

  const limiter = rateLimit(`ping_test_${getClientKey(req)}`, 15, 60_000)
  if (!limiter.success) {
    return NextResponse.json(
      { error: "Trop de tests Ping demandés. Veuillez patienter." },
      { status: 429 }
    )
  }

  try {
    const body = await req.json()
    const parsed = pingTestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Adresse IP invalide" },
        { status: 400 }
      )
    }

    const result = await runPingTest(parsed.data.ip, parsed.data.count)
    return NextResponse.json(result)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur lors du test Ping"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
