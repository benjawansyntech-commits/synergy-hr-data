-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Operations + PDPA + Docs Schema
-- Module 6: HR Ops (7 tables) · Module 7: PDPA (4) · Module 8: Docs & Off-board (7)
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
-- MODULE 6: HR OPERATIONS (7 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 6.1 leaves (leave applications) ──
CREATE TABLE IF NOT EXISTS public.leaves (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type    text NOT NULL,
  date_from     date NOT NULL,
  date_to       date NOT NULL,
  days          numeric(4,1) NOT NULL,
  period        text,                                          -- "full" / "morning" / "afternoon"
  reason        text,
  status        text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  approver_user_id uuid REFERENCES auth.users(id),
  approved_at   timestamptz,
  request_date  date DEFAULT CURRENT_DATE,
  attachment_url text,
  notes         text
);
CREATE INDEX IF NOT EXISTS leaves_emp_idx ON public.leaves (emp_id);
CREATE INDEX IF NOT EXISTS leaves_date_idx ON public.leaves (date_from, date_to);
CREATE INDEX IF NOT EXISTS leaves_status_idx ON public.leaves (status);

-- ── 6.2 leave_balances (current year balance — 1 row per emp) ──
CREATE TABLE IF NOT EXISTS public.leave_balances (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  year          smallint NOT NULL,
  sick          numeric(4,1) DEFAULT 30,
  personal      numeric(4,1) DEFAULT 6,
  vacation      numeric(4,1) DEFAULT 6,
  maternity     numeric(4,1) DEFAULT 90,
  ordain        numeric(4,1) DEFAULT 15,
  military      numeric(4,1) DEFAULT 60,
  other         numeric(4,1) DEFAULT 0,
  updated_at    timestamptz DEFAULT now()
);

-- ── 6.3 time_records (clock in/out) ──
CREATE TABLE IF NOT EXISTS public.time_records (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  work_date     date NOT NULL,
  time_in       time,
  time_out      time,
  ot_hours      numeric(4,2) DEFAULT 0,
  status        text,                                          -- "present","late","absent","leave"
  notes         text,
  source        text DEFAULT 'manual',                         -- "manual","ezyhr","biometric"
  created_at    timestamptz DEFAULT now(),
  UNIQUE (emp_id, work_date)
);
CREATE INDEX IF NOT EXISTS time_emp_date_idx ON public.time_records (emp_id, work_date DESC);

-- ── 6.4 ot_requests ──
CREATE TABLE IF NOT EXISTS public.ot_requests (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  work_date     date NOT NULL,
  start_time    time,
  end_time      time,
  hours         numeric(4,2),
  reason        text,
  status        text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  approver_user_id uuid REFERENCES auth.users(id),
  approved_at   timestamptz,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ot_emp_idx ON public.ot_requests (emp_id);

-- ── 6.5 offsite_requests (out-of-office work) ──
CREATE TABLE IF NOT EXISTS public.offsite_requests (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date_from     date NOT NULL,
  date_to       date NOT NULL,
  location      text,
  purpose       text,
  transport     text,
  cost_estimate numeric(10,2),
  status        text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','completed')),
  approver_user_id uuid REFERENCES auth.users(id),
  approved_at   timestamptz,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS offsite_emp_idx ON public.offsite_requests (emp_id);

-- ── 6.6 shifts (work shift schedule) ──
CREATE TABLE IF NOT EXISTS public.shifts (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  shift_date    date NOT NULL,
  shift_name    text,
  start_time    time,
  end_time      time,
  shift_type    text DEFAULT 'normal',
  notes         text,
  UNIQUE (emp_id, shift_date)
);
CREATE INDEX IF NOT EXISTS shift_emp_date_idx ON public.shifts (emp_id, shift_date);

-- ── 6.7 document_requests (request for HR docs) ──
CREATE TABLE IF NOT EXISTS public.document_requests (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  doc_type      text NOT NULL,                                 -- "salary_cert","employment_cert","visa_letter"
  purpose       text,
  request_date  date DEFAULT CURRENT_DATE,
  status        text DEFAULT 'pending' CHECK (status IN ('pending','in_progress','ready','delivered','cancelled')),
  approver_user_id uuid REFERENCES auth.users(id),
  approved_at   timestamptz,
  delivered_at  timestamptz,
  output_url    text,
  notes         text
);
CREATE INDEX IF NOT EXISTS docreq_emp_idx ON public.document_requests (emp_id);

-- ═══════════════════════════════════════════════════════════════
-- MODULE 7: PDPA + SENSITIVE (4 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 7.1 discipline_records 🔒 (RLS strict — Admin/CEO/HR only) ──
CREATE TABLE IF NOT EXISTS public.discipline_records (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date          date NOT NULL,
  type          text NOT NULL CHECK (type IN ('verbal','written1','written2','suspension','termination')),
  category      text,
  description   text,
  action_taken  text,
  witness       text,
  signed_by_emp boolean DEFAULT false,
  signed_by_mgr boolean DEFAULT false,
  attachments   jsonb DEFAULT '[]'::jsonb,                     -- [{url, name}]
  logged_by     uuid REFERENCES auth.users(id),
  logged_at     timestamptz DEFAULT now(),
  -- No UPDATE allowed after sign-off; use revisions table for changes
  is_locked     boolean DEFAULT false
);
CREATE INDEX IF NOT EXISTS disc_emp_idx ON public.discipline_records (emp_id, date DESC);

-- ── 7.2 audit_log (all access — PDPA compliance — append-only) ──
-- NOTE: ถ้ามี v1 audit_log อยู่แล้ว → run 03b_alter_audit_log.sql ก่อน
CREATE TABLE IF NOT EXISTS public.audit_log (
  id            bigserial PRIMARY KEY,
  user_id       uuid REFERENCES auth.users(id),
  user_name     text,
  action        text NOT NULL,                                 -- "login","unlock_sensitive","update_employee","export_excel","view_discipline" ...
  target_type   text,                                          -- "employee","kpi_sheet","discipline","training_session"
  target_id     text,
  target_name   text,
  details       text,
  before_data   jsonb,
  after_data    jsonb,
  ip_address    inet,
  user_agent    text,
  created_at    timestamptz DEFAULT now()
);
-- defensive: ALTER ADD column ถ้ามี v1 audit_log ที่ขาด column
ALTER TABLE public.audit_log
  ADD COLUMN IF NOT EXISTS user_name    text,
  ADD COLUMN IF NOT EXISTS target_type  text,
  ADD COLUMN IF NOT EXISTS target_id    text,
  ADD COLUMN IF NOT EXISTS target_name  text,
  ADD COLUMN IF NOT EXISTS details      text,
  ADD COLUMN IF NOT EXISTS before_data  jsonb,
  ADD COLUMN IF NOT EXISTS after_data   jsonb,
  ADD COLUMN IF NOT EXISTS ip_address   inet,
  ADD COLUMN IF NOT EXISTS user_agent   text;
CREATE INDEX IF NOT EXISTS audit_user_idx ON public.audit_log (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_target_idx ON public.audit_log (target_type, target_id);
CREATE INDEX IF NOT EXISTS audit_action_idx ON public.audit_log (action);
CREATE INDEX IF NOT EXISTS audit_date_idx ON public.audit_log (created_at DESC);

-- ── 7.3 pending_changes (approval queue — "ขอแก้ไขข้อมูล") ──
CREATE TABLE IF NOT EXISTS public.pending_changes (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  change_type   text NOT NULL,                                 -- "edit_field","add_item","delete_item"
  field         text,
  old_value     text,
  new_value     text,
  requested_by  uuid REFERENCES auth.users(id),
  requested_by_name text,
  requested_at  timestamptz DEFAULT now(),
  status        text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  approved_by   uuid REFERENCES auth.users(id),
  approved_at   timestamptz,
  reason        text
);
CREATE INDEX IF NOT EXISTS pending_emp_idx ON public.pending_changes (emp_id);
CREATE INDEX IF NOT EXISTS pending_status_idx ON public.pending_changes (status);

-- ── 7.4 pdpa_consent (Privacy Notice acceptance + PIN hash) ──
CREATE TABLE IF NOT EXISTS public.pdpa_consent (
  user_id       uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_given boolean DEFAULT false,
  consent_at    timestamptz,
  consent_version text DEFAULT 'v1',
  pin_hash      text,                                          -- hashed PIN (never plaintext)
  pin_set_at    timestamptz,
  pin_fail_count smallint DEFAULT 0,
  pin_locked_until timestamptz,
  last_unlock_at timestamptz,
  updated_at    timestamptz DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════════
-- MODULE 8: DOCS + OFF-BOARDING (7 tables)
-- ═══════════════════════════════════════════════════════════════

-- ── 8.1 documents (file vault per emp) ──
CREATE TABLE IF NOT EXISTS public.documents (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  name          text NOT NULL,
  doc_type      text,                                          -- "id_card","resume","contract","photo"
  category      text,
  file_url      text NOT NULL,
  file_size_kb  int,
  mime_type     text,
  uploaded_by   uuid REFERENCES auth.users(id),
  uploaded_at   timestamptz DEFAULT now(),
  notes         text
);
CREATE INDEX IF NOT EXISTS docs_emp_idx ON public.documents (emp_id);
CREATE INDEX IF NOT EXISTS docs_type_idx ON public.documents (doc_type);

-- ── 8.2 document_library (ISO/Policy — company-wide) ──
CREATE TABLE IF NOT EXISTS public.document_library (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  category      text NOT NULL CHECK (category IN ('manual','procedure','wi','form','record','policy','external','other')),
  doc_code      text,                                          -- "QP-HR-01"
  dept          text,
  version       text DEFAULT '1.0',
  effective_date date,
  expiry_date   date,
  status        text DEFAULT 'active' CHECK (status IN ('active','draft','obsolete','review')),
  file_url      text NOT NULL,
  file_size_kb  int,
  mime_type     text,
  description   text,
  tags          text[],
  uploaded_by   uuid REFERENCES auth.users(id),
  uploaded_at   timestamptz DEFAULT now(),
  view_count    int DEFAULT 0,
  download_count int DEFAULT 0
);
CREATE INDEX IF NOT EXISTS doclib_category_idx ON public.document_library (category);
CREATE INDEX IF NOT EXISTS doclib_dept_idx ON public.document_library (dept);
CREATE INDEX IF NOT EXISTS doclib_status_idx ON public.document_library (status);
CREATE INDEX IF NOT EXISTS doclib_search_idx ON public.document_library USING gin (to_tsvector('simple', name || ' ' || coalesce(doc_code,'') || ' ' || coalesce(description,'')));

-- ── 8.3 resignations ──
CREATE TABLE IF NOT EXISTS public.resignations (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  resign_date   date NOT NULL,
  submit_date   date,
  notice_days   smallint,
  reason        text,
  sub_reason    text,
  next_company  text,
  exit_interview text,
  eligible_rehire boolean,
  processed_by  uuid REFERENCES auth.users(id),
  resign_type   text DEFAULT 'voluntary' CHECK (resign_type IN ('voluntary','involuntary','retirement','death','other')),
  attachments   jsonb DEFAULT '[]'::jsonb,
  created_at    timestamptz DEFAULT now()
);

-- ── 8.4 onboarding_checklists ──
CREATE TABLE IF NOT EXISTS public.onboarding_checklists (
  emp_id        text PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  start_date    date,
  status        text DEFAULT 'pre',
  buddy         text,
  mentor        text,
  supervisor    text,
  progress_pct  smallint DEFAULT 0,
  checklist     jsonb DEFAULT '[]'::jsonb,                     -- [{id, label, done, doneAt, doneBy}]
  notes         text,
  completed_at  timestamptz,
  updated_at    timestamptz DEFAULT now()
);

-- ── 8.5 surveys (360° feedback / engagement / pulse) ──
CREATE TABLE IF NOT EXISTS public.surveys (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  survey_type   text NOT NULL,                                 -- "360","engagement","pulse","exit"
  topic         text,
  survey_date   date NOT NULL,
  assessor      text,
  assessor_relation text,
  avg_score     numeric(3,2),
  responses     jsonb,                                         -- [{question, score, comment}]
  comment       text,
  source        text,                                          -- "manual","Microsoft Forms","Engagement Import"
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS survey_emp_idx ON public.surveys (emp_id);
CREATE INDEX IF NOT EXISTS survey_type_idx ON public.surveys (survey_type);

-- ── 8.6 engagement_history (annual scores) ──
CREATE TABLE IF NOT EXISTS public.engagement_history (
  id            bigserial PRIMARY KEY,
  emp_id        text NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year          smallint NOT NULL,
  score         numeric(3,2),
  notes         text,
  UNIQUE (emp_id, year)
);

-- ── 8.7 activities (engagement activities) ──
CREATE TABLE IF NOT EXISTS public.activities (
  id            bigserial PRIMARY KEY,
  emp_id        text REFERENCES public.employees(id) ON DELETE CASCADE,
  activity_name text NOT NULL,
  activity_date date,
  category      text,                                          -- "POSSIBLE","CSR","Team","Training"
  notes         text,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS act_emp_idx ON public.activities (emp_id);
CREATE INDEX IF NOT EXISTS act_date_idx ON public.activities (activity_date);

-- ═══════════════════════════════════════════════════════════════
-- End of 03_schema_ops.sql · Next: 04_functions.sql
-- ═══════════════════════════════════════════════════════════════
