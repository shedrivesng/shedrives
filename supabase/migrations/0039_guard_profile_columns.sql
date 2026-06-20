-- Lock down inspector/system-owned columns on `profiles`.
--
-- The `profiles_update_own` RLS policy is `auth.uid() = id` with no column
-- restriction, so a signed-in user could patch ANY column on their own row —
-- including self-setting verification_status='verified' or flipping is_active.
-- RLS with_check can't compare OLD vs NEW, so we use a BEFORE UPDATE trigger
-- that reverts disallowed column changes for non-service-role callers. The
-- super admin webapp and edge functions (verify-nin, subscription webhook) run
-- as service_role and bypass the guard.
--
-- One self-service transition is allowed: verification_status 'rejected' ->
-- 'under_review', so a rejected driver who fixes their KYC and resubmits is
-- re-queued for inspection (see saveDriverKyc).

create or replace function public.guard_profile_protected_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new; -- inspectors / edge functions may change anything
  end if;

  -- verification_status: allow ONLY the self-service resubmit transition.
  if new.verification_status is distinct from old.verification_status
     and not (old.verification_status = 'rejected'
              and new.verification_status = 'under_review') then
    new.verification_status := old.verification_status;
  end if;

  -- Strictly inspector/system-owned columns: never user-writable.
  -- NOTE: `nin_verified` (added by 0038) is intentionally omitted — migrations
  -- 0034–0038 are not yet deployed to the live DB, so that column doesn't exist
  -- there. When 0038 is applied, extend this guard with:
  --   new.nin_verified := old.nin_verified;
  new.is_active           := old.is_active;
  new.deactivation_reason := old.deactivation_reason;
  new.ride_type_id        := old.ride_type_id;
  new.role                := old.role;
  new.rating              := old.rating;
  new.referral_code       := old.referral_code;
  new.referred_by         := old.referred_by;
  new.subscription_status := old.subscription_status;

  return new;
end;
$$;

drop trigger if exists profiles_guard_protected_columns on public.profiles;
create trigger profiles_guard_protected_columns
  before update on public.profiles
  for each row execute function public.guard_profile_protected_columns();
