-- =====================================================================
-- 0021: partners' contact details are for admins only.
--
-- The public key could read every column of `partners`, contact_name and
-- contact_email included, although no page showed them.
--
--  * The public role may now read only the columns the site shows. A new
--    column stays private until it is granted here and added to
--    PARTNER_COLUMNS in src/lib/content.js.
--  * The public read policy covers only that role. A signed-in account has
--    to be an admin (partners_admin_all, is_admin()).
--
-- Run AFTER the site that asks for named columns is live: the version
-- before it asks for every column, which fails once this has run.
-- Idempotent: safe to run more than once. Nothing is deleted.
--
-- To undo: grant select on public.partners to anon;
-- =====================================================================
begin;

revoke select on public.partners from anon;
grant select (id, name, type, status, mission, since_text, volunteers_text,
              display_order, created_at, kind, logo_url, website_url,
              default_location, is_visible, card_color)
  on public.partners to anon;

alter policy partners_public_read on public.partners to anon;

commit;
