# CLAUDE.md — Synergy Employee DB v18 (Phase A+B+C complete)

A guide for Claude (or any AI coding assistant) to help Tum adjust this website.

> **⚠️ For new Claude instance / new account: read `HANDOFF.md` first for complete context.**

---

## Quick Architecture

- **Single React file:** `src/App.jsx` (~18,000 lines, all features inline)
- **Standalone HTML:** `Synergy-Employee-DB.html` (~1.4 MB after CDN-externals optimization)
- **Build:** esbuild + custom Python script `build_optimized.py`
- **Persistence:** localStorage (`synergy-emp-v3`) + optional Supabase. Data layer (`src/supabase.js`) now targets the **v2 normalized schema** (~50 tables) instead of the old JSONB `data` column; it maps v2 rows back to the legacy emp shape so `App.jsx` needs no changes.
- **UI:** Thai (Sarabun font), 9-role RBAC, mobile responsive
- **Owner:** Tum (non-developer) — prefer one-click flows over terminal

---

## How to Run

### Option A — Standalone HTML (preferred)
Double-click `Synergy-Employee-DB.html` → opens in browser. Needs internet (CDN libs).

### Option B — Vite dev server
```
cd C:\synergy-app
npm install        # first time only
npm run dev        # opens http://localhost:5173
```

### Rebuild standalone HTML after editing App.jsx
```bash
npx esbuild src/main.jsx ^
  --bundle --format=iife --global-name=SynergyModule ^
  --loader:.jsx=jsx --jsx=transform ^
  --jsx-factory=React.createElement --jsx-fragment=React.Fragment ^
  --external:react --external:react-dom --external:xlsx ^
  --external:@supabase/supabase-js ^
  --minify --outfile=app.appbundle.js

python3 build_optimized.py
```

---

## File Structure

> **Root is kept clean — only essentials live here.** One-time scripts, demos, docs,
> reference material, and backups were moved into dedicated folders (see "Project folders" below).

```
C:\synergy-app\
├── Synergy-Employee-DB.html     ← standalone build (open this)
├── Synergy-Document-Generator.html ← standalone Document Generator build
├── app.appbundle.js             ← esbuild output (intermediate)
├── build_optimized.py           ← Python build script
├── CLAUDE.md                    ← this file
├── README.md                    ← entry doc
├── package.json                 ← deps: react, react-dom, xlsx, @supabase/supabase-js
├── vite.config.js
├── index.html                   ← dev server entry
│
│   ── Project folders (organized 2026-05-31) ──
├── _archive/                    ← one-time build/migration scripts (insert_*, parse_*, phase_*, pdpa_*) — done their job
├── design-mockups/              ← standalone HTML design previews & demos (not the live app)
├── tools/                       ← double-click .bat helpers (SAVE_CHECKPOINT, ROLLBACK, OPEN_INCOGNITO, ...) — paths fixed to run from root
├── reference/                   ← source docs (Competency Framework, RBAC matrices, IDP demo)
├── backups/                     ← App.jsx.* backups + stale build artifacts + vite temp junk
├── docs/                        ← secondary docs (HANDOFF.md, CHANGELOG.md, Supabase_Database_Diagram.html ER diagram, ...)
│
├── supabase/
│   ├── schema.sql               ← v1 Postgres tables + RLS (legacy, JSONB-based)
│   ├── seed-users.sql           ← demo profiles
│   └── v2/                      ← v2 NORMALIZED schema (~50 tables) — see v2/README.md
│       ├── 00_check_status.sql        ← inspect current DB state
│       ├── 00b_ensure_lookups.sql     ← seed lookup/reference tables
│       ├── 00c_ensure_ext_tables.sql  ← ensure extension tables exist
│       ├── 00d_helpers.sql            ← helper functions (auth_role, my_emp_id, ...)
│       ├── 01_schema_core.sql         ← core + profile ext + skills/training (18 tables)
│       ├── 01b_alter_existing.sql     ← alter existing tables to v2 shape
│       ├── 01c_fix_constraints.sql    ← constraint fixes
│       ├── 02_schema_perf.sql         ← performance + compensation (14 tables)
│       ├── 03_schema_ops.sql          ← HR ops + PDPA + docs (18 tables)
│       ├── 03b_alter_audit_log.sql    ← audit_log alterations
│       ├── 04_functions_triggers.sql  ← functions + triggers + RLS policies
│       ├── 05_migration.sql           ← migrate v1 JSONB → v2 normalized
│       ├── 05b_migration_v2.sql       ← migration revision
│       ├── 05c_migration_safe.sql     ← idempotent / safe-to-rerun migration
│       └── README.md                  ← full install + migration + RLS guide
├── src/
│   ├── main.jsx                 ← mounts <App />
│   ├── App.jsx                  ← THE ENTIRE APP — single file
│   ├── supabase.js              ← data layer (v2 normalized; maps v2 rows ↔ legacy emp shape)
│   ├── supabaseConfig.js        ← URL + key (with Vite env var fallback)
│   └── letterheadImages.js      ← base64 PNG letterheads
└── netlify-deploy/
    └── index.html               ← copy for Netlify drag-drop
```

