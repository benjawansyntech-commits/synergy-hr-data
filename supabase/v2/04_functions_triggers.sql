-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Helper Functions + Triggers
-- Functions: auth_role, my_emp_code, is_my_team, set_updated_at
-- Triggers: auto-updated_at on every table + audit_log on key tables
-- ═══════════════════════════════════════════════════════════════

-- ── Function: auth_role() — current user's role from profiles ──
CREATE OR REPLACE FUNCTION public.auth_role() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

-- ── Function: my_emp_code() — current user's employee code ──
CREATE OR REPLACE FUNCTION public.my_emp_code() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT emp_code FROM public.profiles WHERE id = auth.uid()
$$;

-- ── Function: my_emp_id() — current user's employee id ──
CREATE OR REPLACE FUNCTION public.my_emp_id() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT e.id FROM public.employees e
  WHERE e.ec = (SELECT emp_code FROM public.profiles WHERE id = auth.uid())
$$;

-- ── Function: is_my_team(target_emp_id) — true if target reports to me (recursive) ──
CREATE OR REPLACE FUNCTION public.is_my_team(target_emp_id text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  me text;
BEGIN
  me := my_emp_id();
  IF me IS NULL THEN RETURN false; END IF;
  RETURN EXISTS (
    WITH RECURSIVE team AS (
      SELECT id FROM public.employees WHERE mgr_id = me
      UNION
      SELECT e.id FROM public.employees e JOIN team t ON e.mgr_id = t.id
    )
    SELECT 1 FROM team WHERE id = target_emp_id
  );
END;
$$;

-- ── Function: is_my_dept(target_emp_id) — true if target is in my dept ──
CREATE OR REPLACE FUNCTION public.is_my_dept(target_emp_id text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.employees e1, public.employees e2
    WHERE e1.id = my_emp_id() AND e2.id = target_emp_id AND e1.dept_id = e2.dept_id
  )
$$;

-- ── Function: can_view_employee(emp_id) — central RLS helper ──
CREATE OR REPLACE FUNCTION public.can_view_employee(target_emp_id text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  r text;
BEGIN
  r := auth_role();
  -- L1: see all
  IF r IN ('admin','ceo','coceo','hrMgr') THEN RETURN true; END IF;
  -- L2: see own dept (cmo/cto)
  IF r IN ('cmo','cto') THEN RETURN is_my_dept(target_emp_id); END IF;
  -- L3: manager — see team (recursive)
  IF r IN ('manager','asstMgr') THEN
    RETURN is_my_dept(target_emp_id) OR is_my_team(target_emp_id);
  END IF;
  -- L4: officer — see only self
  IF r = 'officer' THEN
    RETURN target_emp_id = my_emp_id();
  END IF;
  RETURN false;
END;
$$;

-- ── Function: can_view_salary() — only HR-level roles ──
CREATE OR REPLACE FUNCTION public.can_view_salary() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth_role() IN ('admin','ceo','coceo','hrMgr','cmo','cto')
$$;

-- ── Function: can_view_discipline() — Admin/CEO/HR only ──
CREATE OR REPLACE FUNCTION public.can_view_discipline() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth_role() IN ('admin','ceo','coceo','hrMgr','cmo','cto')
$$;

-- ═══════════════════════════════════════════════════════════════
-- TRIGGER: set_updated_at — auto-update updated_at on UPDATE
-- ═══════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL THEN
    BEGIN
      NEW.updated_by = auth.uid();
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END IF;
  RETURN NEW;
END;
$$;

-- Apply set_updated_at trigger on all tables with updated_at column
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'updated_at'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I_set_updated_at ON public.%I', t.table_name, t.table_name);
    EXECUTE format('CREATE TRIGGER %I_set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t.table_name, t.table_name);
  END LOOP;
END $$;

-- ═══════════════════════════════════════════════════════════════
-- TRIGGER: log_audit — auto-log INSERT/UPDATE/DELETE on key tables
-- ═══════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.log_audit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  uname text;
  emp_id_val text;
BEGIN
  SELECT display_name INTO uname FROM public.profiles WHERE id = auth.uid();
  emp_id_val := CASE
    WHEN TG_OP = 'DELETE' THEN OLD.emp_id::text
    ELSE NEW.emp_id::text
  END;
  INSERT INTO public.audit_log(user_id, user_name, action, target_type, target_id, before_data, after_data)
  VALUES (
    auth.uid(),
    coalesce(uname, 'system'),
    lower(TG_OP) || '_' || TG_TABLE_NAME,
    TG_TABLE_NAME,
    emp_id_val,
    CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('UPDATE','INSERT') THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Apply audit trigger on PDPA-sensitive tables only
CREATE TRIGGER discipline_audit AFTER INSERT OR UPDATE OR DELETE ON public.discipline_records
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
CREATE TRIGGER payslips_audit AFTER INSERT OR UPDATE OR DELETE ON public.payslips
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
CREATE TRIGGER salary_history_audit AFTER INSERT OR UPDATE OR DELETE ON public.salary_history
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
CREATE TRIGGER compensation_current_audit AFTER INSERT OR UPDATE OR DELETE ON public.compensation_current
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
CREATE TRIGGER pay_info_audit AFTER INSERT OR UPDATE OR DELETE ON public.pay_info
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

-- ═══════════════════════════════════════════════════════════════
-- TRIGGER: compute_overall_score on kpi_sheets
-- ═══════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.compute_kpi_overall(sheet_id_in bigint) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  total numeric := 0;
  weight_sum numeric := 0;
  final_score numeric;
  final_grade text;
BEGIN
  SELECT
    sum(coalesce(auto_score, 0) * weight / 100 * 10),
    sum(weight)
  INTO total, weight_sum
  FROM public.kpi_entries WHERE sheet_id = sheet_id_in AND auto_score IS NOT NULL;

  IF coalesce(weight_sum, 0) > 0 THEN
    final_score := (total / 10) * (100 / weight_sum);
    final_grade := CASE
      WHEN final_score >= 9 THEN 'A+'
      WHEN final_score >= 8 THEN 'A'
      WHEN final_score >= 7 THEN 'B+'
      WHEN final_score >= 6 THEN 'B'
      WHEN final_score >= 5 THEN 'C+'
      WHEN final_score >= 4 THEN 'C'
      ELSE 'D'
    END;
    UPDATE public.kpi_sheets
       SET overall_score = round(final_score, 2),
           grade = final_grade,
           total_weight = weight_sum
     WHERE id = sheet_id_in;
  END IF;
END;
$$;

-- Trigger: recalc on entries change
CREATE OR REPLACE FUNCTION public.trg_recalc_kpi_sheet() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.compute_kpi_overall(COALESCE(NEW.sheet_id, OLD.sheet_id));
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER kpi_entries_recalc
  AFTER INSERT OR UPDATE OR DELETE ON public.kpi_entries
  FOR EACH ROW EXECUTE FUNCTION public.trg_recalc_kpi_sheet();

-- ═══════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY POLICIES
-- Enable RLS + create policies per role
-- ═══════════════════════════════════════════════════════════════

-- profiles: users see own profile + admins see all
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "self_or_admin_view" ON public.profiles;
CREATE POLICY "self_or_admin_view" ON public.profiles FOR SELECT
  USING (id = auth.uid() OR auth_role() IN ('admin','ceo','coceo','hrMgr'));
DROP POLICY IF EXISTS "admin_manage" ON public.profiles;
CREATE POLICY "admin_manage" ON public.profiles FOR ALL
  USING (auth_role() IN ('admin','hrMgr')) WITH CHECK (auth_role() IN ('admin','hrMgr'));

-- companies, departments, business_units, positions: all authenticated can read
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read" ON public.companies FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "admin_write" ON public.companies FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read" ON public.departments FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "admin_write" ON public.departments FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.business_units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read" ON public.business_units FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "admin_write" ON public.business_units FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read" ON public.positions FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "admin_write" ON public.positions FOR ALL USING (auth_role() IN ('admin','hrMgr'));

-- employees: scoped view via can_view_employee()
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.employees FOR SELECT USING (can_view_employee(id));
CREATE POLICY "hr_write" ON public.employees FOR INSERT WITH CHECK (auth_role() IN ('admin','hrMgr'));
CREATE POLICY "hr_or_self_update" ON public.employees FOR UPDATE
  USING (auth_role() IN ('admin','hrMgr') OR id = my_emp_id())
  WITH CHECK (auth_role() IN ('admin','hrMgr') OR id = my_emp_id());
CREATE POLICY "admin_delete" ON public.employees FOR DELETE USING (auth_role() = 'admin');

-- bu_allocations
ALTER TABLE public.bu_allocations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.bu_allocations FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_write" ON public.bu_allocations FOR ALL USING (auth_role() IN ('admin','hrMgr'));

-- Profile extension tables (education, experience, certs, lang, licenses, family) — same as employees
DO $$
DECLARE t text;
BEGIN
  FOR t IN VALUES ('employee_education'),('employee_experience'),('employee_certificates'),
                  ('employee_languages'),('employee_licenses'),('employee_family')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "scoped_view" ON public.%I', t);
    EXECUTE format('CREATE POLICY "scoped_view" ON public.%I FOR SELECT USING (can_view_employee(emp_id))', t);
    EXECUTE format('DROP POLICY IF EXISTS "self_or_hr_write" ON public.%I', t);
    EXECUTE format('CREATE POLICY "self_or_hr_write" ON public.%I FOR ALL USING (auth_role() IN (''admin'',''hrMgr'') OR emp_id = my_emp_id())', t);
  END LOOP;
END $$;

-- Skills + Training
ALTER TABLE public.employee_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.employee_skills FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "self_or_hr" ON public.employee_skills FOR ALL USING (auth_role() IN ('admin','hrMgr','manager','asstMgr') OR emp_id = my_emp_id());

ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read" ON public.training_sessions FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "hr_write" ON public.training_sessions FOR ALL USING (auth_role() IN ('admin','ceo','coceo','hrMgr'));

ALTER TABLE public.training_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.training_registrations FOR SELECT
  USING (can_view_employee(emp_id) OR auth_role() IN ('admin','ceo','coceo','hrMgr'));
CREATE POLICY "self_register" ON public.training_registrations FOR INSERT
  WITH CHECK (emp_id = my_emp_id() OR auth_role() IN ('admin','hrMgr','manager','asstMgr'));
CREATE POLICY "mgr_hr_update" ON public.training_registrations FOR UPDATE
  USING (auth_role() IN ('admin','ceo','coceo','hrMgr') OR is_my_team(emp_id) OR emp_id = my_emp_id());

ALTER TABLE public.training_attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.training_attendance FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_write" ON public.training_attendance FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.training_evaluations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_view" ON public.training_evaluations FOR SELECT USING (auth_role() IN ('admin','ceo','coceo','hrMgr'));
CREATE POLICY "self_submit" ON public.training_evaluations FOR INSERT WITH CHECK (emp_id = my_emp_id() OR emp_id IS NULL);

-- KPI tables — scoped + officer view-own
DO $$
DECLARE t text;
BEGIN
  FOR t IN VALUES ('kpi_sheets'),('kpi_entries'),('kpi_monthly'),('kpi_rubric_tiers')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

CREATE POLICY "scoped_view" ON public.kpi_sheets FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_or_self" ON public.kpi_sheets FOR ALL
  USING (auth_role() IN ('admin','ceo','coceo','hrMgr','cmo','cto','manager','asstMgr') OR emp_id = my_emp_id());

CREATE POLICY "via_sheet_view" ON public.kpi_entries FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.kpi_sheets s WHERE s.id = sheet_id AND can_view_employee(s.emp_id)));
CREATE POLICY "via_sheet_write" ON public.kpi_entries FOR ALL
  USING (EXISTS (SELECT 1 FROM public.kpi_sheets s WHERE s.id = sheet_id AND (auth_role() IN ('admin','ceo','coceo','hrMgr','cmo','cto','manager','asstMgr') OR s.emp_id = my_emp_id())));

CREATE POLICY "via_entry_view" ON public.kpi_monthly FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.kpi_entries e JOIN public.kpi_sheets s ON s.id=e.sheet_id WHERE e.id = entry_id AND can_view_employee(s.emp_id)));
CREATE POLICY "via_entry_write" ON public.kpi_monthly FOR ALL
  USING (EXISTS (SELECT 1 FROM public.kpi_entries e JOIN public.kpi_sheets s ON s.id=e.sheet_id WHERE e.id = entry_id AND (auth_role() IN ('admin','ceo','coceo','hrMgr','cmo','cto','manager','asstMgr') OR s.emp_id = my_emp_id())));

