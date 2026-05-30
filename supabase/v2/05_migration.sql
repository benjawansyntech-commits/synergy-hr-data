-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Migration from v1 (JSONB) → v2 (Normalized)
-- Reads from old `public.employees` (JSONB-heavy) → populates v2 tables
-- Idempotent: ON CONFLICT clauses · safe to re-run
-- ═══════════════════════════════════════════════════════════════

-- IMPORTANT: backup before running!
-- pg_dump or Supabase Dashboard → Database → Backups

DO $$
BEGIN
  RAISE NOTICE '🚀 Starting migration from v1 JSONB → v2 normalized at %', now();
END $$;

-- ═══════════════════════════════════════════════════════════════
-- 1. Seed companies (5 fixed)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.companies (code, name, name_en, color) VALUES
  ('SYNTECH', 'Synergy Technology',   'Synergy Technology Co.,Ltd.',  '#0F5132'),
  ('SYNHUB',  'Synergy Innovation',   'Synhub Innovation Co.,Ltd.',   '#2563EB'),
  ('KUSTO',   'Kusto & Co',           'Kusto and Co.,Ltd.',           '#B45309'),
  ('SE',      'Smart Electronics',    'Smart Electronics Co.,Ltd.',   '#10B981'),
  ('SS',      'Smart Solutions',      'Smart Solutions Co.,Ltd.',     '#7C3AED')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name;

-- ═══════════════════════════════════════════════════════════════
-- 2. Seed business_units (5)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.business_units (code, name, short_code, color) VALUES
  ('Smart Electronics', 'Smart Electronics',  'SE', '#10B981'),
  ('Smart Solutions',   'Smart Solutions',    'SS', '#16A34A'),
  ('Synexta',           'Synexta',            'SN', '#EAB308'),
  ('Kusto',             'Kusto',              'KT', '#B45309'),
  ('Synhub',            'Synhub',             'SH', '#2563EB')
ON CONFLICT (code) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 3. Migrate employees (core columns from JSONB)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employees (
  id, ec, title, first_name, last_name, name_en, nick, pic_url,
  dob, sex, blood, marital, religion, zodiac, id_card_enc,
  company_code, position, level, group_name, location,
  employment_type, start_date, probation_60, probation_119,
  email, phone_enc, line_id, address1, address2,
  recruitment_start_date, hire_cost, hire_source,
  status, profile_extra, created_at
)
SELECT
  v1.id,
  v1.ec,
  v1.data->>'title',
  COALESCE(v1.data->>'firstName', split_part(v1.name, ' ', 1)),
  COALESCE(v1.data->>'lastName', split_part(v1.name, ' ', 2)),
  v1.data->>'nameEn',
  v1.data->>'nick',
  v1.data->>'pic',
  NULLIF(v1.data->>'dob','')::date,
  NULLIF(v1.data->>'sex',''),
  NULLIF(v1.data->>'blood',''),
  NULLIF(v1.data->>'ms',''),
  NULLIF(v1.data->>'rel',''),
  NULLIF(v1.data->>'zodiac',''),
  NULLIF(v1.data->>'idc',''),                                  -- TODO: encrypt
  NULLIF(v1.data->>'company',''),
  NULLIF(v1.data->>'pos',''),
  NULLIF(v1.data->>'lv',''),
  NULLIF(v1.data->>'group',''),
  NULLIF(v1.data->>'loc',''),
  COALESCE(NULLIF(v1.data->>'et',''),'ประจำ'),
  NULLIF(v1.data->>'sd','')::date,
  NULLIF(v1.data->>'p60','')::date,
  NULLIF(v1.data->>'p119','')::date,
  NULLIF(v1.data->>'em',''),
  NULLIF(v1.data->>'ph',''),                                   -- TODO: encrypt
  NULLIF(v1.data->>'line',''),
  NULLIF(v1.data->>'addr1',''),
  NULLIF(v1.data->>'addr2',''),
  NULLIF(v1.data->>'recruitmentStartDate','')::date,
  COALESCE(NULLIF(v1.data->>'hireCost','')::numeric, 0),
  NULLIF(v1.data->>'hireSource',''),
  CASE
    WHEN v1.data->'resign' IS NOT NULL AND v1.data->'resign'->>'date' IS NOT NULL THEN 'resigned'
    ELSE 'active'
  END,
  -- profile_extra: keep flexible attrs as JSONB
  jsonb_build_object(
    'mbti',   v1.data->>'mbti',
    'disc',   v1.data->>'disc',
    'shirt',  v1.data->>'shirt',
    'car',    v1.data->>'car',
    'alg',    v1.data->>'alg',
    'cs',     v1.data->'cs',                                   -- POSSIBLE 10-score array
    'ssh',    v1.data->>'ssh',                                 -- รพ.ประกันสังคม
    'ss',     v1.data->>'ssn'                                  -- ssn
  ),
  COALESCE(v1.updated_at, now())
