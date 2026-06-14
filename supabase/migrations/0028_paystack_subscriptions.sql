-- ============================================================================
-- SheDrives — Migration 0028: Paystack-backed subscription payments
--
-- Migration 0022 activated subscriptions immediately (no real money). This
-- migration turns on the payment seam described there: a driver's subscription
-- now only activates AFTER Paystack confirms a successful charge.
--
-- Flow:
--   1. Client asks the `paystack` edge function to INITIALIZE a transaction.
--      The function records a 'pending' payment row (one reference per attempt)
--      and returns Paystack's authorization_url.
--   2. The driver pays in Paystack's checkout (card).
--   3. Either the client's VERIFY call or Paystack's webhook confirms the charge
--      with Paystack, then calls confirm_subscription_payment(reference) which
--      flips the payment to 'completed' and activates/extends the subscription.
--
-- The price always comes from subscription_plan_amount() (0022) — the client
-- never sends an amount. confirm_subscription_payment is the ONLY thing that
-- activates a sub now, and it's granted to service_role only (the edge
-- functions run with the service role after talking to Paystack), so a client
-- can never self-activate without paying.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Payment ledger gains a Paystack reference + a 'pending' lifecycle. A row is
-- born 'pending' at initialize and becomes 'completed' (or 'abandoned') later.
-- ---------------------------------------------------------------------------
alter table public.subscription_payments
  add column if not exists reference text,
  add column if not exists currency text not null default 'NGN';

-- One ledger row per Paystack reference (also makes confirm idempotent).
create unique index if not exists subscription_payments_reference_idx
  on public.subscription_payments (reference)
  where reference is not null;

-- Allow the new statuses. Drop the old (completed|failed) check first.
alter table public.subscription_payments
  drop constraint if exists subscription_payments_status_check;
alter table public.subscription_payments
  add constraint subscription_payments_status_check
  check (status in ('pending', 'completed', 'failed', 'abandoned'));

-- ---------------------------------------------------------------------------
-- record_pending_payment(): called by the `paystack` edge function (as the
-- signed-in driver) when a checkout is initialized. Inserts a 'pending' ledger
-- row priced server-side and returns the amount so the function can charge it.
-- ---------------------------------------------------------------------------
create or replace function public.record_pending_payment(p_plan text, p_reference text)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  amt integer := public.subscription_plan_amount(p_plan);
begin
  if uid is null then
    raise exception 'Not signed in.';
  end if;
  if amt is null then
    raise exception 'Unknown subscription plan: %', p_plan;
  end if;

  insert into public.subscription_payments (driver_id, plan, amount, status, reference)
  values (uid, p_plan, amt, 'pending', p_reference);

  return amt;
end;
$$;

revoke all on function public.record_pending_payment(text, text) from public;
grant execute on function public.record_pending_payment(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- confirm_subscription_payment(): the single activation path. Given a verified
-- Paystack reference, marks the pending payment 'completed' and activates or
-- extends the driver's subscription (same period maths as subscribe_to_plan:
-- renewing early extends from the existing period end so unused days survive).
--
-- Idempotent: if the payment is already 'completed' it just returns the current
-- subscription, so the webhook and the client's verify call can both fire
-- safely without double-extending the period.
--
-- service_role ONLY — the edge functions call this after confirming the charge
-- with Paystack. No client can reach it, so no one can activate without paying.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_subscription_payment(p_reference text)
returns public.driver_subscriptions
language plpgsql
security definer set search_path = public
as $$
declare
  pay          public.subscription_payments;
  interval_len interval;
  base_time    timestamptz;
  result       public.driver_subscriptions;
begin
  select * into pay
  from public.subscription_payments
  where reference = p_reference
  for update;

  if pay is null then
    raise exception 'Unknown payment reference: %', p_reference;
  end if;

  -- Already settled — return the current subscription unchanged (idempotent).
  if pay.status = 'completed' then
    select * into result from public.driver_subscriptions where driver_id = pay.driver_id;
    return result;
  end if;

  update public.subscription_payments
  set status = 'completed', paid_at = now()
  where reference = p_reference;

  interval_len := case pay.plan when 'weekly' then interval '7 days'
                                when 'monthly' then interval '1 month' end;

  -- Extend from the later of now() or any still-active period.
  select greatest(now(), ds.current_period_end) into base_time
  from public.driver_subscriptions ds
  where ds.driver_id = pay.driver_id and ds.status = 'active';
  if base_time is null then
    base_time := now();
  end if;

  insert into public.driver_subscriptions as ds (
    driver_id, plan, amount, status, auto_renew,
    started_at, current_period_end, cancelled_at, cancel_reason, updated_at
  )
  values (
    pay.driver_id, pay.plan, pay.amount, 'active', true,
    now(), base_time + interval_len, null, null, now()
  )
  on conflict (driver_id) do update set
    plan               = excluded.plan,
    amount             = excluded.amount,
    status             = 'active',
    auto_renew         = true,
    current_period_end = excluded.current_period_end,
    cancelled_at       = null,
    cancel_reason      = null,
    updated_at         = now()
  returning ds.* into result;

  update public.profiles set subscription_status = 'active' where id = pay.driver_id;

  return result;
end;
$$;

revoke all on function public.confirm_subscription_payment(text) from public;
grant execute on function public.confirm_subscription_payment(text) to service_role;
