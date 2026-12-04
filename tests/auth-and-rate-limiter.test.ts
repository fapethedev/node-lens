import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import {
  createAdminSession,
  isLoopbackRequest,
  needsPasswordSetup,
  resetAuthCache,
  setupInitialPassword,
  verifyAdminPassword,
  verifyScryptPassword,
  verifySessionToken,
} from "@/lib/security/auth"
import {
  clearAllRateLimits,
  pruneExpiredBuckets,
  rateLimit,
} from "@/lib/security/rate-limiter"

describe("Auth persistence, session HMAC, and rate limiting", () => {
  let tmpDir = ""

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nodelens-auth-test-"))
    process.env.NODELENS_DATA_DIR = tmpDir
    delete process.env.ADMIN_PASSWORD
    delete process.env.SESSION_SECRET
    delete process.env.LOCAL_NO_AUTH
    resetAuthCache()
    clearAllRateLimits()
  })

  afterEach(() => {
    delete process.env.NODELENS_DATA_DIR
    delete process.env.ADMIN_PASSWORD
    delete process.env.LOCAL_NO_AUTH
    resetAuthCache()
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })

  it("handles first-run password setup and scrypt verification", () => {
    expect(needsPasswordSetup()).toBe(true)
    const setupRes = setupInitialPassword("CyberGuardian2026")
    expect(setupRes.success).toBe(true)
    expect(needsPasswordSetup()).toBe(false)
    expect(verifyAdminPassword("CyberGuardian2026")).toBe(true)
    expect(verifyAdminPassword("wrong-password")).toBe(false)
    expect(verifyScryptPassword("abc", "malformed-hash")).toBe(false)
  })

  it("creates verifiable HMAC session tokens and safely rejects tampered or mismatched lengths", async () => {
    const token = await createAdminSession()
    expect(verifySessionToken(token)).toBe(true)
    expect(verifySessionToken("short")).toBe(false)
    expect(verifySessionToken(`${token}extra`)).toBe(false)
    expect(verifySessionToken("a.b")).toBe(false)
  })

  it("enforces strict loopback checks when LOCAL_NO_AUTH=true", () => {
    process.env.LOCAL_NO_AUTH = "true"
    const localReq = new Request("http://127.0.0.1:3000/api/devices", {
      headers: { host: "127.0.0.1:3000" },
    })
    expect(isLoopbackRequest(localReq)).toBe(true)

    const lanReq = new Request("http://192.168.1.50:3000/api/devices", {
      headers: { host: "192.168.1.50:3000" },
    })
    expect(isLoopbackRequest(lanReq)).toBe(false)

    const spoofedFwd = new Request("http://127.0.0.1:3000/api/devices", {
      headers: {
        host: "127.0.0.1:3000",
        "x-forwarded-for": "203.0.113.45",
      },
    })
    expect(isLoopbackRequest(spoofedFwd)).toBe(false)
  })

  it("enforces fixed-window rate limits and prunes expired buckets", () => {
    const r1 = rateLimit("test:action", 2, 1000)
    const r2 = rateLimit("test:action", 2, 1000)
    const r3 = rateLimit("test:action", 2, 1000)
    expect(r1.success).toBe(true)
    expect(r2.success).toBe(true)
    expect(r3.success).toBe(false)
    expect(pruneExpiredBuckets(Date.now() + 5000)).toBe(1)
  })
})
