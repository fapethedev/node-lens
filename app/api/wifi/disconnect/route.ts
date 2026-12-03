import { NextResponse } from "next/server"
import { disconnectWifi } from "@/lib/network/wifi"
import { checkAuth } from "@/lib/security/auth"

export async function POST() {
  const isAuth = await checkAuth()
  if (!isAuth) {
    return NextResponse.json(
      { error: "Authentification requise pour déconnecter le réseau" },
      { status: 401 }
    )
  }

  const result = await disconnectWifi()
  if (!result.success) {
    return NextResponse.json({ error: result.message }, { status: 400 })
  }
  return NextResponse.json(result)
}
