import "server-only";

import { isIP } from "node:net";

function stripPortAndBrackets(value: string) {
  const trimmed = value.trim();

  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    if (end > 1) {
      return trimmed.slice(1, end);
    }
  }

  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(trimmed)) {
    return trimmed.slice(0, trimmed.lastIndexOf(":"));
  }

  return trimmed;
}

export function normalizeIp(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  let ip = stripPortAndBrackets(value).toLowerCase();
  const zoneIndex = ip.indexOf("%");
  if (zoneIndex !== -1) {
    ip = ip.slice(0, zoneIndex);
  }

  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice("::ffff:".length);
    if (isIP(mapped) === 4) {
      return mapped;
    }
  }

  const version = isIP(ip);
  return version === 4 || version === 6 ? ip : null;
}

function firstHeaderIp(value: string | null) {
  if (!value) {
    return null;
  }

  return normalizeIp(value.split(",")[0]);
}

function isVercelRuntime() {
  return process.env.VERCEL === "1";
}

export function getTrustedClientIp(headerList: Headers): string {
  if (isVercelRuntime()) {
    return (
      firstHeaderIp(headerList.get("x-vercel-forwarded-for")) ||
      normalizeIp(headerList.get("x-real-ip")) ||
      firstHeaderIp(headerList.get("x-forwarded-for")) ||
      "unknown"
    );
  }

  // Outside Vercel, forwarded headers can be supplied by the client.
  // Keep a single local identity instead of trusting those values.
  return "unknown";
}
