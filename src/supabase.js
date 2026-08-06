// ═══════════════════════════════════════════════════════════
// Synergy — Supabase v2 (Normalized schema)
// ═══════════════════════════════════════════════════════════
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL as CFG_URL, SUPABASE_ANON_KEY as CFG_KEY } from "./supabaseConfig.js";

const ENV_URL = (typeof window !== "undefined" && window.SUPABASE_URL) || CFG_URL;
const ENV_KEY = (typeof window !== "undefined" && window.SUPABASE_ANON_KEY) || CFG_KEY;
const IS_CONFIGURED = !!(
  ENV_URL && ENV_KEY && typeof ENV_URL === "string" && typeof ENV_KEY === "string" &&
  ENV_URL.indexOf("YOUR_PROJECT") === -1 && ENV_KEY.indexOf("YOUR_ANON") === -1 &&
  ENV_URL.indexOf("https://") === 0 && ENV_URL.indexOf(".supabase.co") > 0
);

if (typeof window !== "undefined" && typeof console !== "undefined") {
  console.log("[Synergy v2] Supabase:", { configured: IS_CONFIGURED, schema: "v2 normalized" });
}

export const sb = IS_CONFIGURED
  ? createClient(ENV_URL, ENV_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "synergy-auth" } })
  : null;

export const SUPABASE_ACTIVE = !!sb;

const LK_EMPS = "synergy-emp-v3";
const LK_PROF = "synergy-profile-v1";
function lsGet(k){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch(_) { return null; } }
function lsSet(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(_){} }
function lsDel(k){ try { localStorage.removeItem(k); } catch(_){} }

// ── AUTH ──────────────────────────────────────────────────
function usernameToEmail(un){ return un.indexOf("@") >= 0 ? un : (un + "@synergy.local"); }

export async function authLogin(username, password) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ไม่ได้ตั้งค่า" }, local: true };
  const email = usernameToEmail(username);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { error };
  const prof = await fetchProfile();
  return { user: data.user, profile: prof };
}

export async function authLogout() {
  if (!SUPABASE_ACTIVE) return;
  lsDel(LK_PROF);
  await sb.auth.signOut();
}

// ── PIN (เก็บใน Supabase: ตาราง user_pins · RLS เจ้าของเท่านั้น) ──
export async function loadMyPins() {
  if (!SUPABASE_ACTIVE) return null;
  try {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data } = await sb.from("user_pins").select("pin_hash, salary_pin_hash").eq("id", user.id).maybeSingle();
    return { pinHash: (data && data.pin_hash) || null, salaryPinHash: (data && data.salary_pin_hash) || null };
  } catch (_) { return null; }
}
export async function saveMyPin(which, hash) {
  if (!SUPABASE_ACTIVE) return { error: "ไม่ได้ตั้งค่า Supabase" };
  try {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return { error: "ไม่มี session" };
    const row = { id: user.id, updated_at: new Date().toISOString() };
    if (which === "salary") row.salary_pin_hash = hash; else row.pin_hash = hash;
    const { error } = await sb.from("user_pins").upsert(row, { onConflict: "id" });
    return error ? { error: error.message } : { ok: true };
  } catch (e) { return { error: String(e) }; }
}

// ── PIN เงินเดือนกลางขององค์กร (ตรวจ/ตั้งฝั่ง server · hash ไม่ออกมา) ──
export async function verifySalaryPin(pin) {
  if (!SUPABASE_ACTIVE) return false;
  try { const { data, error } = await sb.rpc("verify_salary_pin", { p_pin: pin }); if (error) return false; return !!data; } catch (_) { return false; }
}
export async function setOrgSalaryPin(pin) {
  if (!SUPABASE_ACTIVE) return { error: "ไม่ได้ตั้งค่า Supabase" };
  try { const { error } = await sb.rpc("set_salary_pin", { p_pin: pin }); return error ? { error: error.message } : { ok: true }; } catch (e) { return { error: String(e) }; }
}
export async function salaryPinIsSet() {
  if (!SUPABASE_ACTIVE) return false;
  try { const { data } = await sb.rpc("salary_pin_is_set"); return !!data; } catch (_) { return false; }
}

// อ่าน CV ด้วย AI (Edge Function parse-cv → Gemini vision) → คืน JSON ที่สกัดได้
export async function parseCV(fileBase64, mimeType) {
  if (!SUPABASE_ACTIVE) return { error: "Supabase ไม่ได้ตั้งค่า" };
  try {
    const { data, error } = await sb.functions.invoke("parse-cv", { body: { fileBase64: fileBase64, mimeType: mimeType } });
    if (error) {
      let msg = error.message || String(error);
      try { const ctx = await error.context.json(); if (ctx && ctx.error) msg = ctx.error; } catch (_) {}
      return { error: msg };
    }
    return data;
  } catch (e) { return { error: String(e) }; }
}

export async function fetchProfile() {
  if (!SUPABASE_ACTIVE) return null;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data, error } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) { console.warn("fetchProfile:", error.message); return null; }
  if (data) {
    if (!data.available_roles || data.available_roles.length === 0) data.available_roles = data.role ? [data.role] : [];
    lsSet(LK_PROF, data);
  }
  return data;
}

export async function switchActiveRole(userId, newRole) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ไม่ได้ตั้งค่า" } };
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

