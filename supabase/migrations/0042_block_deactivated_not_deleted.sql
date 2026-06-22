-- ============================================================================
-- SheDrives — Migration 0042: block DEACTIVATED accounts, not DELETED ones
--
-- Policy change (client, 2026-06-22): a user who DELETES their own account may
-- come back later — there's no reason to lock them out. Only accounts an
-- inspector DEACTIVATES (a ban: profiles.is_active -> false) must never return.
--
-- So we:
--   1. Remove the BEFORE DELETE denylist trigger from 0037 (deleting an account
--      no longer blocks its phone/email).
--   2. Add a trigger on profiles that denylists the identity when is_active flips
--      to false (deactivation), and lifts that block if it's reactivated.
--   3. Fix is_identity_blocked() to normalize the phone: the app passes E.164
--      with a leading "+", but auth.users (and therefore the denylist) stores it
--      WITHOUT the "+", so the old soft pre-check never matched on phone.
-- The BEFORE INSERT guard (reject_blocked_identity) and the denylist table are
-- unchanged — they still hard-stop any blocked identity from registering.
-- ============================================================================

-- 1. Self-deleted users may return: drop the delete-time block from 0037.
drop trigger if exists on_auth_user_deleted_block on auth.users;
drop function if exists public.block_identity_on_delete();

-- 2. Deactivation (ban) blocks re-entry; reactivation lifts it. Phone/email live
-- on auth.users, so the SECURITY DEFINER function looks them up by id.
create or replace function public.block_identity_on_deactivate()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  u_phone text;
  u_email text;
begin
  -- React only to an actual is_active transition.
  if new.is_active is not distinct from old.is_active then
    return new;
  end if;

  select phone, public.norm_email(email)
    into u_phone, u_email
  from auth.users where id = new.id;

  if new.is_active = false then
    -- Deactivated → denylist so this phone/email can never register again,
    -- even if the auth row is later deleted.
    -- ON CONFLICT targets must repeat 0037's partial-index predicate
    -- (`where ... is not null`) so Postgres can infer the unique index.
    if u_phone is not null and u_phone <> '' then
      insert into public.blocked_identities (phone, reason)
      values (u_phone, 'account_deactivated')
      on conflict (phone) where phone is not null do nothing;
    end if;
    if u_email is not null then
      insert into public.blocked_identities (email, reason)
      values (u_email, 'account_deactivated')
      on conflict (email) where email is not null do nothing;
    end if;
  else
    -- Reactivated → lift only the deactivation block (leave any other reason).
    if u_phone is not null and u_phone <> '' then
      delete from public.blocked_identities
      where phone = u_phone and reason = 'account_deactivated';
    end if;
    if u_email is not null then
      delete from public.blocked_identities
      where email = u_email and reason = 'account_deactivated';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_profile_deactivated_block on public.profiles;
create trigger on_profile_deactivated_block
  after update of is_active on public.profiles
  for each row execute function public.block_identity_on_deactivate();

-- 3. Normalize the phone in the soft pre-check so "+234..." (app) matches the
-- "234..." stored on auth.users / the denylist.
create or replace function public.is_identity_blocked(p_phone text, p_email text default null)
returns boolean
language sql
security definer set search_path = public
as $$
  select exists (
    select 1 from public.blocked_identities
    where (p_phone is not null and phone = regexp_replace(p_phone, '^\+', ''))
       or (public.norm_email(p_email) is not null and email = public.norm_email(p_email))
  );
$$;

grant execute on function public.is_identity_blocked(text, text) to anon, authenticated;
