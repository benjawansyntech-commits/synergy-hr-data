-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Fix: ALTER existing v1 tables to add v2 columns
-- รันไฟล์นี้ ก่อน 05_migration.sql ถ้ามี table employees จาก v1 อยู่แล้ว
-- ═══════════════════════════════════════════════════════════════

-- เช็คก่อน: มี table employees + column data จาก v1 หรือไม่?
DO $$
DECLARE
  has_v1 boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'employees' AND column_name = 'data'
  ) INTO has_v1;
  IF has_v1 THEN
    RAISE NOTICE '✅ ตรวจพบ v1 schema (column data exists) — จะ ALTER ตารางให้รองรับ v2';
  ELSE
    RAISE NOTICE '⚠ ไม่พบ column data — อาจไม่ได้ใช้ v1 schema · ตรวจสอบก่อนรันต่อ';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════
-- 1. ALTER employees — เติม v2 columns
-- ═══════════════════════════════════════════════════════════════
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS title         text,
  ADD COLUMN IF NOT EXISTS first_name    text,
  ADD COLUMN IF NOT EXISTS last_name     text,
  ADD COLUMN IF NOT EXISTS name_en       text,
  ADD COLUMN IF NOT EXISTS nick          text,
  ADD COLUMN IF NOT EXISTS pic_url       text,
  ADD COLUMN IF NOT EXISTS dob           date,
  ADD COLUMN IF NOT EXISTS sex           text,
  ADD COLUMN IF NOT EXISTS blood         text,
  ADD COLUMN IF NOT EXISTS marital       text,
  ADD COLUMN IF NOT EXISTS religion      text,
  ADD COLUMN IF NOT EXISTS nationality   text DEFAULT 'ไทย',
  ADD COLUMN IF NOT EXISTS zodiac        text,
  ADD COLUMN IF NOT EXISTS id_card_enc   text,
  ADD COLUMN IF NOT EXISTS company_code  text,
  ADD COLUMN IF NOT EXISTS dept_id       bigint,
  ADD COLUMN IF NOT EXISTS position      text,
  ADD COLUMN IF NOT EXISTS level         text,
  ADD COLUMN IF NOT EXISTS group_name    text,
  ADD COLUMN IF NOT EXISTS location      text,
  ADD COLUMN IF NOT EXISTS employment_type text DEFAULT 'ประจำ',
  ADD COLUMN IF NOT EXISTS start_date    date,
  ADD COLUMN IF NOT EXISTS probation_60  date,
  ADD COLUMN IF NOT EXISTS probation_119 date,
  ADD COLUMN IF NOT EXISTS end_date      date,
  ADD COLUMN IF NOT EXISTS email         text,
  ADD COLUMN IF NOT EXISTS phone_enc     text,
  ADD COLUMN IF NOT EXISTS line_id       text,
  ADD COLUMN IF NOT EXISTS address1      text,
  ADD COLUMN IF NOT EXISTS address2      text,
  ADD COLUMN IF NOT EXISTS mgr_id        text,
  ADD COLUMN IF NOT EXISTS no_auto_sub   boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS recruitment_start_date date,
  ADD COLUMN IF NOT EXISTS hire_cost     numeric(10,2),
  ADD COLUMN IF NOT EXISTS hire_source   text,
  ADD COLUMN IF NOT EXISTS status        text DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS profile_extra jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at    timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_by    uuid;

