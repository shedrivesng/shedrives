-- ============================================================================
-- SheDrives — Migration 0026: per-minute pricing model + traffic protection
--
-- The flat ₦350/min fare is replaced by a per-tier per-minute rate (client,
-- 2026-06-14):
--   SheElite   ₦335/min   SheComfort ₦285/min   SheGo ₦235/min
-- The old flat per-tier `surcharge` is retired (set to 0) — price is now purely
-- rate × minutes. Traffic protection (charge 50% below 15 km/h) is metered live
-- on the device, so it needs no schema; we only LOCK the chosen tier's rate onto
-- the ride at booking time so the driver's meter and the rider's quote agree.
-- ============================================================================

-- Per-tier per-minute rate (naira). Source of truth for the booking estimate.
alter table public.ride_types
  add column if not exists per_minute integer not null default 0;

update public.ride_types set per_minute = 235, surcharge = 0, base_price = 4700 where id = 'sheGo';
update public.ride_types set per_minute = 285, surcharge = 0, base_price = 5700 where id = 'sheComfort';
update public.ride_types set per_minute = 335, surcharge = 0, base_price = 6700 where id = 'sheElite';

-- The per-minute rate in force for THIS ride, copied from the chosen tier when
-- the rider books. Locks the price so a later catalog change can't re-rate an
-- in-flight trip, and gives the driver's live meter an authoritative rate.
alter table public.rides
  add column if not exists rate_per_min integer;