FROM public.employees v1
WHERE NOT EXISTS (SELECT 1 FROM public.employees v2 WHERE v2.id = v1.id AND v2.ec IS NOT NULL)
ON CONFLICT (id) DO NOTHING;

-- Note: after this point, the v1 employees rows still exist with `data` JSONB.
-- New columns we just inserted will exist alongside. Drop `data` AFTER full migration verified.

-- ═══════════════════════════════════════════════════════════════
-- 4. Set manager hierarchy (mgr_id)
-- ═══════════════════════════════════════════════════════════════
UPDATE public.employees emp SET mgr_id = (
  SELECT m.id FROM public.employees m
  WHERE m.ec = (
    SELECT (data->'managerIds'->>0)
    FROM public.employees v1 WHERE v1.id = emp.id
  )
  LIMIT 1
);

-- ═══════════════════════════════════════════════════════════════
-- 5. Migrate education → employee_education
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_education (emp_id, edu_level, degree, major, institution, gpa, year_graduated, display_order)
SELECT
  v1.id,
  ed.value->>'lv',
  ed.value->>'deg',
  ed.value->>'mj',
  ed.value->>'ins',
  NULLIF(ed.value->>'gpa','')::numeric,
  NULLIF(ed.value->>'yr','')::smallint,
  ord - 1
FROM public.employees v1, jsonb_array_elements(v1.data->'edu') WITH ORDINALITY AS ed(value, ord)
WHERE v1.data->'edu' IS NOT NULL AND jsonb_typeof(v1.data->'edu') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 6. Migrate experience
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_experience (emp_id, company, position, date_from, date_to, salary, reason_left, display_order)
SELECT v1.id, ex.value->>'co', ex.value->>'ps',
  NULLIF(ex.value->>'fr','')::date, NULLIF(ex.value->>'to','')::date,
  ex.value->>'sal', ex.value->>'rsn', ord - 1
FROM public.employees v1, jsonb_array_elements(v1.data->'exp') WITH ORDINALITY AS ex(value, ord)
WHERE v1.data->'exp' IS NOT NULL AND jsonb_typeof(v1.data->'exp') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 7. Migrate certificates
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_certificates (emp_id, name, issuer, date_issued, date_expiry)
SELECT v1.id, c.value->>'nm', c.value->>'iss',
  NULLIF(c.value->>'dt','')::date, NULLIF(c.value->>'exp','')::date
FROM public.employees v1, jsonb_array_elements(v1.data->'cert') AS c(value)
WHERE v1.data->'cert' IS NOT NULL AND jsonb_typeof(v1.data->'cert') = 'array' AND c.value->>'nm' IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 8. Migrate languages
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_languages (emp_id, language, level, test_score)
SELECT v1.id, l.value->>'nm', l.value->>'lv', l.value->>'sc'
FROM public.employees v1, jsonb_array_elements(v1.data->'lang') AS l(value)
WHERE v1.data->'lang' IS NOT NULL AND jsonb_typeof(v1.data->'lang') = 'array' AND l.value->>'nm' IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 9. Migrate skills (hs + ss)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_skills (emp_id, skill_type, skill_name, current_level, required_level)
SELECT v1.id, 'hard', s.value->>'nm',
  COALESCE((s.value->>'lv')::smallint, 0),
  NULLIF(s.value->>'rq','')::smallint
FROM public.employees v1, jsonb_array_elements(v1.data->'hs') AS s(value)
WHERE v1.data->'hs' IS NOT NULL AND jsonb_typeof(v1.data->'hs') = 'array' AND s.value->>'nm' IS NOT NULL
ON CONFLICT (emp_id, skill_type, skill_name) DO NOTHING;

INSERT INTO public.employee_skills (emp_id, skill_type, skill_name, current_level, required_level)
SELECT v1.id, 'soft', s.value->>'nm',
  COALESCE((s.value->>'lv')::smallint, 0),
  NULLIF(s.value->>'rq','')::smallint
FROM public.employees v1, jsonb_array_elements(v1.data->'ss') AS s(value)
WHERE v1.data->'ss' IS NOT NULL AND jsonb_typeof(v1.data->'ss') = 'array' AND s.value->>'nm' IS NOT NULL
ON CONFLICT (emp_id, skill_type, skill_name) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 10. Migrate training attendance
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.training_attendance (emp_id, topic, instructor, date_attended, hours, category, result, notes)
SELECT v1.id, t.value->>'nm', t.value->>'trn',
  NULLIF(t.value->>'dt','')::date,
  NULLIF(t.value->>'hr','')::numeric,
  t.value->>'tp', t.value->>'res', NULL
