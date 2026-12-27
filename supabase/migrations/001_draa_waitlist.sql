-- Draa waiting list schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New query).
-- Safe to run once on a new project. Review before re-running on an existing table.

create table if not exists public.draa_waitlist (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone_number text not null,
  email text,
  location text not null,
  occupation text not null,
  referral_source text not null,
  services_of_interest text[] not null,
  created_at timestamptz not null default now(),
  constraint draa_waitlist_full_name_len
    check (char_length(btrim(full_name)) between 2 and 80),
  constraint draa_waitlist_phone_len
    check (char_length(btrim(phone_number)) between 8 and 20),
  constraint draa_waitlist_location_len
    check (char_length(btrim(location)) between 2 and 80),
  constraint draa_waitlist_occupation_allowed
    check (
      occupation in (
        'Student',
        'Employed',
        'Business Owner/Entrepreneur',
        'Self-employed/Freelancer',
        'Government Worker',
        'Unemployed',
        'Other'
      )
    ),
  constraint draa_waitlist_referral_source_allowed
    check (
      referral_source in (
        'TikTok',
        'Instagram',
        'Facebook',
        'Friends',
        'Others'
      )
    ),
  constraint draa_waitlist_services_not_empty
    check (cardinality(services_of_interest) >= 1),
  constraint draa_waitlist_email_format
    check (
      email is null
      or email ~* '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
    )
);

comment on table public.draa_waitlist is
  'Pre-launch waiting list registrations for Draa. Not publicly readable.';

create unique index if not exists draa_waitlist_phone_unique
  on public.draa_waitlist (phone_number);

create unique index if not exists draa_waitlist_email_unique
  on public.draa_waitlist (lower(email))
  where email is not null;

alter table public.draa_waitlist enable row level security;

revoke all on table public.draa_waitlist from anon, authenticated;

grant insert on table public.draa_waitlist to anon, authenticated;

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
  and referral_source in (
    'TikTok',
    'Instagram',
    'Facebook',
    'Friends',
    'Others'
  )
  and cardinality(services_of_interest) >= 1
  and (
    email is null
    or email ~* '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
  )
);

-- No SELECT, UPDATE, or DELETE policies are created for anon/authenticated.
-- Personal registration data is not exposed through the public API.
-- Use the dashboard or a service-role backend to review submissions.
