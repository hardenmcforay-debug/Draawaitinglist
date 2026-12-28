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
} from "@/lib/constants";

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

const NAME_PATTERN = /^[\p{L}][\p{L}\s'.-]{1,79}$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

function collapseWhitespace(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s()-]/g, "");

  if (/^0\d{8}$/.test(compact)) {
    return `+232${compact.slice(1)}`;
  }

  if (compact.startsWith("+232")) {
    return /^\+232\d{8}$/.test(compact) ? compact : null;
  }

  if (/^\+\d+$/.test(compact)) {
    const phone = parsePhoneNumberFromString(compact);
    return phone?.isValid() ? phone.number : null;
  }

  return null;
}

function expandServices(selected: string[]): ServiceOption[] {
  const unique = new Set<ServiceOption>();

  if (selected.includes(ALL_SERVICES_OPTION)) {
    SERVICE_OPTIONS.forEach((service) => unique.add(service));
    return [...unique];
  }

  for (const value of selected) {
    if ((SERVICE_OPTIONS as readonly string[]).includes(value)) {
      unique.add(value as ServiceOption);
    }
  }

  return [...unique];
}

export function validateWaitlistInput(input: WaitlistInput): {
  data?: ValidatedWaitlist;
  fieldErrors?: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};
  const fullName = collapseWhitespace(input.fullName);
  const location = collapseWhitespace(input.location);
  const email = collapseWhitespace(input.email).toLowerCase();
  const occupation = collapseWhitespace(input.occupation);
  const referralSource = collapseWhitespace(input.referralSource);
  const services = expandServices(input.services);

  if (!fullName) {
    fieldErrors.fullName = "Please enter your full name.";
  } else if (fullName.length < 2 || fullName.length > 80) {
    fieldErrors.fullName = "Name must be between 2 and 80 characters.";
  } else if (!NAME_PATTERN.test(fullName)) {
    fieldErrors.fullName = "Please enter a valid name.";
  } else if (
    fullName.split(" ").filter((part) => part.replace(/[^\p{L}]/gu, "").length >= 2)
      .length < 2
  ) {
    fieldErrors.fullName = "Please enter your full name.";
  }

  const phoneNumber = normalizePhone(input.phoneNumber);
  if (!collapseWhitespace(input.phoneNumber)) {
    fieldErrors.phoneNumber = "Please enter your phone or WhatsApp number.";
  } else if (!phoneNumber) {
    fieldErrors.phoneNumber =
      "Enter a valid number";
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (email && email.length > 120) {
    fieldErrors.email = "Email is too long.";
  }

  if (!location) {
    fieldErrors.location = "Please select your city or district.";
  } else if (!(SIERRA_LEONE_LOCATIONS as readonly string[]).includes(location)) {
    fieldErrors.location = "Please select a valid city or district.";
  }

  if (!occupation) {
    fieldErrors.occupation = "Please select your occupation.";
  } else if (!(OCCUPATION_OPTIONS as readonly string[]).includes(occupation)) {
    fieldErrors.occupation = "Please select a valid occupation.";
  }

  if (!referralSource) {
    fieldErrors.referralSource = "Please tell us how you heard about Draa.";
  } else if (
    !(REFERRAL_SOURCE_OPTIONS as readonly string[]).includes(referralSource)
  ) {
    fieldErrors.referralSource = "Please select a valid option.";
  }

  if (services.length === 0) {
    fieldErrors.services = "Please select a service of interest.";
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