CREATE POLICY "via_entry_view" ON public.kpi_rubric_tiers FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.kpi_entries e JOIN public.kpi_sheets s ON s.id=e.sheet_id WHERE e.id = entry_id AND can_view_employee(s.emp_id)));
CREATE POLICY "via_entry_write" ON public.kpi_rubric_tiers FOR ALL
  USING (EXISTS (SELECT 1 FROM public.kpi_entries e JOIN public.kpi_sheets s ON s.id=e.sheet_id WHERE e.id = entry_id AND (auth_role() IN ('admin','ceo','coceo','hrMgr','cmo','cto','manager','asstMgr') OR s.emp_id = my_emp_id())));

-- Appraisals + IDP + AI + Promotions
ALTER TABLE public.appraisals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.appraisals FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "mgr_hr_write" ON public.appraisals FOR ALL USING (auth_role() IN ('admin','ceo','coceo','hrMgr','manager','asstMgr','cmo','cto'));

ALTER TABLE public.idp_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.idp_plans FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "self_or_hr" ON public.idp_plans FOR ALL USING (auth_role() IN ('admin','hrMgr','manager','asstMgr') OR emp_id = my_emp_id());

ALTER TABLE public.ai_adoption ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.ai_adoption FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "self_or_hr" ON public.ai_adoption FOR ALL USING (auth_role() IN ('admin','hrMgr') OR emp_id = my_emp_id());

ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.promotions FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_write" ON public.promotions FOR ALL USING (auth_role() IN ('admin','ceo','coceo','hrMgr'));

