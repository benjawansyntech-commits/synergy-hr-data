// ═══════════════════════════════════════════════════════════
// ☁ Company key-value store — Supabase cloud sync (shared across devices)
// ─────────────────────────────────────────────────────────
// Generic per-key sync for small company-wide stores that used to be localStorage-only
// (training classes, benefits catalog, dept budgets, company revenue, HR action plan,
// priority matrix, survey-mapping templates). Each store = one row: (key, data jsonb).
// NON-sensitive company data only — login users / PDPA PINs stay local by design.
// Anon key is public (RLS-guarded).
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";

var KV_URL = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
var KV_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";

var _client = null;
try {
  if (typeof createClient === "function") {
    _client = createClient(KV_URL, KV_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  }
} catch (e) { _client = null; }

export function kvCloudReady() { return !!_client; }

// Returns the stored value for a key, or null if missing / on failure.
export async function loadKVCloud(key) {
  if (!_client || !key) return null;
  try {
    var res = await _client.from("company_kv").select("data").eq("key", key).maybeSingle();
    if (res.error) return null;
    return res.data ? res.data.data : null;
  } catch (e) { return null; }
}

export async function saveKVCloud(key, value) {
  if (!_client || !key) return false;
  try {
    var res = await _client.from("company_kv").upsert({ key: key, data: value == null ? null : value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    return !res.error;
  } catch (e) { return false; }
}
