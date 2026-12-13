import { NextRequest, NextResponse } from "next/server"
import { getDeviceByMac, updateDeviceInfo, deleteDeviceByMac } from "@/lib/db"
import { macSchema, deviceUpdateSchema } from "@/lib/security/validator"
import {
  checkAuth,
  checkReadAuth,
  unauthorizedResponse,
} from "@/lib/security/auth"

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ mac: string }> }
) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }

  const params = await props.params
  const parsedMac = macSchema.safeParse(params.mac)
  if (!parsedMac.success) {
    return NextResponse.json({ error: "Format MAC invalide" }, { status: 400 })
  }

  const device = getDeviceByMac(parsedMac.data)
  if (!device) {
    return NextResponse.json({ error: "Appareil non trouvé" }, { status: 404 })
  }

  return NextResponse.json(device)
}

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ mac: string }> }
) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour modifier un appareil"
    )
  }

  const params = await props.params
  const parsedMac = macSchema.safeParse(params.mac)
  if (!parsedMac.success) {
    return NextResponse.json({ error: "Format MAC invalide" }, { status: 400 })
  }

  try {
    const body = await req.json()
    const parsed = deviceUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides" },
        { status: 400 }
      )
    }

    const updated = updateDeviceInfo(parsedMac.data, {
      customName: parsed.data.customName,
      notes: parsed.data.notes,
      isKnown: parsed.data.isKnown,
    })

    if (!updated) {
      return NextResponse.json(
        { error: "Appareil non trouvé" },
        { status: 404 }
      )
    }

    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ mac: string }> }
) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour supprimer un appareil"
    )
  }

  const params = await props.params
  const parsedMac = macSchema.safeParse(params.mac)
  if (!parsedMac.success) {
    return NextResponse.json({ error: "Format MAC invalide" }, { status: 400 })
  }

  const deleted = deleteDeviceByMac(parsedMac.data)
  if (!deleted) {
    return NextResponse.json({ error: "Appareil non trouvé" }, { status: 404 })
  }

  return NextResponse.json({ success: true, mac: parsedMac.data })
}
