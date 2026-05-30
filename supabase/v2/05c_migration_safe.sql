-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Migration v3 (Safe with safe_date/safe_numeric)
-- Run AFTER 00d_helpers.sql + all schema files
-- ใช้ safe_* functions ทุกที่ — ไม่ fail ถ้าข้อมูลผิด format
-- ═══════════════════════════════════════════════════════════════

DO $$
BEGIN
  RAISE NOTICE '🚀 Starting safe migration at %', now();
END $$;

-- ═══════════════════════════════════════════════════════════════
-- 1. Seed companies + BU (idempotent)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.companies (code, name, name_en, color) VALUES
  ('SYNTECH', 'Synergy Technology',   'Synergy Technology Co.,Ltd.',  '#0F5132'),
  ('SYNHUB',  'Synergy Innovation',   'Synhub Innovation Co.,Ltd.',   '#2563EB'),
  ('KUSTO',   'Kusto & Co',           'Kusto and Co.,Ltd.',           '#B45309')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.business_units (code, name, short_code, color) VALUES
  ('Smart Electronics', 'Smart Electronics', 'SE', '#10B981'),
  ('Smart Solutions',   'Smart Solutions',   'SS', '#16A34A'),
  ('Synexta',           'Synexta',           'SN', '#EAB308'),
  ('Kusto',             'Kusto',             'KT', '#B45309'),
  ('Synhub',            'Synhub',            'SH', '#2563EB')
ON CONFLICT (code) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 2. Migrate education (use safe_date for year_graduated)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_education (emp_id, edu_level, degree, major, institution, gpa, year_graduated, display_order)
SELECT
  v1.id,
  ed.value->>'lv',
  ed.value->>'deg',
  ed.value->>'mj',
  ed.value->>'ins',
  safe_numeric(ed.value->>'gpa'),
  safe_smallint(ed.value->>'yr'),
  (ord - 1)::smallint
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'edu') WITH ORDINALITY AS ed(value, ord)
WHERE v1.data->'edu' IS NOT NULL
  AND jsonb_typeof(v1.data->'edu') = 'array'
  AND NOT EXISTS (SELECT 1 FROM public.employee_education ex WHERE ex.emp_id = v1.id);

-- ═══════════════════════════════════════════════════════════════
-- 3. Migrate experience ⭐ ใช้ safe_date เพราะอาจมี "2023" อย่างเดียว
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_experience (emp_id, company, position, date_from, date_to, salary, reason_left, display_order)
SELECT v1.id, ex.value->>'co', ex.value->>'ps',
  safe_date(ex.value->>'fr'),
  safe_date(ex.value->>'to'),
  ex.value->>'sal', ex.value->>'rsn', (ord - 1)::smallint
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'exp') WITH ORDINALITY AS ex(value, ord)
WHERE v1.data->'exp' IS NOT NULL AND jsonb_typeof(v1.data->'exp') = 'array'
  AND NOT EXISTS (SELECT 1 FROM public.employee_experience xx WHERE xx.emp_id = v1.id);

-- ═══════════════════════════════════════════════════════════════
-- 4. Migrate certificates ⭐ safe_date
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_certificates (emp_id, name, issuer, date_issued, date_expiry)
SELECT v1.id, c.value->>'nm', c.value->>'iss',
  safe_date(c.value->>'dt'),
  safe_date(c.value->>'exp')
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'cert') AS c(value)
WHERE v1.data->'cert' IS NOT NULL AND jsonb_typeof(v1.data->'cert') = 'array'
  AND c.value->>'nm' IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.employee_certificates cx WHERE cx.emp_id = v1.id);

-- ═══════════════════════════════════════════════════════════════
-- 5. Migrate languages (no date)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_languages (emp_id, language, level, test_score)
SELECT v1.id, l.value->>'nm', l.value->>'lv', l.value->>'sc'
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'lang') AS l(value)
WHERE v1.data->'lang' IS NOT NULL AND jsonb_typeof(v1.data->'lang') = 'array'
  AND l.value->>'nm' IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.employee_languages lx WHERE lx.emp_id = v1.id);

