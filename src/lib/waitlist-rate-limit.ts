import "server-only";

import { createHmac } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getTrustedClientIp } from "@/lib/client-ip";
import {
  getRateLimitConfig,
  getRateLimitHmacSecret,
  isRedisConfigured,
  type RateLimitWindow,
} from "@/lib/rate-limit-config";
import { createWaitlistRequestId, logWaitlistEvent } from "@/lib/waitlist-log";

export type RateLimitDecision =
  | { allowed: true }
  | {
      allowed: false;
      reason: "rate_limit" | "unavailable";
      retryAfterSeconds: number;
    };

type LimitCheck = {
  success: boolean;
  reset: number;
};

type MemoryBucket = {
  count: number;
  resetAt: number;
};

const memoryBuckets = new Map<string, MemoryBucket>();
const MEMORY_BUCKET_LIMIT = 2_000;
let redisLimiters: {
  ipBurst: Ratelimit;
  ipTenMinutes: Ratelimit;
  ipHour: Ratelimit;
  phoneTenMinutes: Ratelimit;
} | null = null;
const loggedFallbackReasons = new Set<string>();

function hmacIdentifier(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function retryAfterFromReset(reset: number) {
  return Math.max(1, Math.ceil((reset - Date.now()) / 1000));
}

function pruneMemoryBuckets(now: number) {
  for (const [key, bucket] of memoryBuckets) {
    if (now >= bucket.resetAt) {
      memoryBuckets.delete(key);
    }
  }

  if (memoryBuckets.size <= MEMORY_BUCKET_LIMIT) {
    return;
  }

  const overflow = memoryBuckets.size - MEMORY_BUCKET_LIMIT;
  let removed = 0;
  for (const key of memoryBuckets.keys()) {
    memoryBuckets.delete(key);
    removed += 1;
    if (removed >= overflow) {
      break;
    }
  }
}

function memoryLimit(key: string, window: RateLimitWindow): LimitCheck {
  const now = Date.now();
  pruneMemoryBuckets(now);
  const current = memoryBuckets.get(key);

  if (!current || now >= current.resetAt) {
    const reset = now + window.windowSec * 1000;
    memoryBuckets.set(key, { count: 1, resetAt: reset });
    return { success: true, reset };
  }

  current.count += 1;
  return {
    success: current.count <= window.max,
    reset: current.resetAt,
  };
}

function durationFromSeconds(windowSec: number) {
  return `${windowSec} s` as const;
}

function getRedisLimiters() {
  if (redisLimiters) {
    return redisLimiters;
  }

  const config = getRateLimitConfig();
  const redis = Redis.fromEnv();
  const shared = {
    redis,
    analytics: false as const,
    timeout: config.redisTimeoutMs,
  };

  redisLimiters = {
    ipBurst: new Ratelimit({
      ...shared,
      limiter: Ratelimit.slidingWindow(
        config.ipBurst.max,
        durationFromSeconds(config.ipBurst.windowSec),
      ),
      prefix: "draa:wl:ip:burst",
    }),
    ipTenMinutes: new Ratelimit({
      ...shared,
      limiter: Ratelimit.slidingWindow(
        config.ipTenMinutes.max,
        durationFromSeconds(config.ipTenMinutes.windowSec),
      ),
      prefix: "draa:wl:ip:10m",
    }),
    ipHour: new Ratelimit({
      ...shared,
      limiter: Ratelimit.slidingWindow(
        config.ipHour.max,
        durationFromSeconds(config.ipHour.windowSec),
      ),
      prefix: "draa:wl:ip:1h",
    }),
    phoneTenMinutes: new Ratelimit({
      ...shared,
      limiter: Ratelimit.slidingWindow(
        config.phoneTenMinutes.max,
        durationFromSeconds(config.phoneTenMinutes.windowSec),
      ),
      prefix: "draa:wl:phone:10m",
    }),
  };

  return redisLimiters;
}

function memoryFallback(
  kind: "ipBurst" | "ipTenMinutes" | "ipHour" | "phoneTenMinutes",
  identifier: string,
  window: RateLimitWindow,
  reason: string,
): LimitCheck {
  if (!loggedFallbackReasons.has(reason)) {
    loggedFallbackReasons.add(reason);
    logWaitlistEvent("warn", {
      requestId: createWaitlistRequestId(),
      category: "rate_limit",
      reason,
    });
  }

  return memoryLimit(`${kind}:${identifier}`, window);
}

async function applyLimit(
  kind: "ipBurst" | "ipTenMinutes" | "ipHour" | "phoneTenMinutes",
  identifier: string,
  window: RateLimitWindow,
): Promise<LimitCheck> {
  if (isRedisConfigured()) {
    try {
      const result = await getRedisLimiters()[kind].limit(identifier);
      if (result.reason === "timeout") {
        return memoryFallback(kind, identifier, window, "redis_timeout_fallback");
      }

      return {
        success: result.success,
        reset: result.reset,
      };
    } catch {
      redisLimiters = null;
      return memoryFallback(kind, identifier, window, "redis_error_fallback");
    }
  }

  return memoryFallback(
    kind,
    identifier,
    window,
    "redis_unconfigured_fallback",
  );
}

function deny(
  reason: "rate_limit" | "unavailable",
  reset: number,
): RateLimitDecision {
  return {
    allowed: false,
    reason,
    retryAfterSeconds: retryAfterFromReset(reset),
  };
}

export async function enforceIpRateLimit(
  headerList: Headers,
): Promise<RateLimitDecision> {
  const secret = getRateLimitHmacSecret();
  const config = getRateLimitConfig();
  const ipKey = hmacIdentifier(secret, `ip:${getTrustedClientIp(headerList)}`);

  try {
    const checks: Array<["ipBurst" | "ipTenMinutes" | "ipHour", RateLimitWindow]> =
      [
        ["ipBurst", config.ipBurst],
        ["ipTenMinutes", config.ipTenMinutes],
        ["ipHour", config.ipHour],
      ];

    for (const [kind, window] of checks) {
      const result = await applyLimit(kind, ipKey, window);
      if (!result.success) {
        return deny("rate_limit", result.reset);
      }
    }

    return { allowed: true };
  } catch {
    const fallback = memoryLimit(`ipBurst:${ipKey}`, config.ipBurst);
    return fallback.success
      ? { allowed: true }
      : deny("rate_limit", fallback.reset);
  }
}

export async function enforcePhoneRateLimit(
  normalizedPhone: string,
): Promise<RateLimitDecision> {
  const secret = getRateLimitHmacSecret();
  const config = getRateLimitConfig();
  const phoneKey = hmacIdentifier(secret, `phone:${normalizedPhone}`);

  try {
    const result = await applyLimit(
      "phoneTenMinutes",
      phoneKey,
      config.phoneTenMinutes,
    );
    if (!result.success) {
      return deny("rate_limit", result.reset);
    }
    return { allowed: true };
  } catch {
    const fallback = memoryLimit(
      `phoneTenMinutes:${phoneKey}`,
      config.phoneTenMinutes,
    );
    return fallback.success
      ? { allowed: true }
      : deny("rate_limit", fallback.reset);
  }
}

export function getWaitlistClientFingerprint(headerList: Headers) {
  const secret = getRateLimitHmacSecret();
  return hmacIdentifier(secret, `ip:${getTrustedClientIp(headerList)}`).slice(0, 12);
}

export function resetDevelopmentRateLimitStore() {
  memoryBuckets.clear();
  redisLimiters = null;
}
