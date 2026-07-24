-- SheDrives — add the 'daily' subscription plan (2026-07-23).
--
-- The app now offers Daily / Weekly / Monthly, but the backend only ever knew
-- weekly and monthly, and 'daily' was rejected in three separate places:
--   1. driver_subscriptions.plan CHECK — `plan in ('weekly','monthly')`.
--   2. subscription_plan_amount('daily') → null, so record_pending_payment_for()
--      and save_dd_mandate_pending() raise "Unknown subscription plan" before
--      Paystack checkout even opens.
--   3. The `interval_len` CASE in subscribe_to_plan() and
--      confirm_subscription_payment() had no daily branch, so it evaluated to
--      null and `base_time + null` violated current_period_end's NOT NULL.
--
-- Period lengths were duplicated across those two functions, which is how (3)
-- came to be missed twice. They now share subscription_plan_interval(), so the
-- next plan only has to be added to the two lookup functions below.
--
-- ⚠️ PRICES: this also brings subscription_plan_amount() in line with what the
-- app displays (5,000 / 25,000 / 90,000). The server previously charged 20,000
-- weekly and 75,000 monthly while the app's plan cards advertised 25,000 and
-- 90,000 — drivers were being charged less than the price they agreed to.
-- Confirm these three figures are the intended live prices before applying.
--
-- Idempotent: safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Allow 'daily' on the subscription row.
-- ---------------------------------------------------------------------------
alter table public.driver_subscriptions
  drop constraint if exists driver_subscriptions_plan_check;

alter table public.driver_subscriptions
  add constraint driver_subscriptions_plan_check
  check (plan in ('daily', 'weekly', 'monthly'));

-- ---------------------------------------------------------------------------
-- 2. Server-side price authority — the client never sends an amount.
-- ---------------------------------------------------------------------------
create or replace function public.subscription_plan_amount(p_plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_plan
    when 'daily'   then 5000
    when 'weekly'  then 25000
    when 'monthly' then 90000
    else null
  end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Server-side period length, to match. Null for an unknown plan so callers
--    fail loudly on the amount check rather than writing a null period end.
-- ---------------------------------------------------------------------------
create or replace function public.subscription_plan_interval(p_plan text)
returns interval
language sql
immutable
set search_path = ''
as $$
  select case p_plan
    when 'daily'   then interval '1 day'
    when 'weekly'  then interval '7 days'
    when 'monthly' then interval '1 month'
    else null
  end;
$$;

-- ---------------------------------------------------------------------------
-- 4. subscribe_to_plan() — unchanged from 0022 except that interval_len now
--    comes from the shared lookup.
-- ---------------------------------------------------------------------------
create or replace function public.subscribe_to_plan(p_plan text)
returns public.driver_subscriptions
language plpgsql
security definer set search_path = public
as $$
declare
  uid          uuid := auth.uid();
  amt          integer := public.subscription_plan_amount(p_plan);
  interval_len interval := public.subscription_plan_interval(p_plan);
  base_time    timestamptz;
  result       public.driver_subscriptions;
begin
  if uid is null then
    raise exception 'Not signed in.';
  end if;
  if amt is null then
    raise exception 'Unknown subscription plan: %', p_plan;
  end if;

  -- Extend from the later of now() or any still-active period.
  select greatest(now(), ds.current_period_end) into base_time
  from public.driver_subscriptions ds
  where ds.driver_id = uid and ds.status = 'active';
  if base_time is null then
    base_time := now();
  end if;

  insert into public.driver_subscriptions as ds (
    driver_id, plan, amount, status, auto_renew,
    started_at, current_period_end, cancelled_at, cancel_reason, updated_at
  )
  values (
    uid, p_plan, amt, 'active', true,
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

  insert into public.subscription_payments (driver_id, plan, amount, status)
  values (uid, p_plan, amt, 'completed');

  update public.profiles set subscription_status = 'active' where id = uid;

  return result;
end;
$$;

revoke all on function public.subscribe_to_plan(text) from public;
grant execute on function public.subscribe_to_plan(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. confirm_subscription_payment() — unchanged from 0030 except that
--    interval_len now comes from the shared lookup, and an unknown plan raises
--    instead of writing a null period end.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_subscription_payment(
  p_reference text,
  p_auth_code text default null,
  p_last4     text default null,
  p_brand     text default null,
  p_exp       text default null,
  p_method    text default 'card'
)
returns public.driver_subscriptions
language plpgsql
security definer set search_path = public
as $$
declare
  pay          public.subscription_payments;
  interval_len interval;
  base_time    timestamptz;
  result       public.driver_subscriptions;
  is_dd        boolean := p_method = 'direct_debit';
begin
  select * into pay
  from public.subscription_payments
  where reference = p_reference
  for update;

  if pay is null then
    raise exception 'Unknown payment reference: %', p_reference;
  end if;

  -- Already settled — return the current subscription unchanged (idempotent),
  -- but still refresh the saved instrument if a newer token came through.
  if pay.status = 'completed' then
    if p_auth_code is not null then
      update public.driver_subscriptions
      set paystack_authorization_code = p_auth_code,
          payment_method   = p_method,
          card_last4       = case when is_dd then card_last4 else coalesce(p_last4, card_last4) end,
          card_brand       = case when is_dd then card_brand else coalesce(p_brand, card_brand) end,
          card_exp         = case when is_dd then card_exp   else coalesce(p_exp, card_exp) end,
          dd_account_last4 = case when is_dd then coalesce(p_last4, dd_account_last4) else dd_account_last4 end,
          dd_bank          = case when is_dd then coalesce(p_brand, dd_bank) else dd_bank end,
          mandate_status   = case when is_dd then 'active' else mandate_status end
      where driver_id = pay.driver_id;
    end if;
    select * into result from public.driver_subscriptions where driver_id = pay.driver_id;
    return result;
  end if;

  interval_len := public.subscription_plan_interval(pay.plan);
  if interval_len is null then
    raise exception 'Unknown subscription plan: %', pay.plan;
  end if;

  update public.subscription_payments
  set status = 'completed', paid_at = now()
  where reference = p_reference;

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

  -- Save / refresh the instrument used for this charge so we can auto-renew.
  if p_auth_code is not null then
    update public.driver_subscriptions
    set paystack_authorization_code = p_auth_code,
        payment_method   = p_method,
        card_last4       = case when is_dd then card_last4 else coalesce(p_last4, card_last4) end,
        card_brand       = case when is_dd then card_brand else coalesce(p_brand, card_brand) end,
        card_exp         = case when is_dd then card_exp   else coalesce(p_exp, card_exp) end,
        dd_account_last4 = case when is_dd then coalesce(p_last4, dd_account_last4) else dd_account_last4 end,
        dd_bank          = case when is_dd then coalesce(p_brand, dd_bank) else dd_bank end,
        mandate_status   = case when is_dd then 'active' else mandate_status end,
        last_charge_error = null,
        last_charge_attempt_at = now()
    where driver_id = pay.driver_id
    returning * into result;
  end if;

  update public.profiles set subscription_status = 'active' where id = pay.driver_id;

  return result;
end;
$$;

revoke all on function public.confirm_subscription_payment(text, text, text, text, text, text) from public;
grant execute on function public.confirm_subscription_payment(text, text, text, text, text, text) to service_role;
