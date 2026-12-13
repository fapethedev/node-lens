import { NextRequest, NextResponse } from "next/server"
import {
  getAuthStatus,
  createAdminSession,
  verifyAdminPassword,
  needsPasswordSetup,
  shouldUseSecureCookie,
  SESSION_COOKIE_NAME,
} from "@/lib/security/auth"
import { loginSchema } from "@/lib/security/validator"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const status = await getAuthStatus(req)
  return NextResponse.json(status)
}

export async function POST(req: NextRequest) {
  const clientKey = getClientKey(req)
  const limiter = rateLimit(`auth_login_${clientKey}`, 5, 60_000)

  if (!limiter.success) {
    return NextResponse.json(
      { error: "Trop de tentatives. Veuillez patienter une minute." },
      { status: 429 }
    )
  }

  if (needsPasswordSetup()) {
    return NextResponse.json(
      {
        error: "Configuration initiale du mot de passe administrateur requise.",
        needsSetup: true,
      },
      { status: 409 }
    )
  }

  try {
    const body = await req.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides" },
        { status: 400 }
      )
    }

    const isValid = verifyAdminPassword(parsed.data.password)
    if (!isValid) {
      return NextResponse.json(
        { error: "Mot de passe d'administration incorrect" },
        { status: 401 }
      )
    }

    const token = await createAdminSession()
    const response = NextResponse.json({
      success: true,
      message: "Authentification réussie",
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
      { error: "Erreur serveur lors de l'authentification" },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  const response = NextResponse.json({
    success: true,
    message: "Déconnexion réussie",
  })
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: shouldUseSecureCookie(req),
    sameSite: "strict",
    expires: new Date(0),
    path: "/",
  })
  return response
}
