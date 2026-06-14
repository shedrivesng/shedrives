-- ============================================================================
-- SheDrives — Migration 0027: live trip progress + driver payout on the ride
--
-- Two rider-facing needs:
--   1. `started_at` — stamped when the driver starts the trip, so the rider can
--      show a live running fare estimate (elapsed minutes × the locked rate).
--   2. Driver payout snapshot — riders pay drivers directly (no fintech), so at
--      ride end the rider must see where to transfer. RLS hides the driver's
--      profile from the rider, so we denormalize the payout account onto the ride
--      when the driver accepts it, mirroring driver_phone (0025).
-- ============================================================================

alter table public.rides
  add column if not exists started_at             timestamptz,
  add column if not exists driver_bank_name        text,
  add column if not exists driver_account_number   text,
  add column if not exists driver_account_name      text;
