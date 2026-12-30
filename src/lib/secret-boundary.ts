import "server-only";

export const PUBLIC_ENV_NAMES = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SITE_URL",
] as const;

export const PRIVATE_ENV_NAMES = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_HMAC_SECRET",
] as const;

const FORBIDDEN_PUBLIC_ENV_NAMES = [
  "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_SERVICE_KEY",
  "NEXT_PUBLIC_SUPABASE_SECRET_KEY",
  "NEXT_PUBLIC_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_UPSTASH_REDIS_REST_URL",
  "NEXT_PUBLIC_UPSTASH_REDIS_REST_TOKEN",
  "NEXT_PUBLIC_RATE_LIMIT_HMAC_SECRET",
] as const;

function jwtRole(value: string) {
  if (!value.startsWith("eyJ") || value.split(".").length !== 3) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(
        value.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"),
        "base64",
      ).toString("utf8"),
    ) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export function credentialLooksPrivileged(value: string | undefined) {
  const raw = value?.trim() ?? "";
  if (!raw) {
    return false;
  }

  if (raw.startsWith("sb_secret_")) {
    return true;
  }

  return jwtRole(raw) === "service_role";
}

export function findSecretBoundaryViolations() {
  const issues: string[] = [];

  for (const name of FORBIDDEN_PUBLIC_ENV_NAMES) {
    if (process.env[name]?.trim()) {
      issues.push("forbidden_public_secret_name");
      break;
    }
  }

  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (credentialLooksPrivileged(publicKey)) {
    issues.push("privileged_public_supabase_key");
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceRoleKey && publicKey && serviceRoleKey === publicKey) {
    issues.push("service_role_matches_public_key");
  }

  if (serviceRoleKey?.startsWith("sb_publishable_")) {
    issues.push("publishable_key_used_as_service_role");
  }

  return issues;
}

export function hasSecretBoundaryViolation() {
  return findSecretBoundaryViolations().length > 0;
}
