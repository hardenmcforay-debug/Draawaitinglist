-- Lock public access to the Draa waiting list.
-- Run this only after the Next.js server is inserting with SUPABASE_SERVICE_ROLE_KEY.
-- Safe to re-run.
--
-- After this migration:
-- - RLS stays enabled
-- - anon/authenticated have no table privileges
-- - public SELECT, INSERT, UPDATE, and DELETE are denied
-- - the Next.js server inserts with the service-role key, which bypasses RLS
-- - review submissions from the Supabase Table Editor

alter table public.draa_waitlist enable row level security;

revoke all on table public.draa_waitlist from public, anon, authenticated;

drop policy if exists "Anonymous visitors can insert waitlist rows" on public.draa_waitlist;

-- No anon/authenticated policies are created.
-- Direct REST access with the publishable/anon key cannot read, insert, update, or delete rows.
