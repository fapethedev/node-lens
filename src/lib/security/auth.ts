import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const SESSION_COOKIE_NAME = "nodelens_session"
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

interface AuthFileConfig {
  version: 1
  sessionSecret: string
  passwordHash?: string
  createdAt: string
  updatedAt: string
}

interface SessionPayload {
  role: "admin"
  createdAt: number
  expiresAt: number
}

export interface AuthStatusResult {
  authenticated: boolean
  mode: "session" | "local_no_auth" | "unauthenticated"
  needsSetup: boolean
  localNoAuthActive: boolean
}

const configCache = new Map<string, AuthFileConfig>()

export function getDataDir(): string {
  return process.env.NODELENS_DATA_DIR || path.join(process.cwd(), "data")
}

function getAuthFilePath(): string {
  return path.join(getDataDir(), "auth.json")
}

function ensureDataDirExists(): void {
  const dir = getDataDir()
  if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ dir, {
      recursive: true,
      mode: 0o700,
    })
  }
}

function readOrCreateAuthFile(): AuthFileConfig {
  const filePath = getAuthFilePath()
  const cached = configCache.get(filePath)
  if (cached && fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
    return cached
  }

  ensureDataDirExists()

  if (fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
    try {
      const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf-8")
      const parsed = JSON.parse(raw) as AuthFileConfig
      if (parsed.sessionSecret && parsed.sessionSecret.length >= 16) {
        configCache.set(filePath, parsed)
        return parsed
      }
    } catch {
      // Regenerate corrupted auth config cleanly
    }
  }

  const now = new Date().toISOString()
  const fresh: AuthFileConfig = {
    version: 1,
    sessionSecret: crypto.randomBytes(32).toString("base64url"),
    createdAt: now,
    updatedAt: now,
  }

  fs.writeFileSync(filePath, JSON.stringify(fresh, null, 2), { mode: 0o600 })
  configCache.set(filePath, fresh)
  return fresh
}

function writeAuthFile(config: AuthFileConfig): void {
  const filePath = getAuthFilePath()
  ensureDataDirExists()
  config.updatedAt = new Date().toISOString()
  fs.writeFileSync(filePath, JSON.stringify(config, null, 2), { mode: 0o600 })
  configCache.set(filePath, config)
}

/**
 * Clear in-memory auth cache (used in tests).
 */
export function resetAuthCache(): void {
  configCache.clear()
}

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim()
  if (envSecret && envSecret.length >= 16) {
    return envSecret
  }
  return readOrCreateAuthFile().sessionSecret
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex")
  const derived = crypto.scryptSync(password, salt, 64).toString("hex")
  return `scrypt$${salt}$${derived}`
}

export function verifyScryptPassword(
  password: string,
  storedHash: string
): boolean {
  const parts = storedHash.split("$")
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false
  }
  const [, salt, expectedHex] = parts
  if (!salt || !expectedHex) {
    return false
  }

  try {
    const derived = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(expectedHex, "hex")
    if (derived.length !== expected.length) {
      return false
    }
    return crypto.timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

function constantTimeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest()
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest()
  return crypto.timingSafeEqual(digestA, digestB)
}

export function needsPasswordSetup(): boolean {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0) {
    return false
  }
  const cfg = readOrCreateAuthFile()
  return !cfg.passwordHash
}

export function setupInitialPassword(password: string): {
  success: boolean
  error?: string
} {
  if (!needsPasswordSetup()) {
    return {
      success: false,
      error: "Le mot de passe administrateur est déjà configuré",
    }
  }

  const cfg = readOrCreateAuthFile()
  cfg.passwordHash = hashPassword(password)
  writeAuthFile(cfg)
  return { success: true }
}

export function verifyAdminPassword(password: string): boolean {
  const envPassword = process.env.ADMIN_PASSWORD
  if (envPassword && envPassword.length > 0) {
    return constantTimeCompareStrings(password, envPassword)
  }

  const cfg = readOrCreateAuthFile()
  if (!cfg.passwordHash) {
    return false
  }
  return verifyScryptPassword(password, cfg.passwordHash)
}

