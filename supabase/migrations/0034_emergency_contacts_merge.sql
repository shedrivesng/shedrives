-- Merge "next of kin" into the trusted / emergency contacts model.
--
-- Previously a rider's single next-of-kin lived on profiles.next_of_kin_* and was
-- completely disconnected from the dedicated Emergency Contacts screen (which
-- reads/writes the trusted_contacts table used by SOS). The client wants one
-- concept: the contact captured at signup IS the rider's first emergency contact
-- and must appear on that screen. So trusted_contacts becomes the single source of
-- truth and the next-of-kin columns are retired.

-- 1. Trusted contacts gain the optional relationship that next-of-kin carried.
alter table public.trusted_contacts
  add column if not exists relationship text;

-- 2. Backfill: turn every existing profile's next-of-kin into a trusted contact,
--    skipping anyone who already has an identical (name + phone) contact so the
--    migration is safe to re-run.
insert into public.trusted_contacts (user_id, name, phone, relationship)
select p.id, p.next_of_kin_name, p.next_of_kin_phone, p.next_of_kin_relationship
from public.profiles p
where coalesce(p.next_of_kin_name, '') <> ''
  and coalesce(p.next_of_kin_phone, '') <> ''
  and not exists (
    select 1
    from public.trusted_contacts tc
    where tc.user_id = p.id
      and tc.name = p.next_of_kin_name
      and tc.phone = p.next_of_kin_phone
  );

-- 3. Retire the next-of-kin columns now that the data lives in trusted_contacts.
alter table public.profiles
  drop column if exists next_of_kin_name,
  drop column if exists next_of_kin_phone,
  drop column if exists next_of_kin_relationship;
