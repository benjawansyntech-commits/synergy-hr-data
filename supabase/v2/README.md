# Synergy HR v2 — Supabase Schema Files

Full database schema for Synergy HR System v18+ · ~40 tables · 8 modules · Production-ready with RLS

## 📁 Files

| # | File | Tables | Purpose |
|---|---|---|---|
| 1 | `01_schema_core.sql` | 18 | Core + Profile Extension + Skills/Training |
| 2 | `02_schema_perf.sql` | 14 | Performance + Compensation |
| 3 | `03_schema_ops.sql` | 18 | HR Ops + PDPA + Docs |
| 4 | `04_functions_triggers.sql` | — | Helper functions + auto-triggers + RLS |
| 5 | `05_migration.sql` | — | Migrate from v1 JSONB → v2 normalized |

**Total: ~50 tables, ~300+ columns, full RLS coverage**

## 🚀 Installation Guide

### Step 1: Backup current database

```sql
-- Supabase Dashboard → Database → Backups → Create backup
-- หรือ pg_dump ก่อนรัน
```

### Step 2: Run schema files in order

ใน **Supabase Dashboard → SQL Editor**:

1. เปิดไฟล์ `01_schema_core.sql` → Copy ทั้งหมด → วางใน SQL Editor → **Run**
2. เปิดไฟล์ `02_schema_perf.sql` → Run
3. เปิดไฟล์ `03_schema_ops.sql` → Run
4. เปิดไฟล์ `04_functions_triggers.sql` → Run

### Step 3: Migrate from v1 (ถ้ามีข้อมูลเดิม)

⚠ **ขั้นตอนสำคัญ — backup ก่อน!**

```sql
-- รัน 05_migration.sql
-- จะอ่านจาก public.employees.data (JSONB เดิม)
-- แล้วเขียนเข้า tables ใหม่
-- safe to re-run (idempotent ด้วย ON CONFLICT)
```

### Step 4: Verify

```sql
SELECT table_name, (SELECT count(*) FROM information_schema.columns WHERE table_name = t.table_name) AS col_count
FROM information_schema.tables t WHERE table_schema = 'public' ORDER BY table_name;

-- Spot check
SELECT count(*) FROM public.employees;
SELECT count(*) FROM public.employee_skills;
SELECT count(*) FROM public.kpi_sheets;
SELECT count(*) FROM public.audit_log;
```

### Step 5: Update app code

หลัง migrate เสร็จ — update `src/supabase.js` ให้ query จาก tables ใหม่แทน JSONB:

```js
// ก่อน
const { data } = await supabase.from('employees').select('id, data');
const skills = data[0].data.hs;

// หลัง
const { data: emp } = await supabase.from('employees').select('*').eq('id', empId).single();
const { data: skills } = await supabase
  .from('employee_skills')
  .select('*')
  .eq('emp_id', empId)
  .eq('skill_type', 'hard');
```

### Step 6: Drop legacy column (หลังทดสอบครบ)

```sql
ALTER TABLE public.employees DROP COLUMN data;
```

## 🔒 PDPA Encryption

ฟิลด์ที่ลงท้ายด้วย `_enc` คือ **encrypted columns** — แอพต้องเข้ารหัสก่อนเขียน

แนะนำใช้ **pgsodium** (Supabase รองรับ native):

```sql
-- ติดตั้ง
CREATE EXTENSION IF NOT EXISTS pgsodium;

-- สร้าง encryption key
SELECT pgsodium.create_key(name := 'employee_pii');

-- ใช้
INSERT INTO public.employees (..., id_card_enc, ...) VALUES
  (..., encode(pgsodium.crypto_aead_det_encrypt(
    'ID12345'::bytea,
    'context'::bytea,
    (SELECT id FROM pgsodium.valid_key WHERE name = 'employee_pii')
  ), 'base64'), ...);
```

## 📊 Module Summary

