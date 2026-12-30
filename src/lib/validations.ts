import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import {
  ALL_SERVICES_OPTION,
  OCCUPATION_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  SERVICE_OPTIONS,
  SIERRA_LEONE_LOCATIONS,
  type OccupationOption,
  type ReferralSourceOption,
  type ServiceOption,
} from "./constants";

export type WaitlistInput = {
  fullName: string;
  phoneNumber: string;
  email: string;
  location: string;
  occupation: string;
  referralSource: string;
  services: string[];
  website?: string;
};

export type FieldErrors = Partial<
  Record<
    | "fullName"
    | "phoneNumber"
    | "email"
    | "location"
    | "occupation"
    | "referralSource"
    | "services",
    string
  >
>;

export type ValidatedWaitlist = {
  fullName: string;
  phoneNumber: string;
  email: string | null;
  location: string;
  occupation: OccupationOption;
  referralSource: ReferralSourceOption;
  services: ServiceOption[];
};

export type WaitlistPayloadParseResult =
  | { ok: true; input: WaitlistInput }
  | {
      ok: false;
      reason: "malformed_json" | "unexpected_keys" | "invalid_payload";
    };

export const WAITLIST_FIELD_LIMITS = {
  fullName: { min: 2, max: 80, rawMax: 200 },
  phoneNumber: { rawMax: 40, storedMin: 8, storedMax: 20 },
  email: { max: 120, rawMax: 200 },
  location: { min: 2, max: 80, rawMax: 120 },
  occupation: { max: 80, rawMax: 120 },
  referralSource: { max: 40, rawMax: 80 },
  service: { max: 40, rawMax: 80 },
  services: { min: 1, max: 8 },
  website: { rawMax: 200 },
} as const;

const ALLOWED_PAYLOAD_KEYS = new Set([
  "fullName",
  "phoneNumber",
  "email",
  "location",
  "occupation",
  "referralSource",
  "services",
  "website",
]);

