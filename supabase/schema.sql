-- ============================================================================
-- LabAssist — Smart Laboratory Equipment Management System
-- PostgreSQL Schema for Supabase
-- Run this script in your Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. EQUIPMENT TABLE
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  equipment_code text not null unique,
  name text not null,
  category text not null default 'General Lab',
  rfid_uid text not null unique,
  total_quantity integer not null check (total_quantity >= 0),
  available_quantity integer not null check (available_quantity >= 0),
  issued_quantity integer not null check (issued_quantity >= 0),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equipment_quantity_balance check (available_quantity + issued_quantity = total_quantity)
);

-- 2. ISSUE RECORDS TABLE
create table if not exists public.issue_records (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  equipment_code text not null,
  equipment_name text not null,
  rfid_uid text not null,
  student_name text not null,
  student_id text not null,
  issued_quantity integer not null check (issued_quantity > 0),
  returned_quantity integer not null default 0 check (returned_quantity >= 0),
  remaining_quantity integer not null check (remaining_quantity >= 0),
  issue_date date not null default current_date,
  due_date date not null,
  status text not null check (status in ('Issued', 'Partially Returned', 'Returned')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint issue_quantity_balance check (returned_quantity + remaining_quantity = issued_quantity),
  constraint issue_due_after_issue check (due_date >= issue_date)
);

-- 3. RETURN RECORDS TABLE
create table if not exists public.return_records (
  id uuid primary key default gen_random_uuid(),
  issue_record_id uuid not null references public.issue_records(id) on delete cascade,
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  equipment_code text not null,
  equipment_name text not null,
  student_name text not null,
  student_id text not null,
  returned_quantity integer not null check (returned_quantity > 0),
  return_date date not null default current_date,
  notes text default '',
  created_at timestamptz not null default now()
);

-- 4. TRANSACTIONS TABLE (Full Audit Trail)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (
    type in (
      'EQUIPMENT_ADDED',
      'QUANTITY_INCREASED',
      'QUANTITY_DECREASED',
      'EQUIPMENT_ISSUED',
      'PARTIAL_RETURN',
      'COMPLETE_RETURN'
    )
  ),
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  equipment_code text not null,
  equipment_name text not null,
  rfid_uid text,
  quantity integer not null check (quantity >= 0),
  student_name text,
  student_id text,
  issue_record_id uuid references public.issue_records(id) on delete set null,
  notes text default '',
  created_at timestamptz not null default now()
);

-- Helpful Indexes
create index if not exists idx_equipment_rfid_uid on public.equipment (upper(rfid_uid));
create index if not exists idx_issue_records_remaining on public.issue_records (remaining_quantity);
create index if not exists idx_issue_records_due_date on public.issue_records (due_date);
create index if not exists idx_transactions_created_at on public.transactions (created_at desc);

-- Row Level Security (Enabled for Supabase best practices)
-- NOTE: For local college lab prototype/demo usage without login walls,
-- these policies allow read/write via the anon key. For production,
-- restrict write policies to authenticated lab staff roles.
alter table public.equipment enable row level security;
alter table public.issue_records enable row level security;
alter table public.return_records enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "Allow anon access to equipment" on public.equipment;
create policy "Allow anon access to equipment" on public.equipment
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon access to issue_records" on public.issue_records;
create policy "Allow anon access to issue_records" on public.issue_records
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon access to return_records" on public.return_records;
create policy "Allow anon access to return_records" on public.return_records
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow anon access to transactions" on public.transactions;
create policy "Allow anon access to transactions" on public.transactions
  for all to anon, authenticated using (true) with check (true);

-- Seed Initial 10 Equipment Products (Safe to re-run)
insert into public.equipment (
  equipment_code, name, category, rfid_uid, total_quantity, available_quantity, issued_quantity, description
) values
  ('EQ-001', 'Arduino Uno', 'Microcontrollers', 'A1:B2:C3:01', 15, 15, 0, 'ATmega328P microcontroller development board with USB cable.'),
  ('EQ-002', 'ESP32 Development Board', 'Microcontrollers', 'A1:B2:C3:02', 12, 12, 0, 'Dual-core Wi-Fi & Bluetooth IoT development board (30-pin).'),
  ('EQ-003', 'Breadboard', 'Prototyping', 'A1:B2:C3:03', 25, 25, 0, '830-tie-point solderless prototyping breadboard.'),
  ('EQ-004', 'Digital Multimeter', 'Test & Measurement', 'A1:B2:C3:04', 10, 10, 0, 'True-RMS handheld digital multimeter with probe leads.'),
  ('EQ-005', 'Resistor Kit', 'Passive Components', 'A1:B2:C3:05', 20, 20, 0, 'Assorted 1/4W metal film resistor box (10Ω to 1MΩ).'),
  ('EQ-006', 'Capacitor Kit', 'Passive Components', 'A1:B2:C3:06', 18, 18, 0, 'Electrolytic and ceramic capacitor assortment tray.'),
  ('EQ-007', 'Jumper Wires', 'Prototyping', 'A1:B2:C3:07', 30, 30, 0, 'Bundle of M-M, M-F, and F-F breadboard jumper cables.'),
  ('EQ-008', 'LED Kit', 'Optoelectronics', 'A1:B2:C3:08', 20, 20, 0, '5mm & 3mm Red, Green, Blue, Yellow, and White LED box.'),
  ('EQ-009', 'Sensor Kit', 'Sensors & Modules', 'A1:B2:C3:09', 14, 14, 0, 'Ultrasonic, DHT11, IR, PIR, and LDR lab sensor module kit.'),
  ('EQ-010', 'DC Power Supply', 'Power & Bench', 'A1:B2:C3:10', 8, 8, 0, 'Adjustable 0–30V / 5A regulated bench DC power supply.')
on conflict (equipment_code) do nothing;
