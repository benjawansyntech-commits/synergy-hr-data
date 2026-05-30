# Synergy HR System — UX/UI Redesign Proposal v2

> **Brief**: ระบบ HR ข้อมูลเยอะมาก (24 views + 23 tabs) ต้องดูสบายตา · CI เขียว/ขาว · มีกิมมิคน่ารัก · creative แต่ professional
>
> **Status**: Reference document — ยังไม่ implement
> **Author**: Front-End Dev proposal
> **Date**: 29 พ.ค. 2569

---

## 1. Design Philosophy

### 1.1 หลักการ — "Calm Density"
ระบบ HR มีข้อมูลแน่นมาก (เงินเดือน · KPI · Training · 50+ tables) — ถ้าโชว์ทั้งหมดพร้อมกัน = overwhelm
**วิธีคิด:**
- **Progressive Disclosure** — แสดงเฉพาะที่จำเป็น, expand เมื่อต้องการ
- **Editorial Layout** — เหมือนนิตยสาร: hero → section → details (มี white space เยอะ)
- **Tabular Numerals** — ตัวเลขเรียงแนวเดียวกัน อ่านง่าย
- **Visual Hierarchy ชัด** — heading ใหญ่กว่า body 2x, label เล็กกว่า body 30%

### 1.2 Vibe Reference
ผสมจาก:
- **Linear.app** — clean SaaS, fast
- **Notion** — friendly, gentle
- **Apple Health** — data viz สวย, มี emoji
- **Synergy CI** — สีเขียวเข้ม, น่าเชื่อถือ
- **🍃 Botanical / Editorial** — กระดาษครีม, serif heading, ภาพถ่ายธรรมชาติ

---

## 2. Color System

### 2.1 Core Palette (CI Green)

| Token | HEX | Usage |
|---|---|---|
| `--g-deep` | `#1C5239` | Primary brand · CTA · serif heading |
| `--g` | `#2E7D52` | Active state · positive metric |
| `--g-soft` | `#E9F0EB` | Selected row · hover bg |
| `--sage` | `#7E9A87` | Secondary accent · neutral chip |
| `--sage-soft` | `#EDF1ED` | Card bg, alt zebra |
| `--gold` | `#A6884A` | Warning · attention chip |
| `--gold-soft` | `#F1EAD9` | Warning bg |

### 2.2 Neutrals (Cream Base)

| Token | HEX | Usage |
|---|---|---|
| `--bg` | `#F7F6F1` | Page bg (กระดาษครีม ไม่ขาวจ้า) |
| `--surface` | `#FFFFFF` | Card |
| `--surface-2` | `#F2F1EA` | Hover row, alt zebra |
| `--ink` | `#1E2A22` | Body text |
| `--ink-soft` | `#46554C` | Secondary text |
| `--muted` | `#6E7C73` | Meta, label |
| `--subtle` | `#9AA59E` | Disabled, hint |
| `--border` | `#E6E4DB` | Card border |
| `--border-2` | `#D8D6CC` | Table border (เข้มกว่าเล็กน้อย) |

### 2.3 Semantic (สำหรับ status)

| Token | HEX | Usage |
|---|---|---|
| `--red-soft` | `#FCE6DD` | Risk, error |
| `--red` | `#B53D2F` | Resignation risk |
| `--blue-soft` | `#DCE9F1` | Info |
| `--blue` | `#3C6E91` | Probation, training |
| `--violet-soft` | `#E6DEF1` | Premium tier |
| `--violet` | `#6A4B96` | C-Level, leadership |

---

## 3. Typography

### 3.1 Fonts
- **Body**: `"IBM Plex Sans Thai", system-ui, -apple-system, sans-serif`
  - น้ำหนัก 400 / 500 / 600 / 700
- **Heading (Serif)**: `"Trirong", Georgia, serif`
  - น้ำหนัก 400 / 500 / 600 — สำหรับ hero h1, ตัวเลขใหญ่ในการ์ด
- **Number**: `font-variant-numeric: tabular-nums` ทุกที่ที่มีตัวเลข

