import "server-only";

export type RateLimitWindow = {
  max: number;
  windowSec: number;
};

export type RateLimitConfig = {
  ipBurst: RateLimitWindow;
  ipTenMinutes: RateLimitWindow;
  ipHour: RateLimitWindow;
  phoneTenMinutes: RateLimitWindow;
  redisTimeoutMs: number;
};

function readPositiveInt(name: string, fallback: number) {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getRateLimitConfig(): RateLimitConfig {
  return {
    ipBurst: {
      max: readPositiveInt("RATE_LIMIT_IP_BURST_MAX", 3),
      windowSec: readPositiveInt("RATE_LIMIT_IP_BURST_WINDOW_SEC", 10),
    },
    ipTenMinutes: {
      max: readPositiveInt("RATE_LIMIT_IP_10M_MAX", 12),
      windowSec: readPositiveInt("RATE_LIMIT_IP_10M_WINDOW_SEC", 600),
    },
    ipHour: {
      max: readPositiveInt("RATE_LIMIT_IP_HOUR_MAX", 40),
      windowSec: readPositiveInt("RATE_LIMIT_IP_HOUR_WINDOW_SEC", 3600),
    },
    phoneTenMinutes: {
      max: readPositiveInt("RATE_LIMIT_PHONE_10M_MAX", 3),
      windowSec: readPositiveInt("RATE_LIMIT_PHONE_10M_WINDOW_SEC", 600),
    },
    redisTimeoutMs: readPositiveInt("RATE_LIMIT_REDIS_TIMEOUT_MS", 2000),
  };
}

function isHttpsServiceUrl(value: string | undefined) {
  if (!value) {
    return false;
  }

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function isRedisConfigured() {
  return Boolean(
    isHttpsServiceUrl(process.env.UPSTASH_REDIS_REST_URL?.trim()) &&
      process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

export function getRateLimitHmacSecret() {
  const secret = process.env.RATE_LIMIT_HMAC_SECRET?.trim();
  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV !== "production") {
    return "draa-dev-rate-limit-hmac";
  }

  return null;
}

export function allowDevelopmentMemoryStore() {
  return process.env.NODE_ENV !== "production" && !isRedisConfigured();
}