// ═══════════════════════════════════════════════════════════
// V2 ROW → EMP shape (App.jsx เดิม)
// ═══════════════════════════════════════════════════════════
function v2RowToEmp(row, rel) {
  const r = row || {}; rel = rel || {};
  const px = r.profile_extra || {};
  const emp = {
    id: r.id, ec: r.ec,
    name: r.name || ((r.title ? r.title + " " : "") + (r.first_name || "") + " " + (r.last_name || "")).trim(),
    title: r.title || "", firstName: r.first_name || "", lastName: r.last_name || "",
    nameEn: r.name_en || "", nick: r.nick || "", pic: r.pic_url || "",
    sex: r.sex || "", idc: r.id_card_enc || "", dob: r.dob || "",
    zodiac: r.zodiac || "", blood: r.blood || "",
    company: r.company_code || "", dept: rel.dept_name || r.dept || "", pos: r.position || r.pos || "",
    lv: r.level || "PG 3", loc: r.location || "", et: r.employment_type || "ประจำ",
    sd: r.start_date || "", p60: r.probation_60 || "", p119: r.probation_119 || "",
    em: r.email || "", ph: r.phone_enc || "", line: r.line_id || "",
    addr1: r.address1 || "", addr2: r.address2 || "",
    ms: r.marital || "", rel: r.religion || "",
    group: r.group_name || "", recruitmentStartDate: r.recruitment_start_date || "",
    hireCost: r.hire_cost || 0, hireSource: r.hire_source || "",
    status: r.status || "active", noAutoSub: !!r.no_auto_sub,
    mgr: rel.mgr_ec || "",
    // คืนหัวหน้าทั้งหมดจาก jsonb ก่อน (หลัก+รอง) — fallback ไป mgr_id (คนเดียว) สำหรับข้อมูลเก่า
    managerIds: (Array.isArray(px.managerIds) && px.managerIds.length) ? px.managerIds : (r.mgr_id ? [r.mgr_id] : []),
    mbti: px.mbti || "", disc: px.disc || "", shirt: px.shirt || "",
    car: px.car || "", alg: px.alg || "",
    cs: Array.isArray(px.cs) && px.cs.length === 10 ? px.cs : [5,5,5,5,5,5,5,5,5,5],
    ssh: px.ssh || "", ssn: px.ssn || "",
    ck: px.ck || 0, ik: px.ik || 0, tk: px.tk || 0, kH: px.kH || [],
    egs: px.egs || 0, benefits: px.benefits || [], pendingChanges: px.pendingChanges || [],
  };
  // Related arrays
  emp.edu = (rel.edu || []).map(e => ({ id: "e_"+e.id, lv: e.edu_level||"", deg: e.degree||"", mj: e.major||"", ins: e.institution||"", gpa: e.gpa||"", yr: e.year_graduated||"" }));
  emp.exp = (rel.exp || []).map(x => ({ id: "x_"+x.id, co: x.company||"", ps: x.position||"", fr: x.date_from||"", to: x.date_to||"", sal: x.salary||"", rsn: x.reason_left||"" }));
  emp.cert = (rel.cert || []).map(c => ({ id: "c_"+c.id, nm: c.name||"", iss: c.issuer||"", dt: c.date_issued||"", exp: c.date_expiry||"" }));
  emp.lang = (rel.lang || []).map(l => ({ id: "l_"+l.id, nm: l.language||"", lv: l.level||"", sc: l.test_score||"" }));
  emp.licenses = (rel.licenses || []).map(x => ({ id: "lic_"+x.id, nm: x.name||"", no: x.license_no||"", iss: x.issuer||"", dt: x.date_issued||"", exp: x.date_expiry||"", status: x.status||"active" }));
  emp.hs = (rel.skills || []).filter(s => s.skill_type === "hard").map(s => ({ id: "hs_"+s.id, nm: s.skill_name, lv: s.current_level||0, rq: s.required_level||0 }));
  emp.ss = (rel.skills || []).filter(s => s.skill_type === "soft").map(s => ({ id: "ss_"+s.id, nm: s.skill_name, lv: s.current_level||0, rq: s.required_level||0 }));
  emp.trn = (rel.training || []).map(t => ({ id: "trn_"+t.id, nm: t.topic, dt: t.date_attended||"", hr: t.hours||0, tp: t.category||"", trn: t.instructor||"", res: t.result||"" }));
  // BU: อ่านตามลำดับที่เชื่อถือได้ — profile_extra (jsonb) → ตาราง bu_allocations → คอลัมน์ data เดิม
  emp.buAllocations =
    (Array.isArray(px.buAllocations) && px.buAllocations.length) ? px.buAllocations.map(b => ({ bu: b.bu, pct: b.pct != null ? b.pct : 100 })) :
    (Array.isArray(rel.bu) && rel.bu.length) ? rel.bu.map(b => ({ bu: b.bu_code, pct: b.pct||100 })) :
    (r.data && Array.isArray(r.data.buAllocations)) ? r.data.buAllocations.map(b => ({ bu: b.bu, pct: b.pct != null ? b.pct : 100 })) :
    [];
  // Comp
  const cc = rel.comp_current || {};
  emp.sal = Number(cc.salary_enc) || 0; emp.pa = Number(cc.position_allowance_enc) || 0;
  emp.dil = Number(cc.diligence_allowance_enc) || 0; emp.ot = cc.ot_hours || 0; emp.pvd = cc.pvd_pct || 5;
  emp.salH = (rel.salH || []).map(s => ({ dt: s.effective_date, amt: s.salary_enc, pct: s.pct_change, nt: s.reason }));
  emp.bon = (rel.bonuses || []).map(b => ({ yr: b.year, mo: b.months_paid }));
  emp.inc = (rel.incentives || []).map(i => ({ yr: i.year, nm: i.topic, m1:i.m1,m2:i.m2,m3:i.m3,m4:i.m4,m5:i.m5,m6:i.m6,m7:i.m7,m8:i.m8,m9:i.m9,m10:i.m10,m11:i.m11,m12:i.m12 }));
  emp.payslips = (rel.payslips || []).map(p => ({ period: p.period, gross: p.gross_enc, net: p.net_enc, tax: p.tax_enc, ss: p.ss_enc }));
  const pi = rel.pay_info || {};
  emp.bk = pi.bank_code || ""; emp.ba = pi.bank_acc_enc || "";
  emp.payInfo = { taxId: pi.tax_id_enc || "", ssNo: pi.ss_no_enc || "", pvdPct: pi.pvd_pct || 5, dependents: pi.dependents || 0, bankAcc: pi.bank_acc_enc || "", bankCode: pi.bank_code || "", bankBranch: pi.bank_branch || "" };
  // HR Ops
  emp.leaves = (rel.leaves || []).map(l => ({ id: "lv_"+l.id, tp: l.leave_type, fr: l.date_from, to: l.date_to, days: l.days, period: l.period, reason: l.reason, st: l.status, dt: l.request_date }));
  emp.lvBal = rel.leave_balance || { sick: 30, personal: 6, vacation: 6, maternity: 90, ordain: 15, military: 60, other: 0 };
  emp.timeRec = (rel.time_records || []).map(t => ({ dt: t.work_date, in1: t.time_in, out1: t.time_out, ot: t.ot_hours, status: t.status, note: t.notes }));
  emp.otReq = (rel.ot_reqs || []).map(o => ({ id: "ot_"+o.id, date: o.work_date, start: o.start_time, end: o.end_time, hours: o.hours, reason: o.reason, status: o.status }));
  emp.offsite = (rel.offsite || []).map(o => ({ id: "off_"+o.id, dateFrom: o.date_from, dateTo: o.date_to, location: o.location, purpose: o.purpose, transport: o.transport, cost: o.cost_estimate, status: o.status }));
  emp.shifts = (rel.shifts || []).map(s => ({ id: "sh_"+s.id, date: s.shift_date, shift: s.shift_name, start: s.start_time, end: s.end_time, type: s.shift_type }));
  emp.docReq = (rel.doc_reqs || []).map(d => ({ id: "dq_"+d.id, tp: d.doc_type, purpose: d.purpose, reqDt: d.request_date, st: d.status, note: d.notes }));
  // Perf
  const ai = rel.ai_adoption || {};
  emp.aiLevel = ai.ai_level || 0;
  emp.aiAns = { q1:ai.q1,q2:ai.q2,q3:ai.q3,q4:ai.q4,q5:ai.q5,q6:ai.q6,q7:ai.q7,q8:ai.q8,q9:ai.q9,q10:ai.q10 };
  emp.aiTools = ai.tools || []; emp.aiUseCases = ai.use_cases || [];
  emp.idp = px.idp || rel.idp || {};
  emp.discipline = (rel.discipline || []).map(d => ({ id: "d_"+d.id, date: d.date, type: d.type, category: d.category, description: d.description, actionTaken: d.action_taken, witness: d.witness, signedByEmp: d.signed_by_emp, signedByMgr: d.signed_by_mgr, loggedBy: d.logged_by, loggedAt: d.logged_at }));
  emp.appraisal = (rel.appraisals || []).map(a => ({ id: "a_"+a.id, period: a.period, reviewer: a.reviewer, rating: a.overall_rating, jobScores: a.job_scores, strengths: a.strengths, improvements: a.improvements, goals: a.goals, employeeComment: a.employee_comment }));
  emp.promo = (rel.promotions || []).map(p => ({ id: "p_"+p.id, date: p.promo_date, fromPos: p.from_position, toPos: p.to_position, fromLv: p.from_level, toLv: p.to_level, newSal: p.new_salary_enc, pct: p.salary_pct_increase, note: p.reason }));
  // Off-board / extras — map snake_case DB → camelCase legacy shape
  // resign: ใช้ px.resign (เก็บ Exit Interview ละเอียด: ratings+ความเห็น) ก่อน → fallback ตาราง resignations
  emp.resign = (px.resign && (px.resign.date || px.resign.summary || px.resign.ratings)) ? px.resign : (rel.resign ? {
    date: rel.resign.resign_date || "",
    reason: rel.resign.reason || "",
    subReason: rel.resign.sub_reason || "",
    nextCompany: rel.resign.next_company || "",
    exitInterview: rel.resign.exit_interview || "",
    rehire: rel.resign.eligible_rehire,
    type: rel.resign.resign_type || "voluntary",
  } : null);
  emp.onboard = px.onboard || rel.onboard || null;
  emp.baseline = px.baseline || null;
  emp.sig = px.sig || null;
  // Fallback: ถ้า status='resigned' แต่ไม่มี resignation row → สร้าง resign stub
  if (!emp.resign && r.status === "resigned") {
    emp.resign = { date: r.start_date || "9999-01-01", reason: "", type: "voluntary" };
  }
  emp.surveys = (rel.surveys || []).map(s => ({ id: "sv_"+s.id, date: s.survey_date, type: s.survey_type, topic: s.topic, avgScore: s.avg_score, assessor: s.assessor, relation: s.assessor_relation, source: s.source, comment: s.comment }));
  emp.egH = (rel.engagement_history || []).map(e => ({ yr: e.year, sc: e.score }));
  emp.act = (rel.activities || []).map(a => ({ nm: a.activity_name, dt: a.activity_date, cat: a.category }));
  emp.files = (rel.documents || []).map(f => ({ id: "f_"+f.id, name: f.name, type: f.doc_type, category: f.category, url: f.file_url, size: (f.file_size_kb||0) * 1024, uploadedAt: f.uploaded_at, uploadedBy: f.uploaded_by, note: f.notes }));
  if (rel.kpi_sheet) emp.kpiSheet = rel.kpi_sheet;
  if (px.kpiSheet) emp.kpiSheet = px.kpiSheet;   // จาก jsonb blob (ตรง shape แอป) มาก่อน
  return emp;
}