### 3.2 Scale
| Token | Size | Usage |
|---|---|---|
| `--t-eyebrow` | 11px / 2px letter | Section eyebrow |
| `--t-label` | 11.5px | Meta, sub-label |
| `--t-body-sm` | 12.5px | Compact body |
| `--t-body` | 14px | Default body |
| `--t-body-lg` | 15.5px | Emphasized body |
| `--t-h3` | 16-18px | Card title |
| `--t-h2` | 22px | Section title |
| `--t-h1` | 30px serif | Hero |
| `--t-display` | 42-56px serif | Big stat |

### 3.3 Rules
- หลีกเลี่ยง **bold** ใน body — ใช้ weight 500 แทน (semibold เกิน)
- Heading serif = Trirong (ดูเป็น editorial)
- Numbers ใช้ tabular เสมอ (อ่าน column ตรง)

---

## 4. Layout Patterns

### 4.1 Page Frame
```
┌─────────────────────────────────────────────┐
│ 3px gradient strip (g-deep → g → sage)     │  ← accent
├─────────────────────────────────────────────┤
│ TOP NAV  (64px, sticky)                     │
│ Logo · Tabs · Headcount · User chip         │
├─────────────────────────────────────────────┤
│ SUB TABS (47px, sticky under)               │
│ Overview · Profile · Dev · Comp · Ops...    │
├─────────────────────────────────────────────┤
│                                             │
│   SIDEBAR (262px)    │   MAIN (1fr)          │
│   ─ Quick views      │   Hero                │
│   ─ Add btn          │   KPIs                │
│   ─ Employee list    │   Charts              │
│                      │   Watchlist           │
└─────────────────────────────────────────────┘
```

### 4.2 Spacing Rhythm
- `gap` ระหว่าง section: **26px**
- `padding` card: **20-22px**
- `gap` ระหว่าง KPI cards: **16px**
- Border radius: **9-12px** (sharp pro, ไม่เด็ก)

---

## 5. Component Library

### 5.1 Card (พื้นฐาน)
```css
background: #FFF;
border: 1px solid var(--border);
border-radius: 12px;
padding: 20-22px;
box-shadow: 0 1px 2px rgba(28,82,57,.05);
transition: all .18s;

/* Hover */
box-shadow: 0 6px 22px rgba(28,82,57,.08);
border-color: var(--border-2);
```

### 5.2 KPI Card with Animal Mascot 🐇
**Concept**: progress bar มี emoji สัตว์น่ารัก เลื่อนตาม %

```
┌──────────────────────────────────┐
│ Training ภาคบังคับ          92% │  ← Trirong, g-deep
│ 53 จาก 58 คน เรียนจบ              │
│                                  │
│ ────────────🐇──────────────│    │  ← bar + emoji
│                              เป้า │
└──────────────────────────────────┘
```

**Animal mapping (โดย type ของ KPI):**
| KPI Type | Animal | Reasoning |
|---|---|---|
| Training / Learning | 🐇 (rabbit) | กระโดดเร็ว = ความก้าวหน้า |
| Recruitment | 🦊 (fox) | ฉลาด = หาคนเก่ง |
| Engagement | 🐨 (koala) | อบอุ่น = ผูกพัน |
| OKR / Goal | 🐢 (turtle) | ค่อยๆ ถึงเป้า |
| Safety | 🐸 (frog) | ไว้ใจ = ปลอดภัย |
| Retention | 🐶 (dog) | ซื่อสัตย์ = คงอยู่ |
| Performance | 🐯 (tiger) | ผลงานเด่น |
| AI Adoption | 🤖 (robot) | เกี่ยวกับ tech |
| Wellness | 🌿 (leaf) | สุขภาพ |

**Animation**:
- เลื่อน left % ใน 1.2s (cubic-bezier)
- Hover → bounce 1 ครั้ง (scale 1.2 → 1.0)
- ถ้า > 100% → 🎉 emoji เปลี่ยนเป็น 🏆

### 5.3 Editorial Hero
```
┌────────────────────────────────────────────┐
│ TRAINING DEVELOPMENT                       │  ← eyebrow 11px, 2px letter
│                                            │
│ พัฒนาบุคลากร Q2/2569       58  +3  92%   │  ← h1 serif 30px
│ ──────────────────────────  total new comp │  ← strip right-aligned
│ ภาพรวมการพัฒนาทักษะและการอบรม                    │
└────────────────────────────────────────────┘
```

