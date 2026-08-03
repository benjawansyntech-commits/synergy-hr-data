-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Restore dept: text → normalized dept_id
-- รันใน Supabase Dashboard → SQL Editor
-- ═══════════════════════════════════════════════════════════════

-- ── 1. ดูสถานะ dept ปัจจุบัน ──
DO $$
DECLARE
  total int; with_dept_text int; with_dept_id int;
  uniq_depts int;
BEGIN
  SELECT count(*) INTO total FROM public.employees;
  SELECT count(*) INTO with_dept_text FROM public.employees WHERE dept IS NOT NULL AND trim(dept) != '';
  SELECT count(*) INTO with_dept_id FROM public.employees WHERE dept_id IS NOT NULL;
  SELECT count(DISTINCT dept) INTO uniq_depts FROM public.employees WHERE dept IS NOT NULL AND trim(dept) != '';
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE 'ก่อนแก้:';
  RAISE NOTICE '  Total employees:    %', total;
  RAISE NOTICE '  With dept text:     %', with_dept_text;
  RAISE NOTICE '  With dept_id (FK):  %', with_dept_id;
  RAISE NOTICE '  Unique dept names:  %', uniq_depts;
  RAISE NOTICE '═══════════════════════════════════════════════════';
END $$;

-- ── 2. สร้าง departments จาก dept text ที่มีอยู่ ──
-- (auto-create master records จาก dept text เก่า)
INSERT INTO public.departments (company_code, name, active)
SELECT DISTINCT
  COALESCE(NULLIF(e.company_code,''), 'SYNTECH') AS company_code,
  trim(e.dept) AS name,
  true
FROM public.employees e
WHERE e.dept IS NOT NULL AND trim(e.dept) != ''
ON CONFLICT (company_code, name) DO NOTHING;

-- ── 3. Link employees.dept_id ← departments.id ──
UPDATE public.employees e
SET dept_id = d.id
FROM public.departments d
WHERE e.dept IS NOT NULL
  AND trim(e.dept) != ''
  AND trim(e.dept) = d.name
  AND COALESCE(NULLIF(e.company_code,''), 'SYNTECH') = d.company_code
  AND e.dept_id IS NULL;

-- ── 4. รายงานผลหลังแก้ ──
DO $$
DECLARE
  total int; with_dept_id int; deps_count int;
BEGIN
  SELECT count(*) INTO total FROM public.employees;
  SELECT count(*) INTO with_dept_id FROM public.employees WHERE dept_id IS NOT NULL;
  SELECT count(*) INTO deps_count FROM public.departments;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ หลังแก้:';
  RAISE NOTICE '  Total employees:    %', total;
  RAISE NOTICE '  With dept_id:       % (เพิ่มจาก 0 → %)', with_dept_id, with_dept_id;
  RAISE NOTICE '  Departments มี:     % records', deps_count;
  RAISE NOTICE '═══════════════════════════════════════════════════';
END $$;

-- ── 5. ดูตารางสรุปแยกตามแผนก ──
SELECT
  d.company_code,
  d.name AS department,
  count(e.id) AS employee_count
FROM public.departments d
LEFT JOIN public.employees e ON e.dept_id = d.id
GROUP BY d.company_code, d.name
ORDER BY count(e.id) DESC, d.company_code, d.name;

-- ── 6. ถ้ายังมี employees ที่ dept_id ยังเป็น NULL (ชื่อ dept ไม่ match) ──
SELECT ec, name, dept, company_code,
       'dept text มีแต่ map ไม่ได้ — ตรวจตัวสะกด' AS issue
FROM public.employees
WHERE dept_id IS NULL
  AND dept IS NOT NULL
  AND trim(dept) != ''
LIMIT 20;
