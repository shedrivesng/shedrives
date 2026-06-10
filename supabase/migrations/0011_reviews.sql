-- ============================================================================
-- SheDrives — Migration 0011: reviews (ratings + complaints)
--
-- One table holds two kinds of rider feedback:
--   - 'rating'    : 1–5 stars given after a completed ride (drives the profile
--                   "Total reviews" stat and, later, a driver's average rating).
--   - 'complaint' : free-text issue raised from a ride's "Get help" sheet.
-- Stored so the future super-admin can surface them. RLS scopes to the rider.
-- ============================================================================

create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  rider_id   uuid not null references auth.users (id) on delete cascade,
  driver_id  uuid references auth.users (id) on delete set null,
  ride_id    uuid references public.rides (id) on delete set null,
  kind       text not null check (kind in ('rating', 'complaint')),
  rating     integer check (rating between 1 and 5),
  message    text,
  created_at timestamptz not null default now()
);

create index if not exists reviews_rider_id_idx on public.reviews (rider_id, created_at desc);
create index if not exists reviews_driver_id_idx on public.reviews (driver_id);

alter table public.reviews enable row level security;

drop policy if exists "reviews_owner" on public.reviews;
create policy "reviews_owner"
  on public.reviews for all
  using (auth.uid() = rider_id)
  with check (auth.uid() = rider_id);
