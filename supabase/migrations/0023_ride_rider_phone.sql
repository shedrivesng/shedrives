-- ============================================================================
-- SheDrives — Migration 0023: denormalize rider phone onto rides
--
-- The driver's in-ride "Call rider" action needs a number to dial. Rather than
-- have the driver read the rider's profile row (RLS scopes profiles to the owner
-- only), we follow the same pattern as rider_name: stamp the rider's phone onto
-- the ride at creation time. It's a snapshot, captured when the rider books.
-- ============================================================================

alter table public.rides
  add column if not exists rider_phone text;
