// ═══════════════════════════════════════════════════════════
// ☁ Position Profiles — Supabase cloud sync
// ─────────────────────────────────────────────────────────
// Per-position master: JD & JF, KPI + measurement, Training Needs (competency-based).
// The app drills Org Chart → dept → position → this profile, and computes the training
// gap by matching each incumbent's real training (emp.trn) against the position's needs.
// Whole profile object stored in a `data` jsonb column. Anon key is public (RLS-guarded).
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";

var PP_URL = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
var PP_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";

var _client = null;
try {
  if (typeof createClient === "function") {
    _client = createClient(PP_URL, PP_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  }
} catch (e) { _client = null; }

export function positionsCloudReady() { return !!_client; }

function ppToRow(p) {
  return { id: p.id, position: p.position || "", dept: p.dept || "", level: p.level || "", job_family: p.jobFamily || "", data: p, updated_at: new Date().toISOString() };
}

// Returns array of position-profile objects (id/position/dept/level + data fields merged), or null on failure.
export async function loadPositionsCloud() {
  if (!_client) return null;
  try {
    var res = await _client.from("position_profiles").select("id,position,dept,level,job_family,data").order("position", { ascending: true });
    if (res.error) return null;
    return (res.data || []).map(function (r) {
      return Object.assign({ id: r.id, position: r.position, dept: r.dept, level: r.level, jobFamily: r.job_family }, r.data || {});
    });
  } catch (e) { return null; }
}

export async function upsertPositionCloud(profile) {
  if (!_client || !profile || !profile.id) return false;
  try {
    var res = await _client.from("position_profiles").upsert(ppToRow(profile), { onConflict: "id" });
    return !res.error;
  } catch (e) { return false; }
}