---

## Feature Map (Phase A+B+C complete)

### Tabs in Employee Profile (23 tabs)
- home, info, resume, skill, train
- comp (salary), payroll, kpi, incentive, career
- er (Relations), engage (Engagement)
- **aiAdopt (AI Adoption)** — new
- **idp (IDP)** — new
- **appraisal (Performance Appraisal)** — new
- **discipline (Disciplinary Records)** — new (HR/admin/managers only)
- survey, leave, docs, onboard, files, assets, hist, summary

### Top-level Views
- main (profile detail), execDashboard, surveyAnalytics
- compDash, hrStrategic, talentTier
- **aiRanking** (AI Adoption ranking dashboard)
- **succession** (Succession Planning)
- **recruitment** (ATS + AI Resume Screening)
- forms (Document Generator), orgChart, daily, approvals, payrollBO

### Form Templates (8 in Forms view)
1. 📈 Salary Increase Letter
2. 💰 Bonus Letter
3. ✈️ ขออนุมัติปฏิบัติงานนอกพื้นที่
4. 📋 FM 06 — แบบประเมินทดลองงาน (ระดับ 5+)
5. 📋 FM 07 — แบบประเมินทดลองงาน (ระดับ 1-4)
6. 👥 FM 12 — ใบขอกำลังคน
7. ⚠️ FM 17 — หนังสือลงโทษทางวินัย
8. 🎓 FM 19 — แบบฟอร์มปฐมนิเทศ

---

## Supabase v2 Schema (normalized)

The DB moved from a JSONB-heavy v1 (`employees.data` column) to a **normalized v2 schema** (~50 tables across 8 modules). This fixes the timeout issues seen in v1 and is PDPA-aware. Full details, install order, RLS cheat sheet, and rollback plan live in `supabase/v2/README.md`.

- **Install order:** run `00*` (status/lookups/ext/helpers) → `01*` (core) → `02` (perf) → `03*` (ops) → `04` (functions/triggers/RLS) → `05*` (migration). Prefer `05c_migration_safe.sql` (idempotent, safe to re-run).
- **8 modules:** Core (7) · Profile Ext (6) · Skills+Training (5) · Performance+Dev (8) · Compensation (6) · HR Ops (7) · PDPA (4) · Docs+Off-board (7).
- **PDPA:** columns ending `_enc` are encrypted (intended via pgsodium). RLS is strict on `discipline_records`; `audit_log` is read-only for admins.
- **App impact:** `src/supabase.js` maps v2 rows → legacy emp shape (`v2RowToEmp`), so `App.jsx` is unchanged. Don't refactor `App.jsx` to consume v2 tables directly without explicit approval.
- **Migration is non-destructive:** v1 `data` JSONB column stays until manually dropped (`05c` is safe to re-run). Always back up before running migrations.
- **ER diagram:** open `docs/Supabase_Database_Diagram.html` in a browser for a visual overview.

