// ═══════════════════════════════════════════════════════════
// ⚙️ Supabase Configuration
// ─────────────────────────────────────────────────────────
// แทนที่ค่า 2 ตัวนี้ด้วยของโปรเจกต์คุณ
// (หาจาก Supabase Dashboard → Settings → API)
// ═══════════════════════════════════════════════════════════

export const SUPABASE_URL      = "https://YOUR_PROJECT.supabase.co";
export const SUPABASE_ANON_KEY = "YOUR_ANON_PUBLIC_KEY";

// ถ้าไม่ได้ตั้งค่า (ยังเป็นค่า default) แอพจะ fallback ไปใช้ localStorage
// เพื่อให้ยังทำงานได้เหมือนเดิม
export const IS_CONFIGURED =
  SUPABASE_URL &&
  SUPABASE_URL.indexOf("YOUR_PROJECT") === -1 &&
  SUPABASE_ANON_KEY &&
  SUPABASE_ANON_KEY.indexOf("YOUR_ANON") === -1;