### 5.4 Sidebar Quick Views (Filter Pills)
```
มุมมองด่วน
● วันเกิดเดือนนี้           1
● เสี่ยงลาออก               2
● พร้อมเลื่อนขั้น           3
● ใกล้เกษียณ                1
● Skill Gap                4
────────────────────────────
[Active 57] [ลาออก 1] [ทั้งหมด 58]
────────────────────────────
[+ เพิ่มพนักงาน]
```

### 5.5 Status Flags
ใช้ pill กลม ๆ มี dot นำหน้า:
```
●  เสี่ยงลาออก   (gold)
●  พร้อมเลื่อนขั้น (g-deep)
●  ใกล้เกษียณ   (sage)
●  Probation 60d (blue)
●  ⚠ วินัย       (red)
●  🌟 Talent     (violet)
```

### 5.6 Table (Watchlist Style)
- **Header**: 11px uppercase, letter-spacing .4px, muted color
- **Row height**: 54px (สบายตา)
- **Border**: เฉพาะระหว่างแถว, ใช้ `border-2`
- **Hover**: bg `surface-2` (cream เข้มเล็กน้อย)
- **Avatar**: 32px circle + initials Thai
- **Actions**: hover แสดง ⋯ menu

---

## 6. View-by-View Design (24 views)

### 6.1 🏠 Home Landing (`view: home`)
**ปัจจุบัน**: Card-based hub
**ใหม่**:
```
┌─────────────────────────────────────────┐
│ HERO (editorial)                        │
│  สวัสดีตอนเช้า คุณ Benjawan 👋          │
│  วันศุกร์ที่ 29 พ.ค. 69 · 09:42 น.      │
│                                         │
│ [📊 58 คน] [✅ 96.5%] [🎂 1] [⚠ 2]      │
├─────────────────────────────────────────┤
│ "งานวันนี้" — Action Items              │  ← inbox-style
│ ● ขอลา 2 คนรอ approve                   │
│ ● 3 คนหมดทดลองงานสัปดาห์นี้             │
│ ● 5 คน probation review พรุ่งนี้         │
├─────────────────────────────────────────┤
│ Quick Actions Grid (4 cols)             │
│ [👥 พนักงาน] [🎓 Training] [📋 Forms]   │
│ [📊 Dashboard] [💰 Payroll] [🌳 Org]    │
└─────────────────────────────────────────┘
```

### 6.2 👤 Profile Detail (`view: main`)
**Layout**: Left sidebar (260px) + Main (1fr)
- Sidebar: Employee list grouped by dept (collapsible)
- Main: 23 tabs ภายในกลุ่ม 6 กลุ่ม

**Tab Groups → Tabs** (Pill-style, group ก่อนแล้ว tab):
```
┌──────────────────────────────────────┐
│ [Home][Profile][Dev][Comp][Ops][Rpt] │  ← group 6 pills
│   └── Info · Resume · Skills          │  ← sub-tabs ของ group
└──────────────────────────────────────┘
```

### 6.3 📋 Summary Tab (Hero ของ profile)
**ปัจจุบัน**: Cards + radar chart
**ใหม่**:
```
┌────────────────────────────────────────┐
│ ─────  HERO  ─────                     │
│ [Avatar 80px]                          │
│ นาย นิติ เมฆหมอก          🏆 Top 10%   │
│ CEO · Management · PG 9                │
│ 17 ปี 2 เดือน · เกิด 1968                │
│                                         │
│ [💼 ดู Profile][💬 Message][⚙ Edit]   │
├────────────────────────────────────────┤
│ Skills Radar │ POSSIBLE 8 bars         │
├────────────────────────────────────────┤
│ Action Items │ Timeline (12mo)          │
└────────────────────────────────────────┘
```

### 6.4 ℹ️ Info Tab
**Sections** (cards):
1. **Personal** — ชื่อ/dob/sex/blood/religion (encrypted icon 🔒)
2. **Contact** — โทร/email/Line/Address
3. **Employment** — start/PG/dept/position
4. **Family** — emergency contact
5. **Government** — tax/ss/bank

**Pattern**: Edit inline, save แต่ละ card แยก

