-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Core Schema
-- Module 1: Core (7 tables) · Module 2: Profile Extension (6) · Module 3: Skills + Training (5)
-- Run order: 01_schema_core → 02_schema_perf → 03_schema_ops → 04_functions → 05_rls → 06_migration
-- ═══════════════════════════════════════════════════════════════

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ═══════════════════════════════════════════════════════════════
-- MODULE 1: CORE (7 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 1.1 profiles (auth.users 1:1) ──
CREATE TABLE IF NOT EXISTS public.profiles (
  id            uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username      text UNIQUE NOT NULL,
  display_name  text,
  role          text NOT NULL CHECK (role IN
    ('admin','ceo','coceo','hrMgr','cmo','cto','manager','asstMgr','officer')),
  emp_code      text,
  dept          text,
  preferred_lang text DEFAULT 'th',
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);
COMMENT ON TABLE  public.profiles IS 'User accounts — 1:1 with auth.users';
COMMENT ON COLUMN public.profiles.emp_code IS 'Link to employees.ec (for officer scope)';

-- ── 1.2 companies (multi-company support) ──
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
COMMENT ON TABLE public.companies IS 'SYNTECH/SYNHUB/KUSTO/SYNERGY etc.';

-- ── 1.3 departments ──
CREATE TABLE IF NOT EXISTS public.departments (
  id            bigserial PRIMARY KEY,
  company_code  text REFERENCES public.companies(code),
  code          text,
  name          text NOT NULL,
  name_en       text,
  parent_id     bigint REFERENCES public.departments(id),
  manager_emp_id text,
  display_order smallint DEFAULT 999,
  active        boolean DEFAULT true,
  UNIQUE (company_code, name)
);
CREATE INDEX IF NOT EXISTS departments_company_idx ON public.departments (company_code);
CREATE INDEX IF NOT EXISTS departments_parent_idx ON public.departments (parent_id);

-- ── 1.4 business_units (BU — cross-company) ──
CREATE TABLE IF NOT EXISTS public.business_units (
  code          text PRIMARY KEY,
  name          text NOT NULL,
  short_code    text,
  color         text,
  active        boolean DEFAULT true
);
COMMENT ON TABLE public.business_units IS 'SE/SS/SN/KT/SH';

-- ── 1.5 positions (master list) ──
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

-- ── 1.6 employees (core profile) ──
CREATE TABLE IF NOT EXISTS public.employees (
  id            text PRIMARY KEY,                              -- legacy 16-char hex
  ec            text UNIQUE NOT NULL,                          -- SYN-001
  -- Name
  title         text,                                          -- นาย/นาง/นางสาว
  first_name    text NOT NULL,
  last_name     text NOT NULL,
  name          text GENERATED ALWAYS AS (
    coalesce(title,'') || ' ' || coalesce(first_name,'') || ' ' || coalesce(last_name,'')
  ) STORED,
  name_en       text,
  nick          text,
  pic_url       text,
  -- Personal
  dob           date,
  sex           text CHECK (sex IN ('ชาย','หญิง','อื่นๆ') OR sex IS NULL),
  blood         text CHECK (blood IN ('A','B','AB','O') OR blood IS NULL),
  marital       text,
  religion      text,
  nationality   text DEFAULT 'ไทย',
  zodiac        text,
  -- Sensitive (encrypted) - app encrypts before save
  id_card_enc   text,
  -- Work
  company_code  text REFERENCES public.companies(code),
  dept_id       bigint REFERENCES public.departments(id),
  position      text,
  level         text,
  group_name    text,
  location      text,
  employment_type text DEFAULT 'ประจำ',
  start_date    date,
  probation_60  date,
  probation_119 date,
  end_date      date,
  -- Contact (encrypted)
  email         text,
  phone_enc     text,
  line_id       text,
  address1      text,
  address2      text,
  -- Hierarchy
  mgr_id        text REFERENCES public.employees(id),
  no_auto_sub   boolean DEFAULT false,                         -- leaf node flag
  -- Recruitment
  recruitment_start_date date,
  hire_cost     numeric(10,2),
  hire_source   text,
  -- Computed
  generation    text GENERATED ALWAYS AS (
    CASE
      WHEN dob IS NULL THEN NULL
      WHEN extract(year from dob) < 1946 THEN 'Silent Gen'
      WHEN extract(year from dob) BETWEEN 1946 AND 1964 THEN 'Baby Boomer'
      WHEN extract(year from dob) BETWEEN 1965 AND 1980 THEN 'Gen X'
      WHEN extract(year from dob) BETWEEN 1981 AND 1996 THEN 'Gen Y'
      WHEN extract(year from dob) BETWEEN 1997 AND 2012 THEN 'Gen Z'
      WHEN extract(year from dob) BETWEEN 2013 AND 2022 THEN 'Gen Alpha'
      ELSE 'Gen Beta'
    END
  ) STORED,
  -- Status
  status        text DEFAULT 'active' CHECK (status IN ('active','resigned','suspended','probation','terminated')),
  -- Flexible attrs (POSSIBLE, MBTI, DISC, shirt, car, allergies)
  profile_extra jsonb DEFAULT '{}'::jsonb,
  -- Audit
  created_at    timestamptz DEFAULT now(),
  created_by    uuid REFERENCES auth.users(id),
  updated_at    timestamptz DEFAULT now(),
  updated_by    uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS employees_ec_idx ON public.employees (ec);
CREATE INDEX IF NOT EXISTS employees_company_idx ON public.employees (company_code);
CREATE INDEX IF NOT EXISTS employees_dept_idx ON public.employees (dept_id);
CREATE INDEX IF NOT EXISTS employees_mgr_idx ON public.employees (mgr_id);
CREATE INDEX IF NOT EXISTS employees_status_idx ON public.employees (status);
CREATE INDEX IF NOT EXISTS employees_level_idx ON public.employees (level);
CREATE INDEX IF NOT EXISTS employees_start_date_idx ON public.employees (start_date);
CREATE INDEX IF NOT EXISTS employees_generation_idx ON public.employees (generation);
CREATE INDEX IF NOT EXISTS employees_name_search_idx ON public.employees USING gin (to_tsvector('simple', name || ' ' || coalesce(name_en,'') || ' ' || coalesce(nick,'')));

-- ── 1.7 bu_allocations (n-to-n employee ↔ business_unit) ──
CREATE TABLE IF NOT EXISTS public.bu_allocations (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  bu_code       text NOT NULL REFERENCES public.business_units(code),
  pct           numeric(5,2) NOT NULL CHECK (pct >= 0 AND pct <= 100),
  effective_from date DEFAULT CURRENT_DATE,
  effective_to  date,
  UNIQUE (emp_id, bu_code, effective_from)
);
CREATE INDEX IF NOT EXISTS bu_alloc_emp_idx ON public.bu_allocations (emp_id);

-- ═══════════════════════════════════════════════════════════════
-- MODULE 2: PROFILE EXTENSION (6 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 2.1 employee_education ──
CREATE TABLE IF NOT EXISTS public.employee_education (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  edu_level     text,
  degree        text,
  major         text,
  institution   text,
  gpa           numeric(3,2),
  year_graduated smallint,
  display_order smallint DEFAULT 0,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS edu_emp_idx ON public.employee_education (emp_id);

-- ── 2.2 employee_experience ──
CREATE TABLE IF NOT EXISTS public.employee_experience (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  company       text,
  position      text,
  date_from     date,
  date_to       date,
  salary        text,
  reason_left   text,
  display_order smallint DEFAULT 0
);
CREATE INDEX IF NOT EXISTS exp_emp_idx ON public.employee_experience (emp_id);

-- ── 2.3 employee_certificates ──
CREATE TABLE IF NOT EXISTS public.employee_certificates (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  name          text NOT NULL,
  issuer        text,
  date_issued   date,
  date_expiry   date,
  cert_no       text,
  attachment_url text
);
CREATE INDEX IF NOT EXISTS cert_emp_idx ON public.employee_certificates (emp_id);
CREATE INDEX IF NOT EXISTS cert_expiry_idx ON public.employee_certificates (date_expiry);

-- ── 2.4 employee_languages ──
CREATE TABLE IF NOT EXISTS public.employee_languages (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  language      text NOT NULL,
  level         text,
  test_score    text
);
CREATE INDEX IF NOT EXISTS lang_emp_idx ON public.employee_languages (emp_id);

-- ── 2.5 employee_licenses (professional licenses) ──
CREATE TABLE IF NOT EXISTS public.employee_licenses (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  name          text NOT NULL,
  license_no    text,
  issuer        text,
  date_issued   date,
  date_expiry   date,
  status        text DEFAULT 'active' CHECK (status IN ('active','expired','suspended'))
);
CREATE INDEX IF NOT EXISTS lic_emp_idx ON public.employee_licenses (emp_id);

-- ── 2.6 employee_family ──
CREATE TABLE IF NOT EXISTS public.employee_family (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  father_name   text,
  mother_name   text,
  spouse_name   text,
  spouse_phone_enc text,
  children_count smallint DEFAULT 0,
  emergency_name text,
  emergency_relation text,
  emergency_phone_enc text,
  updated_at    timestamptz DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════════
-- MODULE 3: SKILLS + TRAINING (5 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 3.1 employee_skills (hard + soft + culture) ──
CREATE TABLE IF NOT EXISTS public.employee_skills (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  skill_type    text NOT NULL CHECK (skill_type IN ('hard','soft','culture','language')),
  skill_name    text NOT NULL,
  current_level smallint NOT NULL CHECK (current_level BETWEEN 0 AND 10),
  required_level smallint CHECK (required_level BETWEEN 0 AND 10),
  has_gap       boolean GENERATED ALWAYS AS (
    CASE WHEN required_level IS NOT NULL AND current_level < required_level THEN true ELSE false END
  ) STORED,
  notes         text,
  assessed_at   timestamptz,
  assessed_by   text,
  UNIQUE (emp_id, skill_type, skill_name)
);
CREATE INDEX IF NOT EXISTS skills_emp_idx ON public.employee_skills (emp_id);
CREATE INDEX IF NOT EXISTS skills_gap_idx ON public.employee_skills (has_gap) WHERE has_gap = true;

-- ── 3.2 training_sessions (catalog) ──
CREATE TABLE IF NOT EXISTS public.training_sessions (
  id            bigserial PRIMARY KEY,
  code          text,
  topic         text NOT NULL,
  category      text CHECK (category IN ('Technical','Soft Skill','Leadership','Compliance','Safety','Onboarding','Other')),
  description   text,
  instructor    text,
  instructor_email text,
  location      text,
  meeting_url   text,
  train_type    text DEFAULT 'inHouse' CHECK (train_type IN ('inHouse','external','online','hybrid')),
  session_date  date NOT NULL,
  start_time    time,
  end_time      time,
  duration_hours numeric(4,1),
  capacity      smallint DEFAULT 20,
  cost          numeric(10,2) DEFAULT 0,
  develops_skills jsonb DEFAULT '[]'::jsonb,
  prerequisites text,
  target_audience jsonb DEFAULT '{}'::jsonb,
  open_for_registration boolean DEFAULT true,
  registration_deadline date,
  status        text DEFAULT 'scheduled' CHECK (status IN ('draft','scheduled','full','closed','completed','cancelled')),
  company_code  text REFERENCES public.companies(code),
  created_at    timestamptz DEFAULT now(),
  created_by    uuid REFERENCES auth.users(id),
  updated_at    timestamptz DEFAULT now(),
  updated_by    uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS train_date_idx ON public.training_sessions (session_date);
CREATE INDEX IF NOT EXISTS train_status_idx ON public.training_sessions (status);
CREATE INDEX IF NOT EXISTS train_category_idx ON public.training_sessions (category);

-- ── 3.3 training_registrations ──
CREATE TABLE IF NOT EXISTS public.training_registrations (
  id            bigserial PRIMARY KEY,
  session_id    bigint NOT NULL REFERENCES public.training_sessions(id) ON DELETE CASCADE,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  reg_type      text NOT NULL CHECK (reg_type IN ('self','mgr-assigned','hr-assigned')),
  reason        text NOT NULL CHECK (char_length(reason) >= 30),
  goals         text,
  application_to_work text,
  targeted_skills jsonb DEFAULT '[]'::jsonb,
  targeted_possibles jsonb DEFAULT '[]'::jsonb,
  match_score   numeric(5,2),
  status        text DEFAULT 'pending-mgr' CHECK (status IN ('draft','pending-mgr','pending-hr','approved','confirmed','attended','completed','cancelled','rejected','waitlist')),
  mgr_approval  jsonb,
  hr_approval   jsonb,
  registered_at timestamptz DEFAULT now(),
  attended      boolean DEFAULT false,
  attended_at   timestamptz,
  rating        smallint CHECK (rating BETWEEN 1 AND 5),
  feedback      text,
  UNIQUE (session_id, emp_id)
);
CREATE INDEX IF NOT EXISTS reg_session_idx ON public.training_registrations (session_id);
CREATE INDEX IF NOT EXISTS reg_emp_idx ON public.training_registrations (emp_id);
CREATE INDEX IF NOT EXISTS reg_status_idx ON public.training_registrations (status);

-- ── 3.4 training_attendance (history of attended trainings) ──
CREATE TABLE IF NOT EXISTS public.training_attendance (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  session_id    bigint REFERENCES public.training_sessions(id),
  topic         text NOT NULL,
  instructor    text,
  date_attended date NOT NULL,
  hours         numeric(4,1),
  category      text,
  external      boolean DEFAULT false,
  cert_url      text,
  score         numeric(5,2),
  result        text,
  notes         text,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS att_emp_idx ON public.training_attendance (emp_id);
CREATE INDEX IF NOT EXISTS att_date_idx ON public.training_attendance (date_attended);

-- ── 3.5 training_evaluations (FM 11 — post-training feedback) ──
CREATE TABLE IF NOT EXISTS public.training_evaluations (
  id            bigserial PRIMARY KEY,
  session_id    bigint NOT NULL REFERENCES public.training_sessions(id) ON DELETE CASCADE,
  emp_id        text REFERENCES public.employees(id),
  -- FM 11 sections
  section1_scores jsonb,       -- [0-5,0-5,0-5,0-5]
  section2_scores jsonb,       -- [0-5 × 10]
  section3_scores jsonb,       -- [0-5,0-5]
  overall_avg   numeric(3,2),
  knowledge     text,
  application   text,
  suggestions   text,
  respondent_anonymous boolean DEFAULT false,
  submitted_at  timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS eval_session_idx ON public.training_evaluations (session_id);

-- ═══════════════════════════════════════════════════════════════
-- End of 01_schema_core.sql · Next: 02_schema_perf.sql
-- ═══════════════════════════════════════════════════════════════
