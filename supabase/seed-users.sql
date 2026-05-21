-- ═══════════════════════════════════════════════════════════
-- Seed demo users — รันหลังจาก schema.sql แล้ว
-- ═══════════════════════════════════════════════════════════
-- วิธีใช้:
-- 1. เปิด Supabase Dashboard → Authentication → Users → Add user → "Create new user"
--    สร้าง user ทีละคนตามตารางด้านล่าง (email + password)
--    ⚠️ ติ๊ก "Auto Confirm User" ด้วย (ไม่ต้องรอ verify email)
-- 2. คัดลอก UUID ของแต่ละ user มาใส่ใน SQL ด้านล่าง แทนที่ 'UUID_XXX'
-- 3. รัน SQL ใน SQL Editor
--
-- ── ตารางผู้ใช้เดโม ─────────────────────────────────────────
-- email                      | password   | role        | emp_code
-- admin@synergy.local        | admin123   | admin       |
-- ceo@synergy.local          | ceo123     | ceo         |
-- hrmgr@synergy.local        | hrmgr123   | hrMgr       |
-- famgr@synergy.local        | famgr123   | faMgr       |
-- hrstaff@synergy.local      | hrstaff123 | hrStaff     |
-- deptmgr@synergy.local      | dept123    | deptMgr     | dept = "IT"
-- sup@synergy.local          | sup123     | supervisor  | SYN-002, dept = "HR"
-- ben@synergy.local          | ben123     | employee    | SYN-001
-- audit@synergy.local        | audit123   | auditor     |
-- ⚠️ เปลี่ยน password เป็นของจริงก่อนใช้งานจริง!
-- ═══════════════════════════════════════════════════════════

-- หลังจากสร้าง users ใน Auth UI แล้ว รัน INSERT นี้:
-- (เปลี่ยน UUID ให้ตรงกับของจริงที่ Supabase สร้างให้)

insert into public.profiles (id, username, display_name, role, emp_code, dept) values
  ('UUID_ADMIN',   'admin',   'System Admin',          'admin',      null,        null),
  ('UUID_CEO',     'ceo',     'คุณวิชัย ตันติเวช',      'ceo',        null,        null),
  ('UUID_HRMGR',   'hrmgr',   'คุณวันเพ็ญ ใจดี',        'hrMgr',      null,        'HR'),
  ('UUID_FAMGR',   'famgr',   'คุณสมศักดิ์ การเงิน',    'faMgr',      null,        'F&A'),
  ('UUID_HRSTAFF', 'hrstaff', 'คุณสมหญิง พงศ์ธร',       'hrStaff',    null,        'HR'),
  ('UUID_DEPTMGR', 'deptmgr', 'คุณวรพล มานะ',          'deptMgr',    null,        'IT'),
  ('UUID_SUP',     'sup',     'คุณกิตติพงษ์ ม่วงสด',     'supervisor', 'SYN-002',   'HR'),
  ('UUID_BEN',     'ben',     'เบญจวรรณ โชคค้ำจุน',     'employee',   'SYN-001',   'HR'),
  ('UUID_AUDIT',   'audit',   'Auditor',               'auditor',    null,        null)
on conflict (id) do update set
  username = excluded.username,
  display_name = excluded.display_name,
  role = excluded.role,
  emp_code = excluded.emp_code,
  dept = excluded.dept;

-- วิธีหา UUID อย่างเร็ว:
-- select id, email from auth.users order by created_at;
-- จากนั้น copy id มาใส่แทน 'UUID_XXX' ข้างบน