### 6.5 📄 Resume Tab
**Timeline view** แนวตั้ง:
```
2024 ─●  Senior Engineer · Synergy Tech
       │  ทำ AI products
2020 ─●  Engineer · ABC Co
       │
2015 ─●  Junior Dev · XYZ
       │
2013 ─◆  ปริญญาตรี · จุฬาลงกรณ์
```

### 6.6 🎯 Skills Tab
**Layout 2 column:**
- Left: Skills Radar chart (Hard + Soft + Culture + Language)
- Right: รายการ skills + gap analysis (current vs required)

**Gimmick**: skill ที่มี gap → highlight สีทอง + 🎯 icon

### 6.7 🎓 Training Tab
**View**:
```
┌──────────────────────────────────────┐
│ ภาพรวม Training (📊 chart)            │
│ [42 ชม.][3 หลักสูตร][2 อบรมเดือนนี้]  │
├──────────────────────────────────────┤
│ Timeline ปี 2569 (gantt-like)          │
│ ─■─ AI for HR  Q1                     │
│  ─■─ Leadership  Q2                    │
│   ─■─ Excel Advanced  Q3              │
├──────────────────────────────────────┤
│ Catalog แนะนำ (gimmick: 🎁 cards)     │
│ [📚 PMP][🤖 AI][📊 Six Sigma]         │
└──────────────────────────────────────┘
```

### 6.8 💰 Salary/Compensation Tab
**🔒 มาส์ค default — กดดู ต้อง PIN**

**Layout เมื่อเปิด:**
```
┌────────────────────────────────────────┐
│ ฐานเงินเดือน                    65,000 ฿│ ← serif huge
│ Position Allowance               5,000  │
│ Diligence Bonus                  2,000  │
│ ───────────────────────────────         │
│ รวมประจำ                       72,000 ฿│
│ Total Comp รายปี              864,000 ฿│
├────────────────────────────────────────┤
│ Salary History (line chart)            │
│  ╱╱╱╱  ╱╱  +18% · 5 ขึ้น                │
├────────────────────────────────────────┤
│ Position in Band (gauge)               │
│ ▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭ Mid                │
│         ▲ คุณอยู่ตรงนี้                 │
└────────────────────────────────────────┘
```

### 6.9 💵 Payroll Tab
- รายการ payslips (เดือนล่าสุดบน), expandable
- Pie chart: gross → tax / ss / net
- Download PDF

### 6.10 📊 KPI Tab
**Gimmick: 🐇🦊🐨🐢 mascots**

```
┌─────────────────────────────────────┐
│ KPI ปี 2569 — Q2                     │
├─────────────────────────────────────┤
│ Revenue Target          92%  🐇     │
│ ───────────🐇───────────────         │
│                                     │
│ Customer Sat            85%  🐨     │
│ ──────────🐨──────────                │
│                                     │
│ Process Improve         78%  🐢     │
│ ────────🐢────────                    │
└─────────────────────────────────────┘
```

### 6.11 📊 KPI Sheet (advanced)
Spreadsheet-like:
- Perspective tabs: Corporate / Individual
- Monthly columns (Jan-Dec)
- Forecast vs Actual
- Rubric tier table
- Overall score (gauge)

### 6.12 🎁 Incentive Tab
Yearly bonus + monthly incentive
- Bonus chart (bar by year)
- 12-month grid (Jan-Dec) — กล่องสีเขียวเข้มถ้าได้ครบ, จาง = ส่วน

### 6.13 🚀 Career Tab
**Career path visualization:**
```
[ปัจจุบัน]   [คาดว่าถัดไป]   [เป้าหมายระยะยาว]
PG 6     →   PG 7  →   PG 8
Engineer →   Sr.Eng →  Manager
2024       2026 (est) 2028 (est)
```

**Gimmick**: Successor candidate list — recommended by AI

### 6.14 🤝 Relations Tab (ER)
Discipline-light: warning/coaching log
- Timeline of interactions
- Risk indicator (calm/elevated/high)

### 6.15 ❤️ Engagement Tab
- Annual engagement score (line chart, 5 yrs)
- Activities participated
- Survey responses recent

### 6.16 📝 Survey Tab
- Survey history (list)
- Latest result (gauge + breakdown)

