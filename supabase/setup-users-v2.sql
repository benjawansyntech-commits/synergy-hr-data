-- ═══════════════════════════════════════════════════════════
-- Synergy HR — User Setup v2 (Multi-Role Support)
-- ═══════════════════════════════════════════════════════════
-- ⚠️ สิ่งที่ต้องทำก่อน:
-- 1. ไปที่ Authentication → Users → Add user สร้าง user ทีละคนตามตารางด้านล่าง
--    ✅ ติ๊ก "Auto Confirm User" ทุกคน
--    Password ชั่วคราวอะไรก็ได้ (เราจะ reset ด้วย SQL ด้านล่าง)
-- 2. เสร็จแล้วรัน SQL ทั้งหมดนี้ใน SQL Editor
-- ═══════════════════════════════════════════════════════════

-- ── STEP A: เพิ่มคอลัมน์ available_roles ใน profiles ──
alter table public.profiles add column if not exists available_roles text[];
alter table public.profiles add column if not exists dept text;

-- ลบ role เก่าที่ไม่ใช้ (auditor, supervisor) ถ้ามี
-- (ข้าม, ไม่ลบ row เดิม — แค่ไม่ใช้ในแอพ)

-- ── STEP B: อัพเดท profiles ให้มี available_roles ──
-- (ถ้ายังเป็น null จะ default เป็น [role])
update public.profiles set available_roles = array[role] where available_roles is null;

-- ── STEP C: สร้าง users ที่ยังไม่มีใน auth.users ──
-- ต้องสร้างผ่าน Dashboard → Authentication → Users (ไม่สามารถ insert auth.users ตรง ๆ ได้ง่าย)
-- รายการ users ที่ต้องมี (email | เสนอ password เริ่มต้น):
/*
  benjawan.c@syntechnology.com      — Admin@SYNGRUOP123
  yuthana.p@syntechnology.com       — Admin@SYNGRUOP123
  niti.mekmok@syntechnology.com     — Clevel@SYNGRUOP123
  emmy@syntechnology.com            — Clevel@SYNGRUOP123
  kritayot.k@syntechnology.com      — Clevel@SYNGRUOP123
  kanisanan.b@syntechnology.com     — Hrmgr@SYNGRUOP123
  arnon.t@syntechnology.com         — Mgr@SYNGRUOP123
  narongrat.s@syntechnology.com     — Mgr@SYNGRUOP123
  settakan.s@syntechnology.com      — Mgr@SYNGRUOP123
  weradech.k@syntechnology.com      — Mgr@SYNGRUOP123
  chirawat.k@syntechnology.com      — Mgr@SYNGRUOP123
  jirapa.p@syntechnology.com        — Mgr@SYNGRUOP123
  usanee.r@syntechnology.com        — Mgr@SYNGRUOP123
  norachon.p@syntechnology.com      — Mgr@SYNGRUOP123
*/

-- ── STEP D: Reset password ให้ตรงกับที่กำหนด ──
create extension if not exists pgcrypto;

update auth.users set
  encrypted_password = crypt(
    case lower(email)
      -- Admin + HR Staff roles (Benjawan)
      when 'benjawan.c@syntechnology.com'   then 'Admin@SYNGRUOP123'
      -- Admin + HR Manager roles (Yuthana)
      when 'yuthana.p@syntechnology.com'    then 'Admin@SYNGRUOP123'
      -- CEO / C-Level
      when 'niti.mekmok@syntechnology.com'  then 'Clevel@SYNGRUOP123'
      when 'emmy@syntechnology.com'         then 'Clevel@SYNGRUOP123'
      when 'kritayot.k@syntechnology.com'   then 'Clevel@SYNGRUOP123'
      -- F&A Manager + Dept Manager FA
      when 'kanisanan.b@syntechnology.com'  then 'Hrmgr@SYNGRUOP123'
      -- Dept Managers
      when 'arnon.t@syntechnology.com'      then 'Mgr@SYNGRUOP123'
      when 'narongrat.s@syntechnology.com'  then 'Mgr@SYNGRUOP123'
      when 'settakan.s@syntechnology.com'   then 'Mgr@SYNGRUOP123'
      when 'weradech.k@syntechnology.com'   then 'Mgr@SYNGRUOP123'
      when 'chirawat.k@syntechnology.com'   then 'Mgr@SYNGRUOP123'
      when 'jirapa.p@syntechnology.com'     then 'Mgr@SYNGRUOP123'
      when 'usanee.r@syntechnology.com'     then 'Mgr@SYNGRUOP123'
      when 'norachon.p@syntechnology.com'   then 'Mgr@SYNGRUOP123'
    end,
    gen_salt('bf')
  ),
  email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(email) in (
  'benjawan.c@syntechnology.com','yuthana.p@syntechnology.com',
  'niti.mekmok@syntechnology.com','emmy@syntechnology.com','kritayot.k@syntechnology.com',
  'kanisanan.b@syntechnology.com',
  'arnon.t@syntechnology.com','narongrat.s@syntechnology.com','settakan.s@syntechnology.com',
  'weradech.k@syntechnology.com','chirawat.k@syntechnology.com',
  'jirapa.p@syntechnology.com','usanee.r@syntechnology.com','norachon.p@syntechnology.com'
);

