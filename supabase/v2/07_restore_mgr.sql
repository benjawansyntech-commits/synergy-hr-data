-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Restore manager hierarchy (mgr_id)
-- รันใน Supabase Dashboard → SQL Editor
-- แก้: เส้นโยงผังองค์กรหาย เพราะ mgr_id ไม่ถูก populate ครบ
-- ═══════════════════════════════════════════════════════════════

-- ── 1. ดูสถานะปัจจุบัน ──
DO $$
DECLARE
  total int; with_mgr int; with_data int; has_mgrids int;
BEGIN
  SELECT count(*) INTO total FROM public.employees;
  SELECT count(*) INTO with_mgr FROM public.employees WHERE mgr_id IS NOT NULL;
  -- เช็คว่าคอลัมน์ data (v1 JSONB) ยังมีอยู่ไหม
  SELECT count(*) INTO with_data
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='employees' AND column_name='data';
  IF with_data > 0 THEN
    EXECUTE 'SELECT count(*) FROM public.employees WHERE data->''managerIds'' IS NOT NULL AND jsonb_array_length(data->''managerIds'') > 0' INTO has_mgrids;
  ELSE
    has_mgrids := 0;
  END IF;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE 'ก่อนแก้:';
  RAISE NOTICE '  Total employees:        %', total;
  RAISE NOTICE '  With mgr_id (FK):       %', with_mgr;
  RAISE NOTICE '  data column exists:     %', CASE WHEN with_data > 0 THEN 'YES' ELSE 'NO' END;
  RAISE NOTICE '  Has managerIds in data: %', has_mgrids;
  RAISE NOTICE '═══════════════════════════════════════════════════';
END $$;

-- ── 2. Restore mgr_id จาก data JSONB (ถ้า column ยังอยู่) ──
-- ลอง match โดย ec ก่อน
DO $$
DECLARE
  has_data_col boolean;
  updated_count int;
BEGIN
  SELECT count(*) > 0 INTO has_data_col
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='employees' AND column_name='data';

  IF has_data_col THEN
    -- Match by ec
    EXECUTE $sql$
      UPDATE public.employees emp SET mgr_id = m.id
      FROM public.employees m
      WHERE m.ec = (emp.data->'managerIds'->>0)
        AND emp.mgr_id IS NULL
        AND emp.data->'managerIds' IS NOT NULL
        AND jsonb_array_length(emp.data->'managerIds') > 0
    $sql$;
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE '  Step 2a: matched by ec → updated %', updated_count;

    -- Match by id (fallback ถ้า managerIds เก็บเป็น id แทน ec)
    EXECUTE $sql$
      UPDATE public.employees emp SET mgr_id = m.id
      FROM public.employees m
      WHERE m.id = (emp.data->'managerIds'->>0)
        AND emp.mgr_id IS NULL
        AND emp.data->'managerIds' IS NOT NULL
        AND jsonb_array_length(emp.data->'managerIds') > 0
    $sql$;
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE '  Step 2b: matched by id → updated %', updated_count;
  ELSE
    RAISE NOTICE '  ⚠ data column ไม่มี — ข้าม restore from v1';
  END IF;
END $$;

-- ── 3. Auto-link โดยใช้ heuristic ─────────────────────────────────
-- พนักงานที่ยังไม่มี mgr → หา manager ภายในแผนกเดียวกัน
-- (PG สูงกว่า + ไม่ตั้ง no_auto_sub)

-- helper: ดึงเลข PG จาก level string
CREATE OR REPLACE FUNCTION public._pg_num(lv text) RETURNS int
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE m text;
BEGIN
  IF lv IS NULL THEN RETURN 0; END IF;
  m := substring(lv FROM '(\d+)');
  IF m IS NULL THEN RETURN 0; END IF;
  RETURN m::int;
END; $$;

