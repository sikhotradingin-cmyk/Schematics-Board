/**
 * In-memory sliding-window rate limiter.
 *
 * Adequate for a single Node instance and for local development. On a
 * multi-instance deployment, swap the store for Redis while keeping this
 * interface — route handlers only call `consume`.
 */

export interface RateLimitRule {
  /** Maximum requests allowed inside the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the window resets, for the `Retry-After` header. */
  retryAfterSeconds: number;
}

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();

/** Prevents unbounded growth in long-running processes. */
const MAX_BUCKETS = 10_000;

function prune(now: number, windowMs: number, bucket: Bucket): void {
  bucket.hits = bucket.hits.filter((timestamp) => now - timestamp < windowMs);
}

function maybeEvict(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.hits.length === 0) buckets.delete(key);
    else if (now - bucket.hits[bucket.hits.length - 1]! > 60 * 60 * 1000) {
      buckets.delete(key);
    }
  }
}

/**
 * Records a hit and reports whether the caller is within the limit.
 * `key` should combine scope, IP and any identifier (email, key hash).
 */
export function consume(key: string, rule: RateLimitRule): RateLimitResult {
  const now = Date.now();
  maybeEvict(now);

  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { hits: [] };
    buckets.set(key, bucket);
  }

  prune(now, rule.windowMs, bucket);

  if (bucket.hits.length >= rule.limit) {
    const oldest = bucket.hits[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((rule.windowMs - (now - oldest)) / 1000)
    );
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  bucket.hits.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, rule.limit - bucket.hits.length),
    retryAfterSeconds: 0
  };
}

/** Rules tuned per surface. Activation polling is the most hit endpoint. */
export const RATE_LIMITS = {
  checkout: { limit: 10, windowMs: 10 * 60 * 1000 },
  webhook: { limit: 120, windowMs: 60 * 1000 },
  activate: { limit: 15, windowMs: 10 * 60 * 1000 },
  verify: { limit: 60, windowMs: 10 * 60 * 1000 },
  orderLookup: { limit: 30, windowMs: 10 * 60 * 1000 }
} satisfies Record<string, RateLimitRule>;

/** Test-only reset so unit tests start from a clean slate. */
export function resetRateLimits(): void {
  buckets.clear();
}
