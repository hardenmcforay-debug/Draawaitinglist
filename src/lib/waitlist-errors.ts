import type { FieldErrors } from "./validations";

export const WAITLIST_PUBLIC_ERRORS = {
  unexpected: "Something went wrong. Please try again.",
  network:
    "Unable to complete your request. Please check your internet connection and try again.",
  unavailable:
    "We're having trouble processing your request right now. Please try again shortly.",
  submission: "We couldn't process your registration. Please try again.",
  duplicatePhone: "This number is already on our waiting list.",
  duplicateEmail: "This email is already on our waiting list.",
  validation: "Please check your information and try again.",
  forbidden: "This request is not allowed.",
  rateLimit: "Too many attempts. Please wait a moment and try again.",
  database: "Something went wrong. Please try again shortly.",
  unconfirmed:
    "We couldn't confirm your registration. Please check your connection and try again.",
} as const;

export type WaitlistErrorCode =
  | "unexpected"
  | "network"
  | "unavailable"
  | "submission"
  | "duplicate_phone"
  | "duplicate_email"
  | "validation"
  | "forbidden"
  | "rate_limit"
  | "database"
  | "unconfirmed";

export type WaitlistFailure = {
  ok: false;
  code: WaitlistErrorCode;
  error: string;
  fieldErrors?: FieldErrors;
  retryAfterSeconds?: number;
};

const PUBLIC_ERROR_VALUES = new Set<string>(Object.values(WAITLIST_PUBLIC_ERRORS));

const ALLOWED_FIELD_MESSAGES = new Set([
  "Please enter your full name.",
  "Name must be between 2 and 80 characters.",
  "Please enter a valid name.",
  "Please enter your phone or WhatsApp number.",
  "Please enter a valid phone or WhatsApp number.",
  "Enter a valid number",
  "Please enter a valid email address.",
  "Email is too long.",
  "Please select your city or district.",
  "Please select a valid city or district.",
  "Please select your occupation.",
  "Please select a valid occupation.",
  "Please tell us how you heard about Draa.",
  "Please select a valid option.",
  "Please select a service of interest.",
  "Please select valid services.",
  WAITLIST_PUBLIC_ERRORS.duplicatePhone,
  WAITLIST_PUBLIC_ERRORS.duplicateEmail,
]);

const FIELD_KEYS = [
  "fullName",
  "phoneNumber",
  "email",
  "location",
  "occupation",
  "referralSource",
  "services",
] as const;

const TECHNICAL_PATTERN =
  /supabase|postgres|postgrest|pgrst|sql|schema cache|row-level|rls|stack|exception|econn|enotfound|jwt|api[_-]?key|anon key|service role|migration|draa_waitlist|\.sql|localhost|127\.0\.0\.1|process\.env|next_public_|digest|internal server|status code|fetch failed/i;

export function publicError(
  code: WaitlistErrorCode,
  fieldErrors?: FieldErrors,
  retryAfterSeconds?: number,
): WaitlistFailure {
  const error =
    code === "duplicate_phone"
      ? WAITLIST_PUBLIC_ERRORS.duplicatePhone
      : code === "duplicate_email"
        ? WAITLIST_PUBLIC_ERRORS.duplicateEmail
        : code === "rate_limit"
          ? WAITLIST_PUBLIC_ERRORS.rateLimit
          : code === "validation"
            ? WAITLIST_PUBLIC_ERRORS.validation
            : code === "forbidden"
              ? WAITLIST_PUBLIC_ERRORS.forbidden
              : code === "network"
              ? WAITLIST_PUBLIC_ERRORS.network
              : code === "unavailable"
                ? WAITLIST_PUBLIC_ERRORS.unavailable
                : code === "submission"
                  ? WAITLIST_PUBLIC_ERRORS.submission
                  : code === "database"
                    ? WAITLIST_PUBLIC_ERRORS.database
                    : code === "unconfirmed"
                      ? WAITLIST_PUBLIC_ERRORS.unconfirmed
                      : WAITLIST_PUBLIC_ERRORS.unexpected;

  const failure: WaitlistFailure =
    fieldErrors && Object.keys(fieldErrors).length > 0
      ? { ok: false, code, error, fieldErrors: sanitizeFieldErrors(fieldErrors) }
      : { ok: false, code, error };

  if (
    typeof retryAfterSeconds === "number" &&
    Number.isFinite(retryAfterSeconds) &&
    retryAfterSeconds > 0
  ) {
    failure.retryAfterSeconds = Math.min(Math.ceil(retryAfterSeconds), 3600);
  }

  return failure;
}

export function sanitizePublicMessage(
  message: unknown,
  fallback: string = WAITLIST_PUBLIC_ERRORS.unexpected,
): string {
  if (typeof message !== "string") {
    return fallback;
  }

  const trimmed = message.trim();
  if (!trimmed || TECHNICAL_PATTERN.test(trimmed) || trimmed.length > 180) {
    return fallback;
  }

  if (PUBLIC_ERROR_VALUES.has(trimmed) || ALLOWED_FIELD_MESSAGES.has(trimmed)) {
    return trimmed;
  }

  return fallback;
}

export function sanitizeFieldErrors(fieldErrors: unknown): FieldErrors {
  if (!fieldErrors || typeof fieldErrors !== "object") {
    return {};
  }

  const source = fieldErrors as Record<string, unknown>;
  const safe: FieldErrors = {};

  for (const key of FIELD_KEYS) {
    const value = source[key];
    if (typeof value !== "string") {
      continue;
    }
    const sanitized = sanitizePublicMessage(value, "");
    if (sanitized) {
      safe[key] = sanitized;
    }
  }

  return safe;
}

export function isNetworkFailure(error: unknown): boolean {
  if (!error) {
    return false;
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const name = error instanceof Error ? error.name : "";

  return (
    name === "AbortError" ||
    name === "TimeoutError" ||
    /failed to fetch|networkerror|network request failed|load failed|offline|econnreset|etimedout|enotfound/i.test(
      message,
    )
  );
}

type DatabaseErrorLike = {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
};

function databaseText(error: DatabaseErrorLike) {
  return `${error.code ?? ""} ${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`.toLowerCase();
}

export function classifyDatabaseError(error: DatabaseErrorLike): WaitlistFailure {
  const code = error.code ?? "";
  const text = databaseText(error);

  if (code === "23505") {
    const emailDuplicate =
      text.includes("email") && !text.includes("phone");
    return emailDuplicate
      ? publicError("duplicate_email", {
          email: WAITLIST_PUBLIC_ERRORS.duplicateEmail,
        })
      : publicError("duplicate_phone", {
          phoneNumber: WAITLIST_PUBLIC_ERRORS.duplicatePhone,
        });
  }

  if (code === "23514" || code === "23502" || code === "22P02") {
    return publicError("validation");
  }

  if (
    /fetch failed|network|timeout|econnreset|econnrefused|enotfound|socket|offline|503|502|504/.test(
      text,
    ) ||
    code === "57014" ||
    code.startsWith("08")
  ) {
    return publicError("unavailable");
  }

  if (
    code === "42501" ||
    code === "42P01" ||
    code === "PGRST204" ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    text.includes("row-level security") ||
    text.includes("schema cache")
  ) {
    return publicError("unavailable");
  }

  return publicError("database");
}
