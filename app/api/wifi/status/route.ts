import { NextResponse } from "next/server"
import { getWifiStatus } from "@/lib/network/wifi"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const status = await getWifiStatus()
    return NextResponse.json(status)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur de statut Wi-Fi"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
