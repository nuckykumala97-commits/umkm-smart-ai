-- UMKM SMART AI: jalankan seluruh skrip ini di Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.business_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  business_name text not null default '',
  business_type text not null default 'Lainnya',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  amount numeric(15,2) not null check (amount > 0),
  category text not null,
  note text,
  tx_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity numeric(15,3) not null default 0 check (quantity >= 0),
  unit text not null default 'pcs',
  min_quantity numeric(15,3) not null default 0 check (min_quantity >= 0),
  cost_per_unit numeric(15,2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.business_profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.inventory enable row level security;

drop policy if exists "profile own rows" on public.business_profiles;
create policy "profile own rows" on public.business_profiles for all
using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "transactions own rows" on public.transactions;
create policy "transactions own rows" on public.transactions for all
using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "inventory own rows" on public.inventory;
create policy "inventory own rows" on public.inventory for all
using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists transactions_user_date_idx on public.transactions(user_id, tx_date desc);
create index if not exists inventory_user_name_idx on public.inventory(user_id, name);