// ═══════════════════════════════════════════════════════════
// LOAD V2 — parallel fetch + merge
// ═══════════════════════════════════════════════════════════
async function loadEmployeesV2() {
  // Paginated fetch — PostgREST caps a single response at ~1000 rows, so page through with .range()
  // until a short page. Without this, tables >1000 rows (e.g. training_attendance) load partially,
  // and a subsequent per-employee save would DELETE the unseen rows. Returns {data,error} like a normal query.
  const fetchAll = async (t, opts) => {
    opts = opts || {};
    const cols = opts.select || "*";
    const PAGE = 1000; let from = 0; let all = []; let err = null;
    for (;;) {
      let q = sb.from(t).select(cols).range(from, from + PAGE - 1);
      if (opts.order) q = q.order(opts.order, { nullsFirst: false });
      const res = await q;
      if (res.error) { err = res.error; break; }
      const rows = res.data || [];
      all = all.concat(rows);
      if (rows.length < PAGE) break;
      from += PAGE;
      if (from > 500000) break; // hard safety stop
    }
    return { data: all, error: err };
  };
  const Q = (t) => fetchAll(t);
  const r = await Promise.all([
    fetchAll("employees", { order: "ec" }),
    Q("employee_education"), Q("employee_experience"), Q("employee_certificates"),
    Q("employee_languages"), Q("employee_licenses"), Q("employee_skills"), Q("training_attendance"),
    Q("compensation_current"), Q("salary_history"), Q("payslips"), Q("bonuses"), Q("incentives"), Q("pay_info"),
    Q("leaves"), Q("leave_balances"), Q("time_records"), Q("ot_requests"), Q("offsite_requests"), Q("shifts"), Q("document_requests"),
    Q("ai_adoption"), Q("discipline_records"), Q("appraisals"), Q("idp_plans"), Q("promotions"),
    Q("resignations"), Q("onboarding_checklists"), Q("surveys"), Q("engagement_history"), Q("activities"),
    Q("documents"), Q("bu_allocations"), fetchAll("departments", { select: "id,name" }),
    Q("kpi_sheets"), Q("kpi_entries"), Q("kpi_monthly"), Q("kpi_rubric_tiers"),
  ]);
  const [
    emps, edu, exp, cert, lang, licenses, skills, training,
    comp, salH, payslips, bonuses, incentives, payInfo,
    leaves, lvBal, timeRecs, otReqs, offsite, shifts, docReqs,
    ai, discipline, appraisals, idp, promo,
    resignations, onboarding, surveys, engagement, activities,
    documents, buAlloc, deps,
    kpiSheets, kpiEntries, kpiMonthly, kpiRubric
  ] = r.map(x => x.data || []);

  const byEmp = (arr) => { const m={}; arr.forEach(x=>{ if(!m[x.emp_id]) m[x.emp_id]=[]; m[x.emp_id].push(x); }); return m; };
  const byEmpOne = (arr) => { const m={}; arr.forEach(x=>{ m[x.emp_id]=x; }); return m; };
  const deptMap = {}; deps.forEach(d => { deptMap[d.id] = d.name; });
  const idToEc = {}; emps.forEach(e => { idToEc[e.id] = e.ec; });

  // KPI assembly
  const kpiByEmp = {};
  kpiSheets.forEach(s => {
    const entries = kpiEntries.filter(e => e.sheet_id === s.id).map(e => {
      const monthly = kpiMonthly.filter(m => m.entry_id === e.id);
      const monthMap = {};
      const MN = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
      MN.forEach((m, i) => {
        const f = monthly.find(x => x.month_no === i+1);
        monthMap[m] = { fc: f ? f.forecast : 0, actual: f ? f.actual : 0 };
      });
      return {
        id: "k_"+e.id, perspectiveId: e.perspective, category: e.category, name: e.name,
        unit: e.unit, period: e.period, weight: e.weight, aggregation: e.aggregation,
        h1Goal: e.h1_goal, h2Goal: e.h2_goal, subTargets: e.sub_targets || [],
        rubric: kpiRubric.filter(r => r.entry_id === e.id).map(r => ({ op: r.op, threshold: r.val_from, from: r.val_from, to: r.val_to, score: r.score })),
        monthly: monthMap
      };
    });
    kpiByEmp[s.emp_id] = {
      year: s.year, position: s.position, status: s.status,
      perspectives: [
        { id:"corp",  name:"Corporate",  weight:75, kpis: entries.filter(k => k.perspectiveId === "corporate") },
        { id:"indiv", name:"Individual", weight:25, kpis: entries.filter(k => k.perspectiveId === "individual") },
      ],
      approvers: s.approvers || [], overallScore: s.overall_score, grade: s.grade,
      createdAt: s.created_at, updatedAt: s.updated_at,
    };
  });

  // ── Debug: count load result ──
  console.log("[v2 load]", {
    employees: emps.length,
    employees_active: emps.filter(e => e.status !== "resigned").length,
    employees_resigned: emps.filter(e => e.status === "resigned").length,
    resignations: resignations.length,
    departments: deps.length,
    bu_alloc: buAlloc.length,
    errors: r.map((x,i) => x.error ? "[" + i + "] " + x.error.message : null).filter(Boolean),
  });
  if (emps.length < 30) {
    console.warn("[v2 load] ⚠ พนักงานในระบบน้อยกว่า 30 คน — น่าจะมีปัญหา RLS หรือ migration ไม่ครบ");
  }
  const eduM=byEmp(edu), expM=byEmp(exp), certM=byEmp(cert), langM=byEmp(lang), licM=byEmp(licenses);
  const skillsM=byEmp(skills), trainM=byEmp(training);
  const salHM=byEmp(salH), payslipsM=byEmp(payslips), bonusesM=byEmp(bonuses), incentivesM=byEmp(incentives);
  const leavesM=byEmp(leaves), timeRecsM=byEmp(timeRecs), otReqsM=byEmp(otReqs);
  const offsiteM=byEmp(offsite), shiftsM=byEmp(shifts), docReqsM=byEmp(docReqs);
  const disciplineM=byEmp(discipline), appraisalsM=byEmp(appraisals), promoM=byEmp(promo);
  const surveysM=byEmp(surveys), engagementM=byEmp(engagement), activitiesM=byEmp(activities);
  const documentsM=byEmp(documents), buM=byEmp(buAlloc);
  const compM=byEmpOne(comp), payInfoM=byEmpOne(payInfo), lvBalM=byEmpOne(lvBal);
  const aiM=byEmpOne(ai), idpM=byEmpOne(idp), resignM=byEmpOne(resignations), onboardM=byEmpOne(onboarding);

  return emps.map(row => v2RowToEmp(row, {
    dept_name: deptMap[row.dept_id], mgr_ec: idToEc[row.mgr_id],
    edu: eduM[row.id], exp: expM[row.id], cert: certM[row.id], lang: langM[row.id],
    licenses: licM[row.id], skills: skillsM[row.id], training: trainM[row.id],
    comp_current: compM[row.id], salH: salHM[row.id], payslips: payslipsM[row.id],
    bonuses: bonusesM[row.id], incentives: incentivesM[row.id], pay_info: payInfoM[row.id],
    leaves: leavesM[row.id], leave_balance: lvBalM[row.id],
    time_records: timeRecsM[row.id], ot_reqs: otReqsM[row.id],
    offsite: offsiteM[row.id], shifts: shiftsM[row.id], doc_reqs: docReqsM[row.id],
    ai_adoption: aiM[row.id], discipline: disciplineM[row.id], appraisals: appraisalsM[row.id],
    idp: idpM[row.id], promotions: promoM[row.id],
    resign: resignM[row.id], onboard: onboardM[row.id],
    surveys: surveysM[row.id], engagement_history: engagementM[row.id], activities: activitiesM[row.id],
    documents: documentsM[row.id], bu: buM[row.id], kpi_sheet: kpiByEmp[row.id],
  }));
}

