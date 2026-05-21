# Synergy HRIS — Recent Changes Log

## 2026-05-15 — Major release: Phase A+B+C complete

### Phase A — Forms & Imports
- ✅ Salary Increase Letter template
- ✅ Bonus Letter template
- ✅ Off-site Work Approval form
- ✅ FM 06 (Probation eval ระดับ 5+)
- ✅ FM 07 (Probation eval ระดับ 1-4)
- ✅ FM 12 (Manpower Requisition)
- ✅ FM 17 (Disciplinary Letter)
- ✅ FM 19 (Orientation form)
- ✅ Date Picker + CEO Signer Quick-pick widgets
- ✅ Original PNG letterheads embedded (244 KB base64)
- ✅ Form scaling: all 8 forms fit 1 A4 page each
- ✅ KPI Excel Bulk Import (template download + parser)
- ✅ Fixed `parseExcelDate()` to handle JavaScript Date string format

### Phase B — Talent Development
- ✅ AI Adoption Ranking System (5 levels)
  - Profile tab "🤖 AI" with 10-question rubric
  - Manager assesses → HR review/approve workflow
  - Dashboard with leaderboard, distribution chart, dept stats
  - HR approval queue
- ✅ Individual Development Plan (IDP)
  - 5 sections: Career Aspirations / Skill Gap / Goals / Reviews / Resources
  - 70-20-10 model (On-job/Mentor/Course)
  - Multi-year cycles (FY 2026 Q1-Q4 etc.)
  - Manager creates → Employee acknowledges
- ✅ Performance Appraisal
  - 4-stage workflow: Self → Manager → CEO Calibrate → Employee Ack
  - Weighted scoring: KPI 60% + POSSIBLE 25% + Achievements 15%
  - Quarterly cycles
  - Auto-recommendations: salary +%, bonus months, promotion eligibility
  - Auto-updates `tk` field and pushes to `kH[]` history

### Phase C — Strategic HR
- ✅ Succession Planning view
  - Critical roles with 3-tier successors (Ready Now / 1-2 yrs / 3-5 yrs)
  - Risk dashboard (positions without successors)
  - Auto-import from Org Chart (Manager/Director/Lead keywords)
- ✅ Disciplinary Records (per-employee tab)
  - 4 types: verbal/written/suspend/terminate
  - Auto-expire 1 year (except terminate)
  - One-click link to FM 17 form generator
- ✅ Recruitment & ATS
  - Sub-tab: Pipeline (Kanban 5 stages)
  - Sub-tab: AI Resume Screening (migrated from Vercel)
  - Sub-tab: Settings (API key, weights, thresholds, prompt)
  - Convert candidate → employee (one-click hire)
  - Import JSON from Vercel app backup
  - Compare candidates side-by-side (up to 4)
  - Export Excel
  - JD Quality Check by AI
  - PDF Upload + parsing (pdf.js from CDN)
  - Additional documents field

### Cross-cutting
- ✅ Dashboard notifications for pending items
- ✅ Form ↔ Data integration:
  - Appraisal tab → Print FM 06/07 with score pre-fill
  - Recruitment opening → Print FM 12 with JD pre-fill
  - Discipline tab → Print FM 17 with violation pre-fill
  - Onboarding tab → Print FM 19 with checklist pre-tick
- ✅ Bundle optimization: 3.0 MB → 1.4 MB (CDN externals)
- ✅ Mobile responsive (@media ≤ 768px)
- ✅ Print mode (@media print)

### Bug fixes
- Fixed `parseExcelDate()` for JS Date string format
- Fixed FM 19 overflowing 1 page (compact font/padding)
- Fixed "SynergyModule not found" error after CDN externals migration
- Fixed Areejit/Tanpitcha appearing in wrong org chart column
- Added `DEPT_OVERRIDE_BY_NICK` + `INCUBATION_POS_KEYWORDS` for special cases
- Employee role now has access to IDP + Appraisal tabs (for acknowledgment)

---

## Earlier highlights (pre-Phase A)

- Org Chart with cross-dept lines
- 9-Box Talent Tier System
- POSSIBLE Culture Editor
- INCUBATION dept category
- Executive Dashboard with Manpower Demographics + radar chart
- Supabase integration
- 9-role RBAC

---

## Roadmap (not yet started)

- Multi-language support (TH/EN toggle)
- Calendar integration (leave conflicts)
- Real-time collaboration (Supabase Realtime channels)
- Mobile app (React Native or PWA)
- API integrations (Slack notifications, email templates)
