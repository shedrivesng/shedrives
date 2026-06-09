-- ============================================================================
-- SheDrives — Migration 0009: dynamic-fare surcharges
--
-- Fares are now computed from the trip's estimated duration (₦350/min) plus a
-- flat per-tier surcharge: SheGo +0, SheComfort +1000, SheElite +1500 (Elite is
-- always the priciest). `base_price` is kept only as a fallback estimate shown
-- when we can't compute distance (e.g. location permission denied), so we also
-- nudge those fallbacks into the same ordering.
-- ============================================================================

alter table public.ride_types
  add column if not exists surcharge integer not null default 0;

update public.ride_types set surcharge = 0,    base_price = 2000 where id = 'sheGo';
update public.ride_types set surcharge = 1000, base_price = 3000 where id = 'sheComfort';
update public.ride_types set surcharge = 1500, base_price = 3500 where id = 'sheElite';
