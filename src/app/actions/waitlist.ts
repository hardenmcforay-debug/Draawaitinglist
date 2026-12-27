"use server";

import { headers } from "next/headers";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  validateWaitlistInput,
  type FieldErrors,
  type WaitlistInput,
} from "@/lib/validations";

export type WaitlistActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(headerList: Headers) {
  const forwarded = headerList.get("x-forwarded-for");
  const realIp = headerList.get("x-real-ip");
  return forwarded?.split(",")[0]?.trim() || realIp || "unknown";
}

function isRateLimited(key: string) {
  const now = Date.now();
  const current = attempts.get(key);

  if (!current || now > current.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  current.count += 1;
  return current.count > MAX_ATTEMPTS;
}

export async function joinWaitlist(
  input: WaitlistInput,
): Promise<WaitlistActionResult> {
  if (input.website && input.website.trim().length > 0) {
    return { ok: true };
  }

  const headerList = await headers();
  if (isRateLimited(getClientKey(headerList))) {
    return {
      ok: false,
      error: "Too many attempts. Please wait a few minutes and try again.",
    };
  }

  const { data, fieldErrors } = validateWaitlistInput(input);

  if (fieldErrors || !data) {
    return {
      ok: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  if (!isSupabaseConfigured()) {
    console.error(
      "Waitlist is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
    return {
      ok: false,
      error: "Could not connect to the waiting list. Please try again later.",
    };
  }

  const supabase = getSupabase();

  if (!supabase) {
    return {
      ok: false,
      error: "Could not connect to the waiting list. Please try again later.",
    };
  }

  const { error } = await supabase.from("draa_waitlist").insert({
    full_name: data.fullName,
    phone_number: data.phoneNumber,
    email: data.email,
    location: data.location,
    occupation: data.occupation,
    referral_source: data.referralSource,
    services_of_interest: data.services,
  });

  if (!error) {
    return { ok: true };
  }

  if (error.code === "23505") {
    const duplicate = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();

    if (duplicate.includes("email") && !duplicate.includes("phone")) {
      return {
        ok: false,
        error: "This email is already on the waiting list.",
        fieldErrors: {
          email: "This email is already on the waiting list.",
        },
      };
    }

    return {
      ok: false,
      error: "This number is already on the waiting list.",
      fieldErrors: {
        phoneNumber: "This number is already on the waiting list.",
      },
    };
  }

  if (error.code === "42501" || error.message?.toLowerCase().includes("row-level security")) {
    return {
      ok: false,
      error:
        "The waiting list table is not accepting registrations yet. Run supabase/migrations/001_draa_waitlist.sql in the Supabase SQL Editor.",
    };
  }

  if (error.code === "42P01" || error.message?.toLowerCase().includes("schema cache")) {
    return {
      ok: false,
      error:
        "The draa_waitlist table has not been created yet. Run the SQL migration in Supabase, then try again.",
    };
  }

  const errorMessage = error.message?.toLowerCase() ?? "";

  if (
    error.code === "23514" &&
    errorMessage.includes("referral_source")
  ) {
    return {
      ok: false,
      error:
        "The waiting list needs the updated referral options. Run supabase/migrations/005_draa_waitlist_referral_source_without_whatsapp.sql in the Supabase SQL Editor.",
    };
  }

  if (
    error.code === "PGRST204" ||
    errorMessage.includes("referral_source")
  ) {
    return {
      ok: false,
      error:
        "The waiting list is missing the referral source field. Run supabase/migrations/003_draa_waitlist_referral_source.sql in the Supabase SQL Editor.",
    };
  }

  if (errorMessage.includes("occupation")) {
    return {
      ok: false,
      error:
        "The waiting list is missing the occupation field. Run supabase/migrations/002_draa_waitlist_occupation.sql in the Supabase SQL Editor.",
    };
  }

  console.error("Waitlist insert failed:", error.code, error.message);

  return {
    ok: false,
    error: "Something went wrong. Please try again in a moment.",
  };
}
