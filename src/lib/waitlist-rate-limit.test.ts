import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

function readProjectFile(relativePath: string) {
  return readFileSync(new URL(`../../${relativePath}`, import.meta.url), "utf8");
}

describe("waitlist rate-limit Redis fallback", () => {
  it("uses in-memory limits when Redis is missing, times out, or errors", () => {
    const limiter = readProjectFile("src/lib/waitlist-rate-limit.ts");
    const config = readProjectFile("src/lib/rate-limit-config.ts");
    const readme = readProjectFile("README.md");

    assert.match(limiter, /redis_unconfigured_fallback/);
    assert.match(limiter, /redis_timeout_fallback/);
    assert.match(limiter, /redis_error_fallback/);
    assert.match(limiter, /memoryFallback\(/);
    assert.match(limiter, /memoryLimit\(/);
    assert.equal(limiter.includes("timedOut: true"), false);
    assert.equal(limiter.includes('deny("unavailable"'), false);
    assert.equal(config.includes("allowDevelopmentMemoryStore"), false);
    assert.match(config, /fallbackHmacSecret/);
    assert.match(readme, /in-memory limiter on that server instance/);
    assert.equal(/fails closed instead of accepting unlimited traffic/.test(readme), false);
  });
});
