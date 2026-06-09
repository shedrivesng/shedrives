-- ============================================================================
-- SheDrives — Migration 0005: verification (face-scan) storage bucket
--
-- Unlike avatars, face-scan selfies are sensitive: they're for the SheDrives
-- team to review, NOT a public picture. So this bucket is PRIVATE — only the
-- owner (and the service role, used by admin tooling) can read. Files are
-- namespaced by user id; we store the object PATH in profiles.selfie_url and
-- mint a signed URL on demand if it ever needs displaying.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('verification', 'verification', false)
on conflict (id) do nothing;

-- Owner-only access (no public read). Path convention: <user_id>/<file>.
drop policy if exists "verification_select_own" on storage.objects;
create policy "verification_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "verification_insert_own" on storage.objects;
create policy "verification_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "verification_update_own" on storage.objects;
create policy "verification_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "verification_delete_own" on storage.objects;
create policy "verification_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text
  );
