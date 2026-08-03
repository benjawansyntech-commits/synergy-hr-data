-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Diagnostic Script
-- รันก่อนเสมอ ถ้าเจอ error เกี่ยวกับ table not found
-- ═══════════════════════════════════════════════════════════════

-- ── 1. รายชื่อ tables ทั้งหมดใน schema public ──
SELECT table_name,
       CASE WHEN table_name IN (
         'profiles','companies','departments','business_units','positions','employees','bu_allocations',
         'employee_education','employee_experience','employee_certificates','employee_languages','employee_licenses','employee_family',
         'employee_skills','training_sessions','training_registrations','training_attendance','training_evaluations',
         'kpi_sheets','kpi_entries','kpi_monthly','kpi_rubric_tiers','appraisals','idp_plans','ai_adoption','promotions',
         'compensation_current','salary_history','payslips','bonuses','incentives','pay_info',
         'leaves','leave_balances','time_records','ot_requests','offsite_requests','shifts','document_requests',
         'discipline_records','audit_log','pending_changes','pdpa_consent',
         'documents','document_library','resignations','onboarding_checklists','surveys','engagement_history','activities'
       ) THEN '✓ v2 table'
       ELSE '⚠ unknown'
       END AS status
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- ── 2. นับว่ามี tables กี่ tables (ควรเป็น 49) ──
SELECT count(*) AS total_tables FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';

-- ── 3. เช็ค tables สำคัญที่ต้องมี ──
SELECT 'companies'        AS expected_table, EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='companies') AS exists
UNION ALL SELECT 'departments',      EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='departments')
UNION ALL SELECT 'business_units',   EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='business_units')
UNION ALL SELECT 'positions',        EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='positions')
UNION ALL SELECT 'employees',        EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='employees')
UNION ALL SELECT 'profiles',         EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='profiles')
UNION ALL SELECT 'audit_log',        EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='audit_log')
UNION ALL SELECT 'bu_allocations',   EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='bu_allocations')
UNION ALL SELECT 'kpi_sheets',       EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='kpi_sheets')
UNION ALL SELECT 'leaves',           EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='leaves');
