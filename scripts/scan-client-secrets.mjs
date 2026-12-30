import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PRIVATE_ENV_NAMES = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_HMAC_SECRET",
];

function readEnvFile(path) {
  const values = {};
  if (!existsSync(path)) {
    return values;
  }

  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eq = trimmed.indexOf("=");
    if (eq < 1) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }

  return values;
}

function walk(dir, files = []) {
  if (!existsSync(dir)) {
    return files;
  }

  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      walk(path, files);
      continue;
    }
    files.push(path);
  }

  return files;
}

const env = {
  ...readEnvFile(".env"),
  ...readEnvFile(".env.local"),
  ...readEnvFile(".env.production"),
};

const privateValues = PRIVATE_ENV_NAMES.map((name) => env[name]?.trim()).filter(
  (value) => value && value.length >= 8,
);

const publicRoots = [".next/static", "public"];
const files = publicRoots.flatMap((root) => walk(root));
const findings = {
  scannedFiles: files.length,
  privateValueHits: 0,
  privateNameHits: 0,
  supabaseSecretPrefixHits: 0,
  jwtLikeHits: 0,
  sourceMaps: 0,
};

for (const file of files) {
  if (file.endsWith(".map")) {
    findings.sourceMaps += 1;
  }

  if (!/\.(js|css|html|json|txt|map|webmanifest)$/i.test(file)) {
    continue;
  }

  const contents = readFileSync(file, "utf8");
  if (privateValues.some((value) => contents.includes(value))) {
    findings.privateValueHits += 1;
  }
  if (PRIVATE_ENV_NAMES.some((name) => contents.includes(name))) {
    findings.privateNameHits += 1;
  }
  if (/sb_secret_[A-Za-z0-9_-]+/.test(contents)) {
    findings.supabaseSecretPrefixHits += 1;
  }
  if (/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(contents)) {
    findings.jwtLikeHits += 1;
  }
}

console.log(JSON.stringify(findings));

if (
  findings.privateValueHits ||
  findings.supabaseSecretPrefixHits ||
  findings.jwtLikeHits
) {
  process.exitCode = 1;
}
