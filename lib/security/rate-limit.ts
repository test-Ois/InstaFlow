export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

const MAX_TRACKED_BUCKETS = 5000;

/**
 * Ephemeral in-memory rate limiter + bounded concurrency tracker.
 * Designed for stateless serverless/Node instances without requiring Redis.
 */
export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, BucketEntry>();

  check(key: string, config: RateLimitConfig, nowMs = Date.now()): RateLimitResult {
    this.pruneIfNeeded(nowMs);

    const existing = this.buckets.get(key);
    if (!existing || nowMs >= existing.resetAtMs) {
      const resetAtMs = nowMs + config.windowMs;
      this.buckets.set(key, { count: 1, resetAtMs });
      return {
        allowed: true,
        limit: config.maxRequests,
        remaining: Math.max(0, config.maxRequests - 1),
        resetAtMs,
        retryAfterSeconds: Math.ceil(config.windowMs / 1000),
      };
    }

    if (existing.count >= config.maxRequests) {
      const retryAfterMs = Math.max(0, existing.resetAtMs - nowMs);
      return {
        allowed: false,
        limit: config.maxRequests,
        remaining: 0,
        resetAtMs: existing.resetAtMs,
        retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      limit: config.maxRequests,
      remaining: Math.max(0, config.maxRequests - existing.count),
      resetAtMs: existing.resetAtMs,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
    };
  }

  reset(): void {
    this.buckets.clear();
  }

  private pruneIfNeeded(nowMs: number): void {
    if (this.buckets.size < MAX_TRACKED_BUCKETS) {
      return;
    }
    for (const [k, entry] of this.buckets.entries()) {
      if (nowMs >= entry.resetAtMs) {
        this.buckets.delete(k);
      }
    }
    if (this.buckets.size >= MAX_TRACKED_BUCKETS) {
      // Evict oldest keys to prevent unbounded memory growth
      const toRemove = Math.ceil(MAX_TRACKED_BUCKETS * 0.25);
      let removed = 0;
      for (const k of this.buckets.keys()) {
        this.buckets.delete(k);
        removed += 1;
        if (removed >= toRemove) break;
      }
    }
  }
}

export class ConcurrencyLimiter {
  private activeGlobal = 0;
  private readonly activePerKey = new Map<string, number>();

  constructor(
    private readonly maxPerKey: number,
    private readonly maxGlobal: number
  ) {}

  acquire(key: string): (() => void) | null {
    const currentForKey = this.activePerKey.get(key) ?? 0;
    if (currentForKey >= this.maxPerKey || this.activeGlobal >= this.maxGlobal) {
      return null;
    }

    this.activeGlobal += 1;
    this.activePerKey.set(key, currentForKey + 1);

    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.activeGlobal = Math.max(0, this.activeGlobal - 1);
      const latest = this.activePerKey.get(key) ?? 0;
      if (latest <= 1) {
        this.activePerKey.delete(key);
      } else {
        this.activePerKey.set(key, latest - 1);
      }
    };
  }

  getStats(): { activeGlobal: number } {
    return { activeGlobal: this.activeGlobal };
  }
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length <= 64) {
      return first;
    }
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) {
    return realIp;
  }
  return "anonymous";
}

export function buildRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAtMs / 1000)),
    ...(result.allowed ? {} : { "Retry-After": String(result.retryAfterSeconds) }),
  };
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const resolveRateLimiter = new InMemoryRateLimiter();
export const downloadRateLimiter = new InMemoryRateLimiter();

export function getResolveRateLimitConfig(): RateLimitConfig {
  return {
    windowMs: 60_000,
    maxRequests: parsePositiveInt(process.env.INSTAFLOW_RESOLVE_RATE_LIMIT, 20),
  };
}

export function getDownloadRateLimitConfig(): RateLimitConfig {
  return {
    windowMs: 60_000,
    maxRequests: parsePositiveInt(process.env.INSTAFLOW_DOWNLOAD_RATE_LIMIT, 15),
  };
}

export const downloadConcurrencyLimiter = new ConcurrencyLimiter(
  parsePositiveInt(process.env.INSTAFLOW_MAX_CONCURRENT_PER_IP, 4),
  parsePositiveInt(process.env.INSTAFLOW_MAX_CONCURRENT_GLOBAL, 24)
);
