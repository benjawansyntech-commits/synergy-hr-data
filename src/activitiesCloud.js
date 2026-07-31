// ═══════════════════════════════════════════════════════════
// ☁ Employee Activities — Supabase cloud sync (shared across devices)
// ─────────────────────────────────────────────────────────
// Company activities organized FOR employees (Team Building, CSR, parties, sports…).
// Cloud-synced from day one (mirrors surveysCloud.js) so they never "disappear" on
// another device. The whole activity object (incl. optional base64 photo) is stored
// in a `data` jsonb column. Anon key is public by design (RLS-guarded).
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";

var ACT_URL = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
var ACT_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";

var _client = null;
try {
  if (typeof createClient === "function") {
    _client = createClient(ACT_URL, ACT_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  }
} catch (e) { _client = null; }

export function activitiesCloudReady() { return !!_client; }

function actToRow(a) {
  return { id: a.id, name: a.name || "", type: a.type || "", activity_date: a.date || null, data: a, updated_at: new Date().toISOString() };
}

// Returns array of activity objects (the stored `data`), or null on failure.
export async function loadActivitiesCloud() {
  if (!_client) return null;
  try {
    var res = await _client.from("company_activities").select("data").order("created_at", { ascending: true });
    if (res.error) return null;
    return (res.data || []).map(function (r) { return r.data; }).filter(Boolean);
  } catch (e) { return null; }
}

export async function upsertActivitiesCloud(list) {
  if (!_client || !list || !list.length) return false;
  try {
    var res = await _client.from("company_activities").upsert(list.map(actToRow), { onConflict: "id" });
    return !res.error;
  } catch (e) { return false; }
}

export async function deleteActivityCloud(id) {
  if (!_client || !id) return false;
  try {
    var res = await _client.from("company_activities").delete().eq("id", id);
    return !res.error;
  } catch (e) { return false; }
}
