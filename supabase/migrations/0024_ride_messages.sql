-- ============================================================================
-- SheDrives — Migration 0024: in-ride messaging (ephemeral)
--
-- Real two-way chat scoped to a ride. Messages are PERSISTED only briefly: a
-- pg_cron job purges anything older than 24 hours. A ride lasts minutes to an
-- hour and the chat is only used while the ride is live, so a short retention
-- window covers every real use — and lets us honestly say the app does not keep
-- customers' messages around.
--
-- Only the ride's two participants (its rider and its driver) can ever read or
-- send. Enforced by RLS that checks auth.uid() against the rides row; Supabase
-- Realtime applies the same SELECT policy per subscriber, so live INSERT events
-- only reach those two people.
-- ============================================================================

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  ride_id    uuid not null references public.rides (id) on delete cascade,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_ride_idx
  on public.messages (ride_id, created_at);

-- ---------------------------------------------------------------------------
-- RLS: read/write limited to the ride's rider and driver. No UPDATE/DELETE
-- policies — messages are immutable to clients; only the purge job (table
-- owner, bypasses RLS) ever deletes.
-- ---------------------------------------------------------------------------
alter table public.messages enable row level security;

create policy "ride participants read messages" on public.messages
  for select using (
    exists (
      select 1 from public.rides r
      where r.id = messages.ride_id
        and (r.rider_id = auth.uid() or r.driver_id = auth.uid())
    )
  );

create policy "ride participants send messages" on public.messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.rides r
      where r.id = messages.ride_id
        and (r.rider_id = auth.uid() or r.driver_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime: publish the table so each side sees the other's messages live.
-- (postgres_changes enforces the SELECT policy above per subscriber.)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------------------
-- 24h auto-purge — hourly sweep, rolling 24h from each message's created_at.
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;

select cron.schedule(
  'purge-old-messages',
  '0 * * * *',
  $$delete from public.messages where created_at < now() - interval '24 hours'$$
);
