-- ============================================================================
-- SheDrives — Migration 0018: driver payout account
--
-- SheDrives holds no money — riders pay drivers directly (see earnings.ts) — so
-- the "payout account" is just the bank details a driver displays/collects into.
-- We store it on the driver's own profile row; RLS (migration 0001) already
-- scopes reads/writes to the owner, so no extra policies are needed.
-- ============================================================================

alter table public.profiles
  add column if not exists payout_bank_name      text,
  add column if not exists payout_account_number text,
  add column if not exists payout_account_name   text;
