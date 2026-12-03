-- =====================================================================
-- 0018: help_requests — neighbors asking for yard help.
--
-- Filled from the public /help page (the QR code on the yard help
-- cards). Putting a name on the list is not a promise of help: an
-- admin reviews each request and reaches out.
--
-- The public can add a request but never read one back (same pattern
-- as signups: the site inserts with its own UUID and no RETURNING).
-- Reading and updating are admin-only through is_admin(). Home
-- addresses and phone numbers live here, so nothing else reads it.
--
-- The notify-help-request edge function (service role) emails the
-- admin and copies the request to the "Yard help requests" Google
-- Sheet, once per request (notified_at guards against repeats).
--
-- Additive and idempotent: safe to run more than once.
-- =====================================================================
begin;

create table if not exists public.help_requests (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text,
  email       text,
  address     text not null,
  help_types  text[] not null default '{}',
  details     text,
  best_time   text,
  heard_from  text,
  language    text not null default 'en',
  status      text not null default 'new',
  admin_note  text,
  notified_at timestamptz,          -- set by notify-help-request once
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.help_requests drop constraint if exists help_requests_status_check;
alter table public.help_requests add constraint help_requests_status_check
  check (status in ('new', 'contacted', 'scheduled', 'done', 'closed'));

alter table public.help_requests drop constraint if exists help_requests_language_check;
alter table public.help_requests add constraint help_requests_language_check
  check (language in ('en', 'es'));

-- Someone has to be reachable, and keep every field a sensible size.
alter table public.help_requests drop constraint if exists help_requests_sizes_check;
alter table public.help_requests add constraint help_requests_sizes_check
  check (
    (coalesce(trim(phone), '') <> '' or coalesce(trim(email), '') <> '')
    and char_length(trim(name)) between 1 and 120
    and char_length(trim(address)) between 1 and 240
    and char_length(coalesce(phone, '')) <= 40
    and char_length(coalesce(email, '')) <= 160
    and char_length(coalesce(details, '')) <= 2000
    and char_length(coalesce(best_time, '')) <= 160
    and char_length(coalesce(heard_from, '')) <= 80
    and char_length(coalesce(admin_note, '')) <= 4000
    and cardinality(help_types) <= 8
  );

-- In case an earlier draft of this table exists without the column.
alter table public.help_requests add column if not exists notified_at timestamptz;

create index if not exists help_requests_created_idx
  on public.help_requests (created_at desc);

alter table public.help_requests enable row level security;

grant insert on public.help_requests to anon, authenticated;
grant select, update on public.help_requests to authenticated;

drop policy if exists help_requests_public_insert on public.help_requests;
create policy help_requests_public_insert on public.help_requests
  for insert to anon, authenticated
  with check (status = 'new' and admin_note is null and notified_at is null);

drop policy if exists help_requests_admin_all on public.help_requests;
create policy help_requests_admin_all on public.help_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

comment on table public.help_requests is
  'Yard help requests from the public /help page. Admin-only reads.';

commit;
