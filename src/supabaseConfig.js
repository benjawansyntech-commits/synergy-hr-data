// ═══════════════════════════════════════════════════════════
// ⚙️ Supabase Configuration
// ─────────────────────────────────────────────────────────
// แทนที่ค่า 2 ตัวนี้ด้วยของโปรเจกต์คุณ
// (หาจาก Supabase Dashboard → Settings → API)
// ═══════════════════════════════════════════════════════════

export const SUPABASE_URL      = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";

// ถ้าไม่ได้ตั้งค่า (ยังเป็นค่า default) แอพจะ fallback ไปใช้ localStorage
// เพื่อให้ยังทำงานได้เหมือนเดิม
export const IS_CONFIGURED =
  SUPABASE_URL &&
  SUPABASE_URL.indexOf("YOUR_PROJECT") === -1 &&
  SUPABASE_ANON_KEY &&
  SUPABASE_ANON_KEY.indexOf("YOUR_ANON") === -1;
