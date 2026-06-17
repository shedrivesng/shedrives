-- Inspector review feedback surfaced in the driver app.
--
-- rejection_reason   — why an inspector rejected the driver's verification;
--                      shown on the review wall when verification_status='rejected'.
-- is_active          — an inspector can deactivate an already-approved driver;
--                      the app blocks use and explains why until reactivated.
-- deactivation_reason — why an active driver was deactivated; shown on the wall.
alter table public.profiles
  add column if not exists rejection_reason text,
  add column if not exists is_active boolean not null default true,
  add column if not exists deactivation_reason text;
