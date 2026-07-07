-- The rider's ride sheet shows the car's plate number (Bolt-style) so she can
-- identify the right vehicle at pickup. Snapshotted onto the ride at accept
-- time (like driver_name / car_model) because RLS hides the driver's vehicle
-- row from the rider.
alter table public.rides add column if not exists car_plate text;
