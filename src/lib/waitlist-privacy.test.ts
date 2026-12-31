import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  cleanedPathFromLocation,
  historyStateContainsSearch,
  shouldStripSearchFromPathname,
  stripSearchFromUrl,
  WAITLIST_PRIVATE_CACHE_CONTROL,
} from "./browser-privacy";
import { publicError } from "./waitlist-errors";

function readProjectFile(relativePath: string) {
  return readFileSync(new URL(`../../${relativePath}`, import.meta.url), "utf8");
}

describe("browser privacy helpers", () => {
  it("strips query strings that could retain personal information", () => {
    assert.equal(
      stripSearchFromUrl(
        "https://draa.app/?fullName=Aminata&phoneNumber=076123456#join",
      ),
      "/#join",
    );
    assert.equal(stripSearchFromUrl("https://draa.app/#join"), null);
    assert.equal(
      cleanedPathFromLocation({
        href: "https://draa.app/#join",
        pathname: "/",
        hash: "#join",
      }),
      "/#join",
    );
    assert.equal(
      historyStateContainsSearch({
        renderedSearch: "?fullName=Aminata&phoneNumber=076123456",
      }),
      true,
    );
    assert.equal(
      historyStateContainsSearch({
        tree: ["", { children: ["__PAGE__", {}, null, null, 0, "?email=amina@example.com"] }],
      }),
      true,
    );
    assert.equal(historyStateContainsSearch({ draaWaitlistForm: true }), false);
    assert.equal(shouldStripSearchFromPathname("/"), true);
    assert.equal(shouldStripSearchFromPathname("/privacy"), true);
    assert.equal(shouldStripSearchFromPathname("/api/waitlist"), false);
    assert.equal(shouldStripSearchFromPathname("/_next/image"), false);
  });

  it("keeps waitlist API responses private and uncached", () => {
    assert.equal(WAITLIST_PRIVATE_CACHE_CONTROL, "private, no-store");
  });

  it("does not return submitted personal information in public errors", () => {
    const failure = publicError("duplicate_phone", {
      phoneNumber: "This number is already on our waiting list.",
    });
    const serialized = JSON.stringify(failure);

    assert.equal(serialized.includes("076123456"), false);
    assert.equal(serialized.includes("Aminata"), false);
    assert.equal(failure.ok, false);
    assert.equal("fullName" in failure, false);
    assert.equal("phoneNumber" in failure, false);
  });
});

describe("browser storage and cache boundaries", () => {
  it("does not write waitlist fields to persistent browser storage APIs", () => {
    const sources = [
      "src/components/waitlist-form.tsx",
      "src/components/network-status.tsx",
      "src/app/layout.tsx",
      "public/sw.js",
    ].map(readProjectFile);

    for (const source of sources) {
      assert.equal(source.includes("localStorage"), false);
      assert.equal(source.includes("sessionStorage"), false);
      assert.equal(source.includes("indexedDB"), false);
      assert.equal(source.includes("document.cookie"), false);
    }
  });

  it("keeps the waitlist form on POST and clears values after success", () => {
    const form = readProjectFile("src/components/waitlist-form.tsx");

    assert.match(form, /method="post"/);
    assert.match(form, /cache:\s*"no-store"/);
    assert.match(form, /credentials:\s*"omit"/);
    assert.match(form, /clearSensitiveFormState\(\)/);
    assert.equal(form.includes("console.log"), false);
    assert.equal(form.includes("console.info"), false);
  });

  it("prevents the service worker from caching API or query-string requests", () => {
    const worker = readProjectFile("public/sw.js");

    assert.match(worker, /request\.method !== "GET"/);
    assert.match(worker, /\/api\//);
    assert.match(worker, /url\.search/);
    assert.equal(worker.includes("localStorage"), false);
  });

  it("redirects page requests that carry query strings before render", () => {
    const proxy = readProjectFile("src/proxy.ts");

    assert.match(proxy, /export function proxy/);
    assert.match(proxy, /cleanUrl\.search = ""/);
    assert.match(proxy, /NextResponse\.redirect/);
    assert.match(proxy, /private, no-store/);
    assert.match(proxy, /_next\/image/);
    assert.match(proxy, /api\//);
  });

  it("states that the site does not use cookies", () => {
    const privacy = readProjectFile("src/app/privacy/page.tsx");
    assert.match(privacy, /This site does not use cookies/);
    assert.match(privacy, /Last updated 31 December 2026/);
  });

  it("keeps Supabase credentials and inserts on the server", () => {
    const supabase = readProjectFile("src/lib/supabase.ts");
    const form = readProjectFile("src/components/waitlist-form.tsx");

    assert.match(supabase, /import "server-only"/);
    assert.match(supabase, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.equal(/\.insert\([\s\S]*\)\s*\.select\(/.test(supabase), false);
    assert.equal(form.includes("SUPABASE_SERVICE_ROLE_KEY"), false);
    assert.equal(form.includes("NEXT_PUBLIC_SUPABASE_ANON_KEY"), false);
  });
});