-- Compensation — salary-aware RLS
DO $$
DECLARE t text;
BEGIN
  FOR t IN VALUES ('compensation_current'),('salary_history'),('payslips'),('bonuses'),('incentives'),('pay_info')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

CREATE POLICY "salary_scoped" ON public.compensation_current FOR SELECT USING ((can_view_salary() AND can_view_employee(emp_id)) OR emp_id = my_emp_id());
CREATE POLICY "hr_write" ON public.compensation_current FOR ALL USING (auth_role() IN ('admin','hrMgr','ceo','coceo'));
CREATE POLICY "salary_scoped" ON public.salary_history FOR SELECT USING ((can_view_salary() AND can_view_employee(emp_id)) OR emp_id = my_emp_id());
CREATE POLICY "hr_write" ON public.salary_history FOR ALL USING (auth_role() IN ('admin','hrMgr','ceo','coceo'));
CREATE POLICY "salary_scoped" ON public.payslips FOR SELECT USING (auth_role() IN ('admin','hrMgr','ceo','coceo') OR emp_id = my_emp_id());
CREATE POLICY "hr_write" ON public.payslips FOR ALL USING (auth_role() IN ('admin','hrMgr'));
CREATE POLICY "salary_scoped" ON public.bonuses FOR SELECT USING ((can_view_salary() AND can_view_employee(emp_id)) OR emp_id = my_emp_id());
CREATE POLICY "hr_write" ON public.bonuses FOR ALL USING (auth_role() IN ('admin','hrMgr','ceo','coceo'));
CREATE POLICY "salary_scoped" ON public.incentives FOR SELECT USING ((can_view_salary() AND can_view_employee(emp_id)) OR emp_id = my_emp_id());
CREATE POLICY "hr_write" ON public.incentives FOR ALL USING (auth_role() IN ('admin','hrMgr','ceo','coceo'));
CREATE POLICY "salary_scoped" ON public.pay_info FOR SELECT USING (auth_role() IN ('admin','hrMgr','ceo','coceo') OR emp_id = my_emp_id());
CREATE POLICY "hr_write" ON public.pay_info FOR ALL USING (auth_role() IN ('admin','hrMgr'));

