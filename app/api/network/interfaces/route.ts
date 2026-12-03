import { NextRequest, NextResponse } from "next/server"
import { listNetworkInterfaces } from "@/lib/network/interfaces"
import { checkReadAuth, unauthorizedResponse } from "@/lib/security/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  try {
    const interfaces = await listNetworkInterfaces()
    return NextResponse.json({ interfaces })
  } catch (err: unknown) {
    const msg =
      err instanceof Error
        ? err.message
        : "Erreur lors de l'énumération des interfaces"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
