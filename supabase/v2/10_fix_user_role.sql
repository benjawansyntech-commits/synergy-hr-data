-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Fix User Role (RLS issue)
-- รันใน Supabase Dashboard → SQL Editor
-- แก้: เห็นพนักงานไม่ครบ เพราะ user role ไม่ใช่ admin/hrMgr
-- ═══════════════════════════════════════════════════════════════

-- ── 1. ดู profiles ทั้งหมด ──
SELECT
  p.id, p.role, p.username, p.emp_code, p.dept, p.available_roles,
  u.email, u.created_at
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
ORDER BY u.created_at;

-- ── 2. ดู user ปัจจุบัน (hrsyngroup) ──
SELECT
  p.id, p.role, p.username, p.emp_code, p.dept, p.available_roles,
  u.email
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
WHERE u.email = 'hrsyngroup@gmail.com'
   OR p.username ILIKE '%hrsyngroup%'
   OR p.username = 'admin';

-- ── 3. ดูว่า function auth_role() return อะไร ──
-- (ต้อง login เป็น user นั้นก่อนถึงจะเห็นค่าจริง)
SELECT public.auth_role() AS current_role,
       public.my_emp_id() AS current_emp_id,
       (SELECT email FROM auth.users WHERE id = auth.uid()) AS current_email;

-- ── 4. FIX: Set role = 'admin' ให้ hrsyngroup ──
-- ⚠ ต้อง uncomment แล้วรันแยก (อันนี้ commented เพื่อให้ดูก่อน)
/*
UPDATE public.profiles
SET role = 'admin',
    available_roles = ARRAY['admin','ceo','hrMgr','faMgr','hrStaff']
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'hrsyngroup@gmail.com'
);
*/

-- ── 5. ALTERNATIVE: ถ้าไม่มี profile record เลย → INSERT ──
/*
INSERT INTO public.profiles (id, role, username, available_roles)
SELECT u.id, 'admin', 'hrsyngroup', ARRAY['admin','ceo','hrMgr','faMgr','hrStaff']
FROM auth.users u
WHERE u.email = 'hrsyngroup@gmail.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin',
    available_roles = ARRAY['admin','ceo','hrMgr','faMgr','hrStaff'];
*/

-- ── 6. รายงานผลหลัง fix ──
/*
SELECT
  p.role, p.username, p.available_roles, u.email
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE u.email = 'hrsyngroup@gmail.com';
*/
