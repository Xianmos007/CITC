-- =====================================================================
-- 0015: page_content — text and options edited from the admin "Pages" tab
--
-- One row per editable page (home, who, site, ...). `overrides` holds
-- ONLY the fields Cristian changed, keyed by path ("hero.scripture").
-- Anything not in the row keeps the wording in src/data/*.js, so copy
-- changes made in code (e.g. the de-slop rewrite) still show through
-- wherever he hasn't edited.
--
-- Public can read; only admins (is_admin()) can write.
-- Idempotent: safe to run more than once.
-- =====================================================================
begin;

create table if not exists public.page_content (
  page text primary key,
  overrides jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint page_content_page_format check (page ~ '^[a-z_]{1,40}$'),
  constraint page_content_is_object check (jsonb_typeof(overrides) = 'object'),
  constraint page_content_size check (octet_length(overrides::text) <= 200000)
);

alter table public.page_content enable row level security;

drop policy if exists page_content_public_read on public.page_content;
create policy page_content_public_read on public.page_content
  for select to anon, authenticated
  using (true);

drop policy if exists page_content_admin_all on public.page_content;
create policy page_content_admin_all on public.page_content
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.page_content to anon, authenticated;
grant insert, update, delete on public.page_content to authenticated;

commit;
