-- ============================================================================
-- SheDrives — Migration 0006: scheduled rides
--
-- A rider's future-booking intents. This is NOT a live trip — no driver is
-- assigned yet (driver_name is a placeholder until real matching exists). When
-- the ride flow + matching are built (Phase 3), a scheduled ride will convert
-- into a real `rides` row at its window.
-- ============================================================================

create table if not exists public.scheduled_rides (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  price        integer not null default 0,        -- estimated fare, naira
  window_label text not null,                      -- "Tomorrow, 07:30"
  day_group    text not null,                      -- list bucket: "Tomorrow"
  distance_km  double precision,
  duration_min integer,
  pickup       text not null,
  dropoff      text not null,
  driver_name  text,                               -- placeholder; null until matched
  pickup_lat   double precision,
  pickup_lng   double precision,
  dropoff_lat  double precision,
  dropoff_lng  double precision,
  created_at   timestamptz not null default now()
);

create index if not exists scheduled_rides_user_id_idx on public.scheduled_rides (user_id);

alter table public.scheduled_rides enable row level security;

drop policy if exists "scheduled_rides_owner" on public.scheduled_rides;
create policy "scheduled_rides_owner"
  on public.scheduled_rides for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