-- HR Ops — scoped (Officer can see/manage own)
DO $$
DECLARE t text;
BEGIN
  FOR t IN VALUES ('leaves'),('leave_balances'),('time_records'),('ot_requests'),('offsite_requests'),('shifts'),('document_requests')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "scoped_view" ON public.%I FOR SELECT USING (can_view_employee(emp_id))', t);
    EXECUTE format('CREATE POLICY "self_or_mgr_hr" ON public.%I FOR ALL USING (auth_role() IN (''admin'',''hrMgr'',''manager'',''asstMgr'',''ceo'',''coceo'',''cmo'',''cto'') OR emp_id = my_emp_id())', t);
  END LOOP;
END $$;

-- PDPA — strict
ALTER TABLE public.discipline_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_only_view" ON public.discipline_records FOR SELECT USING (can_view_discipline());
CREATE POLICY "hr_only_write" ON public.discipline_records FOR ALL USING (auth_role() IN ('admin','ceo','coceo','hrMgr'));

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_view_audit" ON public.audit_log FOR SELECT USING (auth_role() IN ('admin','ceo','coceo','hrMgr'));
CREATE POLICY "system_insert" ON public.audit_log FOR INSERT WITH CHECK (true);

ALTER TABLE public.pending_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.pending_changes FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "self_create" ON public.pending_changes FOR INSERT WITH CHECK (emp_id = my_emp_id() OR auth_role() IN ('admin','hrMgr','manager'));
CREATE POLICY "mgr_hr_update" ON public.pending_changes FOR UPDATE USING (auth_role() IN ('admin','hrMgr','manager','asstMgr','ceo','coceo'));