function signPayload(payload: SessionPayload): string {
  const base64Payload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  )
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(base64Payload)
    .digest("base64url")
  return `${base64Payload}.${signature}`
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token) return false
  const parts = token.split(".")
  if (parts.length !== 2) return false

  const [base64Payload, signature] = parts
  if (!base64Payload || !signature) return false

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(base64Payload)
    .digest("base64url")

  const sigBuf = Buffer.from(signature, "utf8")
  const expBuf = Buffer.from(expectedSig, "utf8")

  if (sigBuf.length !== expBuf.length) {
    return false
  }
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false
  }

  try {
    const payload = JSON.parse(
      Buffer.from(base64Payload, "base64url").toString("utf8")
    ) as SessionPayload
    if (!payload.expiresAt || payload.expiresAt < Date.now()) {
      return false
    }
    return payload.role === "admin"
  } catch {
    return false
  }
}

export async function createAdminSession(): Promise<string> {
  const payload: SessionPayload = {
    role: "admin",
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  }
  return signPayload(payload)
}

function isLoopbackIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase()
  return (
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "::ffff:127.0.0.1"
  )
}

function extractHostWithoutPort(hostHeader: string): string {
  const trimmed = hostHeader.trim().toLowerCase()
  if (trimmed.startsWith("[")) {
    const endIdx = trimmed.indexOf("]")
    return endIdx !== -1 ? trimmed.slice(0, endIdx + 1) : trimmed
  }
  return trimmed.split(":")[0] || ""
}

/**
 * Only treat LOCAL_NO_AUTH=true as active when request clearly originates from loopback.
 */
export function isLoopbackRequest(req?: Request | NextRequest): boolean {
  if (process.env.LOCAL_NO_AUTH !== "true" || !req) {
    return false
  }

  const forwardedFor = req.headers.get("x-forwarded-for")
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]
    if (!first || !isLoopbackIp(first)) return false
  }

  const realIp = req.headers.get("x-real-ip")
  if (realIp && !isLoopbackIp(realIp)) {
    return false
  }

  const forwardedHost = req.headers.get("x-forwarded-host")
  if (forwardedHost) {
    const fHost = extractHostWithoutPort(forwardedHost)
    if (fHost !== "localhost" && fHost !== "127.0.0.1" && fHost !== "[::1]") {
      return false
    }
  }

  const nextReq = req as NextRequest & { ip?: string }
  if (nextReq.ip && !isLoopbackIp(nextReq.ip)) {
    return false
  }

  const hostHeader = req.headers.get("host") || ""
  const host = extractHostWithoutPort(hostHeader)
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
}

export function shouldUseSecureCookie(req: NextRequest): boolean {
  if (process.env.FORCE_SECURE_COOKIE === "true") {
    return true
  }
  if (req.headers.get("x-forwarded-proto") === "https") {
    return true
  }
  return req.nextUrl.protocol === "https:"
}

export async function getAuthStatus(
  req?: Request | NextRequest
): Promise<AuthStatusResult> {
  const setupNeeded = needsPasswordSetup()

  // Prefer reading cookie directly from Request header when available, fallback to Next cookies()
  let token: string | undefined
  if (req && "cookies" in req && typeof req.cookies?.get === "function") {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value
  } else {
    try {
      const cookieStore = await cookies()
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value
    } catch {
      token = undefined
    }
  }

  if (verifySessionToken(token)) {
    return {
      authenticated: true,
      mode: "session",
      needsSetup: setupNeeded,
      localNoAuthActive: false,
    }
  }

  if (isLoopbackRequest(req)) {
    return {
      authenticated: true,
      mode: "local_no_auth",
      needsSetup: setupNeeded,
      localNoAuthActive: true,
    }
  }

  return {
    authenticated: false,
    mode: "unauthenticated",
    needsSetup: setupNeeded,
    localNoAuthActive: false,
  }
}

export async function checkAuth(req?: Request | NextRequest): Promise<boolean> {
  const status = await getAuthStatus(req)
  return status.authenticated
}

export async function checkReadAuth(
  req?: Request | NextRequest
): Promise<boolean> {
  if (process.env.STRICT_AUTH !== "true") {
    return true
  }
  return checkAuth(req)
}

export function unauthorizedResponse(
  message: string = "Authentification requise"
): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 })
}

export { SESSION_COOKIE_NAME }
