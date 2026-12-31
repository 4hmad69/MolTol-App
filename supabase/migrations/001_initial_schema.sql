create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  icon text not null default 'basket-outline',
  created_at timestamptz not null default now(),
  constraint categories_name_nonempty check (char_length(btrim(name)) between 2 and 120)
);

create table if not exists public.areas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  created_at timestamptz not null default now(),
  constraint areas_name_nonempty check (char_length(btrim(name)) between 2 and 120)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null unique,
  unit text not null,
  comparison_unit text not null check (comparison_unit in ('kg', 'litre', 'dozen', 'pack', 'bar', 'large')),
  created_at timestamptz not null default now(),
  constraint products_name_nonempty check (char_length(btrim(name)) between 2 and 160),
  constraint products_unit_nonempty check (char_length(btrim(unit)) between 1 and 40)
);

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  area_id uuid not null references public.areas(id) on delete restrict,
  name text not null,
  name_normalized text generated always as (lower(btrim(name))) stored,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint shops_name_nonempty check (char_length(btrim(name)) between 2 and 120),
  constraint shops_unique_per_area unique (area_id, name_normalized),
  constraint shops_id_area_unique unique (id, area_id)
);

create table if not exists public.price_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  area_id uuid not null references public.areas(id) on delete restrict,
  shop_id uuid not null,
  submitted_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  quantity numeric(10, 3) not null check (quantity > 0),
  quantity_unit text not null check (quantity_unit in ('kg', 'g', 'litre', 'ml', 'dozen', 'pack', 'bar', 'large')),
  original_price numeric(12, 2) not null check (original_price > 0),
  normalized_price numeric(12, 2) not null check (normalized_price > 0),
  comparison_unit text not null check (comparison_unit in ('kg', 'litre', 'dozen', 'pack', 'bar', 'large')),
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  constraint price_reports_shop_area_fk foreign key (shop_id, area_id)
    references public.shops(id, area_id) on delete restrict
);

create index if not exists idx_products_category_id
  on public.products (category_id);

create index if not exists idx_shops_area_id
  on public.shops (area_id);

create index if not exists idx_price_reports_area_product_created
  on public.price_reports (area_id, product_id, created_at desc);

create index if not exists idx_price_reports_shop_product_created
  on public.price_reports (shop_id, product_id, created_at desc);

create index if not exists idx_price_reports_submitted_by
  on public.price_reports (submitted_by);

alter table public.categories enable row level security;
alter table public.areas enable row level security;
alter table public.products enable row level security;
alter table public.shops enable row level security;
alter table public.price_reports enable row level security;

revoke all on public.categories from anon, authenticated;
revoke all on public.areas from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.shops from anon, authenticated;
revoke all on public.price_reports from anon, authenticated;

grant select on public.categories to anon, authenticated;
grant select on public.areas to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select, insert on public.shops to authenticated;
grant select on public.shops to anon;
grant select, insert on public.price_reports to authenticated;
grant select on public.price_reports to anon;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read areas" on public.areas;
create policy "Public can read areas"
  on public.areas
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read shops" on public.shops;
create policy "Public can read shops"
  on public.shops
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can add shops" on public.shops;
create policy "Authenticated users can add shops"
  on public.shops
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and char_length(btrim(name)) between 2 and 120
  );

drop policy if exists "Public can read approved price reports" on public.price_reports;
create policy "Public can read approved price reports"
  on public.price_reports
  for select
  to anon, authenticated
  using (is_approved = true);

drop policy if exists "Authenticated users can insert own price reports" on public.price_reports;
create policy "Authenticated users can insert own price reports"
  on public.price_reports
  for insert
  to authenticated
  with check (
    submitted_by = auth.uid()
    and is_approved = true
    and quantity > 0
    and original_price > 0
    and normalized_price > 0
  );
