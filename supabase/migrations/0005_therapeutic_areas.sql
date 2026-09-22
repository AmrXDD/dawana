-- =============================================================
-- DAWANA — therapeutic areas as categories, with their suppliers
-- Run after 0004. Paste into Supabase → SQL Editor → Run.
-- Safe to run again: it never overwrites edits made in the admin.
--
-- The six therapeutic areas become the product categories (Admin →
-- Categories). Each one lists the suppliers that support it, and gets its
-- own page at /therapeutics/<slug>. An area shows on the site while it has
-- a published product or at least one supplier assigned.
-- =============================================================

-- -------------------------------------------------------------
-- 1. Suppliers per category (partner logo ids, e.g. 'ultra-medica')
-- -------------------------------------------------------------
alter table public.categories
  add column if not exists partner_slugs text[] not null default '{}';

-- -------------------------------------------------------------
-- 2. The public may read every category. What appears on the site is
--    decided by the app (published products or suppliers assigned);
--    the names themselves aren't private. Writes stay server-only.
-- -------------------------------------------------------------
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated
  using (true);

-- -------------------------------------------------------------
-- 3. The six areas from the company profile, with their suppliers.
--    An area that already exists keeps its name, description and order;
--    it only receives the suppliers if it has none yet.
-- -------------------------------------------------------------
insert into public.categories (slug, name, description, position, partner_slugs) values
  ('mom-and-baby',   'Mom & Baby Care',
   'Maternal and infant nutrition, supplementation and daily-care lines built for the most sensitive stage of life.',
   0, array['bebina','gp','ibn-al-haytham','novatec']),
  ('diabetes',       'Diabetes',
   'Glycaemic management and monitoring support for one of the region''s most prevalent chronic conditions.',
   1, array['brudylab','medico-labs','ultra-medica','west-coast']),
  ('neurology',      'Neurology',
   'Neurological and cognitive-health therapies sourced from partners with deep clinical pedigree.',
   2, array['biomed','ibn-al-haytham','ultra-medica']),
  ('nutraceuticals', 'Nutraceuticals',
   'Evidence-led supplementation — vitamins, minerals and functional formulations for everyday wellbeing.',
   3, array['ibn-al-haytham','swiss-energy','west-coast','wug']),
  ('ophthalmology',  'Ophthalmology',
   'Ocular care, dry-eye management and vision-support products for clinic and pharmacy channels.',
   4, array['ibn-al-haytham','medico-labs','ultra-medica']),
  ('oral-care',      'Oral Care',
   'Preventive and therapeutic oral-health ranges for dental practices and retail pharmacy.',
   5, array['bluem','hager-werken','miradent'])
on conflict (slug) do update
  set partner_slugs = case
    when cardinality(public.categories.partner_slugs) = 0 then excluded.partner_slugs
    else public.categories.partner_slugs
  end;

-- -------------------------------------------------------------
-- 4. Products that already carry a therapeutic area join the matching
--    category, unless they've been given one already.
-- -------------------------------------------------------------
update public.products p
set category_id = c.id
from public.categories c
where p.category_id is null
  and p.therapeutic_area is not null
  and c.slug = p.therapeutic_area;

notify pgrst, 'reload schema';

-- Done. Check with:
--   select position, name, slug, partner_slugs from public.categories order by position;