-- ── STEP E: Upsert profiles ให้ตรงกับ role + available_roles ──
insert into public.profiles (id, username, display_name, role, available_roles, dept, emp_code)
select
  u.id,
  split_part(u.email, '@', 1) as username,
  case lower(u.email)
    when 'benjawan.c@syntechnology.com'   then 'เบญจวรรณ โชคค้ำจุน (Admin/HR Staff)'
    when 'yuthana.p@syntechnology.com'    then 'ยุทธนา (Admin/HR Manager)'
    when 'niti.mekmok@syntechnology.com'  then 'Niti Mekmok (CEO)'
    when 'emmy@syntechnology.com'         then 'Emmy (C-Level)'
    when 'kritayot.k@syntechnology.com'   then 'Kritayot (C-Level)'
    when 'kanisanan.b@syntechnology.com'  then 'กนิษนันท์ (F&A Mgr)'
    when 'arnon.t@syntechnology.com'      then 'Arnon (R&D Mgr)'
    when 'narongrat.s@syntechnology.com'  then 'Narongrat (R&D Mgr)'
    when 'settakan.s@syntechnology.com'   then 'Settakan (R&D Mgr)'
    when 'weradech.k@syntechnology.com'   then 'Weradech (PD/PC/QA Mgr)'
    when 'chirawat.k@syntechnology.com'   then 'Chirawat (PD/PC/QA Mgr)'
    when 'jirapa.p@syntechnology.com'     then 'Jirapa (SC Mgr)'
    when 'usanee.r@syntechnology.com'     then 'Usanee (MKT Mgr)'
    when 'norachon.p@syntechnology.com'   then 'Norachon (PM Mgr)'
  end as display_name,
  -- default role = role แรกใน availableRoles
  case lower(u.email)
    when 'benjawan.c@syntechnology.com'   then 'admin'
    when 'yuthana.p@syntechnology.com'    then 'admin'
    when 'niti.mekmok@syntechnology.com'  then 'ceo'
    when 'emmy@syntechnology.com'         then 'ceo'
    when 'kritayot.k@syntechnology.com'   then 'ceo'
    when 'kanisanan.b@syntechnology.com'  then 'faMgr'
    when 'arnon.t@syntechnology.com'      then 'deptMgr'
    when 'narongrat.s@syntechnology.com'  then 'deptMgr'
    when 'settakan.s@syntechnology.com'   then 'deptMgr'
    when 'weradech.k@syntechnology.com'   then 'deptMgr'
    when 'chirawat.k@syntechnology.com'   then 'deptMgr'
    when 'jirapa.p@syntechnology.com'     then 'deptMgr'
    when 'usanee.r@syntechnology.com'     then 'deptMgr'
    when 'norachon.p@syntechnology.com'   then 'deptMgr'
  end as role,
  case lower(u.email)
    when 'benjawan.c@syntechnology.com'   then array['admin','hrStaff']
    when 'yuthana.p@syntechnology.com'    then array['admin','hrMgr']
    when 'niti.mekmok@syntechnology.com'  then array['ceo']
    when 'emmy@syntechnology.com'         then array['ceo']
    when 'kritayot.k@syntechnology.com'   then array['ceo']
    when 'kanisanan.b@syntechnology.com'  then array['faMgr','deptMgr']
    when 'arnon.t@syntechnology.com'      then array['deptMgr']
    when 'narongrat.s@syntechnology.com'  then array['deptMgr']
    when 'settakan.s@syntechnology.com'   then array['deptMgr']
    when 'weradech.k@syntechnology.com'   then array['deptMgr']
    when 'chirawat.k@syntechnology.com'   then array['deptMgr']
    when 'jirapa.p@syntechnology.com'     then array['deptMgr']
    when 'usanee.r@syntechnology.com'     then array['deptMgr']
    when 'norachon.p@syntechnology.com'   then array['deptMgr']
  end as available_roles,
  case lower(u.email)
    when 'arnon.t@syntechnology.com'      then 'R&D'
    when 'narongrat.s@syntechnology.com'  then 'R&D'
    when 'settakan.s@syntechnology.com'   then 'R&D'
    when 'weradech.k@syntechnology.com'   then 'PD-PC & QA'
    when 'chirawat.k@syntechnology.com'   then 'PD-PC & QA'
    when 'jirapa.p@syntechnology.com'     then 'SC'
    when 'kanisanan.b@syntechnology.com'  then 'FA'
    when 'usanee.r@syntechnology.com'     then 'MKT'
    when 'norachon.p@syntechnology.com'   then 'PM'
    else null
  end as dept,
  null as emp_code
from auth.users u
where lower(u.email) in (
  'benjawan.c@syntechnology.com','yuthana.p@syntechnology.com',
  'niti.mekmok@syntechnology.com','emmy@syntechnology.com','kritayot.k@syntechnology.com',
  'kanisanan.b@syntechnology.com',
  'arnon.t@syntechnology.com','narongrat.s@syntechnology.com','settakan.s@syntechnology.com',
  'weradech.k@syntechnology.com','chirawat.k@syntechnology.com',
  'jirapa.p@syntechnology.com','usanee.r@syntechnology.com','norachon.p@syntechnology.com'
)
on conflict (id) do update set
  role             = excluded.role,
  username         = excluded.username,
  display_name     = excluded.display_name,
  available_roles  = excluded.available_roles,
  dept             = excluded.dept
returning username, role, available_roles, dept;

-- ═══════════════════════════════════════════════════════════
-- เสร็จแล้ว! ทดสอบ login ด้วย email ตามตาราง + password เริ่มต้น
-- แต่ละคนสามารถเปลี่ยน password เองในแอพผ่านปุ่ม 🔑
-- ═══════════════════════════════════════════════════════════
