-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Fix: Relax constraints + Normalize legacy data
-- รันไฟล์นี้ถ้าเจอ error เช่น "violates check constraint"
-- (เช่น sex='F', blood='AB+' ที่ไม่ตรง constraint)
-- ═══════════════════════════════════════════════════════════════

-- ── 1. ลบ constraints เก่าที่ strict เกินไป ──
ALTER TABLE public.employees DROP CONSTRAINT IF EXISTS employees_sex_check;
ALTER TABLE public.employees DROP CONSTRAINT IF EXISTS employees_blood_check;
ALTER TABLE public.employees DROP CONSTRAINT IF EXISTS employees_status_check;

-- ── 2. Normalize sex ──
-- F/Female/female → หญิง · M/Male/male → ชาย · null/empty → null
UPDATE public.employees SET sex =
  CASE
    WHEN sex IS NULL OR trim(sex) = '' THEN NULL
    WHEN lower(trim(sex)) IN ('f','female','fem','หญิง','ห') THEN 'หญิง'
    WHEN lower(trim(sex)) IN ('m','male','ม','ชาย','ช') THEN 'ชาย'
    WHEN trim(sex) IN ('ชาย','หญิง','อื่นๆ') THEN trim(sex)
    ELSE 'อื่นๆ'
  END;

-- ── 3. Normalize blood ──
-- ตัด '+' '-' ที่ Supabase / RH factor — เก็บแค่ A/B/AB/O
UPDATE public.employees SET blood =
  CASE
    WHEN blood IS NULL OR trim(blood) = '' THEN NULL
    WHEN upper(replace(replace(replace(trim(blood),'+',''),'-',''),' ','')) IN ('A','B','AB','O')
      THEN upper(replace(replace(replace(trim(blood),'+',''),'-',''),' ',''))
    ELSE NULL
  END;

-- ── 4. Normalize status ──
UPDATE public.employees SET status =
  CASE
    WHEN status IS NULL OR trim(status) = '' THEN 'active'
    WHEN lower(trim(status)) IN ('active','working','employed','ทำงาน','ปกติ') THEN 'active'
    WHEN lower(trim(status)) IN ('resigned','quit','ลาออก') THEN 'resigned'
    WHEN lower(trim(status)) IN ('suspended','pause','พักงาน') THEN 'suspended'
    WHEN lower(trim(status)) IN ('probation','trial','ทดลองงาน') THEN 'probation'
    WHEN lower(trim(status)) IN ('terminated','fired','เลิกจ้าง') THEN 'terminated'
    ELSE 'active'
  END;

-- ── 5. รายงานก่อนใส่ constraint กลับ ──
DO $$
DECLARE
  bad_sex int; bad_blood int; bad_status int;
BEGIN
  SELECT count(*) INTO bad_sex FROM public.employees
    WHERE sex IS NOT NULL AND sex NOT IN ('ชาย','หญิง','อื่นๆ');
  SELECT count(*) INTO bad_blood FROM public.employees
    WHERE blood IS NOT NULL AND blood NOT IN ('A','B','AB','O');
  SELECT count(*) INTO bad_status FROM public.employees
    WHERE status NOT IN ('active','resigned','suspended','probation','terminated');
  RAISE NOTICE 'ค่าที่ยังไม่ตรงเกณฑ์ (ก่อนใส่ constraint):';
  RAISE NOTICE '  sex: % rows', bad_sex;
  RAISE NOTICE '  blood: % rows', bad_blood;
  RAISE NOTICE '  status: % rows', bad_status;
  IF bad_sex + bad_blood + bad_status > 0 THEN
    RAISE WARNING '⚠ ยังมีค่าผิด — จะใส่ constraint แบบ NOT VALID (ผ่านได้)';
  END IF;
END $$;

-- ── 6. ใส่ constraint กลับ — แต่ใช้ NOT VALID เผื่อค่าเก่าหลุดมา ──
-- NOT VALID = ไม่ validate row เดิม · validate แค่ row ใหม่
ALTER TABLE public.employees
  ADD CONSTRAINT employees_sex_check
  CHECK (sex IS NULL OR sex IN ('ชาย','หญิง','อื่นๆ'))
  NOT VALID;

ALTER TABLE public.employees
  ADD CONSTRAINT employees_blood_check
  CHECK (blood IS NULL OR blood IN ('A','B','AB','O'))
  NOT VALID;

ALTER TABLE public.employees
  ADD CONSTRAINT employees_status_check
  CHECK (status IN ('active','resigned','suspended','probation','terminated'))
  NOT VALID;

-- ── 7. ถ้าอยาก validate row เดิมด้วย — รันบรรทัดนี้แยก (จะ error ถ้ามี row ผิด) ──
-- ALTER TABLE public.employees VALIDATE CONSTRAINT employees_sex_check;
-- ALTER TABLE public.employees VALIDATE CONSTRAINT employees_blood_check;
-- ALTER TABLE public.employees VALIDATE CONSTRAINT employees_status_check;

DO $$
BEGIN
  RAISE NOTICE '✅ Fix constraints เสร็จสิ้น';
  RAISE NOTICE '   - normalize sex, blood, status เรียบร้อย';
  RAISE NOTICE '   - constraint ใส่กลับแล้ว (NOT VALID — ยอมรับค่าเก่า)';
  RAISE NOTICE '   - ตอนนี้รัน 01b_alter_existing.sql ใหม่ได้';
END $$;
