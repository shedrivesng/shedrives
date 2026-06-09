-- ============================================================================
-- SheDrives — Migration 0001: profiles + auth
-- Run this in the Supabase dashboard → SQL Editor (or via the Supabase CLI).
--
-- Supabase already manages the `auth.users` table (credentials, phone, email).
-- We add a public `profiles` table — one row per user — that the apps read and
-- write, protected by Row-Level Security so a user can only touch their own row.
-- A trigger auto-creates the profile the moment someone signs up.
-- ============================================================================

-- Rider vs driver. Both are "users"; the role decides which app + flow they get.
do $$ begin
  create type public.user_role as enum ('rider', 'driver');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  role                public.user_role not null default 'rider',
  full_name           text,
  phone               text,
  email               text,
  city                text,
  avatar_url          text,
  -- 'under_review' | 'verified' | 'rejected'. Drivers start under review (an
  -- inspector approves them); riders are verified on sign-up (soft check).
  verification_status text not null default 'under_review',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-Level Security: a user can only see and edit their OWN profile.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- Auto-create a profile row whenever a new auth user is created.
-- Riders sign up by PHONE, so auth.users.phone is set but auth.users.email is
-- not — the app passes role + full_name + email + city in the sign-up metadata
-- (options.data), and we read those here.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_role public.user_role :=
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'rider');
begin
  insert into public.profiles (id, role, full_name, phone, email, city, verification_status)
  values (
    new.id,
    new_role,
    new.raw_user_meta_data ->> 'full_name',
    coalesce(new.phone, new.raw_user_meta_data ->> 'phone'),
    coalesce(new.email, new.raw_user_meta_data ->> 'email'),
    new.raw_user_meta_data ->> 'city',
    case when new_role = 'driver' then 'under_review' else 'verified' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Keep updated_at fresh on every change.
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();
