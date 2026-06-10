-- Driver KYC persistence: extra profile columns, vehicle document arrays, and a
-- PRIVATE storage bucket for driver documents (license, profile photo, vehicle
-- photos/docs). Driver accounts stay verification_status='under_review' until an
-- inspector approves them; these uploads are what the inspector reviews.

-- 1. Driver-specific profile fields ------------------------------------------
alter table public.profiles
  add column if not exists join_as text,              -- 'Car owner' | 'Dispatch rider'
  add column if not exists license_number text,        -- license no. (cars) or NIN (bikes/tricycles)
  add column if not exists profile_photo_url text,     -- private driver-docs path (portrait)
  add column if not exists license_front_url text,     -- private driver-docs path
  add column if not exists license_back_url text;      -- private driver-docs path

-- 2. Vehicle document arrays (each holds up to 4 private driver-docs paths) ----
alter table public.vehicles
  add column if not exists interior_photos text[] not null default '{}',
  add column if not exists exterior_photos text[] not null default '{}',
  add column if not exists vehicle_license_docs text[] not null default '{}';

-- A driver registers one vehicle in KYC; keep it one-row-per-driver for upserts.
create unique index if not exists vehicles_driver_id_key on public.vehicles (driver_id);

-- 3. Private storage bucket for driver documents ------------------------------
insert into storage.buckets (id, name, public)
values ('driver-docs', 'driver-docs', false)
on conflict (id) do nothing;

-- Owner-folder RLS: files live under "<auth.uid()>/..." and only that user (and
-- service-role admin review) can touch them.
create policy "driver_docs_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'driver-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "driver_docs_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'driver-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "driver_docs_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'driver-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "driver_docs_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'driver-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
