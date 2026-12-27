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
```

Optional:

```
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

Use the **anon / publishable** key only. Never add the Supabase service role key to this project.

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

The migration:

- Creates `public.draa_waitlist`
- Enables Row Level Security
- Allows anonymous **INSERT** only
- Blocks anonymous **SELECT**, **UPDATE**, and **DELETE**
- Adds unique protection on phone number, and on email when provided
- Stores the selected occupation in the `occupation` column
- Stores how the person heard about Draa in the `referral_source` column

## Vercel deployment

1. Push this repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add these environment variables in **Project Settings → Environment Variables**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/publishable key |
| `NEXT_PUBLIC_SITE_URL` | The live site URL, e.g. `https://draa.app` |

4. Deploy.
5. Confirm the SQL migration has been executed in Supabase before testing live registrations.

## Security notes

- The browser and server actions use only the public anon key.
- Personal waitlist data is not readable through public policies.
- Duplicate phone numbers (and emails, when supplied) are rejected.
- Review submissions from the Supabase Table Editor, or a private service-role backend that is not part of this site.

## Replacing the logo

The current mark is a text-based wordmark in `src/components/logo.tsx`. Swap the SVG and wordmark there when the official Draa logo is ready.
