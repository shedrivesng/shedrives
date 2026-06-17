-- Denormalize each party's profile photo onto the ride, mirroring the name/phone
-- snapshots (0023/0025). RLS hides the counterpart's profile from the other side,
-- so each app needs the other party's avatar_url snapshotted onto the ride row to
-- show their actual photo (rider sees the driver's, driver sees the rider's).
alter table public.rides add column if not exists rider_avatar_url text;
alter table public.rides add column if not exists driver_avatar_url text;
