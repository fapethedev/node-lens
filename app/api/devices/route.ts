import { NextResponse } from "next/server"
import { getAllDevices } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const devices = getAllDevices()
    return NextResponse.json({ devices, count: devices.length })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur de base de données"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
