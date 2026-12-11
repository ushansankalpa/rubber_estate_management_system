-- ============================================================================
-- RUBBER ESTATE MANAGEMENT SYSTEM (රබර් වතු කළමනාකරණ පද්ධතිය)
-- Supabase PostgreSQL Schema + Row Level Security (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";
create schema if not exists private;

-- 1. USER PROFILES (Owner vs Supervisor / Manager)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'supervisor' check (role in ('owner', 'supervisor')),
  phone text default '',
  created_at timestamptz not null default now()
);

-- Automatically create profile on Supabase Auth signup
-- First registered user becomes 'owner'; subsequent signups default to 'supervisor'
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  assigned_role text;
begin
  if not exists (select 1 from public.profiles) then
    assigned_role := 'owner';
  else
    assigned_role := 'supervisor';
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email, 'User'),
    assigned_role
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

-- 2. ESTATE SETTINGS
create table if not exists public.estate_settings (
  id int primary key default 1 check (id = 1),
  estate_name text not null default 'සශ්‍රීක රබර් වත්ත',
  default_daily_wage numeric(10,2) not null default 1500.00,
  tank_capacity_liters numeric(10,2) not null default 1200.00,
  default_company_name text not null default 'ලංකා ලේටෙක්ස් සමාගම (Lanka Latex Co.)',
  default_bole numeric(10,2) not null default 150.00,
  default_factor numeric(10,4) not null default 0.4000,
  default_rate_per_kg numeric(10,2) not null default 690.00,
  updated_at timestamptz not null default now()
);

insert into public.estate_settings (id) values (1) on conflict (id) do nothing;

-- 3. WORKERS (කිරි කපන සේවකයින්)
create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text default '',
  daily_rate numeric(10,2) not null default 1500.00,
  active boolean not null default true,
  joined_date date not null default current_date,
  notes text default '',
  created_at timestamptz not null default now()
);

-- 4. DAILY LOGS (දෛනික කිරි කැපීම් සහ වැසි දින සටහන්)
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  log_date date not null unique,
  status text not null check (status in ('tapped', 'rain', 'no_tapping')),
  total_liters numeric(10,2) not null default 0.00,
  notes text default '',
  recorded_by text default '',
  created_at timestamptz not null default now()
);

-- 5. DAILY ATTENDANCE (එක් එක් දිනයේ පැමිණි සේවකයන්)
create table if not exists public.daily_attendance (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  log_date date not null,
  worker_id uuid not null references public.workers(id) on delete cascade,
  daily_wage_snapshot numeric(10,2) not null default 1500.00,
  created_at timestamptz not null default now(),
  unique (log_date, worker_id)
);

-- 6. LORRY COLLECTIONS (ලොරියට කිරි ලබාදීම් සහ බෝලේ ගණනය)
create table if not exists public.lorry_collections (
  id uuid primary key default gen_random_uuid(),
  collection_date date not null,
  company_name text not null default '',
  lorry_number text default '',
  include_collection_day_latex boolean not null default true,
  estate_tank_liters numeric(10,2) not null default 0.00,
  lorry_measured_liters numeric(10,2) not null default 0.00,
  variance_liters numeric(10,2) not null default 0.00,
  bole_reading numeric(10,2) not null default 150.00,
  multiplier_factor numeric(10,4) not null default 0.4000,
  dry_rubber_kg numeric(10,2) not null default 0.00,
  rate_per_kg numeric(10,2) not null default 0.00,
  gross_amount numeric(12,2) not null default 0.00,
  ammonia_deduction numeric(10,2) not null default 0.00,
  transport_deduction numeric(10,2) not null default 0.00,
  other_deduction numeric(10,2) not null default 0.00,
  net_amount numeric(12,2) not null default 0.00,
  empties_tank boolean not null default true,
  payment_status text not null default 'paid' check (payment_status in ('paid', 'pending')),
  receipt_no text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

-- 7. WORKER ADJUSTMENTS (අත්තිකාරම් සහ අමතර දීමනා)
create table if not exists public.worker_adjustments (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id) on delete cascade,
  adjustment_date date not null default current_date,
  type text not null check (type in ('advance', 'bonus')),
  amount numeric(10,2) not null check (amount >= 0),
  reason text default '',
  recorded_by text default '',
  created_at timestamptz not null default now()
);

-- 8. MONTHLY SALARY PAYMENTS (මාස අවසාන වැටුප් ගෙවීම්)
create table if not exists public.salary_payments (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id) on delete cascade,
  year_month text not null,
  days_worked int not null default 0,
  base_pay numeric(12,2) not null default 0.00,
  total_bonus numeric(12,2) not null default 0.00,
  total_advances numeric(12,2) not null default 0.00,
  net_payable numeric(12,2) not null default 0.00,
  paid_amount numeric(12,2) not null default 0.00,
  paid_date date default current_date,
  status text not null default 'paid' check (status in ('paid', 'unpaid')),
  notes text default '',
  created_at timestamptz not null default now(),
  unique (worker_id, year_month)
);

