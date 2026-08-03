-- ═══════════════════════════════════════════════════════════════
-- Synergy HR — Renewal Register (ทะเบียนต่ออายุสมาชิกภาพ/ใบอนุญาต/Subscription)
-- รันไฟล์นี้ใน Supabase Dashboard → SQL Editor (รันซ้ำได้ ปลอดภัย: IF NOT EXISTS ทั้งหมด)
-- ต้องรันหลัง v2 schema (ต้องมีตาราง employees + ฟังก์ชัน auth_role(), set_updated_at())
-- ═══════════════════════════════════════════════════════════════

-- ── 1. renewal_items — ทะเบียนกลาง: ทุกรายการที่ต้องต่ออายุ ──
CREATE TABLE IF NOT EXISTS public.renewal_items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,                                 -- ชื่อรายการ เช่น "สมาชิกสภาอุตสาหกรรม"
  category       text NOT NULL DEFAULT 'membership'
                 CHECK (category IN ('membership','license','vehicle','subscription','insurance','contract','domain','other')),
  provider       text,                                          -- หน่วยงาน/สมาคม/ผู้ให้บริการ
  member_no      text,                                          -- เลขสมาชิก/เลขที่ใบอนุญาต
  cycle          text NOT NULL DEFAULT 'yearly'
                 CHECK (cycle IN ('monthly','quarterly','yearly','custom')),
  cycle_months   smallint,                                      -- ใช้เมื่อ cycle = 'custom'
  next_due       date NOT NULL,                                 -- วันหมดอายุรอบปัจจุบัน
  cost           numeric(12,2),                                 -- ค่าใช้จ่ายต่อรอบ (บาท)
  owner_emp_id   text REFERENCES public.employees(id) ON DELETE SET NULL,  -- ผู้รับผิดชอบหลัก
  backup_emp_id  text REFERENCES public.employees(id) ON DELETE SET NULL,  -- ผู้รับผิดชอบสำรอง
  contact_info   text,                                          -- ช่องทางติดต่อ/ลิงก์ต่ออายุ
  notes          text,
  status         text NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active','paused','cancelled')),
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS renewal_items_due_idx    ON public.renewal_items (next_due);
CREATE INDEX IF NOT EXISTS renewal_items_owner_idx  ON public.renewal_items (owner_emp_id);
CREATE INDEX IF NOT EXISTS renewal_items_status_idx ON public.renewal_items (status);

-- ── 2. renewal_history — ประวัติการต่อแต่ละครั้ง (ใครต่อ เมื่อไหร่ จ่ายเท่าไหร่) ──
CREATE TABLE IF NOT EXISTS public.renewal_history (
  id            bigserial PRIMARY KEY,
  item_id       uuid NOT NULL REFERENCES public.renewal_items(id) ON DELETE CASCADE,
  renewed_on    date NOT NULL DEFAULT CURRENT_DATE,             -- วันที่ต่อ
  period_start  date,                                           -- รอบใหม่เริ่ม
  period_end    date,                                           -- รอบใหม่หมด
  amount        numeric(12,2),                                  -- จ่ายจริง
  renewed_by    text,                                           -- ชื่อ/รหัสพนักงานผู้ต่อ
  receipt_note  text,                                           -- เลขใบเสร็จ/หมายเหตุ
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS renewal_history_item_idx ON public.renewal_history (item_id, renewed_on DESC);

-- ── 3. updated_at trigger (ใช้ set_updated_at() เดิมของ v2) ──
DROP TRIGGER IF EXISTS renewal_items_updated ON public.renewal_items;
CREATE TRIGGER renewal_items_updated BEFORE UPDATE ON public.renewal_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── 4. RLS ──
ALTER TABLE public.renewal_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.renewal_history ENABLE ROW LEVEL SECURITY;

-- ทุกคนที่ login เห็นทะเบียนทั้งหมด (โปร่งใส — ทุกคนรู้ว่าใครดูแลอะไร)
DROP POLICY IF EXISTS "all_read" ON public.renewal_items;
CREATE POLICY "all_read" ON public.renewal_items FOR SELECT USING (auth.uid() IS NOT NULL);

-- HR/Admin เพิ่ม-แก้-ลบได้ทั้งหมด
DROP POLICY IF EXISTS "hr_write" ON public.renewal_items;
CREATE POLICY "hr_write" ON public.renewal_items FOR ALL
  USING (auth_role() IN ('admin','ceo','coceo','hrMgr'))
  WITH CHECK (auth_role() IN ('admin','ceo','coceo','hrMgr'));

-- ผู้รับผิดชอบ (หลัก/สำรอง) แก้ไขรายการของตัวเองได้ (เช่น กดบันทึกว่าต่อแล้ว)
DROP POLICY IF EXISTS "owner_update" ON public.renewal_items;
CREATE POLICY "owner_update" ON public.renewal_items FOR UPDATE
  USING (owner_emp_id = my_emp_id() OR backup_emp_id = my_emp_id())
  WITH CHECK (owner_emp_id = my_emp_id() OR backup_emp_id = my_emp_id());

DROP POLICY IF EXISTS "all_read" ON public.renewal_history;
CREATE POLICY "all_read" ON public.renewal_history FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "hr_write" ON public.renewal_history;
CREATE POLICY "hr_write" ON public.renewal_history FOR ALL
  USING (auth_role() IN ('admin','ceo','coceo','hrMgr'))
  WITH CHECK (auth_role() IN ('admin','ceo','coceo','hrMgr'));

-- ผู้รับผิดชอบบันทึกประวัติการต่อของรายการตัวเองได้
DROP POLICY IF EXISTS "owner_insert" ON public.renewal_history;
CREATE POLICY "owner_insert" ON public.renewal_history FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.renewal_items i
    WHERE i.id = item_id AND (i.owner_emp_id = my_emp_id() OR i.backup_emp_id = my_emp_id())
  ));

-- ── 5. View สำหรับระบบแจ้งเตือน — รายการ active ที่จะหมดภายใน 60 วัน (หรือเกินแล้ว) ──
CREATE OR REPLACE VIEW public.renewal_alerts WITH (security_invoker = true) AS
SELECT
  i.id, i.name, i.category, i.provider, i.member_no, i.cycle, i.next_due, i.cost,
  (i.next_due - CURRENT_DATE)                    AS days_left,
  i.owner_emp_id,  eo.name AS owner_name,  eo.email AS owner_email,
  i.backup_emp_id, eb.name AS backup_name, eb.email AS backup_email
FROM public.renewal_items i
LEFT JOIN public.employees eo ON eo.id = i.owner_emp_id
LEFT JOIN public.employees eb ON eb.id = i.backup_emp_id
WHERE i.status = 'active' AND i.next_due <= CURRENT_DATE + 60
ORDER BY i.next_due;

-- ── เสร็จ ──
DO $$
BEGIN
  RAISE NOTICE '✅ Renewal Register พร้อมใช้งาน: renewal_items, renewal_history, view renewal_alerts';
END $$;
