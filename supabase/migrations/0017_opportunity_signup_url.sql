-- =====================================================================
-- 0017: opportunities.signup_url — an optional outside sign-up page.
--
-- When set, the public site sends volunteers to the partner's own
-- sign-up page (new tab) instead of CITC's signup form, and hides the
-- spots count. Only https addresses are allowed. Writes stay admin-only
-- through the existing opportunities RLS policies.
--
-- Additive and idempotent: safe to run more than once. The site works
-- before this runs (the column is simply absent).
-- =====================================================================
begin;

alter table public.opportunities
  add column if not exists signup_url text;

alter table public.opportunities
  drop constraint if exists opportunities_signup_url_https;

alter table public.opportunities
  add constraint opportunities_signup_url_https
  check (signup_url is null or signup_url ~* '^https://[^\s/]+\.[^\s]*$');

comment on column public.opportunities.signup_url is
  'Optional partner sign-up page (https). When set, the site links there instead of using CITC signups.';

commit;
