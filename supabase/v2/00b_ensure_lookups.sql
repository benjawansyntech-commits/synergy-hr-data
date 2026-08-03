-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Ensure Lookup Tables Exist
-- รันถ้าได้ error "public.companies does not exist" หรือลูกู่อื่น
-- รัน idempotent ได้หลายครั้ง
-- ═══════════════════════════════════════════════════════════════

-- ── companies ──
CREATE TABLE IF NOT EXISTS public.companies (
  code          text PRIMARY KEY,
  name          text NOT NULL,
  name_en       text,
  color         text,
  logo_url      text,
  address       text,
  address_en    text,
  tax_id        text,
  active        boolean DEFAULT true,
  created_at    timestamptz DEFAULT now()
);

-- ── business_units ──
CREATE TABLE IF NOT EXISTS public.business_units (
  code          text PRIMARY KEY,
  name          text NOT NULL,
  short_code    text,
  color         text,
  active        boolean DEFAULT true
);

-- ── departments ──
CREATE TABLE IF NOT EXISTS public.departments (
  id            bigserial PRIMARY KEY,
  company_code  text REFERENCES public.companies(code),
  code          text,
  name          text NOT NULL,
  name_en       text,
  parent_id     bigint REFERENCES public.departments(id),
  manager_emp_id text,
  display_order smallint DEFAULT 999,
  active        boolean DEFAULT true
);
DO $$ BEGIN
  ALTER TABLE public.departments ADD CONSTRAINT departments_company_name_unique UNIQUE (company_code, name);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN duplicate_table THEN NULL; END $$;

-- ── positions ──
CREATE TABLE IF NOT EXISTS public.positions (
  id            bigserial PRIMARY KEY,
  dept_id       bigint REFERENCES public.departments(id),
  title         text NOT NULL,
  title_en      text,
  level         text,
  job_family    text,
  job_description text,
  active        boolean DEFAULT true
);

-- ── bu_allocations (n-to-n) ──
CREATE TABLE IF NOT EXISTS public.bu_allocations (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL,
  bu_code       text NOT NULL REFERENCES public.business_units(code),
  pct           numeric(5,2) NOT NULL CHECK (pct >= 0 AND pct <= 100),
  effective_from date DEFAULT CURRENT_DATE,
  effective_to  date
);
DO $$ BEGIN
  ALTER TABLE public.bu_allocations ADD CONSTRAINT bu_emp_unique UNIQUE (emp_id, bu_code, effective_from);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN duplicate_table THEN NULL; END $$;

-- เพิ่ม FK ของ bu_allocations.emp_id → employees.id ถ้า employees มี
DO $$ BEGIN
  ALTER TABLE public.bu_allocations ADD CONSTRAINT bu_emp_fk FOREIGN KEY (emp_id) REFERENCES public.employees(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN others THEN
  RAISE NOTICE '⚠ ไม่สามารถเพิ่ม FK bu_allocations → employees — ตรวจสอบว่า employees table มีอยู่';
END $$;

-- ── Indexes ──
CREATE INDEX IF NOT EXISTS departments_company_idx ON public.departments (company_code);
CREATE INDEX IF NOT EXISTS departments_parent_idx ON public.departments (parent_id);
CREATE INDEX IF NOT EXISTS bu_alloc_emp_idx ON public.bu_allocations (emp_id);

-- ── Seed data (companies + BU) ──
INSERT INTO public.companies (code, name, name_en, color) VALUES
  ('SYNTECH', 'Synergy Technology', 'Synergy Technology Co.,Ltd.', '#0F5132'),
  ('SYNHUB',  'Synergy Innovation', 'Synhub Innovation Co.,Ltd.',  '#2563EB'),
  ('KUSTO',   'Kusto & Co',         'Kusto and Co.,Ltd.',          '#B45309')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.business_units (code, name, short_code, color) VALUES
  ('Smart Electronics', 'Smart Electronics', 'SE', '#10B981'),
  ('Smart Solutions',   'Smart Solutions',   'SS', '#16A34A'),
  ('Synexta',           'Synexta',           'SN', '#EAB308'),
  ('Kusto',             'Kusto',             'KT', '#B45309'),
  ('Synhub',            'Synhub',            'SH', '#2563EB')
ON CONFLICT (code) DO NOTHING;

-- ── รายงาน ──
DO $$
DECLARE
  c_comp int; c_dept int; c_bu int; c_pos int; c_alloc int;
BEGIN
  SELECT count(*) INTO c_comp FROM public.companies;
  SELECT count(*) INTO c_dept FROM public.departments;
  SELECT count(*) INTO c_bu FROM public.business_units;
  SELECT count(*) INTO c_pos FROM public.positions;
  SELECT count(*) INTO c_alloc FROM public.bu_allocations;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ Lookup tables ensured:';
  RAISE NOTICE '   companies:        % rows', c_comp;
  RAISE NOTICE '   departments:      % rows', c_dept;
  RAISE NOTICE '   business_units:   % rows', c_bu;
  RAISE NOTICE '   positions:        % rows', c_pos;
  RAISE NOTICE '   bu_allocations:   % rows', c_alloc;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '🎯 รัน 04_functions_triggers.sql ต่อได้เลย';
END $$;
