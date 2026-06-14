-- Denormalize the driver's phone onto the ride when they accept it, mirroring
-- rider_phone (0023). RLS blocks the rider from reading the driver's profile, so
-- the rider's call button needs the number snapshotted onto the ride row.
alter table public.rides add column if not exists driver_phone text;