// ═══════════════════════════════════════════════════════════
// SAVE V2 — split per module (fix timeout 500)
// ═══════════════════════════════════════════════════════════

// Resolve manager value (ec or id) → employees.id
// ec→id map can be pre-built and passed to avoid extra queries
async function resolveMgrId(rawValue, ecToIdMap) {
  if (!rawValue) return null;
  // ถ้ามี map พร้อม → ลอง ec match ก่อน
  if (ecToIdMap) {
    if (ecToIdMap[rawValue]) return ecToIdMap[rawValue]; // ec → id
    // อาจส่งเป็น id ตรง ๆ มาแล้ว — ตรวจว่า id valid
    if (Object.values(ecToIdMap).indexOf(rawValue) >= 0) return rawValue;
  }
  // ไม่มี map → query DB เพื่อ resolve (ใช้กับ single save)
  try {
    const { data } = await sb.from("employees")
      .select("id")
      .or(`ec.eq.${rawValue},id.eq.${rawValue}`)
      .limit(1);
    return (data && data[0] && data[0].id) || null;
  } catch (e) {
    return null;
  }
}

async function buildEcToIdMap() {
  try {
    const { data } = await sb.from("employees").select("id, ec");
    const map = {};
    (data || []).forEach(r => { if (r.ec) map[r.ec] = r.id; });
    return map;
  } catch (e) {
    return {};
  }
}

