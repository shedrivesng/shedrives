-- Notification preference: ride-update emails (replaces the old SMS-updates
-- toggle in both apps' Settings). Lives on profiles (not device storage) so
-- server-side email delivery can check it before sending. Defaults to true —
-- users are opted in and the toggle opts them out.
alter table public.profiles
  add column if not exists email_updates boolean not null default true;
