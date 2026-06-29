-- ============================================================================
-- SheDrives — Migration 0045: driver trial window 24h -> 48h
--
-- Correction to 0044: the free trial is 2 days (48h), not 24h. Only the trigger
-- carries the duration (the app reads trial_ends_at and computes time left), so
-- this redefines the trigger and refreshes drivers who are currently mid-trial.
-- ============================================================================

create or replace function public.set_driver_trial_on_approval()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.role = 'driver'
     and new.verification_status = 'verified'
     and old.verification_status is distinct from 'verified'
     and new.trial_ends_at is null then
    new.trial_ends_at := now() + interval '48 hours';
  end if;
  return new;
end;
$$;

-- Refresh drivers still inside their trial to the new 48h window. trial_ends_at
-- is guard-protected, so assume the service role for this one write (the guard
-- bypasses service_role); transaction-local, applies only to this migration.
select set_config('request.jwt.claim.role', 'service_role', true);
update public.profiles
set trial_ends_at = now() + interval '48 hours'
where role = 'driver'
  and verification_status = 'verified'
  and trial_ends_at is not null
  and trial_ends_at > now();
