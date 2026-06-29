-- ============================================================================
-- SheDrives — Migration 0044: 24-hour driver trial + entitlement
--
-- A newly-approved driver gets 24 hours of full access before they must hold an
-- active paid subscription to keep going online. We anchor the trial to the
-- moment of APPROVAL (verification_status -> 'verified') rather than KYC
-- submission, so a slow review never eats the trial.
--
-- Entitlement (the thing the app gates "Go online" on) is:
--   active subscription  OR  still inside the trial window.
-- The subscription truth lives in driver_subscriptions; the trial anchor lives
-- here on profiles. `driver_entitlement()` combines them with the server clock.
--
-- NOTE on is_active: subscription expiry/cancel only touch
-- profiles.subscription_status (a denormalised mirror), NEVER is_active — so a
-- lapsed subscription does not bounce a driver to the under-review wall. The
-- paywall gate is purely the entitlement check below; is_active stays reserved
-- for genuine account standing (admin deactivation).
-- ============================================================================

alter table public.profiles
  add column if not exists trial_ends_at timestamptz;

-- --------------------------------------------------------------------------
-- Start the trial the first time a driver is approved. Runs as a BEFORE UPDATE
-- trigger; only fires on the verified transition and only for drivers, and only
-- if a trial hasn't already been stamped (so re-verifying never resets it).
-- Approval is always performed by an inspector/service_role, which bypasses the
-- guard below; a driver can never reach the verified transition themselves.
-- --------------------------------------------------------------------------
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
    new.trial_ends_at := now() + interval '24 hours';
  end if;
  return new;
end;
$$;

-- Named so it sorts AFTER the guard (profiles_guard_*) and the guard's
-- service_role bypass leaves verification_status='verified' intact for us to see.
drop trigger if exists profiles_set_trial_on_approval on public.profiles;
create trigger profiles_set_trial_on_approval
  before update on public.profiles
  for each row execute function public.set_driver_trial_on_approval();

-- --------------------------------------------------------------------------
-- Backfill existing approved drivers with a fresh 24h trial (pre-launch test
-- drivers). Done BEFORE the guard learns to protect trial_ends_at, so this
-- write isn't reverted. Already-subscribed drivers are unaffected by gating —
-- driver_entitlement() checks the subscription first.
-- --------------------------------------------------------------------------
update public.profiles
set trial_ends_at = now() + interval '24 hours'
where role = 'driver'
  and verification_status = 'verified'
  and trial_ends_at is null;

-- --------------------------------------------------------------------------
-- Protect trial_ends_at from client tampering (a driver must not be able to
-- extend their own trial via the profiles UPDATE policy). Mirrors the existing
-- guard, adding the one new line; service_role (inspectors/system) still bypass.
-- --------------------------------------------------------------------------
create or replace function public.guard_profile_protected_columns()
returns trigger
language plpgsql
security definer
set search_path to 'public'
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
  new.nin_verified        := old.nin_verified;
  new.is_active           := old.is_active;
  new.deactivation_reason := old.deactivation_reason;
  new.ride_type_id        := old.ride_type_id;
  new.role                := old.role;
  new.rating              := old.rating;
  new.referral_code       := old.referral_code;
  new.referred_by         := old.referred_by;
  new.subscription_status := old.subscription_status;
  new.trial_ends_at       := old.trial_ends_at;

  return new;
end;
$$;

-- --------------------------------------------------------------------------
-- driver_entitlement(): the single gate the driver app reads. Uses the server
-- clock so a tampered device clock can't unlock access.
--   source = 'subscription' | 'trial' | 'none'
-- --------------------------------------------------------------------------
create or replace function public.driver_entitlement()
returns table (
  entitled boolean,
  source text,
  trial_ends_at timestamptz,
  current_period_end timestamptz
)
language plpgsql
security definer
set search_path to 'public'
stable
as $$
declare
  v_uid uuid := auth.uid();
  v_trial timestamptz;
  v_sub_end timestamptz;
  v_sub_status text;
begin
  if v_uid is null then
    return query select false, 'none'::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  select p.trial_ends_at into v_trial from public.profiles p where p.id = v_uid;
  select s.current_period_end, s.status
    into v_sub_end, v_sub_status
    from public.driver_subscriptions s where s.driver_id = v_uid;

  if v_sub_status = 'active' and v_sub_end > now() then
    return query select true, 'subscription'::text, v_trial, v_sub_end;
  elsif v_trial is not null and v_trial > now() then
    return query select true, 'trial'::text, v_trial, v_sub_end;
  else
    return query select false, 'none'::text, v_trial, v_sub_end;
  end if;
end;
$$;

revoke all on function public.driver_entitlement() from public;
grant execute on function public.driver_entitlement() to authenticated;
