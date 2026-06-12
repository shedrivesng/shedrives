-- ============================================================================
-- SheDrives — Migration 0016: drivers can read all scheduled rides
--
-- Scheduled rides are booking intents owned by riders (migration 0006). The
-- driver app needs to browse ALL of them so drivers can plan ahead and (later)
-- claim one. This adds a SELECT policy scoped to users whose profile role is
-- 'driver'. Riders keep their existing owner-only access — this policy only
-- widens reads for drivers.
-- ============================================================================

drop policy if exists "scheduled_rides_driver_select" on public.scheduled_rides;
create policy "scheduled_rides_driver_select"
  on public.scheduled_rides for select
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'driver')
  );
