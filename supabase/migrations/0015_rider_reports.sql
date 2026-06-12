-- ============================================================================
-- SheDrives — Migration 0015: rider_reports (drivers reporting riders)
--
-- A driver can report a rider after a ride (unsafe behaviour, harassment,
-- no-show, vehicle damage, payment issue, …). Reports are stored so the future
-- super-admin can review them and act on repeat offenders.
--
-- FKs use ON DELETE SET NULL so a report survives either party deleting their
-- account (the admin still sees what happened), consistent with how ride
-- history is preserved elsewhere.
-- ============================================================================

create table if not exists public.rider_reports (
  id          uuid primary key default gen_random_uuid(),
  driver_id   uuid references auth.users (id) on delete set null,  -- reporter
  rider_id    uuid references auth.users (id) on delete set null,  -- reported
  ride_id     uuid references public.rides (id) on delete set null,
  rider_name  text,                                                -- denormalized for admin display
  reason      text not null,
  details     text,
  status      text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at  timestamptz not null default now()
);

create index if not exists rider_reports_driver_id_idx on public.rider_reports (driver_id, created_at desc);
create index if not exists rider_reports_rider_id_idx on public.rider_reports (rider_id);
create index if not exists rider_reports_status_idx on public.rider_reports (status);

alter table public.rider_reports enable row level security;

-- A driver may file reports and read back the ones they filed. Admin access
-- is handled out-of-band (service role / future admin policies).
drop policy if exists "rider_reports_reporter" on public.rider_reports;
create policy "rider_reports_reporter"
  on public.rider_reports for all
  using (auth.uid() = driver_id)
  with check (auth.uid() = driver_id);
