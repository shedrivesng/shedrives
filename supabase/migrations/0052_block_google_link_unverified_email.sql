-- ============================================================================
-- SheDrives — Migration 0052: Google may only link to a VERIFIED email
--
-- GoTrue auto-links a Google sign-in to an existing account whenever exactly
-- one account carries that email — even if the email was merely TYPED at
-- sign-up and never verified (it sits unverified in the phone identity's
-- identity_data). That means someone who mistypes a stranger's Gmail at
-- sign-up hands that Gmail's owner a Google login into their account.
--
-- Fix: a BEFORE INSERT trigger on auth.identities rejects a 'google' identity
-- being attached to an existing phone account unless that account's CONFIRMED
-- email (auth.users.email + email_confirmed_at) matches the Google email.
-- Verifying the email under Personal Info sets exactly that, so the legit
-- path stays open: verify once, then Google login works.
--
-- Fresh Google-only signups (no phone on the user row) pass through untouched:
-- Google is login-only, so the apps already reject and self-delete those.
--
-- GoTrue surfaces a trigger rejection as a generic "Database error ..."
-- redirect; the apps translate that into a "verify your email first" message
-- (friendlyGoogleAuthError in packages/ui/lib/google-oauth-browser.ts).
-- ============================================================================

create or replace function public.block_google_link_unverified_email()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  u_phone text;
  u_email text;
  u_confirmed timestamptz;
  g_email text;
begin
  if new.provider <> 'google' then
    return new;
  end if;

  select phone, public.norm_email(email), email_confirmed_at
    into u_phone, u_email, u_confirmed
  from auth.users where id = new.user_id;

  -- Not an existing SheDrives (phone) account → brand-new Google-only user;
  -- let it through, the app turns it away.
  if u_phone is null or u_phone = '' then
    return new;
  end if;

  g_email := public.norm_email(new.identity_data->>'email');

  -- Link allowed only when this account VERIFIED this exact email.
  if u_confirmed is not null and u_email is not null and u_email = g_email then
    return new;
  end if;

  raise exception 'Google sign-in blocked: this account has not verified the email %', g_email;
end;
$$;

drop trigger if exists on_google_identity_link_check on auth.identities;
create trigger on_google_identity_link_check
  before insert on auth.identities
  for each row execute function public.block_google_link_unverified_email();
