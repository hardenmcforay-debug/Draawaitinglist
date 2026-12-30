export const SITE_NAME = "Draa";
export const SITE_TAGLINE = "Everyday services. One platform. Endless possibilities.";
export const SITE_DESCRIPTION =
  "Draa is an upcoming digital platform in Sierra Leone, being built to bring everyday services together in one convenient place — from travel bookings to financial services.";

export const WAITLIST_ANCHOR = "join";

function isLocalHostname(hostname: string) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname.endsWith(".local")
  );
}

export function getSiteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    "draa.app";
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "https://draa.app";
    }

    // Public canonical URLs must stay on HTTPS. Local development may use HTTP.
    if (url.protocol === "http:" && !isLocalHostname(url.hostname)) {
      url.protocol = "https:";
    }

    return url.origin;
  } catch {
    return "https://draa.app";
  }
}

export const SOCIAL_LINKS = [
  { id: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@harden.foray" },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/cforay_draa" },
  { id: "facebook", label: "Facebook", href: "https://www.facebook.com/profile.php?id=61591662050011" },
  { id: "whatsapp", label: "WhatsApp", href: "https://wa.me/+23270452122" },
] as const;

export const SERVICE_OPTIONS = [
  "Bus Booking",
  "Financial Transactions",
  "City Ride Booking",
  "Bill Payments",
  "Flight Booking",
  "Boat & Ferry",
  "Draa Card",
] as const;

export const ALL_SERVICES_OPTION = "All Services";

export const OCCUPATION_OPTIONS = [
  "Student",
  "Employed",
  "Business Owner/Entrepreneur",
  "Self-employed/Freelancer",
  "Government Worker",
  "Unemployed",
  "Other",
] as const;

export const REFERRAL_SOURCE_OPTIONS = [
  "TikTok",
  "Instagram",
  "Facebook",
  "Friends",
  "Others",
] as const;

export type OccupationOption = (typeof OCCUPATION_OPTIONS)[number];

export type ReferralSourceOption = (typeof REFERRAL_SOURCE_OPTIONS)[number];

export type ServiceOption = (typeof SERVICE_OPTIONS)[number];

export const SIERRA_LEONE_LOCATIONS = [
  "Freetown",
  "Western Area Urban",
  "Western Area Rural",
  "Bo",
  "Kenema",
  "Makeni",
  "Koidu",
  "Port Loko",
  "Lunsar",
  "Magburaka",
  "Kabala",
  "Kailahun",
  "Kambia",
  "Moyamba",
  "Pujehun",
  "Bonthe",
  "Bombali",
  "Tonkolili",
  "Kono",
  "Koinadugu",
  "Falaba",
  "Karene",
] as const;
