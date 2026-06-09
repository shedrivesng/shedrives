-- ============================================================================
-- SheDrives — Migration 0003: rider KYC + saved places + trusted contacts
--
-- Phase 2. Sign-up (0001) captures the bare minimum (phone, email, city). This
-- migration adds the fuller profile: identity/KYC fields the rider fills in the
-- in-app KYC flow, plus two one-to-many satellite tables.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- KYC identity fields live on `profiles` (one row per user, edited inline on
-- the Personal Info screen). `verification_status` (from 0001) stays the
-- account-level flag; here we only record WHEN KYC was completed + the selfie.
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists first_name               text,
  add column if not exists last_name                text,
  add column if not exists date_of_birth            date,
  add column if not exists gender                   text,
  add column if not exists home_address             text,
  add column if not exists nin                      text,
  add column if not exists next_of_kin_name         text,
  add column if not exists next_of_kin_phone        text,
  add column if not exists next_of_kin_relationship text,
  -- URL of the live face-scan photo (stored in Supabase Storage later).
  add column if not exists selfie_url               text,
  -- Null until the rider finishes the KYC flow; set by the app on submit.
  add column if not exists kyc_completed_at         timestamptz;

-- ---------------------------------------------------------------------------
-- Saved places — a rider's quick-pick destinations (Home, Work, ...).
-- ---------------------------------------------------------------------------
create table if not exists public.saved_places (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  label      text not null,
  address    text not null,
  latitude   double precision,
  longitude  double precision,
  created_at timestamptz not null default now()
);

create index if not exists saved_places_user_id_idx on public.saved_places (user_id);

alter table public.saved_places enable row level security;

drop policy if exists "saved_places_owner" on public.saved_places;
create policy "saved_places_owner"
  on public.saved_places for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Trusted contacts — people alerted on SOS. (Stored per user; the SOS feature
-- messages them directly, not via SheDrives.)
-- ---------------------------------------------------------------------------
create table if not exists public.trusted_contacts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null,
  phone      text not null,
  created_at timestamptz not null default now()
);

create index if not exists trusted_contacts_user_id_idx on public.trusted_contacts (user_id);

alter table public.trusted_contacts enable row level security;

drop policy if exists "trusted_contacts_owner" on public.trusted_contacts;
create policy "trusted_contacts_owner"
  on public.trusted_contacts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
