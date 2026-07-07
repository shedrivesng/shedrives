-- ============================================================================
-- SheDrives — Migration 0053: Google sign-in must never CREATE an account
--
-- Google is LOGIN-ONLY (client policy): accounts are created by phone sign-up.
-- But when a Google sign-in matches no existing account, GoTrue creates a
-- phone-less user at the OAuth callback — before the app gets any say. The
-- app-side cleanup (discardGoogleOnlyAccount) only runs if the app receives
-- the redirect, so junk accounts leak whenever it doesn't (seen 2026-07-07:
-- "Boardman"/"BYD" riders created from stray Google sign-ins on the APKs).
--
-- Fix: refuse the insert server-side. A phone-less user whose provider is
-- google can only be that unwanted signup. Existing-account LINKING is
-- untouched (it inserts into auth.identities, not auth.users — governed by
-- 0052), and phone/email signups pass through.
--
-- GoTrue surfaces the rejection as a "Database error ..." redirect; the apps
-- translate that via friendlyGoogleAuthError (packages/ui).
-- ============================================================================

create or replace function public.block_google_only_signup()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.phone is null
     and coalesce(new.raw_app_meta_data->>'provider', '') = 'google' then
    raise exception 'Google sign-in cannot create a SheDrives account — sign up with a phone number first';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_google_only_block on auth.users;
create trigger on_auth_user_google_only_block
  before insert on auth.users
  for each row execute function public.block_google_only_signup();
