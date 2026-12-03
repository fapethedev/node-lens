import { NextRequest, NextResponse } from "next/server"
import { disconnectWifi } from "@/lib/network/wifi"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour déconnecter le réseau"
    )
  }

  const result = await disconnectWifi()
  if (!result.success) {
    return NextResponse.json({ error: result.message }, { status: 400 })
  }
  return NextResponse.json(result)
}
