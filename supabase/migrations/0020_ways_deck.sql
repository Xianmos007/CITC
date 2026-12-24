-- =====================================================================
-- 0020: the stack of cards on Ways to help.
--
-- partners.card_color        one color per organization, for its cards
-- opportunities.card_text    a short line for the card (the full
--                            description still shows when someone signs up)
-- opportunities.card_image_url  photo for the card, kept apart from
--                            image_url so nothing appears on a card unless
--                            someone chose it for the card
--
-- Also adds Church in the City itself as an organization, hidden from the
-- Partners page, so Serve Day can carry its name.
--
-- Additive and idempotent: safe to run more than once. The site works
-- before this runs. Writes stay admin-only through the existing RLS
-- policies on both tables.
-- =====================================================================
begin;

alter table public.partners add column if not exists card_color text;
alter table public.partners drop constraint if exists partners_card_color_check;
alter table public.partners add constraint partners_card_color_check
  check (card_color is null or card_color in ('gold', 'green', 'blue', 'black', 'clay', 'cream'));
comment on column public.partners.card_color is
  'Color of this organization''s cards on Ways to help. Null shows as cream.';

alter table public.opportunities add column if not exists card_text text;
alter table public.opportunities add column if not exists card_image_url text;
alter table public.opportunities drop constraint if exists opportunities_card_image_https;
alter table public.opportunities add constraint opportunities_card_image_https
  check (card_image_url is null or card_image_url ~* '^https://[^\s/]+\.[^\s]*$');
comment on column public.opportunities.card_text is
  'Short line for the card on Ways to help. Null falls back to the description.';
comment on column public.opportunities.card_image_url is
  'Photo for the card on Ways to help (https). Null shows a plain card.';

insert into public.partners (name, kind, status, since_text, mission, is_visible, display_order, auto_notify)
select 'Church in the City', 'ministry', 'Active', 'This site',
       'The organization shown on Serve Day. Hidden from the Partners page.', false, 99, false
where not exists (select 1 from public.partners where name = 'Church in the City');

update public.partners p set card_color = v.color
from (values ('Church in the City', 'gold'), ('Better Together', 'green'),
             ('North Brevard Charities', 'blue'), ('Hope for North Brevard', 'black'),
             ('Royal Oak Ministries', 'clay')) as v(name, color)
where p.name = v.name and p.card_color is null;

commit;
