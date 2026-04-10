-- ============================================================
-- FAMILY EXPENSE TRACKER — Supabase Schema
-- Run this entire file in your Supabase SQL Editor
-- ============================================================

-- Members table
create table if not exists members (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  avatar_color text not null default '#6366f1',
  role text not null default 'member', -- 'admin' | 'member'
  created_at timestamptz default now()
);

-- Wallet top-ups (money received)
create table if not exists wallet_topups (
  id uuid default gen_random_uuid() primary key,
  from_member_id uuid references members(id) on delete set null,
  to_member_id uuid references members(id) on delete cascade,
  amount numeric(12,2) not null,
  note text,
  date date not null default current_date,
  created_at timestamptz default now()
);

-- Expenses table
create table if not exists expenses (
  id uuid default gen_random_uuid() primary key,
  member_id uuid references members(id) on delete cascade,
  title text not null,
  amount numeric(12,2) not null,
  category text not null default 'Other',
  date date not null default current_date,
  note text,
  bill_image_url text,
  created_at timestamptz default now()
);

-- Monthly budgets
create table if not exists budgets (
  id uuid default gen_random_uuid() primary key,
  month int not null, -- 1-12
  year int not null,
  amount numeric(12,2) not null,
  created_at timestamptz default now(),
  unique(month, year)
);

-- Enable RLS (Row Level Security) - open policy for single-family use
alter table members enable row level security;
alter table wallet_topups enable row level security;
alter table expenses enable row level security;
alter table budgets enable row level security;

-- Authenticated policies (only logged-in users can access)
drop policy if exists "allow all members" on members;
drop policy if exists "allow all wallet_topups" on wallet_topups;
drop policy if exists "allow all expenses" on expenses;
drop policy if exists "allow all budgets" on budgets;

create policy "allow authenticated members" on members for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "allow authenticated wallet_topups" on wallet_topups for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "allow authenticated expenses" on expenses for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "allow authenticated budgets" on budgets for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Storage bucket for bill images
insert into storage.buckets (id, name, public) values ('bills', 'bills', true)
on conflict do nothing;

drop policy if exists "allow bill uploads" on storage.objects;
create policy "allow authenticated bill uploads" on storage.objects for all using (bucket_id = 'bills' AND auth.role() = 'authenticated') with check (bucket_id = 'bills' AND auth.role() = 'authenticated');
