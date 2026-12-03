interface RateLimitBucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, RateLimitBucket>()

/**
 * In-memory rate limiter per IP or action key
 */
export function rateLimit(
  key: string,
  limit: number = 10,
  windowMs: number = 60_000
): { success: boolean; remaining: number; resetInMs: number } {
  const now = Date.now()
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
