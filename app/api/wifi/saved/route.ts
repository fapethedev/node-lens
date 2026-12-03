import { NextRequest, NextResponse } from "next/server"
import { getSavedConnections, forgetSavedConnection } from "@/lib/network/wifi"
import {
  checkAuth,
  checkReadAuth,
  unauthorizedResponse,
} from "@/lib/security/auth"
import { z } from "zod"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  const connections = await getSavedConnections()
  return NextResponse.json({ connections })
}

const deleteSavedSchema = z.object({
  idOrName: z.string().min(1).max(100),
})

export async function DELETE(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour supprimer un profil Wi-Fi"
    )
  }

  try {
    const body = await req.json()
    const parsed = deleteSavedSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Identifiant de connexion invalide" },
        { status: 400 }
      )
    }

    const ok = await forgetSavedConnection(parsed.data.idOrName)
    if (!ok) {
      return NextResponse.json(
        { error: "Impossible de supprimer la connexion" },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "Réseau oublié avec succès",
    })
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