### 6.17 🏖 Time & Leave Tab
**Calendar view** (gimmick: ดูแบบปฏิทิน)
```
   May 2026
 S  M  T  W  T  F  S
 _  _  _  _ ●●  _  _    ← ● = ลา
 _ ●●●●  _  _  _  _    ← ลา 4 วันต่อ
```
+ leave balance: sick/vac/personal pills

### 6.18 📄 Documents Tab
- Request list (status pills)
- Quick request buttons (cert salary, work cert, etc.)

### 6.19 🎯 Onboarding Tab
**Progress bar style:**
```
Day 1 ━●━━━ Day 30 ━━━ Day 60 ━━━ Day 119
✅       ✅          🔄          ⬜
```
+ checklist items

### 6.20 📁 Files Tab
- Grid view ของไฟล์ (preview thumbnail)
- Category filters
- Drag-drop upload

### 6.21 💻 Assets Tab
- Asset list (laptop/phone/access card)
- Issue/return dates

### 6.22 ⚠️ Discipline Tab (RBAC)
- Severity color: warning/written/suspend
- 📷 attachment, ✍ signature

### 6.23 📋 Appraisal Tab
- Period selector
- Job scores radar
- Strengths/improvements/goals text blocks

### 6.24 🤖 AI Adoption Tab
**Gimmick robot 🤖 mascot:**
```
ระดับการใช้ AI ของคุณ
🤖 Lv. 3 — Practitioner
─────●──────  (3/5)

10 มิติ การใช้งาน:
1. AI Tools     ███████░░░ 7
2. Frequency    █████░░░░░ 5
3. Quality      ████████░░ 8
...
```

### 6.25 📜 History Tab
Timeline ทั้งหมด (vertical):
- เริ่มงาน
- เลื่อนขั้น
- training
- bonus
- review
- ลาออก (ถ้ามี)

---

## 7. Dashboard Views

### 7.1 📊 Executive Dashboard (`execDashboard`)
**Layout**: 12-col grid
```
┌───────────────────────────────────────────┐
│ HERO: ภาพรวม Synergy Group · พ.ค. 69        │
│ Total 58 · Active 57 · ลาออก 1            │
├──────┬────────────┬───────────────────────┤
│ KPI 6│ Headcount  │ Engagement Trend       │
│ cards│ by Dept    │ (line, 12mo)          │
├──────┴────────────┴───────────────────────┤
│ Watchlist (table) — เสี่ยง/promotion       │
├───────────────────────────────────────────┤
│ Generation Pyramid │ Salary Distribution   │
└───────────────────────────────────────────┘
```

### 7.2 🌳 Org Chart (`orgChart`)
- Tree view (current)
- Improvement: dept color legend, count badge per node, search/highlight

### 7.3 📅 Daily Status (`daily`)
- Today's: who in, who out, on leave
- Real-time clock
- Birthday today (🎂 confetti animation)

### 7.4 ✓ Approvals Queue
- Inbox style
- Card per request → approve / reject with comment

### 7.5 💰 Compensation Dashboard
- Pay gap analysis
- Distribution by dept/level
- Annual review status

### 7.6 📈 HR Strategic Dashboard
- KPI: turnover, time-to-hire, training ROI, engagement
- Trend lines, year-over-year

### 7.7 🏆 Talent Tier
- 9-box grid (Performance × Potential)
- Drag to reclassify
- Tier color coding

### 7.8 🤖 AI Ranking
- Leaderboard by AI Adoption score
- Top users + gap analysis

### 7.9 👑 Succession Planning
- Position vacant risk
- Successor pool per role
- Readiness gauge

### 7.10 🎯 Recruitment (ATS)
- Pipeline funnel
- AI resume screening score
- Interview schedule

### 7.11 📋 Forms / Doc Generator
- 8 templates (FM forms + letters)
- Preview + fill + export
- **Gimmick**: เลือก template → ภาพ preview ขึ้น float (เหมือนเลือก poster)

### 7.12 🎓 Training Center
- Catalog + registration
- Calendar view
- Capacity / waitlist

### 7.13 🌱 Career Framework
- POSSIBLE 8 dimensions
- Role library
- Path visualization

### 7.14 📤 Resignation Records
- Filtered list
- Exit interview themes (word cloud gimmick)
- Replacement status

### 7.15 💼 Payroll Backoffice
- Bulk payroll calculation
- Bank file export
- Tax computation

