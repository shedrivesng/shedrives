-- ============================================================================
-- SheDrives — Migration 0021: driver's assigned ride tier
--
-- Each driver is assigned ONE ride tier (SheGo / SheComfort / SheElite) after
-- SheDrives inspects their vehicle. That assignment is decided by a super admin
-- (admin console not built yet), so there is NO client write policy here — the
-- column is written with the service role / admin only. Drivers read it as part
-- of their own profile row (existing RLS), and the sidebar shows the tier name.
--
-- `on delete set null` keeps a driver's profile intact if a tier is ever removed
-- from the catalog; the sidebar then falls back to an "unassigned" state.
-- ============================================================================

alter table public.profiles
  add column if not exists ride_type_id text references public.ride_types (id) on delete set null;

-- Backfill existing drivers to SheComfort so current demo accounts show a real
-- assigned tier instead of "unassigned" until the admin console can set it.
update public.profiles
  set ride_type_id = 'sheComfort'
  where role = 'driver' and ride_type_id is null;