```
🏢 Core (7)               → companies · departments · BU · positions · employees · profiles · bu_allocations
👤 Profile Ext (6)        → education · experience · certs · languages · licenses · family
📚 Skills+Training (5)    → skills · sessions · registrations · attendance · evaluations
📊 Performance+Dev (8)    → kpi_sheets · kpi_entries · kpi_monthly · rubric · appraisals · idp · ai · promotions
💰 Compensation (6)       → current · history · payslips · bonuses · incentives · pay_info
📅 HR Operations (7)      → leaves · balances · time · ot · offsite · shifts · doc_requests
🔒 PDPA (4)               → discipline · audit_log · pending_changes · pdpa_consent
📁 Docs+Off-board (7)     → documents · doc_library · resignations · onboarding · surveys · engagement · activities
```

## 🎯 Key Design Decisions

1. **Hybrid Schema** — Core columns indexed, flexible attrs as JSONB
2. **Generated Columns** — `generation` (auto from dob), `has_gap` (skills), `total` (incentive sum)
3. **PDPA-aware** — `_enc` suffix marks encrypted fields, RLS strict on `discipline_records`
4. **Auto-update triggers** — `updated_at` auto-set on every UPDATE
5. **Audit trail** — INSERT/UPDATE/DELETE auto-logged on PDPA-sensitive tables
6. **Auto-recalc** — KPI overall score recomputed when entries change
7. **Soft references** — `mgr_id` references self (recursive hierarchy)
8. **Multi-tenancy ready** — `company_code` allows splitting data per company

## 🔍 RLS Cheat Sheet

| Role | Employees | KPI | Salary | Discipline | Audit Log |
|---|---|---|---|---|---|
| `admin`/`ceo`/`coceo`/`hrMgr` | ALL | ALL | ALL | ALL | R/O |
| `cmo`/`cto` | Dept | Dept | Dept | ALL | — |
| `manager`/`asstMgr` | Team | Team | — | — | — |
| `officer` | Self | Self | Self | — | — |

## 🧪 Testing

```sql
-- Login as different role and test
SELECT auth_role();
SELECT my_emp_id();
SELECT can_view_employee('SYN-001');
SELECT can_view_salary();

-- Scenario: Officer views own KPI
SET role authenticated;
SET request.jwt.claim.sub = '<officer-user-uuid>';
SELECT * FROM kpi_sheets;  -- should only see own

-- Scenario: Manager views team
SET request.jwt.claim.sub = '<manager-user-uuid>';
SELECT * FROM employees;   -- should see team + dept

-- Reset
RESET role;
```

## 📈 Performance Tips

- **Index covers**: ec, dept_id, mgr_id, status, level, generation, start_date — already indexed
- **Full-text search**: `name_search_idx` (gin tsvector) สำหรับ search ชื่อพนักงาน
- **JSONB queries**: `profile_extra->>'mbti'` — เพิ่ม index ถ้าใช้บ่อย: `CREATE INDEX ... ON employees ((profile_extra->>'mbti'))`
- **Pagination**: ใช้ `cursor` แทน `offset` สำหรับ table ใหญ่
- **Batch update**: ใช้ `bulkSaveEmployees` แบบเดิม แต่ split table → ไม่ timeout

## 🛡 Rollback Plan

ถ้ามีปัญหาหลัง migrate:

```sql
-- 1. ลบ tables ใหม่ทั้งหมด
DROP TABLE IF EXISTS public.kpi_sheets CASCADE;
DROP TABLE IF EXISTS public.kpi_entries CASCADE;
-- ... (สำหรับทุก table ใหม่)

-- 2. คืน data จาก backup
-- Supabase Dashboard → Database → Backups → Restore

-- 3. data JSONB column ยังอยู่ครบ — app ทำงานเหมือนเดิม
```

## 📞 Support

- **Docs**: Supabase docs → https://supabase.com/docs
- **pgsodium**: https://github.com/michelp/pgsodium
- **PostgreSQL**: https://www.postgresql.org/docs

---

**Version**: v2.0
**Generated**: 2026-05-29
**Compatible with**: Synergy HR v18+
**Schema files**: 5 files · ~50 tables · ~1500 lines SQL