ALTER TABLE public.pdpa_consent ENABLE ROW LEVEL SECURITY;
CREATE POLICY "self_only" ON public.pdpa_consent FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Docs + Off-board
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.documents FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "self_or_hr" ON public.documents FOR ALL USING (auth_role() IN ('admin','hrMgr') OR emp_id = my_emp_id());

ALTER TABLE public.document_library ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read_active" ON public.document_library FOR SELECT USING (status = 'active' OR auth_role() IN ('admin','hrMgr'));
CREATE POLICY "hr_write" ON public.document_library FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.resignations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.resignations FOR SELECT USING (can_view_employee(emp_id) AND auth_role() IN ('admin','ceo','coceo','hrMgr','manager','asstMgr','cmo','cto'));
CREATE POLICY "hr_write" ON public.resignations FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.onboarding_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.onboarding_checklists FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_or_buddy" ON public.onboarding_checklists FOR ALL USING (auth_role() IN ('admin','hrMgr','manager','asstMgr'));

ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.surveys FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_or_self" ON public.surveys FOR ALL USING (auth_role() IN ('admin','hrMgr') OR emp_id = my_emp_id());

ALTER TABLE public.engagement_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scoped_view" ON public.engagement_history FOR SELECT USING (can_view_employee(emp_id));
CREATE POLICY "hr_write" ON public.engagement_history FOR ALL USING (auth_role() IN ('admin','hrMgr'));

ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read" ON public.activities FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "self_or_hr" ON public.activities FOR ALL USING (auth_role() IN ('admin','hrMgr') OR emp_id = my_emp_id() OR emp_id IS NULL);

-- ═══════════════════════════════════════════════════════════════
-- End of 04_functions_triggers.sql · Next: 05_migration.sql
-- ═══════════════════════════════════════════════════════════════
