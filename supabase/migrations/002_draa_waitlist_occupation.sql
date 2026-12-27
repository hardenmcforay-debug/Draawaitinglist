-- Add required occupation to existing Draa waiting list tables.
-- Run this in the Supabase SQL Editor after 001_draa_waitlist.sql.
-- Safe to re-run.

alter table public.draa_waitlist
  add column if not exists occupation text;

alter table public.draa_waitlist
  drop constraint if exists draa_waitlist_occupation_allowed;

alter table public.draa_waitlist
  add constraint draa_waitlist_occupation_allowed
  check (
    occupation is null
    or occupation in (
      'Student',
      'Employed',
      'Business Owner/Entrepreneur',
      'Self-employed/Freelancer',
      'Government Worker',
      'Unemployed',
      'Other'
    )
  );

drop policy if exists "Anonymous visitors can insert waitlist rows" on public.draa_waitlist;

create policy "Anonymous visitors can insert waitlist rows"
on public.draa_waitlist
for insert
to anon, authenticated
with check (
  char_length(btrim(full_name)) between 2 and 80
  and char_length(btrim(phone_number)) between 8 and 20
  and char_length(btrim(location)) between 2 and 80
  and occupation in (
    'Student',
    'Employed',
    'Business Owner/Entrepreneur',
    'Self-employed/Freelancer',
    'Government Worker',
    'Unemployed',
    'Other'
  )
  and cardinality(services_of_interest) >= 1
  and (
    email is null
    or email ~* '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
  )
);
