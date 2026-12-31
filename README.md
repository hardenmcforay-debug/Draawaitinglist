# Draa Waiting List

Official pre-launch waiting-list website for **Draa**, an upcoming digital multi-service platform in Sierra Leone.

This is a one-page Next.js site that collects early-interest registrations in Supabase.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Lucide React
- Supabase (`draa_waitlist` table, RLS enabled)

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env.local
```

3. Fill in:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Optional:

```
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

Keep `SUPABASE_SERVICE_ROLE_KEY` on the server only. Never prefix it with `NEXT_PUBLIC_`, and never expose it to the browser.

Public variables are limited to `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`. Private variables are `SUPABASE_SERVICE_ROLE_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `RATE_LIMIT_HMAC_SECRET`. The browser never needs the Supabase publishable key, because registration goes through `/api/waitlist`.

Use HTTPS for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SITE_URL`, and `UPSTASH_REDIS_REST_URL`. Public site URLs that are accidentally set to `http://` are upgraded to `https://`, except for local development hosts.

4. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase SQL setup

Registrations will not save until this migration has been run.

1. Open the [Supabase Dashboard](https://supabase.com/dashboard).
2. Select the Draa project.
3. Go to **SQL Editor**.
4. Paste and run `supabase/migrations/001_draa_waitlist.sql`.
5. If the table already exists from an earlier setup, also run `supabase/migrations/002_draa_waitlist_occupation.sql`.
6. If the table already exists from an earlier setup, also run `supabase/migrations/003_draa_waitlist_referral_source.sql`.
7. If `003` already ran before Others was added, also run `supabase/migrations/004_draa_waitlist_referral_source_options.sql`.
8. If `004` already ran with WhatsApp included, also run `supabase/migrations/005_draa_waitlist_referral_source_without_whatsapp.sql`.
9. After `SUPABASE_SERVICE_ROLE_KEY` is configured on the server, run `supabase/migrations/006_draa_waitlist_lock_public_access.sql`.

The migrations:

- Create `public.draa_waitlist`
- Enable Row Level Security
- Keep public **SELECT**, **UPDATE**, and **DELETE** blocked
- After migration `006`, also block public **INSERT** so registrations can be written only by the server
- Add unique protection on phone number, and on email when provided
- Store the selected occupation in the `occupation` column
- Store how the person heard about Draa in the `referral_source` column

## Vercel deployment

1. Push this repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add these environment variables in **Project Settings → Environment Variables**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service role key |
| `NEXT_PUBLIC_SITE_URL` | The live site URL, e.g. `https://draa.app` |
| `WAITLIST_ALLOWED_ORIGINS` | Optional comma-separated extra trusted origins. Do not use wildcards. |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `RATE_LIMIT_HMAC_SECRET` | Long random server-only secret for rate-limit key hashing |

Mark `SUPABASE_SERVICE_ROLE_KEY`, `UPSTASH_REDIS_REST_TOKEN`, and `RATE_LIMIT_HMAC_SECRET` as sensitive in Vercel. Keep Production and Preview values separate. Do not put private credentials in `NEXT_PUBLIC_` variables.

4. Deploy.
5. Confirm the SQL migration has been executed in Supabase before testing live registrations.

## Security notes

- The browser never talks to Supabase directly. Registration goes through `/api/waitlist`.
- Public visitors may submit a new registration only. They cannot read, update, delete, or look up waiting-list records.
- The registration endpoint accepts only the expected form fields. Record IDs and other unexpected parameters are rejected.
- After migration `006`, the publishable/anon key cannot insert, read, update, or delete waiting-list rows.
- The service role key stays on the server and is used only to insert registrations. The server helper cannot select, update, or delete rows.
- Duplicate phone numbers (and emails, when supplied) are rejected.
- Registration is rate limited on the server by IP address and hashed phone number.
- `/api/waitlist` accepts JSON `POST` only. Other methods, oversized bodies, unexpected fields, and untrusted browser origins are rejected.
- State-changing waitlist requests must present a trusted `Origin`, or a trusted `Referer` when `Origin` is absent. Missing or malformed origin information is rejected. Preview deployments trust only the current Vercel deployment URL, not every `*.vercel.app` host.
- Draa does not use public login cookies, so waitlist CSRF protection relies on origin checks rather than CSRF tokens. Cross-origin browser access is not enabled.
- API responses are not cached and do not include database records or internal error details.
- Production prefers Upstash Redis for shared rate limiting. If Redis is missing, times out, or errors, registration continues with an in-memory limiter on that server instance. The homepage stays up and signup is not blocked by a Redis outage.
- Production also requires `SUPABASE_SERVICE_ROLE_KEY`. The public anon key is not used for inserts in production.
- Private credentials stay in server-only modules. Public `NEXT_PUBLIC_` variables must never hold a service-role, Redis, or HMAC secret. If a privileged key is placed on a public variable, registration fails closed.
- Review submissions from the Supabase Table Editor.
- Vercel redirects HTTP requests to HTTPS with a permanent `308` response and preserves the path and query string. Do not add a second HTTP-to-HTTPS redirect in Next.js.
- Canonical, Open Graph, sitemap, and robots URLs are generated as HTTPS origins.
- HSTS is sent as `max-age=31536000; includeSubDomains` without preload. Confirm every relevant subdomain supports HTTPS before enabling preload.

## Traffic protection

Application rate limits reduce automated waitlist abuse. They are not a substitute for Vercel DDoS mitigation.

Default registration limits:

| Limit | Default |
| --- | --- |
| IP burst | 3 requests / 10 seconds |
| IP window | 12 requests / 10 minutes |
| IP hour | 40 requests / hour |
| Phone window | 3 valid submissions / 10 minutes |

These defaults leave room for shared mobile networks and form retries. Override them with the `RATE_LIMIT_*` environment variables if needed.

If Redis is missing or unavailable, `/api/waitlist` keeps accepting registrations and applies the same numeric limits in memory on that server instance. Redis remains the preferred shared store across instances.

### Vercel dashboard

These settings cannot be verified from the repository and must be configured in the Vercel project:

1. Confirm Firewall is available for the project. Automatic DDoS mitigation is provided by Vercel on all plans.
2. Add a WAF rate-limit rule for `POST /api/waitlist`. Hobby projects can keep one rate-limit rule. Start with Log, then switch to 429.
3. Set Bot Protection to Log first. Move it to Challenge only after confirming normal browsers and monitors still work.
4. Leave Attack Mode off unless the site is under a targeted attack. Attack Mode challenges visitors and can disrupt people on slow or unstable connections.
5. Add `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_HMAC_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` in Project Settings → Environment Variables.

Do not pause Vercel system mitigations except for a short, deliberate maintenance window.

### Incident response

If Draa is under a suspected flood or registration abuse:

1. Open Vercel Firewall → Traffic and compare request volume, paths, status codes, and countries with normal traffic.
2. Enable Attack Mode for 1 hour if the flood is still reaching the app.
3. Publish a WAF deny or rate-limit rule for abusive paths, starting with `/api/waitlist`.
4. Check Vercel function logs for spikes in `rate_limit`, `unavailable`, and `database` waitlist events. Logs use hashed client fingerprints, not raw IP addresses, phone numbers, or emails.
5. Check Supabase for a sudden insert spike. If public inserts are still possible, run `006_draa_waitlist_lock_public_access.sql` immediately after confirming the service-role key is configured.
6. Keep Attack Mode and emergency WAF rules only as long as needed, then return Bot Protection to the previously verified mode.
7. Keep rate limits on. A Redis outage falls back to in-memory limits so signup stays available; it does not turn limiting off.

## Replacing the logo

The current mark is a text-based wordmark in `src/components/logo.tsx`. Swap the SVG and wordmark there when the official Draa logo is ready.