async function saveEmployeeV2(emp, ecToIdMap) {
  if (!emp || !emp.id) return { error: { message: "missing emp.id" } };
  const mgrRaw = (emp.managerIds && emp.managerIds[0]) || null;
  const mgrIdResolved = mgrRaw ? await resolveMgrId(mgrRaw, ecToIdMap) : null;
  const profileExtra = {
    mbti: emp.mbti, disc: emp.disc, shirt: emp.shirt, car: emp.car, alg: emp.alg,
    cs: emp.cs, ssh: emp.ssh, ssn: emp.ssn,
    ck: emp.ck, ik: emp.ik, tk: emp.tk, kH: emp.kH, egs: emp.egs,
    benefits: emp.benefits, pendingChanges: emp.pendingChanges,
    // เก็บ object ซับซ้อนที่ไม่ตรง schema ตารางแยก → เก็บทั้งก้อนใน jsonb (round-trip ตรง)
    idp: emp.idp || null, onboard: emp.onboard || null, kpiSheet: emp.kpiSheet || null,
    baseline: emp.baseline || null, sig: emp.sig || null,
    // เก็บ buAllocations ใน jsonb ด้วย (ตาราง bu_allocations แยกพึ่งไม่ได้ — RLS/insert พลาดบางแถว) → อ่านกลับเสถียร
    buAllocations: Array.isArray(emp.buAllocations) ? emp.buAllocations : [],
    // เก็บ resign แบบเต็ม (Exit Interview: คะแนน 8 ข้อ + ความเห็น) — ตาราง resignations ไม่มีคอลัมน์รองรับ
    resign: emp.resign || null,
    // เก็บหัวหน้าทั้งหมด (หลัก+รอง) ใน jsonb — column mgr_id เก็บได้แค่คนเดียว
    // ถ้าไม่เก็บ array นี้ หัวหน้ารอง (เส้นประ) จะหายตอนรีโหลดจากคลาวด์
    managerIds: (emp.managerIds && emp.managerIds.length) ? emp.managerIds : (emp.managerId ? [emp.managerId] : []),
  };
  const coreRow = {
    id: emp.id, ec: emp.ec,
    title: emp.title || null,
    first_name: emp.firstName || (emp.name||"").split(" ")[0] || "",
    last_name: emp.lastName || (emp.name||"").split(" ").slice(1).join(" ") || "",
    name_en: emp.nameEn || null, nick: emp.nick || null, pic_url: emp.pic || null,
    dob: emp.dob || null, sex: emp.sex || null, blood: emp.blood || null,
    marital: emp.ms || null, religion: emp.rel || null, zodiac: emp.zodiac || null,
    id_card_enc: emp.idc || null,
    company_code: emp.company || null, position: emp.pos || null, level: emp.lv || null,
    // ⚠️ แผนก: ต้องเขียนคอลัมน์ dept (text) ไม่งั้นแก้แผนกในผังแล้วไม่ขึ้นคลาวด์ → รีโหลดเด้งกลับแผนกเดิม
    //    ตั้ง dept_id = null เพื่อให้ตอนอ่านใช้ค่า dept (text) ที่เพิ่งบันทึก (ไม่ถูก join เก่าทับ)
    dept: emp.dept || null, dept_id: null,
    group_name: emp.group || null, location: emp.loc || null,
    employment_type: emp.et || "ประจำ",
    start_date: emp.sd || null, probation_60: emp.p60 || null, probation_119: emp.p119 || null,
    email: emp.em || null, phone_enc: emp.ph || null, line_id: emp.line || null,
    address1: emp.addr1 || null, address2: emp.addr2 || null,
    mgr_id: mgrIdResolved,
    no_auto_sub: !!emp.noAutoSub,
    recruitment_start_date: emp.recruitmentStartDate || null,
    hire_cost: emp.hireCost || 0, hire_source: emp.hireSource || null,
    status: emp.status || (emp.resign && emp.resign.date ? "resigned" : "active"),
    profile_extra: profileExtra,
  };
  const replaceArr = async (table, items) => {
    await sb.from(table).delete().eq("emp_id", emp.id);
    if (items && items.length) await sb.from(table).insert(items);
  };
  const tasks = [];
  // .select("id") → ตรวจว่าเขียนติดจริง (ถ้า RLS บล็อก/ไม่มีสิทธิ์ จะได้ data ว่าง = เขียนไม่ติด)
  tasks.push(sb.from("employees").upsert(coreRow, { onConflict: "id" }).select("id"));
  if (Array.isArray(emp.edu)) tasks.push(replaceArr("employee_education", emp.edu.map((e,i) => ({ emp_id: emp.id, edu_level: e.lv, degree: e.deg, major: e.mj, institution: e.ins, gpa: Number(e.gpa)||null, year_graduated: Number(e.yr)||null, display_order: i }))));
  if (Array.isArray(emp.exp)) tasks.push(replaceArr("employee_experience", emp.exp.map((x,i) => ({ emp_id: emp.id, company: x.co, position: x.ps, date_from: x.fr || null, date_to: x.to || null, salary: x.sal, reason_left: x.rsn, display_order: i }))));
  if (Array.isArray(emp.cert)) tasks.push(replaceArr("employee_certificates", emp.cert.map(c => ({ emp_id: emp.id, name: c.nm, issuer: c.iss, date_issued: c.dt || null, date_expiry: c.exp || null }))));
  if (Array.isArray(emp.lang)) tasks.push(replaceArr("employee_languages", emp.lang.map(l => ({ emp_id: emp.id, language: l.nm, level: l.lv, test_score: l.sc }))));
  if (Array.isArray(emp.hs) || Array.isArray(emp.ss)) {
    const allSkills = [];
    (emp.hs || []).forEach(s => { if (s.nm) allSkills.push({ emp_id: emp.id, skill_type: "hard", skill_name: s.nm, current_level: s.lv||0, required_level: s.rq||null }); });
    (emp.ss || []).forEach(s => { if (s.nm) allSkills.push({ emp_id: emp.id, skill_type: "soft", skill_name: s.nm, current_level: s.lv||0, required_level: s.rq||null }); });
    tasks.push(replaceArr("employee_skills", allSkills));
  }
  if (Array.isArray(emp.trn)) tasks.push(replaceArr("training_attendance", emp.trn.map(t => ({ emp_id: emp.id, topic: t.nm, instructor: t.trn, date_attended: t.dt || new Date().toISOString().slice(0,10), hours: Number(t.hr)||0, category: t.tp, result: t.res }))));
  tasks.push(sb.from("compensation_current").upsert({ emp_id: emp.id, salary_enc: String(emp.sal || 0), position_allowance_enc: String(emp.pa || 0), diligence_allowance_enc: String(emp.dil || 0), ot_hours: emp.ot || 0, pvd_pct: emp.pvd || 5 }, { onConflict: "emp_id" }));
  if (emp.payInfo || emp.bk || emp.ba || emp.ssn) {
    const pi = emp.payInfo || {};
    tasks.push(sb.from("pay_info").upsert({ emp_id: emp.id, tax_id_enc: pi.taxId, ss_no_enc: pi.ssNo || emp.ssn, pvd_pct: pi.pvdPct || emp.pvd || 5, dependents: pi.dependents || 0, bank_code: pi.bankCode || emp.bk, bank_acc_enc: pi.bankAcc || emp.ba, bank_branch: pi.bankBranch, hospital_ss: emp.ssh }, { onConflict: "emp_id" }));
  }
  if (emp.lvBal) tasks.push(sb.from("leave_balances").upsert({ emp_id: emp.id, year: new Date().getFullYear(), sick: emp.lvBal.sick, personal: emp.lvBal.personal, vacation: emp.lvBal.vacation, maternity: emp.lvBal.maternity, ordain: emp.lvBal.ordain, military: emp.lvBal.military, other: emp.lvBal.other }, { onConflict: "emp_id" }));
  if (emp.aiAns || emp.aiLevel) {
    const a = emp.aiAns || {};
    tasks.push(sb.from("ai_adoption").upsert({ emp_id: emp.id, ai_level: emp.aiLevel || 0, q1: a.q1||0, q2: a.q2||0, q3: a.q3||0, q4: a.q4||0, q5: a.q5||0, q6: a.q6||0, q7: a.q7||0, q8: a.q8||0, q9: a.q9||0, q10: a.q10||0, tools: emp.aiTools || [], use_cases: emp.aiUseCases || [], last_assessed: new Date().toISOString() }, { onConflict: "emp_id" }));
  }
  if (emp.resign && emp.resign.date) tasks.push(sb.from("resignations").upsert({ emp_id: emp.id, resign_date: emp.resign.date, reason: emp.resign.reason, sub_reason: emp.resign.subReason, next_company: emp.resign.nextCompany, exit_interview: (typeof emp.resign.exitInterview === "string" ? emp.resign.exitInterview : (emp.resign.ratings ? "completed" : "")), eligible_rehire: emp.resign.rehire, resign_type: emp.resign.type || "voluntary" }, { onConflict: "emp_id" }));
  if (Array.isArray(emp.buAllocations)) tasks.push(replaceArr("bu_allocations", emp.buAllocations.filter(b => b.bu).map(b => ({ emp_id: emp.id, bu_code: b.bu, pct: b.pct || 100 }))));
  // ── เพิ่มให้ครบทุกแท็บ: เซฟ array tables ที่เหลือ (กรองแถวที่ขาดฟิลด์บังคับออก กันชน NOT NULL) ──
  if (Array.isArray(emp.licenses)) tasks.push(replaceArr("employee_licenses", emp.licenses.filter(x => x.nm).map(x => ({ emp_id: emp.id, name: x.nm, license_no: x.no || null, issuer: x.iss || null, date_issued: x.dt || null, date_expiry: x.exp || null, status: x.status || "active" }))));
  if (Array.isArray(emp.salH)) tasks.push(replaceArr("salary_history", emp.salH.filter(s => s.dt).map(s => ({ emp_id: emp.id, effective_date: s.dt, salary_enc: s.amt != null ? String(s.amt) : null, pct_change: Number(s.pct) || null, reason: s.nt || null }))));
  if (Array.isArray(emp.bon)) tasks.push(replaceArr("bonuses", emp.bon.filter(b => Number(b.yr) > 0).map(b => ({ emp_id: emp.id, year: Number(b.yr), months_paid: b.mo != null ? Number(b.mo) : null }))));
  if (Array.isArray(emp.inc)) tasks.push(replaceArr("incentives", emp.inc.filter(i => Number(i.yr) > 0 && i.nm).map(i => ({ emp_id: emp.id, year: Number(i.yr), topic: i.nm, m1:i.m1,m2:i.m2,m3:i.m3,m4:i.m4,m5:i.m5,m6:i.m6,m7:i.m7,m8:i.m8,m9:i.m9,m10:i.m10,m11:i.m11,m12:i.m12 }))));
  if (Array.isArray(emp.payslips)) tasks.push(replaceArr("payslips", emp.payslips.filter(p => p.period).map(p => ({ emp_id: emp.id, period: p.period, gross_enc: p.gross != null ? String(p.gross) : null, net_enc: p.net != null ? String(p.net) : null, tax_enc: p.tax != null ? String(p.tax) : null, ss_enc: p.ss != null ? String(p.ss) : null }))));
  if (Array.isArray(emp.leaves)) tasks.push(replaceArr("leaves", emp.leaves.filter(l => l.tp && l.fr && l.to).map(l => ({ emp_id: emp.id, leave_type: l.tp, date_from: l.fr, date_to: l.to, days: Number(l.days) || 0, period: l.period || null, reason: l.reason || null, status: l.st || "pending", request_date: l.dt || null }))));
  if (Array.isArray(emp.timeRec)) tasks.push(replaceArr("time_records", emp.timeRec.filter(t => t.dt).map(t => ({ emp_id: emp.id, work_date: t.dt, time_in: t.in1 || null, time_out: t.out1 || null, ot_hours: Number(t.ot) || 0, status: t.status || null, notes: t.note || null }))));
  if (Array.isArray(emp.otReq)) tasks.push(replaceArr("ot_requests", emp.otReq.filter(o => o.date).map(o => ({ emp_id: emp.id, work_date: o.date, start_time: o.start || null, end_time: o.end || null, hours: Number(o.hours) || null, reason: o.reason || null, status: o.status || "pending" }))));
  if (Array.isArray(emp.offsite)) tasks.push(replaceArr("offsite_requests", emp.offsite.filter(o => o.dateFrom && o.dateTo).map(o => ({ emp_id: emp.id, date_from: o.dateFrom, date_to: o.dateTo, location: o.location || null, purpose: o.purpose || null, transport: o.transport || null, cost_estimate: Number(o.cost) || null, status: o.status || "pending" }))));
  if (Array.isArray(emp.shifts)) tasks.push(replaceArr("shifts", emp.shifts.filter(s => s.date).map(s => ({ emp_id: emp.id, shift_date: s.date, shift_name: s.shift || null, start_time: s.start || null, end_time: s.end || null, shift_type: s.type || "normal" }))));
  if (Array.isArray(emp.docReq)) tasks.push(replaceArr("document_requests", emp.docReq.filter(d => d.tp).map(d => ({ emp_id: emp.id, doc_type: d.tp, purpose: d.purpose || null, request_date: d.reqDt || null, status: d.st || "pending", notes: d.note || null }))));
  if (Array.isArray(emp.discipline)) tasks.push(replaceArr("discipline_records", emp.discipline.filter(d => d.date && d.type).map(d => ({ emp_id: emp.id, date: d.date, type: d.type, category: d.category || null, description: d.description || null, action_taken: d.actionTaken || null, witness: d.witness || null, signed_by_emp: !!d.signedByEmp, signed_by_mgr: !!d.signedByMgr, logged_by: d.loggedBy || null, logged_at: d.loggedAt || null }))));
  if (Array.isArray(emp.appraisal)) tasks.push(replaceArr("appraisals", emp.appraisal.filter(a => a.period).map(a => ({ emp_id: emp.id, period: a.period, reviewer: a.reviewer || null, overall_rating: Number(a.rating) || null, job_scores: a.jobScores || {}, strengths: a.strengths || null, improvements: a.improvements || null, goals: a.goals || null, employee_comment: a.employeeComment || null }))));
  if (Array.isArray(emp.promo)) tasks.push(replaceArr("promotions", emp.promo.filter(p => p.date).map(p => ({ emp_id: emp.id, promo_date: p.date, from_position: p.fromPos || null, to_position: p.toPos || null, from_level: p.fromLv || null, to_level: p.toLv || null, new_salary_enc: p.newSal != null ? String(p.newSal) : null, salary_pct_increase: Number(p.pct) || null, reason: p.note || null }))));
  if (Array.isArray(emp.surveys)) tasks.push(replaceArr("surveys", emp.surveys.filter(s => s.type && s.date).map(s => ({ emp_id: emp.id, survey_type: s.type, survey_date: s.date, topic: s.topic || null, assessor: s.assessor || null, assessor_relation: s.relation || null, avg_score: Number(s.avgScore) || null, source: s.source || null, comment: s.comment || null }))));
  if (Array.isArray(emp.egH)) tasks.push(replaceArr("engagement_history", emp.egH.filter(e => Number(e.yr) > 0).map(e => ({ emp_id: emp.id, year: Number(e.yr), score: Number(e.sc) || null }))));
  if (Array.isArray(emp.act)) tasks.push(replaceArr("activities", emp.act.filter(a => a.nm).map(a => ({ emp_id: emp.id, activity_name: a.nm, activity_date: a.dt || null, category: a.cat || null }))));
  if (Array.isArray(emp.files)) tasks.push(replaceArr("documents", emp.files.filter(f => f.name && f.url).map(f => ({ emp_id: emp.id, name: f.name, doc_type: f.type || null, category: f.category || null, file_url: f.url, file_size_kb: f.size ? Math.round(f.size / 1024) : null, uploaded_at: f.uploadedAt || null, uploaded_by: f.uploadedBy || null, notes: f.note || null }))));
  const results = await Promise.allSettled(tasks);
  const errors = results.filter(r => r.status === "rejected" || (r.value && r.value.error));
  if (errors.length > 0) console.warn("[saveEmployeeV2]", emp.ec, "partial errors:", errors.length);
  // tasks[0] = employees upsert (.select). ถ้า data ว่าง = เขียนไม่ติด (RLS/ไม่มีสิทธิ์)
  const coreRes = results[0];
  const coreWritten = coreRes && coreRes.status === "fulfilled" && coreRes.value && !coreRes.value.error
    && Array.isArray(coreRes.value.data) && coreRes.value.data.length > 0;
  return { ok: errors.length === 0, partialErrors: errors.length, coreWritten: coreWritten };
}

