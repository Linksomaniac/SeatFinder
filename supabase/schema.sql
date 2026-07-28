-- SeatFinder subscriptions table.
-- Run this once in the Supabase SQL editor for your project.

create extension if not exists pgcrypto;

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  showtime_id text not null,           -- numeric AMC showtime id, extracted from the pasted URL
  theatre_name text,
  movie_title text,
  showtime_label text,                 -- human-readable date/time, filled in on first successful poll
  criteria jsonb not null,             -- {"type":"any"} | {"type":"seat","label":"F12"} | {"type":"seat_type","value":"recliner"}
  status text not null default 'active' check (status in ('active', 'notified', 'cancelled')),
  unsubscribe_token uuid not null default gen_random_uuid(),
  last_checked_at timestamptz,
  last_seat_snapshot jsonb,
  created_at timestamptz not null default now()
);

create index if not exists subscriptions_showtime_id_active_idx
  on subscriptions (showtime_id)
  where status = 'active';

create index if not exists subscriptions_unsubscribe_token_idx
  on subscriptions (unsubscribe_token);

-- Row Level Security: the web app only ever inserts/reads through the
-- service-role key from server-side API routes, never from the browser
-- directly, so we lock the table down entirely to anon/authenticated roles.
alter table subscriptions enable row level security;

-- SMS support: phone number (E.164, e.g. +15551234567) plus per-subscriber
-- channel choice. Safe to re-run against an already-created table.
alter table subscriptions add column if not exists phone text;
alter table subscriptions add column if not exists notify_email boolean not null default true;
alter table subscriptions add column if not exists notify_sms boolean not null default false;

alter table subscriptions drop constraint if exists subscriptions_at_least_one_channel;
alter table subscriptions add constraint subscriptions_at_least_one_channel
  check (notify_email or notify_sms);

alter table subscriptions drop constraint if exists subscriptions_sms_requires_phone;
alter table subscriptions add constraint subscriptions_sms_requires_phone
  check (not notify_sms or phone is not null);
