-- ============================================================================
-- SheDrives — Migration 0038: NIN verification flag
--
-- A user's NIN is verified at sign-up against a third-party identity provider
-- (Dojah) by the `verify-nin` edge function, which also confirms the returned
-- name matches the name they registered with. We record the outcome here so the
-- super-admin review can trust it and we never re-charge a lookup needlessly.
-- ============================================================================

alter table public.profiles
  add column if not exists nin_verified boolean not null default false;

-- When (UTC) the NIN was last verified, for auditing.
alter table public.profiles
  add column if not exists nin_verified_at timestamptz;
