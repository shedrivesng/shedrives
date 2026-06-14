-- ============================================================================
-- SheDrives — Migration 0030: Direct Debit (bank-account) subscriptions
--
-- Adds a second payment instrument alongside the card-on-file flow (0029):
-- a Paystack Direct Debit mandate. The driver authorises a bank mandate on
-- Paystack's hosted page; we keep the reusable authorization_code and re-charge
-- it on the same schedule as cards (charge_authorization). The renewal engine
-- (charge-renewals) is unchanged — it charges whatever authorization_code is on
-- the row, regardless of instrument.
--
-- The wrinkle Direct Debit adds: a mandate is NOT chargeable immediately. Bank
-- activation can take hours, and the first debit clears later. So a DD sub lives
-- in a new 'pending' status until Paystack's charge.success webhook confirms the
-- first debit — only then does it flip to 'active' (and grant access).
--
-- Pieces:
--   1. driver_subscriptions gains payment_method + DD display fields +
--      mandate_status, and 'pending' becomes a valid status.
--   2. confirm_subscription_payment() learns p_method so it can persist a DD
--      mandate (account/bank) instead of card fields, and mark the mandate
--      active. (Replaces the 5-arg version from 0029.)
--   3. save_dd_mandate_pending() — records a freshly-authorised-but-not-yet-
--      charged mandate as a 'pending' subscription, so the app can show
--      "Activating…" before the first debit clears. service_role only.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. New columns + relaxed status check.
-- ---------------------------------------------------------------------------
alter table public.driver_subscriptions
  add column if not exists payment_method   text not null default 'card'
    check (payment_method in ('card', 'direct_debit')),
  add column if not exists dd_account_last4 text,
  add column if not exists dd_bank          text,
  add column if not exists mandate_status   text
    check (mandate_status in ('pending', 'active'));

-- 'pending' = a Direct Debit mandate authorised but not yet charged (no access).
alter table public.driver_subscriptions
  drop constraint if exists driver_subscriptions_status_check;
alter table public.driver_subscriptions
  add constraint driver_subscriptions_status_check
  check (status in ('active', 'pending', 'cancelled', 'expired'));

-- ---------------------------------------------------------------------------
-- 2. confirm_subscription_payment() — now instrument-aware.
--    p_method tells it whether the charge came from a card or a Direct Debit
--    mandate. For 'card' the last4/brand/exp are the card's; for 'direct_debit'
--    p_last4 is the bank account's last 4 and p_brand is the bank name (exp is
--    unused). Either way the saved authorization_code is what renewals charge.
--    The 5-arg version from 0029 is dropped — all callers now pass p_method.
-- ---------------------------------------------------------------------------
drop function if exists public.confirm_subscription_payment(text, text, text, text, text);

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

-- ---------------------------------------------------------------------------
-- 3. save_dd_mandate_pending(): record a Direct Debit mandate that's been
--    authorised but not yet charged. Creates a 'pending' subscription so the
--    app can show "Activating…" — but it grants NO access (profiles untouched)
--    until the first debit clears and confirm_subscription_payment() runs.
--    On an existing row we update the mandate but leave the live status alone
--    (a driver switching from an active card sub keeps access meanwhile).
-- ---------------------------------------------------------------------------
create or replace function public.save_dd_mandate_pending(
  p_driver    uuid,
  p_plan      text,
  p_auth_code text,
  p_last4     text,
  p_bank      text
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  amt integer := public.subscription_plan_amount(p_plan);
begin
  if amt is null then
    raise exception 'Unknown subscription plan: %', p_plan;
  end if;

  insert into public.driver_subscriptions as ds (
    driver_id, plan, amount, status, auto_renew,
    started_at, current_period_end,
    payment_method, mandate_status,
    paystack_authorization_code, dd_account_last4, dd_bank, updated_at
  )
  values (
    p_driver, p_plan, amt, 'pending', true,
    now(), now(),
    'direct_debit', 'pending',
    p_auth_code, p_last4, p_bank, now()
  )
  on conflict (driver_id) do update set
    payment_method              = 'direct_debit',
    mandate_status              = 'pending',
    paystack_authorization_code = excluded.paystack_authorization_code,
    dd_account_last4            = excluded.dd_account_last4,
    dd_bank                     = excluded.dd_bank,
    updated_at                  = now();
end;
$$;

revoke all on function public.save_dd_mandate_pending(uuid, text, text, text, text) from public;
grant execute on function public.save_dd_mandate_pending(uuid, text, text, text, text) to service_role;