-- 3a. ภายในแผนก: ลิงก์คนต่ำ → คนสูงสุดที่อยู่ระดับถัดไป
WITH ranked AS (
  SELECT
    e.id, e.dept_id, e.dept, e.company_code, _pg_num(e.level) AS pg
  FROM public.employees e
  WHERE e.status = 'active' OR e.status IS NULL
),
candidates AS (
  SELECT
    me.id AS me_id, me.dept_id, me.dept, me.company_code, me.pg AS my_pg,
    boss.id AS boss_id, boss.pg AS boss_pg,
    ROW_NUMBER() OVER (
      PARTITION BY me.id
      ORDER BY (boss.pg - me.pg) ASC, boss.pg DESC
    ) AS rnk
  FROM ranked me
  JOIN ranked boss
    ON COALESCE(boss.dept_id::text, '') = COALESCE(me.dept_id::text, '')
   AND COALESCE(boss.dept,'') = COALESCE(me.dept,'')
   AND COALESCE(boss.company_code,'') = COALESCE(me.company_code,'')
   AND boss.id != me.id
   AND boss.pg > me.pg
  JOIN public.employees be ON be.id = boss.id
  WHERE be.no_auto_sub IS NOT TRUE
)
UPDATE public.employees emp
SET mgr_id = c.boss_id
FROM candidates c
WHERE emp.id = c.me_id
  AND c.rnk = 1
  AND emp.mgr_id IS NULL;

-- 3b. หัวหน้าแผนก → C-Level เดียวกัน company
-- หาคนที่ pos มีคำว่า CEO/CTO/CMO/COO/CFO ใน company เดียวกัน
WITH execs AS (
  SELECT id, company_code, position,
    CASE
      WHEN UPPER(COALESCE(position,'')) LIKE '%CO-CEO%' THEN 'CEO'
      WHEN UPPER(COALESCE(position,'')) LIKE '%CEO%'   THEN 'CEO'
      WHEN UPPER(COALESCE(position,'')) LIKE '%CMO%'   THEN 'CMO'
      WHEN UPPER(COALESCE(position,'')) LIKE '%CTO%'   THEN 'CTO'
      WHEN UPPER(COALESCE(position,'')) LIKE '%COO%'   THEN 'COO'
      WHEN UPPER(COALESCE(position,'')) LIKE '%CFO%'   THEN 'CFO'
      ELSE NULL
    END AS exec_role
  FROM public.employees
  WHERE status = 'active' OR status IS NULL
),
ceos AS (
  SELECT DISTINCT ON (company_code) id, company_code
  FROM execs
  WHERE exec_role = 'CEO'
  ORDER BY company_code, id
)
UPDATE public.employees emp
SET mgr_id = c.id
FROM ceos c
WHERE emp.mgr_id IS NULL
  AND emp.company_code = c.company_code
  AND _pg_num(emp.level) >= 7   -- level 7+ (manager ขึ้นไป)
  AND emp.id NOT IN (SELECT id FROM ceos);  -- CEO ไม่มี boss

-- ── 4. รายงานผลหลังแก้ ──
DO $$
DECLARE
  total int; with_mgr int; without_mgr int;
BEGIN
  SELECT count(*) INTO total FROM public.employees;
  SELECT count(*) INTO with_mgr FROM public.employees WHERE mgr_id IS NOT NULL;
  without_mgr := total - with_mgr;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ หลังแก้:';
  RAISE NOTICE '  Total employees:    %', total;
  RAISE NOTICE '  With mgr_id:        % (%)', with_mgr, ROUND(100.0*with_mgr/NULLIF(total,0), 1) || '%';
  RAISE NOTICE '  Without mgr_id:     % (CEO + คนยังไม่มีหัวหน้า)', without_mgr;
  RAISE NOTICE '═══════════════════════════════════════════════════';
END $$;

-- ── 5. ดูตัวอย่าง chain ──
SELECT
  e.ec, e.name, e.position AS pos, e.level AS lv, e.dept,
  m.ec AS mgr_ec, m.name AS mgr_name, m.position AS mgr_pos
FROM public.employees e
LEFT JOIN public.employees m ON m.id = e.mgr_id
ORDER BY _pg_num(e.level) DESC, e.dept, e.ec
LIMIT 30;

-- ── 6. คนที่ยังไม่มี mgr (เช็คว่ามี C-Level หรือไม่) ──
SELECT
  ec, name, position, level, dept, company_code,
  'ยังไม่มีหัวหน้า' AS issue
FROM public.employees
WHERE mgr_id IS NULL
  AND (status = 'active' OR status IS NULL)
ORDER BY _pg_num(level) DESC
LIMIT 20;
