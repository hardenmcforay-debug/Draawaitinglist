import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  getTrustedOrigins,
  parseOriginValue,
  validateWaitlistBrowserOrigin,
} from "./csrf-origin";
import { publicError } from "./waitlist-errors";

function readProjectFile(relativePath: string) {
  return readFileSync(new URL(`../../${relativePath}`, import.meta.url), "utf8");
}

function headers(init: Record<string, string>) {
  return new Headers(init);
}

function setNodeEnv(value: string | undefined) {
  const env = process.env as Record<string, string | undefined>;
  if (value === undefined) {
    delete env.NODE_ENV;
    return;
  }

  env.NODE_ENV = value;
}

describe("CSRF origin parsing", () => {
  it("parses exact origins and rejects malformed values", () => {
    assert.equal(parseOriginValue("https://draa.app"), "https://draa.app");
    assert.equal(
      parseOriginValue("https://draa.app/join"),
      "https://draa.app",
    );
    assert.equal(parseOriginValue("null"), null);
    assert.equal(parseOriginValue("not-a-url"), null);
    assert.equal(parseOriginValue("javascript:alert(1)"), null);
    assert.equal(parseOriginValue("https://user:pass@draa.app"), null);
    assert.equal(parseOriginValue("https://*.vercel.app"), null);
  });

  it("does not trust lookalike hosts through substring matching", () => {
    const previous = process.env.NODE_ENV;
    setNodeEnv("production");

    try {
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            origin: "https://draa.app.evil.com",
          }),
        ).ok,
        false,
      );
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            origin: "https://evil.com",
            referer: "https://draa.app/",
          }),
        ).ok,
        false,
      );
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "evil.example",
            origin: "https://evil.example",
          }),
        ),
        { ok: false, reason: "untrusted_origin" },
      );
    } finally {
      setNodeEnv(previous);
    }
  });
});

describe("CSRF allowlist and request checks", () => {
  it("accepts a trusted production origin on the matching host", () => {
    const previous = process.env.NODE_ENV;
    setNodeEnv("production");

    try {
      const result = validateWaitlistBrowserOrigin(
        headers({
          host: "draa.app",
          origin: "https://draa.app",
          "sec-fetch-site": "same-origin",
        }),
      );
      assert.equal(result.ok, true);
    } finally {
      setNodeEnv(previous);
    }
  });

  it("rejects unauthorized, missing, and malformed browser origins", () => {
    const previous = process.env.NODE_ENV;
    setNodeEnv("production");

    try {
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            origin: "https://evil.example",
          }),
        ),
        { ok: false, reason: "host_mismatch" },
      );
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
          }),
        ),
        { ok: false, reason: "missing_origin" },
      );
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            origin: "null",
          }),
        ),
        { ok: false, reason: "malformed_origin" },
      );
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            origin: "https://draa.app",
            "sec-fetch-site": "cross-site",
          }),
        ),
        { ok: false, reason: "cross_site" },
      );
    } finally {
      setNodeEnv(previous);
    }
  });

  it("uses Referer only when Origin is absent", () => {
    const previous = process.env.NODE_ENV;
    setNodeEnv("production");

    try {
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            referer: "https://draa.app/#join",
          }),
        ).ok,
        true,
      );
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            referer: "https://evil.example/attack",
          }),
        ),
        { ok: false, reason: "host_mismatch" },
      );
      assert.deepEqual(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            referer: "not-a-url",
          }),
        ),
        { ok: false, reason: "malformed_referer" },
      );
    } finally {
      setNodeEnv(previous);
    }
  });

  it("rejects scheme and port mismatches", () => {
    const previous = process.env.NODE_ENV;
    setNodeEnv("production");

    try {
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa.app",
            origin: "http://draa.app",
          }),
        ).ok,
        false,
      );
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draawaitinglist.vercel.app",
            origin: "https://draawaitinglist.vercel.app:444",
          }),
        ).ok,
        false,
      );
    } finally {
      setNodeEnv(previous);
    }
  });

  it("trusts only the current Vercel deployment URL, not arbitrary previews", () => {
    const previousEnv = process.env.NODE_ENV;
    const previousUrl = process.env.VERCEL_URL;
    setNodeEnv("production");
    process.env.VERCEL_URL = "draa-git-preview-example.vercel.app";

    try {
      const trusted = getTrustedOrigins();
      assert.equal(trusted.has("https://draa-git-preview-example.vercel.app"), true);
      assert.equal(trusted.has("https://some-other-preview.vercel.app"), false);
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "draa-git-preview-example.vercel.app",
            origin: "https://draa-git-preview-example.vercel.app",
          }),
        ).ok,
        true,
      );
      assert.equal(
        validateWaitlistBrowserOrigin(
          headers({
            host: "some-other-preview.vercel.app",
            origin: "https://some-other-preview.vercel.app",
          }),
        ).ok,
        false,
      );
    } finally {
      setNodeEnv(previousEnv);
      if (previousUrl === undefined) {
        delete process.env.VERCEL_URL;
      } else {
        process.env.VERCEL_URL = previousUrl;
      }
    }
  });

  it("allows loopback origins only for loopback hosts", () => {
    assert.equal(
      validateWaitlistBrowserOrigin(
        headers({
          host: "localhost:3010",
          origin: "http://localhost:3010",
        }),
      ).ok,
      true,
    );
    assert.equal(
      validateWaitlistBrowserOrigin(
        headers({
          host: "draa.app",
          origin: "http://localhost:3010",
        }),
      ).ok,
      false,
    );
  });

  it("does not introduce cookies, CSRF tokens, or credentialed CORS", () => {
    const route = readProjectFile("src/app/api/waitlist/route.ts");
    const form = readProjectFile("src/components/waitlist-form.tsx");
    const origin = readProjectFile("src/lib/csrf-origin.ts");

    assert.equal(/headers\.set\(\s*["']Access-Control-Allow-Origin["']/.test(route), false);
    assert.equal(route.includes("Set-Cookie"), false);
    assert.equal(/csrf/i.test(form), false);
    assert.equal(form.includes('credentials: "omit"'), true);
    assert.match(origin, /getTrustedOrigins/);
    assert.match(route, /rejectUntrustedBrowserOrigin/);
    assert.match(route, /export async function GET/);
    assert.match(route, /export async function PUT/);
    assert.match(route, /export async function PATCH/);
    assert.match(route, /export async function DELETE/);
    assert.equal(route.includes("csrfToken"), false);
    const postHandler = route.slice(route.indexOf("export async function POST"));
    assert.equal(
      postHandler.indexOf("rejectUntrustedBrowserOrigin") <
        postHandler.indexOf("registerWaitlist"),
      true,
    );
  });

  it("keeps forbidden CSRF responses free of submitted personal information", () => {
    const failure = publicError("forbidden");
    const serialized = JSON.stringify(failure);

    assert.equal(serialized.includes("076123456"), false);
    assert.equal(serialized.includes("Aminata"), false);
    assert.equal(failure.error, "This request is not allowed.");
  });
});