⚠️ The v2 RLS roles (`coceo`, `cmo`, `cto`, `manager`, `asstMgr`, `officer`, ...) differ from the app's 9 frontend RBAC roles — see `supabase/v2/README.md` RLS cheat sheet. Keep these in sync conceptually when adding roles.

---

## Common Edit Locations

All line numbers approximate — use Grep to find current locations.

### Colors / Theme
`const C = { ... }` at line ~5

### Fonts
`const ff = "'Sarabun','Noto Sans Thai',sans-serif"` at line ~26

### Tabs (add/remove/rename)
`const TABS = [...]` at line ~57

### Roles (RBAC)
`const ROLES = { admin, ceo, hrMgr, faMgr, hrStaff, deptMgr, supervisor, employee, auditor }` at line ~95

### Login users / demo passwords
`const USERS = [...]` at line ~131

### POSSIBLE values
`const POS = [...]` at line ~29

### AI Adoption Framework
- `var AI_LEVELS` at line ~480 (5 levels with name/color/desc)
- `var AI_QUESTIONS` at line ~510 (10 questions with 0-5 rubric)
- `var AI_TOOLS` at line ~538

### Org Chart Dept Order
`var DEPT_ORDER_STANDARD = [...]` at line ~14917
`var DEPT_OVERRIDE_BY_NICK = {...}` at line ~14955 (for special cases like Areejit→INCUBATION)

### Tab render functions
Search for `function T<TabName>(` in App.jsx:
- TInfo, TResume, TSkill, TTrain, TComp, TPayroll, TKpi, TIncentive, TCareer
- TER, TEngage, TSurvey, TLeave, TDocs, TOnboard, TFileVault, TSummary
- **TAiAdopt** (line ~7245)
- **TIdp** (line ~7510)
- **TAppraisal** (line ~8012)
- **TDiscipline** (line ~8400+)

---

## Editing Rules (preserve these)

1. **Preserve `var` + function expression style.** Don't refactor to ES2020 arrow functions.
2. **Single file `App.jsx`** — do not split.
3. **No new dependencies** without explicit approval.
4. **Thai UI labels** — keep Thai unless asked to change.
5. **Always rebuild HTML** after editing App.jsx — see build commands above.
6. **Use Grep before editing** — line numbers drift.
7. **RBAC**: when adding tab/feature, update `ROLES[x].tabs` for each role that should see it.
8. **Migrations**: when adding new array field to employee, add to:
   - Migration logic (~line 2552)
   - `excelRowToEmp` init (~line 1190)
   - `addEmp` blank init (~line 3060)
9. **Bundle externals**: keep React/ReactDOM/XLSX/Supabase external in esbuild for small bundle.

---

## Verification Checklist after edit

- [ ] `npx esbuild ...` succeeds with no syntax errors
- [ ] `python3 build_optimized.py` outputs `Synergy-Employee-DB.html` (~1.4 MB)
- [ ] Open HTML in Chrome → no console errors
- [ ] Login as `admin/admin` → verify new feature visible
- [ ] Login as `employee/employee` → verify RBAC works (only sees allowed tabs)
- [ ] If storage shape changed: open DevTools → Application → Local Storage → delete `synergy-emp-v3` → refresh to test fresh seed

---

## Owner Communication Style

- **Language:** Thai preferred, brief responses
- **Skill:** Non-developer — give finished files and one-click flows
- **Pain points:** Don't ask too many clarifying questions; show mockup first then ask approval
- **Currency:** All amounts THB
- **Dates:** Thai Buddhist Era (พ.ศ.) display via `thNow()` and `fmtDate()` helpers