-- ═══════════════════════════════════════════════════════════════
-- 6. Migrate skills (hs + ss)
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.employee_skills (emp_id, skill_type, skill_name, current_level, required_level)
SELECT v1.id, 'hard', s.value->>'nm',
  COALESCE(safe_smallint(s.value->>'lv'), 0),
  safe_smallint(s.value->>'rq')
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'hs') AS s(value)
WHERE v1.data->'hs' IS NOT NULL AND jsonb_typeof(v1.data->'hs') = 'array' AND s.value->>'nm' IS NOT NULL
ON CONFLICT (emp_id, skill_type, skill_name) DO NOTHING;

INSERT INTO public.employee_skills (emp_id, skill_type, skill_name, current_level, required_level)
SELECT v1.id, 'soft', s.value->>'nm',
  COALESCE(safe_smallint(s.value->>'lv'), 0),
  safe_smallint(s.value->>'rq')
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'ss') AS s(value)
WHERE v1.data->'ss' IS NOT NULL AND jsonb_typeof(v1.data->'ss') = 'array' AND s.value->>'nm' IS NOT NULL
ON CONFLICT (emp_id, skill_type, skill_name) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 7. Migrate training attendance ⭐ safe_date
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.training_attendance (emp_id, topic, instructor, date_attended, hours, category, result)
SELECT v1.id, t.value->>'nm', t.value->>'trn',
  COALESCE(safe_date(t.value->>'dt'), CURRENT_DATE),
  safe_numeric(t.value->>'hr'),
  t.value->>'tp', t.value->>'res'
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'trn') AS t(value)
WHERE v1.data->'trn' IS NOT NULL AND jsonb_typeof(v1.data->'trn') = 'array' AND t.value->>'nm' IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.training_attendance tx WHERE tx.emp_id = v1.id AND tx.topic = t.value->>'nm');

-- ═══════════════════════════════════════════════════════════════
-- 8. Migrate compensation (current) — 1 row per emp
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.compensation_current (emp_id, salary_enc, position_allowance_enc, diligence_allowance_enc, ot_hours, pvd_pct)
SELECT
  id,
  (data->>'sal'),
  (data->>'pa'),
  (data->>'dil'),
  COALESCE(safe_numeric(data->>'ot'), 0),
  COALESCE(safe_numeric(data->>'pvd'), 5)
FROM public.employees
WHERE data->>'sal' IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 9. Migrate salary_history ⭐ safe_date
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.salary_history (emp_id, effective_date, salary_enc, pct_change, reason)
SELECT v1.id,
  COALESCE(safe_date(sh.value->>'dt'), CURRENT_DATE),
  sh.value->>'amt',
  safe_numeric(sh.value->>'pct'),
  sh.value->>'nt'
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'salH') AS sh(value)
WHERE v1.data->'salH' IS NOT NULL AND jsonb_typeof(v1.data->'salH') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 10. Migrate bonuses
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.bonuses (emp_id, year, months_paid)
SELECT v1.id,
  COALESCE(safe_smallint(b.value->>'yr'), EXTRACT(YEAR FROM now())::smallint),
  safe_numeric(b.value->>'mo')
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'bon') AS b(value)
WHERE v1.data->'bon' IS NOT NULL AND jsonb_typeof(v1.data->'bon') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 11. Migrate pay_info
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.pay_info (emp_id, tax_id_enc, ss_no_enc, pvd_pct, dependents, bank_code, bank_acc_enc, bank_branch, hospital_ss)
SELECT
  id,
  (data->'payInfo'->>'taxId'),
  COALESCE((data->'payInfo'->>'ssNo'), (data->>'ssn')),
  COALESCE(safe_numeric(data->'payInfo'->>'pvdPct'), safe_numeric(data->>'pvd'), 5),
  COALESCE(safe_smallint(data->'payInfo'->>'dependents'), 0),
  (data->'payInfo'->>'bankCode'),
  COALESCE((data->'payInfo'->>'bankAcc'), (data->>'ba')),
  (data->'payInfo'->>'bankBranch'),
  (data->>'ssh')
