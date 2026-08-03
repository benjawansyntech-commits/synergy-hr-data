-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — เช็คข้อมูลพนักงานลาออก (เอกสินธุ์)
-- รันใน Supabase Dashboard → SQL Editor
-- ═══════════════════════════════════════════════════════════════

-- ── 1. ค้นพนักงานชื่อ "เอกสินธุ์" / Ekasin / "เอก" ──
SELECT
  e.id, e.ec, e.name, e.first_name, e.last_name, e.nick,
  e.position, e.level, e.dept, e.status,
  CASE WHEN r.emp_id IS NOT NULL THEN '✅' ELSE '❌' END AS has_resign_record,
  r.resign_date, r.reason
FROM public.employees e
LEFT JOIN public.resignations r ON r.emp_id = e.id
WHERE
  e.name ILIKE '%เอกสินธุ์%' OR e.name ILIKE '%ekasin%' OR
  e.first_name ILIKE '%เอกสิน%' OR
  e.nick ILIKE '%เอก%'
ORDER BY e.ec;

-- ── 2. ดูพนักงานทั้งหมดที่มี status='resigned' (ลาออก) ──
SELECT
  e.id, e.ec, e.name, e.position, e.dept, e.status,
  r.resign_date, r.reason, r.resign_type
FROM public.employees e
LEFT JOIN public.resignations r ON r.emp_id = e.id
WHERE e.status = 'resigned' OR r.emp_id IS NOT NULL
ORDER BY e.ec;

-- ── 3. นับ status ──
SELECT
  COALESCE(status, '(null)') AS status,
  count(*) AS num_employees
FROM public.employees
GROUP BY status
ORDER BY num_employees DESC;

-- ── 4. นับ resignations records ──
SELECT
  count(*) AS total_resignation_records,
  count(DISTINCT emp_id) AS unique_employees
FROM public.resignations;

-- ── 5. ถ้าหา "เอกสินธุ์" ไม่เจอใน Step 1 → แสดงทุกคนที่ status='resigned' แต่ไม่มี resignations row ──
SELECT
  e.id, e.ec, e.name, e.status, e.start_date,
  'มี status=resigned แต่ไม่มี resignations row' AS issue
FROM public.employees e
LEFT JOIN public.resignations r ON r.emp_id = e.id
WHERE e.status = 'resigned'
  AND r.emp_id IS NULL
ORDER BY e.ec;