-- ── เพิ่ม CHECK constraints (skip ถ้ามีแล้ว) ──
DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_sex_check
    CHECK (sex IN ('ชาย','หญิง','อื่นๆ') OR sex IS NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_blood_check
    CHECK (blood IN ('A','B','AB','O') OR blood IS NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_status_check
    CHECK (status IN ('active','resigned','suspended','probation','terminated'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── เพิ่ม FK constraints ──
DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_company_fk
    FOREIGN KEY (company_code) REFERENCES public.companies(code);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN others THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_dept_fk
    FOREIGN KEY (dept_id) REFERENCES public.departments(id);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN others THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_mgr_fk
    FOREIGN KEY (mgr_id) REFERENCES public.employees(id);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN others THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_created_by_fk
    FOREIGN KEY (created_by) REFERENCES auth.users(id);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN others THEN NULL; END $$;

-- ── เพิ่ม UNIQUE บน ec (ถ้ายังไม่มี) ──
DO $$ BEGIN
  ALTER TABLE public.employees ADD CONSTRAINT employees_ec_unique UNIQUE (ec);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN unique_violation THEN
  RAISE NOTICE 'พบ duplicate ec — ต้องล้างก่อนเพิ่ม UNIQUE constraint';
END $$;

-- ── เพิ่ม indexes ──
CREATE INDEX IF NOT EXISTS employees_ec_idx          ON public.employees (ec);
CREATE INDEX IF NOT EXISTS employees_company_idx     ON public.employees (company_code);
CREATE INDEX IF NOT EXISTS employees_dept_idx        ON public.employees (dept_id);
CREATE INDEX IF NOT EXISTS employees_mgr_idx         ON public.employees (mgr_id);
CREATE INDEX IF NOT EXISTS employees_status_idx      ON public.employees (status);
CREATE INDEX IF NOT EXISTS employees_level_idx       ON public.employees (level);
CREATE INDEX IF NOT EXISTS employees_start_date_idx  ON public.employees (start_date);

-- ═══════════════════════════════════════════════════════════════
-- 2. UPDATE existing rows — ดึง JSONB → คอลัมน์ใหม่
-- (ไม่ใช่ INSERT เพราะ row มีอยู่แล้ว)
-- ═══════════════════════════════════════════════════════════════
UPDATE public.employees SET
  title         = COALESCE(title, data->>'title'),
  first_name    = COALESCE(first_name, data->>'firstName', split_part(name, ' ', 1)),
  last_name     = COALESCE(last_name, data->>'lastName', split_part(name, ' ', 2)),
  name_en       = COALESCE(name_en, data->>'nameEn'),
  nick          = COALESCE(nick, data->>'nick'),
  pic_url       = COALESCE(pic_url, data->>'pic'),
  dob           = COALESCE(dob, NULLIF(data->>'dob','')::date),
  -- normalize sex: F/Female → หญิง · M/Male → ชาย · else null
  sex           = COALESCE(sex,
                    CASE
                      WHEN lower(coalesce(data->>'sex','')) IN ('f','female','fem','หญิง','ห') THEN 'หญิง'
                      WHEN lower(coalesce(data->>'sex','')) IN ('m','male','ม','ชาย','ช') THEN 'ชาย'
                      WHEN data->>'sex' IN ('ชาย','หญิง','อื่นๆ') THEN data->>'sex'
                      WHEN trim(coalesce(data->>'sex','')) = '' THEN NULL
                      ELSE 'อื่นๆ'
                    END),
  -- normalize blood: strip + - and rh — keep only A/B/AB/O
  blood         = COALESCE(blood,
                    CASE
                      WHEN upper(replace(replace(replace(trim(coalesce(data->>'blood','')),'+',''),'-',''),' ','')) IN ('A','B','AB','O')
                        THEN upper(replace(replace(replace(trim(data->>'blood'),'+',''),'-',''),' ',''))
                      ELSE NULL
                    END),
  marital       = COALESCE(marital, NULLIF(data->>'ms','')),
  religion      = COALESCE(religion, NULLIF(data->>'rel','')),
  zodiac        = COALESCE(zodiac, NULLIF(data->>'zodiac','')),
  id_card_enc   = COALESCE(id_card_enc, NULLIF(data->>'idc','')),
  company_code  = COALESCE(company_code, NULLIF(data->>'company','')),
  position      = COALESCE(position, NULLIF(data->>'pos',''), pos),
  level         = COALESCE(level, NULLIF(data->>'lv','')),
  group_name    = COALESCE(group_name, NULLIF(data->>'group','')),
  location      = COALESCE(location, NULLIF(data->>'loc','')),
  employment_type = COALESCE(employment_type, NULLIF(data->>'et',''), 'ประจำ'),
  start_date    = COALESCE(start_date, NULLIF(data->>'sd','')::date),
  probation_60  = COALESCE(probation_60, NULLIF(data->>'p60','')::date),
  probation_119 = COALESCE(probation_119, NULLIF(data->>'p119','')::date),
  email         = COALESCE(email, NULLIF(data->>'em','')),
  phone_enc     = COALESCE(phone_enc, NULLIF(data->>'ph','')),
  line_id       = COALESCE(line_id, NULLIF(data->>'line','')),
  address1      = COALESCE(address1, NULLIF(data->>'addr1','')),
  address2      = COALESCE(address2, NULLIF(data->>'addr2','')),
  no_auto_sub   = COALESCE(no_auto_sub, (data->>'noAutoSub')::boolean, false),
  recruitment_start_date = COALESCE(recruitment_start_date, NULLIF(data->>'recruitmentStartDate','')::date),
  hire_cost     = COALESCE(hire_cost, NULLIF(data->>'hireCost','')::numeric),
  hire_source   = COALESCE(hire_source, NULLIF(data->>'hireSource','')),
  status        = COALESCE(status,
    CASE
      WHEN data->'resign' IS NOT NULL AND data->'resign'->>'date' IS NOT NULL THEN 'resigned'
      ELSE 'active'
    END),
  profile_extra = COALESCE(profile_extra, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
    'mbti',   data->>'mbti',
    'disc',   data->>'disc',
    'shirt',  data->>'shirt',
    'car',    data->>'car',
    'alg',    data->>'alg',
    'cs',     data->'cs',
    'ssh',    data->>'ssh',
    'ssn',    data->>'ssn'
  ))
WHERE data IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 3. Set manager hierarchy
-- ═══════════════════════════════════════════════════════════════
UPDATE public.employees emp SET mgr_id = (
  SELECT m.id FROM public.employees m
  WHERE m.ec = (emp.data->'managerIds'->>0)
  LIMIT 1
)
WHERE emp.mgr_id IS NULL
  AND emp.data->'managerIds' IS NOT NULL
  AND jsonb_array_length(emp.data->'managerIds') > 0;

-- ═══════════════════════════════════════════════════════════════
-- 4. รายงานผล
-- ═══════════════════════════════════════════════════════════════
DO $$
DECLARE
  total int;
  with_company int;
  with_mgr int;
BEGIN
  SELECT count(*) INTO total FROM public.employees;
  SELECT count(*) INTO with_company FROM public.employees WHERE company_code IS NOT NULL;
  SELECT count(*) INTO with_mgr FROM public.employees WHERE mgr_id IS NOT NULL;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ ALTER เสร็จสิ้น:';
  RAISE NOTICE '   Total employees: %', total;
  RAISE NOTICE '   With company_code: %', with_company;
  RAISE NOTICE '   With manager: %', with_mgr;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '🎯 ขั้นต่อไป — รัน:';
  RAISE NOTICE '   2) 02_schema_perf.sql';
  RAISE NOTICE '   3) 03_schema_ops.sql';
  RAISE NOTICE '   4) 04_functions_triggers.sql';
  RAISE NOTICE '   5) 05b_migration_v2.sql (ที่จะแก้ให้)';
END $$;
