// ═══════════════════════════════════════════════════════════
// Synergy — Supabase client + data layer
// ─────────────────────────────────────────────────────────
// Module เดียวที่คุยกับ Supabase. ถ้ายังไม่ configure จะ fallback
// ไป localStorage (behavior เดิม) เพื่อไม่ให้แอพพัง
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL as CFG_URL, SUPABASE_ANON_KEY as CFG_KEY } from "./supabaseConfig.js";

// Priority: window.SUPABASE_URL (set by HTML <script>) → supabaseConfig.js
const ENV_URL = (typeof window !== "undefined" && window.SUPABASE_URL) || CFG_URL;
const ENV_KEY = (typeof window !== "undefined" && window.SUPABASE_ANON_KEY) || CFG_KEY;
const IS_CONFIGURED = !!(
  ENV_URL && ENV_KEY &&
  typeof ENV_URL === "string" && typeof ENV_KEY === "string" &&
  ENV_URL.indexOf("YOUR_PROJECT") === -1 &&
  ENV_KEY.indexOf("YOUR_ANON") === -1 &&
  ENV_URL.indexOf("https://") === 0 &&
  ENV_URL.indexOf(".supabase.co") > 0
);

// Debug (always log so user can see why it's falling back to local)
if (typeof window !== "undefined" && typeof console !== "undefined") {
  console.log("[Synergy] Supabase config check:", {
    url: ENV_URL || "(empty)",
    keyLen: ENV_KEY ? ENV_KEY.length : 0,
    keyStart: ENV_KEY ? ENV_KEY.slice(0, 15) : "(empty)",
    hasPlaceholderUrl: ENV_URL ? ENV_URL.indexOf("YOUR_PROJECT") >= 0 : null,
    hasPlaceholderKey: ENV_KEY ? ENV_KEY.indexOf("YOUR_ANON") >= 0 : null,
    IS_CONFIGURED: IS_CONFIGURED,
  });
}

// ── Client ──────────────────────────────────────────────
export const sb = IS_CONFIGURED
  ? createClient(ENV_URL, ENV_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "synergy-auth" },
    })
  : null;

export const SUPABASE_ACTIVE = !!sb;

// ── Local cache (fallback + offline) ────────────────────
const LK_EMPS   = "synergy-emp-v3";
const LK_PROF   = "synergy-profile-v1";

function lsGet(k)   { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (_) { return null; } }
function lsSet(k,v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
function lsDel(k)   { try { localStorage.removeItem(k); } catch (_) {} }

// ── AUTH ─────────────────────────────────────────────────
// Log in ด้วย username ไม่ใช่ email → map username เป็น email
function usernameToEmail(un) {
  return un.indexOf("@") >= 0 ? un : (un + "@synergy.local");
}

export async function authLogin(username, password) {
  if (!SUPABASE_ACTIVE) {
    // Fallback: pretend-login ด้วย demo users จาก App.jsx
    return { error: { message: "ยังไม่ได้ตั้งค่า Supabase — ใช้โหมด local" }, local: true };
  }
  const email = usernameToEmail(username);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { error };
  // Fetch profile (role, empCode, dept)
  const prof = await fetchProfile();
  return { user: data.user, profile: prof };
}

export async function authLogout() {
  if (!SUPABASE_ACTIVE) return;
  lsDel(LK_PROF);
  await sb.auth.signOut();
}

export async function fetchProfile() {
  if (!SUPABASE_ACTIVE) return null;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data, error } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) { console.warn("fetchProfile:", error.message); return null; }
  if (data) {
    // Ensure available_roles is set; fallback to [role]
    if (!data.available_roles || data.available_roles.length === 0) {
      data.available_roles = data.role ? [data.role] : [];
    }
    lsSet(LK_PROF, data);
  }
  return data;
}

/** อัพเดท role ปัจจุบันของ user (ถ้ามีหลาย role) — เปลี่ยน role ใน profile DB */
export async function switchActiveRole(userId, newRole) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ยังไม่ได้ตั้งค่า" } };
  const { error } = await sb.from("profiles").update({ role: newRole }).eq("id", userId);
  if (error) return { error };
  return { ok: true };
}

export function getCachedProfile() { return lsGet(LK_PROF); }

export async function getSessionUser() {
  if (!SUPABASE_ACTIVE) return null;
  const { data } = await sb.auth.getSession();
  return data && data.session ? data.session.user : null;
}

// ── EMPLOYEES ────────────────────────────────────────────
/**
 * รูปแบบ record ใน DB:
 *   { id, ec, name, dept, pos, data: {...ทุก field เดิม} }
 * Front-end ยังคงได้ array ของ object ทรงเดิม (unwrap data + merge)
 */
function unwrap(row) {
  if (!row) return null;
  const merged = Object.assign({}, row.data || {}, {
    id: row.id, ec: row.ec, name: row.name, dept: row.dept, pos: row.pos,
  });
  return merged;
}

function wrap(emp) {
  const copy = Object.assign({}, emp);
  return {
    id:   emp.id,
    ec:   emp.ec   || null,
    name: emp.name || null,
    dept: emp.dept || null,
    pos:  emp.pos  || null,
    data: copy,
  };
}

export async function loadEmployees() {
  if (!SUPABASE_ACTIVE) {
    // Fallback: คืน null เพื่อให้ caller ใช้ SEED / localStorage
    return null;
  }
  const { data, error } = await sb.from("employees").select("*").order("ec", { ascending: true });
  if (error) { console.warn("loadEmployees:", error.message); return null; }
  const list = (data || []).map(unwrap);
  // cache ลง localStorage เผื่อ offline
  lsSet(LK_EMPS, { emps: list });
  return list;
}

