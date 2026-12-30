import os from "node:os";

const PRODUCTION_ORIGINS = [
  "https://draa.app",
  "https://www.draa.app",
  "https://draawaitinglist.vercel.app",
] as const;

export type OriginCheckResult =
  | { ok: true; origin: string }
  | {
      ok: false;
      reason:
        | "cross_site"
        | "malformed_origin"
        | "untrusted_origin"
        | "malformed_referer"
        | "untrusted_referer"
        | "missing_origin"
        | "host_mismatch";
    };

function isHttpProtocol(protocol: string) {
  return protocol === "http:" || protocol === "https:";
}

export function parseOriginValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") {
    return null;
  }

  try {
    const url = new URL(trimmed);
    if (
      !isHttpProtocol(url.protocol) ||
      url.username ||
      url.password ||
      !url.hostname ||
      url.hostname.includes("*")
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

function addConfiguredOrigin(target: Set<string>, value: string | undefined) {
  const raw = value?.trim();
  if (!raw) {
    return;
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const origin = parseOriginValue(withProtocol);
  if (!origin) {
    return;
  }

  if (process.env.NODE_ENV === "production" && origin.startsWith("http://")) {
    const hostname = new URL(origin).hostname;
    if (!isLoopbackHostname(hostname)) {
      return;
    }
  }

  target.add(origin);
}

function isLoopbackHostname(hostname: string) {
  const normalized = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1"
  );
}

function hostnameFromHostHeader(hostHeader: string | null) {
  if (!hostHeader) {
    return null;
  }

  const host = hostHeader.trim().toLowerCase();
  if (
    !host ||
    host.includes("/") ||
    host.includes("\\") ||
    host.includes("@") ||
    host.includes(" ")
  ) {
    return null;
  }

  try {
    return new URL(`http://${host}`).hostname.replace(/^\[|\]$/g, "");
  } catch {
    return null;
  }
}

function hostFromHostHeader(hostHeader: string | null) {
  if (!hostHeader) {
    return null;
  }

  const host = hostHeader.trim().toLowerCase();
  if (
    !host ||
    host.includes("/") ||
    host.includes("\\") ||
    host.includes("@") ||
    host.includes(" ")
  ) {
    return null;
  }

  try {
    return new URL(`http://${host}`).host;
  } catch {
    return null;
  }
}

function currentLanHosts() {
  const hosts = new Set<string>();

  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses ?? []) {
      const family = String(address.family);
      if ((family === "IPv4" || family === "4") && !address.internal) {
        hosts.add(address.address);
      }
    }
  }

  return hosts;
}

export function getTrustedOrigins() {
  const origins = new Set<string>(PRODUCTION_ORIGINS);

  addConfiguredOrigin(origins, process.env.NEXT_PUBLIC_SITE_URL);
  addConfiguredOrigin(origins, process.env.VERCEL_PROJECT_PRODUCTION_URL);
  addConfiguredOrigin(origins, process.env.VERCEL_URL);
  addConfiguredOrigin(origins, process.env.VERCEL_BRANCH_URL);

  for (const extra of (process.env.WAITLIST_ALLOWED_ORIGINS ?? "").split(",")) {
    addConfiguredOrigin(origins, extra);
  }

  return origins;
}

function isDevelopmentLanOrigin(origin: string, requestHost: string | null) {
  if (process.env.NODE_ENV === "production" || !requestHost) {
    return false;
  }

  try {
    const url = new URL(origin);
    return (
      currentLanHosts().has(url.hostname) &&
      url.host === requestHost &&
      (url.protocol === "http:" || url.protocol === "https:")
    );
  } catch {
    return false;
  }
}

function isTrustedLoopbackOrigin(origin: string, requestHost: string | null) {
  if (!requestHost) {
    return false;
  }

  try {
    const url = new URL(origin);
    const hostName = hostnameFromHostHeader(requestHost);
    return Boolean(
      hostName &&
        isLoopbackHostname(url.hostname) &&
        isLoopbackHostname(hostName) &&
        url.host === requestHost,
    );
  } catch {
    return false;
  }
}

export function isTrustedOrigin(origin: string, hostHeader: string | null) {
  const requestHost = hostFromHostHeader(hostHeader);
  if (!requestHost) {
    return false;
  }

  try {
    if (new URL(origin).host !== requestHost) {
      return false;
    }
  } catch {
    return false;
  }

  return (
    getTrustedOrigins().has(origin) ||
    isTrustedLoopbackOrigin(origin, requestHost) ||
    isDevelopmentLanOrigin(origin, requestHost)
  );
}

function originFromReferer(referer: string) {
  return parseOriginValue(referer);
}

export function validateWaitlistBrowserOrigin(
  headers: Headers,
): OriginCheckResult {
  const fetchSite = headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite === "cross-site") {
    return { ok: false, reason: "cross_site" };
  }

  const hostHeader = headers.get("host");
  const originHeader = headers.get("origin");

  if (originHeader !== null && originHeader.trim() !== "") {
    const origin = parseOriginValue(originHeader);
    if (!origin) {
      return { ok: false, reason: "malformed_origin" };
    }

    if (!isTrustedOrigin(origin, hostHeader)) {
      const requestHost = hostFromHostHeader(hostHeader);
      if (requestHost && new URL(origin).host !== requestHost) {
        return { ok: false, reason: "host_mismatch" };
      }
      return { ok: false, reason: "untrusted_origin" };
    }

    return { ok: true, origin };
  }

  const refererHeader = headers.get("referer");
  if (refererHeader !== null && refererHeader.trim() !== "") {
    const origin = originFromReferer(refererHeader);
    if (!origin) {
      return { ok: false, reason: "malformed_referer" };
    }

    if (!isTrustedOrigin(origin, hostHeader)) {
      const requestHost = hostFromHostHeader(hostHeader);
      if (requestHost && new URL(origin).host !== requestHost) {
        return { ok: false, reason: "host_mismatch" };
      }
      return { ok: false, reason: "untrusted_referer" };
    }

    return { ok: true, origin };
  }

  return { ok: false, reason: "missing_origin" };
}