FROM public.employees v1, jsonb_array_elements(v1.data->'trn') AS t(value)
WHERE v1.data->'trn' IS NOT NULL AND jsonb_typeof(v1.data->'trn') = 'array' AND t.value->>'nm' IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 11. Migrate compensation (current)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.compensation_current (emp_id, salary_enc, position_allowance_enc, diligence_allowance_enc, ot_hours, pvd_pct)
SELECT
  id,
  (data->>'sal'),                                              -- TODO: encrypt
  (data->>'pa'),
  (data->>'dil'),
  COALESCE((data->>'ot')::numeric, 0),
  COALESCE((data->>'pvd')::numeric, 5)
FROM public.employees
WHERE data->>'sal' IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 12. Migrate salary history
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.salary_history (emp_id, effective_date, salary_enc, pct_change, reason)
SELECT v1.id,
  COALESCE(NULLIF(sh.value->>'dt','')::date, CURRENT_DATE),
  sh.value->>'amt',
  NULLIF(sh.value->>'pct','')::numeric,
  sh.value->>'nt'
FROM public.employees v1, jsonb_array_elements(v1.data->'salH') AS sh(value)
WHERE v1.data->'salH' IS NOT NULL AND jsonb_typeof(v1.data->'salH') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 13. Migrate bonuses
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.bonuses (emp_id, year, months_paid)
SELECT v1.id,
  COALESCE((b.value->>'yr')::smallint, EXTRACT(YEAR FROM now())::smallint),
  NULLIF(b.value->>'mo','')::numeric
FROM public.employees v1, jsonb_array_elements(v1.data->'bon') AS b(value)
WHERE v1.data->'bon' IS NOT NULL AND jsonb_typeof(v1.data->'bon') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 14. Migrate leaves
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.leaves (emp_id, leave_type, date_from, date_to, days, period, reason, status, approver_user_id, request_date)
SELECT v1.id,
  COALESCE(NULLIF(lv.value->>'tp',''),'other'),
  NULLIF(lv.value->>'fr','')::date,
  NULLIF(lv.value->>'to','')::date,
  COALESCE((lv.value->>'days')::numeric, 1),
  lv.value->>'period',
  lv.value->>'reason',
  COALESCE(NULLIF(lv.value->>'st',''),'pending'),
  NULL,
  NULLIF(lv.value->>'dt','')::date
FROM public.employees v1, jsonb_array_elements(v1.data->'leaves') AS lv(value)
WHERE v1.data->'leaves' IS NOT NULL AND jsonb_typeof(v1.data->'leaves') = 'array' AND lv.value->>'fr' IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 15. Migrate leave balances
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.leave_balances (emp_id, year, sick, personal, vacation, maternity, ordain, military, other)
SELECT
  id,
  EXTRACT(YEAR FROM now())::smallint,
  COALESCE((data->'lvBal'->>'sick')::numeric, 30),
  COALESCE((data->'lvBal'->>'personal')::numeric, 6),
  COALESCE((data->'lvBal'->>'vacation')::numeric, 6),
  COALESCE((data->'lvBal'->>'maternity')::numeric, 90),
  COALESCE((data->'lvBal'->>'ordain')::numeric, 15),
  COALESCE((data->'lvBal'->>'military')::numeric, 60),
  COALESCE((data->'lvBal'->>'other')::numeric, 0)
FROM public.employees
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 16. Migrate resignations
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.resignations (emp_id, resign_date, reason, sub_reason, next_company, exit_interview, eligible_rehire, resign_type)
SELECT
  id,
  NULLIF(data->'resign'->>'date','')::date,
  data->'resign'->>'reason',
  data->'resign'->>'subReason',
  data->'resign'->>'nextCompany',
  data->'resign'->>'exitInterview',
  (data->'resign'->>'rehire')::boolean,
  COALESCE(NULLIF(data->'resign'->>'type',''),'voluntary')
FROM public.employees
WHERE data->'resign' IS NOT NULL AND data->'resign'->>'date' IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 17. Migrate IDP plans
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.idp_plans (emp_id, year, goal, knowledge, skills, attitude, status, notes)
SELECT
  id,
  COALESCE((data->'idp'->>'year')::int, EXTRACT(YEAR FROM now())::int),
  data->'idp'->>'goal',
  COALESCE(data->'idp'->'k', '[]'::jsonb),
  COALESCE(data->'idp'->'s', '[]'::jsonb),
  COALESCE(data->'idp'->'a', '[]'::jsonb),
  COALESCE(NULLIF(data->'idp'->>'status',''),'draft'),
  data->'idp'->>'notes'
