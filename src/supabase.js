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
    mgr: rel.mgr_ec || "", managerIds: r.mgr_id ? [r.mgr_id] : [],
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
  emp.buAllocations = (rel.bu || []).map(b => ({ bu: b.bu_code, pct: b.pct||100 }));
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
  emp.idp = rel.idp || {};
  emp.discipline = (rel.discipline || []).map(d => ({ id: "d_"+d.id, date: d.date, type: d.type, category: d.category, description: d.description, actionTaken: d.action_taken, witness: d.witness, signedByEmp: d.signed_by_emp, signedByMgr: d.signed_by_mgr, loggedBy: d.logged_by, loggedAt: d.logged_at }));
  emp.appraisal = (rel.appraisals || []).map(a => ({ id: "a_"+a.id, period: a.period, reviewer: a.reviewer, rating: a.overall_rating, jobScores: a.job_scores, strengths: a.strengths, improvements: a.improvements, goals: a.goals, employeeComment: a.employee_comment }));
  emp.promo = (rel.promotions || []).map(p => ({ id: "p_"+p.id, date: p.promo_date, fromPos: p.from_position, toPos: p.to_position, fromLv: p.from_level, toLv: p.to_level, newSal: p.new_salary_enc, pct: p.salary_pct_increase, note: p.reason }));
  // Off-board / extras — map snake_case DB → camelCase legacy shape
  emp.resign = rel.resign ? {
    date: rel.resign.resign_date || "",
    reason: rel.resign.reason || "",
    subReason: rel.resign.sub_reason || "",
    nextCompany: rel.resign.next_company || "",
    exitInterview: rel.resign.exit_interview || "",
    rehire: rel.resign.eligible_rehire,
    type: rel.resign.resign_type || "voluntary",
  } : null;
  emp.onboard = rel.onboard || null;
  // Fallback: ถ้า status='resigned' แต่ไม่มี resignation row → สร้าง resign stub
  if (!emp.resign && r.status === "resigned") {
    emp.resign = { date: r.start_date || "9999-01-01", reason: "", type: "voluntary" };
  }
  emp.surveys = (rel.surveys || []).map(s => ({ id: "sv_"+s.id, date: s.survey_date, type: s.survey_type, topic: s.topic, avgScore: s.avg_score, assessor: s.assessor, relation: s.assessor_relation, source: s.source, comment: s.comment }));
  emp.egH = (rel.engagement_history || []).map(e => ({ yr: e.year, sc: e.score }));
  emp.act = (rel.activities || []).map(a => ({ nm: a.activity_name, dt: a.activity_date, cat: a.category }));
  emp.files = (rel.documents || []).map(f => ({ id: "f_"+f.id, name: f.name, type: f.doc_type, category: f.category, url: f.file_url, size: (f.file_size_kb||0) * 1024, uploadedAt: f.uploaded_at, uploadedBy: f.uploaded_by, note: f.notes }));
  if (rel.kpi_sheet) emp.kpiSheet = rel.kpi_sheet;
  return emp;
}

// ═══════════════════════════════════════════════════════════
// LOAD V2 — parallel fetch + merge
// ═══════════════════════════════════════════════════════════
async function loadEmployeesV2() {
  const Q = (t) => sb.from(t).select("*");
  const r = await Promise.all([
    Q("employees").order("ec", { nullsFirst: false }).limit(5000),
    Q("employee_education"), Q("employee_experience"), Q("employee_certificates"),
    Q("employee_languages"), Q("employee_licenses"), Q("employee_skills"), Q("training_attendance"),
    Q("compensation_current"), Q("salary_history"), Q("payslips"), Q("bonuses"), Q("incentives"), Q("pay_info"),
    Q("leaves"), Q("leave_balances"), Q("time_records"), Q("ot_requests"), Q("offsite_requests"), Q("shifts"), Q("document_requests"),
    Q("ai_adoption"), Q("discipline_records"), Q("appraisals"), Q("idp_plans"), Q("promotions"),
    Q("resignations"), Q("onboarding_checklists"), Q("surveys"), Q("engagement_history"), Q("activities"),
    Q("documents"), Q("bu_allocations"), Q("departments").select ? sb.from("departments").select("id,name") : Q("departments"),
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
  tasks.push(sb.from("employees").upsert(coreRow, { onConflict: "id" }));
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
  if (emp.resign && emp.resign.date) tasks.push(sb.from("resignations").upsert({ emp_id: emp.id, resign_date: emp.resign.date, reason: emp.resign.reason, sub_reason: emp.resign.subReason, next_company: emp.resign.nextCompany, exit_interview: emp.resign.exitInterview, eligible_rehire: emp.resign.rehire, resign_type: emp.resign.type || "voluntary" }, { onConflict: "emp_id" }));
  if (Array.isArray(emp.buAllocations)) tasks.push(replaceArr("bu_allocations", emp.buAllocations.filter(b => b.bu).map(b => ({ emp_id: emp.id, bu_code: b.bu, pct: b.pct || 100 }))));
  const results = await Promise.allSettled(tasks);
  const errors = results.filter(r => r.status === "rejected" || (r.value && r.value.error));
  if (errors.length > 0) console.warn("[saveEmployeeV2]", emp.ec, "partial errors:", errors.length);
  return { ok: errors.length === 0, partialErrors: errors.length };
}

// ═══════════════════════════════════════════════════════════
// PUBLIC API (backward compatible — App.jsx ไม่ต้องแก้)
// ═══════════════════════════════════════════════════════════
export async function loadEmployees() {
  if (!SUPABASE_ACTIVE) return null;
  try {
    const list = await loadEmployeesV2();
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
  let saved = 0, failed = 0;
  for (let i = 0; i < emps.length; i += CONCURRENCY) {
    const batch = emps.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(batch.map(e => saveEmployeeV2(e, ecToIdMap)));
    results.forEach(r => { if (r.status === "fulfilled" && r.value.ok) saved++; else failed++; });
  }
  return { ok: failed === 0, saved, failed };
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
2 (normalized)";
}
s_token) {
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
sage: "กรุณา login ก่อน" } };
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
 = await sb.auth.getUser();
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
