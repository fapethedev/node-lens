import type { NextRequest } from "next/server"

interface RateLimitBucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, RateLimitBucket>()
const MAX_BUCKETS = 1000

/**
 * Purge expired rate-limit buckets to avoid unbounded memory growth.
 */
export function pruneExpiredBuckets(now: number = Date.now()): number {
  let removed = 0
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key)
      removed++
    }
  }
  return removed
}

/**
 * Clear all rate-limit buckets (used primarily in tests).
 */
export function clearAllRateLimits(): void {
  buckets.clear()
}

/**
 * Derive a client identifier without blindly trusting spoofable headers.
 */
export function getClientKey(req: Request | NextRequest): string {
  const trustProxy = process.env.TRUST_PROXY === "true"
  if (trustProxy) {
    const forwarded = req.headers.get("x-forwarded-for")
    if (forwarded) {
      const firstIp = forwarded.split(",")[0]?.trim()
      if (firstIp) return firstIp
    }
    const realIp = req.headers.get("x-real-ip")?.trim()
    if (realIp) return realIp
  }

  const nextReq = req as NextRequest & { ip?: string }
  if (nextReq.ip) return nextReq.ip

  return "local-client"
}

/**
 * In-memory fixed-window rate limiter per action and client key.
 */
export function rateLimit(
  key: string,
  limit: number = 10,
  windowMs: number = 60_000
): { success: boolean; remaining: number; resetInMs: number } {
  const now = Date.now()
  if (buckets.size > MAX_BUCKETS) {
    pruneExpiredBuckets(now)
  }

  const record = buckets.get(key)
  if (!record || record.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { success: true, remaining: limit - 1, resetInMs: windowMs }
  }

  if (record.count >= limit) {
    return { success: false, remaining: 0, resetInMs: record.resetAt - now }
  }

  record.count += 1
  return {
    success: true,
    remaining: limit - record.count,
    resetInMs: record.resetAt - now,
  }
}
