-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Ensure Profile Extension + Skills/Training Tables
-- รันเพื่อสร้างตารางใน Module 2-3 ที่อาจหายไป
-- รันแล้วปลอดภัย (idempotent) — รันซ้ำได้
-- ═══════════════════════════════════════════════════════════════

-- ── MODULE 2: PROFILE EXTENSION ──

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

CREATE TABLE IF NOT EXISTS public.employee_languages (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  language      text NOT NULL,
  level         text,
  test_score    text
);
CREATE INDEX IF NOT EXISTS lang_emp_idx ON public.employee_languages (emp_id);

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

-- ── MODULE 3: SKILLS + TRAINING ──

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
  assessed_by   text
);
DO $$ BEGIN
  ALTER TABLE public.employee_skills ADD CONSTRAINT skills_unique UNIQUE (emp_id, skill_type, skill_name);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN duplicate_table THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS skills_emp_idx ON public.employee_skills (emp_id);
CREATE INDEX IF NOT EXISTS skills_gap_idx ON public.employee_skills (has_gap) WHERE has_gap = true;

CREATE TABLE IF NOT EXISTS public.training_sessions (
  id            bigserial PRIMARY KEY,
  code          text,
  topic         text NOT NULL,
  category      text,
  description   text,
  instructor    text,
  instructor_email text,
  location      text,
  meeting_url   text,
  train_type    text DEFAULT 'inHouse',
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
  status        text DEFAULT 'scheduled',
  company_code  text,
  created_at    timestamptz DEFAULT now(),
  created_by    uuid,
  updated_at    timestamptz DEFAULT now(),
  updated_by    uuid
);
CREATE INDEX IF NOT EXISTS train_date_idx ON public.training_sessions (session_date);
CREATE INDEX IF NOT EXISTS train_status_idx ON public.training_sessions (status);
CREATE INDEX IF NOT EXISTS train_category_idx ON public.training_sessions (category);

CREATE TABLE IF NOT EXISTS public.training_registrations (
  id            bigserial PRIMARY KEY,
  session_id    bigint NOT NULL REFERENCES public.training_sessions(id) ON DELETE CASCADE,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  reg_type      text NOT NULL,
  reason        text NOT NULL,
  goals         text,
  application_to_work text,
  targeted_skills jsonb DEFAULT '[]'::jsonb,
  targeted_possibles jsonb DEFAULT '[]'::jsonb,
  match_score   numeric(5,2),
  status        text DEFAULT 'pending-mgr',
  mgr_approval  jsonb,
  hr_approval   jsonb,
  registered_at timestamptz DEFAULT now(),
  attended      boolean DEFAULT false,
  attended_at   timestamptz,
  rating        smallint CHECK (rating BETWEEN 1 AND 5),
  feedback      text
);
DO $$ BEGIN
  ALTER TABLE public.training_registrations ADD CONSTRAINT reg_session_emp_unique UNIQUE (session_id, emp_id);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN duplicate_table THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS reg_session_idx ON public.training_registrations (session_id);
CREATE INDEX IF NOT EXISTS reg_emp_idx ON public.training_registrations (emp_id);
CREATE INDEX IF NOT EXISTS reg_status_idx ON public.training_registrations (status);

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

CREATE TABLE IF NOT EXISTS public.training_evaluations (
  id            bigserial PRIMARY KEY,
  session_id    bigint NOT NULL REFERENCES public.training_sessions(id) ON DELETE CASCADE,
  emp_id        text REFERENCES public.employees(id),
  section1_scores jsonb,
  section2_scores jsonb,
  section3_scores jsonb,
  overall_avg   numeric(3,2),
  knowledge     text,
  application   text,
  suggestions   text,
  respondent_anonymous boolean DEFAULT false,
  submitted_at  timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS eval_session_idx ON public.training_evaluations (session_id);

-- ── รายงานผล ──
DO $$
DECLARE
  c_edu int; c_exp int; c_cert int; c_lang int; c_lic int; c_fam int;
  c_skill int; c_ts int; c_reg int; c_att int; c_eval int;
BEGIN
  SELECT count(*) INTO c_edu  FROM public.employee_education;
  SELECT count(*) INTO c_exp  FROM public.employee_experience;
  SELECT count(*) INTO c_cert FROM public.employee_certificates;
  SELECT count(*) INTO c_lang FROM public.employee_languages;
  SELECT count(*) INTO c_lic  FROM public.employee_licenses;
  SELECT count(*) INTO c_fam  FROM public.employee_family;
  SELECT count(*) INTO c_skill FROM public.employee_skills;
  SELECT count(*) INTO c_ts FROM public.training_sessions;
  SELECT count(*) INTO c_reg FROM public.training_registrations;
  SELECT count(*) INTO c_att FROM public.training_attendance;
  SELECT count(*) INTO c_eval FROM public.training_evaluations;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ Module 2 + 3 tables ensured:';
  RAISE NOTICE '   employee_education:      % rows', c_edu;
  RAISE NOTICE '   employee_experience:     % rows', c_exp;
  RAISE NOTICE '   employee_certificates:   % rows', c_cert;
  RAISE NOTICE '   employee_languages:      % rows', c_lang;
  RAISE NOTICE '   employee_licenses:       % rows', c_lic;
  RAISE NOTICE '   employee_family:         % rows', c_fam;
  RAISE NOTICE '   employee_skills:         % rows', c_skill;
  RAISE NOTICE '   training_sessions:       % rows', c_ts;
  RAISE NOTICE '   training_registrations:  % rows', c_reg;
  RAISE NOTICE '   training_attendance:     % rows', c_att;
  RAISE NOTICE '   training_evaluations:    % rows', c_eval;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '🎯 รัน 04_functions_triggers.sql ต่อได้เลย';
END $$;
