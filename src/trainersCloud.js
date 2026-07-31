// ═══════════════════════════════════════════════════════════
// ☁ Trainer Registry — Supabase cloud sync (shared across devices)
// ─────────────────────────────────────────────────────────
// Dedicated lightweight client for the `trainers` table so the registry
// syncs even when the rest of the app runs in local mode.
// The anon key is public by design (RLS-guarded); safe to embed.
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";

var TRAINERS_URL = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
var TRAINERS_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";

var _client = null;
try {
  if (typeof createClient === "function") {
    _client = createClient(TRAINERS_URL, TRAINERS_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  }
} catch (e) { _client = null; }

export function trainersCloudReady() { return !!_client; }

function rowToTrainer(r) {
  return {
    id: r.id, name: r.name || "", displayName: r.display_name || "", aliases: r.aliases || "",
    type: r.type || "external", org: r.org || "", expertise: r.expertise || "", email: r.email || "",
    sig: r.sig || "", sigScale: (r.sig_scale == null ? 1 : Number(r.sig_scale)), note: r.note || "",
    createdBy: r.created_by || "", createdAt: r.created_at || "",
  };
}
function trainerToRow(t) {
  return {
    id: t.id, name: t.name || "", display_name: t.displayName || "", aliases: t.aliases || "",
    type: t.type || "external", org: t.org || "", expertise: t.expertise || "", email: t.email || "",
    sig: t.sig || "", sig_scale: (Number(t.sigScale) || 1), note: t.note || "",
    created_by: t.createdBy || "", updated_at: new Date().toISOString(),
  };
}

// Returns array of trainers, or null on failure (caller keeps local copy).
export async function loadTrainersCloud() {
  if (!_client) return null;
  try {
    var res = await _client.from("trainers").select("*").order("created_at", { ascending: true });
    if (res.error) return null;
    return (res.data || []).map(rowToTrainer);
  } catch (e) { return null; }
}

// Upsert the whole list (small registry). Returns true on success.
export async function upsertTrainersCloud(list) {
  if (!_client || !list || !list.length) return false;
  try {
    var res = await _client.from("trainers").upsert(list.map(trainerToRow), { onConflict: "id" });
    return !res.error;
  } catch (e) { return false; }
}

export async function deleteTrainerCloud(id) {
  if (!_client || !id) return false;
  try {
    var res = await _client.from("trainers").delete().eq("id", id);
    return !res.error;
  } catch (e) { return false; }
}
