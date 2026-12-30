import {
  OCCUPATION_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  SERVICE_OPTIONS,
  SIERRA_LEONE_LOCATIONS,
} from "./constants";
import {
  hasUnsafeText,
  isNormalizedPhoneNumber,
  isSafeNormalizedEmail,
  isSafeNormalizedName,
} from "./validations";

export type SafeWaitlistInsertRow = {
  full_name: string;
  phone_number: string;
  email: string | null;
  location: string;
  occupation: string;
  referral_source: string;
  services_of_interest: string[];
};

function isAllowedValue(value: string, allowed: readonly string[]) {
  return allowed.includes(value);
}

function hasUniqueApprovedServices(services: string[]) {
  if (
    services.length < 1 ||
    services.length > SERVICE_OPTIONS.length
  ) {
    return false;
  }

  const unique = new Set<string>();
  for (const service of services) {
    if (
      typeof service !== "string" ||
      hasUnsafeText(service) ||
      !isAllowedValue(service, SERVICE_OPTIONS) ||
      unique.has(service)
    ) {
      return false;
    }
    unique.add(service);
  }

  return true;
}

export function isSafeWaitlistInsertRow(row: SafeWaitlistInsertRow) {
  if (
    !row ||
    typeof row !== "object" ||
    typeof row.full_name !== "string" ||
    typeof row.phone_number !== "string" ||
    typeof row.location !== "string" ||
    typeof row.occupation !== "string" ||
    typeof row.referral_source !== "string" ||
    !Array.isArray(row.services_of_interest)
  ) {
    return false;
  }

  if (!isSafeNormalizedName(row.full_name)) {
    return false;
  }

  if (!isNormalizedPhoneNumber(row.phone_number)) {
    return false;
  }

  if (
    row.email !== null &&
    (typeof row.email !== "string" || !isSafeNormalizedEmail(row.email))
  ) {
    return false;
  }

  if (
    hasUnsafeText(row.location) ||
    !isAllowedValue(row.location, SIERRA_LEONE_LOCATIONS)
  ) {
    return false;
  }

  if (
    hasUnsafeText(row.occupation) ||
    !isAllowedValue(row.occupation, OCCUPATION_OPTIONS)
  ) {
    return false;
  }

  if (
    hasUnsafeText(row.referral_source) ||
    !isAllowedValue(row.referral_source, REFERRAL_SOURCE_OPTIONS)
  ) {
    return false;
  }

  return hasUniqueApprovedServices(row.services_of_interest);
}
