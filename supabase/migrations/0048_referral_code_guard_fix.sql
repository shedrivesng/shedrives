-- Migration 0047 added name-derived referral codes, but two things silently
-- defeated it on the live database:
--
--   1. The 0039 `guard_profile_protected_columns` BEFORE UPDATE trigger reverts
--      ANY change to `referral_code` for non-service-role callers
--      (`new.referral_code := old.referral_code`). So both the KYC-time mint and
--      the backfill were rolled back — codes stayed "SHE####".
--   2. 0047's `ensure_driver_referral_code_trg` fired BEFORE the guard
--      (triggers fire in alphabetical name order, 'e' < 'p'), so even its mint
--      was reverted by the guard afterwards.
--
-- Fix, keeping the guard's protection fully intact:
--   * Recreate the ensure trigger with a name that sorts AFTER the guard
--     (`z_...`). Now the guard reverts referral_code to OLD first, THEN the
--     ensure trigger mints from null. Net effect: the SYSTEM can fill a null code
--     once (at KYC, when full_name is known), but a USER can still never set or
--     change an issued code — the guard reverts user-supplied values, and the
--     ensure trigger only acts when the code is still null.
--   * Re-run the backfill with both triggers temporarily disabled so the existing
--     "SHE####" codes are actually replaced. This runs inside the migration
--     transaction, so any failure rolls the DISABLE back automatically.

-- ---------------------------------------------------------------------------
-- 1. Move the ensure trigger to fire AFTER the guard.
-- ---------------------------------------------------------------------------
drop trigger if exists ensure_driver_referral_code_trg on public.profiles;
drop trigger if exists z_ensure_driver_referral_code_trg on public.profiles;
create trigger z_ensure_driver_referral_code_trg
  before insert or update on public.profiles
  for each row execute function public.ensure_driver_referral_code();

-- ---------------------------------------------------------------------------
-- 2. Backfill existing drivers, bypassing the protective triggers.
-- ---------------------------------------------------------------------------
alter table public.profiles disable trigger profiles_guard_protected_columns;
alter table public.profiles disable trigger z_ensure_driver_referral_code_trg;

update public.profiles
set referral_code = public.generate_referral_code(full_name)
where role = 'driver' and coalesce(full_name, '') <> '';

update public.profiles
set referral_code = null
where role = 'driver' and coalesce(full_name, '') = '';

alter table public.profiles enable trigger z_ensure_driver_referral_code_trg;
alter table public.profiles enable trigger profiles_guard_protected_columns;
