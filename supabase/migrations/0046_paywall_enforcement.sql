-- 0046_paywall_enforcement.sql
-- SERVER-SIDE PAYWALL. Until now the paywall was client-only: the driver app
-- read driver_entitlement() and blocked "Go online", but the rides/scheduled
-- tables themselves let any driver SELECT the open pool and UPDATE-to-claim. A
-- tampered/modified client could therefore bypass the gate. This migration moves
-- the gate into RLS so it is tamper-proof.
--
-- Design notes:
--   * Only the OPEN POOL (visibility) and the CLAIM are gated. Mid-ride updates
--     and completion go through the separate rides_driver_update_own policy
--     (driver_id = auth.uid()), which is left untouched — so a trial/subscription
--     that lapses mid-trip never strands an in-progress ride.
--   * A driver can ALWAYS see a scheduled ride they have already claimed, even
--     after a later lapse (so a commitment never silently disappears).
--   * Idempotent: re-running drops + recreates the policies and the helper.

-- Boolean entitlement gate, mirroring driver_entitlement(): an active PAID
-- subscription OR a live trial. SECURITY DEFINER so it can read profiles +
-- driver_subscriptions from inside an RLS policy regardless of the caller. Keep
-- this predicate in sync with driver_entitlement().
create or replace function public.is_driver_entitled(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    exists (
      select 1 from public.driver_subscriptions s
      where s.driver_id = p_uid
        and s.status = 'active'
        and s.current_period_end > now()
    )
    or exists (
      select 1 from public.profiles p
      where p.id = p_uid
        and p.trial_ends_at is not null
        and p.trial_ends_at > now()
    ),
  false);
$$;

-- Instant rides: gate the open-request pool (visibility) + the claim.
drop policy if exists rides_select_open_requests on public.rides;
create policy rides_select_open_requests on public.rides
  for select
  using (
    status = 'requested'
    and driver_id is null
    and public.is_driver_entitled(auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'driver'
    )
  );

drop policy if exists rides_driver_accept on public.rides;
create policy rides_driver_accept on public.rides
  for update
  using (
    status = 'requested'
    and driver_id is null
    and public.is_driver_entitled(auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'driver'
    )
  )
  with check (driver_id = auth.uid());

-- Scheduled rides: gate the open pool + the claim, but ALWAYS let a driver see a
-- ride they've already claimed (so a later lapse never hides a commitment). This
-- also tightens the old policy, which leaked every driver's claimed rides to all
-- drivers.
drop policy if exists scheduled_rides_driver_select on public.scheduled_rides;
create policy scheduled_rides_driver_select on public.scheduled_rides
  for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'driver'
    )
    and (
      driver_id = auth.uid()
      or (driver_id is null and public.is_driver_entitled(auth.uid()))
    )
  );

drop policy if exists scheduled_rides_driver_claim on public.scheduled_rides;
create policy scheduled_rides_driver_claim on public.scheduled_rides
  for update
  using (
    driver_id is null
    and public.is_driver_entitled(auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'driver'
    )
  )
  with check (driver_id = auth.uid());
