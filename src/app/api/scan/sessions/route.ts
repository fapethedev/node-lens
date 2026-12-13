import { NextRequest, NextResponse } from "next/server"
import { getScanSessions } from "@/lib/db"
import { checkReadAuth, unauthorizedResponse } from "@/lib/security/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  try {
    const sessions = getScanSessions(50)
    return NextResponse.json({ sessions })
  } catch (err: unknown) {
    const msg =
      err instanceof Error
        ? err.message
        : "Erreur lors de la lecture de l'historique"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
