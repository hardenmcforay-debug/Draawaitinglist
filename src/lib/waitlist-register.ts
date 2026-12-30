import "server-only";

import {
  insertWaitlistRegistration,
  isSupabaseConfigured,
} from "@/lib/supabase";
import {
  classifyDatabaseError,
  publicError,
  sanitizeFieldErrors,
  type WaitlistFailure,
} from "@/lib/waitlist-errors";
import {
  createWaitlistRequestId,
  logWaitlistEvent,
  logWaitlistException,
} from "@/lib/waitlist-log";
import {
  enforceIpRateLimit,
  enforcePhoneRateLimit,
  getWaitlistClientFingerprint,
} from "@/lib/waitlist-rate-limit";
import {
  parseWaitlistPayload,
  validateWaitlistInput,
  type WaitlistInput,
} from "@/lib/validations";

export type WaitlistActionResult = { ok: true } | WaitlistFailure;

export const WAITLIST_MAX_BODY_BYTES = 8_192;

function payloadTooLarge(input: WaitlistInput) {
  return JSON.stringify(input).length > WAITLIST_MAX_BODY_BYTES;
}

export async function checkWaitlistIpLimit(
  headerList: Headers,
): Promise<WaitlistActionResult | null> {
  const requestId = createWaitlistRequestId();
  const ipLimit = await enforceIpRateLimit(headerList);

  if (ipLimit.allowed) {
    return null;
  }

  logWaitlistEvent("warn", {
    requestId,
    category: ipLimit.reason === "rate_limit" ? "rate_limit" : "unavailable",
    reason:
      ipLimit.reason === "rate_limit" ? "ip_limit_reached" : "store_unavailable",
    client: getWaitlistClientFingerprint(headerList),
  });

  return ipLimit.reason === "rate_limit"
    ? publicError("rate_limit", undefined, ipLimit.retryAfterSeconds)
    : publicError("unavailable", undefined, ipLimit.retryAfterSeconds);
}

export async function registerWaitlist(
  input: unknown,
  headerList: Headers,
  options?: { ipAlreadyChecked?: boolean },
): Promise<WaitlistActionResult> {
  const requestId = createWaitlistRequestId();

  try {
    if (!options?.ipAlreadyChecked) {
      const ipDenied = await checkWaitlistIpLimit(headerList);
      if (ipDenied) {
        return ipDenied;
      }
    }

    const parsed = parseWaitlistPayload(input);
    if (!parsed.ok) {
      if (parsed.reason === "unexpected_keys") {
        logWaitlistEvent("warn", {
          requestId,
          category: "forbidden",
          reason: "unexpected_parameters",
        });
        return publicError("forbidden");
      }

      logWaitlistEvent("warn", {
        requestId,
        category: "validation",
        reason: "invalid_payload",
      });
      return publicError("validation");
    }

    const payload = parsed.input;

    if (payloadTooLarge(payload)) {
      logWaitlistEvent("warn", {
        requestId,
        category: "validation",
        reason: "payload_too_large",
      });
      return publicError("validation");
    }

    if (payload.website && payload.website.trim().length > 0) {
      logWaitlistEvent("info", {
        requestId,
        category: "honeypot",
        reason: "ignored",
      });
      return { ok: true };
    }

    const { data, fieldErrors } = validateWaitlistInput(payload);

    if (fieldErrors || !data) {
      logWaitlistEvent("info", {
        requestId,
        category: "validation",
        reason: "field_errors",
      });
      return publicError("validation", sanitizeFieldErrors(fieldErrors));
    }

    const phoneLimit = await enforcePhoneRateLimit(data.phoneNumber);
    if (!phoneLimit.allowed) {
      logWaitlistEvent("warn", {
        requestId,
        category:
          phoneLimit.reason === "rate_limit" ? "rate_limit" : "unavailable",
        reason:
          phoneLimit.reason === "rate_limit"
            ? "phone_limit_reached"
            : "store_unavailable",
      });
      return phoneLimit.reason === "rate_limit"
        ? publicError("rate_limit", undefined, phoneLimit.retryAfterSeconds)
        : publicError("unavailable", undefined, phoneLimit.retryAfterSeconds);
    }

    if (!isSupabaseConfigured()) {
      logWaitlistEvent("error", {
        requestId,
        category: "config",
        reason: "supabase_not_configured",
      });
      return publicError("unavailable");
    }

    const { error } = await insertWaitlistRegistration({
      full_name: data.fullName,
      phone_number: data.phoneNumber,
      email: data.email,
      location: data.location,
      occupation: data.occupation,
      referral_source: data.referralSource,
      services_of_interest: data.services,
    });

    if (!error) {
      logWaitlistEvent("info", {
        requestId,
        category: "success",
        reason: "inserted",
      });
      return { ok: true };
    }

    if (error.code === "config") {
      logWaitlistEvent("error", {
        requestId,
        category: "config",
        reason: "supabase_client_unavailable",
      });
      return publicError("unavailable");
    }

    const failure = classifyDatabaseError(error);
    logWaitlistEvent(
      failure.code.startsWith("duplicate") ? "warn" : "error",
      {
        requestId,
        category: failure.code.startsWith("duplicate")
          ? "duplicate"
          : failure.code === "unavailable"
            ? "unavailable"
            : "database",
        code: error.code ?? null,
        reason: failure.code,
      },
    );
    return failure;
  } catch (error) {
    logWaitlistException(requestId, error, "unexpected");
    return publicError("unexpected");
  }
}
