-- ============================================================================
-- MechaCloud Inventory — PT Mecha Digital Nusantara
-- Supabase PostgreSQL Schema, RBAC Row Level Security (RLS), Storage & Seed
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABEL PROFILES (Role-Based Access Control: owner | staff)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);

-- 2. TABEL PRODUCTS (Master Katalog Produk & Stok Top-Up Game)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  game text not null,
  sku text not null unique,
  name text not null,
  cost_price integer not null check (cost_price >= 0),
  sell_price integer not null check (sell_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 15 check (min_stock >= 1),
  status text not null default 'active' check (status in ('active', 'inactive')),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. TABEL STOCK_LOGS (Audit Trail Mutasi Stok IN / OUT)
create table if not exists public.stock_logs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  sku text not null,
  product_name text not null,
  admin_id uuid references public.profiles(id) on delete set null,
  admin_name text not null,
  type text not null check (type in ('IN', 'OUT')),
  quantity integer not null check (quantity > 0),
  prev_stock integer not null,
  next_stock integer not null,
  note text not null,
  created_at timestamptz not null default now()
);

-- Auto-update updated_at on products
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- Auto-create profile when a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_role text;
  v_name text;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'staff');
  if v_role not in ('owner', 'staff') then
    v_role := 'staff';
  end if;
  v_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name, email, role)
  values (new.id, v_name, new.email, v_role)
  on conflict (id) do update set full_name = excluded.full_name, role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — KEAMANAN LEVEL DATABASE
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.stock_logs enable row level security;

-- Helper function to check owner role
create or replace function public.is_owner()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
$$;

-- Profiles policies
drop policy if exists "Authenticated can view profiles" on public.profiles;
create policy "Authenticated can view profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Products policies (Owner & Staff: Select, Insert, Update | ONLY Owner: Delete)
drop policy if exists "Authenticated can view products" on public.products;
create policy "Authenticated can view products"
  on public.products for select
  to authenticated
  using (true);

drop policy if exists "Authenticated can insert products" on public.products;
create policy "Authenticated can insert products"
  on public.products for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated can update products" on public.products;
create policy "Authenticated can update products"
  on public.products for update
  to authenticated
  using (true);

drop policy if exists "Only owner can delete products" on public.products;
create policy "Only owner can delete products"
  on public.products for delete
  to authenticated
  using (public.is_owner());

-- Stock Logs policies (Immutable audit trail: Select & Insert only)
drop policy if exists "Authenticated can view stock logs" on public.stock_logs;
create policy "Authenticated can view stock logs"
  on public.stock_logs for select
  to authenticated
  using (true);

drop policy if exists "Authenticated can insert stock logs" on public.stock_logs;
create policy "Authenticated can insert stock logs"
  on public.stock_logs for insert
  to authenticated
  with check (true);

-- ============================================================================
-- CLOUD OBJECT STORAGE BUCKET (product-images)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can read product images" on storage.objects;
create policy "Public can read product images"
  on storage.objects for select
  to public
  using (bucket_id = 'product-images');

drop policy if exists "Authenticated can upload product images" on storage.objects;
create policy "Authenticated can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "Authenticated can update product images" on storage.objects;
create policy "Authenticated can update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images');

-- ============================================================================
-- SEED DATA AWAL — PT MECHA DIGITAL NUSANTARA
-- ============================================================================
insert into public.products (game, sku, name, cost_price, sell_price, stock, min_stock, status)
values
  ('Mobile Legends', 'MLBB-86',   '86 Diamonds',                 19200,  22500, 145, 30, 'active'),
  ('Mobile Legends', 'MLBB-WDP',  'Weekly Diamond Pass',         26500,  29900,  88, 25, 'active'),
  ('Mobile Legends', 'MLBB-514',  '514 Diamonds',               118000, 132000,  12, 15, 'active'),
  ('Valorant',       'VAL-475',   '475 Valorant Points',         51000,  56000,  64, 20, 'active'),
  ('Valorant',       'VAL-1000',  '1000 Valorant Points',       104000, 112000,   8, 15, 'active'),
  ('Free Fire',      'FF-140',    '140 Diamonds',                17500,  20500, 110, 25, 'active'),
  ('Free Fire',      'FF-720',    '720 Diamonds',                88000,  98000,   6, 15, 'active'),
  ('Genshin Impact', 'GI-WELKIN', 'Blessing of the Welkin Moon', 58000,  65000,  42, 15, 'active'),
  ('Genshin Impact', 'GI-980',    '980 Genesis Crystals',       179000, 199000,   0, 10, 'active'),
  ('PUBG Mobile',    'PUBG-325',  '325 UC Global',               69000,  76500,  54, 15, 'active'),
  ('Steam Wallet',   'STM-60K',   'Steam Wallet IDR 60.000',     61500,  67000,  31, 10, 'active')
on conflict (sku) do nothing;

insert into public.stock_logs (sku, product_name, admin_name, type, quantity, prev_stock, next_stock, note)
select * from (values
  ('MLBB-86',  '86 Diamonds',          'Rifaldo Firmansyah (Owner)', 'IN',  100, 45, 145, 'Restock persiapan event M-Series'),
  ('VAL-1000', '1000 Valorant Points', 'Nadia Putri (Staff)',        'OUT',  12, 20,   8, 'Penjualan shift malam (bundle skin baru)'),
  ('GI-980',   '980 Genesis Crystals', 'Nadia Putri (Staff)',        'OUT',  10, 10,   0, 'Habis terjual saat banner update'),
  ('PUBG-325', '325 UC Global',        'Rifaldo Firmansyah (Owner)', 'IN',   40, 14,  54, 'Restock rutin distributor resmi')
) as seed(sku, product_name, admin_name, type, quantity, prev_stock, next_stock, note)
where not exists (select 1 from public.stock_logs limit 1);
