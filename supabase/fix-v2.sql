-- ═══════════════════════════════════════════════════════════
-- Fix v2 — แก้ 2 bugs จาก schema.sql
--   1. RLS policy recursion ที่ profiles (stack depth limit exceeded)
--   2. UUID type ที่ employees.id → เปลี่ยนเป็น text (แอพใช้ short hex id)
-- ═══════════════════════════════════════════════════════════
-- วิธีใช้:
--   1. เปิด Supabase Dashboard → SQL Editor → + New query
--   2. Copy SQL ทั้งหมดในไฟล์นี้ → Paste → Run
-- ═══════════════════════════════════════════════════════════

-- ── FIX 1: Helper functions ต้องเป็น SECURITY DEFINER ──────
-- เพื่อไม่ให้ RLS บน profiles ตีกลับเข้ามาใน auth_role() อีกรอบ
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

-- ── FIX 2: เปลี่ยน employees.id จาก uuid → text ────────────
-- ต้อง drop FK + policy ก่อน แล้วค่อย alter

-- 2.1 Drop ทุก policy บน employees + audit_log (จะสร้างใหม่)
drop policy if exists employees_read_all    on public.employees;
drop policy if exists employees_read_dept   on public.employees;
drop policy if exists employees_read_self   on public.employees;
drop policy if exists employees_write_admin on public.employees;
drop policy if exists employees_update_dept on public.employees;
drop policy if exists employees_update_self on public.employees;
drop policy if exists audit_insert_any      on public.audit_log;
drop policy if exists audit_read_admin      on public.audit_log;

-- 2.2 Drop ตาราง audit_log (FK referencing employees)
drop table if exists public.audit_log cascade;

-- 2.3 Drop table employees (ตั้งต้นใหม่ — ยังไม่มีข้อมูลจริง)
drop table if exists public.employees cascade;

-- 2.4 สร้าง employees ใหม่ด้วย id เป็น text
create table public.employees (
  id          text primary key,
  ec          text,
  name        text,
  dept        text,
  pos         text,
  data        jsonb not null,
  updated_at  timestamptz default now(),
  updated_by  uuid references auth.users(id)
);

create index if not exists employees_ec_idx   on public.employees (ec);
create index if not exists employees_dept_idx on public.employees (dept);

-- 2.5 สร้าง audit_log ใหม่ด้วย emp_id เป็น text
create table public.audit_log (
  id         bigserial primary key,
  emp_id     text references public.employees(id) on delete cascade,
  user_id    uuid references auth.users(id),
  action     text,
  changes    jsonb,
  created_at timestamptz default now()
);

-- 2.6 Trigger auto-update
drop trigger if exists trg_employees_touch on public.employees;
create trigger trg_employees_touch
  before update on public.employees
  for each row execute function public.touch_updated_at();

-- ── FIX 3: Recreate RLS policies ───────────────────────────
alter table public.employees enable row level security;
alter table public.audit_log  enable row level security;

-- ── Profiles policies: simplify เพื่อเลี่ยง recursion ────
drop policy if exists profiles_self_read on public.profiles;
drop policy if exists profiles_admin_all on public.profiles;
drop policy if exists profiles_all_read  on public.profiles;

-- ทุกคน login อ่าน profile ได้
create policy profiles_all_read on public.profiles
  for select using (auth.uid() is not null);

-- เฉพาะเจ้าของ profile แก้ไขตัวเองได้ (safe, ไม่เรียก auth_role)
create policy profiles_self_update on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- Admin/HR Manager จัดการทั้งหมดผ่าน service_role หรือ Dashboard เท่านั้น
-- (อย่าใส่ policy ที่เรียก auth_role บน profiles จะ recursion)

-- ── Employees policies ────────────────────────────────────
create policy employees_read_all on public.employees
  for select using (
    public.auth_role() in ('admin','ceo','hrMgr','faMgr','hrStaff','auditor')
  );

create policy employees_read_dept on public.employees
  for select using (
    public.auth_role() in ('deptMgr','supervisor')
    and dept = public.auth_dept()
  );

create policy employees_read_self on public.employees
  for select using (
    public.auth_role() = 'employee'
    and ec = public.auth_emp_code()
  );

create policy employees_write_admin on public.employees
  for all using    (public.auth_role() in ('admin','hrMgr','faMgr','hrStaff'))
     with check    (public.auth_role() in ('admin','hrMgr','faMgr','hrStaff'));

create policy employees_update_dept on public.employees
  for update using (
    public.auth_role() in ('deptMgr','supervisor')
    and dept = public.auth_dept()
  )
  with check (
    public.auth_role() in ('deptMgr','supervisor')
    and dept = public.auth_dept()
  );

create policy employees_update_self on public.employees
  for update using (
    public.auth_role() = 'employee'
    and ec = public.auth_emp_code()
  )
  with check (
    public.auth_role() = 'employee'
    and ec = public.auth_emp_code()
  );

-- ── Audit log policies ────────────────────────────────────
create policy audit_insert_any on public.audit_log
  for insert with check (auth.uid() is not null);

create policy audit_read_admin on public.audit_log
  for select using (
    public.auth_role() in ('admin','ceo','hrMgr','faMgr','hrStaff','auditor')
  );

-- ── Realtime ──────────────────────────────────────────────
-- (table ถูก drop แล้ว publication ก็จะไม่มีมันอยู่ — แค่ add กลับ)
do $$
begin
  alter publication supabase_realtime add table public.employees;
exception
  when duplicate_object then null;
end $$;

-- ═══════════════════════════════════════════════════════════
-- ✓ เสร็จ! ลองเปิดแอพใหม่ → login → เพิ่มพนักงาน → sync
-- ═══════════════════════════════════════════════════════════
