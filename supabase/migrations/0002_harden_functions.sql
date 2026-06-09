-- ============================================================================
-- SheDrives — Migration 0002: harden the auth/profile functions
--
-- Both functions from 0001 are used only by triggers, never called directly by
-- the apps. The Supabase linter flags two things we fix here:
--   1. `touch_updated_at` has a mutable search_path  -> pin it.
--   2. Both are reachable as RPC endpoints (/rest/v1/rpc/...) by anon and
--      signed-in users -> revoke EXECUTE so only the triggers can run them.
-- ============================================================================

-- 1. Pin the search_path on touch_updated_at (handle_new_user already sets it).
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. These run inside triggers (as the table owner), so no API role needs to
--    call them. Lock the RPC surface down.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
