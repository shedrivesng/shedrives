-- ============================================================================
-- SheDrives — Migration 0054: look up which app a phone number belongs to
--
-- Riders and drivers share one auth pool, so a driver's number passes the
-- login OTP in the rider app (and vice versa). The apps now guard the role
-- after the OTP, but that wastes an SMS and the user's time — this RPC lets
-- the login screen refuse the number BEFORE sending a code.
--
-- Soft pre-check like identity_exists: the client fails open on error and the
-- post-OTP guard still enforces the role, so this is UX, not the security
-- boundary. Phone arrives as E.164 with '+'; auth.users stores it without.
-- ============================================================================

create or replace function public.phone_account_role(p_phone text)
returns text
language sql
stable
security definer set search_path = public
as $$
  select p.role
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.phone = regexp_replace(p_phone, '^\+', '')
  limit 1;
$$;

grant execute on function public.phone_account_role(text) to anon, authenticated;