### 7.16 📧 Email Composer (Self-Assessment)
- Template editor
- Recipient list
- Send + track

### 7.17 📚 Document Library
- Folder tree
- Search
- Version control

### 7.18 👥 User Management
- User list + role
- Permissions matrix
- Login activity

### 7.19 📜 Audit Log
- Filterable log
- Action types
- Export

### 7.20 🔒 PDPA Settings
- Consent log
- Data subject requests
- Retention policy

---

## 8. Creative Gimmicks (🎉 ลูกเล่น)

### 8.1 KPI Animal Mascots
- 🐇🦊🐨🐢🐸🐶🐯🤖🌿 — 9 ตัวตาม type
- เลื่อนตาม %, hover bounce, ถ้า >100% → 🏆
- Mood: friendly แต่ professional

### 8.2 Welcome by Time of Day
```js
ตอนเช้า (5-11):    🌅 "อรุณสวัสดิ์"
ตอนสาย (11-14):   ☀️ "สวัสดีตอนสาย"
ตอนบ่าย (14-17):  🌤 "สวัสดีตอนบ่าย"
ตอนเย็น (17-19):  🌆 "สวัสดีตอนเย็น"
ตอนค่ำ (19+):     🌙 "สวัสดีตอนค่ำ"
```

### 8.3 Birthday Easter Egg
ถ้าวันนี้วันเกิดของ user → confetti animation + พิเศษ banner
"🎂 สุขสันต์วันเกิดคุณ Benjawan!"

### 8.4 Empty States ที่สดใส
แทน "ไม่พบข้อมูล" ใช้:
```
[ภาพประกอบดอกไม้/ใบไม้]
"ยังไม่มี Training ที่ลงทะเบียน"
[+ ลงทะเบียนเลย]
```

### 8.5 Loading Skeletons
แทน spinner → skeleton placeholder (เห็น layout ก่อน):
```
░░░░░░░░░░░░░░░░░  ← title placeholder
░░░░░░░░░░░░░       ← line
░░░░░░░░░░░░░░░    ← line
```

### 8.6 Streak / Achievement Badge
ในหน้า Training:
- "🔥 5 อบรมติด!" (streak)
- "🏅 ผ่าน 80 ชม. แล้ว"

### 8.7 Animated Number Count-Up
ตัวเลขใหญ่ใน hero → animate จาก 0 ขึ้น (1.2s)

### 8.8 Status Pills with Pulse
สถานะ urgent → dot pulse:
```
● รอด่วน (มี animation)
```

### 8.9 Org Chart Hover Reveal
hover การ์ด → preview info float (เหมือน Linkedin)

### 8.10 Floating Action Button (FAB)
มุมขวาล่าง → quick add (เพิ่ม emp/training/etc.)
- Default: ⊕ green circle
- Click → expand เป็นเมนู

---

## 9. Mobile Responsiveness

### 9.1 Breakpoints
| | Size | Layout |
|---|---|---|
| Mobile | <860px | Single column, sidebar → bottom drawer |
| Tablet | 860-1150px | 2-col, sidebar narrow |
| Desktop | 1150-1460px | 3-col |
| Wide | >1460px | Max-width 1460, centered |

### 9.2 Mobile-Specific
- Top nav → hamburger
- Sub tabs → horizontal scroll
- KPI 6 cards → 2 cols
- Charts → stack vertical
- Tables → card view (key info ขึ้น, รายละเอียดซ่อน)
- FAB ลอยล่าง (เพิ่ม quick action)

---

## 10. Accessibility

- Contrast ratio ≥ 4.5:1 ทุกที่
- Focus state ชัด (2px outline g-deep)
- Keyboard nav: Tab/Enter/Esc
- Screen reader labels (aria-label)
- Reduced motion: respect `prefers-reduced-motion`

---

## 11. Implementation Roadmap

### Phase 1 — Foundation (1-2 days)
- ✏️ Setup design tokens (CSS variables) ตาม section 2
- ✏️ Typography import (Trirong + IBM Plex Thai)
- ✏️ Base components: Card, Pill, Button, Avatar, Flag

### Phase 2 — Home + Profile Hub (2-3 days)
- 🏠 Redesign Home Landing
- 👤 Profile Detail layout
- 📋 Summary tab (hero + skills radar + POSSIBLE)

