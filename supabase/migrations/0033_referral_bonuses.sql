-- Referral bonus ledger. A driver earns a fixed bonus once enough of the drivers
-- they referred have an active subscription ([[project-driver-growth]]). SheDrives
-- holds no money, so there's no in-app wallet — instead each earned bonus is
-- recorded here as the super admin's payout queue/notification, and an admin marks
-- it 'paid' after paying the driver out manually.
create table if not exists public.referral_bonuses (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null,
  status text not null default 'earned' check (status in ('earned', 'paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  -- One bonus per driver for this program.
  unique (driver_id)
);

alter table public.referral_bonuses enable row level security;

-- A driver can read only their own bonus. Inserts happen via the SECURITY DEFINER
-- RPC below (server-enforced eligibility); the super admin uses the service role
-- (bypasses RLS) to list earned bonuses and mark them paid.
drop policy if exists referral_bonuses_select_own on public.referral_bonuses;
create policy referral_bonuses_select_own on public.referral_bonuses
  for select using (driver_id = auth.uid());

-- Claim the referral bonus. Threshold + amount live server-side so the client
-- can't fake eligibility or the figure. Creates one 'earned' row per driver (the
-- admin's payout notification); idempotent — re-claiming returns the existing row.
create or replace function public.claim_referral_bonus()
returns public.referral_bonuses
language plpgsql
security definer
set search_path = public
as $$
declare
  threshold constant int := 3;
  bonus_amount constant int := 10000;
  subs int;
  existing public.referral_bonuses;
  result public.referral_bonuses;
begin
  select * into existing from public.referral_bonuses where driver_id = auth.uid();
  if found then
    return existing;
  end if;

  select count(*) into subs
  from public.profiles p
  where p.referred_by = auth.uid() and p.subscription_status = 'active';

  if subs < threshold then
    raise exception 'Not enough subscribed referrals to claim the bonus yet.';
  end if;

  insert into public.referral_bonuses (driver_id, amount, status)
  values (auth.uid(), bonus_amount, 'earned')
  returning * into result;
  return result;
end;
$$;

grant execute on function public.claim_referral_bonus() to authenticated;
