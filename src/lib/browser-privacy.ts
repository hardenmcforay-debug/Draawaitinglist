export const WAITLIST_PRIVATE_CACHE_CONTROL = "private, no-store";

export function stripSearchFromUrl(href: string) {
  try {
    const url = new URL(href);
    if (!url.search) {
      return null;
    }

    url.search = "";
    return `${url.pathname}${url.hash}`;
  } catch {
    return null;
  }
}

export function historyStateContainsSearch(state: unknown) {
  if (state == null) {
    return false;
  }

  try {
    const serialized = JSON.stringify(state);
    return (
      /renderedSearch":"\?[^"]*"/.test(serialized) ||
      /\?(?:fullName|phoneNumber|email|location|occupation|referralSource|services)=/i.test(
        serialized,
      )
    );
  } catch {
    return false;
  }
}

export function cleanedPathFromLocation(location: {
  href: string;
  pathname: string;
  hash: string;
}) {
  return stripSearchFromUrl(location.href) ?? `${location.pathname}${location.hash}`;
}

export function shouldStripSearchFromPathname(pathname: string) {
  return !(
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/images/") ||
    pathname === "/sw.js" ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  );
}
