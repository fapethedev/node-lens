import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"])

function getExpectedHost(request: NextRequest): string {
  if (process.env.TRUST_PROXY === "true") {
    const forwardedHost = request.headers.get("x-forwarded-host")
    if (forwardedHost) {
      return forwardedHost.split(",")[0]?.trim().toLowerCase() || ""
    }
  }
  return (request.headers.get("host") || "").trim().toLowerCase()
}

export function proxy(request: NextRequest) {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return NextResponse.next()
  }

  const secFetchSite = request.headers.get("sec-fetch-site")
  if (secFetchSite === "cross-site") {
    return NextResponse.json(
      { error: "Requête cross-site bloquée (protection CSRF)" },
      { status: 403 }
    )
  }

  const origin = request.headers.get("origin")
  if (origin) {
    const expectedHost = getExpectedHost(request)
    try {
      const originHost = new URL(origin).host.toLowerCase()
      if (expectedHost && originHost !== expectedHost) {
        return NextResponse.json(
          { error: "Origine non autorisée (protection CSRF)" },
          { status: 403 }
        )
      }
    } catch {
      return NextResponse.json(
        { error: "En-tête Origin invalide" },
        { status: 403 }
      )
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: "/api/:path*",
}