-- 9. SCRAP RUBBER / CUP LUMP (ඔට්ටපාලු එකතු කිරීම් සහ විකිණීම්)
create table if not exists public.scrap_records (
  id uuid primary key default gen_random_uuid(),
  record_date date not null default current_date,
  record_type text not null check (record_type in ('collected', 'sold')),
  weight_kg numeric(10,2) not null default 0.00,
  rate_per_kg numeric(10,2) not null default 0.00,
  total_amount numeric(12,2) not null default 0.00,
  buyer_name text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

-- 10. ESTATE EXPENSES (වත්තේ වෙනත් වියදම් - පොහොර, ඇමෝනියා, එළිපෙහෙළි කිරීම්)
create table if not exists public.estate_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null check (category in ('ammonia_acid', 'fertilizer', 'weeding_labor', 'equipment', 'transport', 'other')),
  description text not null default '',
  amount numeric(12,2) not null default 0.00,
  recorded_by text default '',
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_daily_logs_date on public.daily_logs(log_date);
create index if not exists idx_daily_attendance_log_id on public.daily_attendance(daily_log_id);
create index if not exists idx_daily_attendance_date on public.daily_attendance(log_date);
create index if not exists idx_daily_attendance_worker on public.daily_attendance(worker_id);
create index if not exists idx_lorry_collections_date on public.lorry_collections(collection_date);
create index if not exists idx_worker_adjustments_worker on public.worker_adjustments(worker_id);
create index if not exists idx_worker_adjustments_date on public.worker_adjustments(adjustment_date);
create index if not exists idx_salary_payments_worker on public.salary_payments(worker_id);
create index if not exists idx_estate_expenses_date on public.estate_expenses(expense_date);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & DATA API GRANTS
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on schema private to authenticated;

alter table public.profiles enable row level security;
alter table public.estate_settings enable row level security;
alter table public.workers enable row level security;
alter table public.daily_logs enable row level security;
alter table public.daily_attendance enable row level security;
alter table public.lorry_collections enable row level security;
alter table public.worker_adjustments enable row level security;
alter table public.salary_payments enable row level security;
alter table public.scrap_records enable row level security;
alter table public.estate_expenses enable row level security;

-- Non-exposed helper functions in private schema
create or replace function private.is_owner()
returns boolean
language sql
security definer set search_path = ''
stable
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'owner'
  );
$$;

revoke execute on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

create or replace function private.is_estate_staff()
returns boolean
language sql
security definer set search_path = ''
stable
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('owner', 'supervisor')
  );
$$;

revoke execute on function private.is_estate_staff() from public, anon;
grant execute on function private.is_estate_staff() to authenticated;

-- Profiles policies
create policy "Staff can read profiles" on public.profiles
  for select to authenticated using (private.is_estate_staff());
create policy "Owners can update profiles" on public.profiles
  for update to authenticated using (private.is_owner()) with check (private.is_owner());

-- Estate Settings policies
create policy "Staff read settings" on public.estate_settings
  for select to authenticated using (private.is_estate_staff());
create policy "Owner inserts settings" on public.estate_settings
  for insert to authenticated with check (private.is_owner());
create policy "Owner updates settings" on public.estate_settings
  for update to authenticated using (private.is_owner()) with check (private.is_owner());

-- Workers policies
create policy "Staff read workers" on public.workers
  for select to authenticated using (private.is_estate_staff());
create policy "Owner inserts workers" on public.workers
  for insert to authenticated with check (private.is_owner());
create policy "Owner updates workers" on public.workers
  for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "Owner deletes workers" on public.workers
  for delete to authenticated using (private.is_owner());

-- Operational tables (Staff: both Owner and Supervisor)
create policy "Staff manage daily_logs" on public.daily_logs
  for all to authenticated using (private.is_estate_staff()) with check (private.is_estate_staff());
create policy "Staff manage daily_attendance" on public.daily_attendance
  for all to authenticated using (private.is_estate_staff()) with check (private.is_estate_staff());
create policy "Staff manage worker_adjustments" on public.worker_adjustments
  for all to authenticated using (private.is_estate_staff()) with check (private.is_estate_staff());
create policy "Staff manage scrap_records" on public.scrap_records
  for all to authenticated using (private.is_estate_staff()) with check (private.is_estate_staff());
create policy "Staff manage estate_expenses" on public.estate_expenses
  for all to authenticated using (private.is_estate_staff()) with check (private.is_estate_staff());

-- Lorry Collections (Staff read, Owner write)
create policy "Staff reads lorry_collections" on public.lorry_collections
  for select to authenticated using (private.is_estate_staff());
create policy "Owner inserts lorry_collections" on public.lorry_collections
  for insert to authenticated with check (private.is_owner());
create policy "Owner updates lorry_collections" on public.lorry_collections
  for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "Owner deletes lorry_collections" on public.lorry_collections
  for delete to authenticated using (private.is_owner());

-- Salary Payments (Staff read, Owner write)
create policy "Staff reads salary_payments" on public.salary_payments
  for select to authenticated using (private.is_estate_staff());
create policy "Owner inserts salary_payments" on public.salary_payments
  for insert to authenticated with check (private.is_owner());
create policy "Owner updates salary_payments" on public.salary_payments
  for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "Owner deletes salary_payments" on public.salary_payments
  for delete to authenticated using (private.is_owner());
