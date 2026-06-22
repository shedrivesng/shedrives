-- Live driver tracking + a rider note for the driver.
--
-- The rider's ride screen shows the driver's car moving toward the pickup with a
-- real distance/ETA, so we store the driver's live position on the ride row. The
-- driver app updates it every few seconds while the ride is active; the rider
-- already subscribes to this row over realtime, so the marker moves for free.
--
-- pickup_notes is the rider's quick note to the driver ("I'm by the blue gate"),
-- editable from the ride sheet and shown to the driver on their active ride.
--
-- No new RLS: the rider already SELECTs their own ride row (so they can read the
-- driver columns), and the driver already UPDATEs the ride they've claimed (so
-- they can write the location columns).
alter table public.rides
  add column if not exists driver_lat double precision,
  add column if not exists driver_lng double precision,
  add column if not exists driver_location_at timestamptz,
  add column if not exists pickup_notes text;
