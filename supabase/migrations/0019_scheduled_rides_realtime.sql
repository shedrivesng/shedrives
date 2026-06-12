-- ============================================================================
-- SheDrives — Migration 0019: realtime for scheduled rides
--
-- So the rider's "Scheduled rides" screen can pop a live banner the moment a
-- driver claims their booking (migration 0017), add `scheduled_rides` to the
-- `supabase_realtime` publication. Realtime enforces RLS, so a rider only ever
-- receives changes to their OWN rows. Guarded so re-running is a no-op.
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'scheduled_rides'
  ) then
    alter publication supabase_realtime add table public.scheduled_rides;
  end if;
end $$;
