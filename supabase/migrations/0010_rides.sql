-- ============================================================================
-- SheDrives — Migration 0010: rides (trip records)
--
-- A row is created when a rider confirms a trip (status 'in_progress'), then
-- moved to 'completed' or 'cancelled' at the end. The Rides tab reads the
-- finished ones for history. Driver name/car are snapshotted so history still
-- reads correctly if the driver later changes their details.
-- ============================================================================

create table if not exists public.rides (
  id            uuid primary key default gen_random_uuid(),
  rider_id      uuid not null references auth.users (id) on delete cascade,
  driver_id     uuid references auth.users (id) on delete set null,
  ride_type     text,
  status        text not null default 'in_progress'
                  check (status in ('in_progress', 'completed', 'cancelled')),
  pickup        text,
  dropoff       text,
  pickup_lat    double precision,
  pickup_lng    double precision,
  dropoff_lat   double precision,
  dropoff_lng   double precision,
  fare          integer not null default 0,
  distance_km   double precision,
  duration_min  integer,
  driver_name   text,
  car_model     text,
  cancel_reason text,
  created_at    timestamptz not null default now(),
  ended_at      timestamptz
);

create index if not exists rides_rider_id_idx on public.rides (rider_id, created_at desc);

alter table public.rides enable row level security;

drop policy if exists "rides_owner" on public.rides;
create policy "rides_owner"
  on public.rides for all
  using (auth.uid() = rider_id)
  with check (auth.uid() = rider_id);