// ═══════════════════════════════════════════════════════════
// PUBLIC API (backward compatible — App.jsx ไม่ต้องแก้)
// ═══════════════════════════════════════════════════════════
export async function loadEmployees() {
  if (!SUPABASE_ACTIVE) return null;
  try {
    const list = await loadEmployeesV2();
    // 🛡️ SAFETY: ถ้า cloud ว่าง (ยังไม่ push ขึ้น / ดึงไม่เห็นเพราะ RLS / ยังไม่ login)
    //    ห้ามเขียนทับ local cache ที่มีข้อมูลอยู่ → คืน null ให้ caller fallback ไปใช้ local
    //    (กันข้อมูลหายจากการที่ cloud ว่างไปทับ local 58 คน)
    if (!list || list.length === 0) {
      const cached = lsGet(LK_EMPS);
      if (cached && cached.emps && cached.emps.length > 0) {
        console.warn("[Synergy] Cloud employees ว่าง — คงข้อมูล local ไว้ (ไม่เขียนทับ)");
        return null;
      }
      return list; // ทั้ง cloud และ local ว่าง → ไม่มีอะไรให้เสีย
    }
    lsSet(LK_EMPS, { emps: list });
    return list;
  } catch (e) {
    console.warn("loadEmployees v2 failed:", e.message);
    return null;
  }
}

export async function upsertEmployee(emp) {
  if (!SUPABASE_ACTIVE) return { local: true };
  return await saveEmployeeV2(emp);
}

export async function deleteEmployee(id) {
  if (!SUPABASE_ACTIVE) return { local: true };
  const { error } = await sb.from("employees").delete().eq("id", id);
  if (error) return { error };
  return { ok: true };
}

/** คืน session ปัจจุบัน (null ถ้าไม่ได้ login / หมดอายุ) — ใช้เช็คก่อนเซฟ cloud */
export async function getAuthSession() {
  if (!SUPABASE_ACTIVE) return null;
  try { const { data } = await sb.auth.getSession(); return data || null; } catch (e) { return null; }
}

export async function bulkSaveEmployees(emps) {
  if (!SUPABASE_ACTIVE) return { local: true };
  if (!emps || !emps.length) return { ok: true };
  // Build ec→id map once เพื่อ resolve mgr_id แบบไม่ต้อง query ทุกคน
  // ถ้า emps ใน batch มี ec/id ครบแล้ว → ใช้จาก batch (เร็วกว่า)
  const ecToIdMap = {};
  emps.forEach(e => { if (e.ec && e.id) ecToIdMap[e.ec] = e.id; });
  // เติม map จาก DB เผื่อ manager ไม่อยู่ใน batch
  try {
    const { data } = await sb.from("employees").select("id, ec");
    (data || []).forEach(r => { if (r.ec && !ecToIdMap[r.ec]) ecToIdMap[r.ec] = r.id; });
  } catch (e) {}
  const CONCURRENCY = 3;
  let saved = 0, failed = 0, written = 0;
  for (let i = 0; i < emps.length; i += CONCURRENCY) {
    const batch = emps.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(batch.map(e => saveEmployeeV2(e, ecToIdMap)));
    results.forEach(r => {
      if (r.status === "fulfilled" && r.value.ok) saved++; else failed++;
      if (r.status === "fulfilled" && r.value.coreWritten) written++;
    });
  }
  // written === 0 ทั้งที่มีคนให้เซฟ = เขียนคลาวด์ไม่ติดเลย (สิทธิ์/RLS/ไม่มี session)
  const blocked = (emps.length > 0 && written === 0);
  // ── Reconcile: ลบพนักงานในคลาวด์ที่ "ไม่มีในรายชื่อปัจจุบัน" → คลาวด์ตรงกับเครื่องเสมอ ──
  //    (กันบั๊ก: เพิ่ม/ลบในเครื่องแล้วของเก่าค้างในคลาวด์ พอรีโหลดกลับมา เช่น "พนักงานใหม่" ว่าง ๆ)
  //    ทำเฉพาะเมื่อเขียนติดจริง (written>0 = มี session/สิทธิ์) + มีตัวกันลบพลาดถ้า local ดูไม่ครบ
  let removed = 0;
  if (written > 0 && !blocked) {
    try {
      const localIds = {};
      emps.forEach(e => { if (e.id) localIds[e.id] = true; });
      const { data: cloudRows } = await sb.from("employees").select("id");
      const toDelete = (cloudRows || []).map(r => r.id).filter(id => id && !localIds[id]);
      // safety: ลบได้ไม่เกินจำนวนที่เก็บไว้ (กันเคส local โหลดมาไม่ครบแล้วลบยกชุด)
      if (toDelete.length > 0 && toDelete.length <= Math.max(emps.length, 10)) {
        for (let j = 0; j < toDelete.length; j += 5) {
          const chunk = toDelete.slice(j, j + 5);
          const { error: delErr } = await sb.from("employees").delete().in("id", chunk);
          if (!delErr) removed += chunk.length;
        }
      }
    } catch (e) {}
  }
  return { ok: failed === 0 && !blocked, saved, failed, written, blocked, removed };
}

