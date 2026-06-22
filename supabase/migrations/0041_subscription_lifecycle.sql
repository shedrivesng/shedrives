-- SheDrives — subscription lifecycle: soft-cancel + automatic expiry sweeps.
--
-- Two behaviour changes the client asked for (2026-06-22):
--   1. Cancelling keeps access until the paid period ends (Netflix/Bolt model),
--      instead of revoking immediately. We just stop auto-renew; an hourly sweep
--      ends access once `current_period_end` passes.
--   2. `subscription_payments` rows left 'pending' for >1h (driver closed the
--      Paystack checkout without paying) are auto-marked 'abandoned' so they
--      don't pile up as fake "pending" payments.
--
-- Idempotent: safe to re-run (create or replace, add column if not exists,
-- named cron job upserts).

-- ---------------------------------------------------------------------------
-- subscription_payments needs a creation timestamp so the pending-expiry sweep
-- can measure age. `paid_at` only gets set on success, so it can't be used.
-- ---------------------------------------------------------------------------
alter table public.subscription_payments
  add column if not exists created_at timestamptz not null default now();

-- Backfill existing rows from the millisecond epoch embedded in the Paystack
-- reference (`sd_<id>_<ms>` / `sd_renew_<id>_<ms>`) so old abandoned checkouts
-- get an accurate age instead of "just now".
update public.subscription_payments
set created_at = to_timestamp((regexp_match(reference, '(\d+)$'))[1]::bigint / 1000.0)
where reference ~ '_\d+$';

-- ---------------------------------------------------------------------------
-- cancel_my_subscription(): SOFT cancel. Stop auto-renew but keep access until
-- the current period ends. If the period has already lapsed (or the sub never
-- activated), end it immediately. Replaces the old "revoke now" behaviour.
-- ---------------------------------------------------------------------------
create or replace function public.cancel_my_subscription(p_reason text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  sub public.driver_subscriptions;
begin
  if uid is null then
    raise exception 'Not signed in.';
  end if;

  select * into sub from public.driver_subscriptions where driver_id = uid;
  if not found then
    return;
  end if;

  if sub.status = 'active' and sub.current_period_end > now() then
    -- Still inside a paid period: keep riding until it ends, just don't renew.
    -- profiles.subscription_status stays 'active'; the expiry sweep flips both
    -- once current_period_end passes.
    update public.driver_subscriptions
    set auto_renew    = false,
        cancelled_at  = now(),
        cancel_reason = p_reason,
        updated_at    = now()
    where driver_id = uid;
  else
    -- Nothing left to honour (lapsed, or a pending mandate) — end it now.
    update public.driver_subscriptions
    set status        = 'cancelled',
        auto_renew    = false,
        cancelled_at  = now(),
        cancel_reason = p_reason,
        updated_at    = now()
    where driver_id = uid;
    -- Assert service_role so the 0039 profiles column guard lets this system
    -- write through. Transaction-local; only sets the role claim, so auth.uid()
    -- (read from the sub claim, already captured above) is unaffected.
    perform set_config('request.jwt.claim.role', 'service_role', true);
    update public.profiles set subscription_status = 'inactive' where id = uid;
  end if;
end;
$$;

revoke all on function public.cancel_my_subscription(text) from public;
grant execute on function public.cancel_my_subscription(text) to authenticated;

-- ---------------------------------------------------------------------------
-- expire_lapsed_subscriptions(): end access for cancelled subs once their paid
-- period is over. Scoped to auto_renew = false so it never touches subs the
-- renewal engine (charge-renewals) is responsible for re-charging.
-- ---------------------------------------------------------------------------
create or replace function public.expire_lapsed_subscriptions()
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  n integer;
begin
  -- Assert service_role so the 0039 profiles column guard lets us sync
  -- subscription_status below. Transaction-local; reverts at commit.
  perform set_config('request.jwt.claim.role', 'service_role', true);

  with lapsed as (
    update public.driver_subscriptions
    set status     = 'expired',
        updated_at = now()
    where status = 'active'
      and auto_renew = false
      and current_period_end < now()
    returning driver_id
  ), synced as (
    update public.profiles p
    set subscription_status = 'inactive'
    from lapsed
    where p.id = lapsed.driver_id
    returning p.id
  )
  select count(*) into n from synced;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- expire_stale_pending_payments(): mark 'pending' payments older than 1h as
-- 'abandoned' (driver closed the Paystack window before paying — no charge).
-- ---------------------------------------------------------------------------
create or replace function public.expire_stale_pending_payments()
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  n integer;
begin
  update public.subscription_payments
  set status = 'abandoned'
  where status = 'pending'
    and created_at < now() - interval '1 hour';
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- run_subscription_maintenance(): the single entry point the cron job calls.
-- ---------------------------------------------------------------------------
create or replace function public.run_subscription_maintenance()
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  perform public.expire_stale_pending_payments();
  perform public.expire_lapsed_subscriptions();
end;
$$;

-- Maintenance functions are system-only — never callable by app users.
revoke all on function public.expire_lapsed_subscriptions() from public;
revoke all on function public.expire_stale_pending_payments() from public;
revoke all on function public.run_subscription_maintenance() from public;

-- ---------------------------------------------------------------------------
-- Run hourly. Named schedule → re-running this migration just updates the job.
-- ---------------------------------------------------------------------------
select cron.schedule('subscription-maintenance', '0 * * * *', $$select public.run_subscription_maintenance();$$);
