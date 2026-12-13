import { NextRequest, NextResponse } from "next/server"
import { getWifiStatus } from "@/lib/network/wifi"
import { checkReadAuth, unauthorizedResponse } from "@/lib/security/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  try {
    const status = await getWifiStatus()
    return NextResponse.json(status)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur de statut Wi-Fi"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
