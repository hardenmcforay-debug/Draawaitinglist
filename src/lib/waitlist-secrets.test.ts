import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, it } from "node:test";

function readProjectFile(relativePath: string) {
  return readFileSync(new URL(`../../${relativePath}`, import.meta.url), "utf8");
}

function projectPath(relativePath: string) {
  return new URL(`../../${relativePath}`, import.meta.url);
}

function walk(relativeDir: string, files: string[] = []) {
  const absolute = projectPath(relativeDir);
  for (const entry of readdirSync(absolute)) {
    const relativePath = `${relativeDir}/${entry}`.replace(/\\/g, "/");
    const stats = statSync(projectPath(relativePath));
    if (stats.isDirectory()) {
      if (entry === "node_modules" || entry === ".next") {
        continue;
      }
      walk(relativePath, files);
      continue;
    }

    files.push(relativePath);
  }

  return files;
}

const PRIVATE_ENV_NAMES = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_HMAC_SECRET",
];

describe("secret exposure guards", () => {
  it("keeps private environment files out of Git", () => {
    const gitignore = readProjectFile(".gitignore");
    assert.match(gitignore, /^\.env$/m);
    assert.match(gitignore, /^\.env\.\*$/m);
    assert.match(gitignore, /^!\.env\.example$/m);
  });

  it("keeps .env.example limited to names and safe placeholders", () => {
    const example = readProjectFile(".env.example");
    assert.equal(/sb_secret_/.test(example), false);
    assert.equal(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(example), false);
    assert.match(example, /^SUPABASE_SERVICE_ROLE_KEY=$/m);
    assert.match(example, /^UPSTASH_REDIS_REST_TOKEN=$/m);
    assert.match(example, /^RATE_LIMIT_HMAC_SECRET=$/m);
    assert.equal(/NEXT_PUBLIC_.*(SERVICE_ROLE|SECRET|TOKEN|HMAC)/.test(example), false);
  });

  it("does not hardcode credentials in application source", () => {
    const files = walk("src").filter((file) => /\.(ts|tsx|js|mjs)$/.test(file));
    for (const file of files) {
      const source = readProjectFile(file);
      assert.equal(
        /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(source),
        false,
        file,
      );
      assert.equal(/sb_secret_[A-Za-z0-9_-]+/.test(source), false, file);
      assert.equal(/sb_publishable_[A-Za-z0-9_-]+/.test(source), false, file);
    }
  });

  it("keeps privileged modules on the server-only boundary", () => {
    for (const file of [
      "src/lib/supabase.ts",
      "src/lib/secret-boundary.ts",
      "src/lib/waitlist-register.ts",
      "src/lib/waitlist-request.ts",
      "src/lib/waitlist-rate-limit.ts",
      "src/lib/rate-limit-config.ts",
      "src/lib/waitlist-log.ts",
      "src/lib/client-ip.ts",
    ]) {
      assert.match(readProjectFile(file), /import "server-only"/);
    }
  });

  it("keeps client components free of private credentials", () => {
    const clientFiles = walk("src").filter((file) => {
      if (!/\.(ts|tsx)$/.test(file) || file.endsWith(".test.ts")) {
        return false;
      }
      return readProjectFile(file).includes('"use client"');
    });

    assert.ok(clientFiles.length > 0);

    for (const file of clientFiles) {
      const source = readProjectFile(file);
      for (const name of PRIVATE_ENV_NAMES) {
        assert.equal(source.includes(name), false, `${file} ${name}`);
      }
      assert.equal(source.includes("NEXT_PUBLIC_SUPABASE_ANON_KEY"), false, file);
      assert.equal(source.includes("@/lib/supabase"), false, file);
      assert.equal(source.includes("@/lib/secret-boundary"), false, file);
      assert.equal(source.includes("@/lib/rate-limit-config"), false, file);
    }
  });

  it("refuses privileged keys on public Supabase variables", () => {
    const boundary = readProjectFile("src/lib/secret-boundary.ts");
    const supabase = readProjectFile("src/lib/supabase.ts");
    assert.match(boundary, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
    assert.match(boundary, /sb_secret_/);
    assert.match(boundary, /service_role/);
    assert.match(supabase, /hasSecretBoundaryViolation/);
    assert.match(supabase, /credentialLooksPrivileged/);
  });
});
