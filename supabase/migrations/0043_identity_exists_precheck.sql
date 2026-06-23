-- ============================================================================
-- SheDrives — Migration 0043: "already registered" sign-up pre-check
--
-- Problem (client, 2026-06-23): the sign-up screens call signInWithOtp with
-- shouldCreateUser=true. When the phone ALREADY belongs to an account, Supabase
-- doesn't error — it just sends an OTP and logs the person into the existing
-- account. Phone uniqueness is still enforced (no duplicate is created), but the
-- user gets no signal that they're already registered; sign-up appears to "work"
-- again. We want to stop them at the sign-up step and point them to sign-in.
--
-- This adds a soft, boolean-only pre-check (mirrors is_identity_blocked from
-- 0042): does a LIVE account already use this phone or email? It is SECURITY
-- DEFINER so anon can call it before authenticating, and returns only a boolean
-- (never which field matched). The phone is normalized to match auth.users,
-- which stores it WITHOUT the leading "+". Email is checked on both auth.users
-- (set after email verification) and profiles (set from sign-up metadata), since
-- phone-OTP accounts often have no auth.users.email yet.
-- ============================================================================

create or replace function public.identity_exists(p_phone text, p_email text default null)
returns boolean
language sql
security definer set search_path = public
as $$
  select exists (
    select 1 from auth.users
    where (p_phone is not null and phone = regexp_replace(p_phone, '^\+', ''))
       or (public.norm_email(p_email) is not null and lower(email) = public.norm_email(p_email))
  ) or exists (
    select 1 from public.profiles
    where public.norm_email(p_email) is not null and lower(email) = public.norm_email(p_email)
  );
$$;

grant execute on function public.identity_exists(text, text) to anon, authenticated;
