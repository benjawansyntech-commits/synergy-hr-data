# SYNERGY HR — Claude Code Handoff

## บริบทโปรเจกต์
ระบบ HRIS ของ SYNERGY GROUP — React single-file app (`src/App.jsx` ~18,000 บรรทัด)
Build: esbuild + Python → `Synergy-Employee-DB.html` (standalone)

**สิ่งที่ต้องทำในเซสชันนี้: แก้ไข 1 จุดใน `src/App.jsx`**

---

## งานที่ 1 (เดียว): อัปเดตสีใน `const C` object

ในไฟล์ `src/App.jsx` บรรทัดประมาณ 22–35 มี `const C = { ... }` นี้คือ design token ของทั้งระบบ

### ค้นหาและแทนที่ทั้งบล็อก

**FIND** (ค้นหาบล็อกนี้ทั้งหมด):
```
const C = {
  bg: "#FFFFFF", card: "#FFFFFF", border: "#E5E7EB", bL: "#F8FAF9",
  tx: "#111827", txS: "#6B7280", txM: "#9CA3AF",
  g: "#075F3F", gL: "#EAF5EE", t: "#0E7A52", tL: "#EAF5EE",
  y: "#D4A920", yL: "#FDF4D4", b: "#00A8E0", bL2: "#E0F4FB",
  r: "#B91C1C", rL: "#FEE2E2", o: "#E8896C", oL: "#FDEDE6",
  gDeep: "#075F3F", gMid: "#0E7A52", gSoft: "#EAF5EE", gTint: "#F4FAF6",
  blueDeep: "#0080A8", blue: "#00A8E0", blueSoft: "#E0F4FB",
  yellowDeep: "#D4A920", yellow: "#F5C842", yellowSoft: "#FDF4D4",
  green: "#0E7A52",
  bgPage: "#FFFFFF", bgSoft: "#F8FAF9",
  borderSoft: "#E5E7EB", borderMid: "#D1D5DB",
  textMain: "#111827", textMuted: "#6B7280", textSoft: "#9CA3AF",
  warmRed: "#E8896C", warmRedSoft: "#FDEDE6",
};
```

**REPLACE WITH** (แทนที่ด้วยค่าใหม่):
```
const C = {
  bg: "#FFFFFF", card: "#FFFFFF", border: "#E6E4DB", bL: "#F2F1EA",
  tx: "#1E2A22", txS: "#6E7C73", txM: "#9AA59E",
  g: "#1C5239", gL: "#E9F0EB", t: "#2E7D52", tL: "#E9F0EB",
  y: "#D4A920", yL: "#FDF4D4", b: "#00A8E0", bL2: "#E0F4FB",
  r: "#B91C1C", rL: "#FEE2E2", o: "#E8896C", oL: "#FDEDE6",
  gDeep: "#1C5239", gMid: "#2E7D52", gSoft: "#E9F0EB", gTint: "#F4FAF6",
  blueDeep: "#0080A8", blue: "#00A8E0", blueSoft: "#E0F4FB",
  yellowDeep: "#D4A920", yellow: "#F5C842", yellowSoft: "#FDF4D4",
  green: "#2E7D52",
  bgPage: "#F7F6F1", bgSoft: "#F2F1EA",
  borderSoft: "#E6E4DB", borderMid: "#D8D6CC",
  textMain: "#1E2A22", textMuted: "#6E7C73", textSoft: "#9AA59E",
  warmRed: "#E8896C", warmRedSoft: "#FDEDE6",
};
```

### สิ่งที่เปลี่ยน (สรุป)
| Token | เดิม | ใหม่ | เหตุผล |
|---|---|---|---|
| `C.g` | `#075F3F` | `#1C5239` | ตรงกับ CI guideline (deep brand green) |
| `C.t` + `C.green` | `#0E7A52` | `#2E7D52` | primary mid green ตาม design mockups |
| `C.gL/gSoft/tL` | `#EAF5EE` | `#E9F0EB` | warm tint ตาม design demos |
| `C.bgPage` | `#FFFFFF` | `#F7F6F1` | warm off-white (ลด eye strain) |
| `C.border` | `#E5E7EB` | `#E6E4DB` | warm border |
| `C.textMain` | `#111827` | `#1E2A22` | warm dark ink |
| `C.textMuted` | `#6B7280` | `#6E7C73` | warm muted |
| Font | IBM Plex Sans Thai | IBM Plex Sans Thai | **ไม่ต้องแก้** ✅ |

---

## งานที่ 2: Rebuild standalone HTML

หลังแก้ไข `App.jsx` แล้ว run คำสั่งนี้:

```bash
cd C:\synergy-app

npx esbuild src/main.jsx ^
  --bundle --format=iife --global-name=SynergyModule ^
  --loader:.jsx=jsx --jsx=transform ^
  --jsx-factory=React.createElement --jsx-fragment=React.Fragment ^
  --external:react --external:react-dom --external:xlsx ^
  --external:@supabase/supabase-js ^
  --minify --outfile=app.appbundle.js

python3 build_optimized.py
```

ผลลัพธ์: `Synergy-Employee-DB.html` ใหม่ (~1.4 MB) สีจะ update ทั้งระบบ

---

## ข้อมูลเพิ่มเติม (ถ้า Claude Code ต้องการ context)

- **App.jsx structure**: single React file 18,000+ lines, uses `var` + function expressions
- **Color usage**: ทั้ง app ใช้ `C.x` inline styles ไม่มี CSS classes → แก้ที่ `const C` จุดเดียวมีผลทั้งระบบ
- **No new dependencies**: แค่เปลี่ยน string values ไม่ต้องเพิ่ม import
- **Safe to run**: การเปลี่ยนสีไม่กระทบ logic/data/Supabase เลย
- **Verification**: เปิด `Synergy-Employee-DB.html` → login `admin/admin` → ตรวจสีหัว sidebar และ KPI cards

---

## Design System Reference (ถ้าต้องการ)

Design system เต็มอยู่ที่ project `SYNERGY GROUP Design System` ใน Dotprompt  
UI kit + mockups ทุกหน้าอยู่ใน `hr_system/` folder:
- `hr_system/index.html` — Home dashboard
- `hr_system/Employees.html` — Employee list
- `hr_system/ExecutiveDashboard.html` — Exec dashboard
- (และอีก 13 หน้า ครบทุก sidebar item)

Token หลัก: `#2E7D52` (primary green), `#1C5239` (deep), `#F7F6F1` (warm bg)
