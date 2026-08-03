// ═══════════════════════════════════════════════════════════
// ☁ Company Surveys — Supabase cloud sync (shared across devices)
// ─────────────────────────────────────────────────────────
// Engagement/Pulse/etc. surveys were localStorage-only (synergy-company-surveys-v1),
// so they "disappeared" when opening the app on another device. This dedicated client
// mirrors trainersCloud.js: the whole survey object is stored in a `data` jsonb column,
// so any copy of the app sees the same surveys. Anon key is public by design (RLS-guarded).
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";

var SURVEYS_URL = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
var SURVEYS_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";

var _client = null;
try {
  if (typeof createClient === "function") {
    _client = createClient(SURVEYS_URL, SURVEYS_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  }
} catch (e) { _client = null; }

export function surveysCloudReady() { return !!_client; }

function surveyToRow(s) {
  return { id: s.id, name: s.name || "", type: s.type || "", survey_date: s.date || null, data: s, updated_at: new Date().toISOString() };
}

// Returns array of survey objects (the stored `data`), or null on failure (caller keeps local copy).
export async function loadSurveysCloud() {
  if (!_client) return null;
  try {
    var res = await _client.from("company_surveys").select("data").order("created_at", { ascending: true });
    if (res.error) return null;
    return (res.data || []).map(function (r) { return r.data; }).filter(Boolean);
  } catch (e) { return null; }
}

// Upsert the whole list (small set of surveys). Returns true on success.
export async function upsertSurveysCloud(list) {
  if (!_client || !list || !list.length) return false;
  try {
    var res = await _client.from("company_surveys").upsert(list.map(surveyToRow), { onConflict: "id" });
    return !res.error;
  } catch (e) { return false; }
}

export async function deleteSurveyCloud(id) {
  if (!_client || !id) return false;
  try {
    var res = await _client.from("company_surveys").delete().eq("id", id);
    return !res.error;
  } catch (e) { return false; }
}