FROM public.employees
WHERE data->'payInfo' IS NOT NULL OR data->>'ssn' IS NOT NULL OR data->>'ba' IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 12. Migrate leaves ⭐ safe_date
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.leaves (emp_id, leave_type, date_from, date_to, days, period, reason, status, request_date)
SELECT v1.id,
  COALESCE(NULLIF(lv.value->>'tp',''),'other'),
  safe_date(lv.value->>'fr'),
  COALESCE(safe_date(lv.value->>'to'), safe_date(lv.value->>'fr')),
  COALESCE(safe_numeric(lv.value->>'days'), 1),
  lv.value->>'period',
  lv.value->>'reason',
  COALESCE(NULLIF(lv.value->>'st',''),'pending'),
  safe_date(lv.value->>'dt')
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'leaves') AS lv(value)
WHERE v1.data->'leaves' IS NOT NULL AND jsonb_typeof(v1.data->'leaves') = 'array'
  AND safe_date(lv.value->>'fr') IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 13. Migrate leave_balances
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.leave_balances (emp_id, year, sick, personal, vacation, maternity, ordain, military, other)
SELECT
  id,
  EXTRACT(YEAR FROM now())::smallint,
  COALESCE(safe_numeric(data->'lvBal'->>'sick'), 30),
  COALESCE(safe_numeric(data->'lvBal'->>'personal'), 6),
  COALESCE(safe_numeric(data->'lvBal'->>'vacation'), 6),
  COALESCE(safe_numeric(data->'lvBal'->>'maternity'), 90),
  COALESCE(safe_numeric(data->'lvBal'->>'ordain'), 15),
  COALESCE(safe_numeric(data->'lvBal'->>'military'), 60),
  COALESCE(safe_numeric(data->'lvBal'->>'other'), 0)
FROM public.employees
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 14. Migrate resignations ⭐ safe_date
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.resignations (emp_id, resign_date, reason, sub_reason, next_company, exit_interview, eligible_rehire, resign_type)
SELECT
  id,
  safe_date(data->'resign'->>'date'),
  data->'resign'->>'reason',
  data->'resign'->>'subReason',
  data->'resign'->>'nextCompany',
  data->'resign'->>'exitInterview',
  safe_bool(data->'resign'->>'rehire'),
  COALESCE(NULLIF(data->'resign'->>'type',''),'voluntary')
FROM public.employees
WHERE data->'resign' IS NOT NULL
  AND safe_date(data->'resign'->>'date') IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 15. Migrate IDP
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.idp_plans (emp_id, year, goal, knowledge, skills, attitude, status, notes)
SELECT
  id,
  COALESCE(safe_int(data->'idp'->>'year'), EXTRACT(YEAR FROM now())::int),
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
-- 16. Migrate discipline ⭐ safe_date
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.discipline_records (emp_id, date, type, category, description, action_taken, witness, signed_by_emp, signed_by_mgr, logged_at)
SELECT v1.id,
  safe_date(d.value->>'date'),
  COALESCE(NULLIF(d.value->>'type',''),'verbal'),
  d.value->>'category',
  d.value->>'description',
  d.value->>'actionTaken',
  d.value->>'witness',
  COALESCE(safe_bool(d.value->>'signedByEmp'), false),
  COALESCE(safe_bool(d.value->>'signedByMgr'), false),
  COALESCE(NULLIF(d.value->>'loggedAt','')::timestamptz, now())
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'discipline') AS d(value)
WHERE v1.data->'discipline' IS NOT NULL AND jsonb_typeof(v1.data->'discipline') = 'array'
  AND safe_date(d.value->>'date') IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════
-- 17. Migrate appraisals
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.appraisals (emp_id, period, reviewer, overall_rating, job_scores, strengths, improvements, goals, employee_comment, status)
SELECT v1.id,
  COALESCE(a.value->>'period', EXTRACT(YEAR FROM now()) || '-Q' || EXTRACT(QUARTER FROM now())),
  a.value->>'reviewer',
  safe_smallint(a.value->>'rating'),
  COALESCE(a.value->'jobScores', '{}'::jsonb),
  a.value->>'strengths',
  a.value->>'improvements',
  a.value->>'goals',
  a.value->>'employeeComment',
  'draft'
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'appraisal') AS a(value)
WHERE v1.data->'appraisal' IS NOT NULL AND jsonb_typeof(v1.data->'appraisal') = 'array';

