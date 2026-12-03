import { cookies } from "next/headers"
import crypto from "node:crypto"

const SESSION_COOKIE_NAME = "nodelens_session"
const DEFAULT_SECRET = "nodelens-secure-session-key-cyber-2026"
const SESSION_SECRET = process.env.SESSION_SECRET || DEFAULT_SECRET
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123"

interface SessionPayload {
  role: "admin"
  createdAt: number
  expiresAt: number
}

function signPayload(payload: SessionPayload): string {
  const jsonStr = JSON.stringify(payload)
  const base64Payload = Buffer.from(jsonStr).toString("base64url")
  const hmac = crypto.createHmac("sha256", SESSION_SECRET)
  hmac.update(base64Payload)
  const signature = hmac.digest("base64url")
  return `${base64Payload}.${signature}`
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token) return false
  const parts = token.split(".")
  if (parts.length !== 2) return false

  const [base64Payload, signature] = parts
  const hmac = crypto.createHmac("sha256", SESSION_SECRET)
  hmac.update(base64Payload)
  const expectedSig = hmac.digest("base64url")

  // Constant time comparison to prevent timing attacks
  if (
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))
  ) {
    return false
  }

  try {
    const payload = JSON.parse(
      Buffer.from(base64Payload, "base64url").toString("utf-8")
    ) as SessionPayload
    if (!payload.expiresAt || payload.expiresAt < Date.now()) {
      return false
    }
    return payload.role === "admin"
  } catch {
    return false
  }
}

export async function checkAuth(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  return verifySessionToken(token)
}

export async function createAdminSession(): Promise<string> {
  const payload: SessionPayload = {
    role: "admin",
    createdAt: Date.now(),
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  }
  return signPayload(payload)
}

export function verifyAdminPassword(password: string): boolean {
  // Constant time check
  const buffA = Buffer.from(password)
  const buffB = Buffer.from(ADMIN_PASSWORD)
  if (buffA.length !== buffB.length) {
    // Prevent quick length rejection timing leak
    crypto.timingSafeEqual(buffA, buffA)
    return false
  }
  return crypto.timingSafeEqual(buffA, buffB)
}

export { SESSION_COOKIE_NAME }
