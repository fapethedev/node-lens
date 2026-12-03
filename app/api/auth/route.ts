import { NextRequest, NextResponse } from "next/server"
import {
  checkAuth,
  createAdminSession,
  verifyAdminPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/security/auth"
import { loginSchema } from "@/lib/security/validator"
import { rateLimit } from "@/lib/security/rate-limiter"

export async function GET() {
  const isAuth = await checkAuth()
  return NextResponse.json({ authenticated: isAuth })
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1"
  const limiter = rateLimit(`auth_login_${ip}`, 5, 60_000)

  if (!limiter.success) {
    return NextResponse.json(
      { error: "Trop de tentatives. Veuillez patienter une minute." },
      { status: 429 }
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
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 jours
    })

    return response
  } catch {
    return NextResponse.json(
      { error: "Erreur serveur lors de l'authentification" },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  const response = NextResponse.json({
    success: true,
    message: "Déconnexion réussie",
  })
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    expires: new Date(0),
    path: "/",
  })
  return response
}
