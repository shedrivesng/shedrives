-- ============================================================================
-- SheDrives — Migration 0017: drivers can claim a scheduled ride
--
-- Scheduled rides (migration 0006) carried a placeholder `driver_name` but no
-- way for a driver to actually take one. This adds:
--   1. `driver_id` — the driver who claimed the booking (null = still open).
--   2. An UPDATE policy letting a driver stamp themselves onto an UNCLAIMED ride.
--
-- The claim is one-way: once `driver_id` is set the policy's USING clause no
-- longer matches, so the row can't be re-claimed or stolen. The rider keeps
-- their owner-only access (migration 0006) and simply sees `driver_name` fill in
-- the next time they open the ride.
-- ============================================================================

alter table public.scheduled_rides
  add column if not exists driver_id uuid references auth.users (id) on delete set null;

create index if not exists scheduled_rides_driver_id_idx on public.scheduled_rides (driver_id);

drop policy if exists "scheduled_rides_driver_claim" on public.scheduled_rides;
create policy "scheduled_rides_driver_claim"
  on public.scheduled_rides for update
  using (
    driver_id is null
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'driver')
  )
  with check (driver_id = auth.uid());
