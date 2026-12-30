import "server-only";

type WaitlistLogCategory =
  | "validation"
  | "forbidden"
  | "rate_limit"
  | "honeypot"
  | "config"
  | "duplicate"
  | "database"
  | "unavailable"
  | "unexpected"
  | "success";

type WaitlistLogDetails = {
  requestId: string;
  category: WaitlistLogCategory;
  code?: string | null;
  reason?: string;
  client?: string | null;
};

function isDevelopment() {
  return process.env.NODE_ENV !== "production";
}

export function createWaitlistRequestId() {
  return crypto.randomUUID();
}

export function logWaitlistEvent(
  level: "info" | "warn" | "error",
  details: WaitlistLogDetails,
) {
  const entry = {
    ts: new Date().toISOString(),
    scope: "waitlist",
    requestId: details.requestId,
    category: details.category,
    code: details.code ?? null,
    reason: details.reason ?? null,
    client: details.client ?? null,
  };

  if (level === "error") {
    console.error("[waitlist]", entry);
    return;
  }

  if (level === "warn") {
    console.warn("[waitlist]", entry);
    return;
  }

  if (isDevelopment()) {
    console.info("[waitlist]", entry);
  }
}

export function logWaitlistException(
  requestId: string,
  error: unknown,
  category: WaitlistLogCategory = "unexpected",
) {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : null;

  logWaitlistEvent("error", {
    requestId,
    category,
    code: code || null,
    reason: error instanceof Error ? error.name : "unknown_error",
  });

  if (isDevelopment() && error instanceof Error) {
    console.error("[waitlist:dev]", {
      requestId,
      name: error.name,
      message: redactSensitiveText(error.message),
    });
  }
}

function redactSensitiveText(value: string) {
  return value
    .replace(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      "[redacted-email]",
    )
    .replace(/\+?\d[\d\s()-]{7,}\d/g, "[redacted-phone]")
    .replace(
      /(eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/g,
      "[redacted-token]",
    )
    .replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/g, "[redacted-token]")
    .replace(
      /(NEXT_PUBLIC_[A-Z0-9_]+|SUPABASE_[A-Z0-9_]+|UPSTASH_[A-Z0-9_]+|RATE_LIMIT_[A-Z0-9_]+)\s*[:=]\s*\S+/gi,
      "$1=[redacted]",
    );
}
