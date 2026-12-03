import { NextRequest, NextResponse } from "next/server"
import {
  setupInitialPassword,
  createAdminSession,
  shouldUseSecureCookie,
  SESSION_COOKIE_NAME,
} from "@/lib/security/auth"
import { setupPasswordSchema } from "@/lib/security/validator"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"

export async function POST(req: NextRequest) {
  const clientKey = getClientKey(req)
  const limiter = rateLimit(`auth_setup_${clientKey}`, 5, 60_000)

  if (!limiter.success) {
    return NextResponse.json(
      { error: "Trop de tentatives. Veuillez patienter une minute." },
      { status: 429 }
    )
  }

  try {
    const body = await req.json()
    const parsed = setupPasswordSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Mot de passe invalide" },
        { status: 400 }
      )
    }

    const result = setupInitialPassword(parsed.data.password)
    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Configuration déjà effectuée" },
        { status: 409 }
      )
    }

    const token = await createAdminSession()
    const response = NextResponse.json({
      success: true,
      message: "Mot de passe administrateur configuré avec succès",
    })

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: shouldUseSecureCookie(req),
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch {
    return NextResponse.json(
      { error: "Erreur serveur lors de la configuration initiale" },
      { status: 500 }
    )
  }
}
