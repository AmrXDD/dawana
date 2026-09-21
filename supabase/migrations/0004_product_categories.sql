-- =============================================================
-- DAWANA — product categories
-- Run after 0003. Paste into Supabase → SQL Editor → Run.
-- Safe to run again.
--
-- Every product belongs to one category (Therapeutics, Nutraceuticals,
-- Cosmetics, …), managed under Admin → Categories. On the public site a
-- category only exists once it has at least one published product: until
-- then it has no nav link, no tab and no section, exactly like /products.
-- =============================================================

-- -------------------------------------------------------------
-- 1. Categories
-- -------------------------------------------------------------
create table if not exists public.categories (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  description  text,
  position     int  not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists categories_position_idx on public.categories (position);

drop trigger if exists set_updated_at on public.categories;
create trigger set_updated_at before update on public.categories
  for each row execute function public.touch_updated_at();

-- -------------------------------------------------------------
-- 2. Each product sits in one category
--    Deleting a category leaves its products uncategorised, not deleted.
-- -------------------------------------------------------------
alter table public.products
  add column if not exists category_id uuid references public.categories(id) on delete set null;

create index if not exists products_category_idx on public.products (category_id);

-- -------------------------------------------------------------
-- 3. Security: the public sees a category only while it has a
--    published product in it. Only the service role can write.
-- -------------------------------------------------------------
alter table public.categories enable row level security;

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.category_id = categories.id and p.is_published
    )
  );

grant select on public.categories to anon, authenticated;
revoke insert, update, delete, truncate on public.categories from anon, authenticated;
grant all on public.categories to service_role;

-- Let the API see the new table and column straight away.
notify pgrst, 'reload schema';

-- Done. Create categories under Admin → Categories, then pick one on each
-- product. Check with:  select name, slug, position from public.categories;