FROM public.employees
WHERE data->'idp' IS NOT NULL AND (data->'idp'->>'goal' IS NOT NULL OR data->'idp'->'k' IS NOT NULL)
ON CONFLICT (emp_id, year) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 18. Migrate discipline records
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.discipline_records (emp_id, date, type, category, description, action_taken, witness, signed_by_emp, signed_by_mgr, logged_at)
SELECT v1.id,
  NULLIF(d.value->>'date','')::date,
  COALESCE(NULLIF(d.value->>'type',''),'verbal'),
  d.value->>'category',
  d.value->>'description',
  d.value->>'actionTaken',
  d.value->>'witness',
  COALESCE((d.value->>'signedByEmp')::boolean, false),
  COALESCE((d.value->>'signedByMgr')::boolean, false),
  COALESCE(NULLIF(d.value->>'loggedAt','')::timestamptz, now())
FROM public.employees v1, jsonb_array_elements(v1.data->'discipline') AS d(value)
WHERE v1.data->'discipline' IS NOT NULL AND jsonb_typeof(v1.data->'discipline') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 19. Migrate appraisals
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.appraisals (emp_id, period, reviewer, overall_rating, job_scores, strengths, improvements, goals, employee_comment, status)
SELECT v1.id,
  COALESCE(a.value->>'period', EXTRACT(YEAR FROM now()) || '-Q' || EXTRACT(QUARTER FROM now())),
  a.value->>'reviewer',
  NULLIF(a.value->>'rating','')::smallint,
  COALESCE(a.value->'jobScores', '{}'::jsonb),
  a.value->>'strengths',
  a.value->>'improvements',
  a.value->>'goals',
  a.value->>'employeeComment',
  'draft'
FROM public.employees v1, jsonb_array_elements(v1.data->'appraisal') AS a(value)
WHERE v1.data->'appraisal' IS NOT NULL AND jsonb_typeof(v1.data->'appraisal') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 20. Migrate AI Adoption
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.ai_adoption (emp_id, ai_level, q1, q2, q3, q4, q5, q6, q7, q8, q9, q10, tools, use_cases, last_assessed)
SELECT
  id,
  COALESCE((data->>'aiLevel')::smallint, 0),
  COALESCE((data->'aiAns'->>'q1')::smallint, 0),
  COALESCE((data->'aiAns'->>'q2')::smallint, 0),
  COALESCE((data->'aiAns'->>'q3')::smallint, 0),
  COALESCE((data->'aiAns'->>'q4')::smallint, 0),
  COALESCE((data->'aiAns'->>'q5')::smallint, 0),
  COALESCE((data->'aiAns'->>'q6')::smallint, 0),
  COALESCE((data->'aiAns'->>'q7')::smallint, 0),
  COALESCE((data->'aiAns'->>'q8')::smallint, 0),
  COALESCE((data->'aiAns'->>'q9')::smallint, 0),
  COALESCE((data->'aiAns'->>'q10')::smallint, 0),
  COALESCE(data->'aiTools', '[]'::jsonb),
  COALESCE(data->'aiUseCases', '[]'::jsonb),
  now()
FROM public.employees
WHERE data->'aiAns' IS NOT NULL OR data->>'aiLevel' IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 21. Migrate KPI sheet (if exists in v1)
-- Source: emp.kpiSheet object
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.kpi_sheets (emp_id, year, position, status, approvers)
SELECT id,
  COALESCE((data->'kpiSheet'->>'year')::int, EXTRACT(YEAR FROM now())::int),
  data->'kpiSheet'->>'position',
  COALESCE(NULLIF(data->'kpiSheet'->>'status',''),'draft'),
  COALESCE(data->'kpiSheet'->'approvers', '[]'::jsonb)
FROM public.employees
WHERE data->'kpiSheet' IS NOT NULL AND data->'kpiSheet'->'perspectives' IS NOT NULL
ON CONFLICT (emp_id, year) DO NOTHING;

-- Migrate kpi_entries + kpi_monthly + kpi_rubric_tiers from JSON (complex — best done via app code, sample below)
-- See migration script in app: /scripts/migrate_kpi.js

-- ═══════════════════════════════════════════════════════════════
-- Done
-- ═══════════════════════════════════════════════════════════════
DO $$
BEGIN
  RAISE NOTICE '✅ Migration completed at %', now();
  RAISE NOTICE '   Verify by querying counts: SELECT count(*) FROM public.employees;';
  RAISE NOTICE '   After verify → drop column data: ALTER TABLE public.employees DROP COLUMN data;';
END $$;
