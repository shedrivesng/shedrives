-- ============================================================================
-- SheDrives — Migration 0037: blocked identities (no re-admittance)
--
-- When a user deletes/deactivates their account, their phone and email must
-- never be allowed to register again. We keep a denylist and enforce it at the
-- auth layer with two triggers on auth.users:
--   • BEFORE DELETE — copy the leaving user's phone + email onto the denylist.
--   • BEFORE INSERT — reject creation if the phone or email is on the denylist.
-- Because the guard lives on auth.users it holds no matter how the account is
-- created (phone OTP, email, admin) or deleted (edge function, dashboard).
-- ============================================================================

create table if not exists public.blocked_identities (
  id         uuid primary key default gen_random_uuid(),
  -- E.164 phone (e.g. +2348012345678) and/or a lowercased email. At least one
  -- is set. Both are stored normalized so look-ups are exact.
  phone      text,
  email      text,
  reason     text not null default 'account_deleted',
  blocked_at timestamptz not null default now(),
  constraint blocked_identities_need_one check (phone is not null or email is not null)
);

-- Fast exact-match look-ups during the insert guard.
create unique index if not exists blocked_identities_phone_key
  on public.blocked_identities (phone) where phone is not null;
create unique index if not exists blocked_identities_email_key
  on public.blocked_identities (email) where email is not null;

-- The denylist is sensitive (it ties phones to emails). Lock it down: no anon /
-- authenticated access. Only the service role and SECURITY DEFINER triggers
-- below touch it.
alter table public.blocked_identities enable row level security;
revoke all on public.blocked_identities from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Normalize helper: lowercase + trim an email; null stays null.
-- ---------------------------------------------------------------------------
create or replace function public.norm_email(p_email text)
returns text language sql immutable as $$
  select nullif(lower(trim(p_email)), '');
$$;

-- ---------------------------------------------------------------------------
-- BEFORE DELETE on auth.users — remember this identity so it can't return.
-- `on conflict do nothing` keeps re-deletes / shared values from erroring.
-- ---------------------------------------------------------------------------
create or replace function public.block_identity_on_delete()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if old.phone is not null then
    insert into public.blocked_identities (phone, reason)
    values (old.phone, 'account_deleted')
    on conflict (phone) do nothing;
  end if;
  if public.norm_email(old.email) is not null then
    insert into public.blocked_identities (email, reason)
    values (public.norm_email(old.email), 'account_deleted')
    on conflict (email) do nothing;
  end if;
  return old;
end;
$$;

drop trigger if exists on_auth_user_deleted_block on auth.users;
create trigger on_auth_user_deleted_block
  before delete on auth.users
  for each row execute function public.block_identity_on_delete();

-- ---------------------------------------------------------------------------
-- BEFORE INSERT on auth.users — refuse a previously-blocked phone or email.
-- Raised as an exception so GoTrue returns an error and no account is created.
-- ---------------------------------------------------------------------------
create or replace function public.reject_blocked_identity()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.phone is not null
     and exists (select 1 from public.blocked_identities where phone = new.phone) then
    raise exception 'This phone number is no longer eligible to register on SheDrives.'
      using errcode = 'check_violation';
  end if;
  if public.norm_email(new.email) is not null
     and exists (select 1 from public.blocked_identities where email = public.norm_email(new.email)) then
    raise exception 'This email address is no longer eligible to register on SheDrives.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_insert_guard on auth.users;
create trigger on_auth_user_insert_guard
  before insert on auth.users
  for each row execute function public.reject_blocked_identity();

-- ---------------------------------------------------------------------------
-- Optional client pre-check so the app can warn BEFORE sending an OTP, giving a
-- friendly message instead of a raw auth error. SECURITY DEFINER + a boolean
-- return means it never exposes the denylist itself.
-- ---------------------------------------------------------------------------
create or replace function public.is_identity_blocked(p_phone text, p_email text default null)
returns boolean
language sql
security definer set search_path = public
as $$
  select exists (
    select 1 from public.blocked_identities
    where (p_phone is not null and phone = p_phone)
       or (public.norm_email(p_email) is not null and email = public.norm_email(p_email))
  );
$$;

grant execute on function public.is_identity_blocked(text, text) to anon, authenticated;
