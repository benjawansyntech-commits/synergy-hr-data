-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — เช็คพนักงานที่หายไป
-- (อุษณีย์, กนิษนันท์, และคนอื่นๆ)
-- ═══════════════════════════════════════════════════════════════

-- ── 1. นับพนักงานทั้งหมด ──
SELECT
  count(*) AS total_in_db,
  count(*) FILTER (WHERE status = 'active' OR status IS NULL) AS active,
  count(*) FILTER (WHERE status = 'resigned') AS resigned,
  count(*) FILTER (WHERE name IS NULL OR name = '') AS missing_name,
  count(*) FILTER (WHERE ec IS NULL OR ec = '') AS missing_ec
FROM public.employees;

-- ── 2. ค้นชื่อที่แจ้ง — อุษณีย์ + กนิษนันท์ ──
SELECT
  id, ec, name, first_name, last_name, nick, position, dept, status,
  company_code, level
FROM public.employees
WHERE
  name ILIKE '%อุษณีย์%' OR name ILIKE '%usanee%' OR nick ILIKE '%ming%'
  OR name ILIKE '%กนิษนันท์%' OR name ILIKE '%กนิ%' OR nick ILIKE '%gag%' OR name ILIKE '%kanisanan%'
ORDER BY ec;

-- ── 3. ดูพนักงานทั้งหมด เรียงตาม ec (ดูว่าใครหาย) ──
SELECT
  ec, name, nick, position, dept, status, company_code
FROM public.employees
ORDER BY ec NULLS LAST, id;

-- ── 4. คนที่ไม่มีฟิลด์สำคัญ → app อาจ filter ทิ้ง ──
SELECT
  ec, name, nick, position, dept, status, company_code,
  CASE
    WHEN ec IS NULL OR ec = '' THEN 'missing ec'
    WHEN name IS NULL OR name = '' THEN 'missing name'
    WHEN company_code IS NULL OR company_code = '' THEN 'missing company_code'
    WHEN status NOT IN ('active','resigned','probation') AND status IS NOT NULL THEN 'invalid status: ' || status
    ELSE 'OK'
  END AS issue
FROM public.employees
WHERE
  ec IS NULL OR ec = '' OR
  name IS NULL OR name = '' OR
  company_code IS NULL OR company_code = '' OR
  (status NOT IN ('active','resigned','probation') AND status IS NOT NULL)
ORDER BY ec NULLS LAST;

-- ── 5. ตรวจ RLS policy — มีอันไหน block read ไหม ──
SELECT
  schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'employees'
ORDER BY policyname;