-- ═══════════════════════════════════════════════════════════════
-- 18. Migrate AI Adoption
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.ai_adoption (emp_id, ai_level, q1, q2, q3, q4, q5, q6, q7, q8, q9, q10, tools, use_cases, last_assessed)
SELECT
  id,
  COALESCE(safe_smallint(data->>'aiLevel'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q1'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q2'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q3'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q4'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q5'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q6'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q7'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q8'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q9'), 0),
  COALESCE(safe_smallint(data->'aiAns'->>'q10'), 0),
  COALESCE(data->'aiTools', '[]'::jsonb),
  COALESCE(data->'aiUseCases', '[]'::jsonb),
  now()
FROM public.employees
WHERE data->'aiAns' IS NOT NULL OR data->>'aiLevel' IS NOT NULL
ON CONFLICT (emp_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 19. Migrate BU allocations
-- ═══════════════════════════════════════════════════════════════
INSERT INTO public.bu_allocations (emp_id, bu_code, pct)
SELECT v1.id, ba.value->>'bu', COALESCE(safe_numeric(ba.value->>'pct'), 100)
FROM public.employees v1
CROSS JOIN LATERAL jsonb_array_elements(v1.data->'buAllocations') AS ba(value)
WHERE v1.data->'buAllocations' IS NOT NULL
  AND jsonb_typeof(v1.data->'buAllocations') = 'array'
  AND ba.value->>'bu' IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.business_units WHERE code = ba.value->>'bu')
ON CONFLICT DO NOTHING;

-- ═══════════════════════════════════════════════════════════════
-- 20. รายงานสรุป
-- ═══════════════════════════════════════════════════════════════
DO $$
DECLARE
  c_emp int; c_edu int; c_exp int; c_cert int; c_lang int;
  c_skill int; c_train int; c_lv int; c_sal int; c_comp int;
  c_idp int; c_ai int; c_disc int; c_bu int; c_resign int;
BEGIN
  SELECT count(*) INTO c_emp FROM public.employees;
  SELECT count(*) INTO c_edu FROM public.employee_education;
  SELECT count(*) INTO c_exp FROM public.employee_experience;
  SELECT count(*) INTO c_cert FROM public.employee_certificates;
  SELECT count(*) INTO c_lang FROM public.employee_languages;
  SELECT count(*) INTO c_skill FROM public.employee_skills;
  SELECT count(*) INTO c_train FROM public.training_attendance;
  SELECT count(*) INTO c_lv FROM public.leaves;
  SELECT count(*) INTO c_sal FROM public.salary_history;
  SELECT count(*) INTO c_comp FROM public.compensation_current;
  SELECT count(*) INTO c_idp FROM public.idp_plans;
  SELECT count(*) INTO c_ai FROM public.ai_adoption;
  SELECT count(*) INTO c_disc FROM public.discipline_records;
  SELECT count(*) INTO c_bu FROM public.bu_allocations;
  SELECT count(*) INTO c_resign FROM public.resignations;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ Migration v3 (safe) completed at %', now();
  RAISE NOTICE '   Employees:           %', c_emp;
  RAISE NOTICE '   Education:           %', c_edu;
  RAISE NOTICE '   Experience:          %', c_exp;
  RAISE NOTICE '   Certificates:        %', c_cert;
  RAISE NOTICE '   Languages:           %', c_lang;
  RAISE NOTICE '   Skills:              %', c_skill;
  RAISE NOTICE '   Training attended:   %', c_train;
  RAISE NOTICE '   Leaves:              %', c_lv;
  RAISE NOTICE '   Salary history:      %', c_sal;
  RAISE NOTICE '   Compensation:        %', c_comp;
  RAISE NOTICE '   IDP plans:           %', c_idp;
  RAISE NOTICE '   AI adoption:         %', c_ai;
  RAISE NOTICE '   Discipline:          %', c_disc;
  RAISE NOTICE '   BU allocations:      %', c_bu;
  RAISE NOTICE '   Resignations:        %', c_resign;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '⚠ Column `data` ใน employees ยังอยู่ — เก็บไว้สำหรับ rollback';
  RAISE NOTICE '   หลังตรวจสอบครบ + update app → DROP COLUMN data;';
END $$;