export async function writeAudit(empId, action, changes) {
  if (!SUPABASE_ACTIVE) return;
  try {
    await sb.from("audit_log").insert({ target_type: "employee", target_id: empId, action: action, after_data: changes });
  } catch (e) {}
}

export function subscribeEmployees(onChange) {
  if (!SUPABASE_ACTIVE) return function () {};
  const channel = sb.channel("emp-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "employees" }, onChange)
    .subscribe();
  return function unsubscribe() { sb.removeChannel(channel); };
}

// ── PASSWORD MANAGEMENT ──────────────────────────────────
export async function requestPasswordReset(email) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ไม่ได้ตั้งค่า" } };
  if (!email) return { error: { message: "กรุณากรอก email" } };
  const { error } = await sb.auth.resetPasswordForEmail(email.trim());
  if (error) return { error };
  return { ok: true };
}

export async function applyPasswordResetFromUrl(urlString, newPassword) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ไม่ได้ตั้งค่า" } };
  if (!urlString || !newPassword) return { error: { message: "กรุณากรอกให้ครบ" } };
  try {
    var u; try { u = new URL(urlString.trim()); } catch (_) { return { error: { message: "URL ไม่ถูกต้อง" } }; }
    var hash = u.hash && u.hash.startsWith("#") ? u.hash.slice(1) : (u.hash || "");
    var params = new URLSearchParams(hash);
    var access_token = params.get("access_token");
    var refresh_token = params.get("refresh_token");
    var code = params.get("code") || new URLSearchParams(u.search).get("code");
    if (access_token) {
      const { error: sErr } = await sb.auth.setSession({ access_token, refresh_token: refresh_token || "" });
      if (sErr) return { error: sErr };
    } else if (code) {
      const { error: eErr } = await sb.auth.exchangeCodeForSession(code);
      if (eErr) return { error: eErr };
    } else return { error: { message: "ไม่พบ token ใน URL" } };
    const { error: uErr } = await sb.auth.updateUser({ password: newPassword });
    if (uErr) return { error: uErr };
    await sb.auth.signOut();
    return { ok: true };
  } catch (e) { return { error: { message: (e && e.message) || "เกิดข้อผิดพลาด" } }; }
}

export async function changeOwnPassword(currentPassword, newPassword) {
  if (!SUPABASE_ACTIVE) return { error: { message: "Supabase ไม่ได้ตั้งค่า" } };
  if (!currentPassword || !newPassword) return { error: { message: "กรุณากรอกรหัสเก่าและรหัสใหม่" } };
  if (newPassword.length < 12) return { error: { message: "รหัสใหม่ต้องยาว 12+ ตัว" } };
  const { data: userData } = await sb.auth.getUser();
  if (!userData || !userData.user) return { error: { message: "กรุณา login ก่อน" } };
  const { error: reAuthErr } = await sb.auth.signInWithPassword({ email: userData.user.email, password: currentPassword });
  if (reAuthErr) return { error: { message: "รหัสผ่านเก่าไม่ถูกต้อง" } };
  const { error } = await sb.auth.updateUser({ password: newPassword });
  if (error) return { error };
  return { ok: true };
}

export function statusText() {
  if (!SUPABASE_ACTIVE) return "⚠️ โหมด Local (ยังไม่เชื่อม Supabase)";
  return "☁️ เชื่อม Supabase v2 (normalized)";
}

// ═══════════════════════════════════════════════════════════
// FILE STORAGE (Supabase Storage bucket "hr-files")
//   ใช้กับ Document Library + per-employee File Vault
//   เก็บไฟล์จริงใน Storage (ไม่ใช่ base64 ในตาราง) → เบา/ปลอดภัย/ข้ามเครื่อง
// ═══════════════════════════════════════════════════════════
const HR_BUCKET = "hr-files";

/** อัปไฟล์ขึ้น Storage → คืน { path } (หรือ { error }) */
export async function uploadFile(path, fileOrBlob, contentType) {
  if (!SUPABASE_ACTIVE) return { error: "Supabase ไม่ได้ตั้งค่า" };
  try {
    const { error } = await sb.storage.from(HR_BUCKET).upload(path, fileOrBlob, {
      upsert: true,
      contentType: contentType || (fileOrBlob && fileOrBlob.type) || "application/octet-stream",
    });
    if (error) return { error: error.message || String(error) };
    return { path: path };
  } catch (e) { return { error: String(e) }; }
}

/** ขอ signed URL (เปิด/ดาวน์โหลดไฟล์ private) อายุ 1 ชม. */
export async function getFileUrl(path, expiresSec) {
  if (!SUPABASE_ACTIVE || !path) return { error: "no path" };
  try {
    const { data, error } = await sb.storage.from(HR_BUCKET).createSignedUrl(path, expiresSec || 3600);
    if (error) return { error: error.message || String(error) };
    return { url: data.signedUrl };
  } catch (e) { return { error: String(e) }; }
}

/** ดาวน์โหลดไฟล์เป็น Blob (สำหรับ download/preview ในเครื่อง) */
export async function downloadFile(path) {
  if (!SUPABASE_ACTIVE || !path) return { error: "no path" };
  try {
    const { data, error } = await sb.storage.from(HR_BUCKET).download(path);
    if (error) return { error: error.message || String(error) };
    return { blob: data };
  } catch (e) { return { error: String(e) }; }
}

export async function deleteFile(path) {
  if (!SUPABASE_ACTIVE || !path) return { ok: true };
  try {
    const { error } = await sb.storage.from(HR_BUCKET).remove([path]);
    if (error) return { error: error.message || String(error) };
    return { ok: true };
  } catch (e) { return { error: String(e) }; }
}

// ── DOCUMENT LIBRARY (cloud) — metadata ในตาราง doc_library, ไฟล์ใน Storage ──
function docLibRowToRec(r) {
  return {
    id: r.id, name: r.name, fileSize: r.file_size, fileType: r.file_type,
    category: r.category, dept: r.dept, version: r.version, code: r.code,
    effDate: r.eff_date, status: r.status, storagePath: r.storage_path,
    uploadedAt: r.uploaded_at, uploadedBy: r.uploaded_by, cloud: true,
  };
}

/** ดึงรายการไฟล์ทั้งหมดจากคลาวด์ (metadata เท่านั้น) */
export async function docLibCloudList() {
  if (!SUPABASE_ACTIVE) return { error: "offline" };
  try {
    const { data, error } = await sb.from("doc_library").select("*").order("uploaded_at", { ascending: false });
    if (error) return { error: error.message || String(error) };
    return { items: (data || []).map(docLibRowToRec) };
  } catch (e) { return { error: String(e) }; }
}

/** อัปไฟล์ Document Library ขึ้นคลาวด์ (Storage + เขียน metadata) */
export async function docLibCloudUpload(rec, fileOrBlob) {
  if (!SUPABASE_ACTIVE) return { error: "offline" };
  const safe = String(rec.name || "file").replace(/[^\w.\-]+/g, "_");
  const path = "doclib/" + rec.id + "/" + safe;
  const up = await uploadFile(path, fileOrBlob, rec.fileType);
  if (up.error) return { error: up.error };
  try {
    const { error } = await sb.from("doc_library").upsert({
      id: rec.id, name: rec.name, file_size: rec.fileSize || (fileOrBlob && fileOrBlob.size) || 0,
      file_type: rec.fileType, category: rec.category, dept: rec.dept || null,
      version: rec.version || null, code: rec.code || null, eff_date: rec.effDate || null,
      status: rec.status || "active", storage_path: path,
      uploaded_at: rec.uploadedAt || Date.now(), uploaded_by: rec.uploadedBy || null,
    }, { onConflict: "id" });
    if (error) { await deleteFile(path); return { error: error.message || String(error) }; }
    return { ok: true, path: path };
  } catch (e) { return { error: String(e) }; }
}

