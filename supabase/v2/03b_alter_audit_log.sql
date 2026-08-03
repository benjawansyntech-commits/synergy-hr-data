-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Fix: ALTER audit_log table to add v2 columns
-- รันไฟล์นี้ ก่อน 03_schema_ops.sql (หรือก่อน 04_functions_triggers.sql)
-- ═══════════════════════════════════════════════════════════════

-- ── ตรวจสอบ schema audit_log ที่มีอยู่ ──
DO $$
DECLARE
  has_emp_id_col boolean;
  has_target_type_col boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'audit_log' AND column_name = 'emp_id'
  ) INTO has_emp_id_col;
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'audit_log' AND column_name = 'target_type'
  ) INTO has_target_type_col;

  IF has_emp_id_col AND NOT has_target_type_col THEN
    RAISE NOTICE '✅ ตรวจพบ v1 audit_log (มี emp_id, ไม่มี target_type) — จะ ALTER';
  ELSIF has_target_type_col THEN
    RAISE NOTICE '✓ audit_log มี target_type อยู่แล้ว — เป็น v2 schema';
  ELSE
    RAISE NOTICE '⚠ audit_log ยังไม่มี — จะถูกสร้างใน 03_schema_ops.sql';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════
-- 1. ALTER audit_log — เติม v2 columns
-- ═══════════════════════════════════════════════════════════════
ALTER TABLE IF EXISTS public.audit_log
  ADD COLUMN IF NOT EXISTS user_name    text,
  ADD COLUMN IF NOT EXISTS target_type  text,
  ADD COLUMN IF NOT EXISTS target_id    text,
  ADD COLUMN IF NOT EXISTS target_name  text,
  ADD COLUMN IF NOT EXISTS details      text,
  ADD COLUMN IF NOT EXISTS before_data  jsonb,
  ADD COLUMN IF NOT EXISTS after_data   jsonb,
  ADD COLUMN IF NOT EXISTS ip_address   inet,
  ADD COLUMN IF NOT EXISTS user_agent   text;

-- ── 2. Backfill จาก v1 columns ──
-- v1: emp_id, changes
-- v2: target_type='employee', target_id=emp_id, before_data/after_data from changes
DO $$
DECLARE
  has_emp_id_col boolean;
  has_changes_col boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='audit_log' AND column_name='emp_id'
  ) INTO has_emp_id_col;
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='audit_log' AND column_name='changes'
  ) INTO has_changes_col;

  IF has_emp_id_col THEN
    EXECUTE 'UPDATE public.audit_log SET
      target_type = COALESCE(target_type, ''employee''),
      target_id   = COALESCE(target_id, emp_id::text)
      WHERE emp_id IS NOT NULL';
    RAISE NOTICE '✓ Backfilled target_type/target_id from emp_id';
  END IF;

  IF has_changes_col THEN
    EXECUTE 'UPDATE public.audit_log SET
      after_data = COALESCE(after_data, changes)
      WHERE changes IS NOT NULL';
    RAISE NOTICE '✓ Backfilled after_data from changes';
  END IF;
END $$;

-- ── 3. เพิ่ม indexes ──
CREATE INDEX IF NOT EXISTS audit_user_idx   ON public.audit_log (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_target_idx ON public.audit_log (target_type, target_id);
CREATE INDEX IF NOT EXISTS audit_action_idx ON public.audit_log (action);
CREATE INDEX IF NOT EXISTS audit_date_idx   ON public.audit_log (created_at DESC);

-- ═══════════════════════════════════════════════════════════════
-- 4. รายงานผล
-- ═══════════════════════════════════════════════════════════════
DO $$
DECLARE
  total int;
  with_target int;
BEGIN
  SELECT count(*) INTO total FROM public.audit_log;
  SELECT count(*) INTO with_target FROM public.audit_log WHERE target_type IS NOT NULL;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '✅ ALTER audit_log เสร็จสิ้น:';
  RAISE NOTICE '   Total audit logs:    %', total;
  RAISE NOTICE '   With target_type:    %', with_target;
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '🎯 รัน 03_schema_ops.sql ต่อได้เลย';
END $$;