const NAME_PATTERN = /^[\p{L}](?:[\p{L}\p{M}\s'.-]*[\p{L}\p{M}.])$/u;
const EMAIL_PATTERN =
  /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
const PHONE_INPUT_PATTERN = /^\+?[\d\s().-]+$/;
const UNSAFE_TEXT_PATTERN =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u2069\uFEFF\uFFFD]/;

function collapseWhitespace(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function hasUnsafeText(value: string) {
  return UNSAFE_TEXT_PATTERN.test(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readOptionalString(
  value: unknown,
  rawMax: number,
): { ok: true; value: string } | { ok: false } {
  if (value === undefined || value === null) {
    return { ok: true, value: "" };
  }

  if (typeof value !== "string" || value.length > rawMax) {
    return { ok: false };
  }

  return { ok: true, value };
}

function readRequiredString(
  value: unknown,
  rawMax: number,
): { ok: true; value: string } | { ok: false } {
  if (value === undefined) {
    return { ok: true, value: "" };
  }

  if (typeof value !== "string" || value.length > rawMax) {
    return { ok: false };
  }

  return { ok: true, value };
}

export function parseWaitlistPayload(
  value: unknown,
): WaitlistPayloadParseResult {
  if (!isPlainObject(value)) {
    return { ok: false, reason: "invalid_payload" };
  }

  if (Object.keys(value).some((key) => !ALLOWED_PAYLOAD_KEYS.has(key))) {
    return { ok: false, reason: "unexpected_keys" };
  }

  const fullName = readRequiredString(
    value.fullName,
    WAITLIST_FIELD_LIMITS.fullName.rawMax,
  );
  const phoneNumber = readRequiredString(
    value.phoneNumber,
    WAITLIST_FIELD_LIMITS.phoneNumber.rawMax,
  );
  const email = readOptionalString(
    value.email,
    WAITLIST_FIELD_LIMITS.email.rawMax,
  );
  const location = readRequiredString(
    value.location,
    WAITLIST_FIELD_LIMITS.location.rawMax,
  );
  const occupation = readRequiredString(
    value.occupation,
    WAITLIST_FIELD_LIMITS.occupation.rawMax,
  );
  const referralSource = readRequiredString(
    value.referralSource,
    WAITLIST_FIELD_LIMITS.referralSource.rawMax,
  );
  const website = readOptionalString(
    value.website,
    WAITLIST_FIELD_LIMITS.website.rawMax,
  );

  if (
    !fullName.ok ||
    !phoneNumber.ok ||
    !email.ok ||
    !location.ok ||
    !occupation.ok ||
    !referralSource.ok ||
    !website.ok
  ) {
    return { ok: false, reason: "invalid_payload" };
  }

  if (value.services === undefined) {
    return {
      ok: true,
      input: {
        fullName: fullName.value,
        phoneNumber: phoneNumber.value,
        email: email.value,
        location: location.value,
        occupation: occupation.value,
        referralSource: referralSource.value,
        services: [],
        website: website.value,
      },
    };
  }

  if (
    !Array.isArray(value.services) ||
    value.services.length > WAITLIST_FIELD_LIMITS.services.max
  ) {
    return { ok: false, reason: "invalid_payload" };
  }

  const services: string[] = [];
  for (const service of value.services) {
    if (
      typeof service !== "string" ||
      service.length > WAITLIST_FIELD_LIMITS.service.rawMax
    ) {
      return { ok: false, reason: "invalid_payload" };
    }
    services.push(service);
  }

  return {
    ok: true,
    input: {
      fullName: fullName.value,
      phoneNumber: phoneNumber.value,
      email: email.value,
      location: location.value,
      occupation: occupation.value,
      referralSource: referralSource.value,
      services,
      website: website.value,
    },
  };
}

export function parseWaitlistJson(text: string): WaitlistPayloadParseResult {
  if (!text) {
    return { ok: false, reason: "malformed_json" };
  }

  try {
    return parseWaitlistPayload(JSON.parse(text) as unknown);
  } catch {
    return { ok: false, reason: "malformed_json" };
  }
}

export function normalizePhone(input: string): string | null {
  if (typeof input !== "string" || hasUnsafeText(input)) {
    return null;
  }

  const trimmed = input.trim();
  if (
    !trimmed ||
    trimmed.length > WAITLIST_FIELD_LIMITS.phoneNumber.rawMax ||
    !PHONE_INPUT_PATTERN.test(trimmed)
  ) {
    return null;
  }

  let compact = trimmed.replace(/[\s().-]/g, "");
  if (compact.startsWith("00")) {
    compact = `+${compact.slice(2)}`;
  }

  if (!/^\+?\d+$/.test(compact)) {
    return null;
  }

  const parsed = compact.startsWith("+")
    ? parsePhoneNumberFromString(compact)
    : parsePhoneNumberFromString(compact, "SL");

  if (!parsed?.isValid()) {
    return null;
  }

  const e164 = parsed.number;
  if (
    e164.length < WAITLIST_FIELD_LIMITS.phoneNumber.storedMin ||
    e164.length > WAITLIST_FIELD_LIMITS.phoneNumber.storedMax
  ) {
    return null;
  }

  return e164;
}

export function isNormalizedPhoneNumber(value: string) {
  return (
    typeof value === "string" &&
    value.length >= WAITLIST_FIELD_LIMITS.phoneNumber.storedMin &&
    value.length <= WAITLIST_FIELD_LIMITS.phoneNumber.storedMax &&
    normalizePhone(value) === value
  );
}

function letterCount(value: string) {
  return value.replace(/[^\p{L}]/gu, "").length;
}

export function isSafeNormalizedName(value: string) {
  if (
    typeof value !== "string" ||
    hasUnsafeText(value) ||
    value !== collapseWhitespace(value) ||
    value.length < WAITLIST_FIELD_LIMITS.fullName.min ||
    value.length > WAITLIST_FIELD_LIMITS.fullName.max ||
    !NAME_PATTERN.test(value)
  ) {
    return false;
  }

  return (
    value.split(" ").filter((part) => letterCount(part) >= 2).length >= 2
  );
}

export function isSafeNormalizedEmail(value: string) {
  return (
    typeof value === "string" &&
    !hasUnsafeText(value) &&
    value === collapseWhitespace(value).toLowerCase() &&
    value.length > 0 &&
    value.length <= WAITLIST_FIELD_LIMITS.email.max &&
    EMAIL_PATTERN.test(value)
  );
}

function isApprovedService(value: string) {
  return (
    value === ALL_SERVICES_OPTION ||
    (SERVICE_OPTIONS as readonly string[]).includes(value)
  );
}

export function expandServices(selected: string[]): ServiceOption[] | null {
  if (!Array.isArray(selected) || selected.some((value) => typeof value !== "string")) {
    return null;
  }

  const normalized = selected.map((value) => collapseWhitespace(value));
  if (normalized.some((value) => !value || !isApprovedService(value))) {
    return null;
  }

  const unique = new Set<ServiceOption>();

  if (normalized.includes(ALL_SERVICES_OPTION)) {
    SERVICE_OPTIONS.forEach((service) => unique.add(service));
    return [...unique];
  }

  for (const value of normalized) {
    unique.add(value as ServiceOption);
  }

  return [...unique];
}

function hasUnsafeField(value: string) {
  return hasUnsafeText(value);
}

export function validateWaitlistInput(input: WaitlistInput): {
  data?: ValidatedWaitlist;
  fieldErrors?: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  if (
    typeof input?.fullName !== "string" ||
    typeof input?.phoneNumber !== "string" ||
    typeof input?.email !== "string" ||
    typeof input?.location !== "string" ||
    typeof input?.occupation !== "string" ||
    typeof input?.referralSource !== "string" ||
    !Array.isArray(input?.services)
  ) {
    return {
      fieldErrors: {
        fullName: "Please enter your full name.",
        phoneNumber: "Please enter your phone or WhatsApp number.",
        location: "Please select your city or district.",
        occupation: "Please select your occupation.",
        referralSource: "Please tell us how you heard about Draa.",
        services: "Please select a service of interest.",
      },
    };
  }

  const fullName = collapseWhitespace(input.fullName);
  const location = collapseWhitespace(input.location);
  const email = collapseWhitespace(input.email).toLowerCase();
  const occupation = collapseWhitespace(input.occupation);
  const referralSource = collapseWhitespace(input.referralSource);
  const expandedServices = expandServices(input.services);
  const services = expandedServices ?? [];
  const hasUnapprovedService = input.services.some(
    (value) => typeof value !== "string" || !isApprovedService(collapseWhitespace(value)),
  );

  if (!input.fullName.trim() || !fullName) {
    fieldErrors.fullName = "Please enter your full name.";
  } else if (hasUnsafeField(input.fullName)) {
    fieldErrors.fullName = "Please enter a valid name.";
  } else if (
    fullName.length < WAITLIST_FIELD_LIMITS.fullName.min ||
    fullName.length > WAITLIST_FIELD_LIMITS.fullName.max
  ) {
    fieldErrors.fullName = "Name must be between 2 and 80 characters.";
  } else if (!isSafeNormalizedName(fullName)) {
    fieldErrors.fullName =
      fullName.split(" ").filter((part) => letterCount(part) >= 2).length < 2
        ? "Please enter your full name."
        : "Please enter a valid name.";
  }

  const phoneNumber = normalizePhone(input.phoneNumber);
  if (!collapseWhitespace(input.phoneNumber)) {
    fieldErrors.phoneNumber = "Please enter your phone or WhatsApp number.";
  } else if (hasUnsafeField(input.phoneNumber) || !phoneNumber) {
    fieldErrors.phoneNumber = "Please enter a valid phone or WhatsApp number.";
  }

  if (email && hasUnsafeField(input.email)) {
    fieldErrors.email = "Please enter a valid email address.";
  } else if (email && email.length > WAITLIST_FIELD_LIMITS.email.max) {
    fieldErrors.email = "Email is too long.";
  } else if (email && !isSafeNormalizedEmail(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!location) {
    fieldErrors.location = "Please select your city or district.";
  } else if (
    hasUnsafeField(input.location) ||
    location.length < WAITLIST_FIELD_LIMITS.location.min ||
    location.length > WAITLIST_FIELD_LIMITS.location.max ||
    !(SIERRA_LEONE_LOCATIONS as readonly string[]).includes(location)
  ) {
    fieldErrors.location = "Please select a valid city or district.";
  }

  if (!occupation) {
    fieldErrors.occupation = "Please select your occupation.";
  } else if (
    hasUnsafeField(input.occupation) ||
    occupation.length > WAITLIST_FIELD_LIMITS.occupation.max ||
    !(OCCUPATION_OPTIONS as readonly string[]).includes(occupation)
  ) {
    fieldErrors.occupation = "Please select a valid occupation.";
  }

  if (!referralSource) {
    fieldErrors.referralSource = "Please tell us how you heard about Draa.";
  } else if (
    hasUnsafeField(input.referralSource) ||
    referralSource.length > WAITLIST_FIELD_LIMITS.referralSource.max ||
    !(REFERRAL_SOURCE_OPTIONS as readonly string[]).includes(referralSource)
  ) {
    fieldErrors.referralSource = "Please select a valid option.";
  }

  if (input.services.length === 0) {
    fieldErrors.services = "Please select a service of interest.";
  } else if (
    hasUnapprovedService ||
    !expandedServices ||
    services.length === 0 ||
    input.services.some((value) => typeof value === "string" && hasUnsafeField(value))
  ) {
    fieldErrors.services = "Please select valid services.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  return {
    data: {
      fullName,
      phoneNumber: phoneNumber as string,
      email: email || null,
      location,
      occupation: occupation as OccupationOption,
      referralSource: referralSource as ReferralSourceOption,
      services,
    },
  };
}
