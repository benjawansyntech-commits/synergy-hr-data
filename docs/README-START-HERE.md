# 👋 Synergy HRIS — Start Here

## 🎯 ถ้าคุณคือ Claude/AI ผู้ช่วยใหม่ (Account ใหม่ของ Tum)

อ่านไฟล์ตามลำดับนี้:
1. **`HANDOFF.md`** — บริบทเต็มของโปรเจกต์ (สำคัญมาก)
2. **`CLAUDE.md`** — quick reference สำหรับการแก้ code
3. **`CHANGELOG.md`** — สิ่งที่เพิ่งทำเสร็จล่าสุด
4. แล้วค่อยอ่าน `src/App.jsx` (Grep หา feature ที่ต้องแก้)

---

## 🎯 ถ้าคุณคือ Tum (Owner)

### เปิดใช้งานระบบ
1. ดับเบิ้ลคลิก **`Synergy-Employee-DB.html`** → เปิดในเบราว์เซอร์
2. Login ด้วย `admin/admin` หรือ user อื่นๆ (ดูใน HANDOFF.md)
3. ใช้งานได้เลย — ข้อมูลเก็บใน localStorage ของเบราว์เซอร์

### Deploy ไป Netlify
1. เปิด https://app.netlify.com
2. ไปที่ Synergy site → Deploys
3. ลาก folder **`netlify-deploy`** เข้าไป
4. รอ ~30 วินาที

### ขอความช่วยเหลือจาก Claude (Account ใหม่)
ส่งข้อความให้ Claude แบบนี้:
> "ฉันมีโปรเจกต์ Synergy HRIS อยู่ใน Drive C ของคอมพิวเตอร์ฉัน
> ช่วยอ่าน HANDOFF.md และ CLAUDE.md ก่อนนะ แล้วช่วยฉันทำ [งานที่ต้องการ]"

Claude จะ:
1. อ่าน HANDOFF.md + CLAUDE.md ก่อน
2. เข้าใจ context ทั้งหมดจากเอกสาร
3. ช่วยแก้/เพิ่มฟีเจอร์ตามที่ขอ
4. Build HTML ใหม่ให้

---

## 📦 สิ่งที่อยู่ในระบบ (สรุปสั้น)

### Phase A — Forms
- 8 templates ที่พิมพ์ออก PDF ได้พร้อม letterhead 3 บริษัท
- KPI Bulk Import จาก Excel

### Phase B — Talent Development
- **AI Adoption Ranking** (5 levels Aware→Expert + assessment)
- **IDP** (Individual Development Plan — 5 sections + 70-20-10 model)
- **Performance Appraisal** (4-stage quarterly review)

### Phase C — Strategic HR
- **Succession Planning** (3-tier successors + risk dashboard)
- **Disciplinary Records** (auto-expire 1yr)
- **Recruitment ATS** + **AI Resume Screening** (รวมจาก Vercel app)

### Cross-cutting
- Dashboard notifications
- Form ↔ Data auto-fill
- Mobile responsive
- 9-role RBAC
- Supabase optional sync

---

## 🆘 ปัญหาที่อาจเจอ

| ปัญหา | วิธีแก้ |
|---|---|
| เปิดแล้วหน้าจอขาว | กด Ctrl+F5 (force reload) เคลียร์ cache |
| โหลด CDN libs ไม่ได้ | เช็คอินเตอร์เน็ต — ใช้ CDN unpkg/cdnjs/jsdelivr |
| Supabase connect fail | เช็ค URL/anon key ใน `src/supabaseConfig.js` |
| ข้อมูลหาย | เช็ค DevTools → Application → Local Storage → key `synergy-emp-v3` |
| รีเซ็ตข้อมูล | `localStorage.removeItem("synergy-emp-v3")` ใน Console + refresh |

---

**Welcome aboard!** 🚀
