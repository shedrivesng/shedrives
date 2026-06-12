-- ============================================================================
-- SheDrives — Migration 0020: driver referrals ("Invite & earn")
--
-- Referrals are DRIVER-ONLY: a driver shares their code, and another driver who
-- signs up with it is linked back. The Invite & Earn screen shows each referred
-- driver's approval status (their own verification_status — inspector approval),
-- while the bonus still unlocks on referrals who SUBSCRIBE to a plan.
--
-- Adds three profile columns:
--   referral_code        — the driver's own shareable code (unique).
--   referred_by          — who referred this driver (null = organic signup).
--   subscription_status  — 'inactive' | 'active'; the subscriptions flow flips
--                          this to 'active' on subscribe (not built yet, so it
--                          stays 'inactive' for now — the bonus count is honest).
-- ============================================================================

alter table public.profiles
  add column if not exists referral_code       text,
  add column if not exists referred_by         uuid references public.profiles (id) on delete set null,
  add column if not exists subscription_status text not null default 'inactive';

-- ---------------------------------------------------------------------------
-- Code generator: a name-derived prefix + 4 random chars (e.g. "MARY3K9").
-- Loops until it finds an unused code, so the unique index never trips.
-- ---------------------------------------------------------------------------
create or replace function public.generate_referral_code(seed_name text)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  prefix    text;
  candidate text;
begin
  prefix := upper(substr(regexp_replace(coalesce(seed_name, ''), '[^a-zA-Z]', '', 'g'), 1, 4));
  if length(prefix) < 2 then
    prefix := 'SHE';
  end if;
  loop
    candidate := prefix || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
    exit when not exists (select 1 from public.profiles where referral_code = candidate);
  end loop;
  return candidate;
end;
$$;

-- Backfill codes for existing drivers (riders don't get one).
update public.profiles
set referral_code = public.generate_referral_code(full_name)
where role = 'driver' and referral_code is null;

create unique index if not exists profiles_referral_code_key on public.profiles (referral_code);
create index if not exists profiles_referred_by_idx on public.profiles (referred_by);

-- ---------------------------------------------------------------------------
-- Recreate handle_new_user (was migration 0001): same behaviour, plus it now
-- mints a referral_code for new drivers and resolves referred_by from the
-- 'referral_code' passed in sign-up metadata (referrer must be a driver).
-- CREATE OR REPLACE preserves the execute revoke from migration 0002.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_role  public.user_role :=
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'rider');
  ref_code  text;
  ref_by    uuid;
  given_code text := nullif(trim(new.raw_user_meta_data ->> 'referral_code'), '');
begin
  if new_role = 'driver' then
    ref_code := public.generate_referral_code(new.raw_user_meta_data ->> 'full_name');
  end if;

  -- Link the referrer (only drivers can refer, and be referred).
  if given_code is not null and new_role = 'driver' then
    select p.id into ref_by
    from public.profiles p
    where p.referral_code = upper(given_code) and p.role = 'driver'
    limit 1;
  end if;

  insert into public.profiles (
    id, role, full_name, phone, email, city, verification_status, referral_code, referred_by
  )
  values (
    new.id,
    new_role,
    new.raw_user_meta_data ->> 'full_name',
    coalesce(new.phone, new.raw_user_meta_data ->> 'phone'),
    coalesce(new.email, new.raw_user_meta_data ->> 'email'),
    new.raw_user_meta_data ->> 'city',
    case when new_role = 'driver' then 'under_review' else 'verified' end,
    ref_code,
    ref_by
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- list_my_referrals(): the drivers a caller has referred, with only the columns
-- the Invite & Earn screen needs. SECURITY DEFINER so we DON'T have to open a
-- broad SELECT policy on profiles (which would leak referees' NIN, docs, etc.).
-- Scoped to auth.uid(), so a driver only ever sees their own referrals.
-- ---------------------------------------------------------------------------
create or replace function public.list_my_referrals()
returns table (
  id                  uuid,
  full_name           text,
  verification_status text,
  subscription_status text,
  created_at          timestamptz
)
language sql
security definer set search_path = public
stable
as $$
  select p.id, p.full_name, p.verification_status, p.subscription_status, p.created_at
  from public.profiles p
  where p.referred_by = auth.uid()
  order by p.created_at desc;
$$;

grant execute on function public.list_my_referrals() to authenticated;
