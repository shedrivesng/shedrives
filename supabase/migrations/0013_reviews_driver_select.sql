-- Let a driver read the reviews written ABOUT them (driver_id = their uid), so
-- the driver app can show their star rating, distribution, and recent feedback.
-- Riders keep their existing owner policy for the reviews they wrote.
drop policy if exists "reviews_select_for_driver" on public.reviews;
create policy "reviews_select_for_driver"
  on public.reviews for select to authenticated
  using (driver_id = auth.uid());
