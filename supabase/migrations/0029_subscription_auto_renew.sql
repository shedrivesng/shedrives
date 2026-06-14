-- ============================================================================
-- SheDrives — Migration 0029: recurring (card-on-file) subscription billing
--
-- Migration 0028 made each subscription a one-off Paystack checkout. This turns
-- on TRUE auto-renewal: after a driver's first successful charge we keep the
-- card's Paystack "authorization" (a reusable token — never the raw card), and a
-- daily scheduled job charges that token again when the period is due. No driver
-- interaction, no checkout sheet on renewal.
--
-- Pieces:
--   1. driver_subscriptions gains the saved-card fields (token + display meta).
--   2. confirm_subscription_payment() also persists the card token when given
--      one (called from both the `paystack` verify path and the webhook).
--   3. record_pending_payment_for() — the renewal twin of 0028's
--      record_pending_payment(), but for a specific driver (no auth.uid(), since
--      the cron has no signed-in user). service_role only.
--   4. fail_pending_payment() — marks a renewal attempt failed + stores why.
--   5. is_valid_cron_key() — lets the charge-renewals edge function authenticate
--      the cron caller against a secret kept in Vault (never in env or repo).
--   6. A daily pg_cron job that POSTs to the charge-renewals edge function.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Saved-card token + display metadata. The authorization_code is what we
--    re-charge; last4/brand/exp are only for showing the card in the app.
-- ---------------------------------------------------------------------------
alter table public.driver_subscriptions
  add column if not exists paystack_authorization_code text,
  add column if not exists card_last4               text,
  add column if not exists card_brand               text,
  add column if not exists card_exp                 text,
  add column if not exists last_charge_error        text,
  add column if not exists last_charge_attempt_at   timestamptz;

-- ---------------------------------------------------------------------------
-- 2. confirm_subscription_payment() — now optionally persists the card token.
--    The four card args default to NULL so 0028's single-arg callers still work.
--    When a token is supplied we save it on the sub so renewals can re-charge.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_subscription_payment(
  p_reference text,
  p_auth_code text default null,
  p_last4     text default null,
  p_brand     text default null,
  p_exp       text default null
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
begin
  select * into pay
  from public.subscription_payments
  where reference = p_reference
  for update;

  if pay is null then
    raise exception 'Unknown payment reference: %', p_reference;
  end if;

  -- Already settled — return the current subscription unchanged (idempotent),
  -- but still refresh the saved card if a newer token came through.
  if pay.status = 'completed' then
    if p_auth_code is not null then
      update public.driver_subscriptions
      set paystack_authorization_code = p_auth_code,
          card_last4 = coalesce(p_last4, card_last4),
          card_brand = coalesce(p_brand, card_brand),
          card_exp   = coalesce(p_exp, card_exp)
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

  -- Save / refresh the card token used for this charge so we can auto-renew.
  if p_auth_code is not null then
    update public.driver_subscriptions
    set paystack_authorization_code = p_auth_code,
        card_last4 = coalesce(p_last4, card_last4),
        card_brand = coalesce(p_brand, card_brand),
        card_exp   = coalesce(p_exp, card_exp),
        last_charge_error = null,
        last_charge_attempt_at = now()
    where driver_id = pay.driver_id
    returning * into result;
  end if;

  update public.profiles set subscription_status = 'active' where id = pay.driver_id;

  return result;
end;
$$;

revoke all on function public.confirm_subscription_payment(text, text, text, text, text) from public;
grant execute on function public.confirm_subscription_payment(text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- 3. record_pending_payment_for(): the renewal twin of record_pending_payment.
--    The cron has no signed-in user, so the driver is passed explicitly. Prices
--    server-side and returns the amount the edge function should charge.
-- ---------------------------------------------------------------------------
create or replace function public.record_pending_payment_for(
  p_driver uuid, p_plan text, p_reference text
)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  amt integer := public.subscription_plan_amount(p_plan);
begin
  if amt is null then
    raise exception 'Unknown subscription plan: %', p_plan;
  end if;

  insert into public.subscription_payments (driver_id, plan, amount, status, reference)
  values (p_driver, p_plan, amt, 'pending', p_reference);

  return amt;
end;
$$;

revoke all on function public.record_pending_payment_for(uuid, text, text) from public;
grant execute on function public.record_pending_payment_for(uuid, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- 4. fail_pending_payment(): mark a renewal attempt failed and record the
--    gateway reason on the subscription (so the app can prompt for a new card).
-- ---------------------------------------------------------------------------
create or replace function public.fail_pending_payment(p_reference text, p_error text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  pay public.subscription_payments;
begin
  select * into pay from public.subscription_payments where reference = p_reference for update;
  if pay is null then
    return; -- nothing to fail
  end if;

  update public.subscription_payments
  set status = 'failed', paid_at = now()
  where reference = p_reference and status = 'pending';

  update public.driver_subscriptions
  set last_charge_error = p_error,
      last_charge_attempt_at = now()
  where driver_id = pay.driver_id;
end;
$$;

revoke all on function public.fail_pending_payment(text, text) from public;
grant execute on function public.fail_pending_payment(text, text) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Cron auth. The charge-renewals edge function runs with JWT verification
--    OFF (the scheduler sends no Supabase JWT). Instead the cron job sends a
--    secret header; the function checks it via this function. The secret is
--    generated once and stored in Vault — it never appears in env or in the
--    repo, and only service_role can compare against it.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'charge_renewals_cron_key') then
    perform vault.create_secret(
      gen_random_uuid()::text,
      'charge_renewals_cron_key',
      'Shared secret the daily charge-renewals cron sends to authenticate.'
    );
  end if;
end $$;

create or replace function public.is_valid_cron_key(p_key text)
returns boolean
language sql
security definer set search_path = public, vault
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'charge_renewals_cron_key' and decrypted_secret = p_key
  );
$$;

revoke all on function public.is_valid_cron_key(text) from public;
grant execute on function public.is_valid_cron_key(text) to service_role;

-- ---------------------------------------------------------------------------
-- 6. The schedule itself. pg_net POSTs to the edge function daily at 02:00 UTC;
--    the function finds due subscriptions and charges each saved card. Re-running
--    cron.schedule with the same name just updates the existing job.
-- ---------------------------------------------------------------------------
create extension if not exists pg_net;

select cron.schedule(
  'charge-subscription-renewals',
  '0 2 * * *',
  $job$
  select net.http_post(
    url := 'https://cvoeeqtzofjbocjwzsei.functions.supabase.co/charge-renewals',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'charge_renewals_cron_key')
    ),
    body := '{}'::jsonb
  );
  $job$
);
