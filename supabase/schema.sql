-- ═══════════════════════════════════════════════════════════
-- Synergy Employee DB v14 — Supabase Schema
-- วาง SQL นี้ทั้งหมดใน Supabase Dashboard → SQL Editor → Run
-- ═══════════════════════════════════════════════════════════

-- ── 1. TABLES ──────────────────────────────────────────────

-- Profile ของแต่ละ user (ต่อกับ auth.users 1:1)
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  username     text unique not null,
  display_name text,
  role         text not null check (role in
    ('admin','ceo','hrMgr','faMgr','hrStaff','deptMgr','supervisor','employee','auditor')),
  emp_code     text,
  dept         text,
  created_at   timestamptz default now()
);

-- ข้อมูลพนักงาน - ใช้ jsonb เก็บ field ทั้งหมดเพื่อไม่ต้องแก้ schema บ่อย
-- id เป็น text (ไม่ใช่ uuid) เพราะแอพใช้ short hex id (16 chars)
create table if not exists public.employees (
  id          text primary key,
  ec          text,                        -- employee code (สำหรับ index/query)
  name        text,
  dept        text,
  pos         text,
  data        jsonb not null,              -- ทุก field ของพนักงาน
  updated_at  timestamptz default now(),
  updated_by  uuid references auth.users(id)
);

create index if not exists employees_ec_idx   on public.employees (ec);
create index if not exists employees_dept_idx on public.employees (dept);

-- ประวัติการแก้ไข (แทน emp.hist[] เดิม)
create table if not exists public.audit_log (
  id         bigserial primary key,
  emp_id     text references public.employees(id) on delete cascade,
  user_id    uuid references auth.users(id),
  action     text,              -- create | update | delete | import
  changes    jsonb,
  created_at timestamptz default now()
);

-- ── 2. HELPER FUNCTIONS ────────────────────────────────────

-- คืน role ของ user ที่ login อยู่
-- ต้องเป็น SECURITY DEFINER เพื่อไม่ให้ RLS บน profiles ตีกลับเข้ามาวนลูป
create or replace function public.auth_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_dept() returns text
language sql stable security definer set search_path = public as $$
  select dept from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_emp_code() returns text
language sql stable security definer set search_path = public as $$
  select emp_code from public.profiles where id = auth.uid()
$$;

-- auto-update updated_at
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end $$;

drop trigger if exists trg_employees_touch on public.employees;
create trigger trg_employees_touch
  before update on public.employees
  for each row execute function public.touch_updated_at();

-- ── 3. ROW LEVEL SECURITY ─────────────────────────────────

alter table public.profiles    enable row level security;
alter table public.employees   enable row level security;
alter table public.audit_log   enable row level security;

-- PROFILES: simplified เพื่อเลี่ยง RLS recursion
-- (อย่าใส่ policy ที่เรียก auth_role บน profiles — จะวนลูป)
drop policy if exists profiles_self_read     on public.profiles;
drop policy if exists profiles_admin_all     on public.profiles;
drop policy if exists profiles_all_read      on public.profiles;
drop policy if exists profiles_self_update   on public.profiles;

-- ทุกคน login แล้วอ่าน profile ได้
create policy profiles_all_read on public.profiles
  for select using (auth.uid() is not null);

-- เจ้าของ profile แก้ไขตัวเองได้
create policy profiles_self_update on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- Admin/HR Manager จัดการ profile ผ่าน Supabase Dashboard หรือ service_role

-- EMPLOYEES: อ่าน
drop policy if exists employees_read_all    on public.employees;
drop policy if exists employees_read_dept   on public.employees;
drop policy if exists employees_read_self   on public.employees;

-- admin / ceo / hrMgr / faMgr / hrStaff / auditor เห็นทั้งหมด
create policy employees_read_all on public.employees
  for select using (
    public.auth_role() in ('admin','ceo','hrMgr','faMgr','hrStaff','auditor')
  );

-- deptMgr / supervisor เห็นเฉพาะ dept ตัวเอง
create policy employees_read_dept on public.employees
  for select using (
    public.auth_role() in ('deptMgr','supervisor')
    and dept = public.auth_dept()
  );

-- employee เห็นเฉพาะ record ของตัวเอง
create policy employees_read_self on public.employees
  for select using (
    public.auth_role() = 'employee'
    and ec = public.auth_emp_code()
  );

-- EMPLOYEES: เขียน (INSERT / UPDATE / DELETE)
drop policy if exists employees_write_admin on public.employees;
drop policy if exists employees_update_dept on public.employees;
drop policy if exists employees_update_self on public.employees;

-- admin / hrMgr / faMgr / hrStaff: full write
create policy employees_write_admin on public.employees
  for all using    (public.auth_role() in ('admin','hrMgr','faMgr','hrStaff'))
     with check    (public.auth_role() in ('admin','hrMgr','faMgr','hrStaff'));

-- deptMgr / supervisor: แก้ได้เฉพาะ dept ตัวเอง (ไม่รวมลบ)
create policy employees_update_dept on public.employees
  for update using (
    public.auth_role() in ('deptMgr','supervisor')
    and dept = public.auth_dept()
  )
  with check (
    public.auth_role() in ('deptMgr','supervisor')
    and dept = public.auth_dept()
  );

-- employee: แก้ได้เฉพาะ record ตัวเอง (กันไม่ให้เปลี่ยนเงินเดือนจาก client โดยใช้ app-level check)
create policy employees_update_self on public.employees
  for update using (
    public.auth_role() = 'employee'
    and ec = public.auth_emp_code()
  )
  with check (
    public.auth_role() = 'employee'
    and ec = public.auth_emp_code()
  );

-- AUDIT_LOG: ทุกคน insert log ของตัวเองได้, คนที่มีสิทธิอ่าน employee ได้ก็อ่าน log ได้
drop policy if exists audit_insert_any on public.audit_log;
drop policy if exists audit_read_admin on public.audit_log;

create policy audit_insert_any on public.audit_log
  for insert with check (auth.uid() is not null);

create policy audit_read_admin on public.audit_log
  for select using (
    public.auth_role() in ('admin','ceo','hrMgr','faMgr','hrStaff','auditor')
  );

-- ── 4. REALTIME (optional) ─────────────────────────────────
-- ถ้าอยากให้ข้อมูล sync real-time ระหว่างหลาย browser เปิด
alter publication supabase_realtime add table public.employees;

-- ═══════════════════════════════════════════════════════════
-- เสร็จแล้ว! ต่อไป: ดูไฟล์ seed-users.sql เพื่อสร้างผู้ใช้เดโม
-- ═══════════════════════════════════════════════════════════