### Phase 3 — High-traffic tabs (3-4 days)
- ℹ️ Info, Resume, Skills
- 🎓 Training, KPI (+ animal mascots!)
- 💰 Salary, Payroll
- 🏖 Leave (calendar view)

### Phase 4 — Dashboards (2-3 days)
- 📊 Exec Dashboard
- 📈 HR Strategic
- 🏆 Talent Tier
- 🌳 Org Chart polish

### Phase 5 — Long-tail features (2 days)
- All other tabs + creative gimmicks
- Mobile responsive
- Animation polish

### Phase 6 — QA + Refinement (1 day)
- Cross-browser
- Accessibility audit
- Performance check

**Total estimate**: 11-15 days for full redesign

---

## 12. Demo Files Reference

ไฟล์ HTML ที่ผมจะสร้างให้ดูเป็น sample (จะทำต่อหลัง approval):

1. `01-home-landing.html` — Landing page (mood board)
2. `02-profile-summary.html` — Profile + Summary tab
3. `03-kpi-mascots.html` — KPI ตัวเด่น (animal demo)
4. `04-exec-dashboard.html` — Executive dashboard
5. `05-org-chart.html` — Org chart redesign
6. `06-mobile-views.html` — Mobile responsive samples

---

## 13. Sample CSS Variables (Ready to Use)

```css
:root {
  /* Core Green */
  --g-deep: #1C5239;
  --g: #2E7D52;
  --g-soft: #E9F0EB;
  --sage: #7E9A87;
  --sage-soft: #EDF1ED;
  --gold: #A6884A;
  --gold-soft: #F1EAD9;

  /* Neutrals */
  --bg: #F7F6F1;
  --surface: #FFFFFF;
  --surface-2: #F2F1EA;
  --ink: #1E2A22;
  --ink-soft: #46554C;
  --muted: #6E7C73;
  --subtle: #9AA59E;
  --border: #E6E4DB;
  --border-2: #D8D6CC;

  /* Semantic */
  --red: #B53D2F; --red-soft: #FCE6DD;
  --blue: #3C6E91; --blue-soft: #DCE9F1;
  --violet: #6A4B96; --violet-soft: #E6DEF1;

  /* Shadows */
  --sh-sm: 0 1px 2px rgba(28,82,57,.05);
  --sh-md: 0 6px 22px rgba(28,82,57,.08);
  --sh-lg: 0 12px 40px rgba(28,82,57,.12);

  /* Type */
  --ff-body: "IBM Plex Sans Thai", system-ui, sans-serif;
  --ff-serif: "Trirong", Georgia, serif;
  --tnum: tabular-nums;

  /* Spacing */
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 22px;
  --sp-6: 26px;
  --sp-7: 32px;

  /* Radius */
  --r-sm: 6px;
  --r-md: 9px;
  --r-lg: 12px;
  --r-xl: 16px;
}
```

---

## 14. ก่อน implement — ต้องตัดสินใจ

| คำถาม | ตัวเลือก |
|---|---|
| ใช้ font Trirong (serif) ไหม? | ใช่ / ไม่ |
| Animal mascot จริงๆ ใน KPI? | ใช่ / ใช้แค่ใน Home / ไม่ |
| Sub-tabs แนวไหน? | Horizontal pill / Vertical list |
| Dark mode? | Phase 1 / Phase 2 / ไม่ทำ |
| Mobile responsive priority? | สูง / กลาง / ต่ำ |
| Phase 1 ทำเริ่มที่ไหน? | Home / Profile / Dashboard |

---

## 15. Next Steps

1. **คุณ Tum review proposal นี้** — Feedback / approve / ปรับ
2. **ผมสร้าง HTML mockups** ตามที่ approve (5-6 ไฟล์)
3. **ตัดสินใจ Phase 1** ทำตรงไหนก่อน
4. **เริ่ม implement** (เปลี่ยน App.jsx ทีละส่วน)

---

> 🌿 **หมายเหตุ**: design นี้ออกมาเพื่อให้ระบบ HR ที่ข้อมูลแน่นมาก — ดูเป็นมิตรขึ้น, professional ขึ้น, สวยขึ้น แต่ยังคง functional 100%. ทุก feature เดิมยังอยู่ครบ.
