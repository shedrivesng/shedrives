-- ============================================================================
-- SheDrives — Migration 0049: scheduled rides auto-activate at pickup time
--
-- Until now a scheduled ride only stored human-readable labels ("Tomorrow,
-- 07:30") — there was no machine-readable pickup time, and nothing turned a
-- scheduled ride into a real trip. A driver could confirm one but never start
-- it, and the ride just sat in the "Confirmed" tab forever.
--
-- This adds:
--   1. `scheduled_for`      — the real pickup timestamp (the app now persists it).
--   2. `ride_type` / `rate_per_min` — carried through so the converted live ride
--      is tier-correct and priced like a normal booking.
--   3. `converted_ride_id`  — set once the scheduled ride has become a live
--      `rides` row, so it converts exactly once and drops out of the queues.
--   4. `activate_due_scheduled_rides()` + a pg_cron job that, every minute,
--      converts any scheduled ride whose time has arrived into a live ride:
--        • confirmed by a driver  → status 'accepted' (driver denormalized,
--          exactly like acceptRide) so both apps go straight into the trip;
--        • still unclaimed        → status 'requested', open to any driver.
--
-- The conversion runs server-side (SECURITY DEFINER, RLS-exempt as table owner),
-- so it works even when no app is open. Both apps already resume an active ride
-- on focus, so the newly-created ride surfaces on each side with no extra wiring.
-- ============================================================================

alter table public.scheduled_rides
  add column if not exists scheduled_for     timestamptz,
  add column if not exists ride_type         text,
  add column if not exists rate_per_min      integer,
  add column if not exists converted_ride_id uuid references public.rides (id) on delete set null;

-- The cron scan: due, not-yet-converted rides.
create index if not exists scheduled_rides_activation_idx
  on public.scheduled_rides (scheduled_for)
  where converted_ride_id is null;

-- The driver app's "do I have a confirmed pickup coming up?" lookup.
create index if not exists scheduled_rides_driver_upcoming_idx
  on public.scheduled_rides (driver_id, scheduled_for)
  where converted_ride_id is null;

-- ----------------------------------------------------------------------------
-- Convert every scheduled ride whose pickup time has arrived into a live ride.
-- Idempotent: `converted_ride_id is null` guards against a double-convert, and
-- the 6-hour floor stops it resurrecting long-past bookings the rider forgot.
-- ----------------------------------------------------------------------------
create or replace function public.activate_due_scheduled_rides()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r         record;
  v_ride_id uuid;
  v_count   integer := 0;
begin
  for r in
    select sr.*
    from public.scheduled_rides sr
    where sr.scheduled_for is not null
      and sr.converted_ride_id is null
      and sr.scheduled_for <= now()
      and sr.scheduled_for > now() - interval '6 hours'
    order by sr.scheduled_for
    for update skip locked
  loop
    v_ride_id := null;

    -- Rider fields are always denormalized (shown to the driver). Driver fields
    -- are only filled when a driver already confirmed the ride (r.driver_id set).
    insert into public.rides (
      rider_id, rider_name, rider_phone, rider_avatar_url,
      driver_id, ride_type, rate_per_min, status,
      pickup, dropoff, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng,
      fare, distance_km, duration_min, payment_method,
      driver_name, driver_phone, driver_avatar_url,
      driver_bank_name, driver_account_number, driver_account_name, car_model
    )
    select
      rp.id, rp.full_name, rp.phone, rp.avatar_url,
      r.driver_id, r.ride_type, r.rate_per_min,
      case when r.driver_id is not null then 'accepted' else 'requested' end,
      r.pickup, r.dropoff, r.pickup_lat, r.pickup_lng, r.dropoff_lat, r.dropoff_lng,
      r.price, r.distance_km, r.duration_min, 'cash',
      case when r.driver_id is not null then dp.full_name end,
      case when r.driver_id is not null then dp.phone end,
      case when r.driver_id is not null then dp.avatar_url end,
      case when r.driver_id is not null then dp.payout_bank_name end,
      case when r.driver_id is not null then dp.payout_account_number end,
      case when r.driver_id is not null then dp.payout_account_name end,
      case
        when r.driver_id is not null
        then nullif(btrim(concat_ws(' ', v.color, v.manufacturer, v.model)), '')
      end
    from public.profiles rp
    left join public.profiles dp on dp.id = r.driver_id
    left join lateral (
      select vh.color, vh.manufacturer, vh.model
      from public.vehicles vh
      where vh.driver_id = r.driver_id
      limit 1
    ) v on true
    where rp.id = r.user_id
    returning id into v_ride_id;

    -- Only stamp the link if a ride actually got created (guards the unlikely
    -- case of a rider row without a profile — otherwise we'd retry every minute).
    if v_ride_id is not null then
      update public.scheduled_rides
        set converted_ride_id = v_ride_id
        where id = r.id;
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end;
$$;

-- Only the cron job (running as the owner) should ever call this. Revoke the
-- default PUBLIC execute so it isn't reachable as a REST RPC by app users.
revoke all on function public.activate_due_scheduled_rides() from public, anon, authenticated;

-- (Re)schedule the every-minute activation job (safe to re-run).
select cron.unschedule('activate-scheduled-rides')
where exists (select 1 from cron.job where jobname = 'activate-scheduled-rides');

select cron.schedule(
  'activate-scheduled-rides',
  '* * * * *',
  $$ select public.activate_due_scheduled_rides(); $$
);
