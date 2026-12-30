import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js strips the internal `_rsc` query parameter before Proxy runs, so any
// remaining search string on a page request is visitor-controlled and may hold
// waitlist personal information. Redirect to the same path without that data so
// it is not rendered into HTML, RSC payloads, or a shareable page URL.
export function proxy(request: NextRequest) {
  if (!request.nextUrl.search) {
    return NextResponse.next();
  }

  const cleanUrl = request.nextUrl.clone();
  cleanUrl.search = "";

  const response = NextResponse.redirect(cleanUrl, 307);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Pragma", "no-cache");
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|images/|sw\\.js|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
  ],
};