export async function upsertEmployee(emp) {
  if (!SUPABASE_ACTIVE) return { local: true };
  const row = wrap(emp);
  const { error } = await sb.from("employees").upsert(row, { onConflict: "id" });
  if (error) { console.warn("upsertEmployee:", error.message); return { error }; }
  return { ok: true };
}

export async function deleteEmployee(id) {
  if (!SUPABASE_ACTIVE) return { local: true };
  const { error } = await sb.from("employees").delete().eq("id", id);
  if (error) { console.warn("deleteEmployee:", error.message); return { error }; }
  return { ok: true };
}

/**
 * Bulk save - แบ่งเป็น batch เล็กๆ เพื่อไม่ให้ payload เกินขนาดที่ Supabase รับ
 * (ยิ่งมี timeRec เยอะ rows ยิ่งใหญ่ — batch 10 คน/ครั้งพอดี)
 */
export async function bulkSaveEmployees(emps) {
  if (!SUPABASE_ACTIVE) return { local: true };
  if (!emps || !emps.length) return { ok: true };
  const BATCH = 10;
  const allRows = emps.map(wrap);
  let saved = 0;
  let lastError = null;
  for (let i = 0; i < allRows.length; i += BATCH) {
    const chunk = allRows.slice(i, i + BATCH);
    const { error } = await sb.from("employees").upsert(chunk, { onConflict: "id" });
    if (error) {
      lastError = error;
      console.warn("bulkSaveEmployees batch", i, "failed:", error.message);
      // Don't stop — try remaining batches
    } else {
      saved += chunk.length;
    }
  }
  if (lastError) return { error: lastError, partial: saved };
  return { ok: true, saved: saved };
}

// ── AUDIT LOG ────────────────────────────────────────────
export async function writeAudit(empId, action, changes) {
  if (!SUPABASE_ACTIVE) return;
  try {
    await sb.from("audit_log").insert({ emp_id: empId, action: action, changes: changes });
  } catch (e) { /* non-blocking */ }
}

// ── REALTIME (optional) ──────────────────────────────────
export function subscribeEmployees(onChange) {
  if (!SUPABASE_ACTIVE) return function () {};
  const channel = sb
    .channel("emp-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "employees" }, onChange)
    .subscribe();
  return function unsubscribe() { sb.removeChannel(channel); };
}

// ── PASSWORD MANAGEMENT ──────────────────────────────────

/** Send password reset email (Option B: email reset link) */
export async function requestPasswordReset(email) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ยังไม่ได้ตั้งค่า" } };
  if (!email) return { error: { message: "กรุณากรอก email" } };
  // Use email as-is; user must provide their real email (not username)
  const { error } = await sb.auth.resetPasswordForEmail(email.trim());
  if (error) return { error };
  return { ok: true };
}

/**
 * Apply password reset using recovery URL pasted by user
 * Supabase sends email with link like:
 *   https://your-site/#access_token=xxx&refresh_token=yyy&type=recovery
 * User pastes that full URL here; we extract tokens and set new password.
 */
export async function applyPasswordResetFromUrl(urlString, newPassword) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ยังไม่ได้ตั้งค่า" } };
  if (!urlString || !newPassword) return { error: { message: "กรุณากรอกให้ครบ" } };
  try {
    var u;
    try { u = new URL(urlString.trim()); }
    catch (_) { return { error: { message: "URL ไม่ถูกต้อง" } }; }
    var hash = u.hash && u.hash.startsWith("#") ? u.hash.slice(1) : (u.hash || "");
    // also try search params (some providers use ?code=)
    var params = new URLSearchParams(hash);
    var access_token  = params.get("access_token");
    var refresh_token = params.get("refresh_token");
    var code          = params.get("code") || new URLSearchParams(u.search).get("code");
    if (access_token) {
      const { error: sErr } = await sb.auth.setSession({ access_token, refresh_token: refresh_token || "" });
      if (sErr) return { error: sErr };
    } else if (code) {
      const { error: eErr } = await sb.auth.exchangeCodeForSession(code);
      if (eErr) return { error: eErr };
    } else {
      return { error: { message: "ไม่พบ token ใน URL — ตรวจสอบว่า copy ทั้ง URL รวม #access_token=..." } };
    }
    const { error: uErr } = await sb.auth.updateUser({ password: newPassword });
    if (uErr) return { error: uErr };
    await sb.auth.signOut();
    return { ok: true };
  } catch (e) {
    return { error: { message: (e && e.message) || "เกิดข้อผิดพลาด" } };
  }
}

/** Change own password while logged in (Option C: in-app change) */
export async function changeOwnPassword(currentPassword, newPassword) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ยังไม่ได้ตั้งค่า" } };
  if (!currentPassword || !newPassword) return { error: { message: "กรุณากรอกรหัสเก่าและรหัสใหม่" } };
  if (newPassword.length < 12) return { error: { message: "รหัสใหม่ต้องยาว 12+ ตัว" } };
  const { data: userData } = await sb.auth.getUser();
  if (!userData || !userData.user) return { error: { message: "กรุณา login ก่อน" } };
  // Re-auth: verify old password by signing in again with same email
  const { error: reAuthErr } = await sb.auth.signInWithPassword({
    email: userData.user.email,
    password: currentPassword,
  });
  if (reAuthErr) return { error: { message: "รหัสผ่านเก่าไม่ถูกต้อง" } };
  const { error } = await sb.auth.updateUser({ password: newPassword });
  if (error) return { error };
  return { ok: true };
}

// ── STATUS HELPERS ───────────────────────────────────────
export function statusText() {
  if (!SUPABASE_ACTIVE) return "⚠️ โหมด Local (ยังไม่เชื่อม Supabase)";
  return "☁️ เชื่อม Supabase แล้ว";
}
