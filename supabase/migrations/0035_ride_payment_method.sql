-- Per-ride payment method. SheDrives doesn't process payments — the rider pays
-- the driver directly — but the rider now chooses HOW for each ride (cash or
-- bank transfer) so the driver knows what to expect. Defaults to cash.
alter table public.rides
  add column if not exists payment_method text not null default 'cash'
    check (payment_method in ('cash', 'transfer'));
