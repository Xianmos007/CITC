-- =====================================================================
-- 0016: custom_pages — new pages made from a template in the admin
-- "Pages" tab (address, template, words and photos, menu link).
--
-- Public can read published pages only; only admins (is_admin()) can
-- create, change or delete. Idempotent: safe to run more than once.
-- =====================================================================
begin;

create table if not exists public.custom_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  template text not null default 'simple',
  content jsonb not null default '{}'::jsonb,
  in_menu boolean not null default false,
  menu_label text,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint custom_pages_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60
    and slug not in ('who','partners','volunteer','gallery','blog','admin','assets','api','p')
  ),
  constraint custom_pages_title_len check (length(title) between 1 and 120),
  constraint custom_pages_template check (template in ('simple','sections')),
  constraint custom_pages_content_object check (jsonb_typeof(content) = 'object'),
  constraint custom_pages_content_size check (octet_length(content::text) <= 200000),
  constraint custom_pages_menu_label_len check (menu_label is null or length(menu_label) <= 40)
);

alter table public.custom_pages enable row level security;

drop policy if exists custom_pages_public_read on public.custom_pages;
create policy custom_pages_public_read on public.custom_pages
  for select to anon, authenticated
  using (published);

drop policy if exists custom_pages_admin_all on public.custom_pages;
create policy custom_pages_admin_all on public.custom_pages
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.custom_pages to anon, authenticated;
grant insert, update, delete on public.custom_pages to authenticated;

commit;
