# Synergy HRIS — Handoff Document
**Last updated:** 2026-05-15 · v14 (post-Phase C complete)

> **For new Claude instance / new account:**
> Read this file FIRST before doing anything. It contains the complete state of the project and all design decisions.

---

## 🎯 Project Overview

**Synergy Employee Database v14** — A full-featured HRIS for Synergy Group (SYNTECH/SYNHUB/KUSTO).
- Single-file React SPA in `src/App.jsx` (~18,000 lines)
- Thai UI (Sarabun font), bilingual labels
- Standalone HTML deployable as `Synergy-Employee-DB.html` (~1.4 MB after optimization)
- Optional Supabase backend (configured in `src/supabaseConfig.js`)

**Owner:** Tum (pattharapon.thiemtad@mail.kmutt.ac.th)
**Owner skill:** Non-developer — prefer one-click flows over terminal commands.
**Owner language:** Thai UI preferred. Bilingual explanations OK.

---

## 📁 Files in this folder

| File | Purpose |
|---|---|
| `Synergy-Employee-DB.html` | **The built standalone app** (open with Chrome/Edge) |
| `app.appbundle.js` | esbuild output (bundle) |
| `src/App.jsx` | Main app (~18,000 lines, do not split) |
| `src/main.jsx` | React mount point |
| `src/supabase.js` | Supabase data layer |
| `src/supabaseConfig.js` | Supabase URL + anon key |
| `src/letterheadImages.js` | Base64 PNG letterheads (SYNTECH/SYNHUB/KUSTO) |
| `build_optimized.py` | Build script (this file's companion) |
| `CLAUDE.md` | Quick reference for AI assistants |
| `HANDOFF.md` | **This file** — full project context |
| `supabase/schema.sql` | Database schema (RLS policies) |
| `supabase/seed-users.sql` | Demo users |

---

## 🚀 How to Build

```bash
# 1. Install deps (first time only, per machine)
cd C:\synergy-app
npm install

# 2. Bundle (after editing App.jsx)
npx esbuild src/main.jsx ^
  --bundle --format=iife --global-name=SynergyModule ^
  --loader:.jsx=jsx --jsx=transform ^
  --jsx-factory=React.createElement --jsx-fragment=React.Fragment ^
  --external:react --external:react-dom --external:xlsx ^
  --external:@supabase/supabase-js ^
  --minify --outfile=app.appbundle.js

# 3. Generate HTML
python3 build_optimized.py

# Output: Synergy-Employee-DB.html — open directly in browser
```

---

## 📊 Feature Matrix

### Phase A — Forms & Imports
- ✅ 8 Form Templates with company letterhead (SYNTECH/SYNHUB/KUSTO):
  - 📈 Salary Increase Letter
  - 💰 Bonus Letter
  - ✈️ ขออนุมัติปฏิบัติงานนอกพื้นที่ (Off-site Work)
  - 📋 FM 06 — แบบประเมินทดลองงาน (ระดับ 5+)
  - 📋 FM 07 — แบบประเมินทดลองงาน (ระดับ 1-4)
  - 👥 FM 12 — ใบขอกำลังคน (Manpower Requisition)
  - ⚠️ FM 17 — หนังสือลงโทษทางวินัย (Disciplinary)
  - 🎓 FM 19 — แบบฟอร์มปฐมนิเทศ (Orientation)
- ✅ KPI Bulk Excel Import (HR Strategic Dashboard)
- ✅ Employee Excel Import/Export (with date parsing for JS Date string format)

### Phase B — Talent Development
- ✅ AI Adoption Ranking (5 levels: Aware → Beginner → Practitioner → Advanced → Expert)
  - Profile tab "🤖 AI" with 10-question assessment
  - Manager assesses → HR reviews/approves
  - Dashboard view "🤖 AI Ranking" with leaderboard + dept stats
- ✅ IDP (Individual Development Plan)
  - Profile tab "📈 IDP" with 5 sections
  - 70-20-10 model (On-job / Mentor / Course)
  - Quarterly check-ins, year cycles, manager creates → employee acknowledges
- ✅ Performance Appraisal
  - Profile tab "📊 Appraisal" with 4-stage workflow
  - Self → Manager → CEO calibrate → Employee ack
  - Weighted: KPI 60% + POSSIBLE 25% + Achievements 15%
  - Auto-recommendations: salary +%, bonus months, promotion eligibility
  - Quarterly cycles

### Phase C — Strategic HR
- ✅ Succession Planning ("🪜 Succession" menu)
  - Critical roles + 3-tier successors (Ready Now / 1-2 yrs / 3-5 yrs)
  - Risk dashboard, auto-import from Org Chart
- ✅ Disciplinary Records (Profile tab "⚠️ Discipline")
  - Auto-expire 1 year
  - Link to FM 17 form generator (one-click print)
- ✅ Recruitment ATS ("👥 Recruitment" menu) with 3 sub-tabs:
  - 📋 Pipeline (Kanban: Applied/Screen/Interview/Offer/Hired)
  - 🤖 AI Resume Screening (migrated from Vercel app — full Claude API integration)
  - ⚙️ Settings (API key, weights, thresholds, default prompt)
  - Features: PDF upload, JD quality check, candidate comparison, Excel export
  - Convert hired candidate → Employee record (one-click)
  - Import JSON from Vercel app backup

### Cross-cutting
- ✅ Dashboard Notifications (home tab) for pending IDP/Appraisal/Discipline
- ✅ Form ↔ Data integration (1-click pre-fill: FM 06/07 from Appraisal, FM 12 from Recruitment, FM 17 from Discipline, FM 19 from Onboarding)
- ✅ RBAC (9 roles): admin, ceo, hrMgr, faMgr, hrStaff, deptMgr, supervisor, employee, auditor
- ✅ Mobile responsive (≤ 768px)
- ✅ Print-friendly (`@media print` hides buttons)
- ✅ Bundle size optimized via CDN externals (1.4 MB)

---

## 🏗️ Architecture Notes

### State Management
All state lives in `App()` function via React hooks:
- `emps[]` — main employee data (saved to localStorage `synergy-emp-v3` + Supabase)
- `successionPlans[]` — critical roles with successors
- `recruitmentOpenings[]` — job openings with candidates
- `aiScreeningSettings` — API key, weights, thresholds, prompt template
- Plus ~40 UI state hooks (filters, modals, current tab, etc.)

### Data Persistence
1. **localStorage** — Always (autosave 5s debounce). Key: `synergy-emp-v3`.
2. **Supabase** — Optional. Configured via:
   - `window.SUPABASE_URL` / `window.SUPABASE_ANON_KEY` in HTML
   - Or `src/supabaseConfig.js` (Vite env vars first, hardcoded fallback)

### Routing
No router. Single-page with state-based view switching:
- `view`: "main" | "execDashboard" | "talentTier" | "aiRanking" | "succession" | "recruitment" | "forms" | "orgChart" | "compDash" | "hrStrategic" | "daily" | "surveyAnalytics" | "resignations" | "approvals" | "payrollBO"
- `tab` (within main): "home" | "info" | "resume" | "skill" | "train" | "comp" | "payroll" | "kpi" | "incentive" | "career" | "er" | "engage" | "aiAdopt" | "idp" | "appraisal" | "discipline" | "survey" | "leave" | "docs" | "onboard" | "files" | "assets" | "hist" | "summary"

### Code Style
- Uses `var` and function expressions (older-style JS) — preserve when editing
- Inline `style={{...}}` only, no CSS files
- Colors from `C` palette constant (line ~5)
- Font: `ff = "'Sarabun','Noto Sans Thai',sans-serif"`

---

## 🎨 Key Constants & Where to Find Them

| Constant | Line | Purpose |
|---|---|---|
| `C` | 5 | Color palette (20+ tokens) |
| `ff` | 26 | Font family string |
| `SLV` | 27 | Skill level labels (0-5) |
| `POS` | 29 | POSSIBLE culture pillars (10) |
| `TABS` | 57 | Profile tabs (23 tabs) |
| `ROLES` | 95 | 9-role RBAC config |
| `USERS` | ~131 | Demo logins |
| `AI_LEVELS` | ~480 | AI Adoption 5-level framework |
| `AI_QUESTIONS` | ~510 | 10 assessment questions |
| `AI_TOOLS` | ~538 | List of common AI tools |
| `DEPT_ORDER_STANDARD` | ~14917 | Org chart dept ordering |
| `DEPT_OVERRIDE_BY_NICK` | ~14955 | Per-employee dept override (e.g., Areejit/Tanpitcha → INCUBATION) |

---

## ⚠️ Known Issues / Quirks

1. **Bundle approach**: We use CDN externals (React/XLSX/Supabase from CDN). If user is offline-first, switch to inline bundle by removing `--external:*` flags.

2. **PDF upload in AI Resume Screening**: Loads pdf.js dynamically from CDN on first use. Won't work offline.

3. **Vercel app migration**: Resume Screening was previously at https://synergy-hr-screening.vercel.app — all features migrated to HRIS Recruitment tab. Vercel app can be retired. Backup JSON from Vercel can be imported via Settings → Import.

4. **PG row alignment**: All cards in same PG row share Y baseline. Don't break this.

5. **Tier system uses `tk` field**: When Performance Appraisal finalizes, it updates `tk` and pushes to `kH[]`. This feeds back into Talent Tier scoring.

6. **Letterhead images**: Base64 PNG in `letterheadImages.js` (~244 KB). Don't re-encode unless replacing with new template.

7. **Org Chart line drawing**: Uses SVG overlay. Updated via refs (`orgCardRefs`). Don't break the manager-subordinate relationship array `SYNHUB_STRUCT` near line 15280.

---

## 🔐 Demo Logins

| Username | Password | Role |
|---|---|---|
| admin | admin | System Admin |
| ceo | ceo | CEO |
| hrmgr | hrmgr | HR Manager |
| famgr | famgr | F&A Manager |
| hrstaff | hrstaff | HR Staff |
| deptmgr | deptmgr | Department Manager |
| supervisor | supervisor | Supervisor |
| employee | employee | Employee (Self) |
| auditor | auditor | Auditor (Read-only) |

---

## 🐛 Most Recent Bug Fixes

1. **Areejit/Tanpitcha in wrong column** (SYNHUB Org Chart) — Fixed by adding `DEPT_OVERRIDE_BY_NICK` and `INCUBATION_POS_KEYWORDS` matching. See line ~14955 in App.jsx.

2. **SynergyModule not found** error after CDN externals migration — Fixed by removing redundant mount call in build_optimized.py (main.jsx mounts itself).

3. **FM 19 overflowing 1 page** — Fixed by reducing font sizes (8pt), tightening padding, lowering bodyTop/Bottom.

4. **Date import failing** (JS Date string format from Excel) — `parseExcelDate()` now handles "Tue Jul 08 2008 23:59:56 GMT+0700 (Indochina Time)" format via `Date.parse()` fallback.

---

## 📋 Continuing Development — Checklist for new Claude

When the new Claude/agent picks up this project:

1. **Read this HANDOFF.md** completely
2. **Read CLAUDE.md** for quick architecture reference
3. **Open `src/App.jsx`** and grep for any feature being modified
4. **Always preserve `var` style** and avoid ES6 arrow refactoring
5. **Before adding new fields to employee object**, add to:
   - Migration logic (~line 2552)
   - `excelRowToEmp` init (~line 1190)
   - `addEmp` blank init (~line 3060)
6. **After ANY edit to App.jsx**, rebuild HTML:
   ```bash
   cd C:\synergy-app
   npx esbuild src/main.jsx --bundle --format=iife --global-name=SynergyModule --loader:.jsx=jsx --jsx=transform --jsx-factory=React.createElement --jsx-fragment=React.Fragment --external:react --external:react-dom --external:xlsx --external:@supabase/supabase-js --minify --outfile=app.appbundle.js
   python3 build_optimized.py
   ```
7. **Test in browser** with Ctrl+F5 (force reload)
8. **Remind Tum to deploy** by dragging the deploy folder to Netlify (https://app.netlify.com)

---

## 🌐 Deployment

**Current deployment:** Netlify (drag-and-drop)
- Project: `majestic-tanuki-63af79.netlify.app`
- Deploy method: Drag `index.html` into Deploys page
- Auto-publish: Yes (after each manual upload)

**To deploy after editing:**
1. Rebuild HTML (see above)
2. Rename to `index.html` (or put in folder)
3. Go to https://app.netlify.com → site → Deploys
4. Scroll to bottom → drag file/folder into the drag-drop zone
5. Wait ~30 seconds for deploy

---

## 💡 Tips for New Claude Instance

- **User Tum's communication style:** Brief Thai messages with screenshots. Sometimes terse — clarify if ambiguous.
- **User's pain points:** Repeated rebuilds frustrate (each requires Ctrl+F5 reload). Try to batch changes.
- **Workflow:** Show mockup first (using SVG/HTML widget) → user approves → then implement.
- **Don't reference Vercel app for new screening features.** It's been migrated and is being retired.
- **Bundle size matters:** Keep under 1.5 MB. If adding new heavy libs, use CDN externals.
- **Tum prefers polished UX over architectural perfection.** Working code > beautiful code.

---

## 📚 External Resources

- React 18.3 docs: https://react.dev
- Supabase docs: https://supabase.com/docs
- Anthropic Claude API: https://docs.claude.com
- SheetJS (xlsx): https://docs.sheetjs.com
- esbuild: https://esbuild.github.io
- Netlify drag-drop: https://app.netlify.com

---

**End of Handoff Document.** Good luck to the new agent! 🚀
