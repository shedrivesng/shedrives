-- ============================================================================
-- SheDrives — Migration 0008: ride types, vehicles, driver visibility
--
-- Adds the catalog of ride tiers (SheGo etc.), a vehicles table (forward-compat
-- with driver KYC), a cached driver `rating`, and a policy so a RIDER can read
-- a DRIVER's profile (needed to show the matched/dummy driver at booking).
-- ============================================================================

-- Cached driver rating (avg of ratings later; demo seeds a value).
alter table public.profiles
  add column if not exists rating numeric;

-- Riders need to see driver profiles (name, photo, rating) when matched.
drop policy if exists "profiles_select_drivers" on public.profiles;
create policy "profiles_select_drivers"
  on public.profiles for select
  to authenticated
  using (role = 'driver');

-- ---------------------------------------------------------------------------
-- Ride tiers shown in the booking + schedule flows.
-- ---------------------------------------------------------------------------
create table if not exists public.ride_types (
  id          text primary key,           -- 'sheGo'
  name        text not null,              -- 'SheGo'
  description text,
  icon        text,                        -- Ionicons name
  base_price  integer not null,            -- naira
  wait_mins   integer,
  sort_order  integer not null default 0,
  active      boolean not null default true
);

alter table public.ride_types enable row level security;
drop policy if exists "ride_types_read" on public.ride_types;
create policy "ride_types_read"
  on public.ride_types for select
  to authenticated
  using (true);

insert into public.ride_types (id, name, description, icon, base_price, wait_mins, sort_order)
values
  ('sheGo',      'SheGo',      'Affordable rides for everyday trips',  'car-outline',       2200, 7, 1),
  ('sheComfort', 'SheComfort', 'Premium cars with top-rated drivers',  'car-sport-outline', 4000, 1, 2),
  ('sheElite',   'SheElite',   'Share the ride and split the cost',    'bus-outline',       3800, 5, 3)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  base_price = excluded.base_price,
  wait_mins = excluded.wait_mins,
  sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Vehicles. One+ per driver. Riders may read (to see the matched car); only the
-- owning driver may write theirs.
-- ---------------------------------------------------------------------------
create table if not exists public.vehicles (
  id           uuid primary key default gen_random_uuid(),
  driver_id    uuid not null references auth.users (id) on delete cascade,
  manufacturer text,
  model        text,
  year         integer,
  color        text,
  plate        text,
  created_at   timestamptz not null default now()
);

create index if not exists vehicles_driver_id_idx on public.vehicles (driver_id);

alter table public.vehicles enable row level security;

drop policy if exists "vehicles_read" on public.vehicles;
create policy "vehicles_read"
  on public.vehicles for select
  to authenticated
  using (true);

drop policy if exists "vehicles_write_own" on public.vehicles;
create policy "vehicles_write_own"
  on public.vehicles for all
  using (auth.uid() = driver_id)
  with check (auth.uid() = driver_id);
