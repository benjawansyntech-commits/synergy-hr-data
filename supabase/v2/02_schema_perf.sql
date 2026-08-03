-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Performance + Compensation Schema
-- Module 4: Performance & Development (8 tables) · Module 5: Compensation (6 tables)
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
-- MODULE 4: PERFORMANCE & DEVELOPMENT (8 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 4.1 kpi_sheets (header — 1 sheet per emp per year) ──
CREATE TABLE IF NOT EXISTS public.kpi_sheets (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year          int NOT NULL,
  position      text,
  status        text DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','closed')),
  approvers     jsonb DEFAULT '[]'::jsonb,
  overall_score numeric(4,2),
  grade         text CHECK (grade IN ('A+','A','B+','B','C+','C','D+','D','F') OR grade IS NULL),
  total_weight  numeric(5,2),
  notes         text,
  created_at    timestamptz DEFAULT now(),
  created_by    uuid REFERENCES auth.users(id),
  updated_at    timestamptz DEFAULT now(),
  UNIQUE (emp_id, year)
);
CREATE INDEX IF NOT EXISTS kpi_sheets_emp_year_idx ON public.kpi_sheets (emp_id, year DESC);

-- ── 4.2 kpi_entries (each KPI within a sheet) ──
CREATE TABLE IF NOT EXISTS public.kpi_entries (
  id            bigserial PRIMARY KEY,
  sheet_id      bigint NOT NULL REFERENCES public.kpi_sheets(id) ON DELETE CASCADE,
  perspective   text NOT NULL CHECK (perspective IN ('corporate','individual')),
  category      text,
  name          text NOT NULL,
  unit          text,
  period        text DEFAULT 'Yearly',
  weight        numeric(5,2) NOT NULL CHECK (weight BETWEEN 0 AND 100),
  aggregation   text DEFAULT 'sum' CHECK (aggregation IN ('sum','avg','max','min','latest')),
  h1_goal       text,
  h2_goal       text,
  sub_targets   jsonb DEFAULT '[]'::jsonb,
  auto_score    numeric(4,2),
  order_idx     smallint DEFAULT 0,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kpi_entries_sheet_idx ON public.kpi_entries (sheet_id);
CREATE INDEX IF NOT EXISTS kpi_entries_perspective_idx ON public.kpi_entries (perspective);

-- ── 4.3 kpi_monthly (12-month tracking — 1 row per month per KPI) ──
CREATE TABLE IF NOT EXISTS public.kpi_monthly (
  id            bigserial PRIMARY KEY,
  entry_id      bigint NOT NULL REFERENCES public.kpi_entries(id) ON DELETE CASCADE,
  month_no      smallint NOT NULL CHECK (month_no BETWEEN 1 AND 12),
  forecast      numeric(14,4),
  actual        numeric(14,4),
  note          text,
  entered_by    uuid REFERENCES auth.users(id),
  entered_at    timestamptz DEFAULT now(),
  UNIQUE (entry_id, month_no)
);
CREATE INDEX IF NOT EXISTS kpi_monthly_entry_idx ON public.kpi_monthly (entry_id, month_no);

-- ── 4.4 kpi_rubric_tiers (scoring rules per KPI) ──
CREATE TABLE IF NOT EXISTS public.kpi_rubric_tiers (
  id            bigserial PRIMARY KEY,
  entry_id      bigint NOT NULL REFERENCES public.kpi_entries(id) ON DELETE CASCADE,
  op            text NOT NULL CHECK (op IN ('gte','lte','range','eq')),
  val_from      numeric(14,4),
  val_to        numeric(14,4),
  score         smallint NOT NULL CHECK (score BETWEEN 0 AND 10),
  order_idx     smallint DEFAULT 0
);
CREATE INDEX IF NOT EXISTS rubric_entry_idx ON public.kpi_rubric_tiers (entry_id, order_idx);

-- ── 4.5 appraisals (Performance review per cycle) ──
CREATE TABLE IF NOT EXISTS public.appraisals (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period        text NOT NULL,                                 -- "2026-Q1", "2026-H1", "2026-Annual"
  reviewer      text,
  reviewer_user_id uuid REFERENCES auth.users(id),
  overall_rating smallint CHECK (overall_rating BETWEEN 1 AND 5),
  job_scores    jsonb DEFAULT '{}'::jsonb,                     -- {quality, productivity, teamwork, initiative, communication}
  strengths     text,
  improvements  text,
  goals         text,
  employee_comment text,
  signed_date   date,
  emp_signed    boolean DEFAULT false,
  mgr_signed    boolean DEFAULT false,
  status        text DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','closed')),
  created_at    timestamptz DEFAULT now(),
  created_by    uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS appraisal_emp_idx ON public.appraisals (emp_id, period DESC);

-- ── 4.6 idp_plans (Individual Development Plan) ──
CREATE TABLE IF NOT EXISTS public.idp_plans (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year          int NOT NULL,
  goal          text,
  knowledge     jsonb DEFAULT '[]'::jsonb,                     -- [{item, target, due, status}]
  skills        jsonb DEFAULT '[]'::jsonb,
  attitude      jsonb DEFAULT '[]'::jsonb,
  status        text DEFAULT 'draft' CHECK (status IN ('draft','in_progress','approved','completed','closed')),
  approver_user_id uuid REFERENCES auth.users(id),
  approved_at   timestamptz,
  notes         text,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now(),
  UNIQUE (emp_id, year)
);
CREATE INDEX IF NOT EXISTS idp_emp_idx ON public.idp_plans (emp_id);

-- ── 4.7 ai_adoption (1 row per emp — self-assessment) ──
CREATE TABLE IF NOT EXISTS public.ai_adoption (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  ai_level      smallint CHECK (ai_level BETWEEN 0 AND 5),
  q1            smallint CHECK (q1 BETWEEN 0 AND 5),
  q2            smallint CHECK (q2 BETWEEN 0 AND 5),
  q3            smallint CHECK (q3 BETWEEN 0 AND 5),
  q4            smallint CHECK (q4 BETWEEN 0 AND 5),
  q5            smallint CHECK (q5 BETWEEN 0 AND 5),
  q6            smallint CHECK (q6 BETWEEN 0 AND 5),
  q7            smallint CHECK (q7 BETWEEN 0 AND 5),
  q8            smallint CHECK (q8 BETWEEN 0 AND 5),
  q9            smallint CHECK (q9 BETWEEN 0 AND 5),
  q10           smallint CHECK (q10 BETWEEN 0 AND 5),
  avg_score     numeric(3,2) GENERATED ALWAYS AS (
    (coalesce(q1,0)+coalesce(q2,0)+coalesce(q3,0)+coalesce(q4,0)+coalesce(q5,0)+
     coalesce(q6,0)+coalesce(q7,0)+coalesce(q8,0)+coalesce(q9,0)+coalesce(q10,0))::numeric / 10
  ) STORED,
  tools         jsonb DEFAULT '[]'::jsonb,                     -- ["Claude","ChatGPT",...]
  use_cases     jsonb DEFAULT '[]'::jsonb,                     -- [{title, description, impact, date}]
  last_assessed timestamptz DEFAULT now(),
  assessed_by   uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS ai_level_idx ON public.ai_adoption (ai_level);

-- ── 4.8 promotions (career progression) ──
CREATE TABLE IF NOT EXISTS public.promotions (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  promo_date    date NOT NULL,
  from_position text,
  to_position   text,
  from_level    text,
  to_level      text,
  from_dept     text,
  to_dept       text,
  new_salary_enc text,
  salary_pct_increase numeric(5,2),
  reason        text,
  approved_by   uuid REFERENCES auth.users(id),
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS promo_emp_idx ON public.promotions (emp_id, promo_date DESC);

-- ═══════════════════════════════════════════════════════════════
-- MODULE 5: COMPENSATION (6 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 5.1 compensation_current (current pay — 1 row per emp) ──
CREATE TABLE IF NOT EXISTS public.compensation_current (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  salary_enc    text,                                          -- encrypted
  position_allowance_enc text,
  diligence_allowance_enc text,
  ot_hours      numeric(6,2) DEFAULT 0,
  pvd_pct       numeric(4,2) DEFAULT 5,
  effective_from date,
  updated_at    timestamptz DEFAULT now(),
  updated_by    uuid REFERENCES auth.users(id)
);

-- ── 5.2 salary_history ──
CREATE TABLE IF NOT EXISTS public.salary_history (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  effective_date date NOT NULL,
  salary_enc    text,
  pct_change    numeric(5,2),
  reason        text,
  approved_by   uuid REFERENCES auth.users(id),
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sal_hist_emp_idx ON public.salary_history (emp_id, effective_date DESC);

-- ── 5.3 payslips (monthly slips) ──
CREATE TABLE IF NOT EXISTS public.payslips (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period        text NOT NULL,                                 -- "2026-05"
  gross_enc     text,
  net_enc       text,
  tax_enc       text,
  ss_enc        text,
  pvd_enc       text,
  ot_amount_enc text,
  bonus_enc     text,
  deduct_enc    text,
  details       jsonb DEFAULT '{}'::jsonb,
  pdf_url       text,
  issued_at     timestamptz DEFAULT now(),
  UNIQUE (emp_id, period)
);
CREATE INDEX IF NOT EXISTS payslip_emp_period_idx ON public.payslips (emp_id, period DESC);

-- ── 5.4 bonuses ──
CREATE TABLE IF NOT EXISTS public.bonuses (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year          smallint NOT NULL,
  months_paid   numeric(4,2),                                  -- e.g., 2.5 months
  amount_enc    text,
  reason        text,
  paid_date     date,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bonus_emp_year_idx ON public.bonuses (emp_id, year DESC);

-- ── 5.5 incentives (monthly per topic — sales/special) ──
CREATE TABLE IF NOT EXISTS public.incentives (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year          smallint NOT NULL,
  topic         text NOT NULL,
  m1  numeric(12,2), m2  numeric(12,2), m3  numeric(12,2),
  m4  numeric(12,2), m5  numeric(12,2), m6  numeric(12,2),
  m7  numeric(12,2), m8  numeric(12,2), m9  numeric(12,2),
  m10 numeric(12,2), m11 numeric(12,2), m12 numeric(12,2),
  total numeric(14,2) GENERATED ALWAYS AS (
    coalesce(m1,0)+coalesce(m2,0)+coalesce(m3,0)+coalesce(m4,0)+coalesce(m5,0)+coalesce(m6,0)+
    coalesce(m7,0)+coalesce(m8,0)+coalesce(m9,0)+coalesce(m10,0)+coalesce(m11,0)+coalesce(m12,0)
  ) STORED,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inc_emp_year_idx ON public.incentives (emp_id, year DESC);

-- ── 5.6 pay_info (bank + tax + ssn — 1 row per emp) ──
CREATE TABLE IF NOT EXISTS public.pay_info (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  tax_id_enc    text,
  ss_no_enc     text,
  pvd_pct       numeric(4,2) DEFAULT 5,
  dependents    smallint DEFAULT 0,
  bank_code     text,
  bank_acc_enc  text,
  bank_branch   text,
  hospital_ss   text,
  insurance_group text,
  updated_at    timestamptz DEFAULT now(),
  updated_by    uuid REFERENCES auth.users(id)
);

-- ═══════════════════════════════════════════════════════════════
-- End of 02_schema_perf.sql · Next: 03_schema_ops.sql
-- ═══════════════════════════════════════════════════════════════
