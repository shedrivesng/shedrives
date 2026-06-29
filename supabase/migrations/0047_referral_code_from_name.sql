-- Referral codes derived from the driver's NAME + random digits (e.g. "ESDA4821")
-- instead of the old "SHE####" form. Drivers don't supply a name at sign-up
-- (it's collected at KYC), so the code is no longer minted at account creation —
-- a trigger fills it the moment the driver's full_name is set.

-- ---------------------------------------------------------------------------
-- New generator: a 4-letter base taken from the name (first two + last two
-- letters, so it reads as "from their name") + 4 random digits. Falls back to
-- random LETTERS (never "SHE") when there's no usable name yet. Loops until the
-- candidate is unused so the unique index never trips.
-- ---------------------------------------------------------------------------
create or replace function public.generate_referral_code(seed_name text)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  letters   text;
  base      text;
  candidate text;
begin
  letters := upper(regexp_replace(coalesce(seed_name, ''), '[^a-zA-Z]', '', 'g'));
  if length(letters) >= 4 then
    base := substr(letters, 1, 2) || substr(letters, length(letters) - 1, 2);
  elsif length(letters) >= 1 then
    base := rpad(letters, 4, 'X');
  else
    -- No name: 4 random letters (map md5 hex digits onto A-J) so it's never "SHE".
    base := upper(translate(substr(md5(random()::text), 1, 4), '0123456789', 'ABCDEFGHIJ'));
  end if;

  loop
    candidate := base || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.profiles where referral_code = candidate);
  end loop;
  return candidate;
end;
$$;

-- ---------------------------------------------------------------------------
-- Fill a driver's referral_code from their name as soon as it's known (KYC sets
-- full_name). Only acts when the code is still null, so it never churns an
-- already-issued, shareable code. Riders never get one.
-- ---------------------------------------------------------------------------
create or replace function public.ensure_driver_referral_code()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.role = 'driver'
     and new.referral_code is null
     and coalesce(new.full_name, '') <> '' then
    new.referral_code := public.generate_referral_code(new.full_name);
  end if;
  return new;
end;
$$;

drop trigger if exists ensure_driver_referral_code_trg on public.profiles;
create trigger ensure_driver_referral_code_trg
  before insert or update on public.profiles
  for each row execute function public.ensure_driver_referral_code();

-- ---------------------------------------------------------------------------
-- handle_new_user: stop minting the OWN referral_code at creation (no name yet).
-- The trigger above fills it at KYC. referred_by resolution is unchanged.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_role  public.user_role :=
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'rider');
  ref_by    uuid;
  given_code text := nullif(trim(new.raw_user_meta_data ->> 'referral_code'), '');
begin
  -- Link the referrer (only drivers can refer, and be referred).
  if given_code is not null and new_role = 'driver' then
    select p.id into ref_by
    from public.profiles p
    where p.referral_code = upper(given_code) and p.role = 'driver'
    limit 1;
  end if;

  -- referral_code is left null here; ensure_driver_referral_code fills it once
  -- the driver's full_name is set (so it's name-derived, never "SHE####").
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
    null,
    ref_by
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Backfill: re-issue name-derived codes for existing drivers (replaces any old
-- "SHE####" codes). Drivers with no name yet are reset to null so the trigger
-- mints one at KYC. Safe pre-launch — no real shared codes exist yet.
-- ---------------------------------------------------------------------------
update public.profiles
set referral_code = public.generate_referral_code(full_name)
where role = 'driver' and coalesce(full_name, '') <> '';

update public.profiles
set referral_code = null
where role = 'driver' and coalesce(full_name, '') = '';
