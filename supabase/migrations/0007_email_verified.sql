-- ============================================================================
-- SheDrives — Migration 0007: profiles.email_verified
--
-- Riders sign up by PHONE, so their email starts unverified. The "Verified
-- Email" switch on Personal Info drives an email-change OTP (Supabase sends a
-- code to the address); on success we flip this flag so the verified state
-- persists across sessions. Changing the email later resets it to false.
-- ============================================================================

alter table public.profiles
  add column if not exists email_verified boolean not null default false;
