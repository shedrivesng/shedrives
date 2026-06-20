-- Make the per-tier pickup wait times realistic. The old seed had implausible
-- values (e.g. SheComfort = 1 min, which reads as a premium car arriving in a
-- minute). Pickup ETAs in a city realistically sit around 4–7 minutes; the app
-- shows these as "≈ N min away" until live driver positions can drive a true ETA.
update public.ride_types set wait_mins = 5 where id = 'sheGo';
update public.ride_types set wait_mins = 6 where id = 'sheComfort';
update public.ride_types set wait_mins = 4 where id = 'sheElite';