// ── วันเกิดเพื่อนร่วมแผนก (PDPA-safe) — คืนเฉพาะชื่อ/ชื่อเล่น/วันเกิด ผ่าน RPC ──
export async function loadDeptBirthdays() {
  if (!SUPABASE_ACTIVE) return { error: "offline" };
  try {
    const { data, error } = await sb.rpc("dept_birthdays");
    if (error) return { error: error.message || String(error) };
    return { items: (data || []).map(function(r){
      return { id: r.ec, ec: r.ec, name: r.name, nick: r.nick, dob: r.dob, dept: r.dept, pos: r.pos };
    }) };
  } catch (e) { return { error: String(e) }; }
}

export async function docLibCloudDelete(id, storagePath) {
  if (!SUPABASE_ACTIVE) return { error: "offline" };
  try {
    if (storagePath) await deleteFile(storagePath);
    const { error } = await sb.from("doc_library").delete().eq("id", id);
    if (error) return { error: error.message || String(error) };
    return { ok: true };
  } catch (e) { return { error: String(e) }; }
}

// ═══════════════════════════════════════════════════════════════
// RENEWAL REGISTER — ทะเบียนต่ออายุ (สมาชิกสมาคม/ใบอนุญาต/Subscription)
// Cloud: ตาราง renewal_items + renewal_history · Local fallback: localStorage
// ═══════════════════════════════════════════════════════════════
const LK_RENEW = "synergy-renewals-v1";

function renewalRowToRec(r) {
  return {
    id: r.id, name: r.name || "", category: r.category || "membership",
    provider: r.provider || "", memberNo: r.member_no || "",
    cycle: r.cycle || "yearly", cycleMonths: r.cycle_months || null,
    nextDue: r.next_due || "", cost: r.cost == null ? null : Number(r.cost),
    ownerEmpId: r.owner_emp_id || "", backupEmpId: r.backup_emp_id || "",
    contactInfo: r.contact_info || "", notes: r.notes || "",
    status: r.status || "active", updatedAt: r.updated_at || null,
  };
}
function renewalRecToRow(rec) {
  return {
    id: rec.id, name: rec.name, category: rec.category || "membership",
    provider: rec.provider || null, member_no: rec.memberNo || null,
    cycle: rec.cycle || "yearly", cycle_months: rec.cycleMonths || null,
    next_due: rec.nextDue, cost: (rec.cost === "" || rec.cost == null) ? null : rec.cost,
    owner_emp_id: rec.ownerEmpId || null, backup_emp_id: rec.backupEmpId || null,
    contact_info: rec.contactInfo || null, notes: rec.notes || null,
    status: rec.status || "active",
  };
}
function renewLocalAll() { return lsGet(LK_RENEW) || { items: [], history: [] }; }
function renewLocalSave(d) { lsSet(LK_RENEW, d); }

/** ดึงทะเบียนต่ออายุทั้งหมด เรียงตามวันใกล้หมดอายุ */
export async function renewalsList() {
  if (!SUPABASE_ACTIVE) {
    const d = renewLocalAll();
    return { items: d.items.slice().sort(function(a,b){ return String(a.nextDue).localeCompare(String(b.nextDue)); }) };
  }
  try {
    const { data, error } = await sb.from("renewal_items").select("*").order("next_due", { ascending: true });
    if (error) return { error: error.message || String(error) };
    return { items: (data || []).map(renewalRowToRec) };
  } catch (e) { return { error: String(e) }; }
}

/** เพิ่ม/แก้ไขรายการ (rec.id ต้องเป็น uuid — ฝั่ง UI สร้างด้วย crypto.randomUUID)
 *  isNew=true → INSERT, ไม่งั้น UPDATE (แยกกันเพื่อให้ RLS "owner_update" ทำงานกับผู้รับผิดชอบที่ไม่ใช่ HR) */
export async function renewalUpsert(rec, isNew) {
  if (!SUPABASE_ACTIVE) {
    const d = renewLocalAll();
    const i = d.items.findIndex(function(x){ return x.id === rec.id; });
    if (i >= 0) d.items[i] = rec; else d.items.push(rec);
    renewLocalSave(d);
    return { ok: true };
  }
  try {
    const row = renewalRecToRow(rec);
    if (isNew) {
      const { error } = await sb.from("renewal_items").insert(row);
      return error ? { error: error.message || String(error) } : { ok: true };
    }
    const { error } = await sb.from("renewal_items").update(row).eq("id", rec.id);
    return error ? { error: error.message || String(error) } : { ok: true };
  } catch (e) { return { error: String(e) }; }
}

export async function renewalDelete(id) {
  if (!SUPABASE_ACTIVE) {
    const d = renewLocalAll();
    d.items = d.items.filter(function(x){ return x.id !== id; });
    d.history = d.history.filter(function(h){ return h.itemId !== id; });
    renewLocalSave(d);
    return { ok: true };
  }
  try {
    const { error } = await sb.from("renewal_items").delete().eq("id", id);
    return error ? { error: error.message || String(error) } : { ok: true };
  } catch (e) { return { error: String(e) }; }
}

/** ประวัติการต่อของรายการหนึ่ง (ล่าสุดก่อน) */
export async function renewalHistoryList(itemId) {
  if (!SUPABASE_ACTIVE) {
    const d = renewLocalAll();
    return { items: d.history.filter(function(h){ return h.itemId === itemId; })
      .slice().sort(function(a,b){ return String(b.renewedOn).localeCompare(String(a.renewedOn)); }) };
  }
  try {
    const { data, error } = await sb.from("renewal_history").select("*")
      .eq("item_id", itemId).order("renewed_on", { ascending: false });
    if (error) return { error: error.message || String(error) };
    return { items: (data || []).map(function(r){
      return { id: r.id, itemId: r.item_id, renewedOn: r.renewed_on, periodStart: r.period_start,
               periodEnd: r.period_end, amount: r.amount == null ? null : Number(r.amount),
               renewedBy: r.renewed_by || "", receiptNote: r.receipt_note || "" };
    }) };
  } catch (e) { return { error: String(e) }; }
}

/** บันทึกว่า "ต่อแล้ว": เพิ่มประวัติ + เลื่อน next_due ไปรอบถัดไป */
export async function renewalMarkRenewed(rec, payload) {
  // payload: { renewedOn, amount, renewedBy, receiptNote, newNextDue }
  const hist = {
    itemId: rec.id, renewedOn: payload.renewedOn, periodStart: rec.nextDue,
    periodEnd: payload.newNextDue, amount: (payload.amount === "" || payload.amount == null) ? null : payload.amount,
    renewedBy: payload.renewedBy || "", receiptNote: payload.receiptNote || "",
  };
  if (!SUPABASE_ACTIVE) {
    const d = renewLocalAll();
    hist.id = Date.now();
    d.history.push(hist);
    const i = d.items.findIndex(function(x){ return x.id === rec.id; });
    if (i >= 0) d.items[i] = Object.assign({}, d.items[i], { nextDue: payload.newNextDue, status: "active" });
    renewLocalSave(d);
    return { ok: true };
  }
  try {
    const { error: e1 } = await sb.from("renewal_history").insert({
      item_id: hist.itemId, renewed_on: hist.renewedOn, period_start: hist.periodStart || null,
      period_end: hist.periodEnd, amount: hist.amount, renewed_by: hist.renewedBy || null,
      receipt_note: hist.receiptNote || null,
    });
    if (e1) return { error: e1.message || String(e1) };
    const { error: e2 } = await sb.from("renewal_items")
      .update({ next_due: payload.newNextDue, status: "active" }).eq("id", rec.id);
    if (e2) return { error: e2.message || String(e2) };
    return { ok: true };
  } catch (e) { return { error: String(e) }; }
}
