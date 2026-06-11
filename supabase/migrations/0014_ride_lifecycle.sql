-- Ride lifecycle: real matching between rider and driver.
--
-- Status flow: requested -> accepted -> arrived -> in_progress -> completed
-- (or cancelled at any point). A rider creates a 'requested' ride with no
-- driver; a driver claims it (accepted), then drives it to completion.

-- 1. Expand the allowed statuses ---------------------------------------------
alter table public.rides drop constraint if exists rides_status_check;
alter table public.rides
  add constraint rides_status_check
  check (status in ('requested', 'accepted', 'arrived', 'in_progress', 'completed', 'cancelled'));
alter table public.rides alter column status set default 'requested';

-- 2. Denormalize the rider's name so the driver's request card can show it
--    (a driver can't read rider profiles directly under RLS).
alter table public.rides add column if not exists rider_name text;

-- 3. Driver-side RLS ----------------------------------------------------------
-- Drivers can see OPEN (unclaimed) requests.
drop policy if exists "rides_select_open_requests" on public.rides;
create policy "rides_select_open_requests"
  on public.rides for select to authenticated
  using (
    status = 'requested'
    and driver_id is null
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'driver')
  );

-- A driver can CLAIM an open request (set themselves as the driver). The WITH
-- CHECK ties the row to them; the USING guards against double-claiming.
drop policy if exists "rides_driver_accept" on public.rides;
create policy "rides_driver_accept"
  on public.rides for update to authenticated
  using (
    status = 'requested'
    and driver_id is null
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'driver')
  )
  with check (driver_id = auth.uid());

-- A driver can see + manage the rides they've already accepted.
drop policy if exists "rides_driver_select_own" on public.rides;
create policy "rides_driver_select_own"
  on public.rides for select to authenticated
  using (driver_id = auth.uid());

drop policy if exists "rides_driver_update_own" on public.rides;
create policy "rides_driver_update_own"
  on public.rides for update to authenticated
  using (driver_id = auth.uid())
  with check (driver_id = auth.uid());
