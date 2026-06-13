-- ============================================================================
-- SheDrives — Migration 0022: driver subscriptions
--
-- Drivers pay SheDrives a recurring access fee (weekly or monthly). This makes
-- that real on the backend. There is NO payment processor wired up yet (the app
-- avoids fintech for now), so `subscribe_to_plan` activates the subscription
-- immediately and records a "completed" payment — the card UI is cosmetic until
-- a gateway is integrated. When that happens, the gateway webhook becomes the
-- only caller that flips status to active.
--
-- Two tables:
--   driver_subscriptions  — one row per driver: their CURRENT plan + period end.
--   subscription_payments — append-only ledger, one row per charge (billing
--                           history).
--
-- profiles.subscription_status (migration 0020) stays the simple 'active' /
-- 'inactive' flag the referral bonus counts; these RPCs keep it in sync.
-- All writes go through SECURITY DEFINER RPCs so the client can never set its
-- own price or backdate a period — clients only ever SELECT their own rows.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Current subscription state — exactly one row per driver (upserted on renew).
-- ---------------------------------------------------------------------------
create table if not exists public.driver_subscriptions (
  driver_id          uuid primary key references public.profiles (id) on delete cascade,
  plan               text not null check (plan in ('weekly', 'monthly')),
  amount             integer not null,
  status             text not null default 'active' check (status in ('active', 'cancelled', 'expired')),
  auto_renew         boolean not null default true,
  started_at         timestamptz not null default now(),
  current_period_end timestamptz not null,
  cancelled_at       timestamptz,
  cancel_reason      text,
  updated_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Payment ledger — append-only, drives the Billing History screen.
-- ---------------------------------------------------------------------------
create table if not exists public.subscription_payments (
  id        uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles (id) on delete cascade,
  plan      text not null,
  amount    integer not null,
  status    text not null default 'completed' check (status in ('completed', 'failed')),
  paid_at   timestamptz not null default now()
);

create index if not exists subscription_payments_driver_idx
  on public.subscription_payments (driver_id, paid_at desc);

-- ---------------------------------------------------------------------------
-- RLS: a driver may only ever READ their own rows. Inserts/updates happen only
-- inside the SECURITY DEFINER RPCs below, so no write policies are defined.
-- ---------------------------------------------------------------------------
alter table public.driver_subscriptions enable row level security;
alter table public.subscription_payments enable row level security;

create policy "drivers read own subscription" on public.driver_subscriptions
  for select using (driver_id = auth.uid());

create policy "drivers read own payments" on public.subscription_payments
  for select using (driver_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Server-side price authority — the client never sends an amount.
-- ---------------------------------------------------------------------------
create or replace function public.subscription_plan_amount(p_plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_plan
    when 'weekly'  then 20000
    when 'monthly' then 75000
    else null
  end;
$$;

-- ---------------------------------------------------------------------------
-- subscribe_to_plan(): subscribe, renew, or switch plan. Renewing early extends
-- from the existing period end (so unused days aren't lost); a fresh/lapsed sub
-- starts from now(). Records a payment and flips profiles.subscription_status.
-- ---------------------------------------------------------------------------
create or replace function public.subscribe_to_plan(p_plan text)
returns public.driver_subscriptions
language plpgsql
security definer set search_path = public
as $$
declare
  uid          uuid := auth.uid();
  amt          integer := public.subscription_plan_amount(p_plan);
  interval_len interval := case p_plan when 'weekly' then interval '7 days'
                                       when 'monthly' then interval '1 month' end;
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

-- Lock to signed-in users only: a function's default PUBLIC execute grant would
-- otherwise let the `anon` role reach the RPC (it self-guards on auth.uid(), but
-- there's no reason to expose it).
revoke all on function public.subscribe_to_plan(text) from public;
grant execute on function public.subscribe_to_plan(text) to authenticated;

-- ---------------------------------------------------------------------------
-- cancel_my_subscription(): stop auto-renew and revoke access. Kept simple for
-- now — access ends immediately (subscription_status → 'inactive'). The reason
-- string from the cancellation survey is stored for product insight.
-- ---------------------------------------------------------------------------
create or replace function public.cancel_my_subscription(p_reason text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in.';
  end if;

  update public.driver_subscriptions
  set status        = 'cancelled',
      auto_renew    = false,
      cancelled_at  = now(),
      cancel_reason = p_reason,
      updated_at    = now()
  where driver_id = uid;

  update public.profiles set subscription_status = 'inactive' where id = uid;
end;
$$;

revoke all on function public.cancel_my_subscription(text) from public;
grant execute on function public.cancel_my_subscription(text) to authenticated;
