import { NextRequest, NextResponse } from "next/server"
import { getSystemDiagnostics } from "@/lib/system/binaries"
import { checkReadAuth, unauthorizedResponse } from "@/lib/security/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  try {
    const diagnostics = await getSystemDiagnostics()
    return NextResponse.json(diagnostics)
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Erreur lors du diagnostic système"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
