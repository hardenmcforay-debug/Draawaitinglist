import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSafeWaitlistInsertRow } from "@/lib/waitlist-insert-guard";
import {
  credentialLooksPrivileged,
  hasSecretBoundaryViolation,
} from "@/lib/secret-boundary";

export type WaitlistInsertRow = {
  full_name: string;
  phone_number: string;
  email: string | null;
  location: string;
  occupation: string;
  referral_source: string;
  services_of_interest: string[];
};

function isLocalHostname(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function getSupabaseUrl() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) {
    return "";
  }

  try {
    const url = new URL(raw);
    if (url.protocol === "https:") {
      return url.origin;
    }

    // Local Supabase may use HTTP during development only.
    if (
      url.protocol === "http:" &&
      isLocalHostname(url.hostname) &&
      process.env.NODE_ENV !== "production"
    ) {
      return url.origin;
    }
  } catch {
    return "";
  }

  return "";
}

function createWaitlistClient(key: string): SupabaseClient | null {
  const url = getSupabaseUrl();

  if (!url || !key) {
    return null;
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function getServiceRoleKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!key || key.startsWith("sb_publishable_")) {
    return "";
  }

  return key;
}

function getAnonKey() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  if (!key || credentialLooksPrivileged(key)) {
    return "";
  }

  return key;
}

function getWaitlistWriter(): SupabaseClient | null {
  if (hasSecretBoundaryViolation()) {
    return null;
  }

  const serviceRoleKey = getServiceRoleKey();

  if (serviceRoleKey) {
    return createWaitlistClient(serviceRoleKey);
  }

  // Development fallback keeps local registration working until the
  // service-role key is added and public insert access is revoked.
  if (process.env.NODE_ENV !== "production") {
    return createWaitlistClient(getAnonKey());
  }

  return null;
}

export function isSupabaseConfigured() {
  if (hasSecretBoundaryViolation() || !getSupabaseUrl()) {
    return false;
  }

  if (getServiceRoleKey()) {
    return true;
  }

  return process.env.NODE_ENV !== "production" && Boolean(getAnonKey());
}

export async function insertWaitlistRegistration(row: WaitlistInsertRow) {
  const supabase = getWaitlistWriter();

  if (!supabase) {
    return {
      error: {
        code: "config",
        message: "unavailable",
      },
    };
  }

  if (!isSafeWaitlistInsertRow(row)) {
    return {
      error: {
        code: "23514",
        message: "validation",
      },
    };
  }

  // Insert only. Table and column names are fixed. Values are parameterized by
  // the Supabase client and never concatenated into SQL. Do not chain .select():
  // waitlist rows must not be returned to the application response or browser.
  return supabase.from("draa_waitlist").insert({
    full_name: row.full_name,
    phone_number: row.phone_number,
    email: row.email,
    location: row.location,
    occupation: row.occupation,
    referral_source: row.referral_source,
    services_of_interest: [...row.services_of_interest],
  });
}
