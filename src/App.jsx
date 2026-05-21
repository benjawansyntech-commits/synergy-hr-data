import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import * as XLSX from "xlsx";
import { SYNTECH_LOGO, SYNHUB_LOGO } from "./fm14Logos.js";
import { DEFAULT_CATALOG, courseTypeMeta, coursesForEmployee, suggestCoursesForGap } from "./trainingCatalog.js";
import {
  SUPABASE_ACTIVE,
  authLogin,
  authLogout,
  fetchProfile,
  getSessionUser,
  loadEmployees,
  bulkSaveEmployees,
  deleteEmployee as sbDeleteEmployee,
  statusText as sbStatusText,
  requestPasswordReset,
  applyPasswordResetFromUrl,
  changeOwnPassword,
  switchActiveRole,
} from "./supabase.js";

/* ═══ MINIMAL PALETTE (Refined Forest + Warm Off-white) ═══ */
const C = {
  bg: "#FAFAF7",          // warm off-white (softer than pure)
  card: "#FFFFFF",        // pure white cards
  border: "#EFF1F3",      // near-invisible borders
  bL: "#F5F6F4",          // subtle surface tint
  tx: "#1A1D1F",          // near-black (warmer than pure black)
  txS: "#6C7378",          // medium grey for secondary
  txM: "#A0A5AB",          // light grey for muted
  g: "#0F5132",            // deep forest (primary)
  gL: "#0F51320F",         // 6% tint
  t: "#15803D",            // success forest
  tL: "#15803D0F",
  y: "#B45309",            // earthy amber (warning)
  yL: "#B453090F",
  b: "#2563EB",            // modern blue (info/accent)
  bL2: "#2563EB0F",
  r: "#991B1B",            // deep wine (danger)
  rL: "#991B1B0F",
  o: "#9A3412",            // burnt orange
  oL: "#9A34120F",
};
const ff = "'Inter','Sarabun','Noto Sans Thai',-apple-system,BlinkMacSystemFont,sans-serif";
const SLV = ["ไม่มี", "เริ่มต้น", "พื้นฐาน", "ปานกลาง", "ดี", "เชี่ยวชาญ"];
const SCLR = [C.txM, C.r, C.o, C.y, C.t, C.g];
const POS = [
  { k: "P", n: "Possibility", c: "#2e7d32", rq: 7 },
  { k: "O", n: "Ownership", c: "#1565c0", rq: 7 },
  { k: "S", n: "Successor", c: "#6a1b9a", rq: 6 },
  { k: "S", n: "Sincere", c: "#c62828", rq: 8 },
  { k: "I", n: "Ideation", c: "#e65100", rq: 6 },
  { k: "B", n: "Be Better", c: "#00838f", rq: 7 },
  { k: "L", n: "Learner", c: "#33691e", rq: 7 },
  { k: "E", n: "Empathy", c: "#ad1457", rq: 7 },
  { k: "Y", n: "Yes we Can", c: "#f57f17", rq: 7 },
  { k: "C", n: "Communication", c: "#0277bd", rq: 7 },
];

// ═══════════════════════════════════════════════════════════════
// CAREER FRAMEWORK (Phase 3) — Job Families, Competencies, Levels
// ═══════════════════════════════════════════════════════════════
// Convert 0-10 scale → Level 1-4
function scoreToLevel(s) { var x = Number(s) || 0; if (x >= 9) return 4; if (x >= 7) return 3; if (x >= 4) return 2; if (x >= 1) return 1; return 0; }
function levelLabel(L) { return ["—", "L1 รู้-เข้าใจ", "L2 ทำได้เอง", "L3 สอนคนอื่นได้", "L4 Expert"][L] || "—"; }
function levelColor(L) { return ["#9CA3AF", "#EF4444", "#F59E0B", "#10B981", "#2563EB"][L] || "#9CA3AF"; }

var JOB_FAMILIES = [
  { id: "eng_rd",  name: "Engineering & R&D",            icon: "⚙️", color: "#1D6B35", depts: ["R&D & Engineering", "NPI & System"] },
  { id: "pd_qa",   name: "Product Development & Quality", icon: "🔬", color: "#7B3FA0", depts: ["PD", "QA"] },
  { id: "sc_ops",  name: "Supply Chain & Operations",     icon: "📦", color: "#0277BD", depts: ["SC"] },
  { id: "mkt",     name: "Marketing & Brand",             icon: "📣", color: "#E65100", depts: ["MKT", "Marketing"] },
  { id: "sales_bd",name: "Sales & Business Development",  icon: "💼", color: "#C62828", depts: ["BD", "Sales"] },
  { id: "hr",      name: "HR & Admin",                    icon: "👥", color: "#AD1457", depts: ["HR & Admin"] },
  { id: "fa",      name: "Finance & Accounting",          icon: "💰", color: "#1565C0", depts: ["FA", "Finance"] },
  { id: "pmo",     name: "Project Management Office",     icon: "📊", color: "#6A1B9A", depts: ["PMO"] },
  { id: "incub",   name: "Incubation & Innovation",       icon: "🚀", color: "#00838F", depts: ["INCUBATION", "Incubation"] },
];

var COMPETENCY_LIBRARY = {
  core: POS.map(function(p, i){ return { id: "core_" + i, letter: p.k, name: p.n, color: p.c, type: "core" }; }),
  functional: [
    // Engineering & R&D
    { id: "f_tech_design",    family: "eng_rd",  name: "Technical Design & Engineering Principles" },
    { id: "f_pdl",            family: "eng_rd",  name: "Product Development Lifecycle" },
    { id: "f_innovation",     family: "eng_rd",  name: "Innovation & Problem Solving" },
    { id: "f_doc_iso",        family: "eng_rd",  name: "Documentation & Standards (ISO/IEC)" },
    { id: "f_dfm",            family: "eng_rd",  name: "Design for Manufacturing (DfM)" },
    { id: "f_collab",         family: "eng_rd",  name: "Cross-functional Collaboration" },
    // PD & QA
    { id: "f_spc",            family: "pd_qa",   name: "Process Control & SPC" },
    { id: "f_quality_std",    family: "pd_qa",   name: "Quality Standards (ISO 9001/IATF/RoHS)" },
    { id: "f_rca",            family: "pd_qa",   name: "Root Cause Analysis (8D/5-Why)" },
    { id: "f_lean",           family: "pd_qa",   name: "Lean & Continuous Improvement (Kaizen)" },
    { id: "f_safety",         family: "pd_qa",   name: "Safety & Compliance (EHS, OSHA)" },
    { id: "f_audit",          family: "pd_qa",   name: "Auditing & Inspection" },
    // Supply Chain
    { id: "f_inventory",      family: "sc_ops",  name: "Inventory Management" },
    { id: "f_vendor",         family: "sc_ops",  name: "Vendor / Supplier Management" },
    { id: "f_logistics",      family: "sc_ops",  name: "Logistics & Distribution" },
    { id: "f_demand_fc",      family: "sc_ops",  name: "Demand Forecasting & Planning" },
    { id: "f_cost_ctrl",      family: "sc_ops",  name: "Cost Control & Negotiation" },
    { id: "f_erp",            family: "sc_ops",  name: "ERP/SAP Operations" },
    // Marketing
    { id: "f_brand_strat",    family: "mkt",     name: "Brand Strategy & Positioning" },
    { id: "f_content",        family: "mkt",     name: "Content Creation & Storytelling" },
    { id: "f_digital_mkt",    family: "mkt",     name: "Digital Marketing & SEO/SEM" },
    { id: "f_analytics",      family: "mkt",     name: "Marketing Analytics" },
    { id: "f_insight",        family: "mkt",     name: "Customer Insight & Research" },
    { id: "f_creative",       family: "mkt",     name: "Creative Direction" },
    // Sales & BD
    { id: "f_consult_sell",   family: "sales_bd",name: "Consultative Selling" },
    { id: "f_negotiation",    family: "sales_bd",name: "Negotiation & Closing" },
    { id: "f_crm",            family: "sales_bd",name: "Pipeline & CRM Management" },
    { id: "f_customer_rel",   family: "sales_bd",name: "Customer Relationship Management" },
    { id: "f_mkt_intel",      family: "sales_bd",name: "Market Intelligence" },
    { id: "f_account_plan",   family: "sales_bd",name: "Account Planning & Strategy" },
    // HR
    { id: "f_recruit",        family: "hr",      name: "Recruitment & Talent Acquisition" },
    { id: "f_perf_mgmt",      family: "hr",      name: "Performance Management" },
    { id: "f_comp_ben",       family: "hr",      name: "Compensation & Benefits" },
    { id: "f_labor_law",      family: "hr",      name: "Labor Law (กฎหมายแรงงานไทย)" },
    { id: "f_hrd",            family: "hr",      name: "HRD / Training Management" },
    { id: "f_hr_analytics",   family: "hr",      name: "HR Analytics & Reporting" },
    // Finance
    { id: "f_fin_analysis",   family: "fa",      name: "Financial Analysis & Reporting" },
    { id: "f_budget",         family: "fa",      name: "Budgeting & Forecasting" },
    { id: "f_cost_acct",      family: "fa",      name: "Cost Accounting" },
    { id: "f_tax_boi",        family: "fa",      name: "Tax & Compliance (ภาษีไทย, BOI)" },
    { id: "f_int_ctrl",       family: "fa",      name: "Internal Controls" },
    { id: "f_treasury",       family: "fa",      name: "Treasury & Cash Management" },
    // PMO
    { id: "f_pm_plan",        family: "pmo",     name: "Project Planning (PMP/Agile/Scrum)" },
    { id: "f_stakeholder",    family: "pmo",     name: "Stakeholder Management" },
    { id: "f_risk_mgmt",      family: "pmo",     name: "Risk Management" },
    { id: "f_budget_res",     family: "pmo",     name: "Budget & Resource Control" },
    { id: "f_reporting",      family: "pmo",     name: "Reporting & KPI Dashboards" },
    { id: "f_pm_tools",       family: "pmo",     name: "PM Tools (MS Project, Jira)" },
    // Incubation
    { id: "f_design_think",   family: "incub",   name: "Design Thinking" },
    { id: "f_lean_startup",   family: "incub",   name: "Lean Startup / MVP Development" },
    { id: "f_mkt_validation", family: "incub",   name: "Market Validation" },
    { id: "f_pitch",          family: "incub",   name: "Pitch & Storytelling" },
    { id: "f_venture",        family: "incub",   name: "Venture Building" },
    { id: "f_innov_method",   family: "incub",   name: "Innovation Methodology" },
  ],
  leadership: [
    { id: "l_coaching",     name: "Coaching & Mentoring",   minPG: 5, peakPG: 8 },
    { id: "l_strategic",    name: "Strategic Thinking",     minPG: 5, peakPG: 8 },
    { id: "l_decision",     name: "Decision Making",        minPG: 5, peakPG: 8 },
    { id: "l_change",       name: "Change Management",      minPG: 6, peakPG: 8 },
    { id: "l_people_dev",   name: "People Development",     minPG: 5, peakPG: 8 },
    { id: "l_stakeholder",  name: "Stakeholder Management", minPG: 6, peakPG: 8 },
    { id: "l_business",     name: "Business Acumen",        minPG: 7, peakPG: 9 },
    { id: "l_innov_lead",   name: "Innovation Leadership",  minPG: 7, peakPG: 9 },
  ],
};

var PG_LEVELS = [
  { code: "PG 1", title: "Operator / Technician",       exp: "0-3 ปี",  edu: "ต่ำกว่าป.ตรี", track: "Officer" },
  { code: "PG 2", title: "Operator / Technician",       exp: "3+ ปี",   edu: "ต่ำกว่าป.ตรี", track: "Officer" },
  { code: "PG 3", title: "Officer",                      exp: "0-3 ปี",  edu: "อนุปริญญา/ป.ตรี", track: "Officer" },
  { code: "PG 4", title: "Officer",                      exp: "3+ ปี",   edu: "ป.ตรี+", track: "Officer" },
  { code: "PG 5", title: "Senior Officer",               exp: "5+ ปี",   edu: "ป.ตรี+", track: "🌟 Leadership Start" },
  { code: "PG 6", title: "Asst. Manager",                exp: "7+ ปี",   edu: "—",      track: "Management" },
  { code: "PG 7", title: "Manager",                      exp: "10+ ปี",  edu: "—",      track: "Management" },
  { code: "PG 8", title: "Senior Manager",               exp: "12+ ปี",  edu: "—",      track: "Senior Mgmt" },
  { code: "PG 9", title: "Director / VP",                exp: "—",       edu: "—",      track: "Executive" },
  { code: "Unclassified", title: "C-Level",              exp: "—",       edu: "—",      track: "Executive" },
];

// Default required level matrix: jobFamily × PG → { compId: requiredLevel }
// Pattern: PG3-4 = L1, PG5 = L2, PG6 = L2-3, PG7 = L3, PG8+ = L3-4
function defaultReqLevel(family, pg) {
  var n = parseInt(String(pg).replace(/[^0-9]/g, ""), 10);
  if (!n) return 0;
  if (n <= 2) return 1;
  if (n <= 4) return 1;
  if (n === 5) return 2;
  if (n === 6) return 2;
  if (n === 7) return 3;
  return 3;
}
const TABS = [
  { id: "home", l: "Home", g: "home" },
  { id: "info", l: "Info", tk: "info", g: "profile" },
  { id: "resume", l: "Resume", g: "profile" },
  { id: "skill", l: "Skills", g: "profile" },
  { id: "train", l: "Training", g: "dev" },
  { id: "comp", l: "Salary", tk: "salary", g: "comp" },
  { id: "payroll", l: "Payroll", g: "comp" },
  { id: "kpi", l: "KPI", g: "dev" },
  { id: "incentive", l: "Incentive", g: "comp" },
  { id: "career", l: "Career", g: "dev" },
  { id: "er", l: "Relations", g: "ops" },
  { id: "engage", l: "Engagement", g: "dev" },
  { id: "survey", l: "Survey", g: "reports" },
  { id: "leave", l: "Time & Leave", tk: "timeAndLeave", g: "ops" },
  { id: "docs", l: "Documents", tk: "documents", g: "ops" },
  { id: "onboard", l: "Onboarding", g: "ops" },
  { id: "files", l: "Files", g: "ops" },
  { id: "assets", l: "Assets", g: "ops" },
  { id: "hist", l: "History", g: "reports" },
  { id: "summary", l: "Summary", g: "reports" },
];

/* ═══ TAB GROUPS — รวม 19 แท็บเป็น 6 กลุ่ม (Option A) ═══ */
const TAB_GROUPS = [
  { id: "home",    l: "Home",         icon: "🏠", desc: "" },
  { id: "profile", l: "Profile",      icon: "👤", desc: "Info · Resume · Skills" },
  { id: "dev",     l: "Development",  icon: "📚", desc: "Training · KPI · Career · Engagement" },
  { id: "comp",    l: "Compensation", icon: "💰", desc: "Salary · Payroll · Incentive" },
  { id: "ops",     l: "HR Operations",icon: "📋", desc: "Time & Leave · Onboarding · Docs · Files · Assets · Relations" },
  { id: "reports", l: "Reports",      icon: "📊", desc: "Survey · Summary · History" },
];

/* ═══ RBAC: ROLES & PERMISSIONS ═══ */
const ROLES = {
  admin: {
    name: "System Admin", icon: "⚙️", color: "#C0392B",
    desc: "จัดการผู้ใช้ ตั้งค่าระบบ Backup/Restore",
    tabs: ["home","info","resume","skill","train","comp","payroll","kpi","incentive","career","er","engage","survey","leave","docs","onboard","files","assets","hist","summary"],
    canEdit: true, canDelete: true, canImport: true, canExport: true, canApprove: true, canPayroll: true,
    canViewSalary: true, canViewCLevelSalary: false, scope: "all"
  },
  ceo: {
    name: "CEO / C-Level", icon: "👑", color: "#1D6B35",
    desc: "ดูทุกอย่างทุกคน ทุกแผนก (Read-only)",
    tabs: ["home","info","resume","skill","train","comp","payroll","kpi","incentive","career","er","engage","survey","leave","docs","onboard","files","assets","summary"],
    canEdit: false, canDelete: false, canImport: false, canExport: true, canApprove: true, canPayroll: false,
    canViewSalary: true, canViewCLevelSalary: true, scope: "all"
  },
  hrMgr: {
    name: "HR Manager", icon: "👔", color: "#1D6B35",
    desc: "ดู+แก้ทุกอย่าง ทำเงินเดือน อนุมัติเพิ่ม/ลบพนักงาน",
    tabs: ["home","info","resume","skill","train","comp","payroll","kpi","incentive","career","er","engage","survey","leave","docs","onboard","files","assets","hist","summary"],
    canEdit: true, canDelete: true, canImport: true, canExport: true, canApprove: true, canPayroll: true,
    canViewSalary: true, canViewCLevelSalary: true, scope: "all"
  },
  faMgr: {
    name: "F&A Manager", icon: "💼", color: "#7B3FA0",
    desc: "Finance & Accounting — ทำเงินเดือน เชื่อม SCB",
    tabs: ["home","info","comp","payroll","summary"],
    canEdit: true, canDelete: false, canImport: true, canExport: true, canApprove: true, canPayroll: true,
    canViewSalary: true, canViewCLevelSalary: true, scope: "dept"
  },
  hrStaff: {
    name: "HR Staff", icon: "💼", color: "#3B82B8",
    desc: "แก้ไขข้อมูลทั่วไป ไม่เห็นเงินเดือน C-Level (ไม่เห็น Survey)",
    tabs: ["home","info","resume","skill","train","kpi","incentive","career","engage","leave","docs","onboard","files","assets","summary"],
    canEdit: true, canDelete: false, canImport: true, canExport: true, canApprove: false, canPayroll: false,
    canViewSalary: false, canViewCLevelSalary: false, scope: "all"
  },
  deptMgr: {
    name: "Dept. Manager", icon: "🏢", color: "#D4761A",
    desc: "ดูลูกน้องในแผนกตัวเอง ยกเว้นเงินเดือนและ Survey",
    tabs: ["home","info","resume","skill","train","kpi","incentive","career","engage","leave","summary"],
    canEdit: false, canDelete: false, canImport: false, canExport: false, canApprove: true, canPayroll: false,
    canViewSalary: false, canViewCLevelSalary: false, scope: "dept"
  },
  employee: {
    name: "พนักงาน (Self)", icon: "👤", color: "#888",
    desc: "ดูข้อมูลตัวเอง แก้ได้บางฟิลด์ (ไม่เห็น Survey)",
    tabs: ["home","info","resume","skill","train","leave","docs","files","assets","summary"],
    canEdit: true, canDelete: false, canImport: false, canExport: false, canApprove: false, canPayroll: false,
    canViewSalary: false, canViewCLevelSalary: false, scope: "self"
  },
};

/* ═══ DEMO USERS — Local fallback (ใช้เมื่อไม่ได้เชื่อม Supabase) */
const USERS = [
  { un: "admin", pw: "admin", name: "System Admin", role: "admin", empCode: "" },
  { un: "ceo", pw: "ceo", name: "CEO", role: "ceo", empCode: "" },
  { un: "hrmgr", pw: "hrmgr", name: "HR Manager", role: "hrMgr", empCode: "" },
  { un: "famgr", pw: "famgr", name: "F&A Manager", role: "faMgr", empCode: "" },
  { un: "hrstaff", pw: "hrstaff", name: "HR Staff", role: "hrStaff", empCode: "" },
  { un: "deptmgr", pw: "deptmgr", name: "Dept Manager", role: "deptMgr", empCode: "" },
  { un: "emp", pw: "emp", name: "Employee", role: "employee", empCode: "SYN-001" },
];

/* C-Level positions (no salary visible to non-CEO/HR Manager/F&A Mgr) */
const C_LEVEL_KEYWORDS = ["ceo","cfo","coo","cto","cmo","chro","president","chairman","กรรมการผู้จัดการ","ประธาน"];
const isCLevel = (e) => { if (!e) return false; var p = (e.pos || "").toLowerCase(); var lv = (e.lv || "").toLowerCase(); return C_LEVEL_KEYWORDS.some(function (c) { return p.indexOf(c) >= 0; }) || lv.indexOf("unclassified") >= 0; };

/* SCB Anywhere Bulk Transfer Config */
const SCB_CONFIG = {
  companyName: "SYNERGY GROUP HOLDING CO., LTD.",
  companyAcc: "123-4-56789-0",
  companyBank: "SCB",
  fileFormat: "BAT", // SCB Bulk Transfer format
};

/* Thai Bank List for SCB Payroll Format */
const BANK_LIST = [
  "014 ไทยพาณิชย์",
  "002 กรุงเทพ",
  "004 กสิกรไทย",
  "006 กรุงไทย",
  "011 ทหารไทยธนชาต",
  "025 กรุงศรีอยุธยา",
  "022 ซีไอเอ็มบีไทย",
  "024 ยูโอบี",
  "030 ออมสิน",
  "033 อาคารสงเคราะห์",
  "034 ธ.ก.ส.",
  "069 เกียรตินาคินภัทร",
  "070 ไอซีบีซี",
  "071 ทิสโก้",
  "073 แลนด์ แอนด์ เฮ้าส์",
];
/* Old short code → New full code mapping (for migration) */
const BANK_CODE_MAP = {
  "SCB": "014 ไทยพาณิชย์",
  "BBL": "002 กรุงเทพ",
  "KBANK": "004 กสิกรไทย",
  "KTB": "006 กรุงไทย",
  "TTB": "011 ทหารไทยธนชาต",
  "BAY": "025 กรุงศรีอยุธยา",
  "CIMB": "022 ซีไอเอ็มบีไทย",
  "UOB": "024 ยูโอบี",
  "GSB": "030 ออมสิน",
  "BAAC": "034 ธ.ก.ส.",
  "KKP": "069 เกียรตินาคินภัทร",
  "ICBC": "070 ไอซีบีซี",
  "TISCO": "071 ทิสโก้",
  "LH": "073 แลนด์ แอนด์ เฮ้าส์",
};

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const thNow = () => {
  const d = new Date();
  return (
    d.getDate() + "/" + (d.getMonth() + 1) + "/" + (d.getFullYear() + 543) + " " +
    String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")
  );
};
const yrsF = (s) => {
  if (!s) return "—";
  const ms = Date.now() - new Date(s).getTime();
  return (ms / (365.25 * 24 * 3600000)).toFixed(1);
};
function addDays(dateStr, days) {
  if (!dateStr) return "";
  var d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function getGrade(score) {
  var s = parseFloat(score) || 0;
  if (s > 92.99) return "A+";
  if (s >= 90) return "A";
  if (s >= 87) return "A-";
  if (s >= 84) return "B+";
  if (s >= 81) return "B";
  if (s >= 78) return "B-";
  if (s >= 75) return "C+";
  if (s >= 72) return "C";
  if (s >= 69) return "C-";
  if (s >= 66) return "D+";
  if (s >= 63) return "D";
  return "F";
}
function gradeColor(g) {
  if (!g) return C.txM;
  if (g.indexOf("A") === 0) return "#1D6B35";
  if (g.indexOf("B") === 0) return "#3B82B8";
  if (g.indexOf("C") === 0) return "#D4A017";
  if (g.indexOf("D") === 0) return "#D4761A";
  return "#C0392B";
}
var GRADE_TABLE = [
  { min: 93, max: 100, g: "A+" }, { min: 90, max: 92.99, g: "A" }, { min: 87, max: 89.99, g: "A-" },
  { min: 84, max: 86.99, g: "B+" }, { min: 81, max: 83.99, g: "B" }, { min: 78, max: 80.99, g: "B-" },
  { min: 75, max: 77.99, g: "C+" }, { min: 72, max: 74.99, g: "C" }, { min: 69, max: 71.99, g: "C-" },
  { min: 66, max: 68.99, g: "D+" }, { min: 63, max: 65.99, g: "D" },
];
function fmtDate(s) {
  if (!s) return "—";
  var d = new Date(s);
  if (isNaN(d)) return s;
  var ms = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
  return d.getDate() + " " + ms[d.getMonth()] + " " + (d.getFullYear() + 543);
}
var SHIRTS = ["XS","S","M","L","XL","2XL","3XL","4XL","5XL","6XL","7XL","8XL","9XL","10XL"];

/* ═══ HIRE SOURCE — ช่องทางสรรหา (Recruitment Effectiveness) ═══ */
var HIRE_SOURCES = [
  "LinkedIn",
  "JobsDB",
  "JobBKK",
  "JobThai",
  "Referral / แนะนำจากพนักงาน",
  "Walk-in",
  "Headhunter / Recruiter",
  "Career Fair",
  "Social Media / Facebook",
  "Direct Apply / เว็บบริษัท",
  "University / นิสิต-นักศึกษา",
  "อื่น ๆ",
];

/* คำนวณ Generation จากปีเกิด — ค.ศ. */
function getGeneration(dobStr) {
  if (!dobStr) return null;
  var y = new Date(dobStr).getFullYear();
  if (isNaN(y)) return null;
  if (y >= 2013) return "Gen Alpha";
  if (y >= 1997) return "Gen Z";
  if (y >= 1981) return "Gen Y / Millennial";
  if (y >= 1965) return "Gen X";
  if (y >= 1946) return "Baby Boomer";
  return "Silent Gen";
}
var GENERATION_COLORS = {
  "Gen Alpha":         "#7B3FA0",
  "Gen Z":             "#185FA5",
  "Gen Y / Millennial":"#0F6E56",
  "Gen X":             "#BA7517",
  "Baby Boomer":       "#A32D2D",
  "Silent Gen":        "#6B7280",
};

/* ═══ SKILL LIBRARIES — แนะนำ skills ที่ควรมี (เพิ่มได้ใน UI) ═══ */
/* Soft Skills — ใช้กับทุกตำแหน่ง */
var SOFT_SKILLS_LIBRARY = [
  "Communication / การสื่อสาร",
  "Leadership / ภาวะผู้นำ",
  "Teamwork / ทำงานเป็นทีม",
  "Problem Solving / แก้ปัญหา",
  "Time Management / บริหารเวลา",
  "Adaptability / ปรับตัว",
  "Critical Thinking / คิดวิเคราะห์",
  "Creativity / ความคิดสร้างสรรค์",
  "Emotional Intelligence / EQ",
  "Negotiation / เจรจาต่อรอง",
  "Conflict Resolution / จัดการความขัดแย้ง",
  "Public Speaking / พูดในที่สาธารณะ",
  "Active Listening / ฟังอย่างตั้งใจ",
  "Decision Making / การตัดสินใจ",
  "Stress Management / จัดการความเครียด",
  "Mentoring / โค้ชชิ่ง",
  "Presentation / การนำเสนอ",
  "Attention to Detail / ละเอียดรอบคอบ",
  "Self-Motivation / มีไฟในการทำงาน",
  "Work Ethic / จริยธรรมการทำงาน",
];

/* Hard Skills แยกตาม role — ระบบเช็ค keyword ของ pos แล้วแนะนำชุด skill ที่ตรงกัน */
var HARD_SKILLS_BY_ROLE = [
  { keywords: ["developer","engineer","programmer","software","r&d","firmware","tech","cto"],
    skills: ["JavaScript","TypeScript","Python","React","Node.js","Git","SQL","HTML/CSS","REST API","Docker","Linux","CI/CD","AWS","Code Review","Agile/Scrum","Embedded C","C++","PCB Design","IoT","MQTT"] },
  { keywords: ["designer","graphic","ui","ux"],
    skills: ["Photoshop","Illustrator","Figma","Adobe XD","UI/UX Design","Typography","Color Theory","Wireframing","Prototyping","Branding","Motion Graphics","After Effects","InDesign","Canva"] },
  { keywords: ["hr","admin","recruit","human resource","payroll"],
    skills: ["MS Excel","HRIS","Recruitment","Payroll","Compensation & Benefits","Labor Law","Performance Management","Training & Development","Employee Relations","ATS","HR Analytics","Compliance","Onboarding","Exit Interview"] },
  { keywords: ["sales","bd","business development","account exec"],
    skills: ["MS Excel","CRM (Salesforce/HubSpot)","Sales Funnel","Cold Calling","Negotiation","Lead Generation","Account Management","Pricing Strategy","Sales Forecasting","Pipeline Management","Closing Techniques","Customer Success"] },
  { keywords: ["marketing","mkt","cmo","brand","content"],
    skills: ["Content Marketing","SEO","SEM","Google Ads","Facebook Ads","Email Marketing","Marketing Analytics","Brand Management","Market Research","Copywriting","Social Media","CRM","Google Analytics","TikTok Ads","Influencer Marketing"] },
  { keywords: ["finance","f&a","accountant","accounting","cfo","costing"],
    skills: ["MS Excel (Advanced)","Financial Analysis","Budgeting","Forecasting","Bookkeeping","Tax Filing","Financial Reporting","SAP","Oracle","ERP","IFRS/TFRS","Audit","Cash Flow Mgmt","VAT/WHT","Reconciliation"] },
  { keywords: ["pm","program management","pmo","project"],
    skills: ["Project Management","Agile/Scrum","Jira","Asana","MS Project","Risk Management","Stakeholder Management","Gantt Chart","PMBOK","Resource Planning","Scope Management","Change Management"] },
  { keywords: ["qa","quality"],
    skills: ["ISO 9001","ISO 14001","Quality Control","Quality Assurance","Audit","Risk Assessment","Lean","Six Sigma","Kaizen","FMEA","Root Cause Analysis","SPC","CAPA","8D Report"] },
  { keywords: ["pd","production","factory","operation","manufacturing"],
    skills: ["Production Planning","SAP","ERP","Lean Manufacturing","5S","TPM","Kaizen","OEE","Inventory Mgmt","Supply Chain","ISO 9001","Safety Standards","Bill of Materials","MRP"] },
  { keywords: ["sc","supply chain","logistics","warehouse","procurement"],
    skills: ["Supply Chain Management","Logistics","Inventory Mgmt","SAP MM","WMS","Procurement","Vendor Management","Demand Planning","Forecasting","Import/Export","Incoterms","ERP","Customs Clearance"] },
  { keywords: ["qs","quantity surveyor","cost"],
    skills: ["QS Software","BOQ Preparation","Cost Estimation","Tendering","Contract Administration","AutoCAD","Revit","Building Codes","Variation Orders","Final Account","Cost Control"] },
  { keywords: ["ceo","co-ceo","coo","chief","president","md","gm"],
    skills: ["Strategic Planning","Business Strategy","P&L Management","Stakeholder Mgmt","M&A","Corporate Governance","Vision Setting","Public Speaking","Investor Relations","Risk Management","Change Leadership"] },
];

var HARD_SKILLS_GENERIC = ["MS Excel","MS Word","MS PowerPoint","Email Communication","Google Workspace","Data Entry","Reporting","Time Management","Microsoft Teams","Zoom","Notion"];

function suggestHardSkills(emp){
  if (!emp) return HARD_SKILLS_GENERIC.slice();
  var hay = ((emp.pos || "") + " " + (emp.dept || "")).toLowerCase();
  var matched = [];
  HARD_SKILLS_BY_ROLE.forEach(function(role){
    var hit = role.keywords.some(function(k){ return hay.indexOf(k.toLowerCase()) >= 0; });
    if (hit) matched = matched.concat(role.skills);
  });
  // dedupe + add generic at end
  var seen = {};
  var out = [];
  matched.concat(HARD_SKILLS_GENERIC).forEach(function(s){
    if (!seen[s]) { seen[s] = true; out.push(s); }
  });
  return out;
}

/* ═══ BU MASTER LIST — 5 BU หลักของ Synergy Group (matrix allocation) ═══ */
/* แต่ละพนักงานอยู่ได้หลาย BU พร้อมกัน · เก็บใน emp.buAllocations = [{bu, pct}, ...] */
/* ═══ BU MASTER — Synergy Standard (ห้ามเปลี่ยน — เป็น business rule) ═══ */
/* Order ในทุก display: SE → SS → SN → KT → SH */
var BU_LIST = ["Smart Electronic", "Smart Solutions", "Synexta", "Kusto", "Synhub"];

var BU_META = {
  "Smart Electronic": { code: "SE", color: "#277150", company: "Synergy Technology" },
  "Smart Solutions":  { code: "SS", color: "#4ba870", company: "Synergy Technology" },
  "Synexta":          { code: "SN", color: "#facd03", company: "Synergy Innovation" },
  "Kusto":            { code: "KT", color: "#737373", company: "Kusto" },
  "Synhub":           { code: "SH", color: "#00a0e0", company: "Synergy Innovation" },
};

/* Map ชื่อเก่า → ชื่อใหม่ (สำหรับ migration data ที่มีอยู่) */
var BU_LEGACY_MAP = {
  "Smart Electronics": "Smart Electronic",   // เก่า → ใหม่ (ตัด s)
  "Smart Solution":    "Smart Solutions",    // เก่า → ใหม่ (เติม s)
  "SYNEXTA":           "Synexta",
  "KUSTO":             "Kusto",
  "SYNHUB":            "Synhub",
};

function normalizeBU(name) {
  if (!name) return "";
  return BU_LEGACY_MAP[name] || name;
}

function buCode(name) { var m = BU_META[normalizeBU(name)]; return m ? m.code : (name || "").slice(0,2).toUpperCase(); }
function buColor(name) { var m = BU_META[normalizeBU(name)]; return m ? m.color : "#374151"; }

/* คืน buAllocations ที่ครบทั้ง 5 BU เรียงตาม SE→SS→SN→KT→SH (ไม่มี = 0%) — ใช้สำหรับ display */
function getAllBUWithFallback(emp) {
  var allocs = (emp && emp.buAllocations) || [];
  // dedupe + normalize
  var byBU = {};
  allocs.forEach(function(a){
    var name = normalizeBU(a.bu);
    if (name) byBU[name] = (byBU[name] || 0) + (Number(a.pct) || 0);
  });
  return BU_LIST.map(function(buName){
    return { bu: buName, pct: byBU[buName] || 0 };
  });
}

/* คืนค่า BU หลัก (% สูงสุด) สำหรับ sort/display */
function primaryBU(emp) {
  if (!emp || !emp.buAllocations || emp.buAllocations.length === 0) return "";
  var sorted = emp.buAllocations.slice().sort(function(a, b){ return (Number(b.pct)||0) - (Number(a.pct)||0); });
  return sorted[0].bu || "";
}

/* คืนค่ารายการ BU ทั้งหมดที่พนักงานอยู่ (string list) */
function getBUList(emp) {
  if (!emp || !emp.buAllocations) return [];
  return emp.buAllocations.map(function(a){ return a.bu; }).filter(function(x){ return x; });
}

/* คืนค่า % ที่พนักงานอยู่ใน BU ใด BU หนึ่ง */
function getBUPct(emp, buName) {
  if (!emp || !emp.buAllocations) return 0;
  var found = emp.buAllocations.find(function(a){ return a.bu === buName; });
  return found ? Number(found.pct) || 0 : 0;
}

/* ═══ BENEFIT CATEGORIES & PRESET CATALOG ═══ */
var BENEFIT_CATEGORIES = {
  health:     { l: "สุขภาพ",       en: "Health",     icon: "🩺", color: "#A32D2D" },
  insurance:  { l: "ประกัน",       en: "Insurance",  icon: "🛡️", color: "#185FA5" },
  allowance:  { l: "เบี้ยเลี้ยง",  en: "Allowance",  icon: "💵", color: "#BA7517" },
  retirement: { l: "เกษียณ/ออม",  en: "Retirement", icon: "🏦", color: "#3C3489" },
  training:   { l: "พัฒนา",       en: "Training",   icon: "📚", color: "#0F6E56" },
  perks:      { l: "อื่นๆ",        en: "Perks",      icon: "🎁", color: "#7B3FA0" },
};
var BENEFIT_FREQ = {
  monthly: { l: "ต่อเดือน", en: "/month",  multiplierY: 12 },
  yearly:  { l: "ต่อปี",    en: "/year",   multiplierY: 1 },
  oneTime: { l: "ครั้งเดียว", en: "one-time", multiplierY: 0 },
};
/* ═══ COMPANY-LEVEL BENEFIT CATALOG SEED — 10 รายการตามจริงของ Synergy ═══ */
/* แก้ไขได้ใน UI · จะถูก save ลง localStorage key "synergy-company-benefits-v1" */
/* costType: "perPerson" = ต่อคน (×จำนวนคน), "total" = งบรวมทีม (ไม่ ×) */
/* tiers: [{ match: ["keyword in lv/pos"], amount, label }] — เช็ค lv ก่อน amount default */
var COMPANY_BENEFITS_SEED = [
  { id: "ben_aia",      name: "AIA",                  cat: "insurance",  amount: 4507.86, freq: "yearly", icon: "🛡️", scope: "all", empIds: [], costType: "perPerson",
    tiers: [
      { match: ["unclassified", "ceo", "co-ceo", "c-level"], amount: 21321.36, label: "แผน 1: Unclassified+" },
      { match: ["pg 7", "pg7", "manager"],                   amount: 6933.56,  label: "แผน 2: PG 7 / Manager ขึ้นไป" },
      { match: ["pg 1","pg 2","pg 3","pg 4","pg 5","pg 6","pg1","pg2","pg3","pg4","pg5","pg6","senior"], amount: 4507.86, label: "แผน 3: PG 1 - PG 6 / Senior" },
    ]
  },
  { id: "ben_health",   name: "Health Check",         cat: "health",     amount: 3000,  freq: "yearly",  icon: "🩻", scope: "all", empIds: [], costType: "perPerson" },
  { id: "ben_outing",   name: "Outing",               cat: "perks",      amount: 10000, freq: "yearly",  icon: "✈️", scope: "all", empIds: [], costType: "perPerson" },
  { id: "ben_friday",   name: "Happy Friday",         cat: "perks",      amount: 500,   freq: "monthly", icon: "🎈", scope: "all", empIds: [], costType: "total" },
  { id: "ben_lunch",    name: "Happy Lunch",          cat: "allowance",  amount: 1500,  freq: "monthly", icon: "🍱", scope: "all", empIds: [], costType: "total" },
  { id: "ben_hny",      name: "HNY (Happy New Year)", cat: "perks",      amount: 1500,  freq: "yearly",  icon: "🎉", scope: "all", empIds: [], costType: "perPerson" },
  { id: "ben_sso",      name: "SSO (ประกันสังคม)",   cat: "retirement", amount: 0,     freq: "monthly", icon: "🏛️", scope: "all", empIds: [], formula: "sso", costType: "perPerson" },
  { id: "ben_gift",     name: "Gift Card",            cat: "perks",      amount: 1000,  freq: "yearly",  icon: "🎁", scope: "all", empIds: [], costType: "perPerson" },
  { id: "ben_pvd",      name: "PVD",                  cat: "retirement", amount: 0,     freq: "monthly", icon: "🏦", scope: "all", empIds: [], formula: "pvd", costType: "perPerson" },
  { id: "ben_workmen",  name: "กองทุนเงินทดแทน",     cat: "retirement", amount: 0,     freq: "monthly", icon: "⛑️", scope: "all", empIds: [], formula: "workmen", costType: "perPerson" },
];

/* หา tier ที่ตรงกับพนักงาน (จาก lv + pos) — return amount หรือ null ถ้าไม่ match */
function getTierAmount(b, emp) {
  if (!b || !b.tiers || b.tiers.length === 0 || !emp) return null;
  var hay = (String(emp.lv || "") + " " + String(emp.pos || "")).toLowerCase();
  for (var i = 0; i < b.tiers.length; i++) {
    var t = b.tiers[i];
    var matches = (t.match || []).some(function(m){ return hay.indexOf(String(m).toLowerCase().trim()) >= 0; });
    if (matches) return Number(t.amount) || 0;
  }
  return null;
}

/* คำนวณ amount ต่อคนของแต่ละ benefit — ตรวจ tier ก่อน → formula → default amount */
function resolveBenefitAmount(b, emp) {
  if (!b || !emp) return 0;
  // 1) Tier-based pricing (เช่น AIA แผน 1/2/3 ตาม PG)
  var tierAmt = getTierAmount(b, emp);
  if (tierAmt !== null) return tierAmt;
  // 2) Formula
  var sal = Number(emp.sal) || 0;
  if (b.formula === "pvd")     return Math.round(sal * (Number(emp.pvd) || 0) / 100);
  if (b.formula === "sso")     return Math.min(750, Math.round(sal * 0.05));
  if (b.formula === "workmen") return Math.round(sal * 0.002);
  // 3) Default amount
  return Number(b.amount) || 0;
}

/* helper: นับจำนวนคนที่ eligible สำหรับ benefit นี้ จาก active emps */
function countEligible(b, activeEmps) {
  if (!b || !activeEmps) return 0;
  if (b.scope === "all") return activeEmps.length;
  return (b.empIds || []).filter(function(id){ return activeEmps.some(function(e){ return e.id === id; }); }).length;
}

/* ดึง benefits ที่ใช้กับพนักงานคนนี้จริง — ตาม scope ของ catalog */
function getEffectiveBenefits(emp, catalog) {
  if (!emp || !catalog) return [];
  return catalog.filter(function(b){
    if (b.scope === "all") return true;
    return (b.empIds || []).indexOf(emp.id) >= 0;
  });
}

/* คำนวณ cost ของพนักงาน 1 คน — อิงจาก companyBenefits catalog */
/* activeEmps optional: ใช้สำหรับเฉลี่ย "total" cost type ตามจำนวนคน */
function calcEmpCost(e, catalog, activeEmps) {
  if (!e) return { cashMonth: 0, benefitMonth: 0, benefitYear: 0, benefitOneTime: 0, bonusYear: 0, totalMonth: 0, totalYear: 0 };
  var cashMonth = (Number(e.sal)||0) + (Number(e.pa)||0) + (Number(e.dil)||0);
  var benefitMonth = 0, benefitYear = 0, benefitOneTime = 0;
  var effective = catalog ? getEffectiveBenefits(e, catalog) : (e.benefits || []);
  effective.forEach(function(b){
    if (!b) return;
    if (b.eligible === false) return;
    var amt;
    if (catalog && b.costType === "total") {
      // งบรวม → เฉลี่ยตามจำนวนคนที่ eligible (สำหรับแสดง CTC ต่อคน)
      var eligibleN = activeEmps ? countEligible(b, activeEmps) : ((b.scope === "all") ? 1 : Math.max(1, (b.empIds||[]).length));
      eligibleN = Math.max(1, eligibleN);
      amt = (Number(b.amount) || 0) / eligibleN;
    } else {
      amt = catalog ? resolveBenefitAmount(b, e) : (Number(b.amount) || 0);
      if (!catalog) {
        // legacy fallback for old per-emp array
        if (/PVD|provident/i.test(b.name||"")) amt = Math.round((Number(e.sal)||0) * (Number(e.pvd)||0) / 100);
        if (/ประกันสังคม|social security|^SSO/i.test(b.name||"")) amt = Math.min(750, Math.round((Number(e.sal)||0) * 0.05));
      }
    }
    if (b.freq === "monthly") benefitMonth += amt;
    else if (b.freq === "yearly") benefitYear += amt;
    else benefitOneTime += amt;
  });
  var curY = new Date().getFullYear();
  var bonusMonths = (e.bon || []).filter(function(b){ return Number(b.yr) === curY; }).reduce(function(s,b){ return s + (Number(b.mo)||0); }, 0);
  var bonusYear = (Number(e.sal)||0) * bonusMonths;
  var totalMonth = cashMonth + benefitMonth;
  var totalYear = (cashMonth * 12) + (benefitMonth * 12) + benefitYear + bonusYear + benefitOneTime;
  return { cashMonth: cashMonth, benefitMonth: benefitMonth, benefitYear: benefitYear, benefitOneTime: benefitOneTime, bonusYear: bonusYear, totalMonth: totalMonth, totalYear: totalYear };
}

/* ═══ PG LEVELS ═══ (ตามที่บริษัทกำหนด) */
var LEVELS = [
  { code: "PG 1",          desc: "คนสวน แม่บ้าน พนักงานขับรถ Operator และ Technician · ประสบการณ์ 0-3 ปี · วุฒิต่ำกว่าปริญญาตรี" },
  { code: "PG 2",          desc: "คนสวน แม่บ้าน พนักงานขับรถ Operator และ Technician · ประสบการณ์ 3+ ปี · วุฒิต่ำกว่าปริญญาตรี" },
  { code: "PG 3",          desc: "วุฒิอนุปริญญา และวุฒิปริญญาตรี · ประสบการณ์ 0-3 ปี" },
  { code: "PG 4",          desc: "วุฒิปริญญาตรีหรือสูงกว่า · ประสบการณ์ 3 ปีขึ้นไป" },
  { code: "PG 5",          desc: "Senior Officer · วุฒิปริญญาตรีหรือสูงกว่า · ประสบการณ์ 5 ปีขึ้นไป" },
  { code: "PG 6",          desc: "Asst. Manager · ประสบการณ์ 7 ปีขึ้นไป" },
  { code: "PG 7",          desc: "Manager · ประสบการณ์ 10 ปีขึ้นไป" },
  { code: "PG 8",          desc: "Senior Manager · ประสบการณ์ 12 ปีขึ้นไป" },
  { code: "Unclassified",  desc: "(C-Level) CEO, CO-CEO · ประสบการณ์ 15 ปีขึ้นไป" },
];
function getLevelDesc(code) {
  if (!code) return "";
  var s = String(code).trim();
  for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].code === s) return LEVELS[i].desc;
  return "";
}

/* ═══ COMPANIES ═══ */
/* ═══ Theme Dictionary (สำหรับ extract themes จาก comments) ═══ */
var THEME_DICT = [
  { id: "comp",     label: "เงินเดือน · Compensation",   color: "#BA7517", emoji: "💰", keywords: ["เงินเดือน", "ค่าตอบแทน", "ค่าจ้าง", "รายได้", "salary", "compensation", "pay", "เพิ่มเงิน", "ปรับเงิน", "wage", "income", "โบนัส", "bonus"] },
  { id: "team",     label: "ทีมเวิร์ค · Teamwork",         color: "#0F6E56", emoji: "🤝", keywords: ["ทีม", "team", "เพื่อนร่วม", "ร่วมมือ", "สามัคคี", "teamwork", "collaboration", "ช่วยกัน", "บรรยากาศทีม"] },
  { id: "career",   label: "ความก้าวหน้า · Career",        color: "#534AB7", emoji: "📈", keywords: ["ก้าวหน้า", "เลื่อน", "promote", "promotion", "career", "growth", "เติบโต", "ตำแหน่ง", "advance", "อนาคต", "ทางก้าวหน้า"] },
  { id: "workload", label: "ภาระงาน · Workload",          color: "#A32D2D", emoji: "⏰", keywords: ["งานหนัก", "ot", "overtime", "workload", "overload", "ภาระ", "หนักเกิน", "balance", "สมดุล", "work-life", "เวลา", "เลิกงาน", "ดึก"] },
  { id: "tools",    label: "ระบบ · Tools/Tech",           color: "#185FA5", emoji: "🛠", keywords: ["ระบบ", "เทคโนโลยี", "อุปกรณ์", "system", "tool", "tech", "technology", "เครื่อง", "software", "app", "internet"] },
  { id: "training", label: "ฝึกอบรม · Training",          color: "#0F6E56", emoji: "📚", keywords: ["อบรม", "training", "course", "เรียน", "ฝึก", "learn", "learning", "develop", "พัฒนา", "skill", "ทักษะ", "เรียนรู้"] },
  { id: "env",      label: "บรรยากาศ · Environment",      color: "#1D9E75", emoji: "🏢", keywords: ["บรรยากาศ", "สถานที่", "environment", "atmosphere", "office", "สภาพ", "workplace", "ออฟฟิศ", "ที่ทำงาน", "place"] },
  { id: "leader",   label: "ผู้บริหาร · Leadership",       color: "#3C3489", emoji: "👔", keywords: ["หัวหน้า", "ผู้บริหาร", "manager", "leader", "leadership", "บริหาร", "ceo", "supervisor", "boss", "นาย"] },
  { id: "welfare",  label: "สวัสดิการ · Welfare",         color: "#993556", emoji: "🩺", keywords: ["สวัสดิการ", "welfare", "benefit", "ประกัน", "insurance", "สุขภาพ", "health", "ค่ารักษา", "วันลา", "leave", "วันหยุด"] },
  { id: "ethic",    label: "จริยธรรม · Ethic/Trust",       color: "#3B82B8", emoji: "💜", keywords: ["จริงใจ", "ซื่อสัตย์", "เชื่อใจ", "trust", "integrity", "ethic", "เป็นธรรม", "fair", "โปร่งใส", "transparent", "ยุติธรรม"] },
  { id: "innov",    label: "นวัตกรรม · Innovation",        color: "#7F77DD", emoji: "💡", keywords: ["นวัตกรรม", "innovation", "ใหม่", "ไอเดีย", "idea", "creative", "สร้างสรรค์", "เทคนิค"] },
  { id: "respo",    label: "ความรับผิดชอบ · Responsibility", color: "#27500A", emoji: "✅", keywords: ["รับผิดชอบ", "responsible", "accountable", "duty", "หน้าที่", "ใส่ใจ", "ตั้งใจ", "attentive"] },
  { id: "comm",     label: "การสื่อสาร · Communication",   color: "#0C447C", emoji: "💬", keywords: ["สื่อสาร", "communicate", "communication", "พูด", "เจรจา", "อธิบาย", "ฟัง", "เข้าใจ"] },
  { id: "flex",     label: "ความยืดหยุ่น · Flexibility",   color: "#85B7EB", emoji: "🌊", keywords: ["ยืดหยุ่น", "flexible", "ปรับตัว", "adapt", "agile"] },
  { id: "policy",   label: "นโยบาย · Policy",             color: "#444441", emoji: "📋", keywords: ["นโยบาย", "policy", "เป้าหมาย", "goal", "ทิศทาง", "direction", "vision", "วิสัยทัศน์"] },
];
function extractThemes(text) {
  if (!text) return [];
  var lower = String(text).toLowerCase();
  var hits = [];
  THEME_DICT.forEach(function(t){
    for (var i = 0; i < t.keywords.length; i++) {
      if (lower.indexOf(t.keywords[i].toLowerCase()) >= 0) { hits.push(t.id); break; }
    }
  });
  return hits;
}
function getThemeById(id) { return THEME_DICT.find(function(t){ return t.id === id; }); }
// แยก comment ที่พนักงานเขียนเป็นหลายข้อ (1. xxx 2. yyy / - xxx - yyy / multi-line) ออกเป็น sub-points
function splitComment(text) {
  text = String(text || "").trim();
  if (!text) return [];
  var DEL = "\u0001";
  // 1) Numbered: "1." "2)" "3、" รองรับทั้งเลขอารบิก และเลขไทย ๑-๙
  var marked = text.replace(/(?:^|[\s\n])([\d\u0E51-\u0E59]+)\s*[\.\)、]\s+/g, DEL);
  if (marked.indexOf(DEL) >= 0) {
    var parts = marked.split(DEL).map(function(s){ return s.trim(); }).filter(function(s){ return s.length > 5; });
    if (parts.length >= 2) return parts;
  }
  // 2) Bullets: - • · * (อย่างน้อย 2 ข้อ)
  var bulletMarked = text.replace(/(?:^|[\s\n])[-•·*]\s+/g, DEL);
  if (bulletMarked.indexOf(DEL) >= 0) {
    var bulletParts = bulletMarked.split(DEL).map(function(s){ return s.trim(); }).filter(function(s){ return s.length > 5; });
    if (bulletParts.length >= 2) return bulletParts;
  }
  // 3) Multi-line (2-8 lines)
  var lines = text.split(/\n+/).map(function(s){ return s.trim(); }).filter(function(s){ return s.length > 10; });
  if (lines.length >= 2 && lines.length <= 8) return lines;
  return [text];
}
// แยก "หัวข้อ" และ "รายละเอียด" จาก sub-point เดียว — ใช้ตัวแบ่ง: เพื่อ/เพราะ/ทำให้/. /\n /,
function splitHeadDetail(text) {
  text = String(text || "").trim();
  if (!text) return { head: "", detail: "" };
  if (text.length <= 60) return { head: text, detail: "" };
  // หา breakpoint แรกๆ ระหว่าง 18-90 chars
  var slice = text.slice(0, 100);
  var markers = [
    { pat: /\s+เพื่อ\s+/, off: 0 }, { pat: /\s+เพราะ\s+/, off: 0 },
    { pat: /\s+ที่จะ\s+/, off: 0 }, { pat: /\s+ทำให้\s+/, off: 0 },
    { pat: /\s+โดย\s+/, off: 0 },   { pat: /\.\s+/, off: 0 },
    { pat: /\n+/, off: 0 },         { pat: /,\s+/, off: 0 },
  ];
  var best = -1;
  markers.forEach(function(m){
    var match = slice.match(m.pat);
    if (match && match.index >= 18 && match.index <= 90) {
      if (best < 0 || match.index < best) best = match.index;
    }
  });
  if (best > 0) {
    return { head: text.slice(0, best).trim(), detail: text.slice(best).trim() };
  }
  // Fallback: ตัดที่ word-boundary ใกล้ 60
  var sp = slice.lastIndexOf(" ", 60);
  if (sp > 30) return { head: text.slice(0, sp).trim() + "...", detail: text.slice(sp).trim() };
  return { head: text.slice(0, 60).trim() + "...", detail: text.slice(60).trim() };
}
/* Pillar detection — map question header → pillar (5 categories)
   ลำดับสำคัญ: Risk → Stay → Strengths → Priority → Suggestions
   เหตุที่ Stay มาก่อน Strengths: เพราะ Q3 มีคำว่า "คุณค่า" และ "แรงบันดาลใจ"
   ซึ่งอาจทับซ้อนกับ Q4 ได้ ต้อง match Q3-specific keywords ก่อน */
function detectPillar(header) {
  if (!header) return null;
  var s = String(header).toLowerCase();
  // 1. Risk (specific negation) — ต้องมี "ไม่"
  if (/ไม่อยู่|ไม่เลือก|ไม่ทำงาน|ลาออก|leave|resign|quit|ไม่ทำ.*งาน/i.test(s)) return "risk";
  // 2. Stay (Q3 — มีคำเฉพาะ "ทำงานต่อ", "เลือกทำงาน", "ทำงานกับองค์กรของเรา", "แรงบันดาลใจ", "อยู่ต่อ", "ต่อเนื่อง")
  if (/เลือกทำงาน|ทำงานต่อ|อยู่ต่อ|ทำงานกับองค์กรของเรา|ทำงานต่อไป|แรงบันดาลใจ|ศักยภาพอย่างดี|inspirat|continue|why.*work/i.test(s)) return "stay";
  // 3. Strengths (Q4 — เคร่งครัด: ต้องมี "จุดแข็ง" หรือ "มอบให้")
  if (/3 จุดแข็ง|จุดแข็ง|strength|มอบให้กับทีม|มอบให้.*องค์กร|มอบให้/i.test(s)) return "strengths";
  // 4. Priority (Q2 — ปรับปรุงแก้ไขลำดับแรก)
  if (/ลำดับแรก|priority|improve.*first|first|ต้องการให้บริษัท.*ปรับปรุง/i.test(s)) return "priority";
  // 5. Suggestions (Q1 — ข้อเสนอแนะทั่วไป)
  if (/ข้อเสนอแนะ|recommend|suggestion/i.test(s)) return "suggestions";
  return "suggestions"; // default
}

/* ═══ Synergy 360° Questions (18 ข้อมาตรฐาน) ═══ */
var SYNERGY_360_QUESTIONS = [
  { n: 1,  k: "S", t: "Synergy", d: 'เชื่อใน "พลังแห่งการทำงานร่วมกัน" ที่ไม่ใช่แค่การรวมตัว แต่เป็นการเกื้อหนุน สนับสนุน และเสริมสร้างกันและกัน เพื่อบรรลุเป้าหมายร่วมกันอย่างมีประสิทธิภาพ' },
  { n: 2,  k: "P", t: "Performance Excellence", d: "มุ่งมั่นในผลลัพธ์ที่เป็นเลิศ ทั้งในแง่ของคุณภาพ ประสิทธิภาพ ส่งมอบคุณค่าที่แท้จริงให้แก่ลูกค้าและพันธมิตร" },
  { n: 3,  k: "A", t: "Agility", d: "เรียนรู้การเปลี่ยนแปลง พร้อมปรับตัว ปรับใช้ในแง่มุมที่เหมาะสม ด้วยความเข้าใจในองค์กร" },
  { n: 4,  k: "C", t: "Customer Focus", d: '"ใส่ใจลูกค้า" เข้าใจความต้องการของลูกค้า และสร้างประสบการณ์ที่ดีที่สุดให้แก่ลูกค้า' },
  { n: 5,  k: "E", t: "Ethic", d: "ประพฤติ-ปฏิบัติ ดำเนินธุรกิจด้วยความซื่อสัตย์ โปร่งใส และมีจริยธรรมในทุกระดับ เพื่อสร้างความเชื่อมั่นและความยั่งยืน" },
  { n: 6,  k: "",  t: "Entrepreneurial", d: "มีความเป็นเจ้าของในงาน มีความจงรักภักดีต่อองค์กร และให้เกียรติต่อผู้ร่วมงานและลูกค้า" },
  { n: 7,  k: "",  t: "Yes We Can Attitude", d: 'มีความเชื่อมั่นในทีม และคิดเชิงบวกว่า "เราทำได้ทุกอย่าง"' },
  { n: 8,  k: "",  t: "Expertise", d: "มีความรู้ ทักษะ และความเชี่ยวชาญในงานที่รับผิดชอบ" },
  { n: 9,  k: "",  t: "Accountability", d: "รับผิดชอบงานที่ได้รับมอบหมาย และสามารถรับผลของการตัดสินใจของตนเองได้" },
  { n: 10, k: "",  t: "Satisfaction", d: "ความสามารถในการปฏิบัติงานให้เกิดความพึงพอใจสูงสุดแก่ผู้ร่วมงานหรือลูกค้าภายใน" },
  { n: 11, k: "",  t: "Communication", d: "สื่อสารได้อย่างชัดเจน เข้าใจง่าย และตรงประเด็น ทั้งในการพูดและเขียน" },
  { n: 12, k: "",  t: "Flexible", d: "ยืดหยุ่นต่อการเปลี่ยนแปลง และปรับตัวให้เข้ากับสถานการณ์หรือเพื่อนร่วมงานได้ดี" },
  { n: 13, k: "",  t: "Growth Mindset", d: "มีความพร้อมในการเรียนรู้ และพัฒนาตนเองอย่างต่อเนื่อง" },
  { n: 14, k: "",  t: "Innovation", d: "มีความคิดสร้างสรรค์ และสามารถเสนอแนวทางใหม่ในการพัฒนาองค์กร" },
  { n: 15, k: "",  t: "Trust", d: "มีความน่าเชื่อถือ และได้รับความไว้วางใจจากผู้ร่วมงานในการทำงานร่วมกัน" },
  { n: 16, k: "",  t: "One Stop Service (Multi-skill)", d: "สามารถทำงานได้หลากหลายด้าน และช่วยเหลือในงานอื่นได้เมื่อจำเป็น" },
  { n: 17, k: "",  t: "Planning", d: "การวางแผนในการทำงาน เพื่อให้บรรลุเป้าหมายที่ตั้งไว้" },
  { n: 18, k: "",  t: "Problem Solving", d: "ความสามารถในการแก้ปัญหา วิเคราะห์สาเหตุ และหาวิธีแก้ไขอย่างมีประสิทธิภาพ" },
];

/* ═══ i18n translation map ═══ */
var T = {
  en: {
    employees: "Employees", dashboard: "Dashboard", orgChart: "Org Chart", daily: "Daily", approvals: "Approvals", payroll: "Payroll",
    info: "Info", salary: "Salary", timeAndLeave: "Time & Leave", documents: "Documents",
    active: "Active", resigned: "Resigned", all: "All",
    sortFilter: "Sort & Filter", dashboardSummary: "Dashboard Summary",
    searchPlaceholder: "Search name, code, dept...", resign: "Resign",
    company: "Company", department: "Department", position: "Position", level: "Level (PG)", location: "Location",
    employeeType: "Employee Type", gender: "Gender", maritalStatus: "Marital Status",
    birthMonth: "Birth Month", birthday: "Birthday",
    bloodType: "Blood Type", mbti: "MBTI", disc: "DISC",
    performanceGrade: "Performance Grade", skillGap: "Skill Gap", trainings: "Trainings",
    clearAllFilters: "✕ Clear All Filters", showing: "Showing", people: "people",
    preparedBy: "Prepared By", approvedBy: "Approved By", date: "Date",
    allCompanies: "All Companies", allDepartments: "All Departments",
    allPositions: "All Positions", allLevels: "All Levels", allLocations: "All Locations",
    allTypes: "All Types", allMonths: "All Months", allMBTI: "All MBTI", allDISC: "All DISC",
    allGrades: "All Grades", allCourses: "All Courses",
    today: "Today", thisWeek: "This Week", thisMonth: "This Month", noFilter: "No Filter",
    hasGap: "⚠ Has Gap (needs dev)", allPassed: "✓ All Passed", typePrefix: "Type ",
    chartActiveSuffix: "active in",
    clickEmpDetail: "Click employee for details · filter by company tab above ·",
    aLevel: "A Level 7-8", bLevel: "B Level 5-6", cLevel: "C Level 3-4", dLevel: "D Level 1-2",
    summary: "Summary",
    uploadSig: "📁 Upload Signature", clearSig: "✕ Clear", clickToSign: "Click to sign",
    clickToEditDate: "Click to edit date", editName: "Edit name",
    loadingMsg: "Loading Synergy Employee DB...", failedToLoad: "Failed to load",
  },
  th: {
    employees: "พนักงาน", dashboard: "แดชบอร์ด", orgChart: "ผังองค์กร", daily: "รายวัน", approvals: "อนุมัติ", payroll: "เงินเดือนรวม",
    info: "ข้อมูลทั่วไป", salary: "เงินเดือน", timeAndLeave: "เวลา & การลา", documents: "เอกสาร",
    active: "ทำงานอยู่", resigned: "ลาออก", all: "ทั้งหมด",
    sortFilter: "เรียง & กรอง", dashboardSummary: "Dashboard สรุป",
    searchPlaceholder: "ค้นหาชื่อ, รหัส, แผนก...", resign: "ทำลาออก",
    company: "บริษัท", department: "แผนก", position: "ตำแหน่ง", level: "ระดับ (PG)", location: "สถานที่",
    employeeType: "ประเภทพนง.", gender: "เพศ", maritalStatus: "สถานภาพ",
    birthMonth: "เดือนเกิด", birthday: "วันเกิด",
    bloodType: "กรุ๊ปเลือด", mbti: "MBTI", disc: "DISC",
    performanceGrade: "Performance Grade", skillGap: "Skill Gap", trainings: "ผ่านอบรม",
    clearAllFilters: "✕ ล้าง Filter ทั้งหมด", showing: "แสดง", people: "คน",
    preparedBy: "ผู้จัดทำ", approvedBy: "ผู้อนุมัติ", date: "วันที่",
    allCompanies: "ทุกบริษัท", allDepartments: "ทุกแผนก",
    allPositions: "ทุกตำแหน่ง", allLevels: "ทุกระดับ", allLocations: "ทุกสถานที่",
    allTypes: "ทุกประเภท", allMonths: "ทุกเดือน", allMBTI: "ทุก MBTI", allDISC: "ทุก DISC",
    allGrades: "ทุก Grade", allCourses: "ทุกหลักสูตร",
    today: "วันนี้", thisWeek: "สัปดาห์นี้", thisMonth: "เดือนนี้", noFilter: "ไม่กรอง",
    hasGap: "⚠ มี Gap ต้องพัฒนา", allPassed: "✓ ผ่านทุกด้าน", typePrefix: "กรุ๊ป ",
    chartActiveSuffix: "คน active ใน",
    clickEmpDetail: "คลิกพนักงานเพื่อดูรายละเอียด · กรองตามบริษัทด้วยแท็บด้านบน ·",
    aLevel: "A Level 7-8", bLevel: "B Level 5-6", cLevel: "C Level 3-4", dLevel: "D Level 1-2",
    summary: "สรุป",
    uploadSig: "📁 อัพโหลดลายเซ็น", clearSig: "✕ ล้าง", clickToSign: "คลิกเพื่อเซ็น",
    clickToEditDate: "คลิกเพื่อแก้วันที่", editName: "แก้ชื่อ",
    loadingMsg: "กำลังโหลด Synergy Employee DB...", failedToLoad: "โหลดไม่สำเร็จ",
  },
};

var COMPANIES = [
  { code: "SYNTECH", name: "Synergy Technology", full: "Synergy Technology (SYNTECH)", color: "#1D6B35", bg: "#1D6B3515" },
  { code: "SYNHUB",  name: "Synergy Innovation", full: "Synergy Innovation (SYNHUB)",  color: "#3B82B8", bg: "#3B82B815" },
  { code: "KUSTO",   name: "Kusto & Co",         full: "Kusto & Co",                   color: "#6B7280", bg: "#6B728018" },
];
function getCompany(code) {
  if (!code) return null;
  var s = String(code).trim();
  // exact code match first
  for (var i = 0; i < COMPANIES.length; i++) if (COMPANIES[i].code === s) return COMPANIES[i];
  // case-insensitive code match
  var su = s.toUpperCase();
  for (var j = 0; j < COMPANIES.length; j++) if (COMPANIES[j].code.toUpperCase() === su) return COMPANIES[j];
  // name match (case-insensitive, substring)
  var sl = s.toLowerCase();
  for (var k = 0; k < COMPANIES.length; k++) {
    var n = COMPANIES[k].name.toLowerCase();
    var f = COMPANIES[k].full.toLowerCase();
    if (n === sl || f === sl) return COMPANIES[k];
    if (sl.indexOf(n) >= 0 || sl.indexOf(COMPANIES[k].code.toLowerCase()) >= 0) return COMPANIES[k];
  }
  return null;
}

/** คืน code มาตรฐาน (SYNTECH/SYNHUB/KUSTO) จาก input อะไรก็ได้ */
function normalizeCompany(input) {
  var c = getCompany(input);
  return c ? c.code : (input || "");
}

/* ═══ THAI TITLE PARSING ═══
   list เรียงจากยาว→สั้น เพื่อให้ตัดคำนำหน้าที่ยาวก่อน (ป้องกัน "นางสาว" ถูกตัดเป็น "นาง")
*/
var TITLE_LIST = [
  "ว่าที่ ร.ต.หญิง","ว่าที่ร.ต.หญิง","ว่าที่ ร.ท.หญิง","ว่าที่ ร.อ.หญิง",
  "ว่าที่ ร.ต.","ว่าที่ร.ต.","ว่าที่ ร.ท.","ว่าที่ ร.อ.",
  "พล.ต.ท.หญิง","พล.ต.ต.หญิง","พล.ต.อ.หญิง",
  "พล.ร.อ.","พล.ร.ท.","พล.ร.ต.",
  "พล.ต.ต.","พล.ต.ท.","พล.ต.อ.","พล.ต.","พล.ท.","พล.อ.",
  "ร.ต.ท.หญิง","ร.ต.อ.หญิง","พ.ต.ท.หญิง","พ.ต.อ.หญิง",
  "ร.ต.ท.","ร.ต.อ.","พ.ต.ท.","พ.ต.อ.","พ.ต.ต.","พ.ต.",
  "น.ต.หญิง","น.อ.หญิง","น.ท.หญิง",
  "น.ต.","น.อ.","น.ท.",
  "ร.ต.หญิง","ร.ท.หญิง","ร.อ.หญิง",
  "ร.ต.","ร.ท.","ร.อ.",
  "ศาสตราจารย์ ดร.","รองศาสตราจารย์ ดร.","ผู้ช่วยศาสตราจารย์ ดร.",
  "ศ.ดร.","รศ.ดร.","ผศ.ดร.","ศ.","รศ.","ผศ.",
  "ดร.","Dr.","Prof.",
  "ด.ช.","ด.ญ.",
  "นางสาว","น.ส.",
  "นาย","นาง",
  "Mr.","Mrs.","Ms.","Miss","Master",
];

/** ลบคำนำหน้าไทยออกจากชื่อ (ใช้กับ sort) */
function stripTitle(fullName) {
  if (!fullName) return "";
  var n = String(fullName).trim();
  for (var i = 0; i < TITLE_LIST.length; i++) {
    var t = TITLE_LIST[i];
    if (n.indexOf(t) === 0) {
      n = n.substring(t.length).replace(/^\s+/, "");
      break;
    }
  }
  return n;
}

/** แยกชื่อเต็มเป็น {title, firstName, lastName} */
function parseName(fullName) {
  if (!fullName) return { title: "", firstName: "", lastName: "" };
  var n = String(fullName).trim();
  var title = "";
  for (var i = 0; i < TITLE_LIST.length; i++) {
    var t = TITLE_LIST[i];
    if (n.indexOf(t) === 0) {
      title = t;
      n = n.substring(t.length).replace(/^\s+/, "");
      break;
    }
  }
  var parts = n.split(/\s+/);
  var firstName = parts[0] || "";
  var lastName = parts.slice(1).join(" ") || "";
  return { title: title, firstName: firstName, lastName: lastName };
}

/** รวม title + firstName + lastName กลับเป็นชื่อเต็ม (มีช่องว่างคั่น) */
function composeName(title, firstName, lastName) {
  var parts = [];
  if (title) parts.push(title);
  if (firstName) parts.push(firstName);
  if (lastName) parts.push(lastName);
  return parts.join(" ").trim();
}

/* ═══ EXCEL COLUMN MAPPING ═══ */
var COL_MAP = {
  "Emp Code": "ec", "emp code": "ec", "รหัสพนักงาน": "ec", "EmpCode": "ec", "Emp_Code": "ec",
  "Company": "company", "บริษัท": "company", "สังกัด": "company", "Company Code": "company",
  "Group": "group", "กลุ่ม": "group",
  "BU": "bu_raw", "Business Unit": "bu_raw", "BU Allocations": "bu_raw", "BUs": "bu_raw",   // freeform "BU1:50, BU2:50"
  "BU 1": "bu1", "BU1": "bu1", "BU 1 %": "bu1_pct", "BU1 %": "bu1_pct",
  "BU 2": "bu2", "BU2": "bu2", "BU 2 %": "bu2_pct", "BU2 %": "bu2_pct",
  "BU 3": "bu3", "BU3": "bu3", "BU 3 %": "bu3_pct", "BU3 %": "bu3_pct",
  "BU 4": "bu4", "BU4": "bu4", "BU 4 %": "bu4_pct", "BU4 %": "bu4_pct",
  "BU 5": "bu5", "BU5": "bu5", "BU 5 %": "bu5_pct", "BU5 %": "bu5_pct",
  "Title": "title", "คำนำหน้า": "title", "คำนำหน้าชื่อ": "title", "Prefix": "title",
  "First Name": "firstName", "FirstName": "firstName", "ชื่อจริง": "firstName", "ชื่อ (ไทย)": "firstName", "ชื่อ-ไทย": "firstName",
  "Last Name": "lastName", "LastName": "lastName", "Surname": "lastName", "นามสกุล": "lastName", "สกุล": "lastName", "นามสกุล (ไทย)": "lastName",
  "Name&Surname": "name", "Name & Surname": "name", "ชื่อ-สกุล": "name", "ชื่อ-นามสกุล": "name", "Name": "name", "ชื่อ": "name", "ชื่อ-สกุล (ไทย)": "name",
  "Name (EN)": "nameEn", "ชื่อ-สกุล (EN)": "nameEn", "English Name": "nameEn", "ชื่ออังกฤษ": "nameEn",
  "Nickname": "nick", "ชื่อเล่น": "nick",
  "Sex": "sex", "เพศ": "sex",
  "ID.CARD NO.": "idc", "ID Card": "idc", "เลขบัตรประชาชน": "idc", "ID.CARD": "idc", "บัตรประชาชน": "idc",
  "Date of Birth": "dob", "วันเกิด": "dob", "DOB": "dob", "Birthday": "dob",
  "ปีนักกษัตร": "zodiac", "ปีนักษัตร": "zodiac", "Zodiac": "zodiac",
  "Blood": "blood", "กรุ๊ปเลือด": "blood", "Blood Type": "blood",
  "Department": "dept", "แผนก": "dept", "Dept": "dept",
  "Position": "pos", "ตำแหน่ง": "pos",
  "Level": "lv", "ระดับ": "lv",
  "Location": "loc", "สถานที่": "loc",
  "Start Date": "sd", "วันเริ่มงาน": "sd", "เริ่มงาน": "sd",
  "Probation 60 Day": "p60", "ทดลอง 60 วัน": "p60",
  "Probation 119 Day": "p119", "ทดลอง 119 วัน": "p119",
  "ที่อยู่ตามบัตรประชาชน": "addr1", "ที่อยู่บัตร": "addr1", "Address (ID)": "addr1",
  "ที่อยู่ปัจจุบัน": "addr2", "Current Address": "addr2",
  "โทรศัพท์": "ph", "Phone": "ph", "เบอร์โทร": "ph", "Tel": "ph",
  "Email": "em", "อีเมล": "em",
  "LINE": "line", "LINE ID": "line",
  "สถานะสมรส": "ms", "Marital": "ms", "สถานภาพ": "ms",
  "ศาสนา": "rel", "Religion": "rel",
  "รพ.ประกันสังคม": "ssh", "Hospital": "ssh", "รพ.สปส.": "ssh",
  "ไซต์เสื้อ": "shirt", "Shirt": "shirt", "Shirt Size": "shirt",
  "ยานพาหนะ รถยนต์ / จยย.": "car", "ยานพาหนะ": "car", "Vehicle": "car",
  "แพ้อาหาร หรือ มีโรคประจำตัวหรือไม่? โปรดพิมพ์ระบุ": "alg", "แพ้อาหาร": "alg", "โรคประจำตัว": "alg", "Allergy": "alg",
  "คู่สมรส": "sp", "Spouse": "sp",
  "เบอร์โทรศัพท์คู่สมรส": "spp", "Spouse Phone": "spp",
  "บุตร": "ch", "Children": "ch",
  "ระดับการศึกษา": "_eduLv", "Education Level": "_eduLv",
  "วุฒิการศึกษา": "_eduDeg", "Degree": "_eduDeg",
  "คณะ-สาขาวิชา": "_eduMj", "Major": "_eduMj",
  "สถาบันการศึกษา": "_eduIns", "Institute": "_eduIns",
  "รายชื่อผู้ติดต่อได้ในกรณีฉุกเฉิน": "ecn", "Emergency Contact": "ecn", "ผู้ติดต่อฉุกเฉิน": "ecn",
  "บิดา": "fa", "Father": "fa",
  "มารดา": "mo", "Mother": "mo",
  "Insurance G.": "ins", "ประกันกลุ่ม": "ins", "Insurance": "ins",
  "PVD SCB": "_pvd", "PVD": "_pvd", "PVD (%)": "_pvd",
  "เงินเดือน (บาท)": "sal", "เงินเดือน": "sal", "Salary": "sal",
  "ค่าตำแหน่ง": "pa", "Position Allowance": "pa",
  "เบี้ยขยัน": "dil", "Diligence": "dil",
  "OT (ชม./เดือน)": "ot", "OT": "ot",
  "ธนาคาร": "bk", "Bank": "bk",
  "เลขบัญชี": "ba", "Bank Account": "ba",
  "MBTI": "mbti",
  "DISC": "disc",
  "P-Possibility": "_cs0", "O-Ownership": "_cs1", "S-Successor": "_cs2", "S-Sincere": "_cs3",
  "I-Ideation": "_cs4", "B-Be Better": "_cs5", "L-Learner": "_cs6", "E-Empathy": "_cs7",
  "Y-Yes we Can": "_cs8", "C-Communication": "_cs9",
  "KPI Corporate": "ck", "KPI Individual": "ik", "KPI Total": "tk",
  "Engagement Score": "egs", "Engagement": "egs",
  "หมายเหตุ": "_note", "Note": "_note", "Remark": "_note",
};

function parseExcelDate(v) {
  if (!v) return "";
  if (typeof v === "number") {
    var d = new Date((v - 25569) * 86400000);
    if (!isNaN(d)) return d.toISOString().slice(0, 10);
  }
  var s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    var parts = s.split("/");
    var yr = Number(parts[2]);
    if (yr > 2400) yr -= 543;
    return yr + "-" + parts[1].padStart(2, "0") + "-" + parts[0].padStart(2, "0");
  }
  return s;
}

function excelRowToEmp(row) {
  var e = { id: uid(), ec: "", name: "", nameEn: "", nick: "", pic: "", sex: "", idc: "", dob: "", zodiac: "", blood: "", dept: "", pos: "", lv: "PG 3", loc: "", et: "ประจำ", sd: "", p60: "", p119: "", addr1: "", addr2: "", ph: "", em: "", line: "", ms: "", rel: "", ssh: "", shirt: "", car: "", alg: "", sp: "", spp: "", ch: 0, ecn: "", ecr: "", ecp: "", fa: "", mo: "", edu: [], exp: [], cert: [], lang: [], mbti: "", disc: "", hs: [], ss: [], cs: [5,5,5,5,5,5,5,5,5,5], trn: [], trm: [], sal: 0, salH: [], pa: 0, dil: 0, ot: 0, bon: [], pvd: 5, bk: "", ba: "", ins: "", ssn: "", ck: 0, ik: 0, tk: 0, kH: [], cp: [], er: [], egs: 0, egH: [], act: [], promo: [], inc: [], leaves: [], lvBal: {sick:30,personal:6,vacation:6,maternity:90,ordain:15,military:60,other:0}, timeRec: [], docReq: [], otReq: [], offsite: [], shifts: [], resign: null, licenses: [], payslips: [], payInfo: {taxId:"",ssNo:"",pvdPct:5,dependents:0,bankAcc:"",bankCode:"014 ไทยพาณิชย์",bankBranch:"0001"}, surveys: [], onboard: null, pendingChanges: [], files: [], benefits: [], buAllocations: [], group: "", recruitmentStartDate: "", hireCost: 0, hireSource: "" };
  var bu_temp = { 1: {}, 2: {}, 3: {}, 4: {}, 5: {} };  // กลุ่ม bu1, bu1_pct ฯลฯ
  var bu_raw = "";
  var eduLv = "", eduDeg = "", eduMj = "", eduIns = "", note = "";
  var NUM_FIELDS = { ch:1, sal:1, pa:1, dil:1, ot:1, ck:1, ik:1, tk:1, egs:1 };
  var keys = Object.keys(row);
  for (var ki = 0; ki < keys.length; ki++) {
    var col = keys[ki];
    var val = row[col];
    if (val === null || val === undefined) continue;
    var found = COL_MAP[col] || COL_MAP[col.trim()];
    if (!found) {
      var lc = col.trim();
      var mapKeys = Object.keys(COL_MAP);
      for (var mi = 0; mi < mapKeys.length; mi++) {
        if (lc.toLowerCase().indexOf(mapKeys[mi].toLowerCase()) >= 0 || mapKeys[mi].toLowerCase().indexOf(lc.toLowerCase()) >= 0) {
          found = COL_MAP[mapKeys[mi]]; break;
        }
      }
    }
    if (!found) continue;
    var sv = String(val).trim();
    if (found === "dob" || found === "sd" || found === "p60" || found === "p119") { e[found] = parseExcelDate(val); }
    else if (found === "_eduLv") { eduLv = sv; }
    else if (found === "_eduDeg") { eduDeg = sv; }
    else if (found === "_eduMj") { eduMj = sv; }
    else if (found === "_eduIns") { eduIns = sv; }
    else if (found === "_pvd") { e.pvd = parseInt(sv) || 5; }
    else if (found === "_note") { note = sv; }
    else if (found.indexOf("_cs") === 0) { var ci = parseInt(found.replace("_cs","")); if(ci>=0&&ci<=9) e.cs[ci] = parseInt(sv)||5; }
    else if (NUM_FIELDS[found]) { e[found] = parseFloat(sv) || 0; }
    else if (found === "bu_raw") { bu_raw = sv; }
    else if (/^bu[1-5]$/.test(found)) { bu_temp[found.slice(2)].bu = sv; }
    else if (/^bu[1-5]_pct$/.test(found)) { bu_temp[found.slice(2,3)].pct = parseFloat(sv) || 0; }
    else { e[found] = sv; }
  }
  // Build buAllocations from bu1..bu5 columns
  [1,2,3,4,5].forEach(function(i){
    if (bu_temp[i].bu) e.buAllocations.push({ bu: bu_temp[i].bu, pct: bu_temp[i].pct || 100 });
  });
  // Or from freeform "BU1:50, BU2:50"
  if (e.buAllocations.length === 0 && bu_raw) {
    bu_raw.split(/[,;]/).forEach(function(part){
      part = part.trim(); if (!part) return;
      var m = part.match(/^(.+?)[:\s]+([\d.]+)\s*%?$/);
      if (m) e.buAllocations.push({ bu: m[1].trim(), pct: parseFloat(m[2]) || 100 });
      else e.buAllocations.push({ bu: part, pct: 100 });
    });
  }
  if (eduLv || eduDeg || eduMj || eduIns) {
    e.edu = [{ id: uid(), lv: eduLv, deg: eduDeg, mj: eduMj, ins: eduIns, gpa: "", yr: "" }];
  }
  if (e.sd && (!e.p60 || !e.p119)) { e.p60 = addDays(e.sd, 60); e.p119 = addDays(e.sd, 119); }
  if (!e.ec) { e.ec = "IMP-" + uid().slice(0, 5).toUpperCase(); }
  // Normalize company field — accept code/name/full, output standard code
  if (e.company) { e.company = normalizeCompany(e.company); }
  // Name handling: ถ้ามี title/firstName/lastName ใช้สร้าง name; ถ้ามีแค่ name ให้ parse เป็น title/firstName/lastName
  if (e.firstName || e.lastName || e.title) {
    e.name = composeName(e.title || "", e.firstName || "", e.lastName || "");
  } else if (e.name) {
    var parsed = parseName(e.name);
    e.title = parsed.title;
    e.firstName = parsed.firstName;
    e.lastName = parsed.lastName;
  }
  if (!e.name) { e.name = e.ec; }
  return e;
}

/* ═══ MULTI-SHEET IMPORT HELPERS ═══ */
function importSkillSheet(rows, emps, field) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    var nm = String(r["ชื่อ Skill"]||"").trim(); if (!nm) continue;
    var lv = parseInt(r["ระดับปัจจุบัน (0-5)"])||0;
    var rq = parseInt(r["Required Level (0-5)"])||0;
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j][field]||[]).slice();
        var dup = false; for(var k=0;k<arr.length;k++){if(arr[k].nm===nm){dup=true;break;}}
        if (!dup) { arr.push({id:uid(),nm:nm,lv:lv,rq:rq}); emps[j][field]=arr; count++; }
        break;
      }
    }
  }
  return count;
}
function importTrainingSheet(rows, emps) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    var nm = String(r["หลักสูตร"]||"").trim(); if (!nm) continue;
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j].trn||[]).slice();
        arr.push({id:uid(),nm:nm,dt:parseExcelDate(r["วันที่"]||""),hr:parseInt(r["ชั่วโมง"])||0,tp:String(r["ประเภท"]||"In-house"),trn:String(r["วิทยากร"]||""),res:String(r["ผลประเมิน"]||"")});
        emps[j].trn = arr; count++; break;
      }
    }
  }
  return count;
}
function importRoadmapSheet(rows, emps) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    var nm = String(r["หลักสูตร"]||"").trim(); if (!nm) continue;
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j].trm||[]).slice();
        var rq = String(r["จำเป็น"]||"").indexOf("ใช่")>=0;
        arr.push({id:uid(),nm:nm,rq:rq,st:String(r["สถานะ"]||"ยังไม่ลง")});
        emps[j].trm = arr; count++; break;
      }
    }
  }
  return count;
}
function importExpSheet(rows, emps) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    var co = String(r["บริษัท"]||"").trim(); if (!co) continue;
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j].exp||[]).slice();
        arr.push({id:uid(),co:co,ps:String(r["ตำแหน่ง"]||""),fr:String(r["จาก (ปี)"]||""),to:String(r["ถึง (ปี)"]||""),sal:String(r["เงินเดือน"]||""),rsn:String(r["เหตุผลออก"]||"")});
        emps[j].exp = arr; count++; break;
      }
    }
  }
  return count;
}
function importKpiSheet(rows, emps) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j].kH||[]).slice();
        arr.push({id:uid(),yr:parseInt(r["ปี"])||2024,sc:parseFloat(r["Score"])||0,gr:String(r["Grade"]||"")});
        emps[j].kH = arr; count++; break;
      }
    }
  }
  return count;
}
function importCareerSheet(rows, emps) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    var ti = String(r["ตำแหน่ง"]||"").trim(); if (!ti) continue;
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j].cp||[]).slice();
        arr.push({id:uid(),ti:ti,st:String(r["สถานะ"]||"next"),yr:String(r["ปี"]||""),rq:String(r["Requirements"]||"")});
        emps[j].cp = arr; count++; break;
      }
    }
  }
  return count;
}
function importIncentiveSheet(rows, emps) {
  var count = 0;
  var MK={"Jan":"m1","Feb":"m2","Mar":"m3","Apr":"m4","May":"m5","Jun":"m6","Jul":"m7","Aug":"m8","Sep":"m9","Oct":"m10","Nov":"m11","Dec":"m12"};
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; var ec = String(r["Emp Code"]||"").trim(); if (!ec) continue;
    var nm = String(r["หัวข้อ"]||"").trim(); if (!nm) continue;
    var item = {id:uid(),yr:parseInt(r["ปี"])||new Date().getFullYear(),nm:nm,m1:0,m2:0,m3:0,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0};
    Object.keys(MK).forEach(function(k){item[MK[k]]=parseFloat(r[k])||0;});
    for (var j = 0; j < emps.length; j++) {
      if (emps[j].ec === ec) {
        var arr = (emps[j].inc||[]).slice();
        arr.push(item);
        emps[j].inc = arr; count++; break;
      }
    }
  }
  return count;
}

/* ═══ SORT OPTIONS ═══ */
var SORT_OPTS = [
  { id: "default", l: "ค่าเริ่มต้น", icon: "📋" },
  { id: "name-az", l: "ชื่อ ก-ฮ", icon: "🔤" },
  { id: "name-za", l: "ชื่อ ฮ-ก", icon: "🔤" },
  { id: "nameEn-az", l: "Name A-Z", icon: "🔤" },
  { id: "nameEn-za", l: "Name Z-A", icon: "🔤" },
  { id: "ec-asc", l: "รหัส น้อย→มาก", icon: "🔢" },
  { id: "ec-desc", l: "รหัส มาก→น้อย", icon: "🔢" },
  { id: "dept", l: "แผนก", icon: "🏢" },
  { id: "pos", l: "ตำแหน่ง", icon: "💼" },
  { id: "lv-asc", l: "ระดับ ต่ำ→สูง", icon: "📊" },
  { id: "lv-desc", l: "ระดับ สูง→ต่ำ", icon: "📊" },
  { id: "sd-new", l: "เริ่มงานล่าสุด", icon: "📅" },
  { id: "sd-old", l: "เริ่มงานเก่าสุด", icon: "📅" },
];
/* Helper: empty values ("", null, undefined) ไปท้ายแถวเสมอ
   คืนค่า: -1 = a มาก่อน, 1 = b มาก่อน, 0 = เท่ากัน, หรือ null = ทั้งคู่มีค่า ใช้ comparator ปกติ */
function emptyAwareCmp(av, bv) {
  var aEmpty = av === null || av === undefined || av === "";
  var bEmpty = bv === null || bv === undefined || bv === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;  // a empty → ท้ายแถว
  if (bEmpty) return -1; // b empty → ท้ายแถว
  return null;           // ทั้งคู่มีค่า ใช้ comparator ปกติ
}

/* PG Level sort order:
   PG 1 < PG 2 < ... < PG 8 < Unclassified < (empty → ไปท้าย)
*/
var LV_ORDER = {
  "PG": 1,
  // legacy prefixes (รักษา backward compat)
  "SPG": 2, "SR": 3, "JM": 4, "SM": 5, "AM": 6, "MGR": 7, "SMGR": 8, "DM": 9, "VP": 10, "EVP": 11, "CXO": 12
};
function lvKey(lv) {
  if (!lv) return [999, 999]; // empty → last
  var s = String(lv).trim();
  var sl = s.toLowerCase();
  // "Unclassified" (C-Level) → อยู่หลัง PG 8 แต่ก่อน empty
  if (sl.indexOf("unclassified") >= 0 || sl === "c-level" || sl === "clevel") return [50, 0];
  // Match "PG 1" "PG1" "SM 2" etc. (มี/ไม่มี space)
  var m = s.match(/^([A-Za-z]+)\s*(\d+)?/);
  if (!m) return [500, 0];
  var prefix = m[1].toUpperCase();
  var num = m[2] ? parseInt(m[2], 10) : 0;
  return [LV_ORDER[prefix] || 500, num];
}

function sortEmps(arr, sortBy) {
  var sorted = arr.slice();
  function cmpStr(a, b, field, locale) {
    var av = (a[field] || "").toString();
    var bv = (b[field] || "").toString();
    var e = emptyAwareCmp(av || null, bv || null);
    if (e !== null) return e;
    return av.localeCompare(bv, locale || "th");
  }
  // Thai name sort: ใช้ firstName ก่อน ถ้าไม่มีใช้ stripTitle(name)
  function cmpName(a, b, reverse, locale) {
    var av = (a.firstName || stripTitle(a.name) || "").toString();
    var bv = (b.firstName || stripTitle(b.name) || "").toString();
    var e = emptyAwareCmp(av || null, bv || null);
    if (e !== null) return e;
    return reverse ? bv.localeCompare(av, locale) : av.localeCompare(bv, locale);
  }
  if (sortBy === "name-az")       sorted.sort(function(a,b){ return cmpName(a,b,false,"th"); });
  else if (sortBy === "name-za")  sorted.sort(function(a,b){ return cmpName(a,b,true,"th"); });
  else if (sortBy === "nameEn-az")sorted.sort(function(a,b){ return cmpStr(a,b,"nameEn","en"); });
  else if (sortBy === "nameEn-za")sorted.sort(function(a,b){ return cmpStr(b,a,"nameEn","en"); });
  else if (sortBy === "ec-asc")   sorted.sort(function(a,b){ return cmpStr(a,b,"ec","en"); });
  else if (sortBy === "ec-desc")  sorted.sort(function(a,b){ return cmpStr(b,a,"ec","en"); });
  else if (sortBy === "dept")     sorted.sort(function(a,b){ return cmpStr(a,b,"dept","th"); });
  else if (sortBy === "pos")      sorted.sort(function(a,b){ return cmpStr(a,b,"pos","th"); });
  else if (sortBy === "lv-asc")   sorted.sort(function(a,b){
    var ak = lvKey(a.lv), bk = lvKey(b.lv);
    if (ak[0] !== bk[0]) return ak[0] - bk[0];
    return ak[1] - bk[1];
  });
  else if (sortBy === "lv-desc")  sorted.sort(function(a,b){
    var ak = lvKey(a.lv), bk = lvKey(b.lv);
    // empty (999) ยังคงไปท้ายแถว
    if (ak[0] === 999 && bk[0] === 999) return 0;
    if (ak[0] === 999) return 1;
    if (bk[0] === 999) return -1;
    if (ak[0] !== bk[0]) return bk[0] - ak[0];
    return bk[1] - ak[1];
  });
  else if (sortBy === "sd-new")   sorted.sort(function(a,b){
    var e = emptyAwareCmp(a.sd, b.sd);
    if (e !== null) return e;
    // parse เป็น Date — ใหม่สุดก่อน
    return new Date(b.sd).getTime() - new Date(a.sd).getTime();
  });
  else if (sortBy === "sd-old")   sorted.sort(function(a,b){
    var e = emptyAwareCmp(a.sd, b.sd);
    if (e !== null) return e;
    return new Date(a.sd).getTime() - new Date(b.sd).getTime();
  });
  return sorted;
}

/* ═══ STORAGE HELPER ═══ */
/* ถ้า Supabase configured → ใช้ Supabase. ถ้าไม่ → fallback ไป localStorage */
const SK = "synergy-emp-v3";
async function loadData() {
  if (SUPABASE_ACTIVE) {
    try {
      const list = await loadEmployees();
      if (list) return { emps: list };
    } catch (e) { console.warn("Supabase loadEmployees failed, fallback to local:", e); }
  }
  try { if (window.storage) { const r = await window.storage.get(SK); if (r && r.value) return JSON.parse(r.value); } } catch (e) {}
  try { const r = localStorage.getItem(SK); if (r) return JSON.parse(r); } catch (e) {}
  return null;
}
/**
 * saveData - เซฟข้อมูลทั้ง local + cloud
 * @returns { local: bool, cloud: "ok"|"fail"|"off", error?, saved? }
 */
async function saveData(d) {
  const result = { local: false, cloud: "off" };
  const s = JSON.stringify(d);
  // 1. Save to localStorage (always)
  try {
    if (window.storage) { try { await window.storage.set(SK, s); } catch (e) {} }
    localStorage.setItem(SK, s);
    result.local = true;
  } catch (e) {
    result.localError = e.message || String(e);
  }
  // 2. Save to Supabase (if configured)
  if (SUPABASE_ACTIVE && d && d.emps) {
    try {
      const r = await bulkSaveEmployees(d.emps);
      if (r.error) { result.cloud = "fail"; result.error = r.error.message || String(r.error); result.saved = r.partial || 0; }
      else { result.cloud = "ok"; result.saved = r.saved || d.emps.length; }
    } catch (e) {
      result.cloud = "fail";
      result.error = e.message || String(e);
    }
  }
  return result;
}

/* ═══ SEED ═══ */
const SEED = [{
  id:uid(),ec:"SYN-001",name:"น.ส.เบญจวรรณ โชคคำจุน",nameEn:"Ms. Benjawan Chokkamjun",nick:"เบญ",pic:"",sex:"หญิง",
  idc:"1-xxxx-xxxxx-xx-x",dob:"1995-06-15",zodiac:"กุน",blood:"O",
  dept:"Human Resources & Admin",pos:"HR & Admin Officer",lv:"PG 4",loc:"Head Office",
  et:"ประจำ",sd:"2022-03-15",p60:"2022-05-14",p119:"2022-07-12",
  addr1:"123/45 ม.6 ต.คลองหลวง อ.คลองหลวง จ.ปทุมธานี",addr2:"เหมือนที่อยู่บัตร",
  ph:"089-xxx-xxxx",em:"benjawan@synergy.com",line:"ben_hr",
  ms:"โสด",rel:"พุทธ",ssh:"รพ.ธรรมศาสตร์",shirt:"M",car:"Honda City",alg:"ไม่มี",
  sp:"",spp:"",ch:0,ecn:"นายสมชาย โชคคำจุน",ecr:"บิดา",ecp:"081-xxx-xxxx",
  fa:"นายสมชาย โชคคำจุน",mo:"นางสมหญิง โชคคำจุน",
  edu:[{id:uid(),lv:"ป.ตรี",deg:"บธ.บ.",mj:"HR",ins:"ม.ธรรมศาสตร์",gpa:"3.45",yr:"2017"}],
  exp:[{id:uid(),co:"บริษัท ABC จำกัด",ps:"HR Assistant",fr:"2017",to:"2020",sal:"18000",rsn:"ความก้าวหน้า"}],
  cert:[{id:uid(),nm:"PHR Cert",iss:"HRCI",dt:"2023-06",exp:"2026-06"}],
  lang:[{id:uid(),nm:"ไทย",lv:"เจ้าของภาษา",sc:""},{id:uid(),nm:"อังกฤษ",lv:"ดี",sc:"TOEIC 720"}],
  mbti:"ENFJ",disc:"I - Influence",
  hs:[{id:uid(),nm:"HRIS System",lv:4,rq:4},{id:uid(),nm:"Payroll",lv:3,rq:4},{id:uid(),nm:"Labor Law",lv:3,rq:3},{id:uid(),nm:"Document Control",lv:5,rq:3},{id:uid(),nm:"Recruitment",lv:2,rq:3}],
  ss:[{id:uid(),nm:"Communication",lv:4,rq:4},{id:uid(),nm:"Problem Solving",lv:3,rq:3},{id:uid(),nm:"Attention to Detail",lv:5,rq:5},{id:uid(),nm:"Teamwork",lv:4,rq:4}],
  cs:[8,6,5,9,5,7,8,7,6,7],
  trn:[{id:uid(),nm:"Excel Advanced",dt:"2025-01-15",hr:6,tp:"In-house",trn:"ภายนอก",res:"4.5/5"},{id:uid(),nm:"Leadership Workshop",dt:"2025-02-10",hr:8,tp:"Public",trn:"Dr.สมชาย",res:"4.7/5"}],
  trm:[{id:uid(),nm:"HRIS Advanced",rq:true,st:"ผ่านแล้ว"},{id:uid(),nm:"Labor Law Update",rq:true,st:"รออบรม"},{id:uid(),nm:"HR Analytics",rq:true,st:"ยังไม่ลง"}],
  sal:32000,salH:[{id:uid(),dt:"2025-04",amt:32000,prevAmt:30000,pct:6.7,score:73.5,grade:"C",nt:"ปรับประจำปี"},{id:uid(),dt:"2024-04",amt:30000,prevAmt:28000,pct:7.1,score:68,grade:"D+",nt:"ปรับประจำปี"},{id:uid(),dt:"2023-04",amt:28000,prevAmt:25000,pct:12,score:75,grade:"C+",nt:"ปรับประจำปี"},{id:uid(),dt:"2022-03",amt:25000,prevAmt:0,pct:0,score:0,grade:"",nt:"เริ่มงาน"}],
  promo:[{id:uid(),dt:"2022-03",fromPos:"",toPos:"HR & Admin Officer",fromLv:"",toLv:"PG 3",nt:"เข้าทำงาน"},{id:uid(),dt:"2024-01",fromPos:"HR & Admin Officer",toPos:"HR & Admin Officer",fromLv:"PG 3",toLv:"PG 4",nt:"เลื่อนระดับ"}],
  pa:0,dil:1000,ot:12,bon:[{id:uid(),yr:2024,mo:2.5}],
  pvd:5,bk:"SCB",ba:"xxx-x-xxxxx-x",ins:"แผน 3",ssn:"xxxx-xxxxxx-x",
  ck:72,ik:78,tk:73.5,kH:[{id:uid(),yr:2024,sc:73.5,gr:"B+"},{id:uid(),yr:2023,sc:68,gr:"B"}],
  cp:[{id:uid(),ti:"HR & Admin Officer",st:"current",yr:"2022-ปัจจุบัน",rq:""},{id:uid(),ti:"Senior HR Officer",st:"next",yr:"2027",rq:"HRIS Cert, Leadership"},{id:uid(),ti:"HR Manager",st:"future",yr:"2032",rq:"MBA, 5+ ปี Senior"}],
  er:[{id:uid(),dt:"2024-06-15",tp:"รางวัล",det:"พนักงานดีเด่น Q2/2024"}],
  egs:4.2,egH:[{id:uid(),yr:2024,sc:4.2}],act:[{id:uid(),nm:"Team Building Q1/2025"},{id:uid(),nm:"CSR ปลูกป่า 2024"}],
  inc:[{id:uid(),yr:2025,nm:"ทำงานส่งตรงเวลา",m1:8,m2:9,m3:7,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0},{id:uid(),yr:2025,nm:"ไม่โดน Complaint",m1:10,m2:10,m3:9,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0},{id:uid(),yr:2025,nm:"Payroll ถูกต้อง",m1:9,m2:8,m3:10,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0},{id:uid(),yr:2025,nm:"จัดเอกสารครบ",m1:7,m2:8,m3:8,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0}],
  lvBal:{sick:30,personal:6,vacation:6,maternity:90,ordain:15,military:60,other:0},
  leaves:[{id:uid(),tp:"vacation",fr:"2025-01-20",to:"2025-01-21",days:2,period:"เต็มวัน",reason:"พักผ่อนประจำปี",st:"approved",approver:"ผจก.ฝ่าย HR",dt:"2025-01-15"},{id:uid(),tp:"sick",fr:"2025-02-10",to:"2025-02-10",days:1,period:"เต็มวัน",reason:"ไม่สบาย",st:"approved",approver:"ผจก.ฝ่าย HR",dt:"2025-02-10",file:""},{id:uid(),tp:"personal",fr:"2025-03-05",to:"2025-03-05",days:1,period:"ครึ่งวันเช้า",reason:"ธุระส่วนตัว",st:"pending",approver:"ผจก.ฝ่าย HR",dt:"2025-03-03"}],
  timeRec:[
    // Mar 2026 (current month)
    {id:uid(),dt:"2026-03-02",in1:"08:25",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-03",in1:"08:28",out1:"17:35",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-04",in1:"08:30",out1:"17:32",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-05",in1:"09:10",out1:"17:30",ot:0,status:"มาสาย",note:"รถติด"},
    {id:uid(),dt:"2026-03-06",in1:"08:20",out1:"19:30",ot:2,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-09",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-10",in1:"08:35",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-11",in1:"08:25",out1:"20:00",ot:2.5,status:"ปกติ",note:"ปิดงบเดือน"},
    {id:uid(),dt:"2026-03-12",in1:"",out1:"",ot:0,status:"ขาดงาน",note:"ไม่สบาย"},
    {id:uid(),dt:"2026-03-13",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-16",in1:"08:28",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-17",in1:"09:20",out1:"17:30",ot:0,status:"มาสาย",note:""},
    {id:uid(),dt:"2026-03-18",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-19",in1:"08:25",out1:"17:30",ot:0,status:"WFH",note:"Work from home"},
    {id:uid(),dt:"2026-03-20",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-23",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-24",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-25",in1:"08:25",out1:"17:35",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-03-26",in1:"09:15",out1:"17:30",ot:0,status:"มาสาย",note:"รถติด"},
    // Feb 2026
    {id:uid(),dt:"2026-02-02",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-03",in1:"08:28",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-04",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-05",in1:"09:05",out1:"17:30",ot:0,status:"มาสาย",note:""},
    {id:uid(),dt:"2026-02-06",in1:"08:30",out1:"18:30",ot:1,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-09",in1:"08:25",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-10",in1:"",out1:"",ot:0,status:"ขาดงาน",note:""},
    {id:uid(),dt:"2026-02-11",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-12",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-13",in1:"08:30",out1:"17:30",ot:0,status:"WFH",note:""},
    {id:uid(),dt:"2026-02-16",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-17",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-02-18",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    // Jan 2026
    {id:uid(),dt:"2026-01-05",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-06",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-07",in1:"09:10",out1:"17:30",ot:0,status:"มาสาย",note:""},
    {id:uid(),dt:"2026-01-08",in1:"08:30",out1:"19:00",ot:1.5,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-09",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-12",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-13",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-14",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-15",in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""},
    {id:uid(),dt:"2026-01-16",in1:"09:20",out1:"17:30",ot:0,status:"มาสาย",note:"รถเสีย"},
  ],
  docReq:[{id:uid(),tp:"หนังสือรับรอง",purpose:"ยื่นขอวีซ่า",reqDt:"2025-03-01",st:"completed",approver:"HR Manager",note:"ส่งแล้ว",file:""},{id:uid(),tp:"ภ.ง.ด.91",purpose:"ยื่นภาษี",reqDt:"2025-02-15",st:"approved",approver:"HR Manager",note:"",file:""}],
  otReq:[{id:uid(),dt:"2025-03-20",from:"17:30",to:"20:00",hrs:2.5,reason:"ปิดงบเดือน",st:"approved",approver:"ผจก.ฝ่าย HR"}],
  offsite:[{id:uid(),dt:"2025-03-18",loc:"สำนักงานใหญ่ ปทุมธานี",from:"09:00",to:"16:00",reason:"ประชุมกับ Vendor",st:"approved",approver:"ผจก.ฝ่าย HR"}],
  shifts:[{id:uid(),nm:"กะปกติ",days:"จ-ศ",in1:"08:30",out1:"17:30",brk:"12:00-13:00"}],
  resign:null,
  licenses:[{id:uid(),nm:"ใบขับขี่",no:"12345678",issue:"2023-01-15",exp:"2028-01-14",file:""}],
  payInfo:{taxId:"1-2345-67890-12-3",ssNo:"1234567890",pvdPct:5,dependents:0,bankAcc:"123-4-56789-0",bankCode:"014 ไทยพาณิชย์",bankBranch:"0001"},
  payslips:[
    {id:uid(),yr:2026,mo:3,salary:32000,allowance:0,dil:1000,ot:1500,otHrs:12,bonus:0,ssDeduct:750,pvdDeduct:1600,taxDeduct:0,gross:34500,net:32150},
    {id:uid(),yr:2026,mo:2,salary:32000,allowance:0,dil:1000,ot:0,otHrs:0,bonus:0,ssDeduct:750,pvdDeduct:1600,taxDeduct:0,gross:33000,net:30650},
    {id:uid(),yr:2026,mo:1,salary:32000,allowance:0,dil:1000,ot:625,otHrs:5,bonus:0,ssDeduct:750,pvdDeduct:1600,taxDeduct:0,gross:33625,net:31275},
    {id:uid(),yr:2025,mo:12,salary:32000,allowance:0,dil:1000,ot:0,otHrs:0,bonus:64000,ssDeduct:750,pvdDeduct:1600,taxDeduct:5400,gross:97000,net:89250},
  ],
  surveys:[
    {id:uid(),nm:"Employee Engagement Q1/2026",tp:"engagement",dt:"2026-03-15",st:"completed",score:8.5,answers:[{q:"คุณรู้สึกพึงพอใจกับงานปัจจุบัน?",a:9},{q:"หัวหน้างานให้คำแนะนำที่ดี?",a:8},{q:"คุณเห็นโอกาสเติบโตในบริษัท?",a:7},{q:"เงินเดือน/สวัสดิการเหมาะสม?",a:8},{q:"บรรยากาศทำงานเป็นอย่างไร?",a:9}]},
    {id:uid(),nm:"Manager Effectiveness 360°",tp:"360",dt:"2026-04-01",st:"pending",score:0,answers:[]},
    {id:uid(),nm:"Workplace Wellness Survey",tp:"wellness",dt:"2026-02-20",st:"completed",score:7.8,answers:[{q:"สุขภาพกาย",a:8},{q:"สุขภาพจิต",a:7},{q:"Work-life Balance",a:8}]},
  ],
  onboard:{
    startDate:"2022-03-15", status:"completed", buddy:"คุณวันเพ็ญ (HR Manager)", mentor:"คุณสมหญิง (Sr. HR Officer)", supervisor:"คุณวรพล (HR Director)",
    tasks:[
      {id:uid(),phase:"pre",nm:"เซ็นสัญญาจ้าง",done:true,dt:"2022-03-14",owner:"HR"},
      {id:uid(),phase:"day1",nm:"เปิดบัญชีพนักงาน + อีเมล",done:true,dt:"2022-03-15",owner:"IT"},
      {id:uid(),phase:"day1",nm:"รับอุปกรณ์ (Notebook + บัตร)",done:true,dt:"2022-03-15",owner:"Admin"},
      {id:uid(),phase:"day1",nm:"แนะนำตัวกับทีม",done:true,dt:"2022-03-15",owner:"HR"},
      {id:uid(),phase:"day1",nm:"Welcome Kit + ของขวัญ",done:true,dt:"2022-03-15",owner:"HR"},
      {id:uid(),phase:"week1",nm:"อบรมกฎระเบียบบริษัท",done:true,dt:"2022-03-17",owner:"HR"},
      {id:uid(),phase:"week1",nm:"อบรม Safety + PDPA",done:true,dt:"2022-03-18",owner:"HR"},
      {id:uid(),phase:"week1",nm:"เข้าร่วมประชุมแผนก",done:true,dt:"2022-03-19",owner:"Manager"},
      {id:uid(),phase:"month1",nm:"อบรมระบบ HRIS",done:true,dt:"2022-03-25",owner:"IT"},
      {id:uid(),phase:"month1",nm:"รับ KPI จากหัวหน้า",done:true,dt:"2022-03-31",owner:"Manager"},
      {id:uid(),phase:"month3",nm:"First Feedback Session",done:true,dt:"2022-06-15",owner:"Manager"},
      {id:uid(),phase:"prob",nm:"ผ่านทดลองงาน 119 วัน",done:true,dt:"2022-07-12",owner:"HR"},
    ],
    docs:[
      {id:uid(),nm:"สำเนาบัตรประชาชน",done:true},
      {id:uid(),nm:"สำเนาทะเบียนบ้าน",done:true},
      {id:uid(),nm:"ใบรับรองการศึกษา",done:true},
      {id:uid(),nm:"ใบรับรองแพทย์",done:true},
      {id:uid(),nm:"รูปถ่าย 1 นิ้ว",done:true},
      {id:uid(),nm:"หนังสือรับรองงานเก่า",done:true},
      {id:uid(),nm:"หน้าสมุดบัญชี",done:true},
      {id:uid(),nm:"ใบ สด.43 (ชาย)",done:false},
    ],
  },
  pendingChanges: [
    {id:uid(),type:"edit_field",target:"info",field:"ph",fieldL:"เบอร์โทรศัพท์",oldVal:"089-xxx-xxxx",newVal:"092-345-6789",reason:"เปลี่ยนเบอร์ใหม่",requesterId:"SYN-001",requesterName:"เบญจวรรณ โชคค้ำจุน",requestDt:"2026-04-05",st:"pending",reviewer:"",reviewDt:"",reviewNote:""},
    {id:uid(),type:"add_item",target:"trn",fieldL:"Training: Power BI Workshop",oldVal:"",newVal:JSON.stringify({nm:"Power BI Workshop",dt:"2026-03-20",hr:8,tp:"External",trn:"SCB Academy",res:"ผ่าน"}),reason:"อบรมส่วนตัว ขอเก็บ record",requesterId:"SYN-001",requesterName:"เบญจวรรณ โชคค้ำจุน",requestDt:"2026-04-03",st:"pending",reviewer:"",reviewDt:"",reviewNote:""},
    {id:uid(),type:"edit_field",target:"info",field:"addr1",fieldL:"ที่อยู่",oldVal:"123/45 ปทุมธานี",newVal:"99/9 หมู่บ้านสุขสบาย รังสิต ปทุมธานี",reason:"ย้ายที่อยู่",requesterId:"SYN-001",requesterName:"เบญจวรรณ โชคค้ำจุน",requestDt:"2026-03-28",st:"approved",reviewer:"คุณวันเพ็ญ (HR Mgr)",reviewDt:"2026-03-29",reviewNote:"OK"},
  ],
  files: [
    {id:uid(),nm:"สำเนาบัตรประชาชน.pdf",cat:"บัตรประชาชน",size:245760,dataUrl:"",uploadDt:"2022-03-14",uploader:"HR Manager",note:"ถ่ายชัด"},
    {id:uid(),nm:"สำเนาทะเบียนบ้าน.pdf",cat:"ทะเบียนบ้าน",size:189440,dataUrl:"",uploadDt:"2022-03-14",uploader:"HR Manager",note:""},
    {id:uid(),nm:"วุฒิ_ปริญญาตรี.pdf",cat:"การศึกษา",size:512000,dataUrl:"",uploadDt:"2022-03-14",uploader:"HR Manager",note:"จุฬาลงกรณ์"},
    {id:uid(),nm:"Resume_2022.pdf",cat:"Resume",size:178200,dataUrl:"",uploadDt:"2022-03-10",uploader:"เบญจวรรณ",note:""},
    {id:uid(),nm:"สัญญาจ้าง_2022.pdf",cat:"สัญญาจ้าง",size:387000,dataUrl:"",uploadDt:"2022-03-15",uploader:"HR Manager",note:"3 ปี"},
    {id:uid(),nm:"ใบรับรองแพทย์.pdf",cat:"ใบรับรอง",size:156000,dataUrl:"",uploadDt:"2022-03-12",uploader:"HR Manager",note:""},
    {id:uid(),nm:"รูปถ่าย_1นิ้ว.jpg",cat:"รูปถ่าย",size:67500,dataUrl:"",uploadDt:"2022-03-14",uploader:"HR Manager",note:""},
  ],
}];

/* Company GPS for Check-in */
const COMPANY_LAT = 14.0692;
const COMPANY_LNG = 100.6017;
const CHECKIN_RADIUS = 500; // meters

/* ═══ UI ATOMS ═══ */
const Tag = ({ children, color = C.txS, bg = C.bL, style: s }) => (<span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 500, color, background: bg, whiteSpace: "nowrap", letterSpacing: "-0.005em", ...s }}>{children}</span>);
const Btn = ({ children, v = "soft", style: s, ...p }) => { const m = { primary: { background: C.g, color: "#fff" }, danger: { background: C.rL, color: C.r, border: "1px solid " + C.r + "30" }, soft: { background: "transparent", color: C.tx, border: "1px solid " + C.border } }; return (<button style={{ fontFamily: ff, cursor: "pointer", borderRadius: 6, fontWeight: 500, padding: "5px 12px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 5, letterSpacing: "-0.005em", transition: "background 0.15s", ...(m[v] || m.soft), ...s }} {...p}>{children}</button>); };
const Crd = ({ children, style: s }) => (<div style={{ background: C.card, borderRadius: 10, border: "1px solid " + C.border, overflow: "hidden", boxShadow: "0 1px 2px rgba(17,24,39,0.03)", ...s }}>{children}</div>);
const CH = ({ children, right }) => (<div style={{ padding: "12px 16px", borderBottom: "1px solid " + C.border, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, background: C.bg + "80" }}><span style={{ fontSize: 13, fontWeight: 500, color: C.tx, letterSpacing: "-0.005em" }}>{children}</span>{right}</div>);
const Av = function (props) {
  var n = props.n || ""; var sz = props.sz || 32; var pic = props.pic; var onPic = props.onPic;
  var i = n.replace(/น\.ส\.|นาย|นาง/g, "").trim()[0] || "?";
  var fileRef = useRef(null);
  function handleFile(e) {
    var file = e.target.files && e.target.files[0];
    if (!file || !onPic) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      // บีบอัดรูปให้ ≤ 256x256 JPEG 0.85 → ไฟล์เล็ก ~10-40KB
      // เหตุผล: เก็บ base64 ใน DB/localStorage ได้สะดวก ไม่มีปัญหา payload limit ตอนเซฟ cloud
      var img = new Image();
      img.onload = function () {
        var MAX = 256;
        var w = img.width, h = img.height;
        var scale = Math.min(MAX / w, MAX / h, 1);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        try {
          var compressed = canvas.toDataURL("image/jpeg", 0.85);
          onPic(compressed);
        } catch (err) {
          onPic(ev.target.result); // fallback ถ้า canvas error
        }
      };
      img.onerror = function () { onPic(ev.target.result); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
  var imgStyle = { width: sz, height: sz, borderRadius: "50%", objectFit: "cover", border: "2px solid " + C.border, flexShrink: 0 };
  var initialsStyle = { width: sz, height: sz, borderRadius: "50%", background: "linear-gradient(135deg," + C.g + "," + C.t + ")", display: "flex", alignItems: "center", justifyContent: "center", fontSize: sz * 0.36, fontWeight: 800, color: "#fff", flexShrink: 0 };
  return (
    <div style={{ position: "relative", cursor: onPic ? "pointer" : "default", flexShrink: 0 }} onClick={function () { if (onPic && fileRef.current) fileRef.current.click(); }}>
      {pic ? <img src={pic} alt="" style={imgStyle} /> : <div style={initialsStyle}>{i}</div>}
      {onPic && <div style={{ position: "absolute", bottom: -1, right: -1, width: Math.max(sz * 0.32, 16), height: Math.max(sz * 0.32, 16), borderRadius: "50%", background: C.g, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.max(sz * 0.16, 9), color: "#fff" }}>📷</div>}
      {onPic && <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />}
    </div>
  );
};
const Bar = ({ pct, color = C.g, h = 6 }) => (<div style={{ height: h, borderRadius: h, background: C.bL, overflow: "hidden", width: "100%" }}><div style={{ height: "100%", width: Math.min(pct, 100) + "%", borderRadius: h, background: color, transition: "width .4s" }} /></div>);
const Ring = ({ pct, sz = 48, sw = 4, color = C.g, children }) => { const r = (sz - sw) / 2, ci = 2 * Math.PI * r, off = ci - (Math.min(pct, 100) / 100) * ci; return (<div style={{ position: "relative", width: sz, height: sz, flexShrink: 0 }}><svg width={sz} height={sz} style={{ transform: "rotate(-90deg)" }}><circle cx={sz / 2} cy={sz / 2} r={r} fill="none" stroke={C.border} strokeWidth={sw} /><circle cx={sz / 2} cy={sz / 2} r={r} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={ci} strokeDashoffset={off} strokeLinecap="round" /></svg><div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div></div>); };
/* Minimal Entry Field — bordered row, vertical column separator via :nth-child */
const EF = ({ label, value, onChange, type, options, icon }) => (
  <div style={{ padding: "10px 12px", borderBottom: "1px solid " + C.border, display: "flex", alignItems: "center", gap: 14, minHeight: 44 }}>
    <div style={{ fontSize: 11.5, fontWeight: 500, color: C.txS, letterSpacing: "-0.005em", flexShrink: 0, minWidth: 130 }}>{label}</div>
    {options ? (
      <select value={value || ""} onChange={function (e) { onChange(e.target.value); }} style={{
        flex: 1, padding: "4px 6px", border: "none",
        fontSize: 13, fontWeight: 500, fontFamily: ff, outline: "none", cursor: "pointer",
        color: C.tx, background: "transparent", letterSpacing: "-0.005em",
      }}>
        <option value="">—</option>
        {options.map(function (o) { return <option key={o} value={o}>{o}</option>; })}
      </select>
    ) : (
      <input
        type={type || "text"}
        value={value === undefined || value === null ? "" : value}
        onChange={function (e) { onChange(type === "number" ? Number(e.target.value) : e.target.value); }}
        style={{
          flex: 1, padding: "4px 6px", border: "none",
          fontSize: 13, fontWeight: 500, fontFamily: ff, outline: "none", color: C.tx,
          background: "transparent", letterSpacing: "-0.005em", minWidth: 0,
        }}
      />
    )}
  </div>
);

/* ═══ LOGO ═══ */
var Logo = function () {
  return (<div style={{ display: "flex", alignItems: "center", gap: 0 }}><svg viewBox="0 0 300 65" height="36" xmlns="http://www.w3.org/2000/svg"><text x="2" y="40" fontFamily="'Arial Black','Helvetica Neue',Arial,sans-serif" fontWeight="900" fontSize="44" fill="#1D6B35" letterSpacing="3">SYNERGY</text><rect x="118" y="7" width="5" height="13" rx="1.5" fill="#D4A017" /><rect x="112" y="22" width="5" height="13" rx="1.5" fill="#3B82B8" /><text x="95" y="60" fontFamily="Arial,Helvetica,sans-serif" fontWeight="700" fontSize="15" fill="#999" letterSpacing="7">GROUP</text></svg></div>);
};

/* ═══ EzyHR ATTENDANCE IMPORT ═══
   รูปแบบข้อมูลจริงของ EzyHR: แต่ละ row = 1 การสแกน (ไม่ใช่ 1 วัน)
   - "บันทึกการลงเวลาทำงาน" = datetime ("2026-04-23 07:59:48")
   - "ประเภท" = I (check-in) / O (check-out)
   ต้อง group by emp+date แล้วเอาเวลาแรกเป็น in, เวลาล่าสุดเป็น out */
var EZY_ATT_COLS = {
  "รหัสพนักงาน": "ec", "รหัสพนง": "ec", "รหัส": "ec", "Emp Code": "ec", "Employee Code": "ec", "Emp ID": "ec", "Employee ID": "ec", "emp_code": "ec",
  "บันทึกการลงเวลาทำงาน": "datetime", "เวลาบันทึก": "datetime", "Scan Time": "datetime", "Timestamp": "datetime",
  "ประเภท": "inout", "Type": "inout", "I/O": "inout",
  "สถานที่ทำงาน": "location", "สถานที่": "location", "Location": "location", "Work Location": "location",
  "หมายเหตุ": "note", "Remark": "note", "Note": "note",
  // Backward compat — format แบบแยก in/out column
  "วันที่": "date", "Date": "date",
  "เวลาเข้า": "inTime", "เข้างาน": "inTime", "Check In": "inTime", "Time In": "inTime", "In": "inTime",
  "เวลาออก": "outTime", "ออกงาน": "outTime", "Check Out": "outTime", "Time Out": "outTime", "Out": "outTime",
  "ชั่วโมงทำงาน": "hours", "Working Hours": "hours", "Hours": "hours",
  "สถานะ": "status", "Status": "status",
};
/** แยก datetime string "2026-04-23 07:59:48" → { date, time } */
function splitDateTime(v) {
  if (!v) return { date: "", time: "" };
  if (v instanceof Date) {
    return {
      date: v.toISOString().slice(0, 10),
      time: String(v.getHours()).padStart(2,"0") + ":" + String(v.getMinutes()).padStart(2,"0"),
    };
  }
  if (typeof v === "number") {
    var d = new Date((v - 25569) * 86400000);
    if (!isNaN(d)) return {
      date: d.toISOString().slice(0, 10),
      time: String(d.getUTCHours()).padStart(2,"0") + ":" + String(d.getUTCMinutes()).padStart(2,"0"),
    };
  }
  var s = String(v).trim();
  var m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[\sT]+(\d{1,2}):(\d{2})/);
  if (m) {
    var y = parseInt(m[1]); if (y > 2400) y -= 543;
    return {
      date: y + "-" + m[2].padStart(2,"0") + "-" + m[3].padStart(2,"0"),
      time: m[4].padStart(2,"0") + ":" + m[5],
    };
  }
  return { date: normDate(s), time: normTime(s) };
}
function normDate(v) {
  if (!v) return "";
  if (typeof v === "number") {
    var d = new Date((v - 25569) * 86400000);
    if (!isNaN(d)) return d.toISOString().slice(0,10);
  }
  if (v instanceof Date) return v.toISOString().slice(0,10);
  var s = String(v).trim();
  // "DD/MM/YYYY" → "YYYY-MM-DD"
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    var y = parseInt(m[3]); if (y > 2400) y -= 543;
    return y + "-" + m[2].padStart(2,"0") + "-" + m[1].padStart(2,"0");
  }
  return s.slice(0,10);
}
function normTime(v) {
  if (!v) return "";
  if (v instanceof Date) return String(v.getHours()).padStart(2,"0") + ":" + String(v.getMinutes()).padStart(2,"0");
  var s = String(v).trim();
  var m = s.match(/(\d{1,2}):(\d{2})/);
  if (m) return m[1].padStart(2,"0") + ":" + m[2];
  return s;
}
function mapCols(row, colMap) {
  var out = {};
  var keys = Object.keys(row);
  keys.forEach(function(col){
    var trimmed = col.trim();
    var field = colMap[trimmed];
    if (!field) {
      var mapKeys = Object.keys(colMap);
      for (var mi = 0; mi < mapKeys.length; mi++) {
        if (trimmed.toLowerCase().indexOf(mapKeys[mi].toLowerCase()) >= 0 ||
            mapKeys[mi].toLowerCase().indexOf(trimmed.toLowerCase()) >= 0) {
          field = colMap[mapKeys[mi]]; break;
        }
      }
    }
    if (field && row[col] !== null && row[col] !== undefined && row[col] !== "") {
      out[field] = row[col];
    }
  });
  return out;
}
/* EzyHR Detail Report column mapping (per-day per-employee) */
var EZY_DETAIL_COLS = {
  "รหัสพนักงาน": "ec", "Emp Code": "ec",
  "วันที่": "date", "Date": "date",
  "เวลาเข้างาน": "in", "Check In": "in",
  "เวลาออกงาน": "out", "Check Out": "out",
  "ออกก่อน (นาที)": "earlyOut", "Early Out": "earlyOut",
  "สาย (นาที)": "late", "Late": "late",
  "ขาดงาน (วัน)": "absent", "Absent": "absent",
  "สแกนครั้งเดียว": "singleScan", "Single Scan": "singleScan",
  "หมายเหตุ": "note", "Remark": "note",
  "ลา": "leaveType", "Leave": "leaveType",
  "ทำงานล่วงเวลา": "ot", "OT": "ot",
  "นอกเวลาปกติ(ชม.)": "otHours",
  "ทำงานวันหยุด(ชม.)": "holidayWork",
  "ทำงานวันหยุดสุดสัปดาห์(ชม.)": "weekendWork",
  "รวมเวลาทำงานปกติ ": "workHours", "รวมเวลาทำงานปกติ": "workHours",
  "รวมเวลาทั้งหมด": "totalHours",
  "วันหยุด": "holiday", "Holiday": "holiday",
  "วัน": "dayOfWeek", "Day": "dayOfWeek",
  "กะ": "shift", "Shift": "shift",
  "สถานที่เข้างาน": "locIn",
  "สถานที่ออกงาน": "locOut",
};
function isDetailReport(rows) {
  if (!rows || !rows.length) return false;
  var keys = Object.keys(rows[0]);
  // ถ้ามีคอลัมน์ "ขาดงาน (วัน)" หรือ "Absent" = detail report format
  return keys.some(function(k){
    var t = k.trim();
    return t === "ขาดงาน (วัน)" || t === "Absent" || t === "ลา" || t === "ออกก่อน (นาที)";
  });
}
function clean(v) {
  if (v === null || v === undefined) return "";
  var s = String(v).trim();
  return (s === "-" || s === "—") ? "" : s;
}
function importDetailReportSheet(rows, emps) {
  var empByCode = {};
  emps.forEach(function(e){ if (e.ec) empByCode[String(e.ec).trim()] = e; });
  var unmatchedCodes = {}, skipped = 0;
  var byEmp = {};  // ec → array of timeRec
  rows.forEach(function(row){
    var rec = mapCols(row, EZY_DETAIL_COLS);
    if (!rec.ec || !rec.date) { skipped++; return; }
    var ec = String(rec.ec).trim();
    var date = normDate(rec.date);
    if (!date) { skipped++; return; }
    if (!empByCode[ec]) { unmatchedCodes[ec] = true; skipped++; return; }
    var t = {
      id: uid(),
      date: date,
      in: clean(rec.in),
      out: clean(rec.out),
      late: parseFloat(clean(rec.late)) || 0,
      earlyOut: parseFloat(clean(rec.earlyOut)) || 0,
      absent: parseFloat(clean(rec.absent)) || 0,
      ot: parseFloat(clean(rec.otHours)) || 0,
      workHours: parseFloat(clean(rec.workHours)) || 0,
      totalHours: parseFloat(clean(rec.totalHours)) || 0,
      leaveType: clean(rec.leaveType),
      holiday: clean(rec.holiday),
      dayOfWeek: clean(rec.dayOfWeek),
      shift: clean(rec.shift),
      note: clean(rec.note),
      // status คำนวณจาก data
      status: "",
      hours: parseFloat(clean(rec.workHours)) || 0,
      source: "EzyHR-Detail",
    };
    // คำนวณ status
    if (t.holiday) t.status = "วันหยุด";
    else if (t.leaveType) t.status = "ลา (" + t.leaveType + ")";
    else if (t.absent > 0) t.status = "ขาดงาน";
    else if (t.in && t.out) {
      if (t.late > 0 && t.earlyOut > 0) t.status = "สาย+กลับก่อน";
      else if (t.late > 0) t.status = "สาย " + t.late + " นาที";
      else if (t.earlyOut > 0) t.status = "กลับก่อน " + t.earlyOut + " นาที";
      else t.status = "ปกติ";
    }
    if (!byEmp[ec]) byEmp[ec] = [];
    byEmp[ec].push(t);
  });

  var updated = emps.slice();
  var count = 0;
  Object.keys(byEmp).forEach(function(ec){
    var emp = empByCode[ec];
    if (!emp) return;
    var idx = -1;
    for (var i = 0; i < updated.length; i++) if (updated[i].id === emp.id) { idx = i; break; }
    if (idx < 0) return;
    var empCopy = Object.assign({}, updated[idx]);
    var existing = (empCopy.timeRec || []).slice();
    var existByDate = {};
    existing.forEach(function(r){ if (r.date) existByDate[r.date] = r; });
    byEmp[ec].forEach(function(newRec){
      if (existByDate[newRec.date]) {
        // merge: update existing record but keep id
        Object.assign(existByDate[newRec.date], newRec, { id: existByDate[newRec.date].id });
      } else {
        existing.push(newRec);
      }
      count++;
    });
    empCopy.timeRec = existing;
    updated[idx] = empCopy;
    empByCode[ec] = empCopy;
  });
  return { emps: updated, count: count, skipped: skipped, unmatched: Object.keys(unmatchedCodes) };
}

function importAttendanceSheet(rows, emps) {
  // Auto-detect format: ถ้าเป็น Detail Report ใช้ parser ใหม่
  if (isDetailReport(rows)) {
    return importDetailReportSheet(rows, emps);
  }
  var empByCode = {};
  emps.forEach(function(e){ if (e.ec) empByCode[String(e.ec).trim()] = e; });
  var skipped = 0, unmatchedCodes = {};
  // Group by (ec, date) -> collect ALL times (EzyHR ใช้ type "I" กับทุก scan ไม่แยก I/O)
  var grouped = {};
  rows.forEach(function(row){
    var rec = mapCols(row, EZY_ATT_COLS);
    if (!rec.ec) { skipped++; return; }
    var ec = String(rec.ec).trim();
    if (!ec) { skipped++; return; }
    var date = "", time = "";
    if (rec.datetime) {
      var dt = splitDateTime(rec.datetime);
      date = dt.date; time = dt.time;
    } else if (rec.date) {
      date = normDate(rec.date);
      time = normTime(rec.inTime || rec.outTime || "");
    }
    if (!date) { skipped++; return; }
    var key = ec + "|" + date;
    if (!grouped[key]) grouped[key] = { ec: ec, date: date, times: [], location: "", note: "" };
    if (rec.location) grouped[key].location = String(rec.location);
    if (rec.note && String(rec.note).trim() !== "-") grouped[key].note = String(rec.note);
    // Backward compat: separate inTime/outTime columns
    if (!rec.datetime && (rec.inTime || rec.outTime)) {
      if (rec.inTime) grouped[key].times.push(normTime(rec.inTime));
      if (rec.outTime) grouped[key].times.push(normTime(rec.outTime));
      return;
    }
    // เก็บทุก time, ไม่สน type (จะสรุป in/out ตอนท้าย)
    if (time) grouped[key].times.push(time);
  });

  var updated = emps.slice();
  var count = 0;
  Object.keys(grouped).forEach(function(k){
    var g = grouped[k];
    var emp = empByCode[g.ec];
    if (!emp) { unmatchedCodes[g.ec] = true; skipped++; return; }
    var idx = -1;
    for (var i = 0; i < updated.length; i++) if (updated[i].id === emp.id) { idx = i; break; }
    if (idx < 0) { skipped++; return; }
    // Sort times ascending: แรกสุด = check-in, ล่าสุด = check-out
    g.times.sort();
    var inTime = g.times[0] || "";
    var outTime = g.times.length > 1 ? g.times[g.times.length - 1] : "";
    var hours = 0;
    if (inTime && outTime) {
      var p1 = inTime.split(":"); var p2 = outTime.split(":");
      var mins = (parseInt(p2[0])*60 + parseInt(p2[1])) - (parseInt(p1[0])*60 + parseInt(p1[1]));
      if (mins > 0) hours = Math.round(mins / 60 * 100) / 100;
    }
    var empCopy = Object.assign({}, updated[idx]);
    empCopy.timeRec = (empCopy.timeRec || []).slice();
    var newRec = {
      id: uid(),
      date: g.date,
      in: inTime,
      out: outTime,
      hours: hours,
      status: "",
      note: g.note || "",
      location: g.location || "",
      scanCount: g.times.length,
      source: "EzyHR",
    };
    var existIdx = -1;
    for (var j = 0; j < empCopy.timeRec.length; j++) if (empCopy.timeRec[j].date === g.date) { existIdx = j; break; }
    if (existIdx >= 0) {
      empCopy.timeRec[existIdx] = Object.assign({}, empCopy.timeRec[existIdx], newRec, { id: empCopy.timeRec[existIdx].id });
    } else {
      empCopy.timeRec.push(newRec);
    }
    updated[idx] = empCopy;
    empByCode[g.ec] = empCopy;
    count++;
  });
  // เก็บ list ของ Emp Code ที่ไม่ match ไว้ให้ UI แสดง
  var unmatched = Object.keys(unmatchedCodes);
  return { emps: updated, count: count, skipped: skipped, unmatched: unmatched };
}

/* ═══ EzyHR LEAVE IMPORT ═══ */
var EZY_LEAVE_COLS = {
  "รหัสพนักงาน": "ec", "รหัสพนง": "ec", "รหัส": "ec", "Emp Code": "ec", "Employee Code": "ec", "Emp ID": "ec", "Employee ID": "ec",
  "ชื่อ - นามสกุล": "name", "ชื่อ-นามสกุล": "name", "ชื่อพนักงาน": "name", "Name": "name",
  "แผนก": "dept", "Department": "dept",
  "ตำแหน่ง": "pos", "Position": "pos",
  "ผู้อนุมัติลำดับที่ 1": "approver1", "ผู้อนุมัติ 1": "approver1", "Approver 1": "approver1",
  "ผู้อนุมัติลำดับที่ 2": "approver2", "ผู้อนุมัติ 2": "approver2", "Approver 2": "approver2",
  "ประเภทการลา": "type", "ประเภทลา": "type", "Leave Type": "type", "ประเภท": "type", "Type": "type",
  "วันที่เริ่ม": "from", "วันเริ่มลา": "from", "จากวันที่": "from", "From": "from", "From Date": "from", "Start Date": "from", "Start": "from",
  "วันที่สิ้นสุด": "to", "วันสิ้นสุด": "to", "ถึงวันที่": "to", "To": "to", "To Date": "to", "End Date": "to", "End": "to",
  "เวลาเริ่ม": "startTime", "Time Start": "startTime",
  "เวลาสิ้นสุด": "endTime", "Time End": "endTime",
  "จำนวนวัน": "days", "Days": "days", "วัน": "days",
  "สถานะ": "status", "Status": "status", "สถานะการอนุมัติ": "status",
  "เหตุผล": "reason", "Reason": "reason", "หมายเหตุ": "reason", "Remark": "reason",
};
function importLeaveSheet(rows, emps) {
  var count = 0, skipped = 0, empByCode = {};
  emps.forEach(function(e){ if (e.ec) empByCode[String(e.ec).trim()] = e; });
  var updated = emps.slice();
  rows.forEach(function(row){
    var rec = mapCols(row, EZY_LEAVE_COLS);
    if (!rec.ec || !rec.from) { skipped++; return; }
    var empCode = String(rec.ec).trim();
    var emp = empByCode[empCode];
    if (!emp) { skipped++; return; }
    var fromDate = normDate(rec.from);
    var toDate = normDate(rec.to) || fromDate;
    var newRec = {
      id: uid(),
      type: String(rec.type || "").trim(),
      from: fromDate,
      to: toDate,
      days: parseFloat(rec.days) || 1,
      status: String(rec.status || "อนุมัติ").trim(),
      reason: String(rec.reason || ""),
      source: "EzyHR",
    };
    var idx = -1;
    for (var i = 0; i < updated.length; i++) if (updated[i].id === emp.id) { idx = i; break; }
    if (idx < 0) { skipped++; return; }
    var empCopy = Object.assign({}, updated[idx]);
    empCopy.leaves = (empCopy.leaves || []).slice();
    // Check duplicate by emp+from+to+type
    var dup = false;
    for (var j = 0; j < empCopy.leaves.length; j++) {
      var L = empCopy.leaves[j];
      if (L.from === fromDate && L.to === toDate && L.type === newRec.type) { dup = true; break; }
    }
    if (!dup) {
      empCopy.leaves.push(newRec);
      count++;
    } else {
      skipped++;
    }
    updated[idx] = empCopy;
    empByCode[empCode] = empCopy;
  });
  return { emps: updated, count: count, skipped: skipped };
}

/* ═══ Excel-style multi-select filter ═══ */
function MSelect(props) {
  var label = props.label;
  var options = props.options || [];
  var selected = props.selected || [];
  var onChange = props.onChange;
  var defaultText = props.defaultText || "ทั้งหมด";
  var sortable = props.sortable;
  var sortDir = props.sortDir || null;
  var onSort = props.onSort;

  var _o = useState(false); var open = _o[0]; var setOpen = _o[1];
  var _s = useState(""); var search = _s[0]; var setSearch = _s[1];

  var opts = options.map(function(o){ return typeof o === "string" ? { v: o, l: o } : o; });
  var visible = opts.filter(function(o){ return !search || String(o.l).toLowerCase().indexOf(search.toLowerCase()) >= 0; });
  var allSel = opts.length > 0 && opts.every(function(o){ return selected.indexOf(o.v) >= 0; });
  var summary = selected.length === 0
    ? defaultText
    : (selected.length === 1
        ? (opts.find(function(o){ return o.v === selected[0]; }) || {}).l || selected[0]
        : selected.length + " รายการ");
  var activeState = selected.length > 0 && selected.length < opts.length;

  return (
    <div style={{ marginBottom: 5 }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#8a9a8a", marginBottom: 2 }}>{label}</div>
      <button onClick={function(){ setOpen(!open); setSearch(""); }} style={{
        width: "100%", padding: "4px 6px", borderRadius: 5,
        border: "1px solid " + (activeState ? "#1D6B35" : "#dde0d5"),
        background: activeState ? "#1D6B3515" : "#fff",
        cursor: "pointer", fontSize: 10, fontWeight: 600, fontFamily: "'Sarabun','Noto Sans Thai',sans-serif",
        outline: "none", textAlign: "left",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        color: activeState ? "#1D6B35" : "#1a2e1a",
      }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{summary}</span>
        <span style={{ fontSize: 9, marginLeft: 4 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{
          marginTop: 4, padding: 8, background: "#fff",
          border: "1.5px solid #dde0d5", borderRadius: 6,
          boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
        }}>
          {sortable && (
            <div style={{ display: "flex", gap: 4, marginBottom: 6, paddingBottom: 6, borderBottom: "1px solid #eceee6" }}>
              <button onClick={function(){ onSort && onSort("asc"); }} style={{
                flex: 1, padding: "4px 6px", borderRadius: 4,
                border: sortDir === "asc" ? "1.5px solid #1D6B35" : "1px solid #dde0d5",
                background: sortDir === "asc" ? "#1D6B3515" : "#fff",
                color: sortDir === "asc" ? "#1D6B35" : "#4a5e4a",
                fontSize: 10, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
              }}>🔼 Sort A-Z</button>
              <button onClick={function(){ onSort && onSort("desc"); }} style={{
                flex: 1, padding: "4px 6px", borderRadius: 4,
                border: sortDir === "desc" ? "1.5px solid #1D6B35" : "1px solid #dde0d5",
                background: sortDir === "desc" ? "#1D6B3515" : "#fff",
                color: sortDir === "desc" ? "#1D6B35" : "#4a5e4a",
                fontSize: 10, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
              }}>🔽 Sort Z-A</button>
            </div>
          )}
          <input
            value={search}
            onChange={function(e){ setSearch(e.target.value); }}
            placeholder="🔎 ค้นหา..."
            style={{ width: "100%", padding: "4px 6px", border: "1px solid #dde0d5", borderRadius: 4, fontSize: 10, marginBottom: 6, fontFamily: "inherit", outline: "none" }}
          />
          {selected.length > 0 && (
            <button onClick={function(){ onChange([]); }} style={{
              width: "100%", padding: "3px 6px", borderRadius: 4, border: "none",
              background: "#C0392B12", color: "#C0392B", fontSize: 9, fontWeight: 700,
              cursor: "pointer", marginBottom: 6, fontFamily: "inherit",
            }}>✕ ล้าง Filter ({selected.length})</button>
          )}
          <label style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 2px", borderBottom: "1px solid #eceee6", cursor: "pointer", fontSize: 10, fontWeight: 700 }}>
            <input type="checkbox" checked={allSel} onChange={function(){
              if (allSel) onChange([]); else onChange(opts.map(function(o){ return o.v; }));
            }} />
            <span>(เลือกทั้งหมด)</span>
          </label>
          <div style={{ maxHeight: 200, overflowY: "auto", marginTop: 4 }}>
            {visible.map(function(o){
              var isSel = selected.indexOf(o.v) >= 0;
              return (
                <label key={o.v} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 2px", cursor: "pointer", fontSize: 10 }}>
                  <input type="checkbox" checked={isSel} onChange={function(){
                    var sel = selected.slice();
                    var i = sel.indexOf(o.v);
                    if (i >= 0) sel.splice(i, 1); else sel.push(o.v);
                    onChange(sel);
                  }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{o.l}</span>
                </label>
              );
            })}
            {visible.length === 0 && (
              <div style={{ textAlign: "center", color: "#8a9a8a", fontSize: 10, padding: 10 }}>ไม่พบรายการ</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* Section — module-scope to avoid remount on every App render */
function Section(props) {
  return (
    <div style={{ marginBottom: 20, background: C.card, borderRadius: 10, border: "1px solid " + C.border, overflow: "hidden" }}>
      <div style={{
        padding: "14px 20px",
        background: C.bg,
        borderBottom: "1px solid " + C.border,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 3, height: 14, background: C.g, borderRadius: 2 }}></div>
          <span style={{ fontSize: 12.5, fontWeight: 500, color: C.tx, letterSpacing: "-0.005em" }}>{props.title}</span>
        </div>
        {props.aside && <span style={{ fontSize: 11, color: C.txM, letterSpacing: "-0.005em" }}>{props.aside}</span>}
      </div>
      <div className={"sy-grid-" + (props.cols || 2) + "col"} style={{
        display: "grid",
        gridTemplateColumns: "repeat(" + (props.cols || 2) + ",1fr)",
        columnGap: 0,
        rowGap: 0,
      }}>
        {props.children}
      </div>
    </div>
  );
}

/* ═══════════════════════ MAIN APP ═══════════════════════ */
export default function App() {
  var _s = useState(SEED); var emps = _s[0]; var setEmps = _s[1];
  var _s2 = useState(null); var selId = _s2[0]; var setSelId = _s2[1];
  var _s3 = useState("info"); var tab = _s3[0]; var setTab = _s3[1];
  var _s4 = useState(""); var search = _s4[0]; var setSearch = _s4[1];
  var _s5 = useState([]); var hist = _s5[0]; var setHist = _s5[1];
  var _s6 = useState(""); var saveMsg = _s6[0]; var setSaveMsg = _s6[1];
  var _s7 = useState(false); var loaded = _s7[0]; var setLoaded = _s7[1];
  var _s8 = useState("default"); var sortBy = _s8[0]; var setSortBy = _s8[1];
  var _s9 = useState(false); var showSort = _s9[0]; var setShowSort = _s9[1];
  var _s10 = useState([]); var filterDept = _s10[0]; var setFilterDept = _s10[1];
  var _s11 = useState([]); var filterLv = _s11[0]; var setFilterLv = _s11[1];
  var _sf1 = useState([]); var fBirthM = _sf1[0]; var setFBirthM = _sf1[1];
  var _sf2 = useState([]); var fBlood = _sf2[0]; var setFBlood = _sf2[1];
  var _sf3 = useState([]); var fMbti = _sf3[0]; var setFMbti = _sf3[1];
  var _sf4 = useState([]); var fEmpType = _sf4[0]; var setFEmpType = _sf4[1];
  var _sf5 = useState([]); var fMarital = _sf5[0]; var setFMarital = _sf5[1];
  var _sf6 = useState([]); var fTrain = _sf6[0]; var setFTrain = _sf6[1];
  var _sf7 = useState([]); var fSex = _sf7[0]; var setFSex = _sf7[1];
  var _sf8 = useState(false); var showDash = _sf8[0]; var setShowDash = _sf8[1];
  var _sf9 = useState("dashboard"); var lvSec = _sf9[0]; var setLvSec = _sf9[1];
  var videoRef = useRef(null);
  var canvasRef = useRef(null);
  var _ci = useState(null); var ciState = _ci[0]; var setCiState = _ci[1];
  var _gps = useState(null); var gpsInfo = _gps[0]; var setGpsInfo = _gps[1];
  var _sf9 = useState(""); var fBirthDay = _sf9[0]; var setFBirthDay = _sf9[1];
  var _sfa = useState([]); var fGrade = _sfa[0]; var setFGrade = _sfa[1];
  var _sfb = useState(""); var fGap = _sfb[0]; var setFGap = _sfb[1];
  var _sfc = useState([]); var fDisc = _sfc[0]; var setFDisc = _sfc[1];
  var _sfd = useState([]); var fLoc = _sfd[0]; var setFLoc = _sfd[1];
  var _sfe = useState([]); var fPos = _sfe[0]; var setFPos = _sfe[1];
  var _sfco = useState([]); var fCompany = _sfco[0]; var setFCompany = _sfco[1];
  var _sfbu = useState([]); var fBU = _sfbu[0]; var setFBU = _sfbu[1];
  var _sfgp = useState([]); var fGroup = _sfgp[0]; var setFGroup = _sfgp[1];
  /* Resign state */
  var _vrs = useState("active"); var viewResign = _vrs[0]; var setViewResign = _vrs[1]; // "active" | "resigned" | "all"
  var _rs = useState(false); var rsOpen = _rs[0]; var setRsOpen = _rs[1];
  var _rsD = useState(""); var rsDate = _rsD[0]; var setRsDate = _rsD[1];
  var _rsL = useState(""); var rsLastDay = _rsL[0]; var setRsLastDay = _rsL[1];
  var _rsT = useState("ลาออก"); var rsType = _rsT[0]; var setRsType = _rsT[1];
  var _rsR = useState(""); var rsReason = _rsR[0]; var setRsReason = _rsR[1];
  var timer = useRef(null);

  /* ═══ Login & View State ═══ */
  var _usr = useState(null); var currentUser = _usr[0]; var setCurrentUser = _usr[1];
  var _lUn = useState(""); var lgUn = _lUn[0]; var setLgUn = _lUn[1];
  var _lPw = useState(""); var lgPw = _lPw[0]; var setLgPw = _lPw[1];
  var _lEr = useState(""); var lgErr = _lEr[0]; var setLgErr = _lEr[1];
  /* Calendar navigation state */
  var _cal = useState(function(){ var n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  var calNav = _cal[0]; var setCalNav = _cal[1];
  var _calS = useState(null); var calSelDay = _calS[0]; var setCalSelDay = _calS[1];

  /* Resignation modal state */
  var _rsg = useState(false); var rsgOpen = _rsg[0]; var setRsgOpen = _rsg[1];
  var _rsgD = useState(""); var rsgDate = _rsgD[0]; var setRsgDate = _rsgD[1];
  var _rsgL = useState(""); var rsgLast = _rsgL[0]; var setRsgLast = _rsgL[1];
  var _rsgR = useState(""); var rsgReason = _rsgR[0]; var setRsgReason = _rsgR[1];
  var _rsgN = useState(""); var rsgNotes = _rsgN[0]; var setRsgNotes = _rsgN[1];
  /* Exit Interview fields (ตามแบบฟอร์ม Synergy) */
  var _rsgSum = useState(""); var rsgSummary = _rsgSum[0]; var setRsgSummary = _rsgSum[1];
  var _rsgRt = useState({}); var rsgRatings = _rsgRt[0]; var setRsgRatings = _rsgRt[1]; // {welfare,career,environment,equipment,compensation,careOf,cooperation,teamwork}
  var _rsgLk = useState(""); var rsgLike = _rsgLk[0]; var setRsgLike = _rsgLk[1];
  var _rsgDk = useState(""); var rsgDislike = _rsgDk[0]; var setRsgDislike = _rsgDk[1];
  var _rsgSg = useState(""); var rsgSuggest = _rsgSg[0]; var setRsgSuggest = _rsgSg[1];
  // Resignation attachments — รูป/PDF ของแบบฟอร์มกระดาษ
  var _rsgAt = useState([]); var rsgAttachments = _rsgAt[0]; var setRsgAttachments = _rsgAt[1];
  // Preview pane state — image url/data + zoom
  var _rsgPv = useState(null); var rsgPreview = _rsgPv[0]; var setRsgPreview = _rsgPv[1];

  /* Password management state */
  var _fp = useState(false); var fpOpen = _fp[0]; var setFpOpen = _fp[1];      // forgot-password modal
  var _fpE = useState(""); var fpEmail = _fpE[0]; var setFpEmail = _fpE[1];
  var _fpU = useState(""); var fpUrl = _fpU[0]; var setFpUrl = _fpU[1];
  var _fpN = useState(""); var fpNewPw = _fpN[0]; var setFpNewPw = _fpN[1];
  var _fpS = useState(0); var fpStep = _fpS[0]; var setFpStep = _fpS[1];        // 1=enter email, 2=enter url+new pw
  var _fpM = useState(""); var fpMsg = _fpM[0]; var setFpMsg = _fpM[1];
  var _cp = useState(false); var cpOpen = _cp[0]; var setCpOpen = _cp[1];      // change-password modal
  var _cpO = useState(""); var cpOld = _cpO[0]; var setCpOld = _cpO[1];
  var _cpN = useState(""); var cpNew = _cpN[0]; var setCpNew = _cpN[1];
  var _cpC = useState(""); var cpConfirm = _cpC[0]; var setCpConfirm = _cpC[1];
  var _cpM = useState(""); var cpMsg = _cpM[0]; var setCpMsg = _cpM[1];
  var _vw = useState("main"); var view = _vw[0]; var setView = _vw[1]; // main | payrollBO | daily | approvals | files
  // ═══ FM 14 Training Record Form (บันทึกการฝึกอบรม) ═══
  var _fm14O = useState(false); var fm14Open = _fm14O[0]; var setFm14Open = _fm14O[1];
  var _fm14D = useState({
    company: "SYNTECH", topic: "", instructor: "", location: "",
    date: "", time: "", trainType: "inHouse", evalMethod: "1.1",
    selectedIds: [], search: "", companyFilter: "ALL"
  }); var fm14 = _fm14D[0]; var setFm14 = _fm14D[1];
  var _ocC = useState("SYNTECH"); var orgCompany = _ocC[0]; var setOrgCompany = _ocC[1]; // org chart company selector
  var _ocM = useState("company"); var orgMode = _ocM[0]; var setOrgMode = _ocM[1]; // org chart view mode: "company" | "bu"
  var _ocB = useState("Smart Electronic"); var orgBU = _ocB[0]; var setOrgBU = _ocB[1]; // org chart BU selector
  var _ocZ = useState(1.0); var orgZoom = _ocZ[0]; var setOrgZoom = _ocZ[1]; // org chart zoom level (0.5 - 2.0)
  var _ocP = useState(null); var orgPopup = _ocP[0]; var setOrgPopup = _ocP[1]; // org chart click-confirm popup (selected emp)
  var _ocL = useState([]); var orgLines = _ocL[0]; var setOrgLines = _ocL[1]; // computed SVG tree paths (manager → subordinate)
  var _ocMP = useState(null); var orgMgrPicker = _ocMP[0]; var setOrgMgrPicker = _ocMP[1]; // employee whose manager is being picked
  var _ocMS = useState(""); var orgMgrSearch = _ocMS[0]; var setOrgMgrSearch = _ocMS[1];
  var _ocE = useState(false); var orgEditOpen = _ocE[0]; var setOrgEditOpen = _ocE[1]; // toggle inline edit mode in popup
  // Demo preview mode — admin/hrMgr can preview as different role
  var _prv = useState(function(){ try { return localStorage.getItem("synergy-preview-role") || null; } catch(_){ return null; } });
  var previewRole = _prv[0]; var setPreviewRole = _prv[1];
  function applyPreviewRole(r){
    setPreviewRole(r);
    try { if (r) localStorage.setItem("synergy-preview-role", r); else localStorage.removeItem("synergy-preview-role"); } catch(_){}
  }
  var _lng = useState(function(){ try { return localStorage.getItem("synergy-lang") || "en"; } catch(_){ return "en"; } });
  var lang = _lng[0]; var setLang = _lng[1];
  var t = T[lang] || T.en;
  function flipLang(newLang){ setLang(newLang); try { localStorage.setItem("synergy-lang", newLang); } catch(_) {} }
  // ── Company Surveys (top-level, separate from employees) ──
  // Engagement, Pulse, Wellness, Culture, Customer surveys → เก็บที่นี่
  // 360° Feedback → ยังเก็บใน emp.surveys[] (เพราะเกี่ยวกับตัวบุคคล)
  var _csv = useState(function(){
    try { var raw = localStorage.getItem("synergy-company-surveys-v1"); if (raw) return JSON.parse(raw); } catch(_){}
    return [];
  });
  var companySurveys = _csv[0]; var setCompanySurveys = _csv[1];
  // Persist to localStorage
  useEffect(function(){
    try { localStorage.setItem("synergy-company-surveys-v1", JSON.stringify(companySurveys)); } catch(_){}
  }, [companySurveys]);
  // Save mapping templates (for Sprint 2)
  var _smt = useState(function(){
    try { var raw = localStorage.getItem("synergy-survey-mapping-templates"); if (raw) return JSON.parse(raw); } catch(_){}
    return [];
  });
  var mappingTemplates = _smt[0]; var setMappingTemplates = _smt[1];
  useEffect(function(){
    try { localStorage.setItem("synergy-survey-mapping-templates", JSON.stringify(mappingTemplates)); } catch(_){}
  }, [mappingTemplates]);
  var _csvSel = useState(null); var selectedCompanySurvey = _csvSel[0]; var setSelectedCompanySurvey = _csvSel[1];

  // ── Training Sessions (central training records) ──
  // Each session = 1 training event (FM 14) + attached signed scans + FM 11 evaluation scores
  var _tss = useState(function(){
    try { var raw = localStorage.getItem("synergy-training-sessions-v1"); if (raw) return JSON.parse(raw); } catch(_){}
    return [];
  });
  var trainingSessions = _tss[0]; var setTrainingSessions = _tss[1];
  useEffect(function(){
    try { localStorage.setItem("synergy-training-sessions-v1", JSON.stringify(trainingSessions)); } catch(_){}
  }, [trainingSessions]);
  // Selected training session for detail panel
  var _tsSel = useState(null); var selectedTS = _tsSel[0]; var setSelectedTS = _tsSel[1];
  var _tsTab = useState("info"); var tsTab = _tsTab[0]; var setTsTab = _tsTab[1];
  // Training Center filters
  var _tsF = useState({ company: "ALL", status: "ALL", from: "", to: "", search: "" });
  var tsFilter = _tsF[0]; var setTsFilter = _tsF[1];
  var _tsV = useState("list"); var trainingSubView = _tsV[0]; var setTrainingSubView = _tsV[1];
  // Career Framework sub-view
  var _cfT = useState("families"); var cfTab = _cfT[0]; var setCfTab = _cfT[1];
  var _cfF = useState(""); var cfSelectedFamily = _cfF[0]; var setCfSelectedFamily = _cfF[1];
  var _vf = useState({ pillar: "", dept: "", years: "" }); var voicesFilter = _vf[0]; var setVoicesFilter = _vf[1];
  // Priority Matrix — user's manual selections per campaign: { [campaignId]: { [qi]: { imp: bool, urg: bool } } }
  var _pm = useState(function(){
    try { var raw = localStorage.getItem("synergy-priority-matrix-v1"); if (raw) return JSON.parse(raw); } catch(_){}
    return {};
  });
  var priorityChoices = _pm[0]; var setPriorityChoices = _pm[1];
  useEffect(function(){
    try { localStorage.setItem("synergy-priority-matrix-v1", JSON.stringify(priorityChoices)); } catch(_){}
  }, [priorityChoices]);
  // Expand state สำหรับการ์ด theme ใน Priority Matrix (in-session only) — { [themeId]: bool }
  var _pmEx = useState({}); var pmExpanded = _pmEx[0]; var setPmExpanded = _pmEx[1];
  // Filters สำหรับ Priority Matrix voice list
  var _pmF = useState({ pillar: "priority", dept: "", years: "", search: "" });
  var pmFilter = _pmF[0]; var setPmFilter = _pmF[1];
  // Resignation Dashboard state — filter + expanded record
  var _rsgF = useState({ range: "all", dept: "", company: "", reason: "", search: "" });
  var rsgFilter = _rsgF[0]; var setRsgFilter = _rsgF[1];
  var _rsgEx = useState({}); var rsgExpanded = _rsgEx[0]; var setRsgExpanded = _rsgEx[1];
  // Company Benefits Catalog — กลางทั้งบริษัท + persisted
  var _cb = useState(function(){
    try { var raw = localStorage.getItem("synergy-company-benefits-v1"); if (raw) { var p = JSON.parse(raw); if (Array.isArray(p) && p.length > 0) return p; } } catch(_){}
    return COMPANY_BENEFITS_SEED.slice();
  });
  var companyBenefits = _cb[0]; var setCompanyBenefits = _cb[1];
  useEffect(function(){
    try { localStorage.setItem("synergy-company-benefits-v1", JSON.stringify(companyBenefits)); } catch(_){}
  }, [companyBenefits]);
  // Modal state สำหรับเพิ่ม/แก้ไข benefit + เลือกพนักงาน
  var _bMod = useState(null); var benefitModal = _bMod[0]; var setBenefitModal = _bMod[1];
  // HR Strategic Dashboard — Budgets, Revenue, Action Plan
  var _sb = useState(function(){
    try { var raw = localStorage.getItem("synergy-dept-budgets-v1"); if (raw) return JSON.parse(raw); } catch(_){}
    return {};   // { [deptName]: yearlySalaryBudget }
  });
  var deptBudgets = _sb[0]; var setDeptBudgets = _sb[1];
  useEffect(function(){ try { localStorage.setItem("synergy-dept-budgets-v1", JSON.stringify(deptBudgets)); } catch(_){} }, [deptBudgets]);

  var _cr = useState(function(){
    try { var raw = localStorage.getItem("synergy-company-revenue-v1"); if (raw) return JSON.parse(raw); } catch(_){}
    return {};   // { [companyCode]: yearlyRevenue }
  });
  var companyRevenue = _cr[0]; var setCompanyRevenue = _cr[1];
  useEffect(function(){ try { localStorage.setItem("synergy-company-revenue-v1", JSON.stringify(companyRevenue)); } catch(_){} }, [companyRevenue]);

  var _ap = useState(function(){
    try { var raw = localStorage.getItem("synergy-hr-action-plan-v1"); if (raw) return JSON.parse(raw); } catch(_){}
    return [];   // [{ id, title, desc, owner, startDate, endDate, status, color }]
  });
  var hrActionPlan = _ap[0]; var setHrActionPlan = _ap[1];
  useEffect(function(){ try { localStorage.setItem("synergy-hr-action-plan-v1", JSON.stringify(hrActionPlan)); } catch(_){} }, [hrActionPlan]);

  // ── Bulk Actions Hub ──
  var _bk = useState({ open: false, action: null, form: {}, selected: [], search: "", filterDept: "", filterCo: "" });
  var bulk = _bk[0]; var setBulk = _bk[1];
  function openBulk(action){
    setBulk({ open: true, action: action, form: { dt: new Date().toISOString().slice(0,10) }, selected: [], search: "", filterDept: "", filterCo: "" });
  }
  function setBulkForm(k, v){ setBulk(function(p){ return Object.assign({}, p, { form: Object.assign({}, p.form, { [k]: v }) }); }); }
  function toggleBulkSel(id){ setBulk(function(p){ var s = p.selected.indexOf(id) >= 0 ? p.selected.filter(function(x){ return x!==id; }) : p.selected.concat([id]); return Object.assign({}, p, { selected: s }); }); }
  function applyBulk(){
    var f = bulk.form; var sel = bulk.selected;
    if (!sel.length) { alert(lang === "en" ? "Please select at least 1 employee" : "กรุณาเลือกพนักงานอย่างน้อย 1 คน"); return; }
    var fnMap = {
      training: function(emp){ var rec = { id: uid(), nm: f.nm || "", dt: f.dt || "", hr: Number(f.hr)||0, tp: f.tp || "In-house", trn: f.trn || "", res: f.res || "ผ่าน", loc: f.loc || "", cert: f.cert || "", time: f.time || "" }; return Object.assign({}, emp, { trn: (emp.trn || []).concat([rec]) }); },
      license:  function(emp){ var rec = { id: uid(), nm: f.nm || "", no: f.no || "", issue: f.issue || "", exp: f.exp || "", file: f.file || "" }; return Object.assign({}, emp, { licenses: (emp.licenses || []).concat([rec]) }); },
      asset:    function(emp){ var rec = { id: uid(), type: f.type || "Laptop", name: f.name || "", serial: f.serial || "", issuedDate: f.dt || new Date().toISOString().slice(0,10), returned: false, returnedDate: "", note: f.note || "" }; return Object.assign({}, emp, { assets: (emp.assets || []).concat([rec]) }); },
      salary:   function(emp){ var pct = Number(f.pct)||0; var prev = Number(emp.sal)||0; var nw = Math.round(prev * (1 + pct/100)); var rec = { id: uid(), dt: f.dt || new Date().toISOString().slice(0,10), amt: nw, prevAmt: prev, pct: pct, score: Number(f.score)||0, grade: f.grade || "", nt: f.nt || "" }; return Object.assign({}, emp, { salH: (emp.salH || []).concat([rec]), sal: nw }); },
      kpi:      function(emp){ return Object.assign({}, emp, { tk: Number(f.score)||0, ck: Number(f.ck)||emp.ck||0, ik: Number(f.ik)||emp.ik||0 }); },
      bu:       function(emp){
        var bu = (f.bu || "").trim(); if (!bu) return emp;
        var pct = Number(f.pct) || 100;
        var mode = f.mode || "add";
        var newAllocs;
        if (mode === "replace") {
          newAllocs = [{ bu: bu, pct: pct }];
        } else {
          // add — ถ้ามี BU เดิมแล้ว update % แทน
          var found = false;
          newAllocs = (emp.buAllocations || []).map(function(a){
            if (a.bu === bu) { found = true; return { bu: bu, pct: pct }; }
            return a;
          });
          if (!found) newAllocs.push({ bu: bu, pct: pct });
        }
        return Object.assign({}, emp, { buAllocations: newAllocs });
      },
      group:    function(emp){ return Object.assign({}, emp, { group: (f.group || "").trim() }); },
      manager:  function(emp){
        var mgrCode = (f.mgr || "").trim(); if (!mgrCode) return emp;
        if (mgrCode === emp.ec) return emp;  // ห้ามตัวเองเป็นหัวหน้าตัวเอง
        return Object.assign({}, emp, { managerIds: [mgrCode], managerId: undefined });
      },
    };
    var fn = fnMap[bulk.action];
    if (!fn) return;
    setEmps(function(p){ return p.map(function(e){ return sel.indexOf(e.id) >= 0 ? fn(e) : e; }); });
    alert((lang === "en" ? "✓ Applied to " : "✓ บันทึกให้ ") + sel.length + (lang === "en" ? " employees" : " คน"));
    setBulk({ open: false, action: null, form: {}, selected: [], search: "", filterDept: "", filterCo: "" });
  }

  // Per-company signature block: { SYNTECH: { prepBy: { sig, date, name }, appBy: {...} }, ... }
  var _ocS = useState(function(){
    try { var raw = localStorage.getItem("synergy-org-sig"); if (raw) return JSON.parse(raw); } catch(_){}
    return {};
  });
  var orgSig = _ocS[0]; var setOrgSig = _ocS[1];
  function saveOrgSig(coCode, role, field, value){
    setOrgSig(function(prev){
      var n = Object.assign({}, prev);
      if (!n[coCode]) n[coCode] = {};
      if (!n[coCode][role]) n[coCode][role] = {};
      n[coCode][role][field] = value;
      try { localStorage.setItem("synergy-org-sig", JSON.stringify(n)); } catch(_){}
      return n;
    });
  }
  var orgGridRef = useRef(null);
  var orgCardRefs = useRef({});
  var _pbo = useState({yr: new Date().getFullYear(), mo: new Date().getMonth()+1, processed: false, items: [], serviceType: "Salary", remarkTemplate: ""}); var pboData = _pbo[0]; var setPboData = _pbo[1];
  // Real role of the user (for permissions check ของ preview button เอง)
  var realRole = currentUser ? (ROLES[currentUser.role] || ROLES.employee) : ROLES.employee;
  // Effective role — ถ้า admin/hrMgr ใช้ Preview Mode จะแสดงเหมือน role อื่น
  var canPreview = currentUser && (currentUser.role === "admin" || currentUser.role === "hrMgr");
  var effectiveRoleKey = currentUser ? ((canPreview && previewRole) ? previewRole : currentUser.role) : "employee";
  var role = ROLES[effectiveRoleKey] || ROLES.employee;
  // Survey access — เฉพาะ admin / ceo / hrMgr เท่านั้น (ทุก role อื่นไม่เห็นเด็ดขาด)
  var canSeeSurvey = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr");

  // ═══ Auto-resume Supabase session on page load ═══
  useEffect(function () {
    if (!SUPABASE_ACTIVE) return;
    (async function () {
      try {
        var sessUser = await getSessionUser();
        if (!sessUser) return;
        var prof = await fetchProfile();
        if (!prof) return;
        setCurrentUser({
          un: prof.username, pw: "***", name: prof.display_name || prof.username,
          role: prof.role, empCode: prof.emp_code || "",
          userId: prof.id,
          availableRoles: prof.available_roles || [prof.role],
          email: sessUser.email || "",
        });
      } catch (e) { console.warn("auto-resume failed:", e); }
    })();
  }, []);

  useEffect(function () {
    loadData().then(function (d) {
      if (d && d.emps) {
        // Migrate old data - ensure new fields exist
        var migrated = d.emps.map(function(e) {
          // Migration: parse name → title/firstName/lastName ถ้ายังไม่มี
          if (e.name && (e.firstName === undefined || e.firstName === null)) {
            var parsed = parseName(e.name);
            if (e.title === undefined || e.title === null) e.title = parsed.title;
            e.firstName = parsed.firstName;
            e.lastName = parsed.lastName;
          }
          if (!e.promo) e.promo = [];
          if (!e.inc) e.inc = [];
          if (!e.leaves) e.leaves = [];
          if (!e.lvBal) e.lvBal = {sick:30,personal:6,vacation:6,maternity:90,ordain:15,military:60,other:0};
          if (!e.timeRec) e.timeRec = [];
          if (!e.docReq) e.docReq = [];
          if (!e.otReq) e.otReq = [];
          if (!e.offsite) e.offsite = [];
          if (!e.shifts) e.shifts = [];
          if (e.resign === undefined) e.resign = null;
          if (!e.licenses) e.licenses = [];
          if (!e.payInfo) e.payInfo = {taxId:"",ssNo:"",pvdPct:5,dependents:0,bankAcc:"",bankCode:"014 ไทยพาณิชย์",bankBranch:"0001"};
          if (e.payInfo) {
            // Migrate old short bank codes to new full format
            if (e.payInfo.bankCode && BANK_CODE_MAP[e.payInfo.bankCode]) e.payInfo.bankCode = BANK_CODE_MAP[e.payInfo.bankCode];
            if (!e.payInfo.bankCode) e.payInfo.bankCode = "014 ไทยพาณิชย์";
            if (!e.payInfo.bankBranch) e.payInfo.bankBranch = "0001";
          }
          if (!e.payslips) e.payslips = [];
          if (!e.surveys) e.surveys = [];
          if (e.onboard === undefined) e.onboard = null;
          if (!e.pendingChanges) e.pendingChanges = [];
          if (!e.files) e.files = [];
          if (!e.benefits) e.benefits = [];   // สวัสดิการ/Benefits per-person (Welfare & Cost mgmt)
          if (!e.buAllocations) e.buAllocations = [];   // BU matrix allocation [{bu, pct}]
          // Migrate old BU names → new (Smart Electronics → Smart Electronic, etc.)
          e.buAllocations = e.buAllocations.map(function(a){
            return { bu: normalizeBU(a.bu), pct: a.pct };
          });
          if (e.group === undefined) e.group = "";       // Group (parallel to BU)
          if (e.recruitmentStartDate === undefined) e.recruitmentStartDate = "";  // วันที่เริ่มสรรหา (สำหรับคำนวณ Time to Fill)
          if (e.hireCost === undefined) e.hireCost = 0;                            // ค่าใช้จ่ายในการสรรหา (Cost per Hire)
          if (e.hireSource === undefined) e.hireSource = "";                       // ช่องทางสรรหา
          if (e.noAutoSub === undefined) e.noAutoSub = false;                     // ห้าม auto-infer ให้รับ subordinate (แสดงเป็น leaf)
          // Migrate old inc format (mo/sc/w) to new (m1-m12) - skip if already new format
          if (e.inc.length > 0 && e.inc[0].mo !== undefined && e.inc[0].m1 === undefined) { e.inc = []; }
          // Ensure salH items have new fields
          if (e.salH) { e.salH = e.salH.map(function(sh) { if (sh.prevAmt === undefined) sh.prevAmt = 0; if (sh.pct === undefined) sh.pct = 0; if (sh.score === undefined) sh.score = 0; if (sh.grade === undefined) sh.grade = ""; return sh; }); }
          return e;
        });
        setEmps(migrated); if (d.hist) setHist(d.hist); setSelId(migrated[0] ? migrated[0].id : null);
      }
      else { setSelId(SEED[0].id); }
      setLoaded(true);
    });
  }, []);

  useEffect(function () {
    if (!loaded) return;
    setSaveMsg("⏳ กำลังบันทึก...");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(function () {
      saveData({ emps: emps, hist: hist }).then(function (r) {
        if (!r) { setSaveMsg("⚠ เซฟไม่สำเร็จ"); return; }
        if (r.cloud === "fail") {
          setSaveMsg("⚠ Cloud เซฟไม่ครบ — (local ✓)");
          console.warn("Save error:", r.error);
          setTimeout(function(){ setSaveMsg(""); }, 5000);
        } else if (r.cloud === "ok") {
          setSaveMsg("✓ บันทึก Cloud ("+ (r.saved||0) +" คน)");
          setTimeout(function(){ setSaveMsg(""); }, 2500);
        } else if (r.local) {
          setSaveMsg("✓ บันทึก Local");
          setTimeout(function(){ setSaveMsg(""); }, 2000);
        } else {
          setSaveMsg("⚠ เซฟไม่สำเร็จ");
        }
      });
    }, 700);
  }, [emps, hist, loaded]);

  // ═══ ORG CHART: คำนวณเส้น (auto-infer ตาม dept + PG ถ้าไม่มี managerId) ═══
  useLayoutEffect(function(){
    if (view !== "orgChart") { return; }
    function levelNumLocal(lv){ if (!lv) return 0; var m = String(lv).match(/(\d+)/); return m ? parseInt(m[1],10) : 0; }
    function execKindLocal(e){
      var p = (e.pos || "").toUpperCase();
      var kws = ["CEO","CO-CEO","CMO","CTO","COO","CFO","CHIEF","CHAIRMAN","PRESIDENT","FOUNDER","CO-FOUNDER"];
      for (var i = 0; i < kws.length; i++) {
        var k = kws[i];
        if (p.indexOf(k) >= 0) return k;
      }
      return null;
    }
    function compute() {
      if (!orgGridRef.current) return;
      var comp = getCompany(orgCompany) || COMPANIES[0];
      // หา manager IDs ที่ถูกอ้างโดยพนักงานในขอบเขตปัจจุบัน (Company หรือ BU)
      var crossMgrKeys = {};
      function inScope(e) {
        if (orgMode === "bu") {
          return (e.buAllocations || []).some(function(a){ return normalizeBU(a.bu) === orgBU; });
        }
        var c = getCompany(e.company); var code = c ? c.code : "SYNTECH";
        return code === comp.code;
      }
      emps.forEach(function(e){
        if (e.resign && e.resign.date) return;
        if (!inScope(e)) return;
        var ids = (e.managerIds && Array.isArray(e.managerIds)) ? e.managerIds : (e.managerId ? [e.managerId] : []);
        ids.forEach(function(mid){ if (mid) crossMgrKeys[mid] = true; });
      });
      var compEmps = emps.filter(function(e){
        if (e.resign && e.resign.date) return false;
        if (inScope(e)) return true;
        if (execKindLocal(e)) return true; // C-Level อยู่ทุก chart
        // คนข้ามขอบเขตที่ถูก set เป็น manager ของคนในขอบเขตนี้ → แสดงด้วย
        var xKey = e.ec || e.id;
        return !!crossMgrKeys[xKey];
      });
      var staff = compEmps.filter(function(e){ return !execKindLocal(e); });

      // จัดกลุ่มตามแผนก
      var byDept = {};
      staff.forEach(function(e){
        var d = e.dept || "ไม่ระบุ";
        if (!byDept[d]) byDept[d] = [];
        byDept[d].push(e);
      });

      // สำหรับแต่ละแผนก → auto-infer manager: คนในแผนกที่ PG สูงกว่าตัวเองระดับถัดไป
      // byMgr[mgrKey] = [{ emp, dashed }]  dashed=true คือ secondary reporting
      var byMgr = {};
      function addMgrRel(mgrKey, emp, dashed) {
        if (!byMgr[mgrKey]) byMgr[mgrKey] = [];
        byMgr[mgrKey].push({ emp: emp, dashed: !!dashed });
      }
      // Explicit managerIds (array) หรือ managerId (string, legacy) — รองรับทั้ง staff และ exec
      compEmps.forEach(function(me){
        var hasExplicitList = me.managerIds && Array.isArray(me.managerIds);
        var hasLegacyMgr = typeof me.managerId === "string" && me.managerId !== "";
        // ถ้าผู้ใช้ตั้ง managerIds = [] โดยตรง = ตั้งใจไม่มีหัวหน้า → skip auto-infer
        if (hasExplicitList) {
          me.managerIds.forEach(function(mid, idx){
            if (!mid) return;
            var exp = compEmps.find(function(x){ return (x.ec || x.id) === mid; });
            if (exp) addMgrRel(exp.ec || exp.id, me, idx > 0);
          });
          me.__mgrSet = true;
          return;
        }
        if (hasLegacyMgr) {
          var exp = compEmps.find(function(x){ return (x.ec || x.id) === me.managerId; });
          if (exp) addMgrRel(exp.ec || exp.id, me, false);
          me.__mgrSet = true;
        }
      });
      // Auto-infer สำหรับคนที่ยังไม่มี manager: ใน dept เดียวกัน PG สูงกว่าระดับถัดไป
      // ── ยกเว้น: คนที่ตั้ง noAutoSub = true จะไม่ถูกใช้เป็น manager candidate
      Object.keys(byDept).forEach(function(deptName){
        var people = byDept[deptName];
        if (people.length < 2) return;
        var sorted = people.slice().sort(function(a,b){ return (levelNumLocal(b.lv)) - (levelNumLocal(a.lv)); });
        sorted.forEach(function(me){
          if (me.__mgrSet) return;
          var myPg = levelNumLocal(me.lv);
          // กรอง candidate: PG สูงกว่า + ไม่ตั้งธง noAutoSub
          var candidates = people.filter(function(x){
            if (x === me) return false;
            if (x.noAutoSub) return false;   // คนนี้บอกว่าไม่รับ subordinate
            return levelNumLocal(x.lv) > myPg;
          });
          if (candidates.length === 0) return;
          candidates.sort(function(a,b){ return levelNumLocal(a.lv) - levelNumLocal(b.lv); });
          var mgr = candidates[0];
          addMgrRel(mgr.ec || mgr.id, me, false);
          me.__mgrSet = true;
        });
      });
      // cleanup
      compEmps.forEach(function(e){ delete e.__mgrSet; });

      var containerRect = orgGridRef.current.getBoundingClientRect();
      var lines = [];

      // ── วาดเส้น tree จาก manager → subordinates (primary=solid, secondary=dashed) ──
      // ใช้ orthogonal connector ที่ต่อกันสนิท: M(แนวตั้งจาก mgr) → bus(แนวนอน) → drop(แนวตั้งลงสู่ child)
      function drawGroup(mx, my, childs, dashed) {
        if (childs.length === 0) return;
        // เส้นจบลึก 22px เข้าไปในการ์ด (ใต้ avatar) เพื่อให้เส้นถูกบังด้วย avatar เนียน ๆ
        var ENDPOINT_OFFSET = 22;
        if (childs.length === 1) {
          var c0 = childs[0];
          if (Math.abs(c0.x - mx) < 1) {
            // เด็กอยู่ตรงตำแหน่ง mgr — เส้นเดียวตรงๆ
            lines.push({ d: "M " + mx + " " + my + " L " + mx + " " + (c0.y + ENDPOINT_OFFSET), dashed: dashed });
          } else {
            // เด็กเยื้อง — ใช้ L-shape (down → right/left → down)
            var midY1 = my + Math.max(14, (c0.y - my) * 0.5);
            lines.push({ d: "M " + mx + " " + my + " L " + mx + " " + midY1 + " L " + c0.x + " " + midY1 + " L " + c0.x + " " + (c0.y + ENDPOINT_OFFSET), dashed: dashed });
          }
          return;
        }
        // หลายลูก: แตกเป็น 1 polyline ต่อ 1 child (ป้องกันรอยต่อ jagged ของ multi-segments)
        var minChildY = Math.min.apply(null, childs.map(function(c){ return c.y; }));
        var midY = my + Math.max(16, (minChildY - my) * 0.5);
        // เส้นแนวตั้งจาก manager ลงมาที่ midY (ลงตรงกลาง)
        lines.push({ d: "M " + mx + " " + my + " L " + mx + " " + midY, dashed: dashed });
        // bus แนวนอนยาวจากซ้ายสุด-ขวาสุด ของลูกๆ (รวม mgr position)
        var xs = childs.map(function(c){ return c.x; });
        var minX = Math.min.apply(null, xs.concat([mx]));
        var maxX = Math.max.apply(null, xs.concat([mx]));
        if (maxX - minX > 1) {
          lines.push({ d: "M " + minX + " " + midY + " L " + maxX + " " + midY, dashed: dashed });
        }
        // drop จาก bus ลงมาเข้าทุก child
        childs.forEach(function(c){
          lines.push({ d: "M " + c.x + " " + midY + " L " + c.x + " " + (c.y + ENDPOINT_OFFSET), dashed: dashed });
        });
      }
      Object.keys(byMgr).forEach(function(mgrKey){
        var mgrEl = orgCardRefs.current[mgrKey];
        if (!mgrEl) return;
        var mRect = mgrEl.getBoundingClientRect();
        var mx = mRect.left + mRect.width/2 - containerRect.left;
        var my = mRect.bottom - containerRect.top;
        var allChilds = byMgr[mgrKey].map(function(obj){
          var c = obj.emp;
          var el = orgCardRefs.current[c.ec || c.id];
          if (!el) return null;
          var r = el.getBoundingClientRect();
          return { x: r.left + r.width/2 - containerRect.left, y: r.top - containerRect.top, emp: c, dashed: obj.dashed };
        }).filter(Boolean);
        var primary = allChilds.filter(function(c){ return !c.dashed; });
        var secondary = allChilds.filter(function(c){ return c.dashed; });
        drawGroup(mx, my, primary, false);
        drawGroup(mx, my, secondary, true);
      });

      setOrgLines(lines);
    }
    compute();
    // ── Debounced listener — กัน hang เพราะยิง compute() ถี่เกินไป ──
    var debounceTimer = null;
    var onResize = function(){
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(compute, 80);
    };
    window.addEventListener("resize", onResize);
    // ฟัง visualViewport.resize เท่านั้น (scroll spam ทำให้ hang)
    var vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", onResize);
    }
    // ใช้ requestAnimationFrame หลาย ๆ รอบ เพื่อรอ DOM stable หลัง render (กันเส้นขาดหาย)
    var raf1 = requestAnimationFrame(compute);
    var raf2 = requestAnimationFrame(function(){ requestAnimationFrame(compute); });
    var t = setTimeout(compute, 250);
    var t2 = setTimeout(compute, 800);
    var t3 = setTimeout(compute, 1500);
    return function(){
      window.removeEventListener("resize", onResize);
      if (vv) vv.removeEventListener("resize", onResize);
      if (debounceTimer) clearTimeout(debounceTimer);
      cancelAnimationFrame(raf1); cancelAnimationFrame(raf2);
      clearTimeout(t); clearTimeout(t2); clearTimeout(t3);
    };
  }, [view, orgCompany, orgMode, orgBU, orgZoom, emps]);

  var emp = emps.find(function (e) { return e.id === selId; }) || null;

  /* ═══ ADVANCED FILTER + SORT ═══ */
  var allDepts=[],allLvs=[],allBloods=[],allMbtis=[],allEts=[],allMs=[],allSex=[],allTrains=[],allGrades=[],allDiscs=[],allLocs=[],allPos2=[];
  var MONTHS=["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
  emps.forEach(function(e) {
    if (e.dept && allDepts.indexOf(e.dept)===-1) allDepts.push(e.dept);
    if (e.lv && allLvs.indexOf(e.lv)===-1) allLvs.push(e.lv);
    if (e.blood && allBloods.indexOf(e.blood)===-1) allBloods.push(e.blood);
    if (e.mbti && allMbtis.indexOf(e.mbti)===-1) allMbtis.push(e.mbti);
    if (e.et && allEts.indexOf(e.et)===-1) allEts.push(e.et);
    if (e.ms && allMs.indexOf(e.ms)===-1) allMs.push(e.ms);
    if (e.sex && allSex.indexOf(e.sex)===-1) allSex.push(e.sex);
    if (e.disc && allDiscs.indexOf(e.disc)===-1) allDiscs.push(e.disc);
    if (e.loc && allLocs.indexOf(e.loc)===-1) allLocs.push(e.loc);
    if (e.pos && allPos2.indexOf(e.pos)===-1) allPos2.push(e.pos);
    (e.trn||[]).forEach(function(t){if(t.nm&&allTrains.indexOf(t.nm)===-1)allTrains.push(t.nm);});
    var latestGrade = getGrade(e.tk);
    if (latestGrade && allGrades.indexOf(latestGrade)===-1) allGrades.push(latestGrade);
  });
  allDepts.sort(function(a,b){return a.localeCompare(b,"th");});
  allLvs.sort(function(a,b){
    var ak = lvKey(a), bk = lvKey(b);
    if (ak[0] !== bk[0]) return ak[0] - bk[0];
    return ak[1] - bk[1];
  });
  allBloods.sort(); allMbtis.sort(); allTrains.sort(function(a,b){return a.localeCompare(b,"th");}); allGrades.sort(); allDiscs.sort(); allLocs.sort(function(a,b){return a.localeCompare(b,"th");}); allPos2.sort(function(a,b){return a.localeCompare(b,"th");});

  var filtered = emps.filter(function (e) {
    var s = search.toLowerCase();
    var matchSearch = !s || (e.name||"").toLowerCase().includes(s) || (e.nameEn||"").toLowerCase().includes(s) || (e.nick||"").toLowerCase().includes(s) || (e.ec||"").toLowerCase().includes(s) || (e.dept||"").toLowerCase().includes(s) || (e.pos||"").toLowerCase().includes(s);
    function inArr(arr, v){ return !arr || arr.length === 0 || arr.indexOf(v || "") >= 0; }
    var matchDept    = inArr(filterDept,  e.dept);
    var matchLv      = inArr(filterLv,    e.lv);
    var matchBlood   = inArr(fBlood,      e.blood);
    var matchMbti    = inArr(fMbti,       e.mbti);
    var matchEt      = inArr(fEmpType,    e.et);
    var matchMs      = inArr(fMarital,    e.ms);
    var matchSex     = inArr(fSex,        e.sex);
    var matchDisc    = inArr(fDisc,       e.disc);
    var matchLoc     = inArr(fLoc,        e.loc);
    var matchPos     = inArr(fPos,        e.pos);
    var matchCompany = inArr(fCompany,    e.company);
    // BU filter — match if employee has ANY of the selected BUs in their allocations
    var matchBU = true;
    if (fBU && fBU.length > 0) {
      var empBUs = (e.buAllocations || []).map(function(a){ return a.bu; });
      matchBU = fBU.some(function(b){ return empBUs.indexOf(b) >= 0; });
    }
    var matchGroup = inArr(fGroup, e.group);
    var matchBM = true;
    if (fBirthM && fBirthM.length > 0) {
      if (!e.dob) matchBM = false;
      else {
        var bmDate = new Date(e.dob);
        matchBM = !isNaN(bmDate.getTime()) && fBirthM.indexOf(String(bmDate.getMonth()+1)) >= 0;
      }
    }
    var matchBD = true;
    if (fBirthDay === "today") { var today = new Date(); var bd = e.dob ? new Date(e.dob) : null; matchBD = bd && !isNaN(bd.getTime()) && bd.getDate()===today.getDate() && bd.getMonth()===today.getMonth(); }
    else if (fBirthDay === "thisWeek") { var now2 = new Date(); var bd2 = e.dob ? new Date(e.dob) : null; if (bd2 && !isNaN(bd2.getTime())) { var diff = 0; for (var d=0;d<7;d++) { var chk = new Date(now2); chk.setDate(chk.getDate()+d); if (chk.getDate()===bd2.getDate()&&chk.getMonth()===bd2.getMonth()){diff=1;break;} } matchBD=diff===1; } else matchBD=false; }
    else if (fBirthDay === "thisMonth") { var now3 = new Date(); var bd3 = e.dob ? new Date(e.dob) : null; matchBD = bd3 && !isNaN(bd3.getTime()) && bd3.getMonth()===now3.getMonth(); }
    var matchTrain = true;
    if (fTrain && fTrain.length > 0) {
      matchTrain = (e.trn||[]).some(function(t){ return fTrain.indexOf(t.nm) >= 0; });
    }
    var matchGrade = true;
    if (fGrade && fGrade.length > 0) { matchGrade = fGrade.indexOf(getGrade(e.tk)) >= 0; }
    var matchGap = true;
    if (fGap === "hasGap") { var g1=0; (e.hs||[]).forEach(function(s){if(s.lv<s.rq)g1++;}); (e.ss||[]).forEach(function(s){if(s.lv<s.rq)g1++;}); matchGap = g1>0; }
    else if (fGap === "noGap") { var g2=0; (e.hs||[]).forEach(function(s){if(s.lv<s.rq)g2++;}); (e.ss||[]).forEach(function(s){if(s.lv<s.rq)g2++;}); matchGap = g2===0; }
    var isResigned = !!(e.resign && e.resign.date);
    var matchResign = (viewResign === "all") || (viewResign === "active" && !isResigned) || (viewResign === "resigned" && isResigned);
    return matchSearch&&matchDept&&matchLv&&matchBlood&&matchMbti&&matchEt&&matchMs&&matchSex&&matchBM&&matchBD&&matchTrain&&matchGrade&&matchGap&&matchDisc&&matchLoc&&matchPos&&matchCompany&&matchBU&&matchGroup&&matchResign;
  });
  filtered = sortEmps(filtered, sortBy);
  function hasF(v){ return Array.isArray(v) ? v.length > 0 : !!v; }
  var activeFilters = (hasF(filterDept)?1:0)+(hasF(filterLv)?1:0)+(sortBy!=="default"?1:0)+(hasF(fBlood)?1:0)+(hasF(fMbti)?1:0)+(hasF(fEmpType)?1:0)+(hasF(fMarital)?1:0)+(hasF(fSex)?1:0)+(hasF(fBirthM)?1:0)+(hasF(fBirthDay)?1:0)+(hasF(fTrain)?1:0)+(hasF(fGrade)?1:0)+(hasF(fGap)?1:0)+(hasF(fDisc)?1:0)+(hasF(fLoc)?1:0)+(hasF(fPos)?1:0)+(hasF(fCompany)?1:0)+(hasF(fBU)?1:0)+(hasF(fGroup)?1:0);

  function clearAllFilters(){setSortBy("default");setFilterDept([]);setFilterLv([]);setFBlood([]);setFMbti([]);setFEmpType([]);setFMarital([]);setFSex([]);setFBirthM([]);setFBirthDay("");setFTrain([]);setFGrade([]);setFGap("");setFDisc([]);setFLoc([]);setFPos([]);setFCompany([]);setFBU([]);setFGroup([]);}

  /* ═══ DASHBOARD SUMMARY ═══ */
  function getDashData(){
    var f=filtered; var total=f.length;
    var deptCount={}; f.forEach(function(e){var d=e.dept||"ไม่ระบุ";deptCount[d]=(deptCount[d]||0)+1;});
    var lvCount={}; f.forEach(function(e){var l=e.lv||"ไม่ระบุ";lvCount[l]=(lvCount[l]||0)+1;});
    var sexCount={}; f.forEach(function(e){var s=e.sex||"ไม่ระบุ";sexCount[s]=(sexCount[s]||0)+1;});
    var bloodCount={}; f.forEach(function(e){if(e.blood)bloodCount[e.blood]=(bloodCount[e.blood]||0)+1;});
    var mbtiCount={}; f.forEach(function(e){if(e.mbti)mbtiCount[e.mbti]=(mbtiCount[e.mbti]||0)+1;});
    var avgSal=total?f.reduce(function(s,e){return s+(e.sal||0);},0)/total:0;
    var avgKpi=total?f.reduce(function(s,e){return s+(e.tk||0);},0)/total:0;
    var avgEng=total?f.reduce(function(s,e){return s+(e.egs||0);},0)/total:0;
    var totalGap=0; f.forEach(function(e){(e.hs||[]).forEach(function(s){if(s.lv<s.rq)totalGap++;});(e.ss||[]).forEach(function(s){if(s.lv<s.rq)totalGap++;});});
    var trainCount=0; f.forEach(function(e){trainCount+=(e.trn||[]).length;});
    var gradeCount={}; f.forEach(function(e){var g=getGrade(e.tk);if(g&&g!=="F")gradeCount[g]=(gradeCount[g]||0)+1;});
    var promoCount=0; f.forEach(function(e){promoCount+=(e.promo||[]).length;});
    var incAvgSum=0;var incAvgCnt=0; f.forEach(function(e){var items2=(e.inc||[]);if(items2.length>0){var gS2=0;var gC2=0;items2.forEach(function(it){for(var mi=1;mi<=12;mi++){var v=Number(it["m"+mi])||0;if(v>0){gS2+=v;gC2++;}}});if(gC2>0){incAvgSum+=gS2/gC2;incAvgCnt++;}}});
    var avgInc=incAvgCnt>0?incAvgSum/incAvgCnt:0;
    var bdayThisMonth=[]; var thisM=new Date().getMonth(); f.forEach(function(e){if(e.dob){var d=new Date(e.dob);if(d.getMonth()===thisM)bdayThisMonth.push({name:e.nick||e.name,day:d.getDate()});}});
    bdayThisMonth.sort(function(a,b){return a.day-b.day;});
    return {total:total,deptCount:deptCount,lvCount:lvCount,sexCount:sexCount,bloodCount:bloodCount,mbtiCount:mbtiCount,avgSal:avgSal,avgKpi:avgKpi,avgEng:avgEng,totalGap:totalGap,trainCount:trainCount,bdayThisMonth:bdayThisMonth,gradeCount:gradeCount,promoCount:promoCount,avgInc:avgInc};
  }

  // ─── Helpers ───
  function upd(f, v) {
    if (!emp) return; var old = emp[f];
    setEmps(function (p) { return p.map(function (e) { if (e.id !== selId) return e; var n = {}; n[f] = v; return Object.assign({}, e, n); }); });
    if (f === "pic") { setHist(function (p) { return [{ id: uid(), t: thNow(), who: emp.name || emp.ec, f: "รูปโปรไฟล์", fr: old ? "มีรูป" : "ไม่มี", to: "อัพโหลดรูปใหม่" }].concat(p).slice(0, 200); }); }
    else if (typeof v !== "object" && String(old || "") !== String(v || "")) { setHist(function (p) { return [{ id: uid(), t: thNow(), who: emp.name || emp.ec, f: f, fr: String(old || ""), to: String(v || "") }].concat(p).slice(0, 200); }); }
  }
  function updA(f, iid, k, v) {
    if (!emp) return; var arr = (emp[f] || []).slice(); var idx = -1;
    for (var i = 0; i < arr.length; i++) { if (arr[i].id === iid) { idx = i; break; } }
    if (idx < 0) return; var old = arr[idx][k]; var n = {}; n[k] = v; arr[idx] = Object.assign({}, arr[idx], n);
    upd(f, arr);
    if (String(old || "") !== String(v || "")) { setHist(function (p) { return [{ id: uid(), t: thNow(), who: emp.name || emp.ec, f: f + "." + k, fr: String(old || ""), to: String(v || "") }].concat(p).slice(0, 200); }); }
  }
  function addA(f, item) {
    if (!emp) return; var ni = Object.assign({ id: uid() }, item);
    setEmps(function (p) { return p.map(function (e) { if (e.id !== selId) return e; var n = {}; n[f] = (e[f] || []).concat([ni]); return Object.assign({}, e, n); }); });
    setHist(function (p) { return [{ id: uid(), t: thNow(), who: emp.name || emp.ec, f: f, fr: "", to: "เพิ่มรายการ" }].concat(p).slice(0, 200); });
  }
  function rmA(f, iid) {
    if (!emp) return;
    setEmps(function (p) { return p.map(function (e) { if (e.id !== selId) return e; var n = {}; n[f] = (e[f] || []).filter(function (x) { return x.id !== iid; }); return Object.assign({}, e, n); }); });
    setHist(function (p) { return [{ id: uid(), t: thNow(), who: emp.name || emp.ec, f: f, fr: "", to: "ลบรายการ" }].concat(p).slice(0, 200); });
  }
  function addEmp() {
    var nid = uid(); var code = "SYN-" + String(emps.length + 1).padStart(3, "0");
    var blank = { id: nid, ec: code, name: "พนักงานใหม่", nameEn: "", nick: "", pic: "", sex: "", idc: "", dob: "", zodiac: "", blood: "", dept: "", pos: "", lv: "PG 3", loc: "Head Office", et: "ประจำ", sd: "", p60: "", p119: "", addr1: "", addr2: "", ph: "", em: "", line: "", ms: "โสด", rel: "", ssh: "", shirt: "M", car: "", alg: "", sp: "", spp: "", ch: 0, ecn: "", ecr: "", ecp: "", fa: "", mo: "", edu: [], exp: [], cert: [], lang: [], mbti: "", disc: "", hs: [], ss: [], cs: [5,5,5,5,5,5,5,5,5,5], trn: [], trm: [], sal: 0, salH: [], pa: 0, dil: 0, ot: 0, bon: [], pvd: 5, bk: "", ba: "", ins: "", ssn: "", ck: 0, ik: 0, tk: 0, kH: [], cp: [], er: [], egs: 0, egH: [], act: [], promo: [], inc: [], leaves: [], lvBal: {sick:30,personal:6,vacation:6,maternity:90,ordain:15,military:60,other:0}, timeRec: [], docReq: [], otReq: [], offsite: [], shifts: [], resign: null, licenses: [], payslips: [], payInfo: {taxId:"",ssNo:"",pvdPct:5,dependents:0,bankAcc:"",bankCode:"014 ไทยพาณิชย์",bankBranch:"0001"}, surveys: [], onboard: null, pendingChanges: [], files: [], benefits: [], buAllocations: [], group: "", recruitmentStartDate: "", hireCost: 0, hireSource: "" };
    setEmps(function (p) { return p.concat([blank]); }); setSelId(nid); setTab("info");
  }
  function rmEmp(eid) {
    if (!confirm("ลบพนักงานนี้?")) return;
    setEmps(function (p) { return p.filter(function (e) { return e.id !== eid; }); });
    if (selId === eid) { var rest = emps.filter(function (e) { return e.id !== eid; }); setSelId(rest.length > 0 ? rest[0].id : null); }
    if (SUPABASE_ACTIVE) { sbDeleteEmployee(eid).catch(function(err){ console.warn("delete failed:", err); }); }
  }

  var _si = useState(null); var importStatus = _si[0]; var setImportStatus = _si[1];
  var importRef = useRef(null);
  var ezyAttRef = useRef(null);
  var ezyLvRef = useRef(null);
  var surveyImpRef = useRef(null);
  var _svP = useState(null); var surveyPreview = _svP[0]; var setSurveyPreview = _svP[1]; // import preview state

  // ── Survey Import Handler (Forms/Excel auto-import — 360° aware) ──
  function handleSurveyImport(evt) {
    var file = evt.target.files && evt.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(ev) {
      try {
        var data = new Uint8Array(ev.target.result);
        var wb = XLSX.read(data, { type: "array", cellDates: true });
        var ws = wb.Sheets[wb.SheetNames[0]];
        var rows = XLSX.utils.sheet_to_json(ws, { defval: "", raw: false });
        if (!rows.length) { alert(lang === "en" ? "Empty file" : "ไฟล์ว่าง"); evt.target.value = ""; return; }

        var headers = Object.keys(rows[0]);
        var emailCol = headers.find(function(h){ return /email|อีเมล|e-mail|mail/i.test(h); });
        var assessorCol = headers.find(function(h){ return /ผู้ประเมิน|assessor/i.test(h) && !/ถูกประเมิน|being assessed/i.test(h); });
        var assessedCol = headers.find(function(h){ return /ถูกประเมิน|being assessed|ratee/i.test(h); });
        var cycleCol = headers.find(function(h){ return /รอบ|cycle/i.test(h); });
        var yearsCol = headers.find(function(h){ return /ระยะเวลา|age of|years|ทำงาน.*บริษัท/i.test(h); });
        var deptCol = headers.find(function(h){ return /^(ฝ่าย|section|department|แผนก)/i.test(h); });
        var nameCol = headers.find(function(h){ return /^(name|ชื่อ|full name|respondent|ผู้ตอบ)$/i.test(h) && h !== assessorCol && h !== assessedCol; });

        var is360 = !!(assessedCol && assessorCol);

        var skipCol = function(h){
          if (h === emailCol || h === assessorCol || h === assessedCol || h === cycleCol || h === yearsCol || h === deptCol || h === nameCol) return true;
          return /^(id|start time|completion time|last modified)$/i.test(h);
        };
        // ── ระบุข้อคำถาม (ลำดับเลข เช่น "1", "2", "Q3", "ข้อ 5") ──
        var isQuestionLabel = function(h){
          var s = String(h || "").trim();
          if (!s) return false;
          if (/^\d+$/.test(s)) { var n = Number(s); return n >= 1 && n <= 100; }
          if (/^[Qq]\.?\s*\d+$/.test(s)) return true;
          if (/^(question|ข้อที่|ข้อ)\s*\d+/i.test(s)) return true;
          return false;
        };
        // ตรวจจับ column สรุป (Total, %, average, รวม) → ไม่ใช่คำถาม
        var isAggregate = function(h){
          var s = String(h || "").toLowerCase();
          if (!s) return false;
          if (/^(total|sum|average|mean|grand total|max)\b/i.test(s)) return true;
          if (/รวม|ความพึงพอใจต่อคน|ความพึงพอใจต่อข้อ|คะแนนรวม|คะแนนเฉลี่ย|ค่าเฉลี่ย/.test(s)) return true;
          if (/%|percent|pct/i.test(s)) return true;
          return false;
        };
        // ตรวจจับ column ความเห็น/หมายเหตุ
        var isCommentHeader = function(h){
          var s = String(h || "").toLowerCase();
          return /comment|note|remark|suggest|opinion|ข้อเสนอแนะ|ความเห็น|หมายเหตุ|คำแนะนำ|feedback/i.test(s);
        };

        // ── Content-first classifier ──
        // ความเชื่อ: ดู "เนื้อหาในคอลัมน์" ก่อน "หัวคอลัมน์" เสมอ
        //   - คอลัมน์มีตัวเลข 0-50 ทั้งหมด → score (ไม่ว่า header จะเขียนว่าอะไร)
        //   - คอลัมน์มีตัวเลขใหญ่ (>50) → aggregate
        //   - คอลัมน์เป็นข้อความ → comment
        // ใช้ keyword regex เฉพาะตอน fallback (เช่น header ไม่มีค่า/ค่าผสม)
        var classifyByContent = function(h){
          var samples = [];
          for (var i = 0; i < rows.length; i++) {
            var v = rows[i][h]; if (v !== "" && v !== null && v !== undefined) samples.push(v);
          }
          if (!samples.length) return "empty";
          var numericCount = samples.filter(function(v){ return !isNaN(Number(v)) && String(v).trim() !== ""; }).length;
          var ratio = numericCount / samples.length;
          if (ratio >= 0.7) {
            var maxVal = 0;
            samples.forEach(function(v){ var n = Number(v); if (!isNaN(n) && n > maxVal) maxVal = n; });
            if (maxVal > 50) return "aggregate";
            return "score";
          }
          return "text";
        };

        var scoreCols = []; var commentCols = []; var skippedAggregate = [];
        headers.forEach(function(h){
          if (skipCol(h)) return;
          // 1) Q-label ที่เป็นเลขล้วน ("1", "Q3", "ข้อ 5") → score เสมอ
          if (isQuestionLabel(h)) { scoreCols.push(h); return; }
          // 2) ดูเนื้อหาในคอลัมน์เป็นหลัก (override header keywords)
          var byContent = classifyByContent(h);
          if (byContent === "empty") return;
          if (byContent === "score")     { scoreCols.push(h); return; }
          if (byContent === "aggregate") { skippedAggregate.push(h); return; }
          // byContent === "text" → คอลัมน์ข้อความ
          // 3) ใช้ header keyword เพื่อตัด aggregate ที่มาในรูป "Total, Sum, รวม, %"
          if (isAggregate(h))     { skippedAggregate.push(h); return; }
          // ที่เหลือถือเป็น comment (รวม "ข้อเสนอแนะ"/"คำแนะนำ"/ข้อความเปล่าๆ)
          commentCols.push(h);
        });

        // ── 360 mode: group by assessed person ──
        var preview;
        if (is360) {
          var groupsMap = {};
          rows.forEach(function(row, idx){
            var who = String(row[assessedCol] || "").trim();
            if (!who) return;
            if (!groupsMap[who]) groupsMap[who] = [];
            groupsMap[who].push({ row: idx + 2, data: row });
          });

          // คืน array ของ candidate ทุกคนที่ match (เผื่อมี nickname ซ้ำ)
          function findCandidates(name) {
            if (!name) return [];
            var nm = String(name).trim().toLowerCase();
            var hits = {};
            // Tier 1: exact nick match
            emps.forEach(function(e){ if ((e.nick || "").trim().toLowerCase() === nm) hits[e.id] = { emp: e, tier: 1 }; });
            // Tier 2: English first name match
            emps.forEach(function(e){
              var en = (e.nameEn || "").replace(/^(Mr\.?|Mrs\.?|Ms\.?|Miss|Dr\.?|Prof\.?)\s+/i, "").trim().toLowerCase();
              if (!en) return;
              var first = en.split(/\s+/)[0];
              if ((en === nm || first === nm) && !hits[e.id]) hits[e.id] = { emp: e, tier: 2 };
            });
            // Tier 3: substring match (broader, but lowest priority)
            emps.forEach(function(e){
              if (hits[e.id]) return;
              var n1 = String(e.name || "").trim().toLowerCase();
              var n2 = String(e.nameEn || "").trim().toLowerCase();
              if (n1.indexOf(nm) >= 0 || n2.indexOf(nm) >= 0 || (nm.length > 1 && (nm.indexOf(n1.replace(/^(น\.ส\.|นาย|นาง|นางสาว|ว่าที่.*?\.)/, "").trim()) >= 0))) {
                hits[e.id] = { emp: e, tier: 3 };
              }
            });
            // Sort: lower tier first
            var arr = Object.keys(hits).map(function(k){ return hits[k]; });
            arr.sort(function(a, b){ return a.tier - b.tier; });
            return arr.map(function(x){ return x.emp; });
          }

          var matchedG = []; var unmatchedG = [];
          Object.keys(groupsMap).forEach(function(who){
            var cands = findCandidates(who);
            if (cands.length > 0) {
              matchedG.push({
                assessed: who,
                candidates: cands,           // ผู้สมัครทั้งหมด
                emp: cands[0],                // default = best match
                ambiguous: cands.length > 1,  // มีหลายคน → ผู้ใช้ต้องเลือก
                feedbacks: groupsMap[who],
              });
            } else {
              unmatchedG.push({ assessed: who, count: groupsMap[who].length, sample: groupsMap[who][0].data });
            }
          });

          var firstCycle = "";
          if (cycleCol && rows[0]) firstCycle = String(rows[0][cycleCol] || "");

          // ── Enrich question descriptions ──
          // ถ้า scoreCols เป็นตัวเลขล้วน + จำนวน 18 → ใช้ Synergy 360 standard descriptions
          var allNumeric = scoreCols.length > 0 && scoreCols.every(function(c){ return /^\d+$/.test(String(c).trim()); });
          var enrichedQuestions = scoreCols.slice();
          var questionMeta = scoreCols.map(function(c){ return { num: c, label: c, full: c }; });
          if (allNumeric && scoreCols.length === 18) {
            enrichedQuestions = scoreCols.map(function(c){
              var idx = Number(c) - 1;
              var q = SYNERGY_360_QUESTIONS[idx];
              return q ? (q.k ? q.k + " - " + q.t + ": " + q.d : q.t + ": " + q.d) : c;
            });
            questionMeta = scoreCols.map(function(c){
              var idx = Number(c) - 1;
              var q = SYNERGY_360_QUESTIONS[idx];
              return q ? { num: c, label: q.k ? q.k + " - " + q.t : q.t, full: q.d, key: q.k, title: q.t } : { num: c, label: c, full: c };
            });
          }

          preview = {
            mode: "360",
            fileName: file.name, totalRows: rows.length,
            headers: headers, assessorCol: assessorCol, assessedCol: assessedCol,
            yearsCol: yearsCol, deptCol: deptCol, cycleCol: cycleCol,
            scoreCols: scoreCols, commentCols: commentCols,
            skippedAggregate: skippedAggregate,
            questionDescriptions: enrichedQuestions,
            questionMeta: questionMeta,
            isStandard360: allNumeric && scoreCols.length === 18,
            matched: matchedG, unmatched: unmatchedG,
            surveyName: file.name.replace(/\.(xlsx|xls|csv)$/i, "").slice(0, 60),
            surveyType: "360",
            surveyDate: new Date().toISOString().slice(0, 10),
            cycle: firstCycle,
          };
        } else {
          // ── Generic / Engagement mode (per-row = per-respondent) ──
          // helper: หา candidates by assessor name (เผื่อชื่อซ้ำ)
          function findCandidatesGen(name) {
            if (!name) return [];
            var nm = String(name).trim().toLowerCase();
            var hits = {};
            emps.forEach(function(e){ if ((e.nick || "").trim().toLowerCase() === nm) hits[e.id] = { emp: e, tier: 1 }; });
            emps.forEach(function(e){
              if (hits[e.id]) return;
              var n1 = String(e.name || "").trim().toLowerCase().replace(/^(น\.ส\.|นาย|นาง|นางสาว|ว่าที่.*?\.)/, "").trim();
              var n2 = String(e.nameEn || "").trim().toLowerCase().replace(/^(mr\.?|mrs\.?|ms\.?|miss|dr\.?|prof\.?)\s+/i, "").trim();
              if (n1 === nm || n2 === nm) hits[e.id] = { emp: e, tier: 1 };
              else if (n1.indexOf(nm) >= 0 || nm.indexOf(n1) >= 0 || n2.indexOf(nm) >= 0 || (n2 && nm.indexOf(n2) >= 0)) hits[e.id] = { emp: e, tier: 2 };
            });
            var arr = Object.keys(hits).map(function(k){ return hits[k]; });
            arr.sort(function(a, b){ return a.tier - b.tier; });
            return arr.map(function(x){ return x.emp; });
          }
          var matched = []; var unmatched = [];
          var matchedByAssessor = 0;
          rows.forEach(function(row, idx) {
            var em = emailCol ? String(row[emailCol] || "").trim().toLowerCase() : "";
            var nm = nameCol ? String(row[nameCol] || "").trim() : "";
            var asr = assessorCol ? String(row[assessorCol] || "").trim() : "";
            var emp = null; var cands = [];
            // Tier 1: real email (skip "anonymous")
            if (em && em !== "anonymous" && em.indexOf("@") > 0) {
              emp = emps.find(function(e){ return (e.em || "").toLowerCase() === em || (e.email || "").toLowerCase() === em; });
              if (emp) cands = [emp];
            }
            // Tier 2: name col
            if (!emp && nm) {
              cands = findCandidatesGen(nm); if (cands.length) emp = cands[0];
            }
            // Tier 3: assessor name (สำคัญสำหรับ engagement survey ที่ email = anonymous)
            if (!emp && asr) {
              cands = findCandidatesGen(asr); if (cands.length) { emp = cands[0]; matchedByAssessor++; }
            }
            if (emp) matched.push({ row: idx + 2, emp: emp, data: row, candidates: cands, ambiguous: cands.length > 1, srcName: asr || nm || em });
            else unmatched.push({ row: idx + 2, name: asr || nm || em || "(no identifier)", data: row });
          });
          // Determine survey type — engagement if has many score cols + uses assessorCol matching
          var detectedType = "engagement";
          var isEngagement = (assessorCol && !assessedCol && scoreCols.length >= 5);
          preview = {
            mode: "generic",
            isEngagement: isEngagement,
            fileName: file.name, totalRows: rows.length,
            headers: headers, emailCol: emailCol, nameCol: nameCol, assessorCol: assessorCol, yearsCol: yearsCol, deptCol: deptCol, cycleCol: cycleCol,
            scoreCols: scoreCols, commentCols: commentCols,
            skippedAggregate: skippedAggregate,
            matched: matched, unmatched: unmatched,
            matchedByAssessor: matchedByAssessor,
            surveyName: file.name.replace(/\.(xlsx|xls|csv)$/i, "").slice(0, 60),
            surveyType: detectedType,
            surveyDate: new Date().toISOString().slice(0, 10),
          };
        }
        setSurveyPreview(preview);
      } catch (err) {
        alert((lang === "en" ? "Error reading file: " : "อ่านไฟล์ไม่สำเร็จ: ") + (err.message || err));
        console.error(err);
      }
      evt.target.value = "";
    };
    reader.readAsArrayBuffer(file);
  }

  function applySurveyImport() {
    if (!surveyPreview) return;
    var sp = surveyPreview;
    if (sp.mode === "360") {
      // Build per-employee feedback list (handles split mode)
      var perEmpFB = {}; // empId → [feedback]
      function buildFB(fb) {
        var scores = sp.scoreCols.map(function(c){ return Number(fb.data[c]) || 0; });
        var sum = scores.reduce(function(s,x){ return s+x; }, 0);
        var max = sp.scoreCols.length * 10;
        var pct = max ? Math.round(sum / max * 1000) / 10 : 0;
        var suggestion = "";
        sp.commentCols.forEach(function(c){ var v = fb.data[c]; if (v && String(v).trim() && String(v).trim() !== "-") suggestion += (suggestion ? " | " : "") + String(v); });
        return {
          assessor: sp.assessorCol ? String(fb.data[sp.assessorCol] || "") : "",
          years: sp.yearsCol ? String(fb.data[sp.yearsCol] || "") : "",
          dept: sp.deptCol ? String(fb.data[sp.deptCol] || "") : "",
          scores: scores, sum: sum, pct: pct,
          suggestion: suggestion,
        };
      }
      sp.matched.forEach(function(m){
        if (m.splitMode && m.feedbackAssignments) {
          // Split mode: distribute feedbacks per assignment
          m.feedbacks.forEach(function(fb, fi){
            var aid = m.feedbackAssignments[fi];
            if (aid === "__skip__") return;
            if (!perEmpFB[aid]) perEmpFB[aid] = [];
            perEmpFB[aid].push(buildFB(fb));
          });
        } else {
          // Normal mode: all feedbacks go to selected emp
          if (!perEmpFB[m.emp.id]) perEmpFB[m.emp.id] = [];
          m.feedbacks.forEach(function(fb){ perEmpFB[m.emp.id].push(buildFB(fb)); });
        }
      });

      var imported = 0;
      setEmps(function(prev){
        return prev.map(function(e){
          var feedback = perEmpFB[e.id];
          if (!feedback || feedback.length === 0) return e;
          imported++;
          var totalSum = feedback.reduce(function(s,x){ return s + x.sum; }, 0);
          var totalMax = feedback.length * sp.scoreCols.length * 10;
          var overallPct = totalMax ? Math.round(totalSum / totalMax * 1000) / 10 : 0;
          var avgPerQ = sp.scoreCols.map(function(_, qi){
            var s = feedback.reduce(function(a, fb){ return a + fb.scores[qi]; }, 0);
            return feedback.length ? Math.round(s / feedback.length * 100) / 100 : 0;
          });
          var rec = {
            id: uid(), nm: sp.surveyName, tp: sp.surveyType, dt: sp.surveyDate,
            cycle: sp.cycle || "",
            st: "completed",
            score: Math.round(overallPct / 10 * 10) / 10,
            satisfactionPct: overallPct,
            assessorCount: feedback.length,
            questions: sp.questionDescriptions || sp.scoreCols.slice(),  // ใช้คำอธิบายเต็ม ถ้ามี
            questionMeta: sp.questionMeta || null,
            isStandard360: !!sp.isStandard360,
            avgPerQ: avgPerQ,
            feedback: feedback,
            answers: avgPerQ.map(function(a, i){ return { q: (sp.questionDescriptions || sp.scoreCols)[i], a: a }; }),
            source: "Microsoft Forms 360 Import",
          };
          return Object.assign({}, e, { surveys: (e.surveys || []).concat([rec]) });
        });
      });
      var totalEmps = Object.keys(perEmpFB).length;
      alert((lang === "en" ? "✓ Imported 360° survey to " : "✓ Import 360° Survey ให้ ") + totalEmps + (lang === "en" ? " employees" : " คน") + (sp.unmatched.length ? (lang === "en" ? " (skipped " + sp.unmatched.length + " unmatched)" : " (ข้าม " + sp.unmatched.length + " คนที่ไม่พบ)") : ""));
    } else {
      // ── Company-level Survey (Engagement/Pulse/Generic) → save to companySurveys, NOT emp.surveys ──
      function buildFbRow(d, emp, fallbackName) {
        var scores = sp.scoreCols.map(function(c){ return Number(d[c]) || 0; });
        var sum = scores.reduce(function(s,x){ return s+x; }, 0);
        var max = sp.scoreCols.length * 10;
        var pct = max ? Math.round(sum / max * 1000) / 10 : 0;
        // Save comments per-column (preserve question context for theme analysis)
        var comments = {};
        var concatSuggestion = "";
        sp.commentCols.forEach(function(c){
          var v = d[c]; if (v && String(v).trim() && String(v).trim() !== "-") {
            comments[c] = String(v).trim();
            concatSuggestion += (concatSuggestion ? " | " : "") + String(v).trim();
          }
        });
        return {
          assessor: sp.assessorCol ? String(d[sp.assessorCol] || "") : (fallbackName || ""),
          years: sp.yearsCol ? String(d[sp.yearsCol] || "") : "",
          dept: sp.deptCol ? String(d[sp.deptCol] || "") : (emp ? emp.dept : ""),
          empId: emp ? emp.id : null,
          scores: scores, sum: sum, pct: pct,
          suggestion: concatSuggestion,    // backward compat (concat string)
          comments: comments,                // NEW: per-column for theme analysis
        };
      }
      var allFb = sp.matched.map(function(m){ return buildFbRow(m.data, m.emp, null); });
      sp.unmatched.forEach(function(u){ allFb.push(buildFbRow(u.data, null, u.name || "Anonymous")); });
      var totalSum = allFb.reduce(function(s,x){ return s + x.sum; }, 0);
      var totalMax = allFb.length * sp.scoreCols.length * 10;
      var overallPct = totalMax ? Math.round(totalSum / totalMax * 1000) / 10 : 0;
      var avgPerQ = sp.scoreCols.map(function(_, qi){
        var s = allFb.reduce(function(a, fb){ return a + fb.scores[qi]; }, 0);
        return allFb.length ? Math.round(s / allFb.length * 100) / 100 : 0;
      });
      // first cycle from first row
      var firstCycle = "";
      if (sp.cycleCol && sp.matched.length > 0) firstCycle = String(sp.matched[0].data[sp.cycleCol] || "");
      else if (sp.cycleCol && sp.unmatched.length > 0) firstCycle = String(sp.unmatched[0].data[sp.cycleCol] || "");

      var campaign = {
        id: uid(),
        name: sp.surveyName,
        type: sp.surveyType,
        date: sp.surveyDate,
        cycle: firstCycle,
        importedAt: new Date().toISOString(),
        source: sp.isEngagement ? "Microsoft Forms Engagement Import" : "Microsoft Forms/Excel Import",
        questions: sp.questionDescriptions || sp.scoreCols.slice(),
        questionMeta: sp.questionMeta || null,
        scoreCols: sp.scoreCols.slice(),
        commentCols: sp.commentCols.slice(),
        assessorCol: sp.assessorCol,
        yearsCol: sp.yearsCol,
        deptCol: sp.deptCol,
        cycleCol: sp.cycleCol,
        respondents: allFb.length,
        matched: sp.matched.length,
        unmatched: sp.unmatched.length,
        satisfactionPct: overallPct,
        avgPerQ: avgPerQ,
        feedback: allFb,
      };
      setCompanySurveys(function(prev){ return [campaign].concat(prev); });
      alert((lang === "en" ? "✓ Saved company survey campaign with " : "✓ บันทึก Survey Campaign ใหม่ ") + allFb.length + (lang === "en" ? " responses (matched: " + sp.matched.length + ", anonymous: " + sp.unmatched.length + ")\n→ Go to 📊 Survey tab to see analytics" : " คำตอบ (จับคู่: " + sp.matched.length + ", anonymous: " + sp.unmatched.length + ")\n→ ไปที่ tab 📊 Survey เพื่อดู analytics"));
    }
    setSurveyPreview(null);
  }

  function handleEzyAttendance(evt) {
    var file = evt.target.files && evt.target.files[0];
    if (!file) return;
    setImportStatus("กำลังอ่านไฟล์ Attendance...");
    var reader = new FileReader();
    reader.onload = function(e) {
      try {
        var rows;
        var isCsv = /\.csv$/i.test(file.name);
        if (isCsv) {
          // Parse CSV - keep datetime strings as-is (don't let xlsx parse them as Date)
          var text = new TextDecoder("utf-8").decode(new Uint8Array(e.target.result));
          var wb = XLSX.read(text, { type: "string", cellDates: false, raw: true });
          rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
        } else {
          var data = new Uint8Array(e.target.result);
          var wb2 = XLSX.read(data, { type: "array", cellDates: true });
          rows = XLSX.utils.sheet_to_json(wb2.Sheets[wb2.SheetNames[0]], { defval: "" });
        }
        var r = importAttendanceSheet(rows, emps);
        setEmps(r.emps);
        var msg = "✓ Import: " + r.count + " วัน" + (r.skipped ? " (ข้าม " + r.skipped + ")" : "");
        if (r.unmatched && r.unmatched.length > 0) {
          msg += " | ⚠ " + r.unmatched.length + " รหัสไม่พบในระบบ: " + r.unmatched.slice(0, 5).join(", ") + (r.unmatched.length > 5 ? "..." : "");
          console.warn("Unmatched Emp Codes from EzyHR:", r.unmatched);
        }
        setImportStatus(msg);
        setHist(function(p){ return [{ id: uid(), t: thNow(), who: "ระบบ", f: "Import EzyHR Attendance", fr: file.name, to: r.count + " วัน" }].concat(p).slice(0, 200); });
      } catch (err) {
        setImportStatus("⚠ Error: " + (err.message || err));
        console.error(err);
      }
      setTimeout(function(){ setImportStatus(""); }, 8000);
    };
    reader.readAsArrayBuffer(file);
    evt.target.value = "";
  }
  function handleEzyLeave(evt) {
    var file = evt.target.files && evt.target.files[0];
    if (!file) return;
    setImportStatus("กำลังอ่านไฟล์ Leave...");
    var reader = new FileReader();
    reader.onload = function(e) {
      try {
        var data = new Uint8Array(e.target.result);
        var wb = XLSX.read(data, { type: "array", cellDates: true });
        var rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
        var r = importLeaveSheet(rows, emps);
        setEmps(r.emps);
        setImportStatus("✓ Import Leave: " + r.count + " บันทึก" + (r.skipped ? " (ข้าม " + r.skipped + ")" : ""));
        setHist(function(p){ return [{ id: uid(), t: thNow(), who: "ระบบ", f: "Import EzyHR Leave", fr: "", to: r.count + " บันทึก" }].concat(p).slice(0, 200); });
      } catch (err) {
        setImportStatus("⚠ Error: " + (err.message || err));
        console.error(err);
      }
      setTimeout(function(){ setImportStatus(""); }, 6000);
    };
    reader.readAsArrayBuffer(file);
    evt.target.value = "";
  }

  function handleImport(evt) {
    var file = evt.target.files && evt.target.files[0];
    if (!file) return;
    setImportStatus("กำลังอ่านไฟล์...");
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var data = new Uint8Array(e.target.result);
        var wb = XLSX.read(data, { type: "array", cellDates: true });
        var sheetNames = wb.SheetNames;
        var results = [];

        // Sheet 1: Main employee data (first sheet always)
        var ws1 = wb.Sheets[sheetNames[0]];
        var rows1 = XLSX.utils.sheet_to_json(ws1, { defval: "" });
        var newEmps = []; var skipped = 0; var updated = 0;
        var workingEmps = emps.slice();  // จะปรับปรุงของเดิม + เพิ่มใหม่ในนี้
        for (var ri = 0; ri < rows1.length; ri++) {
          var row = rows1[ri]; var hasData = false;
          var vals = Object.values(row);
          for (var vi = 0; vi < vals.length; vi++) { if (vals[vi] && String(vals[vi]).trim()) { hasData = true; break; } }
          if (!hasData) { skipped++; continue; }
          var emp2 = excelRowToEmp(row);
          var existIdx = -1;
          if (emp2.ec) {
            for (var ei = 0; ei < workingEmps.length; ei++) { if (workingEmps[ei].ec === emp2.ec) { existIdx = ei; break; } }
          }
          if (existIdx >= 0) {
            // Merge: update เฉพาะ field ที่มีค่าใหม่ (ไม่ทับค่าที่มีอยู่ด้วยค่าว่าง)
            var existing = workingEmps[existIdx];
            var merged = Object.assign({}, existing);
            Object.keys(emp2).forEach(function(k){
              if (k === "id") return;  // คง id เดิม
              var v = emp2[k];
              if (v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) return;
              // เฉพาะ array ที่ผู้ใช้ import → override (เช่น hs, ss, trn)
              merged[k] = v;
            });
            workingEmps[existIdx] = merged;
            updated++;
          } else {
            workingEmps.push(emp2);
            newEmps.push(emp2);
          }
        }
        var allEmps = workingEmps;
        results.push("พนักงาน: +" + newEmps.length + " new, " + updated + " updated" + (skipped > 0 ? " (ข้าม " + skipped + ")" : ""));

        // Process other sheets by name matching
        for (var si = 1; si < sheetNames.length; si++) {
          var sn = sheetNames[si].toLowerCase();
          var ws = wb.Sheets[sheetNames[si]];
          var rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
          if (rows.length === 0) continue;
          var cnt = 0;
          if (sn.indexOf("hard") >= 0) { cnt = importSkillSheet(rows, allEmps, "hs"); results.push("Hard Skills: +" + cnt); }
          else if (sn.indexOf("soft") >= 0) { cnt = importSkillSheet(rows, allEmps, "ss"); results.push("Soft Skills: +" + cnt); }
          else if (sn.indexOf("roadmap") >= 0) { cnt = importRoadmapSheet(rows, allEmps); results.push("Roadmap: +" + cnt); }
          else if (sn.indexOf("training") >= 0 || sn.indexOf("อบรม") >= 0) { cnt = importTrainingSheet(rows, allEmps); results.push("Training: +" + cnt); }
          else if (sn.indexOf("ประสบการณ์") >= 0 || sn.indexOf("experience") >= 0 || sn.indexOf("exp") >= 0) { cnt = importExpSheet(rows, allEmps); results.push("Experience: +" + cnt); }
          else if (sn.indexOf("kpi") >= 0) { cnt = importKpiSheet(rows, allEmps); results.push("KPI: +" + cnt); }
          else if (sn.indexOf("career") >= 0) { cnt = importCareerSheet(rows, allEmps); results.push("Career: +" + cnt); }
          else if (sn.indexOf("incentive") >= 0) { cnt = importIncentiveSheet(rows, allEmps); results.push("Incentive: +" + cnt); }
        }

        setEmps(allEmps);
        if (newEmps.length > 0) { setSelId(newEmps[0].id); setTab("info"); }
        var summary = results.join(" | ");
        setHist(function (p) { return [{ id: uid(), t: thNow(), who: "ระบบ", f: "Import Excel", fr: file.name, to: summary }].concat(p).slice(0, 200); });
        setImportStatus("✓ " + summary);
        setTimeout(function () { setImportStatus(null); }, 6000);
      } catch (err) {
        setImportStatus("⚠ อ่านไฟล์ไม่ได้: " + (err.message || "ลองใหม่"));
        setTimeout(function () { setImportStatus(null); }, 5000);
      }
    };
    reader.readAsArrayBuffer(file);
    if (importRef.current) importRef.current.value = "";
  }

  function handleExport() {
    var wb = XLSX.utils.book_new();

    // ═══ Sheet 1: ข้อมูลหลัก (ครบทุกคอลัมน์ตาม Import Template) ═══
    var mainRows = emps.map(function(e) {
      var cAvg2 = e.cs ? e.cs.reduce(function(a,b){return a+b;},0) / e.cs.length : 0;
      return {
        "Emp Code": e.ec,
        "บริษัท": e.company || "",
        "คำนำหน้า": e.title || "",
        "ชื่อ (ไทย)": e.firstName || "",
        "นามสกุล (ไทย)": e.lastName || "",
        "Name&Surname": e.name,
        "Name (EN)": e.nameEn, "Nickname": e.nick,
        "Sex": e.sex, "ID.CARD NO.": e.idc, "Date of Birth": e.dob, "ปีนักกษัตร": e.zodiac, "Blood": e.blood,
        "Department": e.dept, "Position": e.pos, "Level": e.lv, "Location": e.loc, "Start Date": e.sd,
        "Probation 60 Day": e.p60, "Probation 119 Day": e.p119,
        "ที่อยู่ตามบัตรประชาชน": e.addr1, "ที่อยู่ปัจจุบัน": e.addr2,
        "โทรศัพท์": e.ph, "Email": e.em, "LINE": e.line,
        "สถานะสมรส": e.ms, "ศาสนา": e.rel, "รพ.ประกันสังคม": e.ssh,
        "ไซต์เสื้อ": e.shirt, "ยานพาหนะ": e.car, "แพ้อาหาร/โรคประจำตัว": e.alg,
        "คู่สมรส": e.sp, "เบอร์คู่สมรส": e.spp, "บุตร": e.ch,
        "ผู้ติดต่อฉุกเฉิน": e.ecn, "ความสัมพันธ์": e.ecr, "เบอร์ฉุกเฉิน": e.ecp,
        "บิดา": e.fa, "มารดา": e.mo,
        "ระดับการศึกษา": (e.edu && e.edu[0]) ? e.edu[0].lv : "",
        "วุฒิการศึกษา": (e.edu && e.edu[0]) ? e.edu[0].deg : "",
        "คณะ-สาขาวิชา": (e.edu && e.edu[0]) ? e.edu[0].mj : "",
        "สถาบันการศึกษา": (e.edu && e.edu[0]) ? e.edu[0].ins : "",
        "GPA": (e.edu && e.edu[0]) ? e.edu[0].gpa : "",
        "ปีที่จบ": (e.edu && e.edu[0]) ? e.edu[0].yr : "",
        "เงินเดือน (บาท)": e.sal, "ค่าตำแหน่ง": e.pa, "เบี้ยขยัน": e.dil, "OT (ชม./เดือน)": e.ot,
        "Insurance G.": e.ins, "PVD (%)": e.pvd, "ธนาคาร": e.bk, "เลขบัญชี": e.ba, "เลข สปส.": e.ssn,
        "MBTI": e.mbti, "DISC": e.disc,
        "P-Possibility": (e.cs||[])[0]||0, "O-Ownership": (e.cs||[])[1]||0,
        "S-Successor": (e.cs||[])[2]||0, "S-Sincere": (e.cs||[])[3]||0,
        "I-Ideation": (e.cs||[])[4]||0, "B-Be Better": (e.cs||[])[5]||0,
        "L-Learner": (e.cs||[])[6]||0, "E-Empathy": (e.cs||[])[7]||0,
        "Y-Yes we Can": (e.cs||[])[8]||0, "C-Communication": (e.cs||[])[9]||0,
        "POSSIBLE เฉลี่ย": Number(cAvg2.toFixed(1)),
        "KPI Corporate": e.ck, "KPI Individual": e.ik, "KPI Total": e.tk,
        "Engagement Score": e.egs,
        "ประเภทพนักงาน": e.et, "อายุงาน (ปี)": yrsF(e.sd),
      };
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mainRows), "1.ข้อมูลหลัก");

    // ═══ Sheet 2: Hard Skills ═══
    var hsRows = [];
    emps.forEach(function(e) { (e.hs || []).forEach(function(s) { hsRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ชื่อ Skill": s.nm, "ระดับปัจจุบัน (0-5)": s.lv, "Required Level (0-5)": s.rq, "ระดับ (ไทย)": SLV[s.lv] || "", "Gap": Math.max(0, (s.rq||0) - (s.lv||0)), "ผ่าน": s.lv >= s.rq ? "✓" : "✗" }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hsRows), "2.Hard Skills");

    // ═══ Sheet 3: Soft Skills ═══
    var ssRows = [];
    emps.forEach(function(e) { (e.ss || []).forEach(function(s) { ssRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ชื่อ Skill": s.nm, "ระดับปัจจุบัน (0-5)": s.lv, "Required Level (0-5)": s.rq, "ระดับ (ไทย)": SLV[s.lv] || "", "Gap": Math.max(0, (s.rq||0) - (s.lv||0)), "ผ่าน": s.lv >= s.rq ? "✓" : "✗" }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ssRows), "3.Soft Skills");

    // ═══ Sheet 4: Training History ═══
    var trnRows = [];
    emps.forEach(function(e) { (e.trn || []).forEach(function(t) { trnRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "หลักสูตร": t.nm, "วันที่": t.dt, "ชั่วโมง": t.hr, "ประเภท": t.tp, "วิทยากร": t.trn, "ผลประเมิน": t.res }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(trnRows), "4.Training");

    // ═══ Sheet 5: Training Roadmap ═══
    var trmRows = [];
    emps.forEach(function(e) { (e.trm || []).forEach(function(t) { trmRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "หลักสูตร": t.nm, "จำเป็น": t.rq ? "ใช่" : "ไม่", "สถานะ": t.st }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(trmRows), "5.Training Roadmap");

    // ═══ Sheet 6: ประสบการณ์ทำงาน ═══
    var expRows = [];
    emps.forEach(function(e) { (e.exp || []).forEach(function(ex) { expRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "บริษัท": ex.co, "ตำแหน่ง": ex.ps, "จาก (ปี)": ex.fr, "ถึง (ปี)": ex.to, "เงินเดือน": ex.sal, "เหตุผลออก": ex.rsn }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), "6.ประสบการณ์ทำงาน");

    // ═══ Sheet 7: KPI History ═══
    var kpiRows = [];
    emps.forEach(function(e) { (e.kH || []).forEach(function(k) { kpiRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ปี": k.yr, "Score": k.sc, "Grade": k.gr }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiRows), "7.KPI History");

    // ═══ Sheet 8: Career Path ═══
    var cpRows = [];
    emps.forEach(function(e) { (e.cp || []).forEach(function(c) { cpRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ตำแหน่ง": c.ti, "สถานะ": c.st, "ปี": c.yr, "Requirements": c.rq }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cpRows), "8.Career Path");

    // ═══ Sheet 9: Employee Relations ═══
    var erRows = [];
    emps.forEach(function(e) { (e.er || []).forEach(function(r) { erRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "วันที่": r.dt, "ประเภท": r.tp, "รายละเอียด": r.det }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(erRows), "9.Employee Relations");

    // ═══ Sheet 10: Engagement & Activities ═══
    var egRows = [];
    emps.forEach(function(e) {
      (e.egH || []).forEach(function(h) { egRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ประเภท": "Engagement Score", "ปี": h.yr, "คะแนน": h.sc, "รายละเอียด": "" }); });
      (e.act || []).forEach(function(a) { egRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ประเภท": "กิจกรรม", "ปี": "", "คะแนน": "", "รายละเอียด": a.nm }); });
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(egRows), "10.Engagement");

    // ═══ Sheet 11: Salary History ═══
    var salRows = [];
    emps.forEach(function(e) { (e.salH || []).forEach(function(sh) { salRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "เดือน-ปี": sh.dt, "เงินเดือน": sh.amt, "หมายเหตุ": sh.nt }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(salRows), "11.Salary History");

    // ═══ Sheet 12: Bonus ═══
    var bonRows = [];
    emps.forEach(function(e) { (e.bon || []).forEach(function(b) { bonRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ปี": b.yr, "จำนวน (เดือน)": b.mo }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(bonRows), "12.Bonus");

    // ═══ Sheet 13: Languages ═══
    var lnRows = [];
    emps.forEach(function(e) { (e.lang || []).forEach(function(l) { lnRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ภาษา": l.nm, "ระดับ": l.lv, "คะแนนสอบ": l.sc }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lnRows), "13.Languages");

    // ═══ Sheet 14: Certificates ═══
    var ctRows = [];
    emps.forEach(function(e) { (e.cert || []).forEach(function(c) { ctRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ชื่อใบรับรอง": c.nm, "ออกโดย": c.iss, "วันที่ได้": c.dt, "หมดอายุ": c.exp }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ctRows), "14.Certificates");

    // ═══ Sheet 15: Incentive ═══
    var incRows = [];
    emps.forEach(function(e) { (e.inc || []).forEach(function(it) {
      var rowSum=0; var rowCnt=0;
      for(var mi=1;mi<=12;mi++){var v=Number(it["m"+mi])||0;if(v>0){rowSum+=v;rowCnt++;}}
      incRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ปี": it.yr, "หัวข้อ": it.nm, "Jan":it.m1||"","Feb":it.m2||"","Mar":it.m3||"","Apr":it.m4||"","May":it.m5||"","Jun":it.m6||"","Jul":it.m7||"","Aug":it.m8||"","Sep":it.m9||"","Oct":it.m10||"","Nov":it.m11||"","Dec":it.m12||"","Sum":rowSum||"","Average":rowCnt>0?(rowSum/rowCnt).toFixed(1):"" });
    }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incRows), "15.Incentive");

    // ═══ Sheet 16: Leave ═══
    var leaveRows = [];
    emps.forEach(function(e) { (e.leaves || []).forEach(function(lv) { leaveRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ประเภทลา": lv.tp, "จากวันที่": lv.fr, "ถึงวันที่": lv.to, "จำนวนวัน": lv.days, "ช่วงเวลา": lv.period, "เหตุผล": lv.reason, "สถานะ": lv.st, "ผู้อนุมัติ": lv.approver, "วันที่ขอ": lv.dt }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(leaveRows), "16.Leave");

    // ═══ Sheet 17: Time Records ═══
    var timeRows = [];
    emps.forEach(function(e) { (e.timeRec || []).forEach(function(tr) { timeRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "วันที่": tr.dt, "เข้างาน": tr.in1, "ออกงาน": tr.out1, "OT (ชม.)": tr.ot, "สถานะ": tr.status, "หมายเหตุ": tr.note }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(timeRows), "17.TimeRecords");

    // ═══ Sheet 18: Document Requests ═══
    var docRows = [];
    emps.forEach(function(e) { (e.docReq || []).forEach(function(dc) { docRows.push({ "Emp Code": e.ec, "ชื่อพนักงาน": e.name, "ประเภทเอกสาร": dc.tp, "วัตถุประสงค์": dc.purpose, "วันที่ขอ": dc.reqDt, "สถานะ": dc.st, "ผู้อนุมัติ": dc.approver, "หมายเหตุ": dc.note }); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(docRows), "18.Documents");

    // Save
    XLSX.writeFile(wb, "Synergy_Employees_Full_" + new Date().toISOString().slice(0,10) + ".xlsx");
    setHist(function (p) { return [{ id: uid(), t: thNow(), who: "ระบบ", f: "Export Excel", fr: "", to: emps.length + " คน · 18 sheets" }].concat(p).slice(0, 200); });
  }

  /* ═══ SKILL ROW ═══ */
  function SkRow(props) {
    var s = props.s; var fld = props.fld;
    return (<div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
        <span style={{ fontSize: 12, fontWeight: 600 }}>{s.nm}</span>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: SCLR[s.lv] }}>{SLV[s.lv]}</span>
          {s.rq > 0 && s.lv < s.rq && <Tag color={C.r} bg={C.rL} style={{ fontSize: 9, padding: "1px 5px" }}>+{s.rq - s.lv}</Tag>}
          {s.rq > 0 && s.lv >= s.rq && <Tag color={C.g} bg={C.gL} style={{ fontSize: 9, padding: "1px 5px" }}>✓</Tag>}
          <button onClick={function () { rmA(fld, s.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11, padding: 0 }}>✕</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 2 }}>{[0, 1, 2, 3, 4, 5].map(function (lv) { return (<button key={lv} onClick={function () { updA(fld, s.id, "lv", lv); }} style={{ flex: 1, height: 18, borderRadius: 4, border: "1.5px solid " + (s.lv >= lv && lv > 0 ? SCLR[lv] : C.border), background: s.lv >= lv && lv > 0 ? SCLR[lv] + "20" : "transparent", color: s.lv >= lv && lv > 0 ? SCLR[lv] : C.txM, fontSize: 9, fontWeight: 700, cursor: "pointer", fontFamily: ff }}>{lv}</button>); })}</div>
      <div style={{ display: "flex", gap: 2, marginTop: 2, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, marginRight: 2 }}>Req:</span>{[0, 1, 2, 3, 4, 5].map(function (lv) { return (<button key={lv} onClick={function () { updA(fld, s.id, "rq", lv); }} style={{ width: 16, height: 14, borderRadius: 3, border: "1px solid " + (s.rq >= lv && lv > 0 ? C.r : C.border), background: s.rq >= lv && lv > 0 ? C.r + "15" : "transparent", color: s.rq >= lv && lv > 0 ? C.r : C.txM, fontSize: 8, fontWeight: 700, cursor: "pointer", fontFamily: ff, padding: 0 }}>{lv}</button>); })}</div>
    </div>);
  }

  /* ═══════ TAB RENDERERS ═══════ */
  /* ═══ MY HOME — Personal Dashboard (สวยเรียบง่าย) ═══ */
  function TMyHome() {
    if (!emp) return null;
    var now = new Date();
    var today = now.toISOString().slice(0,10);
    var nowH = now.getHours();
    var nowM = now.getMinutes();
    var nowHM = String(nowH).padStart(2,"0") + ":" + String(nowM).padStart(2,"0");
    var THM = ["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
    var DOWN = ["อาทิตย์","จันทร์","อังคาร","พุธ","พฤหัสบดี","ศุกร์","เสาร์"];
    var todayThai = DOWN[now.getDay()] + " " + now.getDate() + " " + THM[now.getMonth()+1] + " " + (now.getFullYear()+543);

    // Today's record
    var todayRec = (emp.timeRec || []).find(function(t){return t.dt===today;});
    var todayLeave = (emp.leaves || []).find(function(l){return l.st==="approved" && (l.fr||"")<=today && (l.to||"")>=today;});

    // Status
    var statusLabel = "";
    var statusColor = C.g;
    var statusBg = C.gL;
    if (todayLeave) {
      var LTN = {sick:"ลาป่วย",personal:"ลากิจ",vacation:"ลาหยุดพักร้อนประจำปี",maternity:"ลาคลอด",ordain:"ลาบวช",military:"ลารับราชการทหาร",other:"อื่นๆ"};
      statusLabel = LTN[todayLeave.tp] || todayLeave.tp;
      statusColor = "#9C27B0"; statusBg = "#9C27B015";
    } else if (!todayRec || !todayRec.in1) {
      statusLabel = "ยังไม่สแกนเข้า";
      statusColor = C.r; statusBg = C.rL;
    } else if (todayRec.out1) {
      statusLabel = "เลิกงานแล้ว";
      statusColor = C.b; statusBg = C.bL2;
    } else {
      statusLabel = "กำลังทำงาน";
      statusColor = C.g; statusBg = C.gL;
    }

    // Working time progress (08:30-17:30)
    var stdInM = 8*60+30, stdOutM = 17*60+30;
    var nowMin = nowH*60+nowM;
    var workProgress = 0;
    if (todayRec && todayRec.in1 && !todayLeave) {
      var totMin = stdOutM - stdInM;
      var workedMin = Math.max(0, Math.min(totMin, nowMin - stdInM));
      workProgress = Math.round((workedMin/totMin)*100);
    }

    // Current month stats — รองรับทั้ง field เก่า (dt) และใหม่ (date) จาก EzyHR Detail
    var curYM = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0");
    var monthRecs = (emp.timeRec || []).filter(function(t){
      var d = t.date || t.dt || "";
      return d.indexOf(curYM) === 0;
    });
    var monthLeaves = (emp.leaves || []).filter(function(l){
      return l.status !== "rejected" && l.st !== "rejected" && ((l.from||l.fr||"").indexOf(curYM) === 0);
    });
    var calDays = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
    // นับจาก EzyHR Detail Report (มี field ตรง) หรือ field เก่า
    var present  = monthRecs.filter(function(t){
      return (t.in && t.out && (t.late||0)===0 && (t.earlyOut||0)===0) || t.status==="ปกติ" || t.status==="WFH";
    }).length;
    var absent   = monthRecs.filter(function(t){ return (t.absent||0) > 0 || t.status==="ขาดงาน"; }).length;
    var late     = monthRecs.filter(function(t){ return (t.late||0) > 0 || t.status==="มาสาย" || (t.status||"").indexOf("สาย") >= 0; }).length;
    var earlyOut = monthRecs.filter(function(t){ return (t.earlyOut||0) > 0 || (t.status||"").indexOf("กลับก่อน") >= 0; }).length;
    var leaveDaysFromRecs = monthRecs.filter(function(t){ return t.leaveType && t.leaveType !== ""; }).length;
    var leaveDaysFromLv = monthLeaves.reduce(function(s,l){return s+(Number(l.days)||0);},0);
    var leaveDays = Math.max(leaveDaysFromRecs, leaveDaysFromLv);
    var ot = monthRecs.reduce(function(s,t){return s+(Number(t.ot)||0);},0);
    var warnings = (emp.er || []).filter(function(r){return r.tp==="ใบเตือน"||r.tp==="ตักเตือน";}).length;

    // Leave balance (current year)
    var bal = emp.lvBal || {};
    var LT = [
      {k:"vacation", l:"ลาพักร้อนประจำปี", c:"#FF9800"},
      {k:"personal", l:"ลากิจ", c:"#FFC107"},
      {k:"sick", l:"ลาป่วย", c:"#F44336"},
    ];
    var lUsed = function(k) { return (emp.leaves||[]).filter(function(l){return l.tp===k && l.st!=="rejected";}).reduce(function(s,l){return s+(Number(l.days)||0);},0); };

    // Other pending
    var pendingDocs = (emp.docReq || []).filter(function(d){return d.st==="pending";}).length;
    var pendingOT = (emp.otReq || []).filter(function(o){return o.st==="pending";}).length;
    var pendingPC = (emp.pendingChanges || []).filter(function(p){return p.st==="pending";}).length;
    var totalPending = pendingDocs + pendingOT + pendingPC;

    function quickAction(icon, label, color, onClick) {
      return (<button onClick={onClick} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: 12, background: "#fff", border: "1.5px solid " + C.border, borderRadius: 14, cursor: "pointer", fontFamily: ff, transition: "all 0.15s" }} onMouseOver={function(e){e.currentTarget.style.borderColor=color;e.currentTarget.style.transform="translateY(-2px)";}} onMouseOut={function(e){e.currentTarget.style.borderColor=C.border;e.currentTarget.style.transform="";}}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, boxShadow: "0 4px 12px " + color + "60" }}>{icon}</div>
        <span style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>{label}</span>
      </button>);
    }

    return (<div style={{ padding: 4 }}>
      {/* ═══ TOP ROW: Status Card + Stats ═══ */}
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 14, marginBottom: 14 }}>
        {/* LEFT: Today Status Card */}
        <div style={{ background: "linear-gradient(135deg,#fff 0%," + statusBg + " 100%)", borderRadius: 18, padding: 24, border: "1.5px solid " + statusColor + "30", boxShadow: "0 4px 16px rgba(0,0,0,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.txM, fontSize: 12, marginBottom: 4 }}>
            <span>📅</span><span>วันนี้ <b style={{ color: statusColor }}>{statusLabel}</b></span>
          </div>
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: 13, color: C.txM }}>{todayThai}</div>
            <div style={{ fontSize: 56, fontWeight: 800, color: statusColor, lineHeight: 1, marginTop: 6, fontFamily: "'Sarabun',sans-serif" }}>{nowHM} <span style={{ fontSize: 24, fontWeight: 600 }}>น.</span></div>
            <div style={{ fontSize: 13, color: statusColor, fontWeight: 700, marginTop: 6 }}>{statusLabel}</div>
          </div>
          {!todayLeave && <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: "1px dashed " + C.border, fontSize: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.g }} />
              <span style={{ color: C.txM }}>เข้างาน</span>
              <span style={{ fontWeight: 800, color: C.g }}>{(todayRec && todayRec.in1) || "—"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.b }} />
              <span style={{ color: C.txM }}>ออกงาน</span>
              <span style={{ fontWeight: 800, color: C.b }}>{(todayRec && todayRec.out1) || "—"}</span>
            </div>
          </div>}
          {!todayLeave && <div style={{ marginTop: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.txM, marginBottom: 4 }}>
              <span>เวลาทำงาน</span><span style={{ fontWeight: 800, color: statusColor }}>{workProgress}%</span>
            </div>
            <div style={{ height: 8, background: C.bL, borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: workProgress + "%", height: "100%", background: "linear-gradient(90deg," + statusColor + " 0%," + statusColor + "80 100%)", borderRadius: 8, transition: "width .5s" }} />
            </div>
          </div>}
        </div>

        {/* RIGHT: Monthly Stats Grid */}
        <div style={{ background: "#fff", borderRadius: 18, padding: 18, border: "1.5px solid " + C.border }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.txS }}>เวลาทำงาน</div>
            <div style={{ display: "flex", gap: 4, fontSize: 10, color: C.txM, alignItems: "center" }}>
              <span>📅</span>
              <span style={{ padding: "3px 8px", background: C.bL, borderRadius: 12 }}>{THM[now.getMonth()+1]}</span>
              <span style={{ padding: "3px 8px", background: C.bL, borderRadius: 12 }}>{now.getFullYear()+543}</span>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              {ic:"📅",l:"ปฏิทิน",v:calDays,c:C.b,bg:C.bL2},
              {ic:"✓",l:"เข้างาน",v:present,c:C.g,bg:C.gL},
              {ic:"✕",l:"ขาดงาน",v:absent,c:C.r,bg:C.rL},
              {ic:"⏰",l:"สาย",v:late,c:C.y,bg:C.yL},
              {ic:"🌤",l:"กลับก่อน",v:earlyOut,c:"#2196F3",bg:"#2196F315"},
              {ic:"🏖",l:"ลาหยุด",v:leaveDays,c:C.o,bg:C.oL},
              {ic:"⏱",l:"โอที",v:ot+"h",c:"#7B3FA0",bg:"#7B3FA015"},
              {ic:"📋",l:"หนังสือเตือน",v:warnings,c:C.r,bg:C.rL},
            ].map(function(s,i){
              return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", background: "#fff", border: "1px solid " + C.border, borderRadius: 10 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: s.bg, color: s.c, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>{s.ic}</div>
                <div style={{ flex: 1, fontSize: 11, color: C.txS }}>{s.l}</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: s.c }}>{s.v}</div>
              </div>);
            })}
          </div>
        </div>
      </div>

      {/* ═══ MIDDLE: Quick Actions ═══ */}
      <div style={{ background: "#fff", borderRadius: 18, padding: 18, border: "1.5px solid " + C.border, marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: C.txS, marginBottom: 12 }}>⚡ Quick Actions</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 10 }}>
          {quickAction("📷", "สแกนหน้า", "#9E9E9E", function(){ setLvSec("checkin"); setTab("leave"); })}
          {quickAction("📍", "เข้างาน", "#2196F3", function(){ setLvSec("checkin"); setTab("leave"); })}
          {quickAction("📱", "QR Code", "#7B3FA0", function(){ alert("📱 QR Code สำหรับเข้างาน\n(ฟีเจอร์อยู่ระหว่างพัฒนา)"); })}
          {quickAction("🏖", "ลางาน", "#FF9800", function(){ setLvSec("leave"); setTab("leave"); })}
          {quickAction("⏰", "ขอ OT", "#F44336", function(){ setLvSec("ot"); setTab("leave"); })}
          {quickAction("📄", "ขอเอกสาร", "#4CAF50", function(){ setTab("docs"); })}
        </div>
      </div>

      {/* ═══ BOTTOM ROW: Leave Balance + Pending Requests ═══ */}
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 14 }}>
        {/* Leave Balance Bars */}
        <div style={{ background: "#fff", borderRadius: 18, padding: 18, border: "1.5px solid " + C.border }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.txS }}>วันลาที่ใช้ไป ประจำปี {now.getFullYear()+543}</div>
            <Tag color={C.o} bg={C.oL}>{leaveDays} วัน</Tag>
          </div>
          {LT.map(function(t) {
            var total = bal[t.k] || 0;
            var used = lUsed(t.k);
            var remain = total - used;
            var pct = total > 0 ? (used/total)*100 : 0;
            return (<div key={t.k} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, fontSize: 12 }}>
                <span style={{ color: C.txS, fontWeight: 600 }}>{t.l}</span>
                <span style={{ fontWeight: 800, color: t.c }}>{used} / {total} <span style={{ color: C.txM, fontSize: 10, fontWeight: 400 }}>(เหลือ {remain})</span></span>
              </div>
              <div style={{ height: 10, background: C.bL, borderRadius: 10, overflow: "hidden", position: "relative" }}>
                <div style={{ width: pct + "%", height: "100%", background: "linear-gradient(90deg," + t.c + " 0%," + t.c + "cc 100%)", borderRadius: 10, transition: "width .5s" }} />
              </div>
            </div>);
          })}
        </div>

        {/* Pending Requests */}
        <div style={{ background: "#fff", borderRadius: 18, padding: 18, border: "1.5px solid " + C.border }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.txS }}>คำขออื่นๆ ที่ใช้ไป</div>
            <Tag color={totalPending > 0 ? C.o : C.g} bg={totalPending > 0 ? C.oL : C.gL}>{totalPending} ครั้ง</Tag>
          </div>
          {[
            {l:"ขอเอกสาร", v:pendingDocs, ic:"📄", c:"#4CAF50"},
            {l:"ขอ OT", v:pendingOT, ic:"⏰", c:"#F44336"},
            {l:"ขอแก้ไขข้อมูล", v:pendingPC, ic:"📝", c:"#2196F3"},
          ].map(function(r,i) {
            return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", marginBottom: 6, background: r.v > 0 ? r.c + "08" : C.bL, borderRadius: 10, border: "1px solid " + (r.v > 0 ? r.c + "30" : C.border) }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: r.c + "15", color: r.c, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>{r.ic}</div>
              <span style={{ flex: 1, fontSize: 12, color: C.txS, fontWeight: 600 }}>{r.l}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: r.v > 0 ? r.c : C.txM }}>{r.v}</span>
            </div>);
          })}
        </div>
      </div>
    </div>);
  }

  function TInfo() {
    if (!emp) return null;
    function handleSD(v) { if (!v) { upd("sd", v); return; } var d60 = addDays(v, 60); var d119 = addDays(v, 119); setEmps(function (p) { return p.map(function (e) { if (e.id !== selId) return e; return Object.assign({}, e, { sd: v, p60: d60, p119: d119 }); }); }); setHist(function (p) { return [{ id: uid(), t: thNow(), who: emp.name || emp.ec, f: "sd", fr: emp.sd || "", to: v }, { id: uid(), t: thNow(), who: emp.name || emp.ec, f: "p60 (auto)", fr: "", to: d60 }, { id: uid(), t: thNow(), who: emp.name || emp.ec, f: "p119 (auto)", fr: "", to: d119 }].concat(p).slice(0, 200); }); }
    var TITLES = ["","นาย","นาง","นางสาว","น.ส.","ด.ช.","ด.ญ.","ว่าที่ ร.ต.","ว่าที่ ร.ต.หญิง","ร.ต.","ร.ต.หญิง","ร.ท.","ร.ท.หญิง","ร.อ.","ร.อ.หญิง","พ.ต.","พ.ต.ต.","พ.ต.ท.","พ.ต.อ.","พล.ต.","พล.ต.ต.","พล.ต.ท.","พล.ต.อ.","ดร.","ศ.","รศ.","ผศ.","ศ.ดร.","รศ.ดร.","ผศ.ดร.","Mr.","Mrs.","Ms.","Miss","Dr.","Prof."];
    return (
      <div style={{ padding: "4px 8px 40px" }}>

        <Section title="ข้อมูลส่วนบุคคล">
          <EF label="คำนำหน้า" value={emp.title || ""} onChange={function (v) { upd("title", v); upd("name", composeName(v, emp.firstName || "", emp.lastName || "")); }} options={TITLES} />
          <EF label="ชื่อเล่น" value={emp.nick} onChange={function (v) { upd("nick", v); }} />
          <EF label="ชื่อ (ไทย)" value={emp.firstName || ""} onChange={function (v) { upd("firstName", v); upd("name", composeName(emp.title || "", v, emp.lastName || "")); }} />
          <EF label="นามสกุล (ไทย)" value={emp.lastName || ""} onChange={function (v) { upd("lastName", v); upd("name", composeName(emp.title || "", emp.firstName || "", v)); }} />
          <EF label="ชื่อ-สกุล (EN)" value={emp.nameEn} onChange={function (v) { upd("nameEn", v); }} />
          <EF label="เพศ" value={emp.sex} onChange={function (v) { upd("sex", v); }} options={["ชาย", "หญิง"]} />
          <EF label="วันเกิด" value={emp.dob} onChange={function (v) { upd("dob", v); }} type="date" />
          <EF label="ปีนักษัตร" value={emp.zodiac} onChange={function (v) { upd("zodiac", v); }} />
          <EF label="เลขบัตรประชาชน" value={emp.idc} onChange={function (v) { upd("idc", v); }} />
          <EF label="กรุ๊ปเลือด" value={emp.blood} onChange={function (v) { upd("blood", v); }} options={["A", "B", "O", "AB"]} />
          <EF label="สถานภาพ" value={emp.ms} onChange={function (v) { upd("ms", v); }} options={["โสด", "สมรส", "หย่า", "หม้าย"]} />
          <EF label="ศาสนา" value={emp.rel} onChange={function (v) { upd("rel", v); }} />
        </Section>

        <Section title="การทำงาน" aside={emp.sd ? "อายุงาน " + yrsF(emp.sd) + " ปี" : ""}>
          <EF label="รหัสพนักงาน" value={emp.ec} onChange={function (v) { upd("ec", v); }} />
          <EF label="บริษัท" value={emp.company || ""} onChange={function (v) { upd("company", v); }} options={COMPANIES.map(function(c){ return c.code; })} />
          <EF label="แผนก" value={emp.dept} onChange={function (v) { upd("dept", v); }} />
          <EF label="ตำแหน่ง" value={emp.pos} onChange={function (v) { upd("pos", v); }} />
          <EF label="ระดับ (PG)" value={emp.lv} onChange={function (v) { upd("lv", v); }} options={LEVELS.map(function(l){ return l.code; })} />
          <EF label="ประเภทพนักงาน" value={emp.et} onChange={function (v) { upd("et", v); }} options={["ทดลองงาน", "ประจำ", "สัญญาจ้าง", "Part-time"]} />
          {(function(){
            // Group field — dropdown + ใส่ใหม่ได้ (datalist combobox)
            var allGroups = {};
            emps.forEach(function(x){ if (x.group) allGroups[x.group] = true; });
            var opts = Object.keys(allGroups).sort();
            return (<div style={{ padding: "10px 12px", borderBottom: "1px solid " + C.border, display: "flex", alignItems: "center", gap: 14, minHeight: 44 }}>
              <div style={{ fontSize: 11.5, fontWeight: 500, color: C.txS, letterSpacing: "-0.005em", flexShrink: 0, minWidth: 130 }}>Group</div>
              <input list="group-options-datalist" value={emp.group || ""} onChange={function(e){ upd("group", e.target.value); }} placeholder="พิมพ์ใหม่หรือเลือกจาก dropdown" style={{ flex: 1, padding: "4px 6px", border: "none", fontSize: 13, fontWeight: 500, fontFamily: ff, outline: "none", color: C.tx, background: "transparent" }} />
              <datalist id="group-options-datalist">
                {opts.map(function(g){ return <option key={g} value={g} />; })}
              </datalist>
            </div>);
          })()}
          {/* BU Allocations — matrix: 1 คนอยู่ได้หลาย BU พร้อมกัน */}
          {(function(){
            var allocs = emp.buAllocations || [];
            var totalPct = allocs.reduce(function(s, a){ return s + (Number(a.pct) || 0); }, 0);
            function setAllocs(next){
              setEmps(function(p){ return p.map(function(e){ return e.id !== selId ? e : Object.assign({}, e, { buAllocations: next }); }); });
            }
            function addAlloc(){
              var unused = BU_LIST.find(function(b){ return !allocs.some(function(a){ return a.bu === b; }); }) || "";
              setAllocs(allocs.concat([{ bu: unused, pct: 100 - totalPct > 0 ? 100 - totalPct : 0 }]));
            }
            function updateAlloc(idx, key, value){
              var next = allocs.map(function(a, i){ return i !== idx ? a : Object.assign({}, a, (function(o){ o[key] = value; return o; })({})); });
              setAllocs(next);
            }
            function removeAlloc(idx){ setAllocs(allocs.filter(function(_, i){ return i !== idx; })); }
            return (<div style={{ gridColumn: "1 / -1", marginTop: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>🎯 BU Allocations · {allocs.length} BU{totalPct > 0 ? " · รวม " + totalPct + "%" : ""}</span>
                <button onClick={addAlloc} style={{ padding: "3px 9px", background: C.g, color: "#fff", border: "none", borderRadius: 4, fontFamily: ff, fontSize: 10.5, fontWeight: 600, cursor: "pointer" }}>+ เพิ่ม BU</button>
              </div>
              {allocs.length === 0 ? (
                <div style={{ padding: 10, textAlign: "center", color: C.txM, fontSize: 11, background: C.bL, borderRadius: 5, fontStyle: "italic" }}>ยังไม่ได้กำหนด BU — กดปุ่ม + เพิ่ม BU</div>
              ) : (<div style={{ display: "grid", gap: 4 }}>
                {allocs.map(function(a, i){
                  return (<div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 80px 24px", gap: 6, alignItems: "center" }}>
                    <select value={a.bu || ""} onChange={function(e){ updateAlloc(i, "bu", e.target.value); }} style={{ padding: "4px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", cursor: "pointer", outline: "none" }}>
                      <option value="">— เลือก BU —</option>
                      {BU_LIST.map(function(b){ return <option key={b} value={b}>{b}</option>; })}
                      {/* allow custom BU not in list (for legacy/imported) */}
                      {a.bu && BU_LIST.indexOf(a.bu) < 0 && <option value={a.bu}>{a.bu} (custom)</option>}
                    </select>
                    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <input type="number" min={0} max={100} value={a.pct || 0} onChange={function(e){ updateAlloc(i, "pct", Number(e.target.value)); }} style={{ flex: 1, padding: "4px 5px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11.5, fontWeight: 700, fontFamily: ff, outline: "none", textAlign: "right" }} />
                      <span style={{ fontSize: 10, color: C.txM }}>%</span>
                    </div>
                    <button onClick={function(){ removeAlloc(i); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
                  </div>);
                })}
              </div>)}
              {totalPct > 100 && <div style={{ marginTop: 4, fontSize: 10, color: C.r }}>⚠ รวม > 100% — เป็นไปได้ถ้า work overlap แต่ตรวจดูอีกที</div>}
            </div>);
          })()}
          {/* ── Manager(s) — multi-select รองรับ primary + secondary + "no manager" ── */}
          {(function(){
            // ใช้ managerIds[] เป็นหลัก (legacy managerId ถูก migrate ครั้งแรก)
            var ids = (emp.managerIds && Array.isArray(emp.managerIds)) ? emp.managerIds : (emp.managerId ? [emp.managerId] : []);
            var noMgr = (emp.managerIds && Array.isArray(emp.managerIds) && emp.managerIds.length === 0);
            // Auto = ยังไม่ได้กำหนด → ระบบ infer ตาม PG
            var isAuto = !emp.managerIds && !emp.managerId;
            function setIds(next){
              setEmps(function(p){ return p.map(function(x){
                if (x.id !== selId) return x;
                return Object.assign({}, x, { managerIds: next, managerId: undefined });   // เคลียร์ legacy field
              }); });
            }
            var available = emps.filter(function(x){ return x.ec && x.ec !== emp.ec && !(x.resign && x.resign.date); });
            return (<div style={{ padding: "10px 12px", borderBottom: "1px solid " + C.border, display: "flex", alignItems: "flex-start", gap: 14, minHeight: 44 }}>
              <div style={{ fontSize: 11.5, fontWeight: 500, color: C.txS, letterSpacing: "-0.005em", flexShrink: 0, minWidth: 130, paddingTop: 4 }}>
                หัวหน้า (Manager)
                <div style={{ fontSize: 9.5, color: C.txM, marginTop: 2, fontWeight: 400 }}>
                  {isAuto ? "🤖 Auto-infer" : (noMgr ? "🚫 ไม่มีหัวหน้า" : "✓ Manual: " + ids.length + " คน")}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                {/* Mode toggle */}
                <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
                  <button onClick={function(){ setEmps(function(p){ return p.map(function(x){ return x.id !== selId ? x : Object.assign({}, x, { managerIds: undefined, managerId: undefined }); }); }); }}
                    style={{ padding: "3px 9px", background: isAuto ? C.g : "#fff", color: isAuto ? "#fff" : C.tx, border: "1px solid " + (isAuto ? C.g : C.border), borderRadius: 4, fontFamily: ff, fontSize: 10.5, fontWeight: 600, cursor: "pointer" }}>
                    🤖 Auto (ตาม PG)
                  </button>
                  <button onClick={function(){ if (!ids.length) setIds([""]); else setIds(ids); }}
                    style={{ padding: "3px 9px", background: (!isAuto && !noMgr) ? "#185FA5" : "#fff", color: (!isAuto && !noMgr) ? "#fff" : C.tx, border: "1px solid " + ((!isAuto && !noMgr) ? "#185FA5" : C.border), borderRadius: 4, fontFamily: ff, fontSize: 10.5, fontWeight: 600, cursor: "pointer" }}>
                    ✏️ Manual
                  </button>
                  <button onClick={function(){ setIds([]); }}
                    style={{ padding: "3px 9px", background: noMgr ? C.r : "#fff", color: noMgr ? "#fff" : C.tx, border: "1px solid " + (noMgr ? C.r : C.border), borderRadius: 4, fontFamily: ff, fontSize: 10.5, fontWeight: 600, cursor: "pointer" }}>
                    🚫 ไม่มีหัวหน้า
                  </button>
                </div>

                {/* Manual mode: list managers + add */}
                {!isAuto && !noMgr && (<div style={{ display: "grid", gap: 4 }}>
                  {ids.map(function(mid, i){
                    var mgr = emps.find(function(x){ return x.ec === mid; });
                    return (<div key={i} style={{ display: "flex", gap: 5, alignItems: "center" }}>
                      <span style={{ fontSize: 10, color: C.txM, fontWeight: 600, minWidth: 50 }}>{i === 0 ? "Primary:" : "Secondary " + i + ":"}</span>
                      <select value={mid || ""} onChange={function(e){ var n = ids.slice(); n[i] = e.target.value; setIds(n); }} style={{ flex: 1, padding: "3px 6px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                        <option value="">— เลือกหัวหน้า —</option>
                        {available.map(function(x){ return <option key={x.ec} value={x.ec}>{x.ec} · {x.name}{x.nick ? " ("+x.nick+")" : ""} · {x.pos || ""}</option>; })}
                      </select>
                      {mgr && <span title={mgr.name} style={{ fontSize: 9.5, color: C.txS, maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mgr.nick || mgr.name.split(" ")[0]}</span>}
                      {ids.length > 1 && <button onClick={function(){ var n = ids.slice(); n.splice(i,1); setIds(n); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 10 }}>✕</button>}
                    </div>);
                  })}
                  <button onClick={function(){ setIds(ids.concat([""])); }} style={{ alignSelf: "flex-start", padding: "3px 10px", background: "#fff", color: "#185FA5", border: "1px dashed " + "#185FA5", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 600, cursor: "pointer" }}>
                    + เพิ่ม Secondary Manager
                  </button>
                </div>)}

                {/* Auto mode info */}
                {isAuto && (<div style={{ fontSize: 10.5, color: C.txM, fontStyle: "italic" }}>
                  ระบบจะหา manager อัตโนมัติจาก PG สูงกว่าในแผนกเดียวกัน — กด "✏️ Manual" เพื่อกำหนดเอง
                </div>)}

                {/* No manager info */}
                {noMgr && (<div style={{ fontSize: 10.5, color: C.r, fontStyle: "italic" }}>
                  พนักงานคนนี้จะไม่มีเส้นเชื่อมไปหัวหน้า (เหมาะสำหรับ CEO หรือคนระดับสูงสุด)
                </div>)}

                {/* "ไม่ใช่หัวหน้าใคร" toggle — ป้องกัน auto-infer มาใส่ subordinate */}
                <label style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, padding: "4px 8px", background: emp.noAutoSub ? "#FEF3C7" : "transparent", borderRadius: 4, cursor: "pointer", fontSize: 10.5, color: emp.noAutoSub ? "#92400E" : C.txS }}>
                  <input type="checkbox" checked={!!emp.noAutoSub} onChange={function(e){ upd("noAutoSub", e.target.checked); }} style={{ accentColor: "#92400E", cursor: "pointer" }} />
                  <span style={{ fontWeight: emp.noAutoSub ? 600 : 400 }}>🚫 ไม่ใช่หัวหน้าของใคร (Leaf node) — Auto-infer จะข้ามไม่ใส่ subordinate ให้</span>
                </label>
              </div>
            </div>);
          })()}
          <EF label="เริ่มงาน" value={emp.sd} onChange={handleSD} type="date" />
          <EF label="สถานที่ทำงาน" value={emp.loc} onChange={function (v) { upd("loc", v); }} />
          {/* ── Recruitment Effectiveness fields ── */}
          <EF label="📅 วันที่เริ่มสรรหา" value={emp.recruitmentStartDate || ""} onChange={function (v) { upd("recruitmentStartDate", v); }} type="date" />
          <EF label="💰 ค่าใช้จ่ายสรรหา (฿)" value={emp.hireCost || 0} onChange={function (v) { upd("hireCost", v); }} type="number" />
          <EF label="🎯 ช่องทางสรรหา" value={emp.hireSource || ""} onChange={function (v) { upd("hireSource", v); }} options={HIRE_SOURCES} />
          {emp.p60 && (<div style={{ padding: "8px 0", borderBottom: "1px solid " + C.border }}>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.txM, letterSpacing: "0.02em", marginBottom: 3, textTransform: "uppercase" }}>ทดลอง 60 วัน</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: C.tx, padding: "4px 2px" }}>{fmtDate(emp.p60)}</div>
          </div>)}
          {emp.p119 && (<div style={{ padding: "8px 0", borderBottom: "1px solid " + C.border }}>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.txM, letterSpacing: "0.02em", marginBottom: 3, textTransform: "uppercase" }}>ทดลอง 119 วัน</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: C.tx, padding: "4px 2px" }}>{fmtDate(emp.p119)}</div>
          </div>)}
          {emp.lv && getLevelDesc(emp.lv) && <div style={{ gridColumn: "1 / -1", padding: "10px 14px", background: C.bL, borderRadius: 6, fontSize: 12, color: C.txS, marginTop: 14, lineHeight: 1.5 }}>
            <span style={{ color: C.txM, fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em", marginRight: 10 }}>{emp.lv}</span>
            {getLevelDesc(emp.lv)}
          </div>}
        </Section>

        <Section title="ช่องทางติดต่อ">
          <EF label="โทรศัพท์" value={emp.ph} onChange={function (v) { upd("ph", v); }} />
          <EF label="อีเมล" value={emp.em} onChange={function (v) { upd("em", v); }} />
          <EF label="LINE ID" value={emp.line} onChange={function (v) { upd("line", v); }} />
          <EF label="ที่อยู่ตามบัตรประชาชน" value={emp.addr1} onChange={function (v) { upd("addr1", v); }} />
          <EF label="ที่อยู่ปัจจุบัน" value={emp.addr2} onChange={function (v) { upd("addr2", v); }} />
        </Section>

        <Section title="ครอบครัว">
          <EF label="บิดา" value={emp.fa} onChange={function (v) { upd("fa", v); }} />
          <EF label="มารดา" value={emp.mo} onChange={function (v) { upd("mo", v); }} />
          <EF label="คู่สมรส" value={emp.sp} onChange={function (v) { upd("sp", v); }} />
          <EF label="เบอร์โทรคู่สมรส" value={emp.spp} onChange={function (v) { upd("spp", v); }} />
          <EF label="จำนวนบุตร" value={emp.ch} onChange={function (v) { upd("ch", v); }} type="number" />
        </Section>

        <Section title="ผู้ติดต่อฉุกเฉิน" cols={3}>
          <EF label="ชื่อ" value={emp.ecn} onChange={function (v) { upd("ecn", v); }} />
          <EF label="ความสัมพันธ์" value={emp.ecr} onChange={function (v) { upd("ecr", v); }} />
          <EF label="เบอร์โทร" value={emp.ecp} onChange={function (v) { upd("ecp", v); }} />
        </Section>

        <Section title="อื่น ๆ" cols={3}>
          <EF label="ไซต์เสื้อ" value={emp.shirt} onChange={function (v) { upd("shirt", v); }} options={SHIRTS} />
          <EF label="ยานพาหนะ" value={emp.car} onChange={function (v) { upd("car", v); }} />
          <EF label="แพ้อาหาร / โรคประจำตัว" value={emp.alg} onChange={function (v) { upd("alg", v); }} />
        </Section>

      </div>
    );
  }

  function TResume() { if (!emp) return null; return (<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}><div><Crd style={{ marginBottom: 10 }}><CH right={<Btn v="primary" onClick={function () { addA("edu", { lv: "", deg: "", mj: "", ins: "", gpa: "", yr: "" }); }}>+ เพิ่ม</Btn>}>🎓 การศึกษา</CH><div style={{ padding: 10 }}>{(emp.edu || []).map(function (ed) { return (<div key={ed.id} style={{ padding: 8, background: C.bL, borderRadius: 8, marginBottom: 6 }}><div style={{ display: "flex", justifyContent: "flex-end" }}><button onClick={function () { rmA("edu", ed.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕ ลบ</button></div>{[["ระดับ", "lv"], ["วุฒิ", "deg"], ["สาขา", "mj"], ["สถาบัน", "ins"], ["GPA", "gpa"], ["ปี", "yr"]].map(function (x) { return (<div key={x[1]} style={{ display: "flex", gap: 4, marginBottom: 2, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 40 }}>{x[0]}</span><input value={ed[x[1]] || ""} onChange={function (e) { updA("edu", ed.id, x[1], e.target.value); }} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>); })}</div>); })}{(emp.edu || []).length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มี</div>}</div></Crd><Crd><CH right={<Btn v="primary" onClick={function () { addA("lang", { nm: "", lv: "", sc: "" }); }}>+ เพิ่ม</Btn>}>🌐 ภาษา</CH><div style={{ padding: 10 }}>{(emp.lang || []).map(function (l) { return (<div key={l.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}><input value={l.nm || ""} onChange={function (e) { updA("lang", l.id, "nm", e.target.value); }} placeholder="ภาษา" style={{ width: 55, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><input value={l.lv || ""} onChange={function (e) { updA("lang", l.id, "lv", e.target.value); }} placeholder="ระดับ" style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><input value={l.sc || ""} onChange={function (e) { updA("lang", l.id, "sc", e.target.value); }} placeholder="คะแนน" style={{ width: 70, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><button onClick={function () { rmA("lang", l.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd></div><div><Crd style={{ marginBottom: 10 }}><CH right={<Btn v="primary" onClick={function () { addA("exp", { co: "", ps: "", fr: "", to: "", sal: "", rsn: "" }); }}>+ เพิ่ม</Btn>}>💼 ประสบการณ์</CH><div style={{ padding: 10 }}>{(emp.exp || []).map(function (ex) { return (<div key={ex.id} style={{ padding: 8, background: C.bL, borderRadius: 8, marginBottom: 6 }}><div style={{ display: "flex", justifyContent: "flex-end" }}><button onClick={function () { rmA("exp", ex.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕ ลบ</button></div>{[["บริษัท", "co"], ["ตำแหน่ง", "ps"], ["จาก", "fr"], ["ถึง", "to"], ["เงินเดือน", "sal"], ["เหตุผล", "rsn"]].map(function (x) { return (<div key={x[1]} style={{ display: "flex", gap: 4, marginBottom: 2, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 45 }}>{x[0]}</span><input value={ex[x[1]] || ""} onChange={function (e) { updA("exp", ex.id, x[1], e.target.value); }} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>); })}</div>); })}{(emp.exp || []).length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มี</div>}</div></Crd><Crd><CH right={<Btn v="primary" onClick={function () { addA("cert", { nm: "", iss: "", dt: "", exp: "" }); }}>+ เพิ่ม</Btn>}>📜 ใบรับรอง</CH><div style={{ padding: 10 }}>{(emp.cert || []).map(function (c) { return (<div key={c.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center", flexWrap: "wrap" }}><input value={c.nm || ""} onChange={function (e) { updA("cert", c.id, "nm", e.target.value); }} placeholder="ชื่อ" style={{ flex: 1, minWidth: 70, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><input value={c.iss || ""} onChange={function (e) { updA("cert", c.id, "iss", e.target.value); }} placeholder="ออกโดย" style={{ width: 60, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><input value={c.exp || ""} onChange={function (e) { updA("cert", c.id, "exp", e.target.value); }} placeholder="หมดอายุ" style={{ width: 75, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><button onClick={function () { rmA("cert", c.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd></div></div>); }

  function TSkill() { if (!emp) return null; var cAvg = emp.cs ? emp.cs.reduce(function (a, b) { return a + b; }, 0) / emp.cs.length : 0; return (<div><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}><Crd style={{ padding: 12 }}><div style={{ fontSize: 10, color: C.txM }}>MBTI</div><select value={emp.mbti || ""} onChange={function (e) { upd("mbti", e.target.value); }} style={{ fontSize: 20, fontWeight: 800, color: C.g, border: "none", background: "transparent", fontFamily: ff, cursor: "pointer", outline: "none", width: "100%" }}><option value="">—</option>{["INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP","ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP"].map(function (m) { return <option key={m} value={m}>{m}</option>; })}</select></Crd><Crd style={{ padding: 12 }}><div style={{ fontSize: 10, color: C.txM }}>DISC</div><select value={emp.disc || ""} onChange={function (e) { upd("disc", e.target.value); }} style={{ fontSize: 13, fontWeight: 800, color: C.b, border: "none", background: "transparent", fontFamily: ff, cursor: "pointer", outline: "none", width: "100%" }}><option value="">—</option>{["D - Dominance","I - Influence","S - Steadiness","C - Conscientiousness"].map(function (d) { return <option key={d} value={d}>{d}</option>; })}</select></Crd><Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>POSSIBLE</div><div style={{ fontSize: 20, fontWeight: 800, color: "#2e7d32" }}>{cAvg.toFixed(1)}/10</div></Crd></div>{(function(){
  var hardSuggested = suggestHardSkills(emp);
  var hardCurrent = (emp.hs || []).map(function(s){ return (s.nm || "").toLowerCase().trim(); });
  var hardChips = hardSuggested.filter(function(s){ return hardCurrent.indexOf(s.toLowerCase()) < 0; });
  var softSuggested = SOFT_SKILLS_LIBRARY;
  var softCurrent = (emp.ss || []).map(function(s){ return (s.nm || "").toLowerCase().trim(); });
  var softChips = softSuggested.filter(function(s){ return softCurrent.indexOf(s.toLowerCase()) < 0; });
  function ChipRow(chips, fld, color) {
    if (chips.length === 0) return null;
    return (<div style={{ marginBottom: 10, padding: 8, background: color + "08", borderRadius: 6, border: "1px dashed " + color + "44" }}>
      <div style={{ fontSize: 10, color: color, fontWeight: 700, marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" }}>
        💡 แนะนำ ({chips.length}) — กดเพื่อเพิ่ม
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {chips.map(function(name){
          return (<button key={name} onClick={function(){ addA(fld, { nm: name, lv: 1, rq: 3 }); }} style={{
            padding: "3px 9px", background: "#fff", color: color,
            border: "1px solid " + color + "55", borderRadius: 12,
            fontFamily: ff, fontSize: 10.5, fontWeight: 500, cursor: "pointer",
            transition: "all 0.12s",
          }}
          onMouseOver={function(ev){ ev.currentTarget.style.background = color; ev.currentTarget.style.color = "#fff"; }}
          onMouseOut={function(ev){ ev.currentTarget.style.background = "#fff"; ev.currentTarget.style.color = color; }}>
            + {name}
          </button>);
        })}
      </div>
    </div>);
  }
  return (<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
    <Crd><CH right={emp.pos ? <span style={{ fontSize: 10, color: C.txM, fontStyle: "italic" }}>แนะนำตามตำแหน่ง: {emp.pos}</span> : null}>🔧 Hard Skills ({(emp.hs || []).length})</CH>
      <div style={{ padding: 12 }}>
        {ChipRow(hardChips, "hs", "#185FA5")}
        {(emp.hs || []).map(function(s){ return <SkRow key={s.id} s={s} fld="hs" />; })}
        <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
          <input id="nhs" placeholder="+ เพิ่ม Hard Skill เอง..." onKeyDown={function(e){ if (e.key === "Enter" && e.target.value.trim()) { addA("hs", { nm: e.target.value.trim(), lv: 1, rq: 3 }); e.target.value = ""; } }} style={{ flex: 1, padding: "4px 6px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
        </div>
      </div>
    </Crd>
    <Crd><CH>💡 Soft Skills ({(emp.ss || []).length})</CH>
      <div style={{ padding: 12 }}>
        {ChipRow(softChips, "ss", "#0F6E56")}
        {(emp.ss || []).map(function(s){ return <SkRow key={s.id} s={s} fld="ss" />; })}
        <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
          <input id="nss" placeholder="+ เพิ่ม Soft Skill เอง..." onKeyDown={function(e){ if (e.key === "Enter" && e.target.value.trim()) { addA("ss", { nm: e.target.value.trim(), lv: 1, rq: 3 }); e.target.value = ""; } }} style={{ flex: 1, padding: "4px 6px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
        </div>
      </div>
    </Crd>
  </div>);
})()}<Crd style={{ marginBottom: 10 }}><CH>📊 POSSIBLE Radar Chart</CH><div style={{ padding: 12, display: "flex", justifyContent: "center" }}><svg viewBox="0 0 300 300" width="280" height="280">{(function () { var cx = 150, cy = 150, R = 120, n = 10; var scores = (emp.cs || []).slice(); while (scores.length < n) scores.push(0); var reqs = POS.map(function (p) { return p.rq; }); function pt(i, r) { var a = (Math.PI * 2 * i) / n - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; } var els = []; [2, 4, 6, 8, 10].forEach(function (lv, li) { var pts = ""; for (var i = 0; i < n; i++) { var p = pt(i, (R * lv) / 10); pts += p[0] + "," + p[1] + " "; } els.push(<polygon key={"grid" + li} points={pts} fill="none" stroke={C.border} strokeWidth={li === 4 ? 1.5 : 0.5} />); }); for (var i = 0; i < n; i++) { var p = pt(i, R); els.push(<line key={"ln" + i} x1={cx} y1={cy} x2={p[0]} y2={p[1]} stroke={C.border} strokeWidth={0.5} />); } var rpts = ""; for (var i = 0; i < n; i++) { var p = pt(i, (R * reqs[i]) / 10); rpts += p[0] + "," + p[1] + " "; } els.push(<polygon key="req" points={rpts} fill={C.r + "15"} stroke={C.r} strokeWidth={1.5} strokeDasharray="4,3" />); var spts = ""; for (var i = 0; i < n; i++) { var p = pt(i, (R * scores[i]) / 10); spts += p[0] + "," + p[1] + " "; } els.push(<polygon key="sc" points={spts} fill={C.g + "25"} stroke={C.g} strokeWidth={2} />); for (var i = 0; i < n; i++) { var p = pt(i, (R * scores[i]) / 10); els.push(<circle key={"dot" + i} cx={p[0]} cy={p[1]} r={3.5} fill={scores[i] >= reqs[i] ? C.g : C.o} />); var lp = pt(i, R + 18); els.push(<text key={"lbl" + i} x={lp[0]} y={lp[1]} textAnchor="middle" dominantBaseline="central" fontSize="9" fontWeight="700" fill={POS[i].c} fontFamily={ff}>{POS[i].n}</text>); var sp = pt(i, (R * scores[i]) / 10 + 14); els.push(<text key={"sv" + i} x={sp[0]} y={sp[1]} textAnchor="middle" fontSize="8" fontWeight="800" fill={scores[i] >= reqs[i] ? C.g : C.o} fontFamily={ff}>{scores[i]}</text>); } return els; })()}</svg></div><div style={{ display: "flex", justifyContent: "center", gap: 12, paddingBottom: 10, fontSize: 11 }}><span><span style={{ display: "inline-block", width: 12, height: 3, background: C.g, borderRadius: 2, marginRight: 4 }}></span>คะแนนจริง</span><span><span style={{ display: "inline-block", width: 12, height: 3, background: C.r, borderRadius: 2, marginRight: 4 }}></span>Required</span></div></Crd><Crd><CH>🌟 POSSIBLE Culture (0-10)</CH><div style={{ padding: 12 }}>{POS.map(function (pv, i) { var sc = (emp.cs || [])[i] || 0; var gap = pv.rq - sc; return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 0", borderBottom: "1px solid " + C.bL }}><div style={{ width: 22, height: 22, borderRadius: 5, background: pv.c, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900, color: "#fff", flexShrink: 0 }}>{pv.k}</div><span style={{ fontSize: 12, fontWeight: 700, minWidth: 90 }}>{pv.n}</span><input type="range" min={0} max={10} value={sc} onChange={function (e) { var cs = (emp.cs || []).slice(); cs[i] = Number(e.target.value); upd("cs", cs); }} style={{ flex: 1, accentColor: pv.c, cursor: "pointer" }} /><span style={{ fontSize: 13, fontWeight: 800, color: gap > 0 ? C.o : C.g, minWidth: 32, textAlign: "right" }}>{sc}/10</span>{gap > 0 ? <Tag color={C.r} bg={C.rL} style={{ fontSize: 9, minWidth: 28 }}>+{gap}</Tag> : <Tag color={C.g} bg={C.gL} style={{ fontSize: 9, minWidth: 28 }}>✓</Tag>}</div>); })}</div></Crd></div>); }

  // ═══════════════════════════════════════════════════════════════
  // ═══ FM 14 — บันทึกการฝึกอบรม (Training Record Form ISO)  ═══
  // ═══════════════════════════════════════════════════════════════
  // company code "SYNINNO" in this form maps to system code "SYNHUB" (Synergy Innovation)
  function fm14CompanyMeta(code) {
    if (code === "SYNINNO") {
      return { en: "SYNERGY INNOVATION Co., Ltd.", th: "บริษัท ซินเนอร์ยี่ อินโนเวชั่น จำกัด", systemCode: "SYNHUB", logo: SYNHUB_LOGO, brand: "#1FA9DF" };
    }
    return { en: "SYNERGY TECHNOLOGY Co., Ltd.", th: "บริษัท ซินเนอร์ยี่ เทคโนโลยี จำกัด", systemCode: "SYNTECH", logo: SYNTECH_LOGO, brand: "#1D6B35" };
  }
  function fm14SelectedEmps() {
    var sel = fm14.selectedIds || [];
    var result = [];
    for (var i = 0; i < sel.length; i++) {
      var e = emps.find(function(x){ return x.id === sel[i]; });
      if (e) result.push(e);
    }
    return result;
  }
  function fm14GenHTML() {
    var meta = fm14CompanyMeta(fm14.company);
    var selected = fm14SelectedEmps();
    // Keep 24 rows fixed so it fits on a single A4 page (auto-extends only if > 24 selected)
    var TOTAL_ROWS = Math.max(24, selected.length);
    var rowsHTML = "";
    for (var i = 0; i < TOTAL_ROWS; i++) {
      var e = selected[i];
      rowsHTML += "<tr>" +
        "<td class='c'>" + (i + 1) + "</td>" +
        "<td class='c'>" + (e ? (e.ec || "") : "") + "</td>" +
        "<td>" + (e ? (e.name || "") : "") + "</td>" +
        "<td>" + (e ? (e.pos || "") : "") + "</td>" +
        "<td>" + (e ? (e.dept || "") : "") + "</td>" +
        "<td></td><td></td><td></td><td></td>" +
        "</tr>";
    }
    var checkInHouse = fm14.trainType === "inHouse" ? "☒" : "☐";
    var checkPublic  = fm14.trainType === "public"  ? "☒" : "☐";
    function evCheck(v){ return fm14.evalMethod === v ? "☒" : "☐"; }
    // ─── A4 portrait single-page layout — every dimension tuned to fit on ONE page ───
    var html = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>FM 14 — บันทึกการฝึกอบรม</title>" +
      "<link href='https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap' rel='stylesheet'>" +
      "<style>" +
      "*{box-sizing:border-box;margin:0;padding:0;font-family:'Sarabun',sans-serif}" +
      "body{padding:7mm 8mm;color:#000;font-size:11px;line-height:1.3;background:#fff}" +
      // .page sized to A4; rows below give fixed heights that sum to fill the sheet
      ".page{width:100%;max-width:200mm;margin:0 auto}" +
      // Header with logo
      ".hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:12px}" +
      ".hdr-l{display:flex;align-items:center;gap:12px;flex:1}" +
      ".hdr-logo{height:68px;width:auto;max-width:80px;flex-shrink:0;object-fit:contain}" +
      ".hdr-l .co-en{font-size:14px;font-weight:700;color:#000;line-height:1.2}" +
      ".hdr-l .co-th{font-size:12px;font-weight:600;color:#000;line-height:1.2;margin-top:2px}" +
      ".hdr-r{display:flex;flex-direction:column;gap:4px;text-align:right}" +
      ".chk{display:inline-block;padding:2px 9px;border:1px solid #000;font-size:11px;min-width:90px;text-align:left}" +
      // Title
      "h3.title{text-align:center;font-size:17px;font-weight:700;margin:5px 0 7px;letter-spacing:0.04em;border-top:1px solid #000;border-bottom:1px solid #000;padding:5px 0}" +
      // Top info fields
      ".info{margin-bottom:5px;display:flex;gap:10px;align-items:baseline;font-size:11.5px}" +
      ".info b{font-weight:600;white-space:nowrap}" +
      ".info .val{flex:1;border-bottom:1px dotted #777;padding:0 6px;min-height:16px;font-weight:500}" +
      // Table — explicit row heights to fill A4 page evenly (24 rows × ~26px = ~624px = ~165mm)
      "table.tbl{width:100%;border-collapse:collapse;margin-top:6px;font-size:10.5px;table-layout:fixed}" +
      "table.tbl th,table.tbl td{border:0.7px solid #333;padding:2px 5px;vertical-align:middle;overflow:hidden;word-wrap:break-word}" +
      "table.tbl th{background:#e8e8e8;font-weight:700;text-align:center;font-size:10px;line-height:1.15;padding:3px 3px}" +
      "table.tbl td.c{text-align:center}" +
      "table.tbl tbody tr{height:25px}" +
      // Evaluation
      ".eval{margin-top:7px;font-size:10.5px;border:0.7px solid #333;padding:6px 9px;line-height:1.4}" +
      ".eval .row{margin-bottom:2px}" +
      // Signatures — taller signature lines
      ".sig{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-top:18px;font-size:11px}" +
      ".sig .col{text-align:center}" +
      ".sig .ln{border-bottom:1px dotted #555;height:26px;margin-bottom:5px}" +
      // Footer
      ".foot{margin-top:8px;text-align:right;font-size:10px;color:#444}" +
      // Print button (hidden in print)
      ".btn{position:fixed;top:10px;right:10px;background:" + meta.brand + ";color:#fff;border:none;padding:9px 18px;border-radius:6px;font-size:13px;font-weight:700;cursor:pointer;font-family:'Sarabun',sans-serif;box-shadow:0 2px 8px rgba(0,0,0,0.25);z-index:999}" +
      "@media print{.btn{display:none}body{padding:0}@page{size:A4 portrait;margin:7mm 8mm 6mm 8mm}}" +
      "</style></head><body>" +
      "<button class='btn' onclick='window.print()'>🖨️ พิมพ์ / Save as PDF</button>" +
      "<div class='page'>" +
      "<div class='hdr'>" +
      "<div class='hdr-l'>" +
      "<img class='hdr-logo' src='" + meta.logo + "' alt='" + meta.systemCode + "' onerror='this.style.display=\"none\"'/>" +
      "<div><div class='co-en'>" + meta.en + "</div><div class='co-th'>" + meta.th + "</div></div>" +
      "</div>" +
      "<div class='hdr-r'><span class='chk'>" + checkInHouse + " IN HOUSE</span><span class='chk'>" + checkPublic + " PUBLIC</span></div>" +
      "</div>" +
      "<h3 class='title'>บันทึกการฝึกอบรม</h3>" +
      "<div class='info'><b>หัวข้อเรื่อง :</b><span class='val'>" + (fm14.topic || "") + "</span></div>" +
      "<div class='info'><b>ผู้ฝึกอบรม :</b><span class='val'>" + (fm14.instructor || "") + "</span></div>" +
      "<div class='info'><b>สถานที่ฝึกอบรม :</b><span class='val'>" + (fm14.location || "") + "</span>" +
      "<b>วันที่ :</b><span class='val' style='flex:0 0 110px'>" + (fm14.date || "") + "</span>" +
      "<b>เวลา :</b><span class='val' style='flex:0 0 95px'>" + (fm14.time || "") + "</span></div>" +
      "<table class='tbl'><thead>" +
      "<tr><th rowspan='2' style='width:26px'>No.<br/>ลำดับ</th>" +
      "<th rowspan='2' style='width:62px'>Badge No.<br/>เลขประจำตัว</th>" +
      "<th rowspan='2'>Name<br/>ชื่อ-นามสกุล</th>" +
      "<th rowspan='2' style='width:108px'>Position<br/>ตำแหน่ง</th>" +
      "<th rowspan='2' style='width:92px'>Department<br/>ฝ่าย</th>" +
      "<th colspan='2' style='width:96px'>Signature</th>" +
      "<th rowspan='2' style='width:62px'>ผลประเมิน<br/>ผ่าน≥80%</th>" +
      "<th rowspan='2' style='width:78px'>ปรับปรุงแก้ไข<br/>(วันที่สอบผ่าน)</th></tr>" +
      "<tr><th style='width:48px'>เช้า</th><th style='width:48px'>บ่าย</th></tr></thead>" +
      "<tbody>" + rowsHTML + "</tbody></table>" +
      "<div class='eval'>" +
      "<div class='row'><b>การประเมินผล :</b> ผู้สอนกำหนดวิธีการประเมินผู้เรียน และทำสัญลักษณ์ (√) ผ่าน หรือ ไม่ผ่าน &nbsp; <i>\"ถ้าไม่ผ่านให้อบรม และประเมินซ้ำแล้วระบุวันที่สอบผ่าน\"</i></div>" +
      "<div class='row'><b>1. ความรู้ ความเข้าใจ</b> (เกณฑ์การประเมินพิจารณาตามหลักเกณฑ์ข้อ 1.1, 1.2 หรือ 1.3 ก็ได้ โดยใส่เครื่องหมาย (√) หน้าข้อที่ใช้ประเมิน)</div>" +
      "<div class='row' style='padding-left:14px'>" + evCheck("1.1") + " 1.1 เข้าใจ เนื้อหาการสอน กระบวนการทำงานโดยให้ปฏิบัติจริง &nbsp;&nbsp; " + evCheck("1.2") + " 1.2 ตอบคำถามผู้สอนได้ หรือทำแบบทดสอบผ่านตามเกณฑ์ &nbsp;&nbsp; " + evCheck("1.3") + " 1.3 เข้าเรียนครบตามเวลาที่กำหนด</div>" +
      "</div>" +
      "<div class='sig'>" +
      "<div class='col'><div class='ln'></div><div>ผู้ฝึกอบรม</div><div style='margin-top:4px'>วันที่ .................................</div></div>" +
      "<div class='col'><div class='ln'></div><div>หัวหน้าฝ่าย</div><div style='margin-top:4px'>วันที่ .................................</div></div>" +
      "<div class='col'><div class='ln'></div><div>ฝ่ายบุคคล</div><div style='margin-top:4px'>วันที่ .................................</div></div>" +
      "</div>" +
      "<div class='foot'>FM 14 Rev.03 Ref.HR-P-01</div>" +
      "</div></body></html>";
    var w = window.open("", "_blank");
    if (!w) { alert("กรุณาอนุญาต Popup ในเบราว์เซอร์"); return; }
    w.document.write(html);
    w.document.close();
  }
  function fm14GenExcel() {
    var meta = fm14CompanyMeta(fm14.company);
    var selected = fm14SelectedEmps();
    var TOTAL_ROWS = Math.max(24, selected.length);
    var rows = [];
    rows.push([meta.en]);
    rows.push([meta.th]);
    rows.push([(fm14.trainType === "inHouse" ? "[X]" : "[ ]") + " IN HOUSE   " + (fm14.trainType === "public" ? "[X]" : "[ ]") + " PUBLIC"]);
    rows.push([]);
    rows.push(["", "", "บันทึกการฝึกอบรม"]);
    rows.push([]);
    rows.push(["หัวข้อเรื่อง :", fm14.topic || ""]);
    rows.push(["ผู้ฝึกอบรม :", fm14.instructor || ""]);
    rows.push(["สถานที่ฝึกอบรม :", fm14.location || ""]);
    rows.push(["วันที่ :", fm14.date || "", "", "เวลา :", fm14.time || ""]);
    rows.push([]);
    rows.push(["No.", "Badge No.", "Name", "Position", "Department", "Signature (เช้า)", "Signature (บ่าย)", "ผลประเมิน ผ่าน≥80%", "ปรับปรุงแก้ไข (วันที่สอบผ่าน)"]);
    rows.push(["ลำดับ", "เลขประจำตัว", "ชื่อ-นามสกุล", "ตำแหน่ง", "ฝ่าย", "", "", "", ""]);
    for (var i = 0; i < TOTAL_ROWS; i++) {
      var e = selected[i];
      rows.push([i + 1, e ? (e.ec || "") : "", e ? (e.name || "") : "", e ? (e.pos || "") : "", e ? (e.dept || "") : "", "", "", "", ""]);
    }
    rows.push([]);
    rows.push(["การประเมินผล : ผู้สอนกำหนดวิธีการประเมินผู้เรียน และทำสัญลักษณ์ (√) ผ่าน หรือ ไม่ผ่าน  \"ถ้าไม่ผ่านให้อบรม และประเมินซ้ำแล้วระบุวันที่สอบผ่าน\""]);
    rows.push(["1. ความรู้ ความเข้าใจ (เกณฑ์การประเมินพิจารณาตามหลักเกณฑ์ข้อ 1.1, 1.2 หรือ 1.3 ก็ได้ โดยใส่เครื่องหมาย (√) หน้าข้อที่ใช้ประเมิน)"]);
    rows.push([(fm14.evalMethod === "1.1" ? "[X]" : "[ ]") + " 1.1 เข้าใจ เนื้อหาการสอน กระบวนการทำงานโดยให้ปฏิบัติจริง"]);
    rows.push([(fm14.evalMethod === "1.2" ? "[X]" : "[ ]") + " 1.2 ตอบคำถามผู้สอนได้ หรือทำแบบทดสอบผ่านตามเกณฑ์"]);
    rows.push([(fm14.evalMethod === "1.3" ? "[X]" : "[ ]") + " 1.3 เข้าเรียนครบตามเวลาที่กำหนด"]);
    rows.push([]);
    rows.push(["ผู้ฝึกอบรม : ..............................................", "", "หัวหน้าฝ่าย : ..............................................", "", "ฝ่ายบุคคล : .............................................."]);
    rows.push(["วันที่ : ..............................................", "", "วันที่ : ..............................................", "", "วันที่ : .............................................."]);
    rows.push([]);
    rows.push(["", "", "", "", "", "", "", "", "FM 14 Rev.03 Ref.HR-P-01"]);
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 8 }, { wch: 14 }, { wch: 32 }, { wch: 22 }, { wch: 20 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 20 }];
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, fm14.company);
    var safe = (fm14.topic || "training").replace(/[^a-zA-Z0-9ก-๛_-]+/g, "_").slice(0, 40);
    var dateStr = (fm14.date || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, "_");
    XLSX.writeFile(wb, "FM14_" + fm14.company + "_" + safe + "_" + dateStr + ".xlsx");
  }

  // ═══════════════════════════════════════════════════════════════
  // ═══ FM 11 — ใบประเมินผลวิทยากร (Trainer Evaluation Form ISO) ═══
  // ═══════════════════════════════════════════════════════════════
  var FM11_QS = {
    s1: [
      "1. หัวข้อ / เนื้อหา ตรงกับวัตถุประสงค์ของการอบรมเพียงใด",
      "2. หัวข้อ / เนื้อหา ตรงกับความต้องการของท่านเพียงใด",
      "3. รูปแบบของการอบรมเหมาะสมเพียงใด (การบรรยาย)",
      "4. ท่านได้รับความรู้, ข้อมูล, แนวปฏิบัติ และทักษะจากหลักสูตรนี้เพียงใด"
    ],
    s2: [
      "5. วิทยากรมีความรู้ในหัวข้อหลักสูตรเพียงใด",
      "6. วิทยากรถ่ายทอดตรงกับหัวข้อที่กำหนดเพียงใด",
      "7. วิทยากรถ่ายทอดให้ท่านเข้าใจเพียงใด",
      "8. วิทยากรสามารถสรุปเนื้อหาให้ท่านเข้าใจได้เพียงใด",
      "9. วิทยากรสามารถตอบคำถามให้ท่านสามารถเข้าใจได้เพียงใด",
      "10. วิทยากรสามารถควบคุมเวลาเพียงใด",
      "11. วิทยากรมีเทคนิคการนำเสนอเพียงใด",
      "12. วิทยากรมีบุคลิกภาพเหมาะสมเพียงใด",
      "13. วิทยากรชี้แนะแนวทางในการนำความรู้ที่อบรมไปประยุกต์ใช้",
      "14. วิทยากรใช้สื่อและวัสดุอุปกรณ์เหมาะสมกับเนื้อหา"
    ],
    s3: [
      "15. การประสานงานและการจัดเตรียมของผู้ประสานงาน",
      "16. สถานที่พักเหมาะสมเพียงใด (กรณีพักค้างคืน)"
    ]
  };
  function fm14GenFM11HTML(){
    var meta = fm14CompanyMeta(fm14.company);
    function qRow(q){
      return "<tr><td class='q'>" + q + "</td>" +
        "<td class='r'>☐</td><td class='r'>☐</td><td class='r'>☐</td><td class='r'>☐</td><td class='r'>☐</td></tr>";
    }
    var s1HTML = FM11_QS.s1.map(qRow).join('');
    var s2HTML = FM11_QS.s2.map(qRow).join('');
    var s3HTML = FM11_QS.s3.map(qRow).join('');
    var html = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>FM 11 — ใบประเมินผลวิทยากร</title>" +
      "<link href='https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap' rel='stylesheet'>" +
      "<style>" +
      "*{box-sizing:border-box;margin:0;padding:0;font-family:'Sarabun',sans-serif}" +
      "body{padding:8mm 10mm;color:#000;font-size:11px;line-height:1.35;background:#fff}" +
      ".page{max-width:200mm;margin:0 auto}" +
      ".hdr{display:flex;align-items:center;gap:12px;margin-bottom:6px}" +
      ".hdr-logo{height:64px;width:auto;max-width:78px;flex-shrink:0;object-fit:contain}" +
      ".hdr .co-en{font-size:14px;font-weight:700}" +
      ".hdr .co-th{font-size:12px;font-weight:600;margin-top:2px}" +
      "h3.title{text-align:center;font-size:17px;font-weight:700;margin:4px 0 10px;letter-spacing:0.04em;border-top:1px solid #000;border-bottom:1px solid #000;padding:5px 0}" +
      ".info{margin-bottom:5px;display:flex;gap:10px;align-items:baseline;font-size:11.5px}" +
      ".info b{font-weight:600;white-space:nowrap}" +
      ".info .val{flex:1;border-bottom:1px dotted #777;padding:0 6px;min-height:16px}" +
      ".instr{font-size:10.5px;background:#f3f4f6;padding:6px 10px;border-left:3px solid " + meta.brand + ";margin:8px 0}" +
      "table.fm11{width:100%;border-collapse:collapse;margin-top:6px;font-size:10.5px;table-layout:fixed}" +
      "table.fm11 th,table.fm11 td{border:0.7px solid #333;padding:4px 6px;vertical-align:middle}" +
      "table.fm11 thead th{background:#e8e8e8;font-weight:700;text-align:center;font-size:10.5px}" +
      "table.fm11 .sec{background:" + meta.brand + ";color:#fff;font-weight:700;text-align:left;padding:5px 8px;font-size:12px}" +
      "table.fm11 td.q{font-size:10.5px;padding-left:8px}" +
      "table.fm11 td.r{text-align:center;width:8%;font-size:13px}" +
      ".free{margin-top:10px}" +
      ".free .ql{font-size:11px;font-weight:600;margin-top:8px;margin-bottom:4px}" +
      ".free .lines{border:0.7px solid #333;min-height:36px;padding:4px 6px;border-radius:2px}" +
      ".free .lines.tall{min-height:50px}" +
      ".total{margin-top:10px;display:flex;align-items:center;gap:10px;justify-content:flex-end;font-size:11px}" +
      ".total .box{display:inline-block;width:24px;height:18px;border:1px solid #333;text-align:center;line-height:18px;font-size:11px}" +
      ".legend{margin-top:8px;font-size:10px;color:#555}" +
      ".foot{margin-top:6px;text-align:right;font-size:10px;color:#444}" +
      ".btn{position:fixed;top:10px;right:10px;background:" + meta.brand + ";color:#fff;border:none;padding:9px 18px;border-radius:6px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.25);z-index:999}" +
      "@media print{.btn{display:none}body{padding:0}@page{size:A4 portrait;margin:8mm 9mm 6mm 9mm}}" +
      "</style></head><body>" +
      "<button class='btn' onclick='window.print()'>🖨️ พิมพ์ / Save as PDF</button>" +
      "<div class='page'>" +
      "<div class='hdr'>" +
      "<img class='hdr-logo' src='" + meta.logo + "' alt='" + meta.systemCode + "'/>" +
      "<div><div class='co-en'>" + meta.en + "</div><div class='co-th'>" + meta.th + "</div></div>" +
      "</div>" +
      "<h3 class='title'>ใบประเมินผลวิทยากร</h3>" +
      "<div class='info'><b>หลักสูตร :</b><span class='val'>" + (fm14.topic || "") + "</span></div>" +
      "<div class='info'><b>ผู้สอน :</b><span class='val'>" + (fm14.instructor || "") + "</span>" +
      "<b>วันที่ :</b><span class='val' style='flex:0 0 130px'>" + (fm14.date || "") + "</span></div>" +
      "<div class='instr'>โปรดตอบแบบสอบถามโดยใส่เครื่องหมาย ✓ ในช่องคะแนนที่ตรงกับความเห็นของท่าน &nbsp;&nbsp; <b>1</b> = ยอมรับไม่ได้โดยสิ้นเชิง &nbsp; <b>5</b> = เยี่ยมมาก</div>" +
      "<table class='fm11'>" +
      "<thead><tr><th>หัวข้อประเมิน</th><th style='width:8%'>1</th><th style='width:8%'>2</th><th style='width:8%'>3</th><th style='width:8%'>4</th><th style='width:8%'>5</th></tr></thead>" +
      "<tbody>" +
      "<tr><td colspan='6' class='sec'>I. หัวข้อ / เนื้อหา</td></tr>" + s1HTML +
      "<tr><td colspan='6' class='sec'>II. ผู้สอน / วิทยากร</td></tr>" + s2HTML +
      "<tr><td colspan='6' class='sec'>III. Training Co-ordinator</td></tr>" + s3HTML +
      "</tbody></table>" +
      "<div class='free'>" +
      "<div class='ql'>17. เมื่อผ่านการอบรม ท่านได้รับความรู้ / พัฒนาทักษะในด้านใดมากที่สุด</div>" +
      "<div class='lines tall'></div>" +
      "<div class='ql'>18. เมื่อผ่านการอบรม ท่านสามารถนำความรู้ / ทักษะใดไปใช้ในการปฏิบัติงานประจำวันได้ (ยกตัวอย่าง)</div>" +
      "<div class='lines tall'></div>" +
      "<div class='ql'>19. ข้อเสนอแนะอื่น ๆ เพื่อเป็นประโยชน์ในการปรับปรุงการฝึกอบรมในครั้งต่อไป</div>" +
      "<div class='lines'></div>" +
      "</div>" +
      "<div class='total'><b>คะแนนเฉลี่ยรวมที่ท่านให้:</b><span class='box'></span>/ 5</div>" +
      "<div class='foot'>FM 11 Rev.05 Ref.HR-P-01</div>" +
      "</div></body></html>";
    var w = window.open("", "_blank");
    if (!w) { alert("กรุณาอนุญาต Popup"); return; }
    w.document.write(html); w.document.close();
  }
  function fm14GenFM11Excel(){
    var meta = fm14CompanyMeta(fm14.company);
    var rows = [];
    rows.push([meta.en]);
    rows.push([meta.th]);
    rows.push([]);
    rows.push(["", "", "ใบประเมินผลวิทยากร"]);
    rows.push([]);
    rows.push(["หลักสูตร :", fm14.topic || ""]);
    rows.push(["ผู้สอน :", fm14.instructor || "", "", "วันที่ :", fm14.date || ""]);
    rows.push([]);
    rows.push(["โปรดใส่ ✓ ในช่องคะแนน  1=ยอมรับไม่ได้  ...  5=เยี่ยมมาก"]);
    rows.push([]);
    rows.push(["หัวข้อประเมิน", "1", "2", "3", "4", "5"]);
    rows.push(["I. หัวข้อ / เนื้อหา"]);
    FM11_QS.s1.forEach(function(q){ rows.push([q, "", "", "", "", ""]); });
    rows.push(["II. ผู้สอน / วิทยากร"]);
    FM11_QS.s2.forEach(function(q){ rows.push([q, "", "", "", "", ""]); });
    rows.push(["III. Training Co-ordinator"]);
    FM11_QS.s3.forEach(function(q){ rows.push([q, "", "", "", "", ""]); });
    rows.push([]);
    rows.push(["17. ความรู้/ทักษะที่ได้รับมากที่สุด:"]);
    rows.push([""]);
    rows.push(["18. นำไปใช้ในการทำงานได้ (ยกตัวอย่าง):"]);
    rows.push([""]);
    rows.push(["19. ข้อเสนอแนะอื่น ๆ:"]);
    rows.push([""]);
    rows.push([]);
    rows.push(["คะแนนเฉลี่ยรวม:", "", "/ 5"]);
    rows.push([]);
    rows.push(["", "", "", "", "", "FM 11 Rev.05 Ref.HR-P-01"]);
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 65 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 6 }];
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, fm14.company);
    var safe = (fm14.topic || "training").replace(/[^a-zA-Z0-9ก-๛_-]+/g, "_").slice(0, 40);
    var dateStr = (fm14.date || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, "_");
    XLSX.writeFile(wb, "FM11_" + fm14.company + "_" + safe + "_" + dateStr + ".xlsx");
  }
  function fm14SaveSession(){
    var selected = fm14SelectedEmps();
    var newSession = {
      id: "ts_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      company: fm14.company,
      topic: fm14.topic || "ไม่ระบุหัวข้อ",
      instructor: fm14.instructor || "",
      location: fm14.location || "",
      date: fm14.date || "",
      time: fm14.time || "",
      trainType: fm14.trainType || "inHouse",
      hours: 0,
      attendees: selected.map(function(e){ return e.id; }),
      status: "scheduled",
      cost: { instructorFee: 0, venue: 0, material: 0 },
      attachments: [],
      fm11: {
        sec1: [0,0,0,0],
        sec2: [0,0,0,0,0,0,0,0,0,0],
        sec3: [0,0],
        overallAvg: 0,
        respondentCount: 0,
        feedback: { knowledge: "", application: "", suggestions: "" }
      },
      notes: "",
      createdAt: new Date().toISOString(),
      createdBy: currentUser ? currentUser.username : ""
    };
    setTrainingSessions(function(prev){ return (prev || []).concat([newSession]); });
    // Brief confirmation
    setTimeout(function(){
      alert("✅ บันทึก Training Session แล้ว\nดูได้ที่เมนู \"📚 อบรม\" บนสุด");
    }, 100);
  }

  function TTrain() {
    if (!emp) return null;
    // ─── Employee list is INDEPENDENT of form template (company tab) ───
    // The SYNTECH/SYNINNO tab only chooses logo + company name on the printed form.
    // The list shows ALL employees from ALL companies, with optional company filter.
    var coFilter = fm14.companyFilter || "ALL";
    var coFiltered = coFilter === "ALL"
      ? emps
      : emps.filter(function(e){ return normalizeCompany(e.company) === coFilter; });
    var searchLc = (fm14.search || "").toLowerCase();
    var visibleEmps = searchLc
      ? coFiltered.filter(function(e){
          return (e.name || "").toLowerCase().indexOf(searchLc) >= 0 ||
                 (e.ec || "").toLowerCase().indexOf(searchLc) >= 0 ||
                 (e.dept || "").toLowerCase().indexOf(searchLc) >= 0 ||
                 (e.pos || "").toLowerCase().indexOf(searchLc) >= 0 ||
                 (e.company || "").toLowerCase().indexOf(searchLc) >= 0;
        })
      : coFiltered;
    var nSelected = (fm14.selectedIds || []).length;
    var meta = fm14CompanyMeta(fm14.company);  // brand color + company info for modal
    function toggleId(id) {
      var arr = (fm14.selectedIds || []).slice();
      var idx = arr.indexOf(id);
      if (idx >= 0) arr.splice(idx, 1); else arr.push(id);
      setFm14(Object.assign({}, fm14, { selectedIds: arr }));
    }
    function selectAllVisible() {
      var arr = (fm14.selectedIds || []).slice();
      visibleEmps.forEach(function(e){ if (arr.indexOf(e.id) < 0) arr.push(e.id); });
      setFm14(Object.assign({}, fm14, { selectedIds: arr }));
    }
    function clearAllSelected() {
      setFm14(Object.assign({}, fm14, { selectedIds: [] }));
    }
    return (<div>
      {/* ═══ FM 14 ISO Training Form Button ═══ */}
      <Crd style={{ marginBottom: 10, padding: 12, background: "linear-gradient(135deg," + C.gL + " 0%, #fff 100%)", border: "1.5px solid " + C.g + "40" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.g }}>📋 ISO Form FM 14 — บันทึกการฝึกอบรม</div>
            <div style={{ fontSize: 11, color: C.txM, marginTop: 2 }}>เลือกพนักงานที่เข้าอบรม → กรอกรายละเอียด → พิมพ์ HTML หรือ ดาวน์โหลด Excel</div>
          </div>
          <Btn v="primary" onClick={function(){
            // Pre-fill company from current employee
            var curCo = normalizeCompany(emp.company);
            var defaultCompany = curCo === "SYNHUB" ? "SYNINNO" : "SYNTECH";
            // Pre-fill date with today (Thai BE)
            var d = new Date();
            var defaultDate = d.getDate() + "/" + (d.getMonth() + 1) + "/" + (d.getFullYear() + 543);
            setFm14({
              company: defaultCompany,
              topic: "", instructor: "", location: "",
              date: defaultDate, time: "",
              trainType: "inHouse", evalMethod: "1.1",
              selectedIds: [emp.id], search: "", companyFilter: "ALL"
            });
            setFm14Open(true);
          }}>🖨️ สร้างใบบันทึกอบรม FM 14</Btn>
        </div>
      </Crd>

      {/* ═══ Existing 2 cards: training history + roadmap ═══ */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Crd><CH right={<Btn v="primary" onClick={function () { addA("trn", { nm: "", dt: "", hr: 0, tp: "In-house", trn: "", res: "" }); }}>+ เพิ่ม</Btn>}>📚 ประวัติอบรม</CH><div style={{ padding: 10 }}>{(emp.trn || []).map(function (t) { return (<div key={t.id} style={{ padding: 8, background: C.bL, borderRadius: 8, marginBottom: 6 }}><div style={{ display: "flex", justifyContent: "flex-end" }}><button onClick={function () { rmA("trn", t.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>{[["หลักสูตร", "nm"], ["วันที่", "dt"], ["ชม.", "hr"], ["ประเภท", "tp"], ["วิทยากร", "trn"], ["ผล", "res"]].map(function (x) { return (<div key={x[1]} style={{ display: "flex", gap: 4, marginBottom: 2, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 45 }}>{x[0]}</span><input value={t[x[1]] || ""} onChange={function (e) { updA("trn", t.id, x[1], x[1] === "hr" ? Number(e.target.value) : e.target.value); }} type={x[1] === "hr" ? "number" : "text"} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>); })}</div>); })}{(emp.trn || []).length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มี</div>}</div></Crd>
        <Crd><CH right={<Btn v="primary" onClick={function () { addA("trm", { nm: "", rq: true, st: "ยังไม่ลง" }); }}>+ เพิ่ม</Btn>}>🗺️ Training Roadmap</CH><div style={{ padding: 10 }}>{(emp.trm || []).map(function (t) { return (<div key={t.id} style={{ display: "flex", gap: 4, padding: "6px 8px", background: C.bL, borderRadius: 7, marginBottom: 4, alignItems: "center" }}><input value={t.nm || ""} onChange={function (e) { updA("trm", t.id, "nm", e.target.value); }} placeholder="หลักสูตร" style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><select value={t.st || ""} onChange={function (e) { updA("trm", t.id, "st", e.target.value); }} style={{ padding: "2px 4px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 10, fontFamily: ff, outline: "none", cursor: "pointer" }}>{["ผ่านแล้ว", "รออบรม", "ยังไม่ลง", "แนะนำ"].map(function (s) { return <option key={s} value={s}>{s}</option>; })}</select><button onClick={function () { rmA("trm", t.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd>
      </div>

      {/* ═══ IDP Card (Phase 4) — auto-suggest courses by Job Family + PG ═══ */}
      {(function(){
        try {
          var empDept = emp.dept || "";
          var jf = JOB_FAMILIES.find(function(j){ return j.depts.indexOf(empDept) >= 0; }) || null;
          var empPg = emp.lv || "";
          var pgN = parseInt(String(empPg).replace(/[^0-9]/g, ""), 10) || 0;
          var applicable = jf ? coursesForEmployee(emp, jf.id) : [];
          // Filter out completed courses (matched by name from emp.trn)
          var completedNames = (emp.trn || []).map(function(t){ return (t.nm || "").toLowerCase().trim(); }).filter(Boolean);
          var notTaken = applicable.filter(function(c){ return completedNames.indexOf((c.name || "").toLowerCase().trim()) < 0; });
          // Group by type
          var byType = { mandatory: [], role_based: [], development: [], elective: [] };
          notTaken.forEach(function(c){ if (byType[c.type]) byType[c.type].push(c); });
          var totalSuggested = notTaken.length;
          var nMand = byType.mandatory.length;
          return (<Crd style={{ marginTop: 10, padding: 0 }}>
            <CH right={<span style={{ fontSize: 11, color: C.txM }}>{jf ? jf.icon + " " + jf.name : "⚠️ ไม่พบ Job Family"} · PG: {empPg || "—"}</span>}>🎯 IDP — Individual Development Plan (แนะนำหลักสูตรอัตโนมัติ)</CH>
            <div style={{ padding: 14 }}>
              {!jf && <div style={{ padding: 16, background: "#FEF3C7", borderRadius: 8, fontSize: 12, color: "#92400E" }}>⚠️ ไม่สามารถระบุ Job Family ได้จาก department "{empDept}" — กรุณาตรวจสอบข้อมูลแผนกใน Info tab</div>}
              {jf && totalSuggested === 0 && <div style={{ padding: 16, background: "#D1FAE5", borderRadius: 8, fontSize: 12, color: "#065F46" }}>✅ พนักงานคนนี้ผ่านหลักสูตรที่แนะนำสำหรับ {jf.name} ระดับ {empPg} ครบถ้วนแล้ว</div>}
              {jf && totalSuggested > 0 && (<div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 12 }}>
                  <div style={{ padding: 10, background: "#FEE2E2", borderRadius: 6, textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 800, color: "#EF4444" }}>{byType.mandatory.length}</div><div style={{ fontSize: 10, color: "#EF4444", fontWeight: 600 }}>🔴 Mandatory</div></div>
                  <div style={{ padding: 10, background: "#FEF3C7", borderRadius: 6, textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 800, color: "#F59E0B" }}>{byType.role_based.length}</div><div style={{ fontSize: 10, color: "#F59E0B", fontWeight: 600 }}>🟠 Role-based</div></div>
                  <div style={{ padding: 10, background: "#D1FAE5", borderRadius: 6, textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 800, color: "#10B981" }}>{byType.development.length}</div><div style={{ fontSize: 10, color: "#10B981", fontWeight: 600 }}>🟢 Development</div></div>
                  <div style={{ padding: 10, background: "#DBEAFE", borderRadius: 6, textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 800, color: "#3B82F6" }}>{byType.elective.length}</div><div style={{ fontSize: 10, color: "#3B82F6", fontWeight: 600 }}>🔵 Elective</div></div>
                </div>
                {nMand > 0 && <div style={{ padding: 10, background: "#FEE2E2", borderRadius: 6, fontSize: 11.5, color: "#7F1D1D", marginBottom: 10, fontWeight: 600 }}>⚠️ มีหลักสูตร Mandatory {nMand} หลักสูตรที่ยังไม่ผ่าน — ควรลงให้ครบ</div>}
                <div style={{ maxHeight: 360, overflowY: "auto", border: "1px solid " + C.bL, borderRadius: 6 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead><tr style={{ background: C.bL, position: "sticky", top: 0 }}>
                      <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>รหัส</th>
                      <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>หลักสูตรแนะนำ</th>
                      <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>ประเภท</th>
                      <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>ชม.</th>
                      <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>+ Roadmap</th>
                    </tr></thead>
                    <tbody>{["mandatory","role_based","development","elective"].map(function(tp){ return byType[tp].map(function(c){
                      var tmeta = courseTypeMeta(c.type);
                      // Check if already in roadmap
                      var inRoadmap = (emp.trm || []).some(function(r){ return (r.nm || "").toLowerCase().trim() === (c.name || "").toLowerCase().trim(); });
                      return (<tr key={c.id} style={{ borderBottom: "1px solid " + C.bL }}>
                        <td style={{ padding: "7px 10px", fontFamily: "monospace", fontSize: 10.5, fontWeight: 700, color: C.txS }}>{c.code}</td>
                        <td style={{ padding: "7px 10px" }}><div style={{ fontWeight: 600, fontSize: 11.5 }}>{c.name}</div><div style={{ fontSize: 10, color: C.txM }}>{c.desc}</div></td>
                        <td style={{ padding: "7px 10px", textAlign: "center" }}><span style={{ display: "inline-block", padding: "2px 6px", borderRadius: 8, fontSize: 9.5, fontWeight: 700, background: tmeta.b, color: tmeta.c }}>{tmeta.l}</span></td>
                        <td style={{ padding: "7px 10px", textAlign: "center", fontWeight: 700, color: C.g, fontSize: 11.5 }}>{c.hours}</td>
                        <td style={{ padding: "7px 10px", textAlign: "center" }}>
                          {inRoadmap ? <span style={{ fontSize: 10, color: C.g, fontWeight: 700 }}>✓ มีแล้ว</span> : <button onClick={function(){ addA("trm", { nm: c.name, rq: c.type === "mandatory", st: "แนะนำ" }); }} style={{ padding: "3px 8px", background: C.g, color: "#fff", border: "none", borderRadius: 5, fontSize: 10.5, fontWeight: 700, fontFamily: ff, cursor: "pointer" }}>+ เพิ่ม</button>}
                        </td>
                      </tr>);
                    }); })}</tbody>
                  </table>
                </div>
                <div style={{ marginTop: 10, fontSize: 10.5, color: C.txM, textAlign: "right" }}>💡 หลักสูตรกรองตาม Job Family และ Pay Grade ของพนักงาน · กดปุ่ม "+ เพิ่ม" เพื่อบรรจุลง Training Roadmap</div>
              </div>)}
            </div>
          </Crd>);
        } catch (e) {
          return (<Crd style={{ marginTop: 10, padding: 16, background: "#FEE2E2" }}><div style={{ fontSize: 12, color: C.r }}>⚠️ IDP Error: {String(e.message || e)}</div></Crd>);
        }
      })()}

      {/* ═══ FM 14 Modal ═══ */}
      {fm14Open && (<div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }} onClick={function(){ setFm14Open(false); }}>
        <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 980, maxHeight: "92vh", display: "flex", flexDirection: "column", fontFamily: ff }} onClick={function(e){ e.stopPropagation(); }}>
          {/* Header */}
          <div style={{ padding: "14px 18px", borderBottom: "1px solid " + C.border, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: C.g }}>📋 FM 14 — บันทึกการฝึกอบรม</div>
              <div style={{ fontSize: 11, color: C.txM, marginTop: 2 }}>ISO Training Record Form Rev.03 Ref.HR-P-01</div>
            </div>
            <button onClick={function(){ setFm14Open(false); }} style={{ background: "none", border: "none", fontSize: 20, color: C.txM, cursor: "pointer" }}>✕</button>
          </div>

          {/* Body — scroll area */}
          <div style={{ padding: 16, overflowY: "auto", flex: 1 }}>
            {/* Form template chooser (logo + company name on printed form only) */}
            <div style={{ fontSize: 10.5, color: C.txM, marginBottom: 5, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>📝 รูปแบบฟอร์ม (เลือกโลโก้และชื่อบริษัทที่จะปรากฏบนเอกสาร)</div>
            <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
              {["SYNTECH", "SYNINNO"].map(function(c){
                var active = fm14.company === c;
                var brand = c === "SYNINNO" ? "#1FA9DF" : "#1D6B35";
                return (<button key={c} onClick={function(){ setFm14(Object.assign({}, fm14, { company: c })); }} style={{
                  flex: 1, padding: "10px 14px", borderRadius: 8,
                  border: active ? "2px solid " + brand : "1.5px solid " + C.border,
                  background: active ? brand + "15" : "#fff",
                  color: active ? brand : C.tx, fontFamily: ff, fontSize: 13, fontWeight: 800, cursor: "pointer"
                }}>{c === "SYNTECH" ? "🏢 SYNTECH (Synergy Technology)" : "🏢 SYNINNO (Synergy Innovation)"}</button>);
              })}
            </div>

            {/* Top inputs */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>หัวข้อเรื่อง *</label>
                <input value={fm14.topic} onChange={function(e){ setFm14(Object.assign({}, fm14, { topic: e.target.value })); }} placeholder="เช่น ISO 9001 Awareness" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", marginTop: 3 }} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>ผู้ฝึกอบรม *</label>
                <input value={fm14.instructor} onChange={function(e){ setFm14(Object.assign({}, fm14, { instructor: e.target.value })); }} placeholder="ชื่อวิทยากร" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", marginTop: 3 }} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>สถานที่ฝึกอบรม</label>
                <input value={fm14.location} onChange={function(e){ setFm14(Object.assign({}, fm14, { location: e.target.value })); }} placeholder="เช่น ห้องประชุมใหญ่" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", marginTop: 3 }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>วันที่</label>
                  <input value={fm14.date} onChange={function(e){ setFm14(Object.assign({}, fm14, { date: e.target.value })); }} placeholder="dd/mm/yyyy" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", marginTop: 3 }} />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>เวลา</label>
                  <input value={fm14.time} onChange={function(e){ setFm14(Object.assign({}, fm14, { time: e.target.value })); }} placeholder="09:00-12:00" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", marginTop: 3 }} />
                </div>
              </div>
            </div>

            {/* Train type + Eval method */}
            <div style={{ display: "flex", gap: 16, padding: "8px 10px", background: C.bL, borderRadius: 6, marginBottom: 12, fontSize: 12, flexWrap: "wrap" }}>
              <div>
                <b style={{ marginRight: 8 }}>ประเภท:</b>
                {[["inHouse", "IN HOUSE"], ["public", "PUBLIC"]].map(function(t){
                  return (<label key={t[0]} style={{ marginRight: 10, cursor: "pointer" }}>
                    <input type="radio" name="fm14type" checked={fm14.trainType === t[0]} onChange={function(){ setFm14(Object.assign({}, fm14, { trainType: t[0] })); }} /> {t[1]}
                  </label>);
                })}
              </div>
              <div>
                <b style={{ marginRight: 8 }}>เกณฑ์ประเมิน:</b>
                {["1.1", "1.2", "1.3"].map(function(m){
                  return (<label key={m} style={{ marginRight: 10, cursor: "pointer" }}>
                    <input type="radio" name="fm14eval" checked={fm14.evalMethod === m} onChange={function(){ setFm14(Object.assign({}, fm14, { evalMethod: m })); }} /> {m}
                  </label>);
                })}
              </div>
            </div>

            {/* Employee selector — ALL companies by default */}
            <div style={{ borderTop: "1px solid " + C.border, paddingTop: 10 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
                <div style={{ fontSize: 13, fontWeight: 800 }}>👥 เลือกพนักงานที่เข้าอบรม
                  <Tag color={C.g} bg={C.gL} style={{ marginLeft: 8 }}>เลือกแล้ว {nSelected} คน</Tag>
                  <span style={{ fontSize: 11, color: C.txM, marginLeft: 8 }}>(แสดง {visibleEmps.length} / {emps.length} คน)</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <select value={coFilter} onChange={function(e){ setFm14(Object.assign({}, fm14, { companyFilter: e.target.value })); }} style={{ padding: "6px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                    <option value="ALL">🏢 ทุกบริษัท</option>
                    {COMPANIES.map(function(co){ return <option key={co.code} value={co.code}>{co.code} — {co.name}</option>; })}
                  </select>
                  <input value={fm14.search} onChange={function(e){ setFm14(Object.assign({}, fm14, { search: e.target.value })); }} placeholder="🔍 ค้นหา ชื่อ / รหัส / แผนก" style={{ padding: "6px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", width: 200 }} />
                  <button onClick={selectAllVisible} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid " + C.g, background: "#fff", color: C.g, fontFamily: ff, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>✓ เลือกทั้งหมดที่เห็น</button>
                  <button onClick={clearAllSelected} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid " + C.r, background: "#fff", color: C.r, fontFamily: ff, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>✕ ล้าง</button>
                </div>
              </div>
              <div style={{ maxHeight: 280, overflowY: "auto", border: "1px solid " + C.border, borderRadius: 6 }}>
                {visibleEmps.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: C.txM, fontSize: 12 }}>ไม่พบพนักงาน</div>
                ) : visibleEmps.map(function(e){
                  var checked = (fm14.selectedIds || []).indexOf(e.id) >= 0;
                  var coObj = getCompany(e.company);
                  return (<label key={e.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", borderBottom: "1px solid " + C.bL, cursor: "pointer", background: checked ? C.gL : "#fff" }}>
                    <input type="checkbox" checked={checked} onChange={function(){ toggleId(e.id); }} />
                    <span style={{ fontSize: 11, color: C.txM, minWidth: 70 }}>{e.ec || "—"}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, flex: 1 }}>{e.name || "—"}</span>
                    {coObj && <Tag color={coObj.color} bg={coObj.bg} style={{ fontSize: 9, minWidth: 60, textAlign: "center" }}>{coObj.code}</Tag>}
                    <span style={{ fontSize: 11, color: C.txM, minWidth: 130 }}>{e.pos || ""}</span>
                    <span style={{ fontSize: 11, color: C.txS, minWidth: 90 }}>{e.dept || ""}</span>
                  </label>);
                })}
              </div>
            </div>
          </div>

          {/* Footer — actions */}
          <div style={{ padding: "12px 18px", borderTop: "1px solid " + C.border, background: C.bL }}>
            {/* Save Session toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10, fontSize: 12, color: C.tx }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontWeight: 600 }}>
                <input type="checkbox" checked={fm14.saveSession !== false} onChange={function(e){ setFm14(Object.assign({}, fm14, { saveSession: e.target.checked })); }} />
                💾 บันทึกเป็น Training Session (ดูภายหลังที่เมนู "📚 อบรม")
              </label>
            </div>
            {/* FM 11 row */}
            <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
              <span style={{ fontSize: 11, color: C.txM, marginRight: 4 }}>FM 11 (ใบประเมินวิทยากร):</span>
              <button onClick={fm14GenFM11Excel} style={{ padding: "7px 14px", background: "#fff", color: "#107C41", border: "1px solid #107C41", borderRadius: 6, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>📥 Excel</button>
              <button onClick={fm14GenFM11HTML} style={{ padding: "7px 14px", background: "#fff", color: meta.brand, border: "1px solid " + meta.brand, borderRadius: 6, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>🖨️ พิมพ์ FM 11</button>
              <span style={{ fontSize: 10, color: C.txS, marginLeft: 4 }}>(แจกพนักงานเขียนหลังคลาส)</span>
            </div>
            {/* FM 14 row */}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", alignItems: "center" }}>
              <button onClick={function(){ setFm14Open(false); }} style={{ padding: "10px 18px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 7, fontFamily: ff, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>ยกเลิก</button>
              <button onClick={function(){
                if (nSelected === 0) { alert("กรุณาเลือกพนักงานอย่างน้อย 1 คน"); return; }
                fm14GenExcel();
                if (fm14.saveSession !== false) fm14SaveSession();
              }} style={{ padding: "10px 18px", background: "#fff", color: "#107C41", border: "1.5px solid #107C41", borderRadius: 7, fontFamily: ff, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>📥 FM 14 Excel</button>
              <button onClick={function(){
                if (nSelected === 0) { alert("กรุณาเลือกพนักงานอย่างน้อย 1 คน"); return; }
                fm14GenHTML();
                if (fm14.saveSession !== false) fm14SaveSession();
              }} style={{ padding: "10px 18px", background: meta.brand, color: "#fff", border: "none", borderRadius: 7, fontFamily: ff, fontSize: 12, fontWeight: 800, cursor: "pointer" }}>🖨️ พิมพ์ FM 14 + บันทึก</button>
            </div>
          </div>
        </div>
      </div>)}
    </div>);
  }

  function TComp() { if (!emp) return null; var tc = ((emp.sal || 0) + (emp.pa || 0) + (emp.dil || 0)) * 12; return (<div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 10 }}>{[["เงินเดือน", "sal", C.g], ["ค่าตำแหน่ง", "pa", C.b], ["เบี้ยขยัน", "dil", C.t], ["OT(ชม.)", "ot", C.o]].map(function (x) { return (<Crd key={x[1]} style={{ padding: 12 }}><div style={{ fontSize: 10, color: C.txM }}>{x[0]}</div><input type="number" value={emp[x[1]] || 0} onChange={function (e) { upd(x[1], Number(e.target.value)); }} style={{ fontSize: 18, fontWeight: 800, color: x[2], border: "none", background: "transparent", fontFamily: ff, outline: "none", width: "100%" }} /></Crd>); })}</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <div>
        {/* ═══ ANNUAL SALARY + PERFORMANCE ═══ */}
        <Crd style={{ marginBottom: 10 }}><CH right={<Btn v="primary" onClick={function () { addA("salH", { dt: "", amt: 0, prevAmt: 0, pct: 0, score: 0, grade: "", nt: "" }); }}>+ เพิ่ม</Btn>}>📈 ประวัติเงินเดือน & Performance</CH>
          <div style={{ padding: 10 }}>{(emp.salH || []).map(function (sh) { return (<div key={sh.id} style={{ padding: 10, background: C.bL, borderRadius: 8, marginBottom: 6, border: sh.grade && sh.grade.indexOf("A") === 0 ? "1.5px solid " + C.g + "40" : "none" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ fontSize: 12, fontWeight: 700 }}>📅 {sh.dt || "—"}</span><button onClick={function(){rmA("salH",sh.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>ช่วงเวลา</span><input value={sh.dt || ""} onChange={function (e) { updA("salH", sh.id, "dt", e.target.value); }} placeholder="ปี-เดือน" style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>เดิม</span><input type="number" value={sh.prevAmt || 0} onChange={function (e) { updA("salH", sh.id, "prevAmt", Number(e.target.value)); }} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>ใหม่</span><input type="number" value={sh.amt || 0} onChange={function (e) { var newAmt = Number(e.target.value); var pctVal = sh.prevAmt > 0 ? Math.round(((newAmt - sh.prevAmt) / sh.prevAmt * 100) * 10) / 10 : 0; var arr = (emp.salH || []).slice(); for (var ai = 0; ai < arr.length; ai++) { if (arr[ai].id === sh.id) { arr[ai] = Object.assign({}, arr[ai], { amt: newAmt, pct: pctVal }); break; } } upd("salH", arr); }} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>ปรับ %</span><span style={{ fontSize: 12, fontWeight: 800, color: (sh.pct || 0) > 0 ? C.g : C.txM }}>{sh.pct || 0}%</span></div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>Score</span><input type="number" value={sh.score || 0} onChange={function (e) { var sc = Number(e.target.value); var arr = (emp.salH || []).slice(); for (var ai = 0; ai < arr.length; ai++) { if (arr[ai].id === sh.id) { arr[ai] = Object.assign({}, arr[ai], { score: sc, grade: getGrade(sc) }); break; } } upd("salH", arr); }} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>Grade</span><span style={{ fontSize: 14, fontWeight: 800, color: gradeColor(sh.grade), background: gradeColor(sh.grade) + "15", padding: "2px 10px", borderRadius: 6 }}>{sh.grade || "—"}</span></div>
            </div>
            <div style={{ display: "flex", gap: 4, alignItems: "center", marginTop: 4 }}><span style={{ fontSize: 10, color: C.txM, minWidth: 50 }}>หมายเหตุ</span><input value={sh.nt || ""} onChange={function (e) { updA("salH", sh.id, "nt", e.target.value); }} style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
          </div>); })}</div>
        </Crd>

        {/* ═══ PROMOTION HISTORY ═══ */}
        <Crd style={{ marginBottom: 10 }}><CH right={<Btn v="primary" onClick={function () { addA("promo", { dt: "", fromPos: "", toPos: "", fromLv: "", toLv: "", nt: "" }); }}>+ เพิ่ม</Btn>}>🚀 ประวัติ Promote / เลื่อนตำแหน่ง</CH>
          <div style={{ padding: 10 }}>{(emp.promo || []).map(function (pr) { return (<div key={pr.id} style={{ padding: 8, background: C.bL, borderRadius: 8, marginBottom: 6, borderLeft: "3px solid " + C.g }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><span style={{ fontSize: 11, fontWeight: 700 }}>🚀</span><button onClick={function(){rmA("promo",pr.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>
            {[["วันที่","dt"],["ตำแหน่งเดิม","fromPos"],["ตำแหน่งใหม่","toPos"],["ระดับเดิม","fromLv"],["ระดับใหม่","toLv"],["หมายเหตุ","nt"]].map(function(x){return(<div key={x[1]} style={{display:"flex",gap:4,marginBottom:2,alignItems:"center"}}><span style={{fontSize:10,color:C.txM,minWidth:55}}>{x[0]}</span><input value={pr[x[1]]||""} onChange={function(e){updA("promo",pr.id,x[1],e.target.value);}} style={{flex:1,padding:"2px 5px",borderRadius:5,border:"1px solid "+C.border,fontSize:11,fontWeight:600,fontFamily:ff,outline:"none"}}/></div>);})}
          </div>); })}{(emp.promo || []).length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มี</div>}</div>
        </Crd>

        <Crd><CH right={<Btn v="primary" onClick={function () { addA("bon", { yr: 2025, mo: 0 }); }}>+ เพิ่ม</Btn>}>🎁 โบนัส</CH><div style={{ padding: 10 }}>{(emp.bon || []).map(function (b) { return (<div key={b.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}><span style={{ fontSize: 11 }}>ปี</span><input type="number" value={b.yr || 0} onChange={function (e) { updA("bon", b.id, "yr", Number(e.target.value)); }} style={{ width: 50, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><span style={{ fontSize: 11 }}>→</span><input type="number" step="0.5" value={b.mo || 0} onChange={function (e) { updA("bon", b.id, "mo", Number(e.target.value)); }} style={{ width: 40, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><span style={{ fontSize: 11 }}>เดือน</span><button onClick={function () { rmA("bon", b.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd>
      </div>
      <div>
        {/* ═══ ข้อมูลสวัสดิการ - บัญชี/ประกัน ═══ */}
        <Crd style={{ marginBottom: 10 }}><CH>🏦 บัญชี / ประกัน</CH><div style={{ padding: "2px 14px" }}><EF icon="🏥" label="รพ.ประกันสังคม" value={emp.ssh} onChange={function (v) { upd("ssh", v); }} /><EF icon="🔢" label="เลข สปส." value={emp.ssn} onChange={function (v) { upd("ssn", v); }} /><EF icon="🛡️" label="ประกันกลุ่ม" value={emp.ins} onChange={function (v) { upd("ins", v); }} /><EF icon="💰" label="PVD (%)" value={emp.pvd} onChange={function (v) { upd("pvd", v); }} type="number" /><EF icon="🏦" label="ธนาคาร" value={emp.bk} onChange={function (v) { upd("bk", v); }} /><EF icon="🔢" label="เลขบัญชี" value={emp.ba} onChange={function (v) { upd("ba", v); }} /></div></Crd>

        {/* ═══ GRADE TABLE ═══ */}
        <Crd><CH>📋 เกณฑ์ Performance Grade</CH><div style={{ padding: 10 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}><thead><tr style={{ background: C.bL }}><th style={{ padding: "4px 8px", textAlign: "left", borderBottom: "1px solid " + C.border }}>Score</th><th style={{ padding: "4px 8px", textAlign: "center", borderBottom: "1px solid " + C.border }}>Grade</th></tr></thead>
          <tbody>{GRADE_TABLE.map(function(g,i){return(<tr key={i} style={{ borderBottom: "1px solid " + C.bL }}><td style={{ padding: "3px 8px" }}>{g.min === 93 ? "> 92.99" : g.min + " - " + g.max}</td><td style={{ padding: "3px 8px", textAlign: "center", fontWeight: 800, color: gradeColor(g.g) }}>{g.g}</td></tr>);})}</tbody></table>
        </div></Crd>
      </div>
    </div>

    {/* ═══ WELFARE & BENEFITS (อ่านอย่างเดียว — แก้ไข catalog ที่ Compensation Dashboard) ═══ */}
    {(function(){
      var cost = calcEmpCost(emp, companyBenefits);
      var effective = getEffectiveBenefits(emp, companyBenefits);
      var byCat = {};
      effective.forEach(function(b){
        var c = b.cat || "perks"; if (!byCat[c]) byCat[c] = []; byCat[c].push(b);
      });
      var canEditCatalog = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr" || effectiveRoleKey === "faMgr");
      return (<Crd style={{ marginTop: 12 }}>
        <CH right={canEditCatalog ? (<button onClick={function(){ setView("compDash"); }} title="เปิดหน้า Compensation Dashboard เพื่อจัดการ catalog" style={{ padding: "5px 12px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 500, cursor: "pointer" }}>⚙️ จัดการ Catalog →</button>) : null}>🛡️ สวัสดิการ / Welfare & Benefits ({effective.length} รายการที่ได้รับ จาก {companyBenefits.length} ทั้งหมด)</CH>
        <div style={{ padding: 12 }}>
          {effective.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12, background: C.bL, borderRadius: 8 }}>
              พนักงานคนนี้ยังไม่ได้รับสวัสดิการใด ๆ — ไปที่ <b>💰 เงินเดือน+สวัสดิการ</b> เพื่อจัดการ catalog
            </div>
          ) : (<>
            {/* Cost summary */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 12 }}>
              <div style={{ padding: "10px 12px", background: C.bL, borderRadius: 8 }}>
                <div style={{ fontSize: 10, color: C.txM }}>Cash / เดือน</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.tx }}>฿{cost.cashMonth.toLocaleString()}</div>
                <div style={{ fontSize: 9.5, color: C.txS }}>เงินเดือน + ค่าตำแหน่ง + เบี้ยขยัน</div>
              </div>
              <div style={{ padding: "10px 12px", background: "#FEF3C7", borderRadius: 8 }}>
                <div style={{ fontSize: 10, color: C.txM }}>Benefit / เดือน</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#92400E" }}>฿{cost.benefitMonth.toLocaleString()}</div>
                <div style={{ fontSize: 9.5, color: C.txS }}>{effective.filter(function(b){ return b.freq === "monthly"; }).length} รายการต่อเดือน</div>
              </div>
              <div style={{ padding: "10px 12px", background: "#E6F1FB", borderRadius: 8 }}>
                <div style={{ fontSize: 10, color: C.txM }}>Benefit / ปี</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#185FA5" }}>฿{(cost.benefitYear + cost.benefitOneTime).toLocaleString()}</div>
                <div style={{ fontSize: 9.5, color: C.txS }}>รายปี + ครั้งเดียว</div>
              </div>
              <div style={{ padding: "10px 12px", background: C.gL, borderRadius: 8, border: "1.5px solid " + C.g + "40" }}>
                <div style={{ fontSize: 10, color: C.txM }}>Total Cost / ปี (CTC)</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: C.g }}>฿{cost.totalYear.toLocaleString()}</div>
                <div style={{ fontSize: 9.5, color: C.txS }}>+ โบนัส ฿{cost.bonusYear.toLocaleString()}</div>
              </div>
            </div>

            {/* Benefits list grouped by category */}
            {Object.keys(BENEFIT_CATEGORIES).filter(function(c){ return byCat[c] && byCat[c].length > 0; }).map(function(cat){
              var meta = BENEFIT_CATEGORIES[cat];
              var items = byCat[cat];
              return (<div key={cat} style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: meta.color, marginBottom: 5, letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  {meta.icon} {meta.l} · {meta.en} ({items.length})
                </div>
                <div style={{ display: "grid", gap: 4 }}>
                  {items.map(function(b){
                    var amt = resolveBenefitAmount(b, emp);
                    var freqLbl = (BENEFIT_FREQ[b.freq] || BENEFIT_FREQ.monthly).l;
                    return (<div key={b.id} style={{
                      display: "grid", gridTemplateColumns: "32px 1.6fr 130px 90px 70px", gap: 8,
                      padding: "8px 10px", background: "#fff",
                      borderLeft: "3px solid " + meta.color, borderRadius: "0 5px 5px 0",
                      border: "1px solid " + C.border, alignItems: "center", fontSize: 12,
                    }}>
                      <span style={{ fontSize: 16, textAlign: "center" }}>{b.icon || meta.icon}</span>
                      <span style={{ fontWeight: 600, color: C.tx }}>{b.name}{b.formula && <span style={{ fontSize: 9, color: C.txM, marginLeft: 5, fontWeight: 400 }}>(สูตรอัตโนมัติ)</span>}</span>
                      <span style={{ textAlign: "right", color: meta.color, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>฿{amt.toLocaleString()}</span>
                      <span style={{ fontSize: 11, color: C.txS }}>{freqLbl}</span>
                      <span style={{ fontSize: 10, color: C.txM, textAlign: "right" }}>{b.scope === "all" ? "ทุกคน" : "เฉพาะกลุ่ม"}</span>
                    </div>);
                  })}
                </div>
              </div>);
            })}
          </>)}

          {/* ═══ CATALOG MANAGEMENT (in-profile) — Admin จัดการ catalog ได้จากที่นี่เลย ═══ */}
          {canEditCatalog && (<div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px dashed " + C.border }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: C.tx, letterSpacing: "-0.005em" }}>📋 จัดการสวัสดิการ (Catalog)</div>
                <div style={{ fontSize: 10.5, color: C.txM, marginTop: 2 }}>ติ๊ก ✓ เพื่อกำหนดว่า <b>{emp.name}</b> ได้รับสวัสดิการนี้หรือไม่ · แก้ไข catalog มีผลต่อทุกคนทันที</div>
              </div>
              <button onClick={function(){
                setBenefitModal({ mode: "add", item: { id: "ben_" + Math.random().toString(36).slice(2,9), name: "", cat: "perks", amount: 0, freq: "monthly", icon: "🎁", scope: "all", empIds: [] } });
              }} style={{ padding: "6px 12px", background: C.g, color: "#fff", border: "none", borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                + เพิ่มสวัสดิการใหม่
              </button>
            </div>
            <div style={{ overflow: "auto", border: "1px solid " + C.border, borderRadius: 6 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
                <thead>
                  <tr style={{ background: C.bL }}>
                    <th style={{ padding: "7px 8px", textAlign: "center", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", width: 60 }}>ได้รับ</th>
                    <th style={{ padding: "7px 8px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>Benefit</th>
                    <th style={{ padding: "7px 8px", textAlign: "right", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>ราคา</th>
                    <th style={{ padding: "7px 8px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>ความถี่</th>
                    <th style={{ padding: "7px 8px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>Scope ปัจจุบัน</th>
                    <th style={{ padding: "7px 8px", textAlign: "center", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", width: 90 }}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {companyBenefits.map(function(b){
                    var meta = BENEFIT_CATEGORIES[b.cat] || BENEFIT_CATEGORIES.perks;
                    var isSelectScope = b.scope === "select";
                    var inSelected = (b.empIds || []).indexOf(emp.id) >= 0;
                    var isEffective = !isSelectScope || inSelected;
                    var amt = resolveBenefitAmount(b, emp);
                    function toggleEmpEligibility(){
                      if (isSelectScope) {
                        // toggle this employee in/out of empIds
                        setCompanyBenefits(function(prev){
                          return prev.map(function(x){
                            if (x.id !== b.id) return x;
                            var ids = (x.empIds || []).slice();
                            var i = ids.indexOf(emp.id);
                            if (i >= 0) ids.splice(i, 1); else ids.push(emp.id);
                            return Object.assign({}, x, { empIds: ids });
                          });
                        });
                      } else {
                        // scope = "all" → asking to exclude this person
                        if (!confirm("สวัสดิการนี้กำลังให้ทุกคน\nต้องการเปลี่ยนเป็น 'เฉพาะคน' และเอา " + emp.name + " ออก?")) return;
                        var allIds = emps.filter(function(x){ return !(x.resign && x.resign.date) && x.id !== emp.id; }).map(function(x){ return x.id; });
                        setCompanyBenefits(function(prev){
                          return prev.map(function(x){
                            if (x.id !== b.id) return x;
                            return Object.assign({}, x, { scope: "select", empIds: allIds });
                          });
                        });
                      }
                    }
                    return (<tr key={b.id} style={{ borderBottom: "1px solid " + C.bL, background: isEffective ? "#fff" : "#F9FAFB" }}>
                      <td style={{ padding: "7px 8px", textAlign: "center" }}>
                        <input type="checkbox" checked={isEffective} onChange={toggleEmpEligibility} title={isSelectScope ? "ติ๊กเพื่อให้/ไม่ให้สวัสดิการนี้" : "ตอนนี้เป็น 'ทุกคน' — ติ๊กออกเพื่อแยกออก"} style={{ accentColor: meta.color, cursor: "pointer", width: 16, height: 16 }} />
                      </td>
                      <td style={{ padding: "7px 8px" }}>
                        <span style={{ fontSize: 13, marginRight: 5 }}>{b.icon || meta.icon}</span>
                        <span style={{ color: isEffective ? C.tx : C.txM, fontWeight: 500 }}>{b.name}</span>
                        {b.formula && <span style={{ fontSize: 9, color: C.txM, marginLeft: 5, fontStyle: "italic" }}>(สูตร)</span>}
                        <div style={{ fontSize: 9.5, color: C.txM, marginTop: 1 }}>
                          <span style={{ padding: "1px 6px", background: meta.color + "12", color: meta.color, borderRadius: 8, fontWeight: 600 }}>{meta.icon} {meta.l}</span>
                        </div>
                      </td>
                      <td style={{ padding: "7px 8px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: isEffective ? meta.color : C.txM, fontWeight: 600 }}>
                        ฿{amt.toLocaleString()}
                      </td>
                      <td style={{ padding: "7px 8px", color: C.txS, fontSize: 11 }}>{(BENEFIT_FREQ[b.freq] || BENEFIT_FREQ.monthly).l}</td>
                      <td style={{ padding: "7px 8px" }}>
                        {b.scope === "all" ? (
                          <span style={{ padding: "1px 8px", background: C.gL, color: C.g, borderRadius: 10, fontSize: 10, fontWeight: 700 }}>ทุกคน</span>
                        ) : (
                          <span style={{ padding: "1px 8px", background: "#FEF3C7", color: "#92400E", borderRadius: 10, fontSize: 10, fontWeight: 700 }}>เฉพาะ {(b.empIds || []).length} คน</span>
                        )}
                      </td>
                      <td style={{ padding: "7px 8px", textAlign: "center" }}>
                        <button onClick={function(){ setBenefitModal({ mode: "edit", item: Object.assign({}, b) }); }} title="แก้ไข" style={{ padding: "2px 7px", background: "transparent", color: C.tx, border: "1px solid " + C.border, borderRadius: 3, fontFamily: ff, fontSize: 10, cursor: "pointer", marginRight: 3 }}>✏️</button>
                        <button onClick={function(){
                          if (!confirm("ลบสวัสดิการ \"" + b.name + "\" ออกจากระบบ?\n(ของพนักงานทุกคนที่ได้รับ จะหายทั้งหมด)")) return;
                          setCompanyBenefits(function(prev){ return prev.filter(function(x){ return x.id !== b.id; }); });
                        }} title="ลบจาก catalog" style={{ padding: "2px 7px", background: "transparent", color: C.r, border: "1px solid " + C.r + "55", borderRadius: 3, fontFamily: ff, fontSize: 10, cursor: "pointer" }}>✕</button>
                      </td>
                    </tr>);
                  })}
                </tbody>
              </table>
              {companyBenefits.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 11.5 }}>ยังไม่มีสวัสดิการใน catalog — กดปุ่ม "+ เพิ่มสวัสดิการใหม่" ด้านบน</div>}
            </div>
            <div style={{ marginTop: 8, fontSize: 10, color: C.txM, fontStyle: "italic" }}>
              💡 Tip: ติ๊กออกจาก "ทุกคน" → ระบบจะถามและเปลี่ยน scope เป็น "เฉพาะคน" ให้อัตโนมัติ (เอาคนนี้ออก, คนอื่นยังได้)
            </div>
          </div>)}
        </div>
      </Crd>);
    })()}

    {/* Bottom: Total Cost summary (legacy compatible) */}
    <div style={{ marginTop: 10, padding: 12, background: C.gL, borderRadius: 10, textAlign: "center" }}>
      <span style={{ fontSize: 11, color: C.txM }}>💰 Total Cost (เก่า — Cash only) / ปี</span>
      <div style={{ fontSize: 22, fontWeight: 800, color: C.g }}>฿{tc.toLocaleString()}</div>
    </div>
  </div>); }

  function TKpi() { if (!emp) return null; return (<div><div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 10 }}>{[["Corporate (75%)", "ck", C.t], ["Individual (25%)", "ik", C.b], ["TOTAL", "tk", C.g]].map(function (x) { return (<Crd key={x[1]} style={{ padding: 14, display: "flex", alignItems: "center", gap: 10 }}><Ring pct={emp[x[1]] || 0} sz={50} sw={4} color={x[2]}><span style={{ fontSize: 12, fontWeight: 800, color: x[2] }}>{Math.round(emp[x[1]] || 0)}</span></Ring><div><div style={{ fontSize: 10, color: C.txM }}>{x[0]}</div><input type="number" value={emp[x[1]] || 0} onChange={function (e) { upd(x[1], Number(e.target.value)); }} style={{ fontSize: 18, fontWeight: 800, color: x[2], border: "none", background: "transparent", fontFamily: ff, outline: "none", width: 70 }} /></div></Crd>); })}</div><Crd><CH right={<Btn v="primary" onClick={function () { addA("kH", { yr: 2025, sc: 0, gr: "" }); }}>+ เพิ่ม</Btn>}>📊 Performance History</CH><div style={{ padding: 10 }}>{(emp.kH || []).map(function (k) { return (<div key={k.id} style={{ display: "flex", gap: 6, padding: "6px 10px", background: C.bL, borderRadius: 8, marginBottom: 4, alignItems: "center" }}><input type="number" value={k.yr || 0} onChange={function (e) { updA("kH", k.id, "yr", Number(e.target.value)); }} style={{ width: 50, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontWeight: 700, fontFamily: ff, outline: "none" }} /><span style={{ fontSize: 11 }}>Score:</span><input type="number" value={k.sc || 0} onChange={function (e) { updA("kH", k.id, "sc", Number(e.target.value)); }} style={{ width: 50, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontWeight: 700, fontFamily: ff, outline: "none" }} /><div style={{ flex: 1 }}><Bar pct={k.sc || 0} color={(k.sc || 0) >= 80 ? C.g : (k.sc || 0) >= 60 ? C.y : C.r} /></div><input value={k.gr || ""} onChange={function (e) { updA("kH", k.id, "gr", e.target.value); }} placeholder="Grade" style={{ width: 35, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontWeight: 700, fontFamily: ff, outline: "none", textAlign: "center" }} /><button onClick={function () { rmA("kH", k.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd></div>); }

  function TCareer() { if (!emp) return null; return (<Crd><CH right={<Btn v="primary" onClick={function () { addA("cp", { ti: "", st: "next", yr: "", rq: "" }); }}>+ เพิ่ม</Btn>}>🛤️ Career Path</CH><div style={{ padding: 12 }}>{(emp.cp || []).map(function (c) { return (<div key={c.id} style={{ padding: 10, background: c.st === "current" ? C.gL : C.bL, borderRadius: 10, marginBottom: 8 }}><div style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}><select value={c.st || "next"} onChange={function (e) { updA("cp", c.id, "st", e.target.value); }} style={{ padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 10, fontFamily: ff, outline: "none", cursor: "pointer" }}><option value="current">🟢 ปัจจุบัน</option><option value="next">🟡 ถัดไป</option><option value="future">⚪ อนาคต</option></select><input value={c.ti || ""} onChange={function (e) { updA("cp", c.id, "ti", e.target.value); }} placeholder="ตำแหน่ง" style={{ flex: 1, padding: "2px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 13, fontWeight: 700, fontFamily: ff, outline: "none" }} /><input value={c.yr || ""} onChange={function (e) { updA("cp", c.id, "yr", e.target.value); }} placeholder="ปี" style={{ width: 80, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /><button onClick={function () { rmA("cp", c.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div><input value={c.rq || ""} onChange={function (e) { updA("cp", c.id, "rq", e.target.value); }} placeholder="Requirements (คั่นด้วย ,)" style={{ width: "100%", padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>); })}{(emp.cp || []).length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM }}>ยังไม่มี</div>}</div></Crd>); }

  function TER() { if (!emp) return null; return (<Crd><CH right={<Btn v="primary" onClick={function () { addA("er", { dt: new Date().toISOString().slice(0, 10), tp: "ให้คำปรึกษา", det: "" }); }}>+ เพิ่ม</Btn>}>🤝 Employee Relations</CH><div style={{ padding: 10 }}>{(emp.er || []).map(function (r) { return (<div key={r.id} style={{ display: "flex", gap: 4, padding: "6px 8px", background: C.bL, borderRadius: 7, marginBottom: 4, alignItems: "center", flexWrap: "wrap" }}><input type="date" value={r.dt || ""} onChange={function (e) { updA("er", r.id, "dt", e.target.value); }} style={{ width: 110, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /><select value={r.tp || ""} onChange={function (e) { updA("er", r.id, "tp", e.target.value); }} style={{ padding: "2px 4px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 10, fontFamily: ff, outline: "none", cursor: "pointer" }}>{["รางวัล", "ให้คำปรึกษา", "ตักเตือน", "ใบเตือน", "ข้อร้องเรียน", "ย้ายแผนก", "เลื่อนตำแหน่ง"].map(function (t) { return <option key={t} value={t}>{t}</option>; })}</select><input value={r.det || ""} onChange={function (e) { updA("er", r.id, "det", e.target.value); }} placeholder="รายละเอียด" style={{ flex: 1, minWidth: 100, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none" }} /><button onClick={function () { rmA("er", r.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}{(emp.er || []).length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มี</div>}</div></Crd>); }

  function TEngage() { if (!emp) return null; return (<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}><div><Crd style={{ marginBottom: 10, padding: 16, textAlign: "center" }}><div style={{ fontSize: 12, color: C.txM, marginBottom: 6 }}>💚 Engagement Score</div><Ring pct={((emp.egs || 0) / 5) * 100} sz={70} sw={5} color={(emp.egs || 0) >= 4 ? C.g : C.y}><span style={{ fontSize: 18, fontWeight: 800, color: (emp.egs || 0) >= 4 ? C.g : C.y }}>{Number(emp.egs || 0).toFixed(1)}</span></Ring><div style={{ marginTop: 8 }}><input type="range" min={0} max={5} step={0.1} value={emp.egs || 0} onChange={function (e) { upd("egs", Number(e.target.value)); }} style={{ width: 120, accentColor: C.g, cursor: "pointer" }} /></div></Crd><Crd><CH right={<Btn v="primary" onClick={function () { addA("egH", { yr: 2025, sc: 0 }); }}>+ เพิ่ม</Btn>}>📊 History</CH><div style={{ padding: 10 }}>{(emp.egH || []).map(function (h) { return (<div key={h.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}><input type="number" value={h.yr || 0} onChange={function (e) { updA("egH", h.id, "yr", Number(e.target.value)); }} style={{ width: 50, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 700, fontFamily: ff, outline: "none" }} /><input type="number" step="0.1" value={h.sc || 0} onChange={function (e) { updA("egH", h.id, "sc", Number(e.target.value)); }} style={{ width: 45, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontWeight: 700, fontFamily: ff, outline: "none" }} /><div style={{ flex: 1 }}><Bar pct={((h.sc || 0) / 5) * 100} color={(h.sc || 0) >= 4 ? C.g : C.y} /></div><button onClick={function () { rmA("egH", h.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd></div><Crd><CH right={<Btn v="primary" onClick={function () { addA("act", { nm: "" }); }}>+ เพิ่ม</Btn>}>🎉 กิจกรรม</CH><div style={{ padding: 10 }}>{(emp.act || []).map(function (a) { return (<div key={a.id} style={{ display: "flex", gap: 4, marginBottom: 4, alignItems: "center" }}><span>🎪</span><input value={a.nm || ""} onChange={function (e) { updA("act", a.id, "nm", e.target.value); }} placeholder="ชื่อกิจกรรม" style={{ flex: 1, padding: "2px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontWeight: 600, fontFamily: ff, outline: "none" }} /><button onClick={function () { rmA("act", a.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>); })}</div></Crd></div>); }


  function TIncentive() {
    if (!emp) return null;
    var MN2 = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    var items = (emp.inc || []);
    var years = {};
    items.forEach(function(it) { var y = it.yr || new Date().getFullYear(); if (!years[y]) years[y] = []; years[y].push(it); });
    var sortedYrs = Object.keys(years).sort(function(a,b){return Number(b)-Number(a);});
    var curY = new Date().getFullYear();
    if (sortedYrs.length === 0) sortedYrs = [String(curY)];

    var cs = { width: "100%", borderCollapse: "collapse", fontSize: 11 };
    var th2 = { padding: "5px 3px", textAlign: "center", background: C.g, color: "#fff", fontWeight: 700, fontSize: 10, border: "1px solid " + C.border };
    var td2 = { padding: "2px 1px", textAlign: "center", border: "1px solid " + C.bL, fontSize: 11 };
    var inp = { width: "100%", padding: "3px 2px", border: "none", textAlign: "center", fontSize: 12, fontWeight: 700, fontFamily: ff, outline: "none", background: "transparent" };

    function scClr(v) { if (!v || v === 0) return C.txM; if (v >= 8) return C.g; if (v >= 6) return C.y; if (v >= 4) return C.o; return C.r; }

    return (<div>
      {sortedYrs.map(function(yr) {
        var rows = (years[yr] || []);
        var monthSums = []; var monthCnts = [];
        for (var mi = 1; mi <= 12; mi++) { monthSums[mi] = 0; monthCnts[mi] = 0; }
        rows.forEach(function(it) { for (var mi = 1; mi <= 12; mi++) { var v = Number(it["m" + mi]) || 0; if (v > 0) { monthSums[mi] += v; monthCnts[mi]++; } } });
        var grandSum = 0; var grandCnt = 0;
        for (var mi = 1; mi <= 12; mi++) { grandSum += monthSums[mi]; grandCnt += monthCnts[mi]; }
        var grandAvg = grandCnt > 0 ? grandSum / grandCnt : 0;

        return (<Crd key={yr} style={{ marginBottom: 12 }}>
          <CH right={<div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Ring pct={grandAvg * 10} sz={38} sw={3} color={scClr(grandAvg)}><span style={{ fontSize: 10, fontWeight: 800, color: scClr(grandAvg) }}>{grandAvg.toFixed(1)}</span></Ring>
            <Btn v="primary" style={{ fontSize: 10 }} onClick={function() { addA("inc", { yr: Number(yr), nm: "", m1:0,m2:0,m3:0,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0 }); }}>+ เพิ่มหัวข้อ</Btn>
          </div>}>🏆 การประเมินผลการทำงาน ปี {yr} — คะแนนเต็ม 10</CH>

          <div style={{ overflowX: "auto", padding: 6 }}>
            <table style={cs}>
              <thead><tr>
                <th style={Object.assign({}, th2, { minWidth: 130, textAlign: "left", paddingLeft: 8 })}>หัวข้อ</th>
                {[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){return <th key={m} style={Object.assign({}, th2, { minWidth: 42 })}>{MN2[m]}</th>;})}
                <th style={Object.assign({}, th2, { minWidth: 48, background: C.b })}>Sum</th>
                <th style={Object.assign({}, th2, { minWidth: 52, background: C.t })}>Average</th>
                <th style={Object.assign({}, th2, { minWidth: 26, background: C.r })}></th>
              </tr></thead>
              <tbody>
                {rows.map(function(it) {
                  var rowSum = 0; var rowCnt = 0;
                  for (var mi = 1; mi <= 12; mi++) { var v = Number(it["m"+mi]) || 0; if (v > 0) { rowSum += v; rowCnt++; } }
                  var rowAvg = rowCnt > 0 ? rowSum / rowCnt : 0;
                  return (<tr key={it.id}>
                    <td style={Object.assign({}, td2, { textAlign: "left", paddingLeft: 4 })}>
                      <input value={it.nm || ""} onChange={function(e){updA("inc",it.id,"nm",e.target.value);}} placeholder={"หัวข้อที่..."} style={Object.assign({}, inp, { textAlign: "left", fontWeight: 600, fontSize: 11 })} />
                    </td>
                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m) {
                      var mk = "m" + m; var v = it[mk] || 0;
                      return (<td key={m} style={Object.assign({}, td2, { background: v > 0 ? scClr(v) + "12" : "transparent" })}>
                        <input type="number" min={0} max={10} value={v || ""} onChange={function(e){ var nv = Math.min(10, Math.max(0, Number(e.target.value) || 0)); updA("inc", it.id, mk, nv); }} style={Object.assign({}, inp, { color: scClr(v) })} />
                      </td>);
                    })}
                    <td style={Object.assign({}, td2, { fontWeight: 800, color: C.b, background: C.bL2 })}>{rowSum || "—"}</td>
                    <td style={Object.assign({}, td2, { fontWeight: 800, color: scClr(rowAvg), background: scClr(rowAvg) + "12" })}>{rowCnt > 0 ? rowAvg.toFixed(1) : "—"}</td>
                    <td style={td2}><button onClick={function(){rmA("inc",it.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11, padding: 0 }}>✕</button></td>
                  </tr>);
                })}

                {/* SUM ROW */}
                <tr style={{ background: C.bL2 }}>
                  <td style={Object.assign({}, td2, { fontWeight: 800, textAlign: "left", paddingLeft: 8 })}>รวม</td>
                  {[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){return <td key={m} style={Object.assign({}, td2, { fontWeight: 800, color: C.b })}>{monthSums[m] || "—"}</td>;})}
                  <td style={Object.assign({}, td2, { fontWeight: 800, color: C.g, background: C.gL })}>{grandSum || "—"}</td>
                  <td style={td2}></td><td style={td2}></td>
                </tr>
                {/* AVERAGE ROW */}
                <tr style={{ background: C.gL }}>
                  <td style={Object.assign({}, td2, { fontWeight: 800, textAlign: "left", paddingLeft: 8 })}>เฉลี่ย</td>
                  {[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){var avg = monthCnts[m] > 0 ? monthSums[m] / monthCnts[m] : 0; return <td key={m} style={Object.assign({}, td2, { fontWeight: 800, color: scClr(avg) })}>{avg > 0 ? avg.toFixed(1) : "—"}</td>;})}
                  <td style={td2}></td>
                  <td style={Object.assign({}, td2, { fontWeight: 800, fontSize: 13, color: scClr(grandAvg), background: scClr(grandAvg) + "20" })}>{grandAvg > 0 ? grandAvg.toFixed(1) : "—"}</td>
                  <td style={td2}></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Monthly bar chart */}
          <div style={{ padding: "10px 14px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 6 }}>📊 คะแนนเฉลี่ยรายเดือน</div>
            <div style={{ display: "flex", gap: 3 }}>
              {[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m) {
                var avg = monthCnts[m] > 0 ? monthSums[m] / monthCnts[m] : 0;
                var h = avg > 0 ? (avg / 10) * 60 : 4;
                return (<div key={m} style={{ flex: 1, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: scClr(avg), height: 14, lineHeight: "14px" }}>{avg > 0 ? avg.toFixed(1) : ""}</div>
                  <div style={{ width: "75%", height: h, background: avg > 0 ? scClr(avg) + "40" : C.bL, borderRadius: "4px 4px 0 0", border: avg > 0 ? "1px solid " + scClr(avg) : "1px solid " + C.border }}></div>
                  <div style={{ fontSize: 9, color: C.txM, marginTop: 3 }}>{MN2[m]}</div>
                </div>);
              })}
            </div>
          </div>
        </Crd>);
      })}

      {sortedYrs.length > 0 && <div style={{ textAlign: "center", marginTop: 6 }}><Btn v="soft" onClick={function(){ var newYr = Number(sortedYrs[sortedYrs.length-1]) - 1; addA("inc", { yr: newYr, nm: "หัวข้อใหม่", m1:0,m2:0,m3:0,m4:0,m5:0,m6:0,m7:0,m8:0,m9:0,m10:0,m11:0,m12:0 }); }}>+ เพิ่มปีก่อนหน้า</Btn></div>}
    </div>);
  }


  /* ═══ HR SERVICES: LEAVE, CHECK-IN, OT, OFFSITE, SHIFT, RESIGN, LICENSE ═══ */
  function TLeave() {
    if (!emp) return null;

    var MENU = [
      {k:"dashboard",l:"Dashboard",icon:"📊",c:"#7B3FA0"},
      {k:"checkin",l:"ลงเวลา",icon:"📸",c:C.b},
      {k:"leave",l:"ลา",icon:"🏖️",c:C.r},
      {k:"ot",l:"ทำงานล่วงเวลา",icon:"⏰",c:C.o},
      {k:"offsite",l:"นอกสถานที่",icon:"🏠",c:"#2196F3"},
      {k:"shift",l:"กะงาน",icon:"📅",c:C.g},
      {k:"resign",l:"ลาออก",icon:"🚪",c:C.r},
      {k:"license",l:"ใบอนุญาต",icon:"📋",c:"#9C27B0"},
      {k:"time",l:"ประวัติเวลา",icon:"📋",c:C.b},
    ];
    var LT = [{k:"sick",l:"ลาป่วย",c:C.r},{k:"personal",l:"ลากิจ",c:C.o},{k:"vacation",l:"ลาพักร้อน",c:C.b},{k:"maternity",l:"ลาคลอด",c:"#E91E63"},{k:"ordain",l:"ลาบวช",c:"#9C27B0"},{k:"military",l:"ลารับราชการทหาร",c:C.txM},{k:"other",l:"อื่นๆ",c:C.txM}];
    var ST = [{k:"pending",l:"รออนุมัติ",c:C.o},{k:"approved",l:"อนุมัติ",c:C.g},{k:"rejected",l:"ไม่อนุมัติ",c:C.r},{k:"completed",l:"เสร็จสิ้น",c:C.b}];
    var bal = emp.lvBal || {};
    var leaves = emp.leaves || [];
    var used = {}; LT.forEach(function(t){used[t.k]=0;}); leaves.forEach(function(lv){if(lv.st!=="rejected"){used[lv.tp]=(used[lv.tp]||0)+(Number(lv.days)||0);}});

    // GPS distance calc (Haversine)
    function calcDist(lat1,lng1,lat2,lng2) {
      var R=6371000; var dLat=(lat2-lat1)*Math.PI/180; var dLng=(lng2-lng1)*Math.PI/180;
      var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
      return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
    }

    // Start camera + GPS check
    function startCheckin() {
      setCiState("checking"); setGpsInfo(null);
      // GPS
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(pos) {
          var dist = calcDist(pos.coords.latitude, pos.coords.longitude, COMPANY_LAT, COMPANY_LNG);
          setGpsInfo({lat:pos.coords.latitude, lng:pos.coords.longitude, dist:Math.round(dist), ok:dist<=CHECKIN_RADIUS});
        }, function() { setGpsInfo({lat:0,lng:0,dist:0,ok:false,err:"ไม่สามารถระบุตำแหน่งได้"}); });
      }
      // Camera
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:320,height:240}}).then(function(stream){
          if(videoRef.current){videoRef.current.srcObject=stream;videoRef.current.play();}
          setCiState("camera");
        }).catch(function(){setCiState("no-camera");});
      } else { setCiState("no-camera"); }
    }

    function capturePhoto() {
      if (!canvasRef.current || !videoRef.current) return;
      var ctx = canvasRef.current.getContext("2d");
      canvasRef.current.width = 320; canvasRef.current.height = 240;
      ctx.drawImage(videoRef.current, 0, 0, 320, 240);
      var photo = canvasRef.current.toDataURL("image/jpeg", 0.7);
      // Stop camera
      if (videoRef.current.srcObject) { videoRef.current.srcObject.getTracks().forEach(function(t){t.stop();}); }
      // Save check-in
      var now = new Date(); var timeStr = now.toTimeString().slice(0,5);
      var today = now.toISOString().slice(0,10);
      var existing = (emp.timeRec||[]).find(function(t){return t.dt===today;});
      if (existing) {
        // Check-out
        var arr=(emp.timeRec||[]).slice();for(var i=0;i<arr.length;i++){if(arr[i].id===existing.id){arr[i]=Object.assign({},arr[i],{out1:timeStr,photoOut:photo});break;}}
        upd("timeRec",arr);
      } else {
        // Check-in
        addA("timeRec",{dt:today,in1:timeStr,out1:"",ot:0,status:gpsInfo&&gpsInfo.ok?"ปกติ":"นอกพื้นที่",note:"Check-in GPS",lat:gpsInfo?gpsInfo.lat:0,lng:gpsInfo?gpsInfo.lng:0,dist:gpsInfo?gpsInfo.dist:0,photo:photo});
      }
      setCiState("success");
    }

    function stopCamera() { if(videoRef.current&&videoRef.current.srcObject){videoRef.current.srcObject.getTracks().forEach(function(t){t.stop();});} setCiState(null); }

    // ═══ RENDER SECTIONS ═══
    // ═══ DASHBOARD: Attendance Summary ═══
    function secDashboard() {
      var tr = emp.timeRec || [];
      var lv = emp.leaves || [];
      var THM = ["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
      var DOW = ["อา","จ","อ","พ","พฤ","ศ","ส"];

      // === Calculate stats (all-time) ===
      var present = tr.filter(function(t){return t.status==="ปกติ";}).length;
      var late = tr.filter(function(t){return t.status==="มาสาย";}).length;
      var absent = tr.filter(function(t){return t.status==="ขาดงาน";}).length;
      var wfh = tr.filter(function(t){return t.status==="WFH";}).length;
      var leaveDays = lv.filter(function(l){return l.st!=="rejected";}).reduce(function(s,l){return s+(Number(l.days)||0);},0);
      var totalOT = tr.reduce(function(s,t){return s+(Number(t.ot)||0);},0);
      var totalRec = tr.length;
      var attendRate = totalRec > 0 ? Math.round(((present+wfh)/totalRec)*100) : 0;
      var puncScore = totalRec > 0 ? Math.round(((present+wfh+late*0.5)/totalRec)*100) : 0;

      // Avg check-in time
      var ins = tr.filter(function(t){return t.in1;}).map(function(t){var p=t.in1.split(":");return Number(p[0])*60+Number(p[1]);});
      var avgInMin = ins.length > 0 ? Math.round(ins.reduce(function(s,m){return s+m;},0)/ins.length) : 0;
      var avgInStr = ins.length > 0 ? String(Math.floor(avgInMin/60)).padStart(2,"0") + ":" + String(avgInMin%60).padStart(2,"0") : "—";

      // === Calendar (navigatable) ===
      var now = new Date();
      var year = calNav.y;
      var month = calNav.m; // 0-11
      var firstDay = new Date(year, month, 1);
      var lastDay = new Date(year, month + 1, 0);
      var daysInMonth = lastDay.getDate();
      var startDow = firstDay.getDay(); // 0=Sun

      // Map status by day for current month
      function getDayRec(d) {
        var dt = year + "-" + String(month+1).padStart(2,"0") + "-" + String(d).padStart(2,"0");
        return tr.find(function(t){ return t.date === dt || t.dt === dt; });
      }
      function getDayStatus(d) {
        var dt = year + "-" + String(month+1).padStart(2,"0") + "-" + String(d).padStart(2,"0");
        var rec = getDayRec(d);
        if (rec) {
          // ตรวจจากข้อมูล EzyHR Detail Report ก่อน
          if (rec.holiday) return "หยุด";
          if (rec.leaveType) return "ลา";
          if ((rec.absent || 0) > 0) return "ขาดงาน";
          if (rec.in && rec.out) {
            if ((rec.late || 0) > 0) return "มาสาย";
            return "ปกติ";
          }
          // Fallback to explicit status field
          if (rec.status === "ปกติ" || rec.status === "WFH" || rec.status === "มาสาย" || rec.status === "ขาดงาน") return rec.status;
          if ((rec.status || "").indexOf("สาย") >= 0) return "มาสาย";
          if ((rec.status || "").indexOf("ลา") >= 0) return "ลา";
          if ((rec.status || "").indexOf("หยุด") >= 0) return "หยุด";
        }
        var leaveOnDay = lv.find(function(l){
          var ls = l.status || l.st; if (ls === "rejected" || ls === "ยกเลิก") return false;
          var lf = l.from || l.fr, lt = l.to || l.fr;
          if (!lf) return false;
          return dt >= lf && dt <= lt;
        });
        if (leaveOnDay) return "ลา";
        var dow = new Date(year, month, d).getDay();
        if (dow === 0 || dow === 6) return "หยุด";
        return "";
      }
      function dayColor(s) {
        if (s === "ปกติ") return C.g;
        if (s === "WFH") return "#2196F3";
        if (s === "มาสาย") return C.y;
        if (s === "ขาดงาน") return C.r;
        if (s === "ลา") return "#9C27B0";
        if (s === "หยุด") return C.bL;
        return C.border;
      }
      function dayBg(s) {
        if (s === "ปกติ") return C.gL;
        if (s === "WFH") return "#2196F315";
        if (s === "มาสาย") return C.yL;
        if (s === "ขาดงาน") return C.rL;
        if (s === "ลา") return "#9C27B015";
        if (s === "หยุด") return C.bL;
        return "#fff";
      }

      // === 6-month trend ===
      var trend = [];
      for (var i = 5; i >= 0; i--) {
        var d = new Date(year, month - i, 1);
        var y = d.getFullYear();
        var m = d.getMonth() + 1;
        var prefix = y + "-" + String(m).padStart(2,"0");
        var monthRecs = tr.filter(function(t){return (t.dt||"").indexOf(prefix)===0;});
        trend.push({
          y: y, m: m,
          label: THM[m],
          present: monthRecs.filter(function(t){return t.status==="ปกติ"||t.status==="WFH";}).length,
          late: monthRecs.filter(function(t){return t.status==="มาสาย";}).length,
          absent: monthRecs.filter(function(t){return t.status==="ขาดงาน";}).length,
          leave: lv.filter(function(l){return l.st!=="rejected"&&(l.fr||"").indexOf(prefix)===0;}).reduce(function(s,l){return s+(Number(l.days)||0);},0),
        });
      }
      var trendMax = Math.max.apply(null, trend.map(function(t){return t.present+t.late+t.absent+t.leave;}).concat([1]));

      // === Recent activity (last 7) ===
      var recent = tr.slice().sort(function(a,b){return (b.dt||"").localeCompare(a.dt||"");}).slice(0,7);

      return (<div>
        {/* ═══ Hero Stats Row ═══ */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 12 }}>
          {[
            {l:"ทำงานครบ", v:present, c:C.g, bg:C.gL, ic:"✓", sub:"วันที่มาตรงเวลา"},
            {l:"มาสาย", v:late, c:C.y, bg:C.yL, ic:"⏰", sub:"วันที่มาสาย"},
            {l:"ขาดงาน", v:absent, c:C.r, bg:C.rL, ic:"✕", sub:"วันที่ขาดงาน"},
            {l:"ลา", v:leaveDays, c:"#9C27B0", bg:"#9C27B015", ic:"🏖️", sub:"วันที่ลา (ทุกประเภท)"},
          ].map(function(s, i) {
            var pct = totalRec > 0 ? Math.round((s.v/totalRec)*100) : 0;
            return (<div key={i} style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.border, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: -8, right: -8, width: 60, height: 60, borderRadius: "50%", background: s.bg, opacity: 0.6 }} />
              <div style={{ position: "relative" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, color: s.c, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800 }}>{s.ic}</div>
                  <span style={{ fontSize: 11, color: C.txM, fontWeight: 600 }}>{s.l}</span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 800, color: s.c, lineHeight: 1 }}>{s.v}<span style={{ fontSize: 13, color: C.txM, fontWeight: 600, marginLeft: 4 }}>วัน</span></div>
                <div style={{ fontSize: 10, color: C.txM, marginTop: 4, marginBottom: 6 }}>{s.sub} · {pct}%</div>
                <Bar pct={pct} color={s.c} h={4} />
              </div>
            </div>);
          })}
        </div>

        {/* ═══ Row: Attendance Rate + Calendar ═══ */}
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 10, marginBottom: 12 }}>
          {/* Attendance Rate Card */}
          <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.border, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 8, alignSelf: "flex-start" }}>📈 อัตราการมาทำงาน</div>
            <Ring pct={attendRate} sz={130} sw={12} color={attendRate >= 90 ? C.g : attendRate >= 75 ? C.y : C.r}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: attendRate >= 90 ? C.g : attendRate >= 75 ? C.y : C.r, lineHeight: 1 }}>{attendRate}%</div>
                <div style={{ fontSize: 9, color: C.txM, marginTop: 2 }}>Attendance</div>
              </div>
            </Ring>
            <div style={{ width: "100%", marginTop: 14, paddingTop: 12, borderTop: "1px dashed " + C.border, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 9, color: C.txM }}>เข้างานเฉลี่ย</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: C.b }}>{avgInStr}</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 9, color: C.txM }}>OT รวม</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: C.o }}>{totalOT} ชม.</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 9, color: C.txM }}>ตรงเวลา (Punc.)</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: puncScore >= 90 ? C.g : C.y }}>{puncScore}%</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 9, color: C.txM }}>วันบันทึก</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: C.txS }}>{totalRec}</div>
              </div>
            </div>
          </div>

          {/* Calendar Heatmap */}
          <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.border }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button onClick={function(){
                  var ny = calNav.y, nm = calNav.m - 1;
                  if (nm < 0) { nm = 11; ny--; }
                  setCalNav({ y: ny, m: nm });
                }} title="เดือนก่อนหน้า" style={{ padding: "4px 10px", background: C.bL, border: "1px solid " + C.border, borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700, color: C.txS, fontFamily: ff }}>‹</button>
                <select value={calNav.m} onChange={function(e){ setCalNav({ y: calNav.y, m: parseInt(e.target.value) }); }} style={{ padding: "4px 8px", border: "1px solid " + C.border, borderRadius: 6, fontSize: 12, fontWeight: 700, fontFamily: ff, cursor: "pointer", background: "#fff", color: C.txS, outline: "none" }}>
                  {[0,1,2,3,4,5,6,7,8,9,10,11].map(function(mi){ return <option key={mi} value={mi}>{THM[mi+1]}</option>; })}
                </select>
                <select value={calNav.y} onChange={function(e){ setCalNav({ y: parseInt(e.target.value), m: calNav.m }); }} style={{ padding: "4px 8px", border: "1px solid " + C.border, borderRadius: 6, fontSize: 12, fontWeight: 700, fontFamily: ff, cursor: "pointer", background: "#fff", color: C.txS, outline: "none" }}>
                  {(function(){
                    var opts = []; var thisY = new Date().getFullYear();
                    for (var y = thisY - 5; y <= thisY + 2; y++) opts.push(<option key={y} value={y}>{y} ({y+543})</option>);
                    return opts;
                  })()}
                </select>
                <button onClick={function(){
                  var ny = calNav.y, nm = calNav.m + 1;
                  if (nm > 11) { nm = 0; ny++; }
                  setCalNav({ y: ny, m: nm });
                }} title="เดือนถัดไป" style={{ padding: "4px 10px", background: C.bL, border: "1px solid " + C.border, borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700, color: C.txS, fontFamily: ff }}>›</button>
                <button onClick={function(){
                  var n = new Date(); setCalNav({ y: n.getFullYear(), m: n.getMonth() });
                }} title="วันนี้" style={{ padding: "4px 10px", background: C.gL, border: "1px solid " + C.g + "40", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 700, color: C.g, fontFamily: ff, marginLeft: 4 }}>วันนี้</button>
              </div>
              <div style={{ display: "flex", gap: 8, fontSize: 9 }}>
                {[["ปกติ",C.g],["WFH","#2196F3"],["สาย",C.y],["ขาด",C.r],["ลา","#9C27B0"]].map(function(lg,i){
                  return (<span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: lg[1] }} />{lg[0]}</span>);
                })}
              </div>
            </div>
            {/* Day of week headers */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 4 }}>
              {DOW.map(function(d,i) {
                return (<div key={i} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: i===0||i===6?C.r:C.txM, padding: "4px 0" }}>{d}</div>);
              })}
            </div>
            {/* Calendar grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
              {(function() {
                var cells = [];
                for (var i = 0; i < startDow; i++) cells.push(<div key={"e"+i} />);
                for (var d = 1; d <= daysInMonth; d++) {
                  (function(dayNum){
                    var status = getDayStatus(dayNum);
                    var color = dayColor(status);
                    var bg = dayBg(status);
                    var dt = year + "-" + String(month+1).padStart(2,"0") + "-" + String(dayNum).padStart(2,"0");
                    var rec = getDayRec(dayNum);
                    var isToday = dayNum === now.getDate() && month === now.getMonth() && year === now.getFullYear();
                    var isSel = calSelDay && calSelDay.date === dt;
                    var inT = rec && (rec.in || rec.in1) ? (rec.in || rec.in1) : "";
                    var outT = rec && (rec.out || rec.out1) ? (rec.out || rec.out1) : "";
                    var iconStr = "";
                    if (rec && rec.leaveType) iconStr = "🏖️";
                    else if (rec && rec.holiday) iconStr = "🎉";
                    else if (rec && (rec.absent||0) > 0) iconStr = "❌";
                    else if (rec && (rec.late||0) > 0) iconStr = "⏰";
                    else if (rec && (rec.ot||0) > 0) iconStr = "⏱";
                    cells.push(<div key={dayNum} title={status + (inT ? " · " + inT + (outT ? "-" + outT : "") : "")}
                      onClick={function(){ setCalSelDay({ date: dt, day: dayNum, rec: rec, status: status }); }}
                      style={{
                        aspectRatio: "1", background: bg, borderRadius: 6, padding: 4,
                        border: isSel ? "2.5px solid " + C.g : (isToday ? "2px solid " + C.b : "1px solid " + (status ? color + "30" : C.border)),
                        position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between",
                        cursor: "pointer", transition: "transform 0.1s, box-shadow 0.1s",
                        boxShadow: isSel ? "0 2px 6px " + C.g + "40" : "none",
                      }}
                      onMouseOver={function(e){ e.currentTarget.style.transform = "scale(1.05)"; }}
                      onMouseOut={function(e){ e.currentTarget.style.transform = "scale(1)"; }}>
                      <div style={{ fontSize: 11, fontWeight: isToday ? 800 : 600, color: status ? color : C.txM }}>{dayNum}</div>
                      {inT && <div style={{ fontSize: 8, color: color, fontWeight: 600 }}>{String(inT).slice(0,5)}</div>}
                      {iconStr && <div style={{ position: "absolute", top: 2, right: 3, fontSize: 10 }}>{iconStr}</div>}
                    </div>);
                  })(d);
                }
                return cells;
              })()}
            </div>
            {/* Day Detail Panel */}
            {calSelDay && (function(){
              var r = calSelDay.rec;
              var d = calSelDay.day;
              var dow = new Date(year, month, d).getDay();
              var dowName = ["อาทิตย์","จันทร์","อังคาร","พุธ","พฤหัสบดี","ศุกร์","เสาร์"][dow];
              var statusColor = dayColor(calSelDay.status);
              return (
                <div style={{ marginTop: 14, padding: 14, background: C.bL, borderRadius: 10, border: "1.5px solid " + C.border }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: C.tx }}>
                        📅 วัน{dowName}ที่ {d} {THM[month+1]} {year}
                        <span style={{ marginLeft: 10, padding: "2px 8px", background: statusColor + "20", color: statusColor, borderRadius: 12, fontSize: 11 }}>
                          {calSelDay.status || "ไม่มีบันทึก"}
                        </span>
                      </div>
                      {r && r.dayOfWeek && <div style={{ fontSize: 10, color: C.txM, marginTop: 2 }}>{r.dayOfWeek}</div>}
                    </div>
                    <button onClick={function(){ setCalSelDay(null); }} style={{ background: "none", border: "none", fontSize: 16, cursor: "pointer", color: C.txM }}>✕</button>
                  </div>

                  {!r && (
                    <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>
                      — ไม่มีบันทึกในวันนี้ —<br />
                      <span style={{ fontSize: 10 }}>(อาจเป็นวันหยุด เสาร์-อาทิตย์ หรือยังไม่ได้ Import ข้อมูล)</span>
                    </div>
                  )}
                  {r && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
                      {r.holiday && <div style={{ padding: 10, background: "#FFF4E6", borderRadius: 8, border: "1px solid " + C.o + "30" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>🎉 วันหยุด</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.o }}>{r.holiday}</div>
                      </div>}
                      {r.leaveType && <div style={{ padding: 10, background: "#F3E8FF", borderRadius: 8, border: "1px solid #9C27B040" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>🏖️ ประเภทการลา</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#9C27B0" }}>{r.leaveType}</div>
                      </div>}
                      {(r.absent||0) > 0 && <div style={{ padding: 10, background: C.rL, borderRadius: 8, border: "1px solid " + C.r + "30" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>❌ ขาดงาน</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.r }}>{r.absent} วัน</div>
                      </div>}
                      {(r.in || r.in1) && <div style={{ padding: 10, background: "#fff", borderRadius: 8, border: "1px solid " + C.border }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>🟢 เวลาเข้างาน</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: C.g }}>{r.in || r.in1}</div>
                      </div>}
                      {(r.out || r.out1) && <div style={{ padding: 10, background: "#fff", borderRadius: 8, border: "1px solid " + C.border }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>🔴 เวลาออกงาน</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: C.r }}>{r.out || r.out1}</div>
                      </div>}
                      {(r.late||0) > 0 && <div style={{ padding: 10, background: C.yL, borderRadius: 8, border: "1px solid " + C.y + "30" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>⏰ มาสาย</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.y }}>{r.late} นาที</div>
                      </div>}
                      {(r.earlyOut||0) > 0 && <div style={{ padding: 10, background: "#E3F2FD", borderRadius: 8, border: "1px solid #2196F340" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>🌤 กลับก่อน</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#2196F3" }}>{r.earlyOut} นาที</div>
                      </div>}
                      {(r.ot||0) > 0 && <div style={{ padding: 10, background: "#F3E8FF", borderRadius: 8, border: "1px solid #7B3FA040" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>⏱ โอที</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#7B3FA0" }}>{r.ot} ชม.</div>
                      </div>}
                      {(r.workHours||0) > 0 && <div style={{ padding: 10, background: C.gL, borderRadius: 8, border: "1px solid " + C.g + "30" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>📊 ชม.ทำงาน</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.g }}>{r.workHours} ชม.</div>
                      </div>}
                      {r.shift && <div style={{ padding: 10, background: "#fff", borderRadius: 8, border: "1px solid " + C.border }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>🕐 กะ</div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: C.txS }}>{r.shift}</div>
                      </div>}
                      {r.note && r.note !== "-" && <div style={{ padding: 10, background: "#fff", borderRadius: 8, border: "1px solid " + C.border, gridColumn: "1 / -1" }}>
                        <div style={{ fontSize: 9, color: C.txM, fontWeight: 700 }}>📝 หมายเหตุ</div>
                        <div style={{ fontSize: 12, color: C.txS }}>{r.note}</div>
                      </div>}
                    </div>
                  )}
                  <div style={{ fontSize: 9, color: C.txM, marginTop: 10, textAlign: "right" }}>
                    {r && r.source ? "ที่มา: " + r.source : ""}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* ═══ 6-Month Trend Chart ═══ */}
        <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.border, marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.txS }}>📊 แนวโน้มย้อนหลัง 6 เดือน</div>
            <div style={{ display: "flex", gap: 10, fontSize: 9 }}>
              {[["ปกติ",C.g],["สาย",C.y],["ขาด",C.r],["ลา","#9C27B0"]].map(function(lg,i){
                return (<span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: lg[1] }} />{lg[0]}</span>);
              })}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 180, paddingLeft: 30, position: "relative" }}>
            {/* Y-axis */}
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 20, display: "flex", flexDirection: "column", justifyContent: "space-between", fontSize: 9, color: C.txM, alignItems: "flex-end", paddingRight: 6 }}>
              <span>{trendMax}</span><span>{Math.round(trendMax*0.75)}</span><span>{Math.round(trendMax*0.5)}</span><span>{Math.round(trendMax*0.25)}</span><span>0</span>
            </div>
            {trend.map(function(mo, i) {
              var totH = 160;
              var presH = trendMax > 0 ? (mo.present/trendMax)*totH : 0;
              var lateH = trendMax > 0 ? (mo.late/trendMax)*totH : 0;
              var absH = trendMax > 0 ? (mo.absent/trendMax)*totH : 0;
              var lvH = trendMax > 0 ? (mo.leave/trendMax)*totH : 0;
              var total = mo.present + mo.late + mo.absent + mo.leave;
              return (<div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, position: "relative" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.txS, marginBottom: 2 }}>{total}</div>
                <div style={{ width: "60%", maxWidth: 50, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: totH, borderRadius: 6, overflow: "hidden", border: "1px solid " + C.border, background: C.bL }}>
                  {lvH > 0 && <div style={{ height: lvH + "px", background: "#9C27B0", transition: "height .4s" }} title={"ลา " + mo.leave} />}
                  {absH > 0 && <div style={{ height: absH + "px", background: C.r, transition: "height .4s" }} title={"ขาด " + mo.absent} />}
                  {lateH > 0 && <div style={{ height: lateH + "px", background: C.y, transition: "height .4s" }} title={"สาย " + mo.late} />}
                  {presH > 0 && <div style={{ height: presH + "px", background: C.g, transition: "height .4s" }} title={"ปกติ " + mo.present} />}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>{mo.label}</div>
                <div style={{ fontSize: 9, color: C.txM }}>{mo.y}</div>
              </div>);
            })}
          </div>
        </div>

        {/* ═══ Recent Activity Timeline ═══ */}
        <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.border }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.txS, marginBottom: 12 }}>🕐 กิจกรรมล่าสุด (7 รายการ)</div>
          {recent.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีบันทึก</div>}
          {recent.length > 0 && <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", left: 11, top: 8, bottom: 8, width: 2, background: C.bL }} />
            {recent.map(function(r, i) {
              var color = dayColor(r.status);
              var bg = dayBg(r.status);
              return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", position: "relative" }}>
                <div style={{ width: 24, height: 24, borderRadius: "50%", background: bg, border: "2.5px solid " + color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, position: "relative", zIndex: 1 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: color }} />
                </div>
                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: bg, borderRadius: 8, borderLeft: "3px solid " + color }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.txS }}>{r.dt}</div>
                    <div style={{ fontSize: 10, color: C.txM, marginTop: 1 }}>{r.note || r.status}</div>
                  </div>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {r.in1 && <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, color: C.txM }}>เข้า</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: C.g }}>{r.in1}</div>
                    </div>}
                    {r.out1 && <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, color: C.txM }}>ออก</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: C.b }}>{r.out1}</div>
                    </div>}
                    {r.ot > 0 && <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, color: C.txM }}>OT</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: C.o }}>{r.ot}h</div>
                    </div>}
                    <Tag color={color} bg={bg} style={{ fontWeight: 700, minWidth: 60, justifyContent: "center" }}>{r.status}</Tag>
                  </div>
                </div>
              </div>);
            })}
          </div>}
        </div>
      </div>);
    }

    function secCheckin() {
      var today = new Date().toISOString().slice(0,10);
      var todayRec = (emp.timeRec||[]).find(function(t){return t.dt===today;});
      var isIn = todayRec && todayRec.in1 && !todayRec.out1;
      var isDone = todayRec && todayRec.in1 && todayRec.out1;

      return (<Crd><CH>📸 ลงเวลาทำงาน — สแกนหน้า + GPS</CH><div style={{ padding: 12 }}>
        {/* Status */}
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ flex: 1, padding: 10, background: C.gL, borderRadius: 8, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: C.txM }}>วันนี้</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.g }}>{new Date().toLocaleDateString("th-TH",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
          </div>
          {todayRec && <div style={{ padding: 10, background: C.bL2, borderRadius: 8, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: C.txM }}>เข้างาน</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.g }}>{todayRec.in1 || "—"}</div>
          </div>}
          {todayRec && <div style={{ padding: 10, background: isDone ? C.gL : C.bL, borderRadius: 8, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: C.txM }}>ออกงาน</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: isDone ? C.b : C.txM }}>{todayRec.out1 || "—"}</div>
          </div>}
        </div>

        {/* Camera area */}
        {ciState === "camera" && <div style={{ textAlign: "center", marginBottom: 10 }}>
          <div style={{ position: "relative", display: "inline-block", borderRadius: 12, overflow: "hidden", border: "3px solid " + (gpsInfo && gpsInfo.ok ? C.g : gpsInfo ? C.r : C.o) }}>
            <video ref={videoRef} style={{ width: 280, height: 210, objectFit: "cover" }} autoPlay muted playsInline />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: 4, background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: 10, textAlign: "center" }}>
              {gpsInfo ? (gpsInfo.ok ? "✅ อยู่ในรัศมี " + gpsInfo.dist + "m" : "⚠ อยู่นอกรัศมี " + gpsInfo.dist + "m (>" + CHECKIN_RADIUS + "m)") : "🔍 กำลังตรวจสอบ GPS..."}
            </div>
          </div>
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div style={{ marginTop: 8, display: "flex", gap: 6, justifyContent: "center" }}>
            <Btn v="primary" style={{ padding: "8px 20px", fontSize: 14 }} onClick={capturePhoto}>📸 {isIn ? "สแกนออกงาน" : "สแกนเข้างาน"}</Btn>
            <Btn v="danger" onClick={stopCamera}>✕ ยกเลิก</Btn>
          </div>
        </div>}

        {ciState === "success" && <div style={{ textAlign: "center", padding: 20, background: C.gL, borderRadius: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 36 }}>✅</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: C.g, marginTop: 6 }}>บันทึกเวลาสำเร็จ!</div>
          <div style={{ fontSize: 12, color: C.txM, marginTop: 4 }}>{new Date().toLocaleTimeString("th-TH")} | GPS: {gpsInfo ? gpsInfo.dist + "m จากบริษัท" : "—"}</div>
          <Btn v="soft" style={{ marginTop: 8 }} onClick={function(){setCiState(null);}}>ปิด</Btn>
        </div>}

        {ciState === "no-camera" && <div style={{ textAlign: "center", padding: 15, background: C.oL || "#FFF3E0", borderRadius: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 14, color: C.o, fontWeight: 700 }}>⚠ ไม่สามารถเปิดกล้องได้</div>
          <div style={{ fontSize: 11, color: C.txM, marginTop: 4 }}>กรุณาอนุญาตการเข้าถึงกล้อง หรือสร้างคำขอลงเวลาด้วยตนเอง</div>
          <Btn v="primary" style={{ marginTop: 8 }} onClick={function(){addA("timeRec",{dt:new Date().toISOString().slice(0,10),in1:new Date().toTimeString().slice(0,5),out1:"",ot:0,status:"คำขอ",note:"ลงเวลาด้วยตนเอง (ไม่มีกล้อง)",photo:""}); setCiState("success");}}>📝 สร้างคำขอลงเวลา</Btn>
        </div>}

        {!ciState && <div style={{ textAlign: "center", marginBottom: 10 }}>
          <Btn v="primary" style={{ padding: "12px 30px", fontSize: 16, borderRadius: 12 }} onClick={startCheckin}>{isDone ? "✅ ลงเวลาครบแล้ววันนี้" : isIn ? "📸 สแกนออกงาน" : "📸 สแกนเข้างาน"}</Btn>
          <div style={{ fontSize: 10, color: C.txM, marginTop: 6 }}>สแกนหน้า + ตรวจ GPS ไม่เกิน {CHECKIN_RADIUS} เมตรจากบริษัท</div>
          {isDone && <Btn v="soft" style={{ marginTop: 6, fontSize: 11 }} onClick={function(){addA("timeRec",{dt:new Date().toISOString().slice(0,10),in1:"",out1:"",ot:0,status:"คำขอ",note:"ลงเวลาเพิ่มเติม",photo:""});}}>📝 สร้างคำขอลงเวลาเพิ่ม</Btn>}
        </div>}

        {/* Company location setting */}
        <div style={{ fontSize: 10, color: C.txM, textAlign: "center", marginTop: 6 }}>📍 พิกัดบริษัท: {COMPANY_LAT.toFixed(4)}, {COMPANY_LNG.toFixed(4)} | รัศมี: {CHECKIN_RADIUS}m</div>
      </div></Crd>);
    }

    function secLeave() {
      return (<div>
        <Crd style={{ marginBottom: 10 }}><CH>🏖️ สิทธิ์การลา</CH>
          <div style={{ padding: 8, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 4 }}>
            {LT.map(function(t) { var total=bal[t.k]||0; var u=used[t.k]||0; return (<div key={t.k} style={{ padding: 6, background: t.c+"10", borderRadius: 6, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: t.c, fontWeight: 700 }}>{t.l}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: total-u>0?t.c:C.r }}>{total-u}</div>
              <div style={{ fontSize: 8, color: C.txM }}>ใช้ {u}/{total}</div>
              <Bar pct={total>0?(u/total)*100:0} color={t.c} />
              <input type="number" value={total} onChange={function(e){var nb=Object.assign({},bal);nb[t.k]=Number(e.target.value);upd("lvBal",nb);}} style={{ width: 35, marginTop: 3, padding: "1px 2px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 9, textAlign: "center", fontFamily: ff }} />
            </div>); })}
          </div>
        </Crd>
        <Crd><CH right={<Btn v="primary" onClick={function(){addA("leaves",{tp:"vacation",fr:"",to:"",days:1,period:"เต็มวัน",reason:"",st:"pending",approver:"",dt:new Date().toISOString().slice(0,10),file:""});}}>+ สร้างคำขอลา</Btn>}>📋 คำขอลา ({leaves.length})</CH>
          <div style={{ padding: 6, maxHeight: 350, overflowY: "auto" }}>
            {leaves.map(function(lv) {
              var ltI=LT.find(function(t){return t.k===lv.tp;})||{l:lv.tp,c:C.txM};
              var stI=ST.find(function(s){return s.k===lv.st;})||{l:lv.st,c:C.txM};
              return (<div key={lv.id} style={{ padding: 8, marginBottom: 4, background: C.bL, borderRadius: 6, borderLeft: "3px solid "+ltI.c }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}><Tag color={ltI.c} bg={ltI.c+"15"}>{ltI.l}</Tag><Tag color={stI.c} bg={stI.c+"15"}>{stI.l}</Tag><span style={{ fontSize: 10, color: C.txS }}>{lv.days}วัน</span></div>
                  <button onClick={function(){rmA("leaves",lv.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 3, fontSize: 10 }}>
                  <select value={lv.tp} onChange={function(e){updA("leaves",lv.id,"tp",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }}>{LT.map(function(t){return<option key={t.k} value={t.k}>{t.l}</option>;})}</select>
                  <input type="date" value={lv.fr||""} onChange={function(e){updA("leaves",lv.id,"fr",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
                  <input type="date" value={lv.to||""} onChange={function(e){updA("leaves",lv.id,"to",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
                  <select value={lv.st||"pending"} onChange={function(e){updA("leaves",lv.id,"st",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }}>{ST.map(function(s){return<option key={s.k} value={s.k}>{s.l}</option>;})}</select>
                </div>
                <div style={{ display: "flex", gap: 4, marginTop: 3, fontSize: 10 }}>
                  <input value={lv.reason||""} onChange={function(e){updA("leaves",lv.id,"reason",e.target.value);}} placeholder="เหตุผล" style={{ flex: 1, padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
                  <input value={lv.approver||""} onChange={function(e){updA("leaves",lv.id,"approver",e.target.value);}} placeholder="ผู้อนุมัติ" style={{ width: 80, padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
                </div>
              </div>);
            })}
          </div>
        </Crd>
      </div>);
    }

    function secOT() {
      var items = emp.otReq || [];
      return (<Crd><CH right={<Btn v="primary" onClick={function(){addA("otReq",{dt:"",from:"17:30",to:"20:00",hrs:2.5,reason:"",st:"pending",approver:""});}}>+ ขอทำ OT</Btn>}>⏰ คำขอทำงานล่วงเวลา ({items.length})</CH>
        <div style={{ padding: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "90px 65px 65px 50px 1fr 80px 70px 26px", gap: 3, marginBottom: 4, fontSize: 9, fontWeight: 700, color: C.txM }}>
            <span>วันที่</span><span>จาก</span><span>ถึง</span><span>ชม.</span><span>เหตุผล</span><span>ผู้อนุมัติ</span><span>สถานะ</span><span></span>
          </div>
          {items.map(function(ot) {
            return (<div key={ot.id} style={{ display: "grid", gridTemplateColumns: "90px 65px 65px 50px 1fr 80px 70px 26px", gap: 3, marginBottom: 3, alignItems: "center" }}>
              <input type="date" value={ot.dt||""} onChange={function(e){updA("otReq",ot.id,"dt",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="time" value={ot.from||""} onChange={function(e){updA("otReq",ot.id,"from",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="time" value={ot.to||""} onChange={function(e){updA("otReq",ot.id,"to",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="number" value={ot.hrs||0} onChange={function(e){updA("otReq",ot.id,"hrs",Number(e.target.value));}} style={{ width: 40, padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input value={ot.reason||""} onChange={function(e){updA("otReq",ot.id,"reason",e.target.value);}} placeholder="เหตุผล" style={{ padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input value={ot.approver||""} onChange={function(e){updA("otReq",ot.id,"approver",e.target.value);}} placeholder="ผู้อนุมัติ" style={{ padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <select value={ot.st||"pending"} onChange={function(e){updA("otReq",ot.id,"st",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }}>{ST.map(function(s){return<option key={s.k} value={s.k}>{s.l}</option>;})}</select>
              <button onClick={function(){rmA("otReq",ot.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
            </div>);
          })}
        </div>
      </Crd>);
    }

    function secOffsite() {
      var items = emp.offsite || [];
      return (<Crd><CH right={<Btn v="primary" onClick={function(){addA("offsite",{dt:"",loc:"",from:"09:00",to:"17:00",reason:"",st:"pending",approver:""});}}>+ ขอไปนอกสถานที่</Btn>}>🏠 ไปทำงานนอกสถานที่ ({items.length})</CH>
        <div style={{ padding: 8 }}>
          {items.map(function(os) {
            var stI=ST.find(function(s){return s.k===os.st;})||{l:os.st,c:C.txM};
            return (<div key={os.id} style={{ padding: 8, marginBottom: 4, background: C.bL, borderRadius: 6, borderLeft: "3px solid "+C.b }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><Tag color={stI.c} bg={stI.c+"15"}>{stI.l}</Tag><button onClick={function(){rmA("offsite",os.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, fontSize: 10 }}>
                <div><span style={{ color: C.txM }}>วันที่ </span><input type="date" value={os.dt||""} onChange={function(e){updA("offsite",os.id,"dt",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} /></div>
                <div><span style={{ color: C.txM }}>เวลา </span><input type="time" value={os.from||""} onChange={function(e){updA("offsite",os.id,"from",e.target.value);}} style={{ width: 55, padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} /> - <input type="time" value={os.to||""} onChange={function(e){updA("offsite",os.id,"to",e.target.value);}} style={{ width: 55, padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} /></div>
                <div><span style={{ color: C.txM }}>สถานะ </span><select value={os.st||"pending"} onChange={function(e){updA("offsite",os.id,"st",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }}>{ST.map(function(s){return<option key={s.k} value={s.k}>{s.l}</option>;})}</select></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, fontSize: 10, marginTop: 3 }}>
                <div><span style={{ color: C.txM }}>สถานที่ </span><input value={os.loc||""} onChange={function(e){updA("offsite",os.id,"loc",e.target.value);}} placeholder="ชื่อสถานที่" style={{ width: "70%", padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} /></div>
                <div><span style={{ color: C.txM }}>เหตุผล </span><input value={os.reason||""} onChange={function(e){updA("offsite",os.id,"reason",e.target.value);}} placeholder="เหตุผล" style={{ width: "70%", padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} /></div>
              </div>
            </div>);
          })}
        </div>
      </Crd>);
    }

    function secShift() {
      var items = emp.shifts || [];
      return (<Crd><CH right={<Btn v="primary" onClick={function(){addA("shifts",{nm:"",days:"จ-ศ",in1:"08:30",out1:"17:30",brk:"12:00-13:00"});}}>+ เพิ่มกะ</Btn>}>📅 กะงาน ({items.length})</CH>
        <div style={{ padding: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 65px 65px 90px 26px", gap: 3, marginBottom: 4, fontSize: 9, fontWeight: 700, color: C.txM }}>
            <span>ชื่อกะ</span><span>วันทำงาน</span><span>เข้า</span><span>ออก</span><span>พักเที่ยง</span><span></span>
          </div>
          {items.map(function(sh) {
            return (<div key={sh.id} style={{ display: "grid", gridTemplateColumns: "1fr 80px 65px 65px 90px 26px", gap: 3, marginBottom: 3, alignItems: "center" }}>
              <input value={sh.nm||""} onChange={function(e){updA("shifts",sh.id,"nm",e.target.value);}} placeholder="กะปกติ" style={{ padding: "3px 5px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 11, fontWeight: 600, fontFamily: ff }} />
              <input value={sh.days||""} onChange={function(e){updA("shifts",sh.id,"days",e.target.value);}} placeholder="จ-ศ" style={{ padding: "3px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="time" value={sh.in1||""} onChange={function(e){updA("shifts",sh.id,"in1",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="time" value={sh.out1||""} onChange={function(e){updA("shifts",sh.id,"out1",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input value={sh.brk||""} onChange={function(e){updA("shifts",sh.id,"brk",e.target.value);}} placeholder="12:00-13:00" style={{ padding: "2px 4px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <button onClick={function(){rmA("shifts",sh.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
            </div>);
          })}
        </div>
      </Crd>);
    }

    function secResign() {
      var rs = emp.resign || {};
      return (<Crd><CH>🚪 ลาออก / พ้นสภาพ</CH><div style={{ padding: 12 }}>
        {!rs.dt && <div style={{ textAlign: "center", padding: 20, color: C.txM }}>
          <div style={{ fontSize: 14 }}>ยังไม่มีคำขอลาออก</div>
          <Btn v="danger" style={{ marginTop: 8 }} onClick={function(){upd("resign",{dt:new Date().toISOString().slice(0,10),lastDay:"",reason:"",st:"pending",approver:"",note:""});}}>📝 สร้างคำขอลาออก</Btn>
        </div>}
        {rs.dt && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div><span style={{ fontSize: 11, color: C.txM }}>วันที่ยื่น</span><input type="date" value={rs.dt||""} onChange={function(e){upd("resign",Object.assign({},rs,{dt:e.target.value}));}} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid "+C.border, fontSize: 12, fontFamily: ff }} /></div>
          <div><span style={{ fontSize: 11, color: C.txM }}>วันทำงานวันสุดท้าย</span><input type="date" value={rs.lastDay||""} onChange={function(e){upd("resign",Object.assign({},rs,{lastDay:e.target.value}));}} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid "+C.border, fontSize: 12, fontFamily: ff }} /></div>
          <div style={{ gridColumn: "span 2" }}><span style={{ fontSize: 11, color: C.txM }}>เหตุผลการลาออก</span><textarea value={rs.reason||""} onChange={function(e){upd("resign",Object.assign({},rs,{reason:e.target.value}));}} placeholder="เหตุผล" rows={2} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid "+C.border, fontSize: 12, fontFamily: ff, resize: "vertical" }} /></div>
          <div><span style={{ fontSize: 11, color: C.txM }}>สถานะ</span><select value={rs.st||"pending"} onChange={function(e){upd("resign",Object.assign({},rs,{st:e.target.value}));}} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid "+C.border, fontSize: 12, fontFamily: ff }}>{ST.map(function(s){return<option key={s.k} value={s.k}>{s.l}</option>;})}</select></div>
          <div><span style={{ fontSize: 11, color: C.txM }}>ผู้อนุมัติ</span><input value={rs.approver||""} onChange={function(e){upd("resign",Object.assign({},rs,{approver:e.target.value}));}} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid "+C.border, fontSize: 12, fontFamily: ff }} /></div>
          <div style={{ gridColumn: "span 2", textAlign: "right" }}><Btn v="danger" onClick={function(){if(confirm("ยกเลิกคำขอลาออก?"))upd("resign",null);}}>🗑️ ยกเลิกคำขอ</Btn></div>
        </div>}
      </div></Crd>);
    }

    function secLicense() {
      var items = emp.licenses || [];
      return (<Crd><CH right={<Btn v="primary" onClick={function(){addA("licenses",{nm:"",no:"",issue:"",exp:"",file:""});}}>+ เพิ่มใบอนุญาต</Btn>}>📋 บันทึกใบอนุญาต / ใบรับรอง ({items.length})</CH>
        <div style={{ padding: 8 }}>
          {items.map(function(lc) {
            var isExp = lc.exp && new Date(lc.exp) < new Date();
            return (<div key={lc.id} style={{ padding: 8, marginBottom: 4, background: C.bL, borderRadius: 6, borderLeft: "3px solid " + (isExp ? C.r : C.g) }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 90px 90px 26px", gap: 4, alignItems: "center" }}>
                <input value={lc.nm||""} onChange={function(e){updA("licenses",lc.id,"nm",e.target.value);}} placeholder="ชื่อใบอนุญาต" style={{ padding: "3px 5px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 11, fontWeight: 600, fontFamily: ff }} />
                <input value={lc.no||""} onChange={function(e){updA("licenses",lc.id,"no",e.target.value);}} placeholder="เลขที่" style={{ padding: "3px 5px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 11, fontFamily: ff }} />
                <input type="date" value={lc.issue||""} onChange={function(e){updA("licenses",lc.id,"issue",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
                <div><input type="date" value={lc.exp||""} onChange={function(e){updA("licenses",lc.id,"exp",e.target.value);}} style={{ padding: "2px 3px", borderRadius: 4, border: "1px solid "+(isExp?C.r:C.border), fontSize: 10, fontFamily: ff }} />{isExp && <span style={{ fontSize: 9, color: C.r, fontWeight: 700 }}> หมดอายุ!</span>}</div>
                <button onClick={function(){rmA("licenses",lc.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
              </div>
            </div>);
          })}
        </div>
      </Crd>);
    }

    function secTime() {
      return (<Crd><CH right={<Btn v="primary" onClick={function(){addA("timeRec",{dt:new Date().toISOString().slice(0,10),in1:"08:30",out1:"17:30",ot:0,status:"ปกติ",note:""});}}>+ บันทึก</Btn>}>📊 ประวัติเวลาทำงาน ({(emp.timeRec||[]).length})</CH>
        <div style={{ padding: 6, maxHeight: 300, overflowY: "auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "90px 65px 65px 45px 65px 1fr 26px", gap: 3, marginBottom: 3, fontSize: 9, fontWeight: 700, color: C.txM }}>
            <span>วันที่</span><span>เข้า</span><span>ออก</span><span>OT</span><span>สถานะ</span><span>หมายเหตุ</span><span></span>
          </div>
          {(emp.timeRec||[]).map(function(tr) {
            var stC=tr.status==="ปกติ"?C.g:tr.status==="มาสาย"?C.o:tr.status==="ขาดงาน"?C.r:C.txM;
            return (<div key={tr.id} style={{ display: "grid", gridTemplateColumns: "90px 65px 65px 45px 65px 1fr 26px", gap: 3, marginBottom: 2, alignItems: "center" }}>
              <input type="date" value={tr.dt||""} onChange={function(e){updA("timeRec",tr.id,"dt",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="time" value={tr.in1||""} onChange={function(e){updA("timeRec",tr.id,"in1",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="time" value={tr.out1||""} onChange={function(e){updA("timeRec",tr.id,"out1",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <input type="number" value={tr.ot||0} onChange={function(e){updA("timeRec",tr.id,"ot",Number(e.target.value));}} style={{ width: 35, padding: "2px 2px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <select value={tr.status||"ปกติ"} onChange={function(e){updA("timeRec",tr.id,"status",e.target.value);}} style={{ padding: "2px 2px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 9, fontFamily: ff, color: stC }}>{["ปกติ","มาสาย","ขาดงาน","WFH","ลา","วันหยุด","คำขอ","นอกพื้นที่"].map(function(s){return<option key={s} value={s}>{s}</option>;})}</select>
              <input value={tr.note||""} onChange={function(e){updA("timeRec",tr.id,"note",e.target.value);}} placeholder="หมายเหตุ" style={{ padding: "2px 3px", borderRadius: 3, border: "1px solid "+C.border, fontSize: 10, fontFamily: ff }} />
              <button onClick={function(){rmA("timeRec",tr.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
            </div>);
          })}
        </div>
      </Crd>);
    }

    return (<div>
      {/* Menu Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 10 }}>
        {MENU.map(function(m) {
          var isActive = lvSec === m.k;
          return (<button key={m.k} onClick={function(){setLvSec(m.k); if(m.k!=="checkin")stopCamera();}} style={{ padding: "10px 4px", borderRadius: 10, border: isActive ? "2px solid "+m.c : "1.5px solid "+C.border, background: isActive ? m.c+"12" : C.card, cursor: "pointer", textAlign: "center", fontFamily: ff }}>
            <div style={{ fontSize: 22 }}>{m.icon}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: isActive ? m.c : C.txS, marginTop: 2 }}>{m.l}</div>
          </button>);
        })}
      </div>
      {/* Content */}
      {lvSec === "dashboard" && secDashboard()}
      {lvSec === "checkin" && secCheckin()}
      {lvSec === "leave" && secLeave()}
      {lvSec === "ot" && secOT()}
      {lvSec === "offsite" && secOffsite()}
      {lvSec === "shift" && secShift()}
      {lvSec === "resign" && secResign()}
      {lvSec === "license" && secLicense()}
      {lvSec === "time" && secTime()}
    </div>);
  }

  /* ═══ DOCUMENTS ═══ */
  function TDocs() {
    if (!emp) return null;
    var DT = ["หนังสือรับรอง","หนังสือรับรองเงินเดือน","ภ.ง.ด.91","ภ.ง.ด.1ก","สำเนาทะเบียนบ้าน","บัตรประชาชน คุณรัศมี","สำเนาทะเบียนบ้าน คุณนิติ","งบการเงิน","หน้าสมุดบัญชี","บัตรเครดิต","อื่นๆ"];
    var ST = [{k:"pending",l:"รอดำเนินการ",c:C.o},{k:"approved",l:"อนุมัติ",c:C.g},{k:"processing",l:"กำลังดำเนินการ",c:C.b},{k:"completed",l:"เสร็จสิ้น",c:C.g},{k:"rejected",l:"ปฏิเสธ",c:C.r}];
    var docs = emp.docReq || [];

    function fileInput2(itemId, field) {
      return React.createElement("input", { type: "file", accept: "image/*,.pdf,.doc,.docx,.xlsx", style: { fontSize: 10, width: 140 }, onChange: function(e) {
        var f = e.target.files[0]; if (!f) return;
        var reader = new FileReader(); reader.onload = function(ev) { updA("docReq", itemId, field, ev.target.result); }; reader.readAsDataURL(f);
      }});
    }

    return (<div>
      <Crd style={{ marginBottom: 10 }}><CH right={<div style={{ display: "flex", gap: 4 }}>
        <Tag color={C.b} bg={C.bL2}>{docs.length} รายการ</Tag>
        <Btn v="primary" onClick={function(){addA("docReq",{tp:"หนังสือรับรอง",purpose:"",reqDt:new Date().toISOString().slice(0,10),st:"pending",approver:"",note:"",file:"",fileOut:""});}}>+ คำขอเอกสารใหม่</Btn>
      </div>}>📂 คำร้องขอเอกสารสำคัญ</CH>
        <div style={{ padding: 8, maxHeight: 500, overflowY: "auto" }}>
          {docs.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM }}>ยังไม่มีคำร้องขอเอกสาร — กด "คำขอเอกสารใหม่" เพื่อเริ่ม</div>}
          {docs.map(function(dc) {
            var stInfo = ST.find(function(s){return s.k===dc.st;}) || {l:dc.st,c:C.txM};
            return (<div key={dc.id} style={{ padding: 10, marginBottom: 8, background: C.bL, borderRadius: 8, borderLeft: "4px solid " + stInfo.c }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <Tag color={C.b} bg={C.bL2} style={{ fontWeight: 700 }}>📄 {dc.tp}</Tag>
                  <Tag color={stInfo.c} bg={stInfo.c+"15"}>{stInfo.l}</Tag>
                  <span style={{ fontSize: 10, color: C.txM }}>วันที่ขอ: {dc.reqDt}</span>
                </div>
                <button onClick={function(){rmA("docReq",dc.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 12 }}>✕</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 11 }}>
                <div><span style={{ color: C.txM }}>ประเภทเอกสาร </span><select value={dc.tp} onChange={function(e){updA("docReq",dc.id,"tp",e.target.value);}} style={{ width: "100%", padding: "3px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff }}>{DT.map(function(d){return<option key={d} value={d}>{d}</option>;})}</select></div>
                <div><span style={{ color: C.txM }}>วัตถุประสงค์ </span><input value={dc.purpose||""} onChange={function(e){updA("docReq",dc.id,"purpose",e.target.value);}} placeholder="วัตถุประสงค์ เช่น ยื่นวีซ่า" style={{ width: "100%", padding: "3px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff }} /></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, fontSize: 11, marginTop: 4 }}>
                <div><span style={{ color: C.txM }}>สถานะ </span><select value={dc.st} onChange={function(e){updA("docReq",dc.id,"st",e.target.value);}} style={{ padding: "3px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff }}>{ST.map(function(s){return<option key={s.k} value={s.k}>{s.l}</option>;})}</select></div>
                <div><span style={{ color: C.txM }}>ผู้อนุมัติ </span><input value={dc.approver||""} onChange={function(e){updA("docReq",dc.id,"approver",e.target.value);}} placeholder="ชื่อผู้อนุมัติ" style={{ padding: "3px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff }} /></div>
                <div><span style={{ color: C.txM }}>วันที่ขอ </span><input type="date" value={dc.reqDt||""} onChange={function(e){updA("docReq",dc.id,"reqDt",e.target.value);}} style={{ padding: "3px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff }} /></div>
              </div>
              <div style={{ marginTop: 4, fontSize: 11 }}>
                <span style={{ color: C.txM }}>หมายเหตุ </span><input value={dc.note||""} onChange={function(e){updA("docReq",dc.id,"note",e.target.value);}} placeholder="หมายเหตุเพิ่มเติม" style={{ width: "70%", padding: "3px 5px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff }} />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 6, alignItems: "center" }}>
                <div style={{ flex: 1 }}><span style={{ fontSize: 10, color: C.txM }}>📎 อัพโหลดเอกสารแนบ</span><br/>{fileInput2(dc.id, "file")}{dc.file && <span><Tag color={C.g} bg={C.gL} style={{ fontSize: 9 }}>✓ มีไฟล์</Tag> <button onClick={function(){updA("docReq",dc.id,"file","");}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 9 }}>ลบ</button></span>}</div>
                <div style={{ flex: 1 }}><span style={{ fontSize: 10, color: C.b }}>📤 อัพโหลดเอกสารที่ออกให้</span><br/>{fileInput2(dc.id, "fileOut")}{dc.fileOut && <span><Tag color={C.b} bg={C.bL2} style={{ fontSize: 9 }}>✓ เอกสารพร้อม</Tag> <button onClick={function(){updA("docReq",dc.id,"fileOut","");}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 9 }}>ลบ</button></span>}</div>
                {dc.fileOut && <Btn v="soft" style={{ fontSize: 10, padding: "4px 8px" }} onClick={function(){var a=document.createElement("a");a.href=dc.fileOut;a.download=dc.tp+"_"+(emp.ec||"doc")+".pdf";a.click();}}>⬇ ดาวน์โหลด</Btn>}
              </div>
            </div>);
          })}
        </div>
      </Crd>
    </div>);
  }

  /* ═══ MODULE: PAYROLL — เงินเดือน + รายงานหน่วยงานรัฐ ═══ */
  function TPayroll() {
    if (!emp) return null;
    var pi = emp.payInfo || {taxId:"",ssNo:"",pvdPct:5,dependents:0,bankAcc:""};
    var slips = emp.payslips || [];
    var THM = ["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];

    function calcCurrentSlip() {
      var sal = Number(emp.sal || 0);
      var pa = Number(emp.pa || 0);
      var dil = Number(emp.dil || 0);
      var ot = Number(emp.ot || 0);
      var otHrs = Number(emp.ot ? Math.round(ot / 125) : 0);
      var gross = sal + pa + dil + ot;
      var ssDeduct = Math.min(Math.round(sal * 0.05), 750);
      var pvdDeduct = Math.round(sal * (pi.pvdPct || 5) / 100);
      var taxDeduct = 0;
      var net = gross - ssDeduct - pvdDeduct - taxDeduct;
      return {sal,pa,dil,ot,otHrs,gross,ssDeduct,pvdDeduct,taxDeduct,net};
    }
    var cs = calcCurrentSlip();

    function genSlipNow() {
      var now = new Date();
      var slip = {id:uid(), yr:now.getFullYear()+543-543, mo:now.getMonth()+1, salary:cs.sal, allowance:cs.pa, dil:cs.dil, ot:cs.ot, otHrs:cs.otHrs, bonus:0, ssDeduct:cs.ssDeduct, pvdDeduct:cs.pvdDeduct, taxDeduct:cs.taxDeduct, gross:cs.gross, net:cs.net};
      addA("payslips", slip);
      alert("✓ สร้าง Payslip เดือน " + THM[slip.mo] + " " + slip.yr + " เรียบร้อย");
    }

    function downloadReport(type) {
      alert("📥 กำลังเตรียมไฟล์ " + type + "\n\nเอกสารนี้จะส่งให้:\n• กรมสรรพากร (ภ.ง.ด.)\n• สำนักงานประกันสังคม\n• กองทุนสำรองเลี้ยงชีพ\n\n(ในระบบจริงจะ generate ไฟล์ตามรูปแบบที่หน่วยงานรัฐยอมรับ)");
    }

    return (<div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 10 }}>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>เงินเดือนพื้นฐาน</div><div style={{ fontSize: 18, fontWeight: 800, color: C.g }}>฿{cs.sal.toLocaleString()}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>เบี้ยขยัน</div><div style={{ fontSize: 18, fontWeight: 800, color: C.b }}>฿{cs.dil.toLocaleString()}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>OT ({cs.otHrs} ชม.)</div><div style={{ fontSize: 18, fontWeight: 800, color: C.y }}>฿{cs.ot.toLocaleString()}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center", background: C.gL }}><div style={{ fontSize: 10, color: C.txM }}>รับสุทธิ</div><div style={{ fontSize: 20, fontWeight: 800, color: C.g }}>฿{cs.net.toLocaleString()}</div></Crd>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
        {/* Payslip Preview */}
        <Crd><CH right={<Btn v="primary" onClick={genSlipNow}>+ สร้าง Payslip เดือนนี้</Btn>}>💵 Payslip ปัจจุบัน (Preview)</CH>
          <div style={{ padding: 12, fontSize: 12 }}>
            <div style={{ fontWeight: 700, color: C.g, marginBottom: 6 }}>รายได้</div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>เงินเดือนพื้นฐาน</span><span style={{ fontWeight: 600, color: C.g }}>฿{cs.sal.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>ค่าตำแหน่ง</span><span style={{ fontWeight: 600 }}>฿{cs.pa.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>เบี้ยขยัน</span><span style={{ fontWeight: 600, color: C.g }}>฿{cs.dil.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>OT ({cs.otHrs} ชม. × 125)</span><span style={{ fontWeight: 600, color: C.g }}>฿{cs.ot.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderTop: "2px solid " + C.border, marginTop: 4 }}><span style={{ fontWeight: 800, color: C.g }}>รวมรายได้</span><span style={{ fontWeight: 800, color: C.g, fontSize: 13 }}>฿{cs.gross.toLocaleString()}.00</span></div>

            <div style={{ fontWeight: 700, color: C.r, marginTop: 10, marginBottom: 6 }}>รายการหัก</div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>ประกันสังคม 5% (เพดาน 750)</span><span style={{ fontWeight: 600, color: C.r }}>- ฿{cs.ssDeduct.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>PVD {pi.pvdPct}%</span><span style={{ fontWeight: 600, color: C.r }}>- ฿{cs.pvdDeduct.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.border }}><span style={{ color: C.txM }}>ภาษีหัก ณ ที่จ่าย</span><span style={{ fontWeight: 600, color: C.r }}>- ฿{cs.taxDeduct.toLocaleString()}.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", marginTop: 6, background: C.gL, borderRadius: 8 }}><span style={{ fontWeight: 800, color: C.g, fontSize: 14 }}>รับสุทธิ</span><span style={{ fontWeight: 800, color: C.g, fontSize: 16 }}>฿{cs.net.toLocaleString()}.00</span></div>
          </div>
        </Crd>

        {/* Payroll Info + Government Reports */}
        <div>
          <Crd style={{ marginBottom: 10 }}><CH>🏦 ข้อมูลภาษี/บัญชี</CH>
            <div style={{ padding: 10, fontSize: 11 }}>
              <div style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "center" }}><span style={{ color: C.txM, minWidth: 90 }}>เลขประจำตัวภาษี</span><input value={pi.taxId} onChange={function(e){upd("payInfo",Object.assign({},pi,{taxId:e.target.value}));}} placeholder="x-xxxx-xxxxx-xx-x" style={{ flex: 1, padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "center" }}><span style={{ color: C.txM, minWidth: 90 }}>เลข ปกส.</span><input value={pi.ssNo} onChange={function(e){upd("payInfo",Object.assign({},pi,{ssNo:e.target.value}));}} placeholder="xxxxxxxxxx" style={{ flex: 1, padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "center" }}><span style={{ color: C.txM, minWidth: 90 }}>PVD %</span><input type="number" value={pi.pvdPct} onChange={function(e){upd("payInfo",Object.assign({},pi,{pvdPct:Number(e.target.value)}));}} style={{ width: 60, padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /><span style={{ fontSize: 11, color: C.txM }}>%</span></div>
              <div style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "center" }}><span style={{ color: C.txM, minWidth: 90 }}>ผู้อุปการะ</span><input type="number" value={pi.dependents} onChange={function(e){upd("payInfo",Object.assign({},pi,{dependents:Number(e.target.value)}));}} style={{ width: 60, padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /><span style={{ fontSize: 11, color: C.txM }}>คน</span></div>
              <div style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "center" }}><span style={{ color: C.txM, minWidth: 90 }}>เลขที่บัญชี</span><input value={pi.bankAcc} onChange={function(e){upd("payInfo",Object.assign({},pi,{bankAcc:e.target.value}));}} placeholder="xxx-x-xxxxx-x" style={{ flex: 1, padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
            </div>
          </Crd>

          <Crd><CH>📄 รายงานหน่วยงานรัฐ (Auto)</CH>
            <div style={{ padding: 8 }}>
              {[
                ["ภ.ง.ด.1","ภาษีหัก ณ ที่จ่าย รายเดือน",C.g],
                ["ภ.ง.ด.1ก","ภาษีหัก ณ ที่จ่าย ปีละครั้ง",C.g],
                ["ภ.ง.ด.91","หนังสือรับรองการเสียภาษี",C.g],
                ["สปส.1-10","ประกันสังคม รายเดือน",C.b],
                ["กท.20ก","กองทุนสำรองเลี้ยงชีพ",C.o],
              ].map(function(rp,i){return (<div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 8, marginBottom: 4, background: C.bL, borderRadius: 6, borderLeft: "3px solid " + rp[2] }}>
                <div><div style={{ fontSize: 12, fontWeight: 700, color: rp[2] }}>📄 {rp[0]}</div><div style={{ fontSize: 9, color: C.txM }}>{rp[1]}</div></div>
                <Btn v="soft" style={{ fontSize: 10, padding: "4px 10px" }} onClick={function(){downloadReport(rp[0]);}}>⬇ Download</Btn>
              </div>);})}
            </div>
          </Crd>
        </div>
      </div>

      {/* Payslip History */}
      <Crd><CH right={<Tag color={C.b} bg={C.bL2}>{slips.length} เดือน</Tag>}>📊 ประวัติ Payslip</CH>
        <div style={{ padding: 8, maxHeight: 350, overflowY: "auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "70px 90px 80px 80px 80px 80px 80px 100px 30px", gap: 4, marginBottom: 4, fontSize: 9, fontWeight: 700, color: C.txM, padding: "4px 6px", background: C.bL, borderRadius: 4 }}>
            <span>ปี/เดือน</span><span>เงินเดือน</span><span>OT</span><span>โบนัส</span><span>รวมรายได้</span><span>ปกส.</span><span>PVD</span><span>รับสุทธิ</span><span></span>
          </div>
          {slips.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีประวัติ Payslip — กด "+ สร้าง Payslip เดือนนี้"</div>}
          {slips.map(function(sl) {
            return (<div key={sl.id} style={{ display: "grid", gridTemplateColumns: "70px 90px 80px 80px 80px 80px 80px 100px 30px", gap: 4, padding: "5px 6px", marginBottom: 2, background: "#fff", border: "1px solid " + C.bL, borderRadius: 4, fontSize: 11, alignItems: "center" }}>
              <span style={{ fontWeight: 700, color: C.g }}>{THM[sl.mo]} {sl.yr}</span>
              <span style={{ fontWeight: 600 }}>฿{(sl.salary||0).toLocaleString()}</span>
              <span style={{ color: C.y }}>฿{(sl.ot||0).toLocaleString()}</span>
              <span style={{ color: C.pk||C.r }}>฿{(sl.bonus||0).toLocaleString()}</span>
              <span style={{ fontWeight: 700, color: C.g }}>฿{(sl.gross||0).toLocaleString()}</span>
              <span style={{ color: C.r }}>-{(sl.ssDeduct||0).toLocaleString()}</span>
              <span style={{ color: C.r }}>-{(sl.pvdDeduct||0).toLocaleString()}</span>
              <span style={{ fontWeight: 800, color: C.g }}>฿{(sl.net||0).toLocaleString()}</span>
              <button onClick={function(){rmA("payslips",sl.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
            </div>);
          })}
        </div>
      </Crd>
    </div>);
  }

  /* ═══ MODULE: SURVEY — แบบสำรวจความพึงพอใจ ═══ */
  function TSurvey() {
    if (!emp) return null;
    var surveys = emp.surveys || [];
    var ST = [{k:"pending",l:"รอตอบ",c:C.o},{k:"completed",l:"ตอบแล้ว",c:C.g},{k:"closed",l:"ปิดแล้ว",c:C.txM}];
    var TP = [{k:"engagement",l:"Employee Engagement",c:C.g},{k:"360",l:"360° Feedback",c:C.b},{k:"wellness",l:"Workplace Wellness",c:C.o},{k:"exit",l:"Exit Interview",c:C.r},{k:"custom",l:"แบบสำรวจอื่นๆ",c:C.txM}];

    var avgScore = 0; var done = 0;
    surveys.forEach(function(s){if(s.st==="completed"&&s.score>0){avgScore+=s.score;done++;}});
    avgScore = done > 0 ? avgScore / done : 0;

    return (<div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 10 }}>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>คะแนนเฉลี่ย</div><div style={{ fontSize: 22, fontWeight: 800, color: avgScore >= 8 ? C.g : avgScore >= 6 ? C.y : C.r }}>{avgScore.toFixed(1)}/10</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>ตอบแล้ว</div><div style={{ fontSize: 22, fontWeight: 800, color: C.g }}>{surveys.filter(function(s){return s.st==="completed";}).length}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>รอตอบ</div><div style={{ fontSize: 22, fontWeight: 800, color: C.o }}>{surveys.filter(function(s){return s.st==="pending";}).length}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>ทั้งหมด</div><div style={{ fontSize: 22, fontWeight: 800, color: C.b }}>{surveys.length}</div></Crd>
      </div>

      <Crd style={{ marginBottom: 10 }}><CH right={<Btn v="primary" onClick={function(){addA("surveys",{nm:"แบบสำรวจใหม่",tp:"engagement",dt:new Date().toISOString().slice(0,10),st:"pending",score:0,answers:[]});}}>+ สร้างแบบสำรวจ</Btn>}>📋 รายการแบบสำรวจ</CH>
        <div style={{ padding: 8, maxHeight: 500, overflowY: "auto" }}>
          {surveys.length === 0 && <div style={{ padding: 30, textAlign: "center", color: C.txM }}>ยังไม่มีแบบสำรวจ</div>}
          {surveys.map(function(sv) {
            var stI = ST.find(function(s){return s.k===sv.st;}) || {l:sv.st,c:C.txM};
            var tpI = TP.find(function(t){return t.k===sv.tp;}) || {l:sv.tp,c:C.txM};
            return (<div key={sv.id} style={{ padding: 10, marginBottom: 6, background: C.bL, borderRadius: 8, borderLeft: "4px solid " + tpI.c }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flex: 1 }}>
                  <input value={sv.nm||""} onChange={function(e){updA("surveys",sv.id,"nm",e.target.value);}} style={{ flex: 1, padding: "3px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 13, fontWeight: 700, fontFamily: ff, outline: "none", background: "#fff" }} />
                  <Tag color={tpI.c} bg={tpI.c+"15"}>{tpI.l}</Tag>
                  <Tag color={stI.c} bg={stI.c+"15"}>{stI.l}</Tag>
                  {sv.st === "completed" && <Tag color={sv.score>=8?C.g:sv.score>=6?C.y:C.r} bg={(sv.score>=8?C.g:sv.score>=6?C.y:C.r)+"15"} style={{ fontWeight: 800 }}>{sv.score.toFixed(1)}/10</Tag>}
                </div>
                <button onClick={function(){rmA("surveys",sv.id);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 12, marginLeft: 6 }}>✕</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, fontSize: 10, marginBottom: 6 }}>
                <div><span style={{ color: C.txM }}>ประเภท </span><select value={sv.tp} onChange={function(e){updA("surveys",sv.id,"tp",e.target.value);}} style={{ padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 10, fontFamily: ff }}>{TP.map(function(t){return<option key={t.k} value={t.k}>{t.l}</option>;})}</select></div>
                <div><span style={{ color: C.txM }}>วันที่ </span><input type="date" value={sv.dt||""} onChange={function(e){updA("surveys",sv.id,"dt",e.target.value);}} style={{ padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 10, fontFamily: ff }} /></div>
                <div><span style={{ color: C.txM }}>สถานะ </span><select value={sv.st} onChange={function(e){updA("surveys",sv.id,"st",e.target.value);}} style={{ padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 10, fontFamily: ff }}>{ST.map(function(s){return<option key={s.k} value={s.k}>{s.l}</option>;})}</select></div>
              </div>

              {/* 360° Result Matrix */}
              {sv.st === "completed" && sv.feedback && sv.feedback.length > 0 && (function(){
                // เฉพาะ Admin / HR Mgr ดูชื่อผู้ประเมินได้ — ใช้ effective role (รองรับ Demo Preview Mode)
                var effectiveRoleKey = (canPreview && previewRole) ? previewRole : currentUser.role;
                var canSeeAssessor = (effectiveRoleKey === "admin" || effectiveRoleKey === "hrMgr");
                function maskName(idx) {
                  return lang === "en" ? ("Assessor " + (idx+1)) : ("ผู้ประเมินคนที่ " + (idx+1));
                }
                return (<div style={{ padding: 10, background: "#fff", borderRadius: 6, marginTop: 6, border: "1px solid " + C.border }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#1976D2" }}>🎯 360° Result · {sv.feedback.length} {lang === "en" ? "assessors" : "ผู้ประเมิน"} · {sv.questions ? sv.questions.length : sv.avgPerQ.length} {lang === "en" ? "items" : "ข้อ"} {sv.cycle ? "· " + sv.cycle : ""}</div>
                  {!canSeeAssessor && (<div style={{ padding: "3px 10px", background: "#FFF8E1", color: "#A47917", border: "1px solid " + C.y + "40", borderRadius: 4, fontSize: 10, fontWeight: 600 }}>
                    🔒 {lang === "en" ? "Assessor identity hidden (anonymous mode)" : "ปกปิดชื่อผู้ประเมิน (Anonymous)"}
                  </div>)}
                  {canSeeAssessor && <button onClick={function(){
                    var qLabels = (sv.questions || sv.avgPerQ.map(function(_,i){ return "Q" + (i+1); }));
                    var qN = qLabels.length;
                    var rows = [];
                    // Header row 1: question numbers
                    var hdr = ["ชื่อผู้ประเมิน", "ระยะเวลาการทำงานกับบริษัท", "ชื่อผู้ถูกประเมิน"];
                    for (var i = 1; i <= qN; i++) {
                      var meta = sv.questionMeta && sv.questionMeta[i-1];
                      hdr.push(meta && meta.label ? (i + ". " + meta.label) : String(i));
                    }
                    hdr.push("Total"); hdr.push("คะแนนความพึงพอใจต่อคน (%)"); hdr.push("ข้อเสนอแนะ");
                    rows.push(hdr);
                    sv.feedback.forEach(function(fb){
                      var r = [fb.assessor || "", fb.years || "", emp.nick || emp.name || ""];
                      fb.scores.forEach(function(s){ r.push(s); });
                      r.push(fb.sum); r.push(fb.pct + "%"); r.push(fb.suggestion || "");
                      rows.push(r);
                    });
                    var totalRow = ["Total", "", ""]; var pctRow = ["คะแนนความพึงพอใจต่อข้อ (%)", "", ""];
                    for (var qi = 0; qi < qN; qi++) {
                      var sum = sv.feedback.reduce(function(s, fb){ return s + (fb.scores[qi] || 0); }, 0);
                      var max = sv.feedback.length * 10;
                      totalRow.push(sum); pctRow.push(max ? Math.round(sum/max*1000)/10 + "%" : "0%");
                    }
                    totalRow.push(""); totalRow.push(""); totalRow.push("");
                    pctRow.push(""); pctRow.push(""); pctRow.push("");
                    rows.push(totalRow); rows.push(pctRow);
                    var ws = XLSX.utils.aoa_to_sheet(rows);
                    var wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, "Result");
                    XLSX.writeFile(wb, (emp.nick || emp.name || "result") + "_360_Result.xlsx");
                  }} style={{ padding: "3px 10px", background: "#1976D2", color: "#fff", border: "none", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 600, cursor: "pointer" }}>📊 Export Result Excel</button>}
                </div>
                {/* Matrix table */}
                <div style={{ overflowX: "auto", marginTop: 6 }}>
                  <table style={{ borderCollapse: "collapse", fontSize: 10, fontFamily: ff, minWidth: "100%" }}>
                    <thead>
                      <tr style={{ background: C.bL }}>
                        <th style={{ padding: "5px 6px", border: "1px solid " + C.border, textAlign: "left", whiteSpace: "nowrap" }}>ผู้ประเมิน</th>
                        <th style={{ padding: "5px 6px", border: "1px solid " + C.border, textAlign: "left", whiteSpace: "nowrap" }}>ระยะเวลา</th>
                        {(sv.questions || sv.avgPerQ.map(function(_,i){return "Q"+(i+1);})).map(function(qText, qi){
                          var meta = sv.questionMeta && sv.questionMeta[qi];
                          var shortLabel = meta && meta.key ? meta.key : (qi + 1);
                          var tooltip = meta ? (meta.label + "\n\n" + meta.full) : qText;
                          return <th key={qi} title={tooltip} style={{ padding: "5px 6px", border: "1px solid " + C.border, textAlign: "center", minWidth: 28, cursor: "help" }}>{shortLabel}</th>;
                        })}
                        <th style={{ padding: "5px 6px", border: "1px solid " + C.border, textAlign: "center", background: C.gL }}>Total</th>
                        <th style={{ padding: "5px 6px", border: "1px solid " + C.border, textAlign: "center", background: C.gL }}>%</th>
                        <th style={{ padding: "5px 6px", border: "1px solid " + C.border, textAlign: "left", minWidth: 100 }}>ข้อเสนอแนะ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sv.feedback.map(function(fb, fi){
                        // ชื่อผู้ประเมิน → ปกปิดถ้าไม่ใช่ admin/hrMgr (ความลับ)
                        // Comments → เปิดให้ทุก role เห็น (เพื่อ self-improvement)
                        var displayAssessor = canSeeAssessor ? (fb.assessor || "—") : maskName(fi);
                        return (<tr key={fi}>
                          <td style={{ padding: "4px 6px", border: "1px solid " + C.border, whiteSpace: "nowrap", fontWeight: 600, fontStyle: canSeeAssessor ? "normal" : "italic", color: canSeeAssessor ? C.tx : C.txS }}>{displayAssessor}</td>
                          <td style={{ padding: "4px 6px", border: "1px solid " + C.border, whiteSpace: "nowrap", color: C.txS }}>{fb.years || "—"}</td>
                          {fb.scores.map(function(s, qi){
                            var color = s >= 9 ? C.g : s >= 7 ? "#1976D2" : s >= 5 ? C.y : C.r;
                            return (<td key={qi} style={{ padding: "4px 6px", border: "1px solid " + C.border, textAlign: "center", color: color, fontWeight: 700 }}>{s}</td>);
                          })}
                          <td style={{ padding: "4px 6px", border: "1px solid " + C.border, textAlign: "center", background: C.gL, fontWeight: 800, color: C.g }}>{fb.sum}</td>
                          <td style={{ padding: "4px 6px", border: "1px solid " + C.border, textAlign: "center", background: fb.pct >= 90 ? "#1D6B3520" : fb.pct >= 80 ? "#6BC46B25" : fb.pct >= 70 ? "#F5B01E25" : "#C0392B15", fontWeight: 800, color: fb.pct >= 90 ? "#1D6B35" : fb.pct >= 80 ? "#1D6B35" : fb.pct >= 70 ? "#A47917" : "#C0392B" }}>{fb.pct}%</td>
                          <td style={{ padding: "4px 6px", border: "1px solid " + C.border, fontSize: 10, color: C.txS }}>{fb.suggestion || "—"}</td>
                        </tr>);
                      })}
                      {/* Sum per question */}
                      <tr style={{ background: "#FFF8E1", fontWeight: 800 }}>
                        <td style={{ padding: "4px 6px", border: "1px solid " + C.border }} colSpan={2}>Total</td>
                        {(sv.questions || sv.avgPerQ.map(function(_,i){return "Q"+(i+1);})).map(function(_, qi){
                          var sum = sv.feedback.reduce(function(s, fb){ return s + (fb.scores[qi] || 0); }, 0);
                          return <td key={qi} style={{ padding: "4px 6px", border: "1px solid " + C.border, textAlign: "center", color: C.tx }}>{sum}</td>;
                        })}
                        <td colSpan={3} style={{ border: "1px solid " + C.border }}></td>
                      </tr>
                      {/* % per question */}
                      <tr style={{ background: "#FFF8E1", fontWeight: 800 }}>
                        <td style={{ padding: "4px 6px", border: "1px solid " + C.border }} colSpan={2}>คะแนนความพึงพอใจต่อข้อ (%)</td>
                        {(sv.questions || sv.avgPerQ.map(function(_,i){return "Q"+(i+1);})).map(function(_, qi){
                          var sum = sv.feedback.reduce(function(s, fb){ return s + (fb.scores[qi] || 0); }, 0);
                          var max = sv.feedback.length * 10;
                          var pct = max ? Math.round(sum/max*1000)/10 : 0;
                          return <td key={qi} style={{ padding: "4px 6px", border: "1px solid " + C.border, textAlign: "center", color: pct >= 80 ? C.g : pct >= 60 ? C.y : C.r }}>{pct}%</td>;
                        })}
                        <td colSpan={3} style={{ border: "1px solid " + C.border }}></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {/* ── 📊 Hybrid Visualization Dashboard ── */}
                {(function(){
                  var qN = sv.avgPerQ.length;
                  if (qN === 0) return null;
                  // ── Grade by Synergy criteria (% based) — Motivational tone ──
                  function getSynergyGrade(p) {
                    if (p >= 90) return { th: "ยอดเยี่ยม", en: "Outstanding", color: "#1D6B35", emoji: "🌟", bg: "#1D6B3515" };
                    if (p >= 80) return { th: "เก่งมาก", en: "Excellent", color: "#6BC46B", emoji: "💪", bg: "#6BC46B20" };
                    if (p >= 70) return { th: "พัฒนาได้อีก", en: "Growing", color: "#F5B01E", emoji: "🌱", bg: "#F5B01E20" };
                    if (p >= 60) return { th: "ต้องพัฒนาต่อ", en: "Build Up", color: "#C0392B", emoji: "🚀", bg: "#C0392B15" };
                    return { th: "เริ่มต้นพัฒนา", en: "Starting Up", color: "#7F1D1D", emoji: "🌿", bg: "#7F1D1D15" };
                  }
                  var overallPct = sv.satisfactionPct || (sv.score * 10);
                  var grade = getSynergyGrade(overallPct);

                  var avgs = sv.avgPerQ.slice();
                  var indexed = avgs.map(function(a, i){
                    var meta = sv.questionMeta && sv.questionMeta[i];
                    var label = meta ? (meta.key ? meta.key + " · " + meta.title : meta.title) : (sv.questions[i] || ("Q" + (i+1)));
                    var shortLabel = meta ? (meta.key || meta.title.split(" ")[0]) : ("Q" + (i+1));
                    return { qi: i, avg: a, pct: (a/10)*100, label: label, short: shortLabel };
                  });
                  var sortedDesc = indexed.slice().sort(function(a,b){ return b.avg - a.avg; });
                  var top3 = sortedDesc.slice(0, 3);
                  var bottom3 = sortedDesc.slice(-3).reverse();

                  // Score distribution
                  var lowCount = 0, midCount = 0, highCount = 0;
                  sv.feedback.forEach(function(fb){
                    fb.scores.forEach(function(s){
                      if (s <= 4) lowCount++;
                      else if (s <= 7) midCount++;
                      else highCount++;
                    });
                  });
                  var totalCount = lowCount + midCount + highCount || 1;

                  // Years distribution
                  var yearsBuckets = {};
                  sv.feedback.forEach(function(fb){ var y = fb.years || "ไม่ระบุ"; yearsBuckets[y] = (yearsBuckets[y] || 0) + 1; });
                  var yKeys = Object.keys(yearsBuckets);

                  // Radar chart calculations
                  var radarSize = 320; var radarCx = 160; var radarCy = 160; var radarR = 110;
                  function radarPt(i, n, r) {
                    var a = (Math.PI * 2 * i) / n - Math.PI / 2;
                    return [radarCx + r * Math.cos(a), radarCy + r * Math.sin(a)];
                  }

                  // Circular gauge
                  var gaugeCirc = 2 * Math.PI * 60;
                  var gaugeOffset = gaugeCirc - (overallPct / 100) * gaugeCirc;

                  return (<details open style={{ marginTop: 10 }}>
                    <summary style={{ cursor: "pointer", padding: 10, background: "linear-gradient(90deg, " + grade.color + "15, " + grade.color + "05)", borderRadius: 7, fontSize: 12, fontWeight: 700, color: grade.color, listStyle: "none", display: "flex", alignItems: "center", gap: 6, border: "1px solid " + grade.color + "30" }}>
                      📊 {lang === "en" ? "Visualization Dashboard" : "Dashboard กราฟวิเคราะห์"}
                      <span style={{ marginLeft: "auto", fontSize: 10, color: C.txM }}>▼</span>
                    </summary>

                    {/* ─── HERO: Circular Gauge + Grade ─── */}
                    <div style={{
                      display: "grid", gridTemplateColumns: "auto 1fr", gap: 20,
                      padding: "18px 20px", background: "linear-gradient(135deg, " + grade.bg + ", #fff)",
                      borderRadius: 10, marginTop: 10, border: "1.5px solid " + grade.color + "40",
                      alignItems: "center",
                    }}>
                      <div style={{ position: "relative", width: 140, height: 140 }}>
                        <svg width="140" height="140" viewBox="0 0 140 140">
                          <circle cx={70} cy={70} r={60} fill="none" stroke="#E5E7EB" strokeWidth={12} />
                          <circle cx={70} cy={70} r={60} fill="none"
                            stroke={grade.color} strokeWidth={12}
                            strokeDasharray={gaugeCirc + ""}
                            strokeDashoffset={gaugeOffset + ""}
                            strokeLinecap="round"
                            transform="rotate(-90 70 70)"
                            style={{ transition: "stroke-dashoffset 0.8s ease" }}
                          />
                        </svg>
                        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                          <div style={{ fontSize: 32, fontWeight: 800, color: grade.color, lineHeight: 1, fontFamily: "'Inter','Segoe UI',sans-serif" }}>{Math.round(overallPct)}<span style={{ fontSize: 16 }}>%</span></div>
                          <div style={{ fontSize: 9, color: C.txM, marginTop: 3, letterSpacing: "0.06em", textTransform: "uppercase" }}>Satisfaction</div>
                        </div>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 2 }}>{lang === "en" ? "Overall Result" : "ผลประเมินรวม"}</div>
                        <div style={{ fontSize: 30, fontWeight: 800, color: grade.color, lineHeight: 1.1, marginBottom: 4 }}>{grade.emoji} {lang === "en" ? grade.en : grade.th}</div>
                        <div style={{ fontSize: 12, color: C.txS, marginBottom: 10 }}>{sv.feedback.length} {lang === "en" ? "assessors" : "ผู้ประเมิน"} · {sv.questions ? sv.questions.length : avgs.length} {lang === "en" ? "items" : "ข้อ"} {sv.cycle ? "· " + sv.cycle : ""}</div>
                        {/* Mini grade legend */}
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {[
                            { p: "90+", l: "ยอดเยี่ยม", c: "#1D6B35" },
                            { p: "80-89", l: "เก่งมาก", c: "#6BC46B" },
                            { p: "70-79", l: "พัฒนาได้อีก", c: "#F5B01E" },
                            { p: "60-69", l: "ต้องพัฒนาต่อ", c: "#C0392B" },
                          ].map(function(g){
                            var isCurrent = g.l === grade.th;
                            return (<div key={g.l} style={{ display: "flex", alignItems: "center", gap: 4, padding: "3px 8px", background: isCurrent ? g.c : g.c + "15", color: isCurrent ? "#fff" : g.c, borderRadius: 4, fontSize: 10, fontWeight: 700, border: "1px solid " + g.c + (isCurrent ? "" : "33") }}>
                              <span>{g.p}</span><span>·</span><span>{g.l}</span>
                            </div>);
                          })}
                        </div>
                      </div>
                    </div>

                    {/* ─── Top/Bottom Areas ─── */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                      <div style={{ padding: 12, background: "#1D6B3508", borderRadius: 8, border: "1px solid #1D6B3530" }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#1D6B35", marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>💪 {lang === "en" ? "Top 3 Strengths" : "3 จุดแข็งสูงสุด"}</div>
                        {top3.map(function(it, i){
                          var pct = it.avg * 10;
                          var g = getSynergyGrade(pct);
                          return (<div key={i} style={{ padding: "6px 0", borderBottom: i < 2 ? "1px dashed " + C.border : "none" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                              <span style={{ fontSize: 11, fontWeight: 600, color: C.tx, flex: 1 }}>{i+1}. {it.label}</span>
                              <span style={{ background: g.color, color: "#fff", padding: "2px 8px", borderRadius: 3, fontSize: 11, fontWeight: 700 }}>{it.avg.toFixed(1)} · {Math.round(pct)}%</span>
                            </div>
                            <div style={{ height: 4, background: "#E5E7EB", borderRadius: 2, overflow: "hidden" }}>
                              <div style={{ height: "100%", width: pct + "%", background: g.color }} />
                            </div>
                          </div>);
                        })}
                      </div>
                      <div style={{ padding: 12, background: "#C0392B08", borderRadius: 8, border: "1px solid #C0392B30" }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#C0392B", marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>🚀 {lang === "en" ? "Top 3 Growth Opportunities" : "3 โอกาสพัฒนาต่อยอด"}</div>
                        {bottom3.map(function(it, i){
                          var pct = it.avg * 10;
                          var g = getSynergyGrade(pct);
                          return (<div key={i} style={{ padding: "6px 0", borderBottom: i < 2 ? "1px dashed " + C.border : "none" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                              <span style={{ fontSize: 11, fontWeight: 600, color: C.tx, flex: 1 }}>{i+1}. {it.label}</span>
                              <span style={{ background: g.color, color: "#fff", padding: "2px 8px", borderRadius: 3, fontSize: 11, fontWeight: 700 }}>{it.avg.toFixed(1)} · {Math.round(pct)}%</span>
                            </div>
                            <div style={{ height: 4, background: "#E5E7EB", borderRadius: 2, overflow: "hidden" }}>
                              <div style={{ height: "100%", width: pct + "%", background: g.color }} />
                            </div>
                          </div>);
                        })}
                      </div>
                    </div>

                    {/* ─── Radar Chart (Spider) ─── */}
                    <div style={{ padding: 12, background: "#fff", border: "1px solid " + C.border, borderRadius: 8, marginTop: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" }}>🕸 {lang === "en" ? "Radar — All 18 Dimensions" : "Radar Chart — ทุกมิติ 18 ข้อ"}</div>
                      <div style={{ display: "flex", justifyContent: "center", padding: 4 }}>
                        <svg viewBox={"0 0 " + radarSize + " " + radarSize} width={Math.min(360, radarSize)} height={Math.min(360, radarSize)}>
                          {/* Grid circles */}
                          {[2, 4, 6, 8, 10].map(function(lv, li){
                            var pts = "";
                            for (var i = 0; i < indexed.length; i++) {
                              var p = radarPt(i, indexed.length, (radarR * lv) / 10);
                              pts += p[0] + "," + p[1] + " ";
                            }
                            return <polygon key={"grid"+li} points={pts} fill="none" stroke={li === 4 ? C.txM : "#E5E7EB"} strokeWidth={li === 4 ? 1.2 : 0.6} strokeDasharray={li === 4 ? "" : "2 2"} />;
                          })}
                          {/* Radial lines */}
                          {indexed.map(function(_, i){
                            var p = radarPt(i, indexed.length, radarR);
                            return <line key={"ln"+i} x1={radarCx} y1={radarCy} x2={p[0]} y2={p[1]} stroke="#E5E7EB" strokeWidth={0.5} />;
                          })}
                          {/* Benchmark polygon (8/10) */}
                          {(function(){
                            var pts = ""; for (var i = 0; i < indexed.length; i++) { var p = radarPt(i, indexed.length, (radarR * 8) / 10); pts += p[0] + "," + p[1] + " "; }
                            return <polygon points={pts} fill="none" stroke="#F5B01E" strokeWidth={1} strokeDasharray="3 2" opacity={0.6} />;
                          })()}
                          {/* Data polygon */}
                          {(function(){
                            var pts = ""; for (var i = 0; i < indexed.length; i++) { var p = radarPt(i, indexed.length, (radarR * indexed[i].avg) / 10); pts += p[0] + "," + p[1] + " "; }
                            return <polygon points={pts} fill={grade.color + "30"} stroke={grade.color} strokeWidth={2} strokeLinejoin="round" />;
                          })()}
                          {/* Dots */}
                          {indexed.map(function(it, i){
                            var p = radarPt(i, indexed.length, (radarR * it.avg) / 10);
                            var g = getSynergyGrade(it.avg * 10);
                            return <circle key={"dot"+i} cx={p[0]} cy={p[1]} r={3.5} fill={g.color} stroke="#fff" strokeWidth={1.5} />;
                          })}
                          {/* Labels */}
                          {indexed.map(function(it, i){
                            var p = radarPt(i, indexed.length, radarR + 16);
                            return <text key={"lbl"+i} x={p[0]} y={p[1]} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight={700} fill={C.tx} fontFamily={ff}>{it.short}</text>;
                          })}
                        </svg>
                      </div>
                      <div style={{ display: "flex", justifyContent: "center", gap: 14, fontSize: 10, color: C.txM, paddingTop: 4 }}>
                        <span><span style={{ display: "inline-block", width: 14, height: 3, background: grade.color, borderRadius: 2, marginRight: 4, verticalAlign: "middle" }}/>{lang === "en" ? "Actual Score" : "คะแนนจริง"}</span>
                        <span><span style={{ display: "inline-block", width: 14, height: 2, borderTop: "1.5px dashed #F5B01E", marginRight: 4, verticalAlign: "middle" }}/>{lang === "en" ? "Benchmark (8.0)" : "เป้าหมาย (8.0)"}</span>
                      </div>
                    </div>

                    {/* ─── Bar Chart per Question ─── */}
                    <div style={{ padding: 12, background: "#fff", border: "1px solid " + C.border, borderRadius: 8, marginTop: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>📊 {lang === "en" ? "Score per Question (% satisfaction)" : "คะแนนแต่ละข้อ (% ความพึงพอใจ)"}</div>
                      <div style={{ display: "grid", gap: 4 }}>
                        {indexed.map(function(it, i){
                          var p = it.pct;
                          var g = getSynergyGrade(p);
                          return (<div key={i} style={{ display: "grid", gridTemplateColumns: "200px 1fr 70px", gap: 8, alignItems: "center" }}>
                            <span style={{ fontSize: 10.5, color: C.txS, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={it.label}>{(i+1) + ". " + it.label}</span>
                            <div style={{ height: 18, background: "#F3F4F6", borderRadius: 3, position: "relative", overflow: "hidden" }}>
                              <div style={{ height: "100%", width: p + "%", background: g.color, borderRadius: 3, transition: "width 0.6s ease" }} />
                              {[60, 70, 80, 90].map(function(mark){
                                return <div key={mark} style={{ position: "absolute", left: mark + "%", top: 0, bottom: 0, width: 1, background: "#fff", opacity: 0.5 }} />;
                              })}
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: g.color, textAlign: "right", whiteSpace: "nowrap" }}>{Math.round(p)}% · {it.avg.toFixed(1)}</span>
                          </div>);
                        })}
                      </div>
                    </div>

                    {/* ─── Score Distribution + Years Distribution ─── */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                      <div style={{ padding: 12, background: "#fff", border: "1px solid " + C.border, borderRadius: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>📈 {lang === "en" ? "Score Distribution" : "การกระจายคะแนน"}</div>
                        {[
                          { l: lang === "en" ? "Outstanding (8-10)" : "ยอดเยี่ยม (8-10)", v: highCount, c: "#1D6B35", emoji: "🌟" },
                          { l: lang === "en" ? "Growing (5-7)" : "พัฒนาได้อีก (5-7)", v: midCount, c: "#F5B01E", emoji: "🌱" },
                          { l: lang === "en" ? "Build Up (1-4)" : "ต้องพัฒนาต่อ (1-4)", v: lowCount, c: "#C0392B", emoji: "🚀" },
                        ].map(function(b, i){
                          var pct = (b.v / totalCount) * 100;
                          return (<div key={i} style={{ marginBottom: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.tx, marginBottom: 3 }}>
                              <span style={{ fontWeight: 600 }}>{b.emoji} {b.l}</span>
                              <span style={{ fontWeight: 700, color: b.c }}>{b.v} ({pct.toFixed(1)}%)</span>
                            </div>
                            <div style={{ height: 14, background: "#F3F4F6", borderRadius: 3, overflow: "hidden" }}>
                              <div style={{ height: "100%", width: pct + "%", background: b.c, transition: "width 0.6s ease" }} />
                            </div>
                          </div>);
                        })}
                        <div style={{ fontSize: 10, color: C.txM, marginTop: 6, textAlign: "right" }}>{lang === "en" ? "Total scores: " : "รวมคะแนนทั้งหมด: "}{totalCount}</div>
                      </div>

                      <div style={{ padding: 12, background: "#fff", border: "1px solid " + C.border, borderRadius: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>👥 {lang === "en" ? "Assessors by Experience" : "ผู้ประเมินตามอายุงาน"}</div>
                        {yKeys.map(function(y, i){
                          var v = yearsBuckets[y];
                          var pct = (v / sv.feedback.length) * 100;
                          var palette = ["#1976D2", "#7B3FA0", "#1D6B35", "#D4761A", "#0EA5E9", C.txM];
                          var c = palette[i % palette.length];
                          return (<div key={y} style={{ marginBottom: 7 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.tx, marginBottom: 3 }}>
                              <span style={{ fontWeight: 600 }}>{y}</span>
                              <span style={{ fontWeight: 700, color: c }}>{v} {lang === "en" ? "people" : "คน"} ({pct.toFixed(0)}%)</span>
                            </div>
                            <div style={{ height: 12, background: "#F3F4F6", borderRadius: 3, overflow: "hidden" }}>
                              <div style={{ height: "100%", width: pct + "%", background: c, transition: "width 0.6s ease" }} />
                            </div>
                          </div>);
                        })}
                      </div>
                    </div>

                    {/* ─── Voice from Team (Comments) ─── */}
                    {(function(){
                      var sugList = sv.feedback.filter(function(fb){ return fb.suggestion && String(fb.suggestion).trim() && String(fb.suggestion).trim() !== "-"; });
                      if (sugList.length === 0) return null;
                      return (<div style={{ padding: 12, background: "linear-gradient(135deg, #FFF8E1, #FFFAF0)", border: "1px solid #D4761A33", borderRadius: 8, marginTop: 10 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#A47917", marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>💬 {lang === "en" ? "Feedback for Growth" : "ข้อคิดเห็นเพื่อการเติบโต (Anonymous)"} · {sugList.length}</div>
                        <div style={{ maxHeight: 220, overflowY: "auto", display: "grid", gap: 6 }}>
                          {sugList.map(function(fb, i){
                            return (<div key={i} style={{ padding: "8px 10px", background: "#fff", borderRadius: 6, fontSize: 11, color: C.tx, lineHeight: 1.6, borderLeft: "3px solid #D4761A" }}>
                              <div style={{ fontSize: 10, color: "#A47917", fontWeight: 700, marginBottom: 3 }}>"{canSeeAssessor ? fb.assessor : maskName(i)}" · {fb.years || ""}</div>
                              <div>{fb.suggestion}</div>
                            </div>);
                          })}
                        </div>
                      </div>);
                    })()}

                    {/* ─── Grade Reference (Synergy Standard) ─── */}
                    <div style={{ marginTop: 10, padding: 10, background: "#F8FAF5", border: "1px solid " + C.border, borderRadius: 8 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: C.txM, marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" }}>🎯 {lang === "en" ? "Synergy Grading Criteria" : "เกณฑ์การประเมิน (มาตรฐาน Synergy)"}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, fontSize: 10.5 }}>
                        {[
                          { p: "90% ขึ้นไป", l: "ยอดเยี่ยม", th2: "(ดีมาก)", en: "Outstanding", c: "#1D6B35", emoji: "🌟" },
                          { p: "80-89%", l: "เก่งมาก", th2: "(ดี)", en: "Excellent", c: "#6BC46B", emoji: "💪" },
                          { p: "70-79%", l: "พัฒนาได้อีก", th2: "(ปานกลาง)", en: "Growing", c: "#F5B01E", emoji: "🌱" },
                          { p: "60-69%", l: "ต้องพัฒนาต่อ", th2: "(ปรับปรุง)", en: "Build Up", c: "#C0392B", emoji: "🚀" },
                        ].map(function(g){
                          return (<div key={g.l} style={{ padding: "8px 10px", background: g.c, color: "#fff", borderRadius: 5, textAlign: "center" }}>
                            <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.9 }}>{g.emoji} {g.p}</div>
                            <div style={{ fontSize: 13, fontWeight: 800, marginTop: 1 }}>{lang === "en" ? g.en : g.l}</div>
                            {lang !== "en" && <div style={{ fontSize: 9, fontWeight: 500, opacity: 0.85, marginTop: 1 }}>{g.th2}</div>}
                          </div>);
                        })}
                      </div>
                    </div>
                  </details>);
                })()}

                {/* Question legend (with rich descriptions) */}
                {sv.questions && sv.questions.length > 0 && (<details style={{ marginTop: 10 }}>
                  <summary style={{ cursor: "pointer", padding: 8, background: C.bL, borderRadius: 6, fontSize: 11, fontWeight: 700, color: C.txM, listStyle: "none", display: "flex", alignItems: "center", gap: 6 }}>
                    📋 {lang === "en" ? "Question Details" : "คำอธิบาย 18 ข้อคำถาม"} ({sv.questions.length})
                    <span style={{ marginLeft: "auto", fontSize: 10, color: C.txM }}>▼ {lang === "en" ? "Click to expand" : "กดเพื่อขยาย"}</span>
                  </summary>
                  <div style={{ padding: 10, background: "#FAFAF7", borderRadius: 6, marginTop: 4, fontSize: 11, color: C.txS, maxHeight: 320, overflowY: "auto", border: "1px solid " + C.border }}>
                    {sv.questions.map(function(q, qi){
                      var meta = sv.questionMeta && sv.questionMeta[qi];
                      if (meta && meta.title) {
                        return (<div key={qi} style={{ marginBottom: 8, padding: "6px 8px", background: "#fff", borderRadius: 5, borderLeft: "3px solid #1976D2" }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#1976D2", marginBottom: 2 }}>
                            {qi+1}. {meta.key ? <span style={{ background: "#1976D2", color: "#fff", padding: "1px 5px", borderRadius: 3, marginRight: 4 }}>{meta.key}</span> : ""}{meta.title}
                          </div>
                          <div style={{ fontSize: 11, color: C.txS, lineHeight: 1.5 }}>{meta.full}</div>
                        </div>);
                      }
                      return (<div key={qi} style={{ marginBottom: 2, padding: "3px 0", borderBottom: "1px dashed " + C.bL }}><b style={{ color: C.tx }}>{qi+1}.</b> {String(q)}</div>);
                    })}
                  </div>
                </details>)}
                {/* Overall stats */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 10 }}>
                  <div style={{ padding: 8, background: C.gL, borderRadius: 6, textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: C.txM }}>คะแนนเฉลี่ย</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: C.g }}>{sv.score}/10</div>
                  </div>
                  <div style={{ padding: 8, background: "#E8F4FD", borderRadius: 6, textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: C.txM }}>ความพึงพอใจ %</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#1976D2" }}>{sv.satisfactionPct || (sv.score * 10).toFixed(1)}%</div>
                  </div>
                  <div style={{ padding: 8, background: "#FFF4E6", borderRadius: 6, textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: C.txM }}>ผู้ประเมิน</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#D4761A" }}>{sv.feedback.length} {lang === "en" ? "people" : "คน"}</div>
                  </div>
                </div>
              </div>);
              })()}

              {/* Generic Answers (non-360) */}
              {sv.st === "completed" && !sv.feedback && sv.answers && sv.answers.length > 0 && <div style={{ padding: 8, background: "#fff", borderRadius: 6, marginTop: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.g, marginBottom: 4 }}>📝 คำตอบ ({sv.answers.length} ข้อ)</div>
                {sv.answers.map(function(an,i){return (<div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px dashed " + C.bL, fontSize: 11 }}>
                  <span style={{ color: C.txS, flex: 1 }}>{i+1}. {an.q}</span>
                  <span style={{ fontWeight: 800, color: an.a>=8?C.g:an.a>=6?C.y:C.r, minWidth: 40, textAlign: "right" }}>{an.a}/10</span>
                </div>);})}
              </div>}

              {sv.st === "pending" && <Btn v="primary" style={{ fontSize: 11, padding: "4px 10px" }} onClick={function(){
                var n = prompt("จำนวนคำถาม (1-10):", "5");
                if (!n) return;
                var ans = [];
                for (var i = 0; i < Number(n); i++) {
                  var q = prompt("คำถาม " + (i+1) + ":", "คำถามที่ " + (i+1));
                  if (q === null) return;
                  var a = Number(prompt("คะแนน (0-10):", "8")) || 0;
                  ans.push({q:q,a:a});
                }
                var avg = ans.reduce(function(s,x){return s+x.a;},0) / ans.length;
                var arr = (emp.surveys||[]).slice();
                for (var j = 0; j < arr.length; j++) { if (arr[j].id === sv.id) { arr[j] = Object.assign({}, arr[j], {answers:ans, score:avg, st:"completed"}); break; } }
                upd("surveys", arr);
              }}>📝 ตอบแบบสำรวจ</Btn>}
            </div>);
          })}
        </div>
      </Crd>
    </div>);
  }

  /* ═══ MODULE: ONBOARDING — รับพนักงานใหม่ ═══ */
  function TOnboard() {
    if (!emp) return null;
    var ob = emp.onboard;
    var PHASES = [
      {k:"pre",l:"Pre-boarding",ic:"📝",c:C.txM},
      {k:"day1",l:"Day 1",ic:"🎉",c:C.g},
      {k:"week1",l:"Week 1",ic:"📚",c:C.b},
      {k:"month1",l:"Month 1",ic:"🎯",c:C.y},
      {k:"month3",l:"Month 3",ic:"📊",c:C.o},
      {k:"prob",l:"ผ่านทดลองงาน",ic:"✅",c:C.g},
    ];

    if (!ob) {
      return (<Crd><CH>🎓 Onboarding</CH><div style={{ padding: 30, textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 10 }}>🎓</div>
        <div style={{ fontSize: 14, color: C.txM, marginBottom: 16 }}>ยังไม่มีข้อมูล Onboarding สำหรับพนักงานคนนี้</div>
        <Btn v="primary" onClick={function(){
          upd("onboard", {
            startDate: emp.sd || new Date().toISOString().slice(0,10),
            status: "in-progress",
            buddy: "",
            mentor: "",
            supervisor: "",
            tasks: [
              {id:uid(),phase:"pre",nm:"เซ็นสัญญาจ้าง",done:false,dt:"",owner:"HR"},
              {id:uid(),phase:"pre",nm:"จัดเตรียมโต๊ะทำงาน",done:false,dt:"",owner:"Admin"},
              {id:uid(),phase:"day1",nm:"เปิดบัญชีพนักงาน + อีเมล",done:false,dt:"",owner:"IT"},
              {id:uid(),phase:"day1",nm:"รับอุปกรณ์ (Notebook + บัตร)",done:false,dt:"",owner:"Admin"},
              {id:uid(),phase:"day1",nm:"แนะนำตัวกับทีม",done:false,dt:"",owner:"HR"},
              {id:uid(),phase:"day1",nm:"Welcome Kit + ของขวัญ",done:false,dt:"",owner:"HR"},
              {id:uid(),phase:"week1",nm:"อบรมกฎระเบียบบริษัท",done:false,dt:"",owner:"HR"},
              {id:uid(),phase:"week1",nm:"อบรม Safety + PDPA",done:false,dt:"",owner:"HR"},
              {id:uid(),phase:"week1",nm:"เข้าร่วมประชุมแผนก",done:false,dt:"",owner:"Manager"},
              {id:uid(),phase:"month1",nm:"อบรมระบบที่ใช้ในงาน",done:false,dt:"",owner:"IT"},
              {id:uid(),phase:"month1",nm:"รับ KPI จากหัวหน้า",done:false,dt:"",owner:"Manager"},
              {id:uid(),phase:"month3",nm:"First Feedback Session",done:false,dt:"",owner:"Manager"},
              {id:uid(),phase:"prob",nm:"ผ่านทดลองงาน 119 วัน",done:false,dt:"",owner:"HR"},
            ],
            docs: [
              {id:uid(),nm:"สำเนาบัตรประชาชน",done:false},
              {id:uid(),nm:"สำเนาทะเบียนบ้าน",done:false},
              {id:uid(),nm:"ใบรับรองการศึกษา",done:false},
              {id:uid(),nm:"ใบรับรองแพทย์",done:false},
              {id:uid(),nm:"รูปถ่าย 1 นิ้ว",done:false},
              {id:uid(),nm:"หนังสือรับรองงานเก่า",done:false},
              {id:uid(),nm:"หน้าสมุดบัญชี",done:false},
              {id:uid(),nm:"ใบ สด.43 (ชาย)",done:false},
            ],
          });
        }}>+ เริ่ม Onboarding</Btn>
      </div></Crd>);
    }

    var tasks = ob.tasks || [];
    var docs = ob.docs || [];
    var done = tasks.filter(function(t){return t.done;}).length;
    var pct = tasks.length > 0 ? Math.round((done/tasks.length)*100) : 0;
    var docDone = docs.filter(function(d){return d.done;}).length;

    function toggleTask(tid) {
      var arr = (ob.tasks||[]).slice();
      for (var i = 0; i < arr.length; i++) { if (arr[i].id === tid) { arr[i] = Object.assign({}, arr[i], {done:!arr[i].done, dt:!arr[i].done?new Date().toISOString().slice(0,10):""}); break; } }
      upd("onboard", Object.assign({}, ob, {tasks:arr}));
    }
    function toggleDoc(did) {
      var arr = (ob.docs||[]).slice();
      for (var i = 0; i < arr.length; i++) { if (arr[i].id === did) { arr[i] = Object.assign({}, arr[i], {done:!arr[i].done}); break; } }
      upd("onboard", Object.assign({}, ob, {docs:arr}));
    }
    function updOb(field, val) { upd("onboard", Object.assign({}, ob, {[field]:val})); }

    return (<div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 10 }}>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>เริ่มงาน</div><div style={{ fontSize: 14, fontWeight: 800, color: C.g }}>{ob.startDate || "—"}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>Task เสร็จแล้ว</div><div style={{ fontSize: 22, fontWeight: 800, color: C.g }}>{done}/{tasks.length}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>เอกสารครบ</div><div style={{ fontSize: 22, fontWeight: 800, color: docDone === docs.length ? C.g : C.o }}>{docDone}/{docs.length}</div></Crd>
        <Crd style={{ padding: 12, textAlign: "center" }}><div style={{ fontSize: 10, color: C.txM }}>ความคืบหน้า</div><div style={{ fontSize: 22, fontWeight: 800, color: pct === 100 ? C.g : C.b }}>{pct}%</div></Crd>
      </div>

      {/* Phase Steps */}
      <Crd style={{ marginBottom: 10 }}><CH>📍 ระยะการ Onboarding</CH>
        <div style={{ padding: 12 }}>
          <div style={{ display: "flex", gap: 4 }}>
            {PHASES.map(function(ph,i) {
              var phaseTasks = tasks.filter(function(t){return t.phase===ph.k;});
              var phaseDone = phaseTasks.filter(function(t){return t.done;}).length;
              var allDone = phaseTasks.length > 0 && phaseDone === phaseTasks.length;
              var partial = phaseDone > 0 && phaseDone < phaseTasks.length;
              return (<div key={ph.k} style={{ flex: 1, padding: 10, background: allDone ? C.gL : partial ? C.bL2 : C.bL, borderRadius: 8, textAlign: "center", border: "2px solid " + (allDone ? C.g : partial ? C.b : C.border) }}>
                <div style={{ fontSize: 22 }}>{ph.ic}</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: allDone ? C.g : ph.c, marginTop: 4 }}>{ph.l}</div>
                <div style={{ fontSize: 10, color: C.txM, marginTop: 2 }}>{phaseDone}/{phaseTasks.length}</div>
              </div>);
            })}
          </div>
          <div style={{ marginTop: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.txM, marginBottom: 4 }}><span>ความคืบหน้ารวม</span><span style={{ fontWeight: 800, color: C.g }}>{pct}%</span></div>
            <Bar pct={pct} color={pct === 100 ? C.g : C.b} />
          </div>
        </div>
      </Crd>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 10, marginBottom: 10 }}>
        {/* Tasks Checklist */}
        <Crd><CH right={<Btn v="primary" onClick={function(){
          var nm = prompt("ชื่อ Task:");
          if (!nm) return;
          var ph = prompt("Phase: pre / day1 / week1 / month1 / month3 / prob", "day1");
          if (!ph) return;
          var arr = (ob.tasks||[]).slice();
          arr.push({id:uid(),phase:ph,nm:nm,done:false,dt:"",owner:""});
          updOb("tasks", arr);
        }}>+ เพิ่ม Task</Btn>}>✅ Onboarding Checklist ({done}/{tasks.length})</CH>
          <div style={{ padding: 8, maxHeight: 400, overflowY: "auto" }}>
            {PHASES.map(function(ph) {
              var phaseTasks = tasks.filter(function(t){return t.phase===ph.k;});
              if (phaseTasks.length === 0) return null;
              return (<div key={ph.k} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: ph.c, marginBottom: 4 }}>{ph.ic} {ph.l}</div>
                {phaseTasks.map(function(tk) {
                  return (<div key={tk.id} style={{ display: "flex", gap: 6, padding: "5px 8px", marginBottom: 2, background: tk.done ? C.gL : C.bL, borderRadius: 5, alignItems: "center" }}>
                    <input type="checkbox" checked={tk.done} onChange={function(){toggleTask(tk.id);}} style={{ cursor: "pointer" }} />
                    <span style={{ flex: 1, fontSize: 11, fontWeight: 600, textDecoration: tk.done ? "line-through" : "none", color: tk.done ? C.txM : C.tx }}>{tk.nm}</span>
                    <Tag color={C.b} bg={C.bL2} style={{ fontSize: 9 }}>{tk.owner}</Tag>
                    {tk.dt && <span style={{ fontSize: 9, color: C.txM }}>{tk.dt}</span>}
                    <button onClick={function(){var arr=(ob.tasks||[]).filter(function(x){return x.id!==tk.id;});updOb("tasks",arr);}} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
                  </div>);
                })}
              </div>);
            })}
          </div>
        </Crd>

        {/* Right: Buddy/Mentor + Documents */}
        <div>
          <Crd style={{ marginBottom: 10 }}><CH>👥 ผู้รับผิดชอบ</CH>
            <div style={{ padding: 10, fontSize: 11 }}>
              <div style={{ marginBottom: 8 }}><div style={{ fontSize: 10, color: C.txM, marginBottom: 2 }}>HR Buddy</div><input value={ob.buddy||""} onChange={function(e){updOb("buddy",e.target.value);}} placeholder="ชื่อ HR Buddy" style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
              <div style={{ marginBottom: 8 }}><div style={{ fontSize: 10, color: C.txM, marginBottom: 2 }}>Mentor</div><input value={ob.mentor||""} onChange={function(e){updOb("mentor",e.target.value);}} placeholder="ชื่อ Mentor" style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
              <div><div style={{ fontSize: 10, color: C.txM, marginBottom: 2 }}>หัวหน้างาน</div><input value={ob.supervisor||""} onChange={function(e){updOb("supervisor",e.target.value);}} placeholder="ชื่อหัวหน้างาน" style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} /></div>
            </div>
          </Crd>

          <Crd><CH right={<Tag color={docDone === docs.length ? C.g : C.o} bg={docDone === docs.length ? C.gL : C.oL || "#FFF3E0"}>{docDone}/{docs.length}</Tag>}>📁 เอกสารที่เก็บ</CH>
            <div style={{ padding: 8, maxHeight: 250, overflowY: "auto" }}>
              {docs.map(function(dc) {
                return (<div key={dc.id} style={{ display: "flex", gap: 4, padding: "4px 6px", marginBottom: 2, background: dc.done ? C.gL : C.rL, borderRadius: 5, alignItems: "center" }}>
                  <input type="checkbox" checked={dc.done} onChange={function(){toggleDoc(dc.id);}} style={{ cursor: "pointer" }} />
                  <span style={{ flex: 1, fontSize: 10, fontWeight: 600, color: dc.done ? C.g : C.r }}>{dc.nm}</span>
                  <span style={{ fontSize: 9 }}>{dc.done ? "✓" : "✕"}</span>
                </div>);
              })}
              <Btn v="soft" style={{ fontSize: 10, padding: "4px 8px", marginTop: 4, width: "100%" }} onClick={function(){
                var nm = prompt("ชื่อเอกสาร:");
                if (!nm) return;
                var arr = (ob.docs||[]).slice();
                arr.push({id:uid(),nm:nm,done:false});
                updOb("docs", arr);
              }}>+ เพิ่มเอกสาร</Btn>
            </div>
          </Crd>
        </div>
      </div>

      <div style={{ textAlign: "right" }}><Btn v="danger" onClick={function(){if(confirm("ยกเลิกข้อมูล Onboarding ทั้งหมด?"))upd("onboard",null);}}>🗑️ ยกเลิก Onboarding</Btn></div>
    </div>);
  }

  function THist() { return (<Crd><CH right={<div style={{ display: "flex", gap: 4 }}><Tag color={C.g} bg={C.gL}>{hist.length} รายการ</Tag><Btn v="danger" onClick={function () { if (confirm("ล้าง?")) setHist([]); }}>🗑️ ล้าง</Btn></div>}>📜 ประวัติแก้ไข</CH><div style={{ padding: 8, maxHeight: 450, overflowY: "auto" }}>{hist.length === 0 ? <div style={{ padding: 30, textAlign: "center", color: C.txM }}>ยังไม่มี</div> : hist.map(function (h) { return (<div key={h.id} style={{ display: "flex", gap: 6, padding: "5px 8px", borderBottom: "1px solid " + C.bL, fontSize: 11, alignItems: "center" }}><span style={{ color: C.txM, minWidth: 100, flexShrink: 0 }}>{h.t}</span><Tag color={C.b} bg={C.bL2} style={{ fontSize: 9, flexShrink: 0 }}>{(h.who || "").split(" ")[0]}</Tag><span style={{ color: C.txS, fontWeight: 600, minWidth: 70 }}>{h.f}</span>{h.fr && <span style={{ color: C.r, textDecoration: "line-through" }}>{(h.fr || "").slice(0, 25)}</span>}<span style={{ color: C.txM }}>→</span><span style={{ color: C.g, fontWeight: 600 }}>{(h.to || "").slice(0, 35)}</span></div>); })}</div></Crd>); }

  function TSummary() { if (!emp) return null; var cAvg = emp.cs ? emp.cs.reduce(function (a, b) { return a + b; }, 0) / emp.cs.length : 0; var hG2 = (emp.hs || []).filter(function (s) { return s.lv < s.rq; }).length; var sG2 = (emp.ss || []).filter(function (s) { return s.lv < s.rq; }).length; var tc = ((emp.sal || 0) + (emp.pa || 0) + (emp.dil || 0)) * 12; var R = function (props) { return (<div style={{ display: "flex", gap: 6, padding: "4px 0", fontSize: 12, borderBottom: "1px solid " + C.bL }}><span style={{ color: C.txM, minWidth: 105, flexShrink: 0 }}>{props.l}</span><span style={{ fontWeight: 600 }}>{props.v || "—"}</span></div>); }; return (<div>
    {/* ═══ HEADER ═══ */}
    <Crd style={{ marginBottom: 10, padding: 18 }}><div style={{ display: "flex", alignItems: "center", gap: 14 }}><Av n={emp.name} sz={60} pic={emp.pic} /><div style={{ flex: 1 }}><div style={{ fontSize: 20, fontWeight: 800 }}>{emp.name}</div>{emp.nameEn && <div style={{ fontSize: 14, color: C.txS }}>{emp.nameEn}</div>}<div style={{ fontSize: 13, color: C.txM }}>{emp.pos} · {emp.dept} · {emp.lv}</div><div style={{ display: "flex", gap: 5, marginTop: 4, flexWrap: "wrap" }}><Tag color={C.g} bg={C.gL}>{emp.ec}</Tag><Tag color={C.t} bg={C.tL}>อายุงาน {yrsF(emp.sd)} ปี</Tag>{emp.mbti && <Tag color={C.b} bg={C.bL2}>{emp.mbti}</Tag>}{emp.disc && <Tag color={C.o} bg={C.oL}>{emp.disc}</Tag>}</div></div><div style={{ display: "flex", gap: 8 }}>{[["KPI", emp.tk, (emp.tk || 0) >= 80 ? C.g : C.y], ["Engage", ((emp.egs || 0) / 5) * 100, C.t], ["Culture", (cAvg / 10) * 100, "#2e7d32"]].map(function (x) { return (<div key={x[0]} style={{ textAlign: "center" }}><Ring pct={x[1] || 0} sz={50} sw={4} color={x[2]}><span style={{ fontSize: 11, fontWeight: 800, color: x[2] }}>{x[0] === "KPI" ? Math.round(emp.tk || 0) : x[0] === "Engage" ? Number(emp.egs || 0).toFixed(1) : cAvg.toFixed(1)}</span></Ring><div style={{ fontSize: 9, color: C.txM, marginTop: 1 }}>{x[0]}</div></div>); })}</div></div></Crd>

    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
    {/* ═══ LEFT COLUMN ═══ */}
    <div>
      {/* ข้อมูลส่วนตัว */}
      <Crd style={{ marginBottom: 10 }}><CH>👤 ข้อมูลส่วนตัว</CH><div style={{ padding: "6px 16px" }}><R l="ชื่อ (ไทย)" v={emp.name} /><R l="ชื่อ (EN)" v={emp.nameEn} /><R l="ชื่อเล่น" v={emp.nick} /><R l="เพศ" v={emp.sex} /><R l="เลขบัตร" v={emp.idc} /><R l="วันเกิด" v={fmtDate(emp.dob)} /><R l="ปีนักษัตร" v={emp.zodiac} /><R l="กรุ๊ปเลือด" v={emp.blood} /><R l="เบอร์โทร" v={emp.ph} /><R l="Email" v={emp.em} /><R l="LINE" v={emp.line} /><R l="ที่อยู่ (บัตร)" v={emp.addr1} /><R l="ที่อยู่ปัจจุบัน" v={emp.addr2} /><R l="สถานภาพ" v={emp.ms} /><R l="ศาสนา" v={emp.rel} /><R l="ไซต์เสื้อ" v={emp.shirt} /><R l="ยานพาหนะ" v={emp.car} /><R l="แพ้/โรคประจำตัว" v={emp.alg} /></div></Crd>

      {/* การทำงาน */}
      <Crd style={{ marginBottom: 10 }}><CH>💼 การทำงาน</CH><div style={{ padding: "6px 16px" }}><R l="แผนก" v={emp.dept} /><R l="ตำแหน่ง" v={emp.pos} /><R l="ระดับ" v={emp.lv} /><R l="สถานที่" v={emp.loc} /><R l="ประเภท" v={emp.et} /><R l="เริ่มงาน" v={fmtDate(emp.sd)} /><R l="อายุงาน" v={yrsF(emp.sd) + " ปี"} /><R l="ทดลอง 60 วัน" v={fmtDate(emp.p60)} /><R l="ทดลอง 119 วัน" v={fmtDate(emp.p119)} /></div></Crd>

      {/* ครอบครัว */}
      <Crd style={{ marginBottom: 10 }}><CH>👨‍👩‍👧 ครอบครัว & ฉุกเฉิน</CH><div style={{ padding: "6px 16px" }}><R l="บิดา" v={emp.fa} /><R l="มารดา" v={emp.mo} /><R l="คู่สมรส" v={emp.sp} /><R l="เบอร์คู่สมรส" v={emp.spp} /><R l="จำนวนบุตร" v={emp.ch} /><R l="ผู้ติดต่อฉุกเฉิน" v={emp.ecn} /><R l="ความสัมพันธ์" v={emp.ecr} /><R l="เบอร์ฉุกเฉิน" v={emp.ecp} /></div></Crd>

      {/* การศึกษา */}
      <Crd style={{ marginBottom: 10 }}><CH>🎓 การศึกษา</CH><div style={{ padding: "6px 16px" }}>{(emp.edu || []).length === 0 ? <R l="" v="ไม่มีข้อมูล" /> : (emp.edu || []).map(function (ed, i) { return (<div key={i} style={{ padding: "6px 0", borderBottom: "1px solid " + C.bL }}><div style={{ fontSize: 13, fontWeight: 700 }}>{ed.deg} {ed.mj}</div><div style={{ fontSize: 12, color: C.txM }}>{ed.lv} · {ed.ins} {ed.gpa ? "· GPA " + ed.gpa : ""} {ed.yr ? "· จบปี " + ed.yr : ""}</div></div>); })}</div></Crd>

      {/* ประสบการณ์ */}
      <Crd style={{ marginBottom: 10 }}><CH>💼 ประสบการณ์ทำงาน ({(emp.exp || []).length})</CH><div style={{ padding: "6px 16px" }}>
        <div style={{ padding: "6px 0", borderBottom: "1px solid " + C.bL }}><div style={{ fontSize: 13, fontWeight: 700, color: C.g }}>🟢 ปัจจุบัน — Synergy Group</div><div style={{ fontSize: 12, color: C.txM }}>{emp.pos} · {(emp.sd || "").slice(0, 4)} - ปัจจุบัน</div></div>
        {(emp.exp || []).map(function (ex, i) { return (<div key={i} style={{ padding: "6px 0", borderBottom: "1px solid " + C.bL }}><div style={{ fontSize: 13, fontWeight: 700 }}>{ex.co}</div><div style={{ fontSize: 12, color: C.txM }}>{ex.ps} · {ex.fr}-{ex.to} {ex.sal ? "· ฿" + ex.sal : ""}</div></div>); })}
      </div></Crd>

      {/* ภาษา */}
      <Crd style={{ marginBottom: 10 }}><CH>🌐 ภาษา</CH><div style={{ padding: "6px 16px" }}>{(emp.lang || []).length === 0 ? <R l="" v="ไม่มีข้อมูล" /> : (emp.lang || []).map(function (l, i) { return <R key={i} l={l.nm} v={l.lv + (l.sc ? " (" + l.sc + ")" : "")} />; })}</div></Crd>

      {/* ใบรับรอง */}
      <Crd style={{ marginBottom: 10 }}><CH>📜 ใบรับรอง ({(emp.cert || []).length})</CH><div style={{ padding: "6px 16px" }}>{(emp.cert || []).length === 0 ? <R l="" v="ไม่มี" /> : (emp.cert || []).map(function (c, i) { return <R key={i} l={c.iss || "—"} v={c.nm + (c.exp ? " (หมดอายุ " + c.exp + ")" : "")} />; })}</div></Crd>

      {/* เงินเดือน & สวัสดิการ — รวม CTC จาก companyBenefits catalog */}
      {(function(){
        var costS = calcEmpCost(emp, companyBenefits, emps.filter(function(x){ return !(x.resign && x.resign.date); }));
        var effective = getEffectiveBenefits(emp, companyBenefits);
        var benefitsByCat = {};
        effective.forEach(function(b){ var c = b.cat || "perks"; if (!benefitsByCat[c]) benefitsByCat[c] = []; benefitsByCat[c].push(b); });
        return (<Crd style={{ marginBottom: 10 }}><CH right={<span style={{ fontSize: 10, color: C.txM, fontStyle: "italic" }}>{effective.length} สวัสดิการที่ได้รับ</span>}>💰 ค่าตอบแทน & สวัสดิการ (CTC)</CH>
          <div style={{ padding: "10px 16px" }}>
            {/* CTC summary cards (4 ช่อง) */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 12 }}>
              <div style={{ padding: "9px 11px", background: C.bL, borderRadius: 7 }}>
                <div style={{ fontSize: 10, color: C.txM }}>Cash / เดือน</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.tx }}>฿{costS.cashMonth.toLocaleString()}</div>
              </div>
              <div style={{ padding: "9px 11px", background: "#FEF3C7", borderRadius: 7 }}>
                <div style={{ fontSize: 10, color: C.txM }}>Benefit / เดือน</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#92400E" }}>฿{Math.round(costS.benefitMonth).toLocaleString()}</div>
              </div>
              <div style={{ padding: "9px 11px", background: "#E6F1FB", borderRadius: 7 }}>
                <div style={{ fontSize: 10, color: C.txM }}>Benefit / ปี</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#185FA5" }}>฿{Math.round(costS.benefitYear + costS.benefitOneTime).toLocaleString()}</div>
              </div>
              <div style={{ padding: "9px 11px", background: C.gL, borderRadius: 7, border: "1.5px solid " + C.g + "40" }}>
                <div style={{ fontSize: 10, color: C.txM }}>Total Cost / ปี (CTC)</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: C.g }}>฿{Math.round(costS.totalYear).toLocaleString()}</div>
              </div>
            </div>

            {/* รายการพื้นฐานเงินเดือน */}
            <R l="เงินเดือน" v={"฿" + Number(emp.sal || 0).toLocaleString()} />
            <R l="ค่าตำแหน่ง" v={"฿" + Number(emp.pa || 0).toLocaleString()} />
            <R l="เบี้ยขยัน" v={"฿" + Number(emp.dil || 0).toLocaleString()} />
            <R l="OT/เดือน" v={(emp.ot || 0) + " ชม."} />
            <R l="โบนัสประจำปีนี้ (รวม)" v={"฿" + Math.round(costS.bonusYear).toLocaleString()} />
            <R l="ธนาคาร" v={emp.bk} />
            <R l="เลขบัญชี" v={emp.ba} />

            {/* รายการสวัสดิการที่ได้รับ — group by category */}
            {effective.length > 0 && (<div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px dashed " + C.border }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>🛡️ สวัสดิการที่ได้รับ ({effective.length})</div>
              {Object.keys(BENEFIT_CATEGORIES).filter(function(c){ return benefitsByCat[c] && benefitsByCat[c].length > 0; }).map(function(cat){
                var meta = BENEFIT_CATEGORIES[cat]; var items = benefitsByCat[cat];
                return (<div key={cat} style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 10, color: meta.color, fontWeight: 700, marginBottom: 3, letterSpacing: "0.04em" }}>{meta.icon} {meta.l} ({items.length})</div>
                  {items.map(function(b){
                    var amt = resolveBenefitAmount(b, emp);
                    var freqLbl = (BENEFIT_FREQ[b.freq] || BENEFIT_FREQ.monthly).l;
                    return (<div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 8px", borderBottom: "1px solid " + C.bL, fontSize: 11.5 }}>
                      <span style={{ color: C.tx, display: "flex", alignItems: "center", gap: 5 }}>
                        <span>{b.icon || meta.icon}</span>
                        <span>{b.name}</span>
                        {b.costType === "total" && <span style={{ fontSize: 9, color: "#92400E", fontWeight: 700, marginLeft: 3 }}>(งบรวม)</span>}
                      </span>
                      <span style={{ color: meta.color, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>฿{amt.toLocaleString()} <span style={{ color: C.txM, fontSize: 10, fontWeight: 400 }}>{freqLbl}</span></span>
                    </div>);
                  })}
                </div>);
              })}
            </div>)}

            {/* PVD / SSO basics */}
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed " + C.border }}>
              <R l="PVD" v={(emp.pvd || 0) + "%"} />
              <R l="ประกันกลุ่ม" v={emp.ins} />
              <R l="รพ.ประกันสังคม" v={emp.ssh} />
            </div>

            {(emp.salH || []).length > 0 && <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed " + C.border }}><div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 4 }}>📈 ประวัติเงินเดือน</div>{(emp.salH || []).map(function (sh, i) { return <R key={i} l={sh.dt} v={"฿" + Number(sh.amt || 0).toLocaleString() + (sh.nt ? " — " + sh.nt : "")} />; })}</div>}
            {(emp.bon || []).length > 0 && <div style={{ marginTop: 6 }}><div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 4 }}>🎁 โบนัส</div>{(emp.bon || []).map(function (b, i) { return <R key={i} l={"ปี " + b.yr} v={b.mo + " เดือน"} />; })}</div>}
          </div>
        </Crd>);
      })()}
    </div>

    {/* ═══ RIGHT COLUMN ═══ */}
    <div>
      {/* Personality */}
      <Crd style={{ marginBottom: 10 }}><CH>🧠 Personality</CH><div style={{ padding: "6px 16px" }}><R l="MBTI" v={emp.mbti} /><R l="DISC" v={emp.disc} /></div></Crd>

      {/* Skills */}
      <Crd style={{ marginBottom: 10 }}><CH right={hG2 + sG2 > 0 ? <Tag color={C.r} bg={C.rL}>Gap {hG2 + sG2}</Tag> : <Tag color={C.g} bg={C.gL}>✓ ครบ</Tag>}>🔧 Hard Skills ({(emp.hs || []).length})</CH><div style={{ padding: "6px 16px" }}>{(emp.hs || []).length === 0 ? <R l="" v="ไม่มี" /> : (emp.hs || []).map(function (s, i) { return (<div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "3px 0", borderBottom: "1px solid " + C.bL }}><span>{s.nm}</span><span style={{ fontWeight: 700, color: SCLR[s.lv] }}>{SLV[s.lv]} {s.rq > 0 && s.lv < s.rq ? "⚠ +" + (s.rq - s.lv) : s.rq > 0 ? "✓" : ""}</span></div>); })}</div></Crd>

      <Crd style={{ marginBottom: 10 }}><CH>💡 Soft Skills ({(emp.ss || []).length})</CH><div style={{ padding: "6px 16px" }}>{(emp.ss || []).length === 0 ? <R l="" v="ไม่มี" /> : (emp.ss || []).map(function (s, i) { return (<div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "3px 0", borderBottom: "1px solid " + C.bL }}><span>{s.nm}</span><span style={{ fontWeight: 700, color: SCLR[s.lv] }}>{SLV[s.lv]} {s.rq > 0 && s.lv < s.rq ? "⚠ +" + (s.rq - s.lv) : s.rq > 0 ? "✓" : ""}</span></div>); })}</div></Crd>

      {/* POSSIBLE Culture with mini radar */}
      <Crd style={{ marginBottom: 10 }}><CH right={<Tag color="#2e7d32" bg="#2e7d3212">เฉลี่ย {cAvg.toFixed(1)}/10</Tag>}>🌟 POSSIBLE Culture</CH><div style={{ padding: "6px 16px" }}>{POS.map(function (pv, i) { var sc = (emp.cs || [])[i] || 0; var gap = pv.rq - sc; return (<div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, padding: "3px 0", borderBottom: "1px solid " + C.bL }}><div style={{ display: "flex", alignItems: "center", gap: 5 }}><div style={{ width: 18, height: 18, borderRadius: 4, background: pv.c, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 900, color: "#fff" }}>{pv.k}</div><span>{pv.n}</span></div><span style={{ fontWeight: 700, color: gap > 0 ? C.o : C.g }}>{sc}/10 {gap > 0 ? "⚠" : "✓"}</span></div>); })}</div></Crd>

      {/* KPI */}
      <Crd style={{ marginBottom: 10 }}><CH>📊 KPI</CH><div style={{ padding: "6px 16px" }}><R l="Corporate (75%)" v={emp.ck} /><R l="Individual (25%)" v={emp.ik} /><R l="Total" v={emp.tk} />
        {(emp.kH || []).length > 0 && <div style={{ marginTop: 6 }}><div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 4 }}>📈 Performance History</div>{(emp.kH || []).map(function (k, i) { return (<div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, padding: "3px 0" }}><span>ปี {k.yr}</span><div style={{ display: "flex", gap: 6, alignItems: "center" }}><div style={{ width: 60 }}><Bar pct={k.sc || 0} color={(k.sc || 0) >= 80 ? C.g : C.y} /></div><span style={{ fontWeight: 800 }}>{k.sc}</span><Tag>{k.gr}</Tag></div></div>); })}</div>}
      </div></Crd>

      {/* Career Path */}
      <Crd style={{ marginBottom: 10 }}><CH>🛤️ Career Path</CH><div style={{ padding: "6px 16px" }}>{(emp.cp || []).length === 0 ? <R l="" v="ไม่มี" /> : (emp.cp || []).map(function (c, i) { return (<div key={i} style={{ padding: "5px 0", borderBottom: "1px solid " + C.bL }}><div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}><span style={{ fontSize: 10 }}>{c.st === "current" ? "🟢" : c.st === "next" ? "🟡" : "⚪"}</span><span style={{ fontWeight: 700 }}>{c.ti}</span><span style={{ color: C.txM }}>{c.yr}</span></div>{c.rq && <div style={{ fontSize: 11, color: C.txS, marginTop: 2, paddingLeft: 20 }}>📋 {c.rq}</div>}</div>); })}</div></Crd>

      {/* Training */}
      <Crd style={{ marginBottom: 10 }}><CH>📚 อบรม ({(emp.trn || []).length} หลักสูตร)</CH><div style={{ padding: "6px 16px" }}>{(emp.trn || []).length === 0 ? <R l="" v="ไม่มี" /> : (emp.trn || []).map(function (t, i) { return (<div key={i} style={{ padding: "5px 0", borderBottom: "1px solid " + C.bL, fontSize: 12 }}><div style={{ fontWeight: 700 }}>{t.nm}</div><div style={{ color: C.txM }}>{t.dt} · {t.hr} ชม. · {t.tp} · {t.trn} {t.res ? "· ผล: " + t.res : ""}</div></div>); })}</div></Crd>

      {/* Training Roadmap */}
      <Crd style={{ marginBottom: 10 }}><CH>🗺️ Training Roadmap ({(emp.trm || []).length})</CH><div style={{ padding: "6px 16px" }}>{(emp.trm || []).length === 0 ? <R l="" v="ไม่มี" /> : (emp.trm || []).map(function (t, i) { var clr = t.st === "ผ่านแล้ว" ? C.g : t.st === "รออบรม" ? C.o : C.txM; return (<div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "3px 0", borderBottom: "1px solid " + C.bL }}><span>{t.nm} {t.rq ? "⭐" : ""}</span><span style={{ fontWeight: 600, color: clr }}>{t.st}</span></div>); })}</div></Crd>

      {/* Employee Relations */}
      <Crd style={{ marginBottom: 10 }}><CH>🤝 Employee Relations ({(emp.er || []).length})</CH><div style={{ padding: "6px 16px" }}>{(emp.er || []).length === 0 ? <R l="" v="ไม่มีบันทึก" /> : (emp.er || []).map(function (r, i) { var ico = r.tp === "รางวัล" ? "🏆" : r.tp === "ใบเตือน" || r.tp === "ตักเตือน" ? "⚠️" : "💬"; return (<div key={i} style={{ padding: "5px 0", borderBottom: "1px solid " + C.bL, fontSize: 12 }}><div><span>{ico} </span><span style={{ fontWeight: 700 }}>{r.tp}</span><span style={{ color: C.txM }}> — {fmtDate(r.dt)}</span></div>{r.det && <div style={{ color: C.txS, marginTop: 2, paddingLeft: 20 }}>{r.det}</div>}</div>); })}</div></Crd>

      {/* Engagement */}
      <Crd style={{ marginBottom: 10 }}><CH>💚 Engagement</CH><div style={{ padding: "6px 16px" }}><R l="คะแนนปัจจุบัน" v={Number(emp.egs || 0).toFixed(1) + " / 5.0"} />
        {(emp.egH || []).length > 0 && <div style={{ marginTop: 4 }}><div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 4 }}>📈 History</div>{(emp.egH || []).map(function (h, i) { return <R key={i} l={"ปี " + h.yr} v={h.sc + " / 5.0"} />; })}</div>}
        {(emp.act || []).length > 0 && <div style={{ marginTop: 6 }}><div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 4 }}>🎉 กิจกรรมที่เข้าร่วม</div>{(emp.act || []).map(function (a, i) { return <div key={i} style={{ fontSize: 12, padding: "2px 0" }}>🎪 {a.nm}</div>; })}</div>}
      </div></Crd>

      {/* Incentive Summary */}
      {(emp.inc || []).length > 0 && <Crd style={{ marginBottom: 10 }}><CH>🏆 Incentive (เต็ม 10)</CH><div style={{ padding: "6px 16px" }}>{function(){
        var MNS2=["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        var yrs5={}; (emp.inc||[]).forEach(function(it){var k=it.yr||2025;if(!yrs5[k])yrs5[k]=[];yrs5[k].push(it);});
        function scC(v){if(!v||v===0)return C.txM;if(v>=8)return C.g;if(v>=6)return C.y;return C.r;}
        return Object.keys(yrs5).sort(function(a,b){return Number(b)-Number(a);}).map(function(yr){
          var rws=yrs5[yr]; var mSums=[]; var mCnts=[];
          for(var mi=1;mi<=12;mi++){mSums[mi]=0;mCnts[mi]=0;}
          rws.forEach(function(it){for(var mi=1;mi<=12;mi++){var v=Number(it["m"+mi])||0;if(v>0){mSums[mi]+=v;mCnts[mi]++;}}});
          var gS=0;var gC=0;for(var mi=1;mi<=12;mi++){gS+=mSums[mi];gC+=mCnts[mi];}
          var gA=gC>0?gS/gC:0;
          return(<div key={yr}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 0",borderBottom:"1.5px solid "+C.border}}><span style={{fontSize:13,fontWeight:700}}>ปี {yr}</span><span style={{fontWeight:800,color:scC(gA)}}>เฉลี่ยปี: {gA.toFixed(1)}/10</span></div>
            <div style={{display:"flex",gap:3,flexWrap:"wrap",padding:"6px 0"}}>{[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){var avg=mCnts[m]>0?mSums[m]/mCnts[m]:0;return<div key={m} style={{width:48,textAlign:"center",padding:3,borderRadius:5,background:avg>0?scC(avg)+"12":"transparent"}}><div style={{fontSize:9,color:C.txM}}>{MNS2[m]}</div><div style={{fontSize:14,fontWeight:800,color:scC(avg)}}>{avg>0?avg.toFixed(1):"—"}</div></div>;})}</div>
            {rws.map(function(it,i){var rs=0;var rc=0;for(var mi=1;mi<=12;mi++){var v=Number(it["m"+mi])||0;if(v>0){rs+=v;rc++;}}var ra=rc>0?rs/rc:0;return<div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:11,padding:"2px 0",borderBottom:"1px solid "+C.bL}}><span>{it.nm}</span><span style={{fontWeight:700,color:scC(ra)}}>{ra>0?ra.toFixed(1)+"/10":"—"}</span></div>;})}
          </div>);
        });
      }()}</div></Crd>}

      {/* Leave Summary */}
      {(emp.leaves || []).length > 0 && <Crd style={{ marginBottom: 10 }}><CH>🏖️ ประวัติการลา</CH><div style={{ padding: "6px 16px" }}>
        {(emp.leaves||[]).map(function(lv,i){var ltN={"sick":"ลาป่วย","personal":"ลากิจ","vacation":"ลาพักร้อน","maternity":"ลาคลอด","ordain":"ลาบวช","other":"อื่นๆ"};var stC=lv.st==="approved"?C.g:lv.st==="pending"?C.o:C.r;return<div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,padding:"3px 0",borderBottom:"1px solid "+C.bL}}><span>{ltN[lv.tp]||lv.tp} ({lv.days} วัน) — {lv.reason}</span><span style={{fontWeight:700,color:stC}}>{lv.st}</span></div>;})}
      </div></Crd>}

      {/* Document Requests Summary */}
      {(emp.docReq || []).length > 0 && <Crd style={{ marginBottom: 10 }}><CH>📂 คำร้องขอเอกสาร</CH><div style={{ padding: "6px 16px" }}>
        {(emp.docReq||[]).map(function(dc,i){var stC=dc.st==="completed"?C.g:dc.st==="approved"?C.b:dc.st==="pending"?C.o:C.r;return<div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,padding:"3px 0",borderBottom:"1px solid "+C.bL}}><span>{dc.tp} — {dc.purpose}</span><span style={{fontWeight:700,color:stC}}>{dc.st}</span></div>;})}
      </div></Crd>}
    </div>
    </div>
  </div>); }

  /* ═══ LOGIN PAGE ═══ */
  function LoginPage() {
    async function doLogin() {
      var unVal = lgUn.trim(); var pwVal = lgPw.trim();
      if (!unVal || !pwVal) { setLgErr("❌ กรอก Username/Password ก่อน"); return; }
      if (SUPABASE_ACTIVE) {
        setLgErr("⏳ กำลังเข้าสู่ระบบ...");
        var res = await authLogin(unVal, pwVal);
        if (res.error) { setLgErr("❌ " + (res.error.message || "เข้าสู่ระบบไม่สำเร็จ")); return; }
        var prof = res.profile;
        if (!prof) { setLgErr("❌ ไม่พบ profile — ติดต่อ Admin"); return; }
        var user = {
          un: prof.username, pw: "***",
          name: prof.display_name || prof.username,
          role: prof.role,
          empCode: prof.emp_code || "",
          userId: prof.id,
          availableRoles: prof.available_roles || [prof.role],
          email: res.user ? res.user.email : "",
        };
        setLgErr(""); setCurrentUser(user);
        var r = ROLES[user.role] || ROLES.employee;
        if (r.tabs && r.tabs.length > 0 && r.tabs.indexOf(tab) < 0) setTab(r.tabs[0]);
        return;
      }
      // Local mode (fallback)
      var u = USERS.find(function(x){ return x.un === unVal && x.pw === pwVal; });
      if (!u) { setLgErr("❌ Username หรือ Password ไม่ถูกต้อง"); return; }
      setLgErr(""); setCurrentUser(u);
      var r2 = ROLES[u.role] || ROLES.employee;
      if (r2.tabs && r2.tabs.length > 0 && r2.tabs.indexOf(tab) < 0) setTab(r2.tabs[0]);
    }
    function quickLogin(u) {
      if (SUPABASE_ACTIVE) {
        // โหมด Cloud: quick login ไม่ใช้ demo passwords — ให้กรอกเอง
        setLgUn(u.un); setLgPw(""); setLgErr("💡 Cloud mode — กรุณากรอก password ของ account นี้");
        return;
      }
      setCurrentUser(u); var r = ROLES[u.role] || ROLES.employee; if (r.tabs && r.tabs.length > 0) setTab(r.tabs[0]);
    }

    return (<div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: ff }}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <div style={{ maxWidth: 420, width: "100%" }}>
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <Logo />
          <div style={{ fontSize: 12, color: C.txM, marginTop: 10, letterSpacing: "0.02em" }}>Employee Database</div>
        </div>
        <div style={{ background: C.card, borderRadius: 12, border: "1px solid " + C.border, padding: "36px 32px", boxShadow: "0 1px 3px rgba(17,24,39,0.04)" }}>
          <h2 style={{ fontSize: 20, fontWeight: 500, color: C.tx, marginBottom: 4, letterSpacing: "-0.01em" }}>เข้าสู่ระบบ</h2>
          <div style={{ fontSize: 13, color: C.txS, marginBottom: 20 }}>กรุณากรอกข้อมูลเพื่อเข้าใช้งาน</div>
          <div style={{ fontSize: 11, padding: "5px 10px", borderRadius: 6, marginBottom: 18, display: "inline-block", background: SUPABASE_ACTIVE ? C.gL : C.yL, color: SUPABASE_ACTIVE ? C.g : C.y, fontWeight: 500 }}>{sbStatusText()}</div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, fontWeight: 500, color: C.txM, display: "block", marginBottom: 6, letterSpacing: "0.02em", textTransform: "uppercase" }}>Email</label>
            <input value={lgUn} onChange={function(e){setLgUn(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter")doLogin();}} placeholder="you@company.com" style={{ width: "100%", padding: "10px 2px", borderRadius: 0, border: "none", borderBottom: "1px solid " + C.border, fontSize: 14, fontFamily: ff, outline: "none", color: C.tx, background: "transparent", letterSpacing: "-0.005em" }} />
          </div>
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontSize: 11, fontWeight: 500, color: C.txM, display: "block", marginBottom: 6, letterSpacing: "0.02em", textTransform: "uppercase" }}>Password</label>
            <input type="password" value={lgPw} onChange={function(e){setLgPw(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter")doLogin();}} placeholder="••••••••" style={{ width: "100%", padding: "10px 2px", borderRadius: 0, border: "none", borderBottom: "1px solid " + C.border, fontSize: 14, fontFamily: ff, outline: "none", color: C.tx, background: "transparent" }} />
          </div>
          {lgErr && <div style={{ padding: "10px 12px", background: C.rL, color: C.r, borderRadius: 6, fontSize: 12, marginBottom: 14, fontWeight: 500, border: "1px solid " + C.r + "20" }}>{lgErr}</div>}
          <button onClick={doLogin} style={{ width: "100%", padding: "11px", background: C.g, color: "#fff", border: "none", borderRadius: 8, fontFamily: ff, fontSize: 13, fontWeight: 500, cursor: "pointer", letterSpacing: "-0.005em", transition: "background 0.15s" }}
            onMouseOver={function(e){ e.currentTarget.style.background = "#0A3D24"; }}
            onMouseOut={function(e){ e.currentTarget.style.background = C.g; }}>เข้าสู่ระบบ</button>
          {SUPABASE_ACTIVE && <div style={{ textAlign: "center", marginTop: 14 }}>
            <button onClick={function(){ setFpOpen(true); setFpStep(1); setFpMsg(""); setFpEmail(lgUn || ""); setFpUrl(""); setFpNewPw(""); }}
              style={{ background: "none", border: "none", color: C.txS, cursor: "pointer", fontFamily: ff, fontSize: 12, letterSpacing: "-0.005em" }}>
              ลืมรหัสผ่าน?
            </button>
          </div>}
        </div>
        <div style={{ fontSize: 10.5, color: C.txM, textAlign: "center", marginTop: 20, letterSpacing: "0.02em" }}>Confidential · Synergy Group Holding Co., Ltd.</div>

        {/* Demo login — hidden by default, show only in local mode */}
        {!SUPABASE_ACTIVE && <div style={{ marginTop: 20, background: C.card, borderRadius: 10, border: "1px solid " + C.border, padding: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.tx, marginBottom: 10 }}>Quick login (demo)</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 280, overflowY: "auto" }}>
            {USERS.map(function(u) {
              var r = ROLES[u.role] || ROLES.employee;
              return (<button key={u.un} onClick={function(){ quickLogin(u); }} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "transparent",
                border: "1px solid transparent", borderRadius: 6, cursor: "pointer", fontFamily: ff, textAlign: "left", transition: "background 0.12s",
              }} onMouseOver={function(e){ e.currentTarget.style.background = C.bL; }} onMouseOut={function(e){ e.currentTarget.style.background = "transparent"; }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: r.color }}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: C.tx }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: C.txS, marginTop: 1 }}>{u.name}</div>
                </div>
                <div style={{ fontSize: 10, color: C.txM, fontFamily: "'JetBrains Mono',monospace" }}>{u.un}</div>
              </button>);
            })}
          </div>
        </div>}
      </div>
    </div>);
  }

  /* ═══ PAYROLL BACKOFFICE — สำหรับ HR Mgr & F&A Mgr ═══ */
  function TPayrollBO() {
    var THM = ["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];

    function loadEmps() {
      var actives = emps.filter(function(e){ 
        if (e.resign && e.resign.lastDay && e.resign.lastDay <= new Date().toISOString().slice(0,10)) return false;
        if (Number(e.sal||0) <= 0) return false;
        return true;
      });
      var items = actives.map(function(e) {
        var sal = Number(e.sal || 0);
        var pa = Number(e.pa || 0);
        var dil = Number(e.dil || 0);
        var ot = Number(e.ot || 0);
        var pi = e.payInfo || {pvdPct: 5};
        var gross = sal + pa + dil + ot;
        var ssDeduct = Math.min(Math.round(sal * 0.05), 750);
        var pvdDeduct = Math.round(sal * (pi.pvdPct || 5) / 100);
        var taxDeduct = 0;
        var net = gross - ssDeduct - pvdDeduct - taxDeduct;
        return { id: e.id, ec: e.ec, name: e.name, nameEn: e.nameEn || "", dept: e.dept, pos: e.pos, sal: sal, pa: pa, dil: dil, ot: ot, bonus: 0, gross: gross, ssDeduct: ssDeduct, pvdDeduct: pvdDeduct, taxDeduct: taxDeduct, net: net, bankAcc: pi.bankAcc || "", bankCode: pi.bankCode || "014 ไทยพาณิชย์", bankBranch: pi.bankBranch || "0001", email: e.em || "", phone: e.ph || "" };
      });
      setPboData(Object.assign({}, pboData, { items: items, processed: false }));
    }

    function recalcItem(idx) {
      var arr = pboData.items.slice();
      var it = arr[idx];
      var gross = Number(it.sal||0) + Number(it.pa||0) + Number(it.dil||0) + Number(it.ot||0) + Number(it.bonus||0);
      var net = gross - Number(it.ssDeduct||0) - Number(it.pvdDeduct||0) - Number(it.taxDeduct||0);
      arr[idx] = Object.assign({}, it, { gross: gross, net: net });
      setPboData(Object.assign({}, pboData, { items: arr }));
    }

    function updItem(idx, field, val) {
      var arr = pboData.items.slice();
      arr[idx] = Object.assign({}, arr[idx], { [field]: Number(val) || 0 });
      setPboData(Object.assign({}, pboData, { items: arr }));
      setTimeout(function(){ recalcItem(idx); }, 0);
    }

    function approveBatch() {
      if (!confirm("ยืนยันอนุมัติทำจ่ายเงินเดือน " + THM[pboData.mo] + " " + pboData.yr + "?\n\nระบบจะสร้าง Payslip ให้พนักงานทุกคนที่อยู่ในรายการ\nและอัพเดทข้อมูลธนาคาร/เบอร์/อีเมลกลับไปที่ profile พนักงาน")) return;
      var arr = emps.slice();
      pboData.items.forEach(function(it) {
        var idx = arr.findIndex(function(e){ return e.id === it.id; });
        if (idx >= 0) {
          var slips = (arr[idx].payslips || []).slice();
          slips.unshift({ id: uid(), yr: pboData.yr, mo: pboData.mo, salary: it.sal, allowance: it.pa, dil: it.dil, ot: it.ot, otHrs: 0, bonus: it.bonus, ssDeduct: it.ssDeduct, pvdDeduct: it.pvdDeduct, taxDeduct: it.taxDeduct, gross: it.gross, net: it.net });
          // Update payInfo with bank account & code
          var newPayInfo = Object.assign({}, arr[idx].payInfo || {}, { bankAcc: it.bankAcc || "", bankCode: it.bankCode || "014 ไทยพาณิชย์", bankBranch: it.bankBranch || "0001" });
          var update = { payslips: slips, payInfo: newPayInfo };
          // Update phone & email if changed
          if (it.phone) update.ph = it.phone;
          if (it.email) update.em = it.email;
          arr[idx] = Object.assign({}, arr[idx], update);
        }
      });
      setEmps(arr);
      setPboData(Object.assign({}, pboData, { processed: true }));
      setHist(function(p){ return [{ id: uid(), t: thNow(), who: currentUser ? currentUser.name : "ระบบ", f: "Payroll Batch", fr: "", to: "อนุมัติทำจ่าย " + THM[pboData.mo] + "/" + pboData.yr + " (" + pboData.items.length + " คน)" }].concat(p).slice(0, 200); });
      alert("✅ อนุมัติทำจ่ายเรียบร้อย!\n\n• สร้าง Payslip " + pboData.items.length + " ใบ\n• อัพเดท bank info กลับไปที่ profile พนักงานแล้ว\n• พร้อม Export ไฟล์ SCB Anywhere ได้ทันที");
    }

    function buildSCBRows() {
      // Returns array of arrays matching SCB Anywhere 12-column template
      var THM = ["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
      var defaultRemark = pboData.remarkTemplate || ("เงินเดือนเดือน " + THM[pboData.mo] + " " + (pboData.yr + 543));
      var rows = [];
      // Header row exactly matching SCB template (with line breaks in headers)
      rows.push([
        "ลำดับที่\nCredit Seq. No.",
        "*เลือกธนาคาร\nBank Code",
        "*เลขที่บัญชี / หมายเลขพร้อมเพย์\nCredit Account Number / PromptPay ID",
        "*ชื่อผู้รับเงิน\nRecipient Name (TH/EN)",
        "*จำนวนเงิน\nAmount",
        "อ้างอิงรายการ\nCustomer Transaction Ref.",
        "หักค่าธรรมเนียมจาก\nFee Charge",
        "เลขที่สาขา\nBranch Code",
        "วัตถุประสงค์ของธุรกรรม\nService Type",
        "หมายเลขโทรศัพท์\nผู้รับเงิน\nSMS Notification",
        "อีเมล์ผู้รับเงิน\nEmail Notification/Receiving Document",
        "หมายเหตุสำหรับเอกสารแจ้งชำระเงิน\nPayment Advice Remark (Txn level)\n (=<200 ตัวอักษร)"
      ]);
      pboData.items.forEach(function(it, idx) {
        var seq = idx + 1;
        var bankCode = it.bankCode || "014 ไทยพาณิชย์";
        var acc = (it.bankAcc || "").replace(/[^0-9]/g,"");
        var name = it.name || "";
        var amount = Number(it.net.toFixed(2));
        var ref = "SAL" + String(pboData.yr).slice(-2) + String(pboData.mo).padStart(2,"0") + (it.ec || "").replace(/[^A-Za-z0-9]/g,"");
        var feeCharge = "Payer (OUR)";
        var branch = (it.bankBranch || "0001").replace(/[^0-9]/g,"").padStart(4,"0");
        var serviceType = pboData.serviceType || "Salary";
        var phone = (it.phone || "").replace(/[^0-9]/g,"");
        if (phone.indexOf("0") === 0) phone = phone.slice(1); // SCB requires no leading 0
        var email = it.email || "";
        var remark = (defaultRemark + " - " + it.name).slice(0, 200);
        rows.push([seq, bankCode, acc, name, amount, ref, feeCharge, branch, serviceType, phone, email, remark]);
      });
      return rows;
    }

    function exportSCBCsv() {
      if (pboData.items.length === 0) { alert("ยังไม่มีรายการ — กด 'โหลดพนักงาน' ก่อน"); return; }
      var missing = pboData.items.filter(function(it){ return !it.bankAcc || it.bankAcc.replace(/[^0-9]/g,"").length < 5; });
      if (missing.length > 0) {
        if (!confirm("⚠ มีพนักงาน " + missing.length + " คนที่ยังไม่กรอกเลขบัญชี:\n\n" + missing.slice(0,5).map(function(m){return "• " + m.name;}).join("\n") + (missing.length > 5 ? "\n• ..." : "") + "\n\nต้องการ Export ต่อหรือไม่?")) return;
      }
      var rows = buildSCBRows();
      var lines = rows.map(function(r) {
        return r.map(function(v) {
          var s = String(v == null ? "" : v).replace(/"/g,'""');
          return '"' + s + '"';
        }).join(",");
      });
      var content = lines.join("\r\n");
      var bom = "\uFEFF";
      var blob = new Blob([bom + content], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "SCB_Payroll_" + pboData.yr + String(pboData.mo).padStart(2,"0") + ".csv";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      var totalAmount = pboData.items.reduce(function(s,it){ return s + it.net; }, 0);
      setHist(function(p){ return [{ id: uid(), t: thNow(), who: currentUser ? currentUser.name : "ระบบ", f: "SCB CSV", fr: "", to: "Export SCB CSV " + pboData.items.length + " รายการ ฿" + totalAmount.toLocaleString() }].concat(p).slice(0, 200); });
    }

    function exportSCBXlsx() {
      if (pboData.items.length === 0) { alert("ยังไม่มีรายการ — กด 'โหลดพนักงาน' ก่อน"); return; }
      var missing = pboData.items.filter(function(it){ return !it.bankAcc || it.bankAcc.replace(/[^0-9]/g,"").length < 5; });
      if (missing.length > 0) {
        if (!confirm("⚠ มีพนักงาน " + missing.length + " คนที่ยังไม่กรอกเลขบัญชี — Export ต่อหรือไม่?")) return;
      }
      var rows = buildSCBRows();
      var ws = XLSX.utils.aoa_to_sheet(rows);
      // Set column widths to match SCB template
      ws["!cols"] = [
        {wch: 10}, {wch: 18}, {wch: 30}, {wch: 28}, {wch: 12},
        {wch: 18}, {wch: 16}, {wch: 12}, {wch: 16}, {wch: 16}, {wch: 28}, {wch: 35}
      ];
      // Set row height for header
      ws["!rows"] = [{hpt: 60}];
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
      var fname = "SCB_Payroll_" + pboData.yr + String(pboData.mo).padStart(2,"0") + ".xlsx";
      XLSX.writeFile(wb, fname);
      var totalAmount = pboData.items.reduce(function(s,it){ return s + it.net; }, 0);
      setHist(function(p){ return [{ id: uid(), t: thNow(), who: currentUser ? currentUser.name : "ระบบ", f: "SCB XLSX", fr: "", to: "Export SCB Excel " + pboData.items.length + " รายการ ฿" + totalAmount.toLocaleString() }].concat(p).slice(0, 200); });
    }

    function exportSCBTxt() {
      if (pboData.items.length === 0) { alert("ยังไม่มีรายการ — กด 'โหลดพนักงาน' ก่อน"); return; }
      // SCB Bulk Payment File (.txt) - Direct Credit format
      var totalAmount = pboData.items.reduce(function(s,it){ return s + it.net; }, 0);
      var lines = [];
      var dateStr = pboData.yr + String(pboData.mo).padStart(2,"0") + String(new Date().getDate()).padStart(2,"0");
      var fromAcc = SCB_CONFIG.companyAcc.replace(/[^0-9]/g,"").padStart(10,"0");
      // Header: H|TYPE|FROM_ACC|DATE|TOTAL_REC|TOTAL_AMOUNT
      lines.push("H|SCB|" + SCB_CONFIG.companyName + "|" + fromAcc + "|" + dateStr + "|" + pboData.items.length + "|" + totalAmount.toFixed(2));
      // Detail: D|SEQ|BANK_CODE|TO_ACC|RECEIVER_NAME|AMOUNT|REFERENCE
      pboData.items.forEach(function(it, i) {
        var acc = (it.bankAcc || "0000000000").replace(/[^0-9]/g,"");
        if (acc.length < 10) acc = acc.padStart(10,"0");
        var ref = "SAL" + String(pboData.yr).slice(-2) + String(pboData.mo).padStart(2,"0") + it.ec;
        var seq = String(i+1).padStart(4,"0");
        lines.push("D|" + seq + "|014|" + acc + "|" + it.name + "|" + it.net.toFixed(2) + "|" + ref);
      });
      // Trailer: T|TOTAL_REC|TOTAL_AMOUNT
      lines.push("T|" + pboData.items.length + "|" + totalAmount.toFixed(2));

      var content = lines.join("\r\n");
      var bom = "\uFEFF";
      var blob = new Blob([bom + content], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "SCB_Payment_" + pboData.yr + String(pboData.mo).padStart(2,"0") + ".txt";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setHist(function(p){ return [{ id: uid(), t: thNow(), who: currentUser ? currentUser.name : "ระบบ", f: "SCB TXT", fr: "", to: "Export ไฟล์ชำระเงิน " + pboData.items.length + " รายการ ฿" + totalAmount.toLocaleString() }].concat(p).slice(0, 200); });
    }

    var totalGross = pboData.items.reduce(function(s,it){ return s + it.gross; }, 0);
    var totalNet = pboData.items.reduce(function(s,it){ return s + it.net; }, 0);
    var totalDeduct = pboData.items.reduce(function(s,it){ return s + it.ssDeduct + it.pvdDeduct + it.taxDeduct; }, 0);

    return (<div style={{ padding: 20, maxWidth: "100%", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 20, marginBottom: 12, border: "1.5px solid " + C.border, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 22, color: "#7B3FA0", fontWeight: 800 }}>💼 Payroll Backoffice</h1>
          <p style={{ fontSize: 12, color: C.txM, marginTop: 2 }}>ระบบทำเงินเดือนหลังบ้าน — สำหรับ HR Manager และ F&A Manager</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select value={pboData.yr} onChange={function(e){ setPboData(Object.assign({}, pboData, { yr: Number(e.target.value), processed: false, items: [] })); }} style={{ padding: "8px 12px", borderRadius: 8, border: "1.5px solid " + C.border, fontFamily: ff, fontSize: 14, fontWeight: 700 }}>
            {[2024,2025,2026,2027].map(function(y){ return <option key={y} value={y}>{y}</option>; })}
          </select>
          <select value={pboData.mo} onChange={function(e){ setPboData(Object.assign({}, pboData, { mo: Number(e.target.value), processed: false, items: [] })); }} style={{ padding: "8px 12px", borderRadius: 8, border: "1.5px solid " + C.border, fontFamily: ff, fontSize: 14, fontWeight: 700 }}>
            {[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){ return <option key={m} value={m}>{THM[m]}</option>; })}
          </select>
          <Btn v="primary" onClick={loadEmps} style={{ padding: "8px 16px", fontSize: 13 }}>🔄 โหลดพนักงาน</Btn>
        </div>
      </div>

      {/* Stats */}
      {pboData.items.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 12 }}>
        <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 11, color: C.txM }}>พนักงาน</div><div style={{ fontSize: 24, fontWeight: 800, color: C.g }}>{pboData.items.length}</div><div style={{ fontSize: 9, color: C.txM }}>คน</div></Crd>
        <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 11, color: C.txM }}>รวมรายได้</div><div style={{ fontSize: 18, fontWeight: 800, color: C.g }}>฿{totalGross.toLocaleString()}</div></Crd>
        <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 11, color: C.txM }}>รวมรายการหัก</div><div style={{ fontSize: 18, fontWeight: 800, color: C.r }}>฿{totalDeduct.toLocaleString()}</div></Crd>
        <Crd style={{ padding: 14, textAlign: "center", background: "#7B3FA015" }}><div style={{ fontSize: 11, color: C.txM }}>รวมรับสุทธิ</div><div style={{ fontSize: 22, fontWeight: 800, color: "#7B3FA0" }}>฿{totalNet.toLocaleString()}</div></Crd>
      </div>}

      {/* SCB Batch Settings */}
      {pboData.items.length > 0 && <div style={{ background: "#fff", padding: 12, borderRadius: 10, marginBottom: 10, border: "1.5px solid #1565c030" }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: "#1565c0", marginBottom: 6 }}>🏦 SCB Batch Settings — ใช้กับทุกพนักงานในรอบนี้</div>
        <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 10 }}>
          <div>
            <label style={{ fontSize: 10, color: C.txM, fontWeight: 600 }}>วัตถุประสงค์ (Service Type)</label>
            <select value={pboData.serviceType || "Salary"} onChange={function(e){ setPboData(Object.assign({}, pboData, { serviceType: e.target.value })); }} style={{ width: "100%", padding: "5px 8px", borderRadius: 6, border: "1px solid " + C.border, fontFamily: ff, fontSize: 12, marginTop: 2 }}>
              <option value="Salary">Salary (เงินเดือน)</option>
              <option value="Bonus">Bonus (โบนัส)</option>
              <option value="Vendor Payment">Vendor Payment (จ่ายผู้ขาย)</option>
              <option value="Reimbursement">Reimbursement (เบิกค่าใช้จ่าย)</option>
              <option value="Other">Other (อื่นๆ)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 10, color: C.txM, fontWeight: 600 }}>หมายเหตุ (Payment Advice Remark) — ระบุชื่อจะเติมท้ายให้อัตโนมัติ</label>
            <input value={pboData.remarkTemplate || ""} onChange={function(e){ setPboData(Object.assign({}, pboData, { remarkTemplate: e.target.value })); }} placeholder={"เงินเดือนเดือน " + THM[pboData.mo] + " " + (pboData.yr + 543) + " (ค่าเริ่มต้น)"} style={{ width: "100%", padding: "5px 8px", borderRadius: 6, border: "1px solid " + C.border, fontFamily: ff, fontSize: 12, marginTop: 2 }} />
          </div>
        </div>
      </div>}

      {/* Action Buttons */}
      {pboData.items.length > 0 && <div style={{ background: "#fff", padding: 12, borderRadius: 10, marginBottom: 12, border: "1.5px solid " + C.border, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, color: C.txS }}>{pboData.processed ? <span style={{ color: C.g, fontWeight: 700 }}>✅ อนุมัติแล้ว — สามารถ Export ไฟล์ SCB เพื่อทำจ่ายได้</span> : <span style={{ color: C.o, fontWeight: 700 }}>⏳ รออนุมัติ — กรุณาตรวจสอบยอดให้เรียบร้อยก่อนกดอนุมัติ</span>}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {!pboData.processed && <Btn v="primary" onClick={approveBatch} style={{ background: C.g, padding: "8px 18px", fontSize: 13 }}>✅ อนุมัติทำจ่าย</Btn>}
          <Btn v="primary" onClick={exportSCBXlsx} style={{ background: "#1B5E20", padding: "8px 14px", fontSize: 12 }}>📊 SCB Excel (.xlsx) ⭐</Btn>
          <Btn v="primary" onClick={exportSCBCsv} style={{ background: "#1565c0", padding: "8px 14px", fontSize: 12 }}>📥 SCB CSV (.csv)</Btn>
          <Btn v="primary" onClick={exportSCBTxt} style={{ background: "#0d47a1", padding: "8px 14px", fontSize: 12 }}>💳 SCB Payment (.txt)</Btn>
          <Btn v="soft" onClick={function(){ alert("📄 รายงาน ภ.ง.ด.1 / สปส.1-10 / กท.20ก กำลังเตรียมไฟล์...\n\nในระบบจริงจะ Generate ไฟล์ตามรูปแบบที่หน่วยงานรัฐยอมรับ"); }} style={{ padding: "8px 18px", fontSize: 13 }}>📄 รายงานรัฐ</Btn>
        </div>
      </div>}

      {/* Payroll Table */}
      <Crd>
        <CH right={pboData.items.length > 0 ? <Tag color="#7B3FA0" bg="#7B3FA015">{pboData.items.length} คน</Tag> : null}>📋 รายการเงินเดือน {THM[pboData.mo]} {pboData.yr}</CH>
        <div style={{ padding: 8, overflowX: "auto" }}>
          {pboData.items.length === 0 && <div style={{ padding: 40, textAlign: "center", color: C.txM }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>💼</div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>ยังไม่มีรายการ</div>
            <div style={{ fontSize: 12, color: C.txM, marginTop: 6 }}>กดปุ่ม "🔄 โหลดพนักงาน" เพื่อเริ่มต้นการทำเงินเดือน</div>
          </div>}
          {pboData.items.length > 0 && <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#7B3FA0", color: "#fff" }}>
                <th style={{ padding: "8px 6px", textAlign: "left" }}>รหัส</th>
                <th style={{ padding: "8px 6px", textAlign: "left" }}>ชื่อพนักงาน</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>เงินเดือน</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>ค่าตำแหน่ง</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>เบี้ยขยัน</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>OT</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>โบนัส</th>
                <th style={{ padding: "8px 6px", textAlign: "right", background: C.g }}>รวม</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>ปกส.</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>PVD</th>
                <th style={{ padding: "8px 6px", textAlign: "right" }}>ภาษี</th>
                <th style={{ padding: "8px 6px", textAlign: "right", background: C.g }}>รับสุทธิ</th>
                <th style={{ padding: "8px 6px", textAlign: "left", background: "#1565c0" }}>🏦 ธนาคาร</th>
                <th style={{ padding: "8px 6px", textAlign: "left", background: "#1565c0" }}>เลขที่บัญชี</th>
                <th style={{ padding: "8px 6px", textAlign: "left", background: "#1565c0" }}>สาขา</th>
                <th style={{ padding: "8px 6px", textAlign: "left", background: "#1565c0" }}>📱 SMS</th>
                <th style={{ padding: "8px 6px", textAlign: "left", background: "#1565c0" }}>✉ Email</th>
              </tr>
            </thead>
            <tbody>
              {pboData.items.map(function(it, idx) {
                return (<tr key={it.id} style={{ borderBottom: "1px solid " + C.bL }}>
                  <td style={{ padding: "5px 6px", fontWeight: 700, color: C.g }}>{it.ec}</td>
                  <td style={{ padding: "5px 6px", fontWeight: 600 }}>{it.name}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right" }}>{!pboData.processed ? <input type="number" value={it.sal} onChange={function(e){ updItem(idx, "sal", e.target.value); }} style={{ width: 70, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 11, textAlign: "right" }} /> : it.sal.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right" }}>{!pboData.processed ? <input type="number" value={it.pa} onChange={function(e){ updItem(idx, "pa", e.target.value); }} style={{ width: 60, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 11, textAlign: "right" }} /> : it.pa.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right" }}>{!pboData.processed ? <input type="number" value={it.dil} onChange={function(e){ updItem(idx, "dil", e.target.value); }} style={{ width: 60, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 11, textAlign: "right" }} /> : it.dil.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right" }}>{!pboData.processed ? <input type="number" value={it.ot} onChange={function(e){ updItem(idx, "ot", e.target.value); }} style={{ width: 60, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 11, textAlign: "right" }} /> : it.ot.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right" }}>{!pboData.processed ? <input type="number" value={it.bonus} onChange={function(e){ updItem(idx, "bonus", e.target.value); }} style={{ width: 70, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 11, textAlign: "right" }} /> : it.bonus.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right", fontWeight: 700, color: C.g, background: C.gL }}>฿{it.gross.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right", color: C.r }}>-{it.ssDeduct.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right", color: C.r }}>-{it.pvdDeduct.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right", color: C.r }}>-{it.taxDeduct.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px", textAlign: "right", fontWeight: 800, color: "#7B3FA0", background: "#7B3FA010", fontSize: 12 }}>฿{it.net.toLocaleString()}</td>
                  <td style={{ padding: "5px 6px" }}>{!pboData.processed ? <select value={it.bankCode || "014 ไทยพาณิชย์"} onChange={function(e){ var arr = pboData.items.slice(); arr[idx] = Object.assign({}, arr[idx], { bankCode: e.target.value }); setPboData(Object.assign({}, pboData, { items: arr })); }} style={{ width: 130, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 10 }}>{BANK_LIST.map(function(b){return <option key={b} value={b}>{b}</option>;})}</select> : <span style={{ fontSize: 10 }}>{it.bankCode}</span>}</td>
                  <td style={{ padding: "5px 6px", fontSize: 10 }}>{!pboData.processed ? <input value={it.bankAcc || ""} onChange={function(e){ var arr = pboData.items.slice(); arr[idx] = Object.assign({}, arr[idx], { bankAcc: e.target.value }); setPboData(Object.assign({}, pboData, { items: arr })); }} placeholder="xxx-x-xxxxx-x" style={{ width: 105, padding: "2px 4px", borderRadius: 4, border: "1px solid " + (it.bankAcc ? C.border : C.r + "60"), fontFamily: ff, fontSize: 10, background: it.bankAcc ? "#fff" : C.rL }} /> : it.bankAcc || "—"}</td>
                  <td style={{ padding: "5px 6px", fontSize: 10 }}>{!pboData.processed ? <input value={it.bankBranch || ""} onChange={function(e){ var arr = pboData.items.slice(); arr[idx] = Object.assign({}, arr[idx], { bankBranch: e.target.value }); setPboData(Object.assign({}, pboData, { items: arr })); }} placeholder="0001" maxLength={4} style={{ width: 50, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 10, textAlign: "center" }} /> : it.bankBranch || "0001"}</td>
                  <td style={{ padding: "5px 6px", fontSize: 10 }}>{!pboData.processed ? <input value={it.phone || ""} onChange={function(e){ var arr = pboData.items.slice(); arr[idx] = Object.assign({}, arr[idx], { phone: e.target.value }); setPboData(Object.assign({}, pboData, { items: arr })); }} placeholder="08x-xxx-xxxx" style={{ width: 90, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 10 }} /> : it.phone || "—"}</td>
                  <td style={{ padding: "5px 6px", fontSize: 10 }}>{!pboData.processed ? <input value={it.email || ""} onChange={function(e){ var arr = pboData.items.slice(); arr[idx] = Object.assign({}, arr[idx], { email: e.target.value }); setPboData(Object.assign({}, pboData, { items: arr })); }} placeholder="email@..." style={{ width: 130, padding: "2px 4px", borderRadius: 4, border: "1px solid " + C.border, fontFamily: ff, fontSize: 10 }} /> : it.email || "—"}</td>
                </tr>);
              })}
            </tbody>
            <tfoot>
              <tr style={{ background: C.bL, fontWeight: 800 }}>
                <td colSpan={7} style={{ padding: "8px 6px", textAlign: "right", color: C.txS }}>รวมทั้งสิ้น</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: C.g }}>฿{totalGross.toLocaleString()}</td>
                <td colSpan={3} style={{ padding: "8px 6px", textAlign: "right", color: C.r }}>-฿{totalDeduct.toLocaleString()}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: "#7B3FA0", fontSize: 14 }}>฿{totalNet.toLocaleString()}</td>
                <td colSpan={5}></td>
              </tr>
            </tfoot>
          </table>}
        </div>
      </Crd>

      {/* SCB Info */}
      <div style={{ marginTop: 12, padding: 14, background: "#1565c012", borderRadius: 10, border: "1.5px solid #1565c030", fontSize: 11 }}>
        <div style={{ fontWeight: 800, color: "#1565c0", marginBottom: 4 }}>🏦 SCB Business Anywhere — Payroll Bulk Transfer</div>
        <div style={{ color: C.txS }}>บริษัท: <b>{SCB_CONFIG.companyName}</b> | บัญชีต้นทาง: <b>{SCB_CONFIG.companyAcc}</b> | Product: <b>SCB Payroll</b></div>
        <div style={{ color: C.txM, marginTop: 4, fontSize: 10 }}>ไฟล์ Export ตรงตาม template SCB Anywhere จริง <b>12 columns</b>: ลำดับ · ธนาคาร · เลขบัญชี · ชื่อ · จำนวน · อ้างอิง · ค่าธรรมเนียม · สาขา · Service Type · SMS · Email · Remark</div>
        <div style={{ color: C.txM, marginTop: 2, fontSize: 10 }}>แนะนำใช้ <b>📊 SCB Excel (.xlsx)</b> — ตรง template มากที่สุด นำเข้า SCB Anywhere → Payroll → Bulk Transfer → Import File ได้ทันที</div>
      </div>
    </div>);
  }

  /* ═══ DAILY STATUS DASHBOARD — ทุกคนเห็นได้ ═══ */
  function TDailyStatus() {
    var today = new Date().toISOString().slice(0,10);
    var now = new Date();
    var nowHM = String(now.getHours()).padStart(2,"0") + ":" + String(now.getMinutes()).padStart(2,"0");
    var STD_IN = "09:00"; // เวลาเข้างานมาตรฐาน
    var STD_OUT = "18:00"; // เวลาออกงานมาตรฐาน
    var isMorning = now.getHours() < 12;

    // Categorize
    var notIn = [];     // Not yet checked in
    var late = [];      // Checked in after 09:00
    var present = [];   // Checked in on time
    var notOut = [];    // Has in but no out (after 18:00)
    var onLeave = [];   // On approved leave today
    var onOffsite = []; // Approved offsite today
    var resigned = [];  // Resigned (don't count)

    emps.forEach(function(e) {
      if (e.resign && e.resign.lastDay && e.resign.lastDay <= today) { resigned.push(e); return; }
      // Check leaves
      var lvT = (e.leaves || []).find(function(l){ return l.st === "approved" && (l.fr || "") <= today && (l.to || "") >= today; });
      if (lvT) { onLeave.push({emp: e, leave: lvT}); return; }
      // Check offsite
      var osT = (e.offsite || []).find(function(o){ return o.st === "approved" && o.dt === today; });
      if (osT) { onOffsite.push({emp: e, offsite: osT}); return; }
      // Check time records
      var rec = (e.timeRec || []).find(function(t){ return t.dt === today; });
      if (!rec || !rec.in1) {
        notIn.push(e);
      } else {
        if (rec.in1 > STD_IN) late.push({emp: e, rec: rec});
        else present.push({emp: e, rec: rec});
        if (!rec.out1 && nowHM > STD_OUT) notOut.push({emp: e, rec: rec});
      }
    });

    var totalActive = emps.length - resigned.length;
    var attendedCount = present.length + late.length;
    var attendRate = totalActive > 0 ? Math.round((attendedCount / totalActive) * 100) : 0;

    function EmpRow(e, extra) {
      return (<div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", marginBottom: 4, background: "#fff", border: "1px solid " + C.border, borderRadius: 7 }}>
        <Av n={e.name} sz={28} pic={e.pic} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.txS, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.name}</div>
          <div style={{ fontSize: 10, color: C.txM, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.dept || "-"} · {e.pos || "-"}</div>
        </div>
        {extra}
      </div>);
    }

    return (<div style={{ padding: 20, maxWidth: "100%", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg," + C.g + " 0%,#0d4a1f 100%)", borderRadius: 14, padding: "20px 24px", marginBottom: 14, color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 12, opacity: 0.85 }}>📅 สถานะการเข้างานวันนี้</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{new Date().toLocaleDateString("th-TH",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h1>
          <div style={{ fontSize: 11, opacity: 0.85, marginTop: 4 }}>เวลาปัจจุบัน: <b>{nowHM}</b> · ทุกคนสามารถดูสถานะนี้ได้เพื่อไม่รบกวนเพื่อนร่วมงานในวันหยุด</div>
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1 }}>{attendRate}%</div>
            <div style={{ fontSize: 10, opacity: 0.85, marginTop: 2 }}>Attendance Rate</div>
          </div>
          <div style={{ width: 1, height: 50, background: "rgba(255,255,255,0.3)" }} />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1 }}>{totalActive}</div>
            <div style={{ fontSize: 10, opacity: 0.85, marginTop: 2 }}>Active Employees</div>
          </div>
        </div>
      </div>

      {/* Stat row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 14 }}>
        {[
          {l:"มาทำงาน", v:present.length, c:C.g, ic:"✓"},
          {l:"มาสาย", v:late.length, c:C.y, ic:"⚠"},
          {l:isMorning?"ยังไม่สแกนเข้า":"ขาดงาน", v:notIn.length, c:C.r, ic:"✕"},
          {l:"ลา", v:onLeave.length, c:"#9C27B0", ic:"🏖️"},
          {l:"นอกสถานที่", v:onOffsite.length, c:"#2196F3", ic:"🏠"},
        ].map(function(s,i) {
          return (<div key={i} style={{ background: "#fff", borderRadius: 12, padding: 14, border: "1.5px solid " + s.c + "30", textAlign: "center" }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: s.c + "15", color: s.c, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, margin: "0 auto 6px" }}>{s.ic}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: s.c, lineHeight: 1 }}>{s.v}</div>
            <div style={{ fontSize: 10, color: C.txM, marginTop: 4 }}>{s.l}</div>
          </div>);
        })}
      </div>

      {/* Main grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
        {/* Column 1: Not Checked In */}
        <Crd>
          <CH right={<Tag color={notIn.length > 0 ? C.r : C.g} bg={notIn.length > 0 ? C.rL : C.gL}>{notIn.length} คน</Tag>}>
            🌅 ยังไม่สแกนเข้า {nowHM > STD_IN ? "(เลย " + STD_IN + " แล้ว!)" : "(ภายใน " + STD_IN + ")"}
          </CH>
          <div style={{ padding: 10, maxHeight: 360, overflowY: "auto" }}>
            {notIn.length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.g, fontSize: 12 }}>✅ ทุกคนสแกนเข้าครบแล้ว</div>}
            {notIn.map(function(e) {
              return (<div key={e.id}>{EmpRow(e, <Tag color={C.r} bg={C.rL} style={{ fontSize: 9 }}>ยังไม่มา</Tag>)}</div>);
            })}
          </div>
        </Crd>

        {/* Column 2: Not Checked Out */}
        <Crd>
          <CH right={<Tag color={notOut.length > 0 ? C.o : C.g} bg={notOut.length > 0 ? C.oL : C.gL}>{notOut.length} คน</Tag>}>
            🌙 ยังไม่สแกนออก {nowHM > STD_OUT ? "(เลย " + STD_OUT + " แล้ว!)" : "(ก่อน " + STD_OUT + ")"}
          </CH>
          <div style={{ padding: 10, maxHeight: 360, overflowY: "auto" }}>
            {notOut.length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>{nowHM > STD_OUT ? "✅ ทุกคนสแกนออกแล้ว" : "⏳ ยังไม่ถึงเวลาเลิกงาน"}</div>}
            {notOut.map(function(item) {
              return (<div key={item.emp.id}>{EmpRow(item.emp, <div style={{ textAlign: "right" }}><div style={{ fontSize: 10, color: C.g, fontWeight: 700 }}>เข้า {item.rec.in1}</div><div style={{ fontSize: 9, color: C.r }}>ยังไม่ออก</div></div>)}</div>);
            })}
          </div>
        </Crd>

        {/* Column 3: On Leave Today */}
        <Crd>
          <CH right={<Tag color="#9C27B0" bg="#9C27B015">{onLeave.length + onOffsite.length} คน</Tag>}>
            🏖️ ลา / นอกสถานที่ วันนี้
          </CH>
          <div style={{ padding: 10, maxHeight: 360, overflowY: "auto" }}>
            {(onLeave.length + onOffsite.length) === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>ไม่มีคนลาวันนี้</div>}
            {onLeave.map(function(item) {
              var LT = {sick:"ลาป่วย",personal:"ลากิจ",vacation:"ลาพักร้อน",maternity:"ลาคลอด",ordain:"ลาบวช",military:"ลาทหาร",other:"อื่นๆ"};
              return (<div key={item.emp.id}>{EmpRow(item.emp, <div style={{ textAlign: "right" }}><Tag color="#9C27B0" bg="#9C27B015" style={{ fontSize: 9 }}>{LT[item.leave.tp] || item.leave.tp}</Tag><div style={{ fontSize: 9, color: C.txM, marginTop: 2 }}>{item.leave.fr} → {item.leave.to}</div></div>)}</div>);
            })}
            {onOffsite.map(function(item) {
              return (<div key={item.emp.id}>{EmpRow(item.emp, <div style={{ textAlign: "right" }}><Tag color="#2196F3" bg="#2196F315" style={{ fontSize: 9 }}>นอกสถานที่</Tag><div style={{ fontSize: 9, color: C.txM, marginTop: 2 }}>{item.offsite.loc}</div></div>)}</div>);
            })}
          </div>
        </Crd>
      </div>

      {/* Already attended */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Crd>
          <CH right={<Tag color={C.g} bg={C.gL}>{present.length} คน</Tag>}>✓ มาตรงเวลา</CH>
          <div style={{ padding: 10, maxHeight: 280, overflowY: "auto" }}>
            {present.length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีใครสแกนเข้า</div>}
            {present.map(function(item) {
              return (<div key={item.emp.id}>{EmpRow(item.emp, <div style={{ textAlign: "right" }}><div style={{ fontSize: 11, fontWeight: 700, color: C.g }}>{item.rec.in1}</div>{item.rec.out1 && <div style={{ fontSize: 9, color: C.b }}>ออก {item.rec.out1}</div>}</div>)}</div>);
            })}
          </div>
        </Crd>

        <Crd>
          <CH right={<Tag color={C.y} bg={C.yL}>{late.length} คน</Tag>}>⚠ มาสาย (เลย {STD_IN})</CH>
          <div style={{ padding: 10, maxHeight: 280, overflowY: "auto" }}>
            {late.length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.g, fontSize: 12 }}>✅ ไม่มีคนมาสาย</div>}
            {late.map(function(item) {
              return (<div key={item.emp.id}>{EmpRow(item.emp, <div style={{ textAlign: "right" }}><div style={{ fontSize: 11, fontWeight: 700, color: C.y }}>{item.rec.in1}</div>{item.rec.note && <div style={{ fontSize: 9, color: C.txM }}>{item.rec.note}</div>}</div>)}</div>);
            })}
          </div>
        </Crd>
      </div>
    </div>);
  }

  /* ═══ APPROVAL QUEUE — สำหรับ HR Manager / HR Staff ═══ */
  function TApprovals() {
    // Aggregate all pending changes from all employees
    var allPending = [];
    var allApproved = [];
    var allRejected = [];
    emps.forEach(function(e) {
      (e.pendingChanges || []).forEach(function(pc) {
        var item = Object.assign({}, pc, { empId: e.id, empName: e.name, empCode: e.ec, empPic: e.pic });
        if (pc.st === "pending") allPending.push(item);
        else if (pc.st === "approved") allApproved.push(item);
        else if (pc.st === "rejected") allRejected.push(item);
      });
    });
    allPending.sort(function(a,b){ return (b.requestDt||"").localeCompare(a.requestDt||""); });

    function approveChange(empId, pcId) {
      var arr = emps.slice();
      var ei = arr.findIndex(function(x){ return x.id === empId; });
      if (ei < 0) return;
      var pcs = (arr[ei].pendingChanges || []).slice();
      var pi = pcs.findIndex(function(x){ return x.id === pcId; });
      if (pi < 0) return;
      var pc = pcs[pi];
      // Apply the change
      var updated = Object.assign({}, arr[ei]);
      if (pc.type === "edit_field") {
        updated[pc.field] = pc.newVal;
      } else if (pc.type === "add_item") {
        try {
          var newItem = JSON.parse(pc.newVal);
          newItem.id = uid();
          var listField = pc.target;
          updated[listField] = (updated[listField] || []).concat([newItem]);
        } catch(err) {}
      }
      pcs[pi] = Object.assign({}, pc, { st: "approved", reviewer: currentUser.name, reviewDt: new Date().toISOString().slice(0,10), reviewNote: "อนุมัติ" });
      updated.pendingChanges = pcs;
      arr[ei] = updated;
      setEmps(arr);
      setHist(function(p){ return [{ id: uid(), t: thNow(), who: currentUser.name, f: "Approve Change", fr: pc.fieldL || pc.target, to: "อนุมัติให้ " + arr[ei].name }].concat(p).slice(0, 200); });
    }
    function rejectChange(empId, pcId) {
      var note = prompt("เหตุผลที่ไม่อนุมัติ:", "ข้อมูลไม่ถูกต้อง");
      if (note === null) return;
      var arr = emps.slice();
      var ei = arr.findIndex(function(x){ return x.id === empId; });
      if (ei < 0) return;
      var pcs = (arr[ei].pendingChanges || []).slice();
      var pi = pcs.findIndex(function(x){ return x.id === pcId; });
      if (pi < 0) return;
      pcs[pi] = Object.assign({}, pcs[pi], { st: "rejected", reviewer: currentUser.name, reviewDt: new Date().toISOString().slice(0,10), reviewNote: note });
      arr[ei] = Object.assign({}, arr[ei], { pendingChanges: pcs });
      setEmps(arr);
    }

    function PCRow(pc, isPending) {
      var typeIcon = pc.type === "edit_field" ? "✏️" : pc.type === "add_item" ? "➕" : "📝";
      var typeLabel = pc.type === "edit_field" ? "ขอแก้ไขข้อมูล" : pc.type === "add_item" ? "ขอเพิ่มข้อมูล" : pc.type;
      return (<div key={pc.id} style={{ padding: 12, marginBottom: 8, background: "#fff", border: "1.5px solid " + (isPending ? C.o + "40" : pc.st === "approved" ? C.g + "30" : C.r + "30"), borderRadius: 10, borderLeft: "4px solid " + (isPending ? C.o : pc.st === "approved" ? C.g : C.r) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <Av n={pc.empName} sz={32} pic={pc.empPic} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.txS }}>{pc.empName} <span style={{ fontSize: 10, color: C.txM, fontWeight: 400 }}>· {pc.empCode}</span></div>
            <div style={{ fontSize: 10, color: C.txM }}>{typeIcon} {typeLabel} · ส่งเมื่อ {pc.requestDt}</div>
          </div>
          {isPending ? <div style={{ display: "flex", gap: 4 }}>
            <Btn v="primary" style={{ background: C.g, padding: "5px 12px", fontSize: 11 }} onClick={function(){ approveChange(pc.empId, pc.id); }}>✓ อนุมัติ</Btn>
            <Btn v="danger" style={{ padding: "5px 10px", fontSize: 11 }} onClick={function(){ rejectChange(pc.empId, pc.id); }}>✕ ปฏิเสธ</Btn>
          </div> : <Tag color={pc.st === "approved" ? C.g : C.r} bg={(pc.st === "approved" ? C.g : C.r) + "15"}>{pc.st === "approved" ? "✓ อนุมัติแล้ว" : "✕ ปฏิเสธ"}</Tag>}
        </div>
        <div style={{ background: C.bL, padding: 10, borderRadius: 6, fontSize: 11 }}>
          <div style={{ marginBottom: 4 }}><b style={{ color: C.g }}>📝 {pc.fieldL}</b></div>
          {pc.type === "edit_field" && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div><div style={{ fontSize: 9, color: C.txM }}>ค่าเดิม</div><div style={{ color: C.r, textDecoration: "line-through" }}>{pc.oldVal || "(ว่าง)"}</div></div>
            <div><div style={{ fontSize: 9, color: C.txM }}>ค่าใหม่</div><div style={{ color: C.g, fontWeight: 700 }}>{pc.newVal}</div></div>
          </div>}
          {pc.type === "add_item" && <div><div style={{ fontSize: 9, color: C.txM }}>รายละเอียด</div><div style={{ color: C.g, fontWeight: 600, fontSize: 10, fontFamily: "monospace" }}>{pc.newVal}</div></div>}
          {pc.reason && <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px dashed " + C.border }}><span style={{ color: C.txM }}>เหตุผล: </span><span style={{ color: C.txS }}>{pc.reason}</span></div>}
          {!isPending && pc.reviewNote && <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px dashed " + C.border, fontSize: 10, color: C.txM }}>📋 {pc.reviewer} ({pc.reviewDt}): {pc.reviewNote}</div>}
        </div>
      </div>);
    }

    return (<div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 20, marginBottom: 12, border: "1.5px solid " + C.border }}>
        <h1 style={{ fontSize: 22, color: C.g, fontWeight: 800 }}>✅ ระบบอนุมัติคำขอแก้ไขข้อมูล</h1>
        <p style={{ fontSize: 12, color: C.txM, marginTop: 4 }}>คำขอแก้ไข/เพิ่มข้อมูลที่พนักงานส่งมา รอ HR ตรวจสอบและอนุมัติ</p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 14 }}>
        <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.o + "30", textAlign: "center" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: C.o, lineHeight: 1 }}>{allPending.length}</div>
          <div style={{ fontSize: 10, color: C.txM, marginTop: 4 }}>⏳ รออนุมัติ</div>
        </div>
        <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.g + "30", textAlign: "center" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: C.g, lineHeight: 1 }}>{allApproved.length}</div>
          <div style={{ fontSize: 10, color: C.txM, marginTop: 4 }}>✓ อนุมัติแล้ว</div>
        </div>
        <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1.5px solid " + C.r + "30", textAlign: "center" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: C.r, lineHeight: 1 }}>{allRejected.length}</div>
          <div style={{ fontSize: 10, color: C.txM, marginTop: 4 }}>✕ ปฏิเสธ</div>
        </div>
      </div>

      {/* Pending list */}
      <Crd style={{ marginBottom: 12 }}>
        <CH right={<Tag color={C.o} bg={C.oL}>{allPending.length} รายการ</Tag>}>⏳ รออนุมัติ</CH>
        <div style={{ padding: 12, maxHeight: 600, overflowY: "auto" }}>
          {allPending.length === 0 && <div style={{ padding: 30, textAlign: "center", color: C.g, fontSize: 13 }}>✅ ไม่มีคำขอที่รออนุมัติ</div>}
          {allPending.map(function(pc) { return PCRow(pc, true); })}
        </div>
      </Crd>

      {/* History */}
      {(allApproved.length + allRejected.length) > 0 && <Crd>
        <CH>📋 ประวัติการอนุมัติ ({allApproved.length + allRejected.length})</CH>
        <div style={{ padding: 12, maxHeight: 400, overflowY: "auto" }}>
          {allApproved.concat(allRejected).slice(0, 20).map(function(pc) { return PCRow(pc, false); })}
        </div>
      </Crd>}
    </div>);
  }

  /* ═══ FILE VAULT — เก็บไฟล์เอกสารพนักงาน ═══ */
  function TAssets() {
    if (!emp) return null;
    var assets = emp.assets || [];
    var TYPES = ["Laptop", "Desktop PC", "Monitor", "Mobile Phone", "SIM Card", "ID Card", "Keycard", "Vehicle Key", "Uniform", "Headphone", "Tablet", "อื่น ๆ"];
    function add() {
      var newA = { id: uid(), type: "Laptop", name: "", serial: "", issuedDate: new Date().toISOString().slice(0,10), returned: false, returnedDate: "", note: "" };
      upd("assets", assets.concat([newA]));
    }
    function updA2(id, k, v) {
      upd("assets", assets.map(function(a){ return a.id === id ? Object.assign({}, a, { [k]: v }) : a; }));
    }
    function rm(id) { if (confirm("ลบ asset นี้?")) upd("assets", assets.filter(function(a){ return a.id !== id; })); }
    var outstanding = assets.filter(function(a){ return !a.returned; });
    return (<div style={{ padding: "4px 8px 40px" }}>
      <div style={{ marginBottom: 16, padding: "14px 18px", background: outstanding.length > 0 ? C.yL : C.gL, border: "1px solid " + (outstanding.length > 0 ? C.y + "30" : C.g + "30"), borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>สถานะทรัพย์สิน</div>
          <div style={{ fontSize: 16, fontWeight: 500, color: outstanding.length > 0 ? C.y : C.g, marginTop: 3 }}>
            {outstanding.length === 0 ? "ไม่มีทรัพย์สินค้างคืน" : outstanding.length + " รายการรอคืน"}
          </div>
        </div>
        {(role.canEdit || role.canDelete) && <button onClick={add} style={{ padding: "8px 16px", background: C.g, color: "#fff", border: "none", borderRadius: 6, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer", letterSpacing: "-0.005em" }}>+ เพิ่ม Asset</button>}
      </div>

      <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", background: C.bg, borderBottom: "1px solid " + C.border, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 3, height: 14, background: C.g, borderRadius: 2 }}></div>
          <span style={{ fontSize: 12.5, fontWeight: 500, color: C.tx }}>Assets ({assets.length} รายการ)</span>
        </div>
        {assets.length === 0 ? <div style={{ padding: 40, textAlign: "center", color: C.txM, fontSize: 13 }}>
          ยังไม่มีทรัพย์สิน กด "+ เพิ่ม Asset" เพื่อเริ่มต้น
        </div> : <div>
          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr 130px 110px 110px 80px", padding: "10px 16px", background: C.bL, fontSize: 10.5, color: C.txM, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            <div>ประเภท</div><div>รายละเอียด</div><div>Serial No.</div><div>วันที่รับ</div><div>สถานะ</div><div></div>
          </div>
          {assets.map(function(a){ return (<div key={a.id} style={{ display: "grid", gridTemplateColumns: "130px 1fr 130px 110px 110px 80px", padding: "10px 16px", borderBottom: "1px solid " + C.border, alignItems: "center", gap: 8, fontSize: 12 }}>
            <select value={a.type} onChange={function(e){ updA2(a.id, "type", e.target.value); }} style={{ padding: "4px 6px", border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 12, background: "#fff", outline: "none" }}>
              {TYPES.map(function(t){ return <option key={t} value={t}>{t}</option>; })}
            </select>
            <input value={a.name} placeholder="เช่น MacBook Pro 14" onChange={function(e){ updA2(a.id, "name", e.target.value); }} style={{ padding: "4px 6px", border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 12, outline: "none" }} />
            <input value={a.serial} placeholder="SN" onChange={function(e){ updA2(a.id, "serial", e.target.value); }} style={{ padding: "4px 6px", border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 12, outline: "none", fontFamily: "'JetBrains Mono',monospace" }} />
            <input type="date" value={a.issuedDate} onChange={function(e){ updA2(a.id, "issuedDate", e.target.value); }} style={{ padding: "4px 6px", border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 11, outline: "none" }} />
            <button onClick={function(){
              var now = !a.returned;
              updA2(a.id, "returned", now);
              if (now) updA2(a.id, "returnedDate", new Date().toISOString().slice(0,10));
            }} style={{ padding: "4px 8px", border: "1px solid " + (a.returned ? C.g : C.y) + "40", background: a.returned ? C.gL : C.yL, color: a.returned ? C.g : C.y, borderRadius: 5, fontSize: 11, fontWeight: 500, cursor: "pointer", fontFamily: ff }}>
              {a.returned ? "✓ คืนแล้ว" : "⏳ ยังไม่คืน"}
            </button>
            <button onClick={function(){ rm(a.id); }} style={{ padding: "4px 8px", background: "transparent", color: C.r, border: "1px solid " + C.r + "30", borderRadius: 5, fontSize: 11, cursor: "pointer", fontFamily: ff }}>ลบ</button>
          </div>); })}
        </div>}
      </div>

      {/* Warning banner if resigned but has outstanding assets */}
      {emp.resign && emp.resign.date && outstanding.length > 0 && (
        <div style={{ marginTop: 16, padding: "14px 18px", background: C.rL, border: "1px solid " + C.r + "30", borderRadius: 10, color: C.r, fontSize: 13 }}>
          ⚠️ <b>{emp.name}</b> ลาออกแล้ว แต่ยังมี <b>{outstanding.length} รายการ</b> ที่ยังไม่คืน
        </div>
      )}
    </div>);
  }

  function TFileVault() {
    if (!emp) return null;
    var FILE_CATS = [
      {k:"บัตรประชาชน",ic:"🆔",c:C.b},
      {k:"ทะเบียนบ้าน",ic:"🏠",c:C.g},
      {k:"การศึกษา",ic:"🎓",c:"#9C27B0"},
      {k:"Resume",ic:"📄",c:C.o},
      {k:"สัญญาจ้าง",ic:"📝",c:C.r},
      {k:"ใบรับรอง",ic:"📜",c:"#2196F3"},
      {k:"รูปถ่าย",ic:"📷",c:"#E91E63"},
      {k:"ใบขับขี่",ic:"🚗",c:C.y},
      {k:"พาสปอร์ต",ic:"📕",c:"#673AB7"},
      {k:"ภาษี",ic:"💰",c:"#388E3C"},
      {k:"ใบลา/ใบรับรองแพทย์",ic:"🏥",c:"#00838F"},
      {k:"อื่นๆ",ic:"📂",c:C.txM},
    ];
    var files = emp.files || [];

    function fmtSize(b) { if (!b) return "—"; if (b < 1024) return b + "B"; if (b < 1048576) return (b/1024).toFixed(1) + "KB"; return (b/1048576).toFixed(1) + "MB"; }

    function uploadFile(e) {
      var f = e.target.files[0]; if (!f) return;
      var cat = prompt("หมวดหมู่ไฟล์:\n" + FILE_CATS.map(function(c){return "• "+c.k;}).join("\n"), FILE_CATS[0].k);
      if (!cat) return;
      var note = prompt("หมายเหตุ (ไม่จำเป็น):", "") || "";
      var reader = new FileReader();
      reader.onload = function(ev) {
        addA("files", { nm: f.name, cat: cat, size: f.size, dataUrl: ev.target.result, uploadDt: new Date().toISOString().slice(0,10), uploader: currentUser.name, note: note });
      };
      reader.readAsDataURL(f);
      e.target.value = "";
    }

    function downloadFile(f) {
      if (!f.dataUrl) { alert("ไฟล์นี้เป็นข้อมูลตัวอย่าง — ไม่มีไฟล์จริง"); return; }
      var a = document.createElement("a");
      a.href = f.dataUrl; a.download = f.nm;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }

    function previewFile(f) {
      if (!f.dataUrl) { alert("ไฟล์ตัวอย่าง — ไม่มี data จริง\n\nชื่อ: " + f.nm + "\nหมวดหมู่: " + f.cat + "\nอัพโหลดเมื่อ: " + f.uploadDt + "\nโดย: " + f.uploader); return; }
      var w = window.open("", "_blank");
      if (!w) return;
      w.document.write("<html><head><title>" + f.nm + "</title></head><body style='margin:0;background:#222;display:flex;align-items:center;justify-content:center;min-height:100vh'>");
      if (f.dataUrl.indexOf("image/") >= 0) w.document.write("<img src='" + f.dataUrl + "' style='max-width:90%;max-height:90vh' />");
      else if (f.dataUrl.indexOf("pdf") >= 0) w.document.write("<embed src='" + f.dataUrl + "' style='width:100%;height:100vh' />");
      else w.document.write("<a href='" + f.dataUrl + "' download='" + f.nm + "' style='color:#fff'>ดาวน์โหลด " + f.nm + "</a>");
      w.document.write("</body></html>");
    }

    var byCategory = {};
    FILE_CATS.forEach(function(c){ byCategory[c.k] = []; });
    files.forEach(function(f){ if (!byCategory[f.cat]) byCategory[f.cat] = []; byCategory[f.cat].push(f); });

    return (<div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 12 }}>
        <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: C.g }}>{files.length}</div><div style={{ fontSize: 10, color: C.txM }}>ไฟล์ทั้งหมด</div></Crd>
        <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: C.b }}>{Object.keys(byCategory).filter(function(k){return byCategory[k].length>0;}).length}</div><div style={{ fontSize: 10, color: C.txM }}>หมวดหมู่</div></Crd>
        <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: C.o }}>{fmtSize(files.reduce(function(s,f){return s+(f.size||0);},0))}</div><div style={{ fontSize: 10, color: C.txM }}>ขนาดรวม</div></Crd>
        <Crd style={{ padding: 14, textAlign: "center" }}>
          <input type="file" id="fvUp" style={{ display: "none" }} onChange={uploadFile} />
          <label htmlFor="fvUp"><Btn v="primary" style={{ width: "100%", padding: "10px 8px", fontSize: 12 }} onClick={function(){document.getElementById("fvUp").click();}}>📤 อัพโหลดไฟล์</Btn></label>
          <div style={{ fontSize: 9, color: C.txM, marginTop: 4 }}>PDF, Image, Doc</div>
        </Crd>
      </div>

      {/* Files by category */}
      <Crd>
        <CH right={<Tag color={C.b} bg={C.bL2}>{files.length} ไฟล์</Tag>}>📂 ไฟล์เอกสารทั้งหมด</CH>
        <div style={{ padding: 12 }}>
          {files.length === 0 && <div style={{ padding: 30, textAlign: "center", color: C.txM }}>
            <div style={{ fontSize: 48 }}>📁</div>
            <div style={{ fontSize: 13, marginTop: 8 }}>ยังไม่มีไฟล์ — กดปุ่ม "📤 อัพโหลดไฟล์" ด้านบน</div>
          </div>}
          {FILE_CATS.map(function(cat) {
            var items = byCategory[cat.k] || [];
            if (items.length === 0) return null;
            return (<div key={cat.k} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, paddingBottom: 4, borderBottom: "2px solid " + cat.c + "30" }}>
                <span style={{ fontSize: 16 }}>{cat.ic}</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: cat.c }}>{cat.k}</span>
                <Tag color={cat.c} bg={cat.c + "15"} style={{ fontSize: 9 }}>{items.length}</Tag>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))", gap: 8 }}>
                {items.map(function(f) {
                  return (<div key={f.id} style={{ padding: 10, background: "#fff", border: "1.5px solid " + C.border, borderRadius: 8, display: "flex", gap: 8, alignItems: "center" }}>
                    <div style={{ width: 36, height: 44, background: cat.c + "15", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{cat.ic}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.txS, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.nm}</div>
                      <div style={{ fontSize: 9, color: C.txM }}>{fmtSize(f.size)} · {f.uploadDt}</div>
                      <div style={{ fontSize: 9, color: C.txM, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>โดย: {f.uploader}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <button onClick={function(){previewFile(f);}} title="ดูตัวอย่าง" style={{ background: cat.c + "15", color: cat.c, border: "none", borderRadius: 4, padding: "3px 6px", cursor: "pointer", fontSize: 10 }}>👁</button>
                      <button onClick={function(){downloadFile(f);}} title="ดาวน์โหลด" style={{ background: C.bL, color: C.txS, border: "none", borderRadius: 4, padding: "3px 6px", cursor: "pointer", fontSize: 10 }}>⬇</button>
                      <button onClick={function(){if(confirm("ลบไฟล์ " + f.nm + "?"))rmA("files",f.id);}} title="ลบ" style={{ background: C.rL, color: C.r, border: "none", borderRadius: 4, padding: "3px 6px", cursor: "pointer", fontSize: 10 }}>✕</button>
                    </div>
                  </div>);
                })}
              </div>
            </div>);
          })}
        </div>
      </Crd>
    </div>);
  }

  /* ═══ Helper: Submit Edit Request (for self-service) ═══ */
  function reqEdit(field, fieldL, oldVal) {
    var newVal = prompt("ขอแก้ไข: " + fieldL + "\n\nค่าเดิม: " + (oldVal || "(ว่าง)") + "\n\nกรอกค่าใหม่:", oldVal || "");
    if (newVal === null || newVal === oldVal) return;
    var reason = prompt("เหตุผลในการแก้ไข:", "อัพเดทข้อมูล") || "";
    addA("pendingChanges", { type: "edit_field", target: "info", field: field, fieldL: fieldL, oldVal: oldVal || "", newVal: newVal, reason: reason, requesterId: currentUser.empCode || emp.ec, requesterName: currentUser.name, requestDt: new Date().toISOString().slice(0,10), st: "pending", reviewer: "", reviewDt: "", reviewNote: "" });
    alert("✅ ส่งคำขอแก้ไขแล้ว!\n\nสถานะ: รออนุมัติจาก HR\nคุณจะได้รับแจ้งเมื่อ HR ตรวจสอบและอนุมัติ");
  }
  function renderTab() {
    if (!emp) return <div style={{ padding: 40, textAlign: "center", color: C.txM }}>เลือกพนักงาน</div>;
    if (tab === "home") return TMyHome(); if (tab === "info") return TInfo(); if (tab === "resume") return TResume(); if (tab === "skill") return TSkill();
    if (tab === "train") return TTrain(); if (tab === "comp") return TComp(); if (tab === "payroll") return TPayroll();
    if (tab === "kpi") return TKpi(); if (tab === "career") return TCareer(); if (tab === "er") return TER();
    if (tab === "engage") return TEngage(); if (tab === "survey") return TSurvey();
    if (tab === "incentive") return TIncentive(); if (tab === "leave") return TLeave(); if (tab === "docs") return TDocs();
    if (tab === "onboard") return TOnboard(); if (tab === "files") return TFileVault(); if (tab === "assets") return TAssets(); if (tab === "hist") return THist(); if (tab === "summary") return TSummary(); return null;
  }

  var hG = emp ? (emp.hs || []).filter(function (s) { return s.lv < s.rq; }).length : 0;
  var sG = emp ? (emp.ss || []).filter(function (s) { return s.lv < s.rq; }).length : 0;

  // ═══ LOGIN GATE ═══
  // Call LoginPage() as a function (not <LoginPage/>) to avoid remount on every keystroke.
  // Wrap in fragment so forgot-password modal (rendered below) is still reachable.
  if (!currentUser) return (<React.Fragment>
    {LoginPage()}
    {fpOpen && <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }} onClick={function(){ setFpOpen(false); }}>
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, maxWidth: 500, width: "100%", fontFamily: ff }} onClick={function(e){ e.stopPropagation(); }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: C.g, marginBottom: 6 }}>🔑 ลืมรหัสผ่าน</div>
        {fpStep === 1 && <div>
          <div style={{ fontSize: 12, color: C.txS, marginBottom: 12 }}>
            ระบบจะส่ง email ไปยัง email จริงของคุณ พร้อมลิงก์สำหรับ reset
            <br /><b style={{ color: C.o }}>⚠️ email ต้องเป็นของจริง</b>
          </div>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>Email</label>
          <input value={fpEmail} onChange={function(e){ setFpEmail(e.target.value); }} placeholder="you@yourcompany.com" style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1.5px solid " + C.border, fontSize: 13, fontFamily: ff, outline: "none", marginTop: 4 }} />
          {fpMsg && <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: fpMsg.indexOf("✓") >= 0 ? C.gL : C.rL, color: fpMsg.indexOf("✓") >= 0 ? C.g : C.r }}>{fpMsg}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button onClick={function(){ setFpOpen(false); }} style={{ flex: 1, padding: "10px", background: C.bL, border: "none", borderRadius: 8, fontFamily: ff, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>ยกเลิก</button>
            <button onClick={async function(){
              setFpMsg("⏳ กำลังส่ง...");
              var r = await requestPasswordReset(fpEmail);
              if (r && r.error) { setFpMsg("❌ " + (r.error.message || "ส่งไม่สำเร็จ")); return; }
              setFpMsg("✓ ส่งลิงก์ reset ไปที่ " + fpEmail + " แล้ว");
              setTimeout(function(){ setFpStep(2); setFpMsg(""); }, 2000);
            }} style={{ flex: 2, padding: "10px", background: C.g, color: "#fff", border: "none", borderRadius: 8, fontFamily: ff, fontSize: 12, fontWeight: 800, cursor: "pointer" }}>📧 ส่ง Email Reset</button>
          </div>
        </div>}
        {fpStep === 2 && <div>
          <div style={{ fontSize: 12, color: C.txS, marginBottom: 12 }}>
            เปิด email → <b>คลิกลิงก์ Reset Password</b> → browser เปิดหน้าว่างพร้อม URL ยาวๆ<br />
            <b>Copy URL ทั้งหมด</b> (จาก address bar) แล้ว paste ลงด้านล่าง + ตั้งรหัสใหม่
          </div>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.txS }}>Paste URL จาก email</label>
          <textarea value={fpUrl} onChange={function(e){ setFpUrl(e.target.value); }} placeholder="https://...#access_token=..." rows={3} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1.5px solid " + C.border, fontSize: 11, fontFamily: "monospace", outline: "none", marginTop: 4, resize: "vertical" }} />
          <label style={{ fontSize: 11, fontWeight: 700, color: C.txS, marginTop: 10, display: "block" }}>รหัสผ่านใหม่ (อย่างน้อย 12 ตัว)</label>
          <input type="password" value={fpNewPw} onChange={function(e){ setFpNewPw(e.target.value); }} placeholder="รหัสใหม่" style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1.5px solid " + C.border, fontSize: 13, fontFamily: ff, outline: "none", marginTop: 4 }} />
          {fpMsg && <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: fpMsg.indexOf("✓") >= 0 ? C.gL : C.rL, color: fpMsg.indexOf("✓") >= 0 ? C.g : C.r }}>{fpMsg}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button onClick={function(){ setFpStep(1); setFpMsg(""); }} style={{ flex: 1, padding: "10px", background: C.bL, border: "none", borderRadius: 8, fontFamily: ff, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>ย้อนกลับ</button>
            <button onClick={async function(){
              setFpMsg("⏳ กำลังตั้งรหัส...");
              var r = await applyPasswordResetFromUrl(fpUrl, fpNewPw);
              if (r && r.error) { setFpMsg("❌ " + (r.error.message || "ตั้งรหัสไม่สำเร็จ")); return; }
              setFpMsg("✓ เปลี่ยนรหัสสำเร็จ!");
              setTimeout(function(){ setFpOpen(false); }, 1500);
            }} style={{ flex: 2, padding: "10px", background: C.g, color: "#fff", border: "none", borderRadius: 8, fontFamily: ff, fontSize: 12, fontWeight: 800, cursor: "pointer" }}>✓ ตั้งรหัสใหม่</button>
          </div>
        </div>}
      </div>
    </div>}
  </React.Fragment>);

  // ═══ Filter tabs by role ═══
  var allowedTabs = TABS.filter(function(t){ return role.tabs.indexOf(t.id) >= 0; });

  return (
    <div style={{ fontFamily: ff, background: C.bg, minHeight: "100vh", color: C.tx }}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Sarabun:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>{
        "*{box-sizing:border-box;margin:0;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}" +
        "::-webkit-scrollbar{width:8px;height:8px}" +
        "::-webkit-scrollbar-thumb{background:" + C.border + ";border-radius:10px}" +
        "::-webkit-scrollbar-thumb:hover{background:" + C.txM + "}" +
        "body{background:" + C.bg + ";color:" + C.tx + ";font-feature-settings:'cv11','ss01','ss03'}" +
        "button{font-family:inherit;letter-spacing:-0.005em}" +
        "input,select,textarea{font-family:inherit;letter-spacing:-0.005em}" +
        "input[type=text]:focus,input[type=password]:focus,input[type=email]:focus,input[type=date]:focus,input[type=number]:focus,textarea:focus,select:focus{outline:none;border-color:" + C.g + "!important}" +
        ".sy-grid-2col > * { border-right: 1px solid " + C.border + " }" +
        ".sy-grid-2col > *:nth-child(2n) { border-right: none }" +
        ".sy-grid-2col > *:nth-last-child(-n+2):nth-child(odd), .sy-grid-2col > *:nth-last-child(1) { border-bottom: none }" +
        ".sy-grid-3col > * { border-right: 1px solid " + C.border + " }" +
        ".sy-grid-3col > *:nth-child(3n) { border-right: none }" +
        ".sy-grid-3col > *:nth-last-child(-n+3) { border-bottom: none }" +
        ".sy-grid-2col > *:hover, .sy-grid-3col > *:hover { background: " + C.bg + " }"
      }</style>

      <header style={{ background: "#fff", borderBottom: "1.5px solid " + C.border, padding: "0 16px", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: "100%", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 52, gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Logo />
            <div style={{ height: 22, width: 1.5, background: C.border }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: C.tx, letterSpacing: "-0.005em" }}>{
              view === "payrollBO" ? "Payroll Backoffice" :
              view === "daily" ? "Daily Status" :
              view === "approvals" ? "Approval Queue" :
              view === "execDashboard" ? "Executive Dashboard" :
              view === "surveyAnalytics" ? (lang === "en" ? "Engagement Survey Analytics" : "วิเคราะห์ผล Engagement Survey") :
              view === "orgChart" ? "Organization Chart" :
              view === "resignations" ? (lang === "en" ? "Resignation Records" : "บันทึกการลาออก") :
              view === "trainingCenter" ? (lang === "en" ? "Training Records Center" : "ศูนย์ประวัติการอบรม") :
              view === "careerFramework" ? (lang === "en" ? "Career Framework" : "Career Framework — กรอบสมรรถนะและเส้นทางอาชีพ") :
              view === "compDash" ? (lang === "en" ? "Compensation & Welfare Dashboard" : "Dashboard เงินเดือนและสวัสดิการ") :
              view === "hrStrategic" ? (lang === "en" ? "HR Strategic Dashboard" : "HR Strategic Dashboard") :
              "Employee Database"
            }</span>
            {/* 💾 Autosave indicator (prominent) */}
            {saveMsg && <span style={{
              padding: "3px 10px",
              borderRadius: 12,
              fontSize: 11,
              fontWeight: 700,
              marginLeft: 4,
              background: saveMsg.indexOf("✓") >= 0 ? C.gL : saveMsg.indexOf("⚠") >= 0 ? C.rL : C.yL,
              color: saveMsg.indexOf("✓") >= 0 ? C.g : saveMsg.indexOf("⚠") >= 0 ? C.r : C.o,
              border: "1px solid " + (saveMsg.indexOf("✓") >= 0 ? C.g + "40" : saveMsg.indexOf("⚠") >= 0 ? C.r + "40" : C.o + "40"),
            }}>{saveMsg}</span>}
            <button onClick={async function(){
              setSaveMsg("⏳ กำลังบันทึกทันที...");
              var r = await saveData({ emps: emps, hist: hist });
              if (r.cloud === "ok") setSaveMsg("✓ บันทึก Cloud (" + (r.saved||0) + " คน)");
              else if (r.cloud === "fail") setSaveMsg("⚠ Cloud fail — local ✓");
              else if (r.local) setSaveMsg("✓ Local saved");
              else setSaveMsg("⚠ เซฟไม่สำเร็จ");
              setTimeout(function(){ setSaveMsg(""); }, 3000);
            }} title="บันทึกทันที (Ctrl+S)" style={{ background: "none", border: "1px solid " + C.border, borderRadius: 6, padding: "3px 8px", fontSize: 11, fontWeight: 700, cursor: "pointer", color: C.g, fontFamily: ff }}>💾 Save</button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* View Toggles */}
            <div style={{ display: "flex", gap: 2, background: C.bL, padding: 3, borderRadius: 7 }}>
              {(function(){
                var canSeeResignations = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr" || effectiveRoleKey === "hrStaff");
                var tabs = [
                  { k: "main", l: t.employees },
                  { k: "execDashboard", l: t.dashboard, visible: (role.canViewSalary || role.canApprove) },
                  { k: "surveyAnalytics", l: lang === "en" ? "📊 Survey" : "📊 Survey", visible: canSeeSurvey },
                  { k: "resignations", l: lang === "en" ? "📉 Resignations" : "📉 ลาออก", visible: canSeeResignations },
                  { k: "trainingCenter", l: lang === "en" ? "📚 Training" : "📚 อบรม", visible: canSeeResignations },
                  { k: "careerFramework", l: lang === "en" ? "🎯 Career" : "🎯 Career", visible: (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr") },
                  { k: "compDash", l: lang === "en" ? "💰 Comp & Welfare" : "💰 เงินเดือน+สวัสดิการ", visible: (role.canViewSalary && (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr" || effectiveRoleKey === "faMgr")) },
                  { k: "hrStrategic", l: lang === "en" ? "📋 HR Strategic" : "📋 HR Strategic", visible: (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr") },
                  { k: "orgChart", l: t.orgChart, visible: true },
                  { k: "daily", l: t.daily, visible: true },
                ];
                var approvers = (role.canApprove || currentUser.role === "hrMgr" || currentUser.role === "hrStaff" || currentUser.role === "admin");
                var pendingCount = 0;
                emps.forEach(function(e){ pendingCount += (e.pendingChanges || []).filter(function(pc){return pc.st==="pending";}).length; });
                if (approvers) tabs.push({ k: "approvals", l: t.approvals, badge: pendingCount });
                if (role.canPayroll) tabs.push({ k: "payrollBO", l: t.payroll });
                return tabs.filter(function(t){ return t.visible !== false; }).map(function(t){
                  var active = view === t.k;
                  return (<button key={t.k} onClick={function(){ setView(t.k); }} style={{
                    padding: "5px 12px", borderRadius: 5, border: "none", cursor: "pointer",
                    fontFamily: ff, fontSize: 11.5, fontWeight: 500,
                    background: active ? C.card : "transparent",
                    color: active ? C.tx : C.txS,
                    boxShadow: active ? "0 1px 2px rgba(17,24,39,0.08)" : "none",
                    letterSpacing: "-0.005em",
                    position: "relative",
                  }}>{t.l}{t.badge > 0 && <span style={{ marginLeft: 5, background: C.r, color: "#fff", borderRadius: 8, fontSize: 9, padding: "1px 5px", fontWeight: 500 }}>{t.badge}</span>}</button>);
                });
              })()}
            </div>
            {saveMsg && <Tag color={saveMsg.includes("✓") ? C.g : C.o} bg={saveMsg.includes("✓") ? C.gL : C.oL}>{saveMsg}</Tag>}
            <Tag color={C.g} bg={C.gL}>👥 {emps.length}</Tag>
            {/* User Info + Role Switcher */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", background: role.color + "12", borderRadius: 8, border: "1.5px solid " + role.color + "40" }}>
              <span style={{ fontSize: 16 }}>{role.icon}</span>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: role.color, lineHeight: 1.2 }}>{currentUser.name}</div>
                {/* Role dropdown if user has multiple roles */}
                {currentUser.availableRoles && currentUser.availableRoles.length > 1 ? (
                  <select value={currentUser.role} onChange={async function(ev){
                    var newRole = ev.target.value;
                    if (newRole === currentUser.role) return;
                    if (SUPABASE_ACTIVE && currentUser.userId) {
                      var r = await switchActiveRole(currentUser.userId, newRole);
                      if (r && r.error) { alert("เปลี่ยน role ไม่สำเร็จ: " + (r.error.message || r.error)); return; }
                    }
                    setCurrentUser(Object.assign({}, currentUser, { role: newRole }));
                    var nr = ROLES[newRole] || ROLES.employee;
                    if (nr.tabs && nr.tabs.length > 0 && nr.tabs.indexOf(tab) < 0) setTab(nr.tabs[0]);
                  }} style={{
                    border: "none", background: "transparent", color: C.txM,
                    fontSize: 9, fontFamily: ff, outline: "none", cursor: "pointer", padding: 0, lineHeight: 1,
                  }}>
                    {currentUser.availableRoles.map(function(rn){
                      var rr = ROLES[rn];
                      return <option key={rn} value={rn}>{rr ? (rr.icon + " " + rr.name) : rn}</option>;
                    })}
                  </select>
                ) : (
                  <div style={{ fontSize: 9, color: C.txM, lineHeight: 1 }}>{role.name}</div>
                )}
              </div>
              {/* Bulk Actions Hub */}
              {(realRole.canEdit) && <button onClick={function(){ setBulk({ open: true, action: null, form: {}, selected: [], search: "", filterDept: "", filterCo: "" }); }} title={lang === "en" ? "Bulk Actions" : "ทำรวมหลายคน"} style={{
                background: C.gL, border: "1px solid " + C.g + "33", cursor: "pointer",
                color: C.g, fontSize: 11, fontWeight: 700, padding: "4px 10px",
                borderRadius: 5, fontFamily: ff, marginLeft: 4,
              }}>🪄 {lang === "en" ? "Bulk" : "Bulk"}</button>}
              {/* Demo Preview Mode — admin/hrMgr only */}
              {canPreview && (<select value={previewRole || ""} onChange={function(e){ applyPreviewRole(e.target.value || null); }} title={lang === "en" ? "Preview as another role (Demo)" : "Preview เป็น role อื่น (Demo)"} style={{
                background: previewRole ? "#FFF8E1" : C.bL,
                border: "1px solid " + (previewRole ? "#D4761A" : C.border),
                color: previewRole ? "#A47917" : C.tx,
                fontSize: 10.5, fontWeight: 700, padding: "4px 8px",
                borderRadius: 5, fontFamily: ff, marginLeft: 4, cursor: "pointer", outline: "none",
              }}>
                <option value="">👁 {lang === "en" ? "Preview as..." : "Preview as..."}</option>
                <option value="employee">👤 Employee</option>
                <option value="supervisor">👮 Supervisor</option>
                <option value="deptMgr">🏢 Dept Manager</option>
                <option value="ceo">👑 CEO/C-Level</option>
                <option value="hrStaff">📋 HR Staff</option>
                <option value="hrMgr">👔 HR Manager</option>
                <option value="faMgr">💰 F&A Manager</option>
                <option value="auditor">🔎 Auditor</option>
              </select>)}
              {/* Language toggle TH/EN */}
              <button onClick={function(){ flipLang(lang === "en" ? "th" : "en"); }} title={lang === "en" ? "Switch to Thai" : "เปลี่ยนเป็นอังกฤษ"} style={{
                background: C.bL, border: "1px solid " + C.border, cursor: "pointer",
                color: C.tx, fontSize: 10, fontWeight: 700, padding: "4px 8px",
                borderRadius: 5, fontFamily: ff, marginLeft: 4,
              }}>{lang === "en" ? "🇬🇧 EN" : "🇹🇭 TH"}</button>
              {SUPABASE_ACTIVE && <button onClick={function(){ setCpOpen(true); setCpOld(""); setCpNew(""); setCpConfirm(""); setCpMsg(""); }} title={lang === "en" ? "Change password" : "เปลี่ยนรหัสผ่าน"} style={{ background: "none", border: "none", cursor: "pointer", color: C.b, fontSize: 14, padding: "0 4px" }}>🔑</button>}
              <button onClick={function(){ if (confirm(lang === "en" ? "Sign out?" : "ออกจากระบบ?")) { authLogout(); setCurrentUser(null); setLgUn(""); setLgPw(""); setView("main"); } }} title={lang === "en" ? "Sign out" : "ออกจากระบบ"} style={{ background: "none", border: "none", cursor: "pointer", color: C.r, fontSize: 14, padding: "0 4px" }}>🚪</button>
            </div>
          </div>
        </div>
      </header>

      {/* ═══ PREVIEW MODE BANNER (เมื่อ admin/hrMgr ใช้ Preview as...) ═══ */}
      {canPreview && previewRole && (function(){
        var prv = ROLES[previewRole] || ROLES.employee;
        return (<div style={{
          background: "linear-gradient(90deg, #FFF8E1, #FEF3C7)",
          borderBottom: "2px solid #D4761A",
          padding: "8px 20px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          fontFamily: ff, fontSize: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ background: "#D4761A", color: "#fff", padding: "3px 10px", borderRadius: 4, fontSize: 10, fontWeight: 800, letterSpacing: "0.04em" }}>
              👁 {lang === "en" ? "DEMO MODE" : "โหมด Demo"}
            </span>
            <span style={{ color: "#A47917", fontWeight: 600 }}>
              {lang === "en" ? "You are previewing as " : "คุณกำลังดูในมุมของ "}
              <b style={{ color: "#7C5C0C" }}>{prv.icon} {prv.name}</b>
              {" — "}
              <span style={{ fontSize: 11, color: "#A47917" }}>{prv.desc || ""}</span>
            </span>
          </div>
          <button onClick={function(){ applyPreviewRole(null); }} style={{
            background: "#fff", color: "#D4761A",
            border: "1.5px solid #D4761A", borderRadius: 5,
            padding: "4px 12px", fontFamily: ff, fontSize: 11, fontWeight: 700, cursor: "pointer",
          }}>✕ {lang === "en" ? "Exit Demo" : "ออกจาก Demo"}</button>
        </div>);
      })()}

      {/* ═══ DAILY STATUS VIEW (everyone) ═══ */}
      {view === "daily" && <TDailyStatus />}

      {/* ═══ APPROVALS VIEW (HR only) ═══ */}
      {view === "approvals" && (role.canApprove || currentUser.role === "hrMgr" || currentUser.role === "hrStaff" || currentUser.role === "admin") && <TApprovals />}

      {/* ═══ PAYROLL BACKOFFICE VIEW ═══ */}
      {view === "payrollBO" && role.canPayroll && <TPayrollBO />}

      {/* ═══ COMPANY SURVEYS ANALYTICS (Top-level Module) ═══ */}
      {view === "surveyAnalytics" && canSeeSurvey && (function(){
        // ── Read from companySurveys (top-level module) ──
        if (companySurveys.length === 0) {
          return (<div style={{ maxWidth: 1200, margin: "40px auto", padding: 30, textAlign: "center", background: "#fff", borderRadius: 10, border: "1px solid " + C.border }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.tx, marginBottom: 6 }}>{lang === "en" ? "No Company Surveys yet" : "ยังไม่มี Company Survey"}</div>
            <div style={{ fontSize: 13, color: C.txS, lineHeight: 1.6 }}>{lang === "en" ? "Import surveys via 📊 Import Survey button to start tracking organizational engagement." : "Import แบบสำรวจผ่านปุ่ม 📊 Import Survey เพื่อเริ่มติดตามภาพรวมองค์กร"}</div>
          </div>);
        }

        // Pick selected campaign or first
        var campaign = selectedCompanySurvey ? companySurveys.find(function(c){ return c.id === selectedCompanySurvey; }) : companySurveys[0];
        if (!campaign) campaign = companySurveys[0];
        var allFb = campaign.feedback || [];

        function getGrade(p) {
          if (p >= 90) return { th: "ยอดเยี่ยม", en: "Outstanding", color: "#1D6B35", emoji: "🌟" };
          if (p >= 80) return { th: "เก่งมาก", en: "Excellent", color: "#6BC46B", emoji: "💪" };
          if (p >= 70) return { th: "พัฒนาได้อีก", en: "Growing", color: "#F5B01E", emoji: "🌱" };
          if (p >= 60) return { th: "ต้องพัฒนาต่อ", en: "Build Up", color: "#C0392B", emoji: "🚀" };
          return { th: "เริ่มต้นพัฒนา", en: "Starting Up", color: "#7F1D1D", emoji: "🌿" };
        }

        // ── Overall metrics ──
        var totalSum = 0; var totalScores = 0;
        allFb.forEach(function(fb){ fb.scores.forEach(function(s){ totalSum += s; totalScores++; }); });
        var overallAvg = totalScores ? totalSum / totalScores : 0;
        var overallPct = overallAvg * 10;
        var overallGrade = getGrade(overallPct);

        // ── eNPS calculation ──
        // For each respondent: avg of their scores → categorize
        var promoters = 0, passives = 0, detractors = 0;
        allFb.forEach(function(fb){
          var pct = (fb.sum / (fb.scores.length * 10)) * 100;
          if (pct >= 80) promoters++;
          else if (pct >= 60) passives++;
          else detractors++;
        });
        var totalResp = allFb.length;
        var pP = totalResp ? (promoters/totalResp*100) : 0;
        var pPa = totalResp ? (passives/totalResp*100) : 0;
        var pD = totalResp ? (detractors/totalResp*100) : 0;
        var enps = Math.round(pP - pD);

        // ── By Department ──
        var byDept = {};
        allFb.forEach(function(fb){
          var d = fb.dept || fb.empDept || (lang === "en" ? "Unspecified" : "ไม่ระบุ");
          // Strip leading numbers/dots like "11. HR & ADMIN" → "HR & ADMIN"
          d = String(d).replace(/^\s*\d+\.\s*/, "").trim();
          if (!byDept[d]) byDept[d] = { fb: [], sum: 0, count: 0 };
          fb.scores.forEach(function(s){ byDept[d].sum += s; byDept[d].count++; });
          byDept[d].fb.push(fb);
        });
        var deptList = Object.keys(byDept).map(function(d){
          var avg = byDept[d].count ? byDept[d].sum / byDept[d].count : 0;
          return { dept: d, avg: avg, pct: avg * 10, count: byDept[d].fb.length, fb: byDept[d].fb };
        }).sort(function(a,b){ return b.pct - a.pct; });

        // ── By Years (Generation) ──
        var byYears = {};
        allFb.forEach(function(fb){
          var y = (fb.years || (lang === "en" ? "Unspecified" : "ไม่ระบุ")).trim();
          if (!byYears[y]) byYears[y] = { fb: [], sum: 0, count: 0 };
          fb.scores.forEach(function(s){ byYears[y].sum += s; byYears[y].count++; });
          byYears[y].fb.push(fb);
        });
        // Sort by predefined order
        var yearOrder = ["0-1 ปี", "1-3 ปี", "3-7 ปี", "7 ปีขึ้นไป", "Unspecified", "ไม่ระบุ"];
        var yearList = Object.keys(byYears).map(function(y){
          var avg = byYears[y].count ? byYears[y].sum / byYears[y].count : 0;
          var label = y;
          var genName = "";
          if (y.indexOf("0-1") >= 0) genName = lang === "en" ? "Newbies" : "พนักงานใหม่";
          else if (y.indexOf("1-3") >= 0) genName = lang === "en" ? "Growing" : "กำลังโต";
          else if (y.indexOf("3-7") >= 0) genName = lang === "en" ? "Established" : "เก๋าแล้ว";
          else if (y.indexOf("7") >= 0) genName = lang === "en" ? "Veterans" : "Loyalists";
          return { years: y, label: label, genName: genName, avg: avg, pct: avg * 10, count: byYears[y].fb.length };
        }).sort(function(a,b){
          var ai = yearOrder.indexOf(a.years); var bi = yearOrder.indexOf(b.years);
          if (ai === -1) ai = 999; if (bi === -1) bi = 999;
          return ai - bi;
        });

        // ── Question-level analysis ──
        // Use first emp's questionMeta as reference
        var refQuestions = campaign.questions || [];
        var refMeta = campaign.questionMeta || [];
        var qN = refQuestions.length;
        // Critical question keywords (high importance for retention)
        var criticalKeywords = /พึงพอใจโดยรวม|อยากทำงาน|ภูมิใจ|ความขัดแย้ง|เป็นธรรม|โปร่งใส|วิสัยทัศน์|ผู้บริหาร|ปรับปรุงแก้ไข|overall|proud|stay|fair|transparent/i;
        var qStats = [];
        for (var qi = 0; qi < qN; qi++) {
          var sumQ = 0; var cntQ = 0;
          allFb.forEach(function(fb){ if (fb.scores[qi] !== undefined) { sumQ += fb.scores[qi]; cntQ++; } });
          var avgQ = cntQ ? sumQ / cntQ : 0;
          var label = refQuestions[qi] || ("Q" + (qi+1));
          var shortLabel = String(label).slice(0, 80);
          var isCritical = criticalKeywords.test(label);
          qStats.push({ qi: qi, label: label, shortLabel: shortLabel, avg: avgQ, pct: avgQ*10, isCritical: isCritical });
        }
        // Tier classification
        var sortedAsc = qStats.slice().sort(function(a,b){ return a.pct - b.pct; });
        var urgent = sortedAsc.filter(function(q){ return q.pct < 70 && q.isCritical; });
        var shouldImprove = sortedAsc.filter(function(q){ return q.pct < 70 && !q.isCritical; });
        var monitor = sortedAsc.filter(function(q){ return q.pct >= 70 && q.pct < 80; });
        var strengths = qStats.slice().sort(function(a,b){ return b.pct - a.pct; }).filter(function(q){ return q.pct >= 80; });

        // Comments themes (extract all suggestions)
        var allComments = [];
        allFb.forEach(function(fb){ if (fb.suggestion && String(fb.suggestion).trim() && String(fb.suggestion).trim() !== "-") allComments.push({ text: fb.suggestion, dept: fb.dept || fb.empDept, years: fb.years }); });

        // AI-style recommendations
        var insights = [];
        if (overallPct >= 85) insights.push({ icon: "🎉", color: "#1D6B35", text: lang === "en" ? "Excellent engagement! Maintain momentum with strengths." : "Engagement สูงเยี่ยม! รักษามาตรฐานนี้ไว้" });
        else if (overallPct >= 75) insights.push({ icon: "👍", color: "#6BC46B", text: lang === "en" ? "Good engagement, but room to grow." : "Engagement อยู่ในเกณฑ์ดี — มีพื้นที่พัฒนาต่อ" });
        else if (overallPct >= 65) insights.push({ icon: "⚠️", color: "#F5B01E", text: lang === "en" ? "Engagement at risk — focus on bottom areas." : "Engagement ระดับเสี่ยง — ต้องเน้นจุดที่คะแนนต่ำ" });
        else insights.push({ icon: "🚨", color: "#C0392B", text: lang === "en" ? "Critical: Engagement is low — immediate action needed." : "เร่งด่วน! Engagement ต่ำ — ต้อง action ทันที" });
        if (urgent.length > 0) insights.push({ icon: "🎯", color: "#C0392B", text: lang === "en" ? "Top priority: " : "เน้นเร่งด่วน: " + urgent.length + (lang === "en" ? " critical items below 70%" : " ข้อสำคัญที่คะแนนต่ำกว่า 70%") });
        var lowestDept = deptList[deptList.length-1];
        var highestDept = deptList[0];
        if (deptList.length >= 2 && lowestDept && highestDept && (highestDept.pct - lowestDept.pct) > 15) {
          insights.push({ icon: "🏢", color: "#1976D2", text: lang === "en" ? ("Department gap: " + highestDept.dept + " (" + Math.round(highestDept.pct) + "%) vs " + lowestDept.dept + " (" + Math.round(lowestDept.pct) + "%) — investigate why.") : ("ช่องว่างระหว่างแผนก: " + highestDept.dept + " (" + Math.round(highestDept.pct) + "%) เทียบ " + lowestDept.dept + " (" + Math.round(lowestDept.pct) + "%) — ควรหาสาเหตุ") });
        }
        var newbies = yearList.find(function(y){ return y.years.indexOf("0-1") >= 0; });
        var veterans = yearList.find(function(y){ return y.years.indexOf("7") >= 0; });
        if (newbies && veterans && Math.abs(newbies.pct - veterans.pct) > 10) {
          insights.push({ icon: "👥", color: "#7B3FA0", text: lang === "en" ? "Generation gap detected between newbies and veterans" : "พบช่องว่างระหว่าง พนักงานใหม่ กับ พนักงานเก่า" });
        }
        if (detractors / totalResp > 0.2) {
          insights.push({ icon: "🚪", color: "#C0392B", text: (lang === "en" ? "Retention risk: " : "ความเสี่ยงรักษาคน: ") + detractors + (lang === "en" ? " employees may consider leaving (eNPS detractors)." : " คนอาจคิดจะออก (Detractors)") });
        }

        return (<div style={{ maxWidth: "100%", margin: "0 auto", padding: "20px 24px 60px" }}>
          {/* Campaign Selector */}
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              📋 {lang === "en" ? "Campaign" : "แคมเปญ"}:
            </span>
            <select value={campaign.id} onChange={function(e){ setSelectedCompanySurvey(e.target.value); }} style={{
              padding: "7px 12px", borderRadius: 7, border: "1.5px solid " + C.border,
              fontFamily: ff, fontSize: 13, fontWeight: 600, color: C.tx, outline: "none",
              cursor: "pointer", background: "#fff", minWidth: 350,
            }}>
              {companySurveys.map(function(c){
                return <option key={c.id} value={c.id}>{c.name} {c.cycle ? "· " + c.cycle : ""} · {c.respondents} {lang === "en" ? "respondents" : "ผู้ตอบ"}</option>;
              })}
            </select>
            <span style={{ fontSize: 11, color: C.txS }}>
              {lang === "en" ? "Imported: " : "Import เมื่อ: "}{(campaign.importedAt || "").slice(0, 10)}
            </span>
            <button onClick={function(){
              if (!confirm((lang === "en" ? "Delete campaign \"" : "ลบแคมเปญ \"") + campaign.name + "\"?")) return;
              setCompanySurveys(function(prev){ return prev.filter(function(c){ return c.id !== campaign.id; }); });
              setSelectedCompanySurvey(null);
            }} title={lang === "en" ? "Delete this campaign" : "ลบแคมเปญนี้"} style={{
              padding: "6px 12px", background: "#fff", color: C.r,
              border: "1px solid " + C.r + "55", borderRadius: 6,
              fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer", marginLeft: "auto",
            }}>🗑 {lang === "en" ? "Delete" : "ลบ"}</button>
            <button onClick={function(){
              // Export campaign to Excel
              var rows = [];
              var hdr = ["Assessor", "Years", "Dept"];
              var qN = (campaign.scoreCols || []).length;
              for (var i = 1; i <= qN; i++) {
                var meta = campaign.questionMeta && campaign.questionMeta[i-1];
                hdr.push(meta && meta.label ? (i + ". " + meta.label) : "Q" + i);
              }
              hdr.push("Total"); hdr.push("Satisfaction %"); hdr.push("Comments");
              rows.push(hdr);
              campaign.feedback.forEach(function(fb){
                var r = [fb.assessor || "", fb.years || "", fb.dept || ""];
                fb.scores.forEach(function(s){ r.push(s); });
                r.push(fb.sum); r.push(fb.pct + "%"); r.push(fb.suggestion || "");
                rows.push(r);
              });
              var ws = XLSX.utils.aoa_to_sheet(rows);
              var wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, "Survey");
              XLSX.writeFile(wb, (campaign.name || "survey").replace(/[^a-zA-Z0-9ก-๛_-]+/g, "_") + ".xlsx");
            }} style={{
              padding: "6px 12px", background: "#1976D2", color: "#fff",
              border: "none", borderRadius: 6,
              fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer",
            }}>📊 {lang === "en" ? "Export Excel" : "Export Excel"}</button>
          </div>

          {/* Header KPIs */}
          <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 1fr", gap: 12, marginBottom: 18 }}>
            {/* Overall Engagement */}
            <div style={{ padding: "18px 22px", background: "linear-gradient(135deg, " + overallGrade.color + "20, #fff)", borderRadius: 12, border: "1.5px solid " + overallGrade.color + "40", display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ position: "relative", width: 100, height: 100, flexShrink: 0 }}>
                <svg width="100" height="100" viewBox="0 0 100 100">
                  <circle cx={50} cy={50} r={42} fill="none" stroke="#E5E7EB" strokeWidth={9} />
                  <circle cx={50} cy={50} r={42} fill="none"
                    stroke={overallGrade.color} strokeWidth={9}
                    strokeDasharray={(2 * Math.PI * 42) + ""}
                    strokeDashoffset={(2 * Math.PI * 42 * (1 - overallPct/100)) + ""}
                    strokeLinecap="round" transform="rotate(-90 50 50)"
                    style={{ transition: "stroke-dashoffset 1s" }}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: overallGrade.color, lineHeight: 1 }}>{Math.round(overallPct)}<span style={{ fontSize: 14 }}>%</span></div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 2 }}>{lang === "en" ? "Overall Engagement" : "Engagement รวม"}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: overallGrade.color, lineHeight: 1.1 }}>{overallGrade.emoji} {lang === "en" ? overallGrade.en : overallGrade.th}</div>
                <div style={{ fontSize: 11, color: C.txS, marginTop: 4 }}>{totalResp} {lang === "en" ? "respondents" : "ผู้ตอบ"}</div>
              </div>
            </div>
            {/* eNPS */}
            <div style={{ padding: 14, background: "#fff", borderRadius: 12, border: "1px solid " + C.border }}>
              <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>eNPS Score</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: enps >= 30 ? C.g : enps >= 0 ? C.y : C.r, lineHeight: 1 }}>{enps > 0 ? "+" : ""}{enps}</div>
              <div style={{ fontSize: 10, color: C.txS, marginTop: 4 }}>
                {enps >= 50 ? "🌟 " + (lang === "en" ? "Exceptional" : "ยอดเยี่ยม") : enps >= 30 ? "💪 " + (lang === "en" ? "Strong" : "แข็งแรง") : enps >= 0 ? "🌱 " + (lang === "en" ? "Growing" : "เติบโต") : "🚀 " + (lang === "en" ? "Need work" : "ต้องพัฒนา")}
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 8, fontSize: 9, color: C.txM }}>
                <span>🟢 {Math.round(pP)}%</span>
                <span>🟡 {Math.round(pPa)}%</span>
                <span>🔴 {Math.round(pD)}%</span>
              </div>
            </div>
            {/* Promoters */}
            <div style={{ padding: 14, background: "#1D6B3508", borderRadius: 12, border: "1px solid #1D6B3530" }}>
              <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>🌟 {lang === "en" ? "Promoters (≥80%)" : "Promoters (≥80%)"}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#1D6B35", lineHeight: 1 }}>{promoters}</div>
              <div style={{ fontSize: 11, color: C.txS, marginTop: 4 }}>{Math.round(pP)}% {lang === "en" ? "of respondents" : "ของผู้ตอบ"}</div>
            </div>
            {/* Detractors / Retention Risk */}
            <div style={{ padding: 14, background: "#C0392B08", borderRadius: 12, border: "1px solid #C0392B30" }}>
              <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>🚪 {lang === "en" ? "Retention Risk" : "เสี่ยงลาออก"}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#C0392B", lineHeight: 1 }}>{detractors}</div>
              <div style={{ fontSize: 11, color: C.txS, marginTop: 4 }}>{Math.round(pD)}% · {lang === "en" ? "scored <60%" : "คะแนน <60%"}</div>
            </div>
          </div>

          {/* AI Insights */}
          {insights.length > 0 && (<div style={{ padding: 14, background: "linear-gradient(90deg, #F8FAFC, #F0F9FF)", borderRadius: 10, border: "1px solid " + C.border, marginBottom: 18 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.06em", textTransform: "uppercase" }}>💡 {lang === "en" ? "Executive Insights" : "Insight สำหรับผู้บริหาร"}</div>
            <div style={{ display: "grid", gap: 6 }}>
              {insights.map(function(it, i){
                return (<div key={i} style={{ padding: "8px 12px", background: "#fff", borderLeft: "3px solid " + it.color, borderRadius: 5, fontSize: 12, color: C.tx, lineHeight: 1.5 }}>
                  <span style={{ marginRight: 6, fontSize: 14 }}>{it.icon}</span>{it.text}
                </div>);
              })}
            </div>
          </div>)}

          {/* Action Priority Tiers */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
            <div style={{ padding: 14, background: "#fff", borderRadius: 10, border: "1.5px solid #C0392B40" }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#C0392B", marginBottom: 4 }}>🚨 {lang === "en" ? "URGENT — Critical & Low Score" : "เร่งด่วน — ข้อสำคัญที่คะแนนต่ำ"}</div>
              <div style={{ fontSize: 10, color: C.txM, marginBottom: 8 }}>{lang === "en" ? "Items related to retention/satisfaction with score <70%" : "ข้อที่เกี่ยวกับ retention/ความพึงพอใจ + คะแนน <70%"}</div>
              {urgent.length === 0 ? (<div style={{ padding: 14, background: C.gL, borderRadius: 6, fontSize: 11, color: C.g, fontWeight: 600, textAlign: "center" }}>✓ {lang === "en" ? "No urgent items — great!" : "ไม่มีรายการเร่งด่วน — ดีมาก!"}</div>) : urgent.map(function(q, i){
                return (<div key={i} style={{ padding: "8px 10px", background: "#C0392B10", borderRadius: 5, marginBottom: 4, borderLeft: "3px solid #C0392B" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: C.tx, flex: 1, lineHeight: 1.4 }}>{q.shortLabel}</span>
                    <span style={{ background: "#C0392B", color: "#fff", padding: "2px 7px", borderRadius: 3, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{Math.round(q.pct)}%</span>
                  </div>
                </div>);
              })}
            </div>
            <div style={{ padding: 14, background: "#fff", borderRadius: 10, border: "1.5px solid #F5B01E40" }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#A47917", marginBottom: 4 }}>⚠ {lang === "en" ? "SHOULD IMPROVE — Below 70%" : "ควรพัฒนา — คะแนน <70%"}</div>
              <div style={{ fontSize: 10, color: C.txM, marginBottom: 8 }}>{lang === "en" ? "Other items below 70% (not critical)" : "ข้ออื่น ๆ ที่คะแนนต่ำกว่า 70% (ไม่ critical)"}</div>
              {shouldImprove.length === 0 ? (<div style={{ padding: 14, background: C.gL, borderRadius: 6, fontSize: 11, color: C.g, fontWeight: 600, textAlign: "center" }}>✓ {lang === "en" ? "All non-critical items above 70%" : "ข้อทั่วไปทั้งหมดสูงกว่า 70%"}</div>) : shouldImprove.slice(0, 8).map(function(q, i){
                return (<div key={i} style={{ padding: "8px 10px", background: "#F5B01E15", borderRadius: 5, marginBottom: 4, borderLeft: "3px solid #F5B01E" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: C.tx, flex: 1, lineHeight: 1.4 }}>{q.shortLabel}</span>
                    <span style={{ background: "#F5B01E", color: "#fff", padding: "2px 7px", borderRadius: 3, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{Math.round(q.pct)}%</span>
                  </div>
                </div>);
              })}
            </div>
          </div>

          {/* Strengths */}
          <div style={{ padding: 14, background: "#fff", borderRadius: 10, border: "1.5px solid #1D6B3540", marginBottom: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#1D6B35", marginBottom: 4 }}>💪 {lang === "en" ? "STRENGTHS to Maintain (≥80%)" : "จุดแข็งที่ควรรักษา (≥80%)"}</div>
            <div style={{ fontSize: 10, color: C.txM, marginBottom: 8 }}>{lang === "en" ? "These are the things employees love — don't lose them!" : "สิ่งที่พนักงานรักในบริษัท — รักษาไว้!"}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {strengths.length === 0 ? (<div style={{ padding: 14, background: C.bL, borderRadius: 6, fontSize: 11, color: C.txM, textAlign: "center", gridColumn: "1 / -1" }}>{lang === "en" ? "No items above 80% yet — keep working!" : "ยังไม่มีข้อที่คะแนนสูงกว่า 80%"}</div>) : strengths.slice(0, 8).map(function(q, i){
                return (<div key={i} style={{ padding: "8px 10px", background: "#1D6B3510", borderRadius: 5, borderLeft: "3px solid #1D6B35" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: C.tx, flex: 1, lineHeight: 1.4 }}>{q.shortLabel}</span>
                    <span style={{ background: "#1D6B35", color: "#fff", padding: "2px 7px", borderRadius: 3, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{Math.round(q.pct)}%</span>
                  </div>
                </div>);
              })}
            </div>
          </div>

          {/* Department + Generation breakdown */}
          <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 12, marginBottom: 18 }}>
            <div style={{ padding: 14, background: "#fff", borderRadius: 10, border: "1px solid " + C.border }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.tx, marginBottom: 10 }}>🏢 {lang === "en" ? "Engagement by Department" : "Engagement แยกตามแผนก"}</div>
              <div style={{ display: "grid", gap: 6 }}>
                {deptList.map(function(d, i){
                  var g = getGrade(d.pct);
                  return (<div key={i} style={{ display: "grid", gridTemplateColumns: "200px 1fr 90px 50px", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i+1}. {d.dept}</span>
                    <div style={{ height: 18, background: "#F3F4F6", borderRadius: 3, overflow: "hidden", position: "relative" }}>
                      <div style={{ height: "100%", width: d.pct + "%", background: g.color, transition: "width 0.6s" }} />
                      <div style={{ position: "absolute", left: "70%", top: 0, bottom: 0, width: 1, background: "#fff", opacity: 0.5 }} />
                      <div style={{ position: "absolute", left: "80%", top: 0, bottom: 0, width: 1, background: "#fff", opacity: 0.5 }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: g.color, whiteSpace: "nowrap" }}>{Math.round(d.pct)}% · {g.emoji}</span>
                    <span style={{ fontSize: 10, color: C.txM, textAlign: "right" }}>{d.count} {lang === "en" ? "ppl" : "คน"}</span>
                  </div>);
                })}
              </div>
            </div>
            <div style={{ padding: 14, background: "#fff", borderRadius: 10, border: "1px solid " + C.border }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.tx, marginBottom: 10 }}>👥 {lang === "en" ? "By Tenure (Generation)" : "แยกตามอายุงาน (Generation)"}</div>
              <div style={{ display: "grid", gap: 8 }}>
                {yearList.map(function(y, i){
                  var g = getGrade(y.pct);
                  return (<div key={i} style={{ padding: 8, background: "#FAFAF7", borderRadius: 6, border: "1px solid " + C.border }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: C.tx }}>{y.years}</span>
                      <span style={{ fontSize: 10, color: C.txM }}>{y.count} {lang === "en" ? "ppl" : "คน"}</span>
                    </div>
                    {y.genName && <div style={{ fontSize: 9, color: g.color, fontWeight: 600, marginBottom: 4, fontStyle: "italic" }}>"{y.genName}"</div>}
                    <div style={{ height: 14, background: "#F3F4F6", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: y.pct + "%", background: g.color, transition: "width 0.6s" }} />
                    </div>
                    <div style={{ fontSize: 10, color: g.color, fontWeight: 700, marginTop: 2 }}>{Math.round(y.pct)}% · {g.emoji} {lang === "en" ? g.en : g.th}</div>
                  </div>);
                })}
              </div>
            </div>
          </div>

          {/* ═══ VOICE & THEMES HUB (Minimal · 5 pillars · Admin-only assessor) ═══ */}
          {(function(){
            var canSeeAssessorVoice = currentUser.role === "admin"; // เฉพาะ Admin เท่านั้น
            // 5 pillars (ป้ายชื่อตามที่ user เลือก — มี short สำหรับ card และ title สำหรับ dropdown)
            var PILLARS = {
              suggestions: {
                id: "suggestions",
                short: lang === "en" ? "Welfare suggestions" : "ข้อเสนอแนะ",
                title: lang === "en" ? "Welfare & Organization Suggestions" : "ข้อเสนอแนะด้านสวัสดิการและองค์กร",
                emoji: "💡", color: "#3B6D11",
              },
              priority: {
                id: "priority",
                short: lang === "en" ? "Urgent fix" : "ปรับปรุงเร่งด่วน",
                title: lang === "en" ? "Urgent Improvements" : "สิ่งที่ควรปรับปรุงเร่งด่วน",
                emoji: "🎯", color: "#BA7517",
              },
              stay: {
                id: "stay",
                short: lang === "en" ? "Inspiration" : "แรงบันดาลใจ",
                title: lang === "en" ? "Inspiration Factors at Work" : "ปัจจัยที่สร้างแรงบันดาลใจในการทำงาน",
                emoji: "💚", color: "#0F6E56",
              },
              strengths: {
                id: "strengths",
                short: lang === "en" ? "Strengths to team" : "จุดแข็งทีม",
                title: lang === "en" ? "Strengths & Value to Team" : "จุดแข็งและคุณค่าที่ส่งมอบให้ทีม",
                emoji: "💪", color: "#3C3489",
              },
              risk: {
                id: "risk",
                short: lang === "en" ? "Risk to leave" : "ปัจจัยเสี่ยง",
                title: lang === "en" ? "Risk Factors for Leaving" : "ปัจจัยเสี่ยงที่อาจทำให้ออกจากงาน",
                emoji: "🚨", color: "#791F1F",
              },
            };
            // Bucket comments by pillar (using per-column header detection)
            var pillarBuckets = { suggestions: [], priority: [], stay: [], strengths: [], risk: [] };
            allFb.forEach(function(fb){
              if (fb.comments) {
                Object.keys(fb.comments).forEach(function(col){
                  var pillar = detectPillar(col) || "suggestions";
                  if (!pillarBuckets[pillar]) pillarBuckets[pillar] = [];
                  pillarBuckets[pillar].push({
                    text: fb.comments[col],
                    column: col,
                    assessor: fb.assessor || "",
                    dept: (fb.dept || "").replace(/^\s*\d+\.\s*/, "").trim(),
                    years: fb.years,
                    pillar: pillar,
                  });
                });
              } else if (fb.suggestion) {
                pillarBuckets.suggestions.push({
                  text: fb.suggestion, column: "(legacy)",
                  assessor: fb.assessor || "",
                  dept: (fb.dept || "").replace(/^\s*\d+\.\s*/, "").trim(),
                  years: fb.years, pillar: "suggestions",
                });
              }
            });
            // For each pillar, count themes
            function buildThemes(comments) {
              var counts = {};
              comments.forEach(function(c){
                var hits = extractThemes(c.text);
                hits.forEach(function(h){ counts[h] = (counts[h] || 0) + 1; });
              });
              return Object.keys(counts).map(function(id){
                return { id: id, count: counts[id], theme: getThemeById(id) };
              }).filter(function(x){ return x.theme; }).sort(function(a, b){ return b.count - a.count; });
            }
            var pillarThemes = {};
            Object.keys(pillarBuckets).forEach(function(p){ pillarThemes[p] = buildThemes(pillarBuckets[p]); });

            // Generate AI suggestions
            var aiSuggestions = [];
            var topRiskTheme = (pillarThemes.risk || [])[0];
            var topImproveTheme = (pillarThemes.priority || [])[0] || (pillarThemes.suggestions || [])[0];
            var topStayTheme = (pillarThemes.stay || [])[0];
            if (topRiskTheme && topRiskTheme.count >= 5) aiSuggestions.push({ icon: "🚨", text: (lang === "en" ? "Address \"" : "เร่งจัดการเรื่อง \"") + topRiskTheme.theme.label + "\" — " + topRiskTheme.count + (lang === "en" ? " mentions in retention risk" : " คนกล่าวถึงในเหตุผลที่อาจลาออก") });
            if (topImproveTheme && topImproveTheme.count >= 5) aiSuggestions.push({ icon: "💡", text: (lang === "en" ? "Improve \"" : "ปรับปรุงเรื่อง \"") + topImproveTheme.theme.label + "\" — " + topImproveTheme.count + (lang === "en" ? " mentions in suggestions" : " คนกล่าวถึงในข้อเสนอแนะ") });
            if (topStayTheme && topStayTheme.count >= 5) aiSuggestions.push({ icon: "💚", text: (lang === "en" ? "Celebrate \"" : "เฉลิมฉลองและรักษา \"") + topStayTheme.theme.label + "\" — " + topStayTheme.count + (lang === "en" ? " mentions as strength" : " คนชื่นชม") });
            if (pillarBuckets.risk.length > totalResp * 0.15) aiSuggestions.push({ icon: "📊", text: (lang === "en" ? "Retention concern: " : "ความเสี่ยงรักษาคน: ") + pillarBuckets.risk.length + (lang === "en" ? " people shared reasons to leave" : " คนแชร์เหตุผลที่อาจลาออก") });

            // Filter state for raw voices
            var allVoices = [];
            Object.keys(pillarBuckets).forEach(function(p){
              pillarBuckets[p].forEach(function(c){ allVoices.push(c); });
            });
            var filteredVoices = allVoices;
            if (voicesFilter.pillar) filteredVoices = filteredVoices.filter(function(v){ return v.pillar === voicesFilter.pillar; });
            if (voicesFilter.dept) filteredVoices = filteredVoices.filter(function(v){ return v.dept === voicesFilter.dept; });
            if (voicesFilter.years) filteredVoices = filteredVoices.filter(function(v){ return v.years === voicesFilter.years; });
            // Distinct depts/years for filter dropdowns
            var voiceDepts = {}; var voiceYears = {};
            allVoices.forEach(function(v){ if (v.dept) voiceDepts[v.dept] = true; if (v.years) voiceYears[v.years] = true; });

            return (<div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.txM, marginBottom: 10, letterSpacing: "0.06em", textTransform: "uppercase" }}>🎤 {lang === "en" ? "Voice & Themes Hub" : "Voice & Themes Hub — เสียงและประเด็นหลัก"}</div>

              {/* AI Suggestions */}
              {aiSuggestions.length > 0 && (<div style={{ padding: "12px 14px", background: "linear-gradient(90deg, #E6F1FB, #F0F9FF)", borderRadius: 10, border: "1px solid #185FA533", marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#185FA5", marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" }}>🤖 {lang === "en" ? "AI Suggestions — based on themes" : "ข้อเสนอแนะ AI — จากการวิเคราะห์ themes"}</div>
                <div style={{ display: "grid", gap: 5 }}>
                  {aiSuggestions.map(function(s, i){
                    return (<div key={i} style={{ padding: "7px 11px", background: "#fff", borderRadius: 5, fontSize: 12, color: C.tx, lineHeight: 1.5 }}>
                      <span style={{ marginRight: 6, fontSize: 14 }}>{s.icon}</span>{s.text}
                    </div>);
                  })}
                </div>
              </div>)}

              {/* Pillar count summary (compact, minimal — show 'short' label, full 'title' on hover) */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 10 }}>
                {["stay", "strengths", "suggestions", "priority", "risk"].map(function(pid){
                  var p = PILLARS[pid]; var n = (pillarBuckets[pid] || []).length;
                  var isActive = voicesFilter.pillar === pid;
                  return (<button key={pid} onClick={function(){
                    setVoicesFilter(Object.assign({}, voicesFilter, { pillar: isActive ? "" : pid }));
                  }} title={p.title} style={{
                    padding: "8px 10px", background: isActive ? p.color : "#fff",
                    border: "1px solid " + (isActive ? p.color : C.border),
                    borderRadius: 6, cursor: "pointer", fontFamily: ff,
                    color: isActive ? "#fff" : p.color, textAlign: "left",
                    transition: "all 0.15s",
                  }}>
                    <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.85, marginBottom: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.emoji} {p.short}</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{n}</div>
                  </button>);
                })}
              </div>

              {/* Filter Bar — Minimal */}
              <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 10px", background: C.bL, borderRadius: 6, marginBottom: 8, fontSize: 12, flexWrap: "wrap" }}>
                <span style={{ color: C.txS, fontWeight: 600, fontSize: 11 }}>🔽 Filter:</span>
                <select value={voicesFilter.pillar} onChange={function(e){ setVoicesFilter(Object.assign({}, voicesFilter, { pillar: e.target.value })); }} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer", minWidth: 240 }}>
                  <option value="">{lang === "en" ? "All 5 pillars" : "ทุกหัวข้อ (5)"}</option>
                  {["suggestions", "priority", "stay", "strengths", "risk"].map(function(pid){
                    var p = PILLARS[pid];
                    return <option key={pid} value={pid}>{p.emoji} {p.title}</option>;
                  })}
                </select>
                <select value={voicesFilter.dept} onChange={function(e){ setVoicesFilter(Object.assign({}, voicesFilter, { dept: e.target.value })); }} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                  <option value="">{lang === "en" ? "All depts" : "ทุกแผนก"}</option>
                  {Object.keys(voiceDepts).sort().map(function(d){ return <option key={d} value={d}>{d}</option>; })}
                </select>
                <select value={voicesFilter.years} onChange={function(e){ setVoicesFilter(Object.assign({}, voicesFilter, { years: e.target.value })); }} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                  <option value="">{lang === "en" ? "All tenure" : "ทุกอายุงาน"}</option>
                  {Object.keys(voiceYears).map(function(y){ return <option key={y} value={y}>{y}</option>; })}
                </select>
                {(voicesFilter.pillar || voicesFilter.dept || voicesFilter.years) && (<button onClick={function(){ setVoicesFilter({ pillar: "", dept: "", years: "" }); }} style={{ padding: "4px 8px", background: "#fff", color: C.r, border: "1px solid " + C.r + "55", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 600, cursor: "pointer" }}>✕</button>)}
                <span style={{ marginLeft: "auto", fontSize: 11, color: C.txM, fontWeight: 600 }}>{filteredVoices.length} / {allVoices.length}</span>
              </div>

              {/* Top themes bar (compact, only when pillar selected) */}
              {voicesFilter.pillar && pillarThemes[voicesFilter.pillar] && pillarThemes[voicesFilter.pillar].length > 0 && (function(){
                var pthemes = pillarThemes[voicesFilter.pillar].slice(0, 6);
                var pcolor = PILLARS[voicesFilter.pillar].color;
                var maxC = pthemes[0] ? pthemes[0].count : 1;
                return (<div style={{ padding: "8px 12px", background: "#fff", border: "1px solid " + C.border, borderRadius: 6, marginBottom: 8 }}>
                  <div style={{ fontSize: 10, color: C.txM, marginBottom: 6, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>
                    {lang === "en" ? "Top themes in this pillar" : "Themes หลักของ pillar นี้"}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                    {pthemes.map(function(t, i){
                      var pct = (t.count / maxC) * 100;
                      return (<div key={i}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 2 }}>
                          <span style={{ fontWeight: 600, color: C.tx }}>{t.theme.emoji} {t.theme.label.split("·")[0].trim()}</span>
                          <span style={{ fontWeight: 700, color: pcolor }}>{t.count}</span>
                        </div>
                        <div style={{ height: 3, background: "#F3F4F6", borderRadius: 2 }}>
                          <div style={{ height: "100%", width: pct + "%", background: pcolor, borderRadius: 2 }} />
                        </div>
                      </div>);
                    })}
                  </div>
                </div>);
              })()}

              {/* Voices List — Minimal */}
              <div style={{ display: "grid", gap: 5, maxHeight: 420, overflowY: "auto", padding: 2 }}>
                {filteredVoices.length === 0 ? (<div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12, fontStyle: "italic", background: C.bL, borderRadius: 6 }}>{lang === "en" ? "No comments match your filter" : "ไม่มี comments ที่ตรงกับ filter"}</div>) : filteredVoices.slice(0, 100).map(function(v, i){
                  var p = PILLARS[v.pillar] || PILLARS.suggestions;
                  var hitThemes = extractThemes(v.text).slice(0, 3);
                  return (<div key={i} style={{
                    padding: "8px 11px", background: "#fff",
                    border: "1px solid " + C.border, borderLeft: "3px solid " + p.color,
                    borderRadius: "0 5px 5px 0", fontSize: 12, lineHeight: 1.55,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3, fontSize: 10, gap: 8 }}>
                      <span style={{ color: p.color, fontWeight: 700 }} title={p.title}>{p.emoji} {p.short}</span>
                      <span style={{ color: C.txM, textAlign: "right" }}>
                        {canSeeAssessorVoice && v.assessor ? (<span><b style={{ color: C.tx }}>{v.assessor}</b> · </span>) : null}
                        {v.dept || "—"} · {v.years || "—"}
                      </span>
                    </div>
                    <div style={{ color: C.tx, marginBottom: hitThemes.length ? 4 : 0 }}>{v.text}</div>
                    {hitThemes.length > 0 && (<div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                      {hitThemes.map(function(tid){
                        var th = getThemeById(tid);
                        if (!th) return null;
                        return <span key={tid} style={{ padding: "1px 5px", background: th.color + "12", color: th.color, borderRadius: 3, fontSize: 9.5, fontWeight: 600 }}>{th.emoji} {th.label.split("·")[0].trim()}</span>;
                      })}
                    </div>)}
                  </div>);
                })}
                {filteredVoices.length > 100 && <div style={{ padding: 8, textAlign: "center", color: C.txM, fontSize: 11, fontStyle: "italic" }}>... +{filteredVoices.length - 100} {lang === "en" ? "more — refine filter" : "เพิ่มเติม · ใช้ filter"}</div>}
              </div>

              {/* Privacy notice */}
              {!canSeeAssessorVoice && (<div style={{ marginTop: 8, fontSize: 10, color: C.txM, textAlign: "center", fontStyle: "italic" }}>
                🔒 {lang === "en" ? "Assessor names visible to Admin only" : "ชื่อผู้ประเมินแสดงเฉพาะ Admin"}
              </div>)}
            </div>);
          })()}

          {/* ═══ PRIORITY MATRIX — Theme-Based Checklist from Employee Comments ═══ */}
          {(function(){
            var canSeeAssessorPM = (effectiveRoleKey === "admin");
            // ── 1) รวม comments ทุกอันจาก allFb แยกตาม pillar (เก็บ assessor/dept/years ด้วย) ──
            var pBuckets = { suggestions: [], priority: [], stay: [], strengths: [], risk: [] };
            allFb.forEach(function(fb){
              var meta = {
                assessor: fb.assessor || "",
                dept: (fb.dept || "").replace(/^\s*\d+\.\s*/, "").trim(),
                years: fb.years || "",
              };
              if (fb.comments) {
                Object.keys(fb.comments).forEach(function(col){
                  var pillar = detectPillar(col) || "suggestions";
                  if (!pBuckets[pillar]) pBuckets[pillar] = [];
                  pBuckets[pillar].push(Object.assign({ text: fb.comments[col] }, meta));
                });
              } else if (fb.suggestion) {
                pBuckets.suggestions.push(Object.assign({ text: fb.suggestion }, meta));
              }
            });

            // ── 2) แตก comments ทั้งหมดเป็น "voice items" ทีละข้อ ──
            // 1 comment ที่มีหลายข้อ (1. xxx 2. yyy) จะถูกแยกออกเป็น 2 row
            // แต่ละ row เก็บ: text, pillar, assessor, dept, years, themes[]
            var pillarOrder = { priority: 0, risk: 1, suggestions: 2, stay: 3, strengths: 4 };
            var rawVoices = [];
            Object.keys(pBuckets).forEach(function(p){
              pBuckets[p].forEach(function(c, ci){
                var subPoints = splitComment(c.text);
                subPoints.forEach(function(sp, spi){
                  if (!sp || sp.trim().length < 3) return;
                  rawVoices.push({
                    text: sp.trim(),
                    originalText: c.text,
                    pillar: p,
                    assessor: c.assessor || "",
                    dept: c.dept || "",
                    years: c.years || "",
                    themes: extractThemes(sp),
                    isMultiPart: subPoints.length > 1,
                    subIdx: spi + 1, subTotal: subPoints.length,
                  });
                });
              });
            });
            // เรียง: priority → risk → suggestions → stay → strengths
            rawVoices.sort(function(a, b){
              var po = (pillarOrder[a.pillar] || 99) - (pillarOrder[b.pillar] || 99);
              if (po !== 0) return po;
              return (a.assessor || "").localeCompare(b.assessor || "");
            });
            // สร้าง stable id ตาม index
            var qList = rawVoices.map(function(v, idx){
              // Auto-suggest by pillar:
              //   priority/risk → ทำทันที (imp+urg)  เพราะคือเสียงเร่งด่วน/risk
              //   suggestions → วางแผน (imp only)   เพราะคือ improvement ทั่วไป
              //   stay/strengths → ไม่แนะนำ        เพราะคือเสียงเชิงบวก
              var sugImp = (v.pillar === "priority" || v.pillar === "risk" || v.pillar === "suggestions");
              var sugUrg = (v.pillar === "priority" || v.pillar === "risk");
              return Object.assign({}, v, {
                qi: "v_" + idx,
                num: idx + 1,
                short: v.text,
                full: v.originalText !== v.text ? v.originalText : v.text,
                sugImp: sugImp,
                sugUrg: sugUrg,
              });
            });

            // อ่าน user choices สำหรับ campaign นี้
            var camp = campaign.id;
            var choices = (priorityChoices && priorityChoices[camp]) || {};

            // ฟังก์ชัน toggle
            function toggleChoice(qi, key){
              // Default = ทั้ง 2 ช่อง false (ผู้ใช้ต้องเป็นคนเลือกเอง — ไม่ใช้ค่าแนะนำเป็น default อีกต่อไป)
              var prev = choices[qi] || { imp: false, urg: false };
              var next = Object.assign({}, prev);
              next[key] = !next[key];
              setPriorityChoices(function(p){
                var pp = Object.assign({}, p);
                var cc = Object.assign({}, pp[camp] || {});
                cc[qi] = next;
                pp[camp] = cc;
                return pp;
              });
            }
            function applySuggested(){
              setPriorityChoices(function(p){
                var pp = Object.assign({}, p);
                var cc = {};
                qList.forEach(function(q){ cc[q.qi] = { imp: q.sugImp, urg: q.sugUrg }; });
                pp[camp] = cc;
                return pp;
              });
            }
            function resetAll(){
              setPriorityChoices(function(p){
                var pp = Object.assign({}, p);
                pp[camp] = {};
                return pp;
              });
            }

            // resolve = สิ่งที่ user เลือก (default = ไม่เลือก) — ไม่ใช้ suggest เป็น default แล้ว
            function resolve(q){
              var c = choices[q.qi];
              if (c) return c;
              return { imp: false, urg: false };
            }
            // helper หา quadrant ที่ระบบ "แนะนำ" (ใช้แสดงเป็น hint บน row)
            function suggestedBucket(q){
              if (q.sugImp && q.sugUrg) return "do";
              if (q.sugImp) return "schedule";
              if (q.sugUrg) return "delegate";
              return "eliminate";
            }

            // bucket items (เฉพาะที่ user ติ๊กแล้ว — ถ้ายังไม่ติ๊กจะตกอยู่ "ยังไม่จัด")
            var buckets = { do: [], schedule: [], delegate: [], eliminate: [], unset: [] };
            qList.forEach(function(q){
              var r = resolve(q);
              var hasUserChoice = !!choices[q.qi];
              if (!hasUserChoice) { buckets.unset.push(q); return; }
              var b = "eliminate";
              if (r.imp && r.urg) b = "do";
              else if (r.imp && !r.urg) b = "schedule";
              else if (!r.imp && r.urg) b = "delegate";
              buckets[b].push(q);
            });

            // โทนสีแบบ minimal — ใช้ accent บางๆ
            var QC = {
              do:        { title: lang === "en" ? "Do First" : "ทำทันที",      sub: lang === "en" ? "Important · Urgent" : "สำคัญ · เร่งด่วน",      accent: "#A32D2D", n: "1" },
              schedule:  { title: lang === "en" ? "Schedule" : "วางแผนทำ",     sub: lang === "en" ? "Important · Not Urgent" : "สำคัญ · ไม่เร่งด่วน", accent: "#185FA5", n: "2" },
              delegate:  { title: lang === "en" ? "Delegate" : "มอบหมายงาน",   sub: lang === "en" ? "Not Important · Urgent" : "ไม่สำคัญ · เร่งด่วน",  accent: "#7B3FA0", n: "3" },
              eliminate: { title: lang === "en" ? "Eliminate" : "ตัดทิ้ง",      sub: lang === "en" ? "Not Important · Not Urgent" : "ไม่สำคัญ · ไม่เร่งด่วน", accent: "#6B7280", n: "4" },
            };
            var customCount = 0;
            qList.forEach(function(q){ if (choices[q.qi]) customCount++; });

            // Minimal checkbox component
            function Box(active, label, onClick){
              return (<button onClick={onClick} style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                padding: "4px 10px", background: active ? "#111827" : "#fff",
                color: active ? "#fff" : "#6B7280",
                border: "1px solid " + (active ? "#111827" : "#E5E7EB"),
                borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 500,
                cursor: "pointer", transition: "all 0.12s",
              }}>
                <span style={{
                  width: 12, height: 12, borderRadius: 2, display: "inline-flex",
                  alignItems: "center", justifyContent: "center", fontSize: 10,
                  background: active ? "#fff" : "transparent",
                  border: "1px solid " + (active ? "#fff" : "#D1D5DB"),
                  color: active ? "#111827" : "transparent",
                }}>{active ? "✓" : ""}</span>
                {label}
              </button>);
            }

            // Pillar metadata used in row + matrix
            var pillarMeta = {
              suggestions: { emoji: "💡", label: lang === "en" ? "Suggestion" : "ข้อเสนอแนะ", color: "#3B6D11" },
              priority:    { emoji: "🎯", label: lang === "en" ? "Urgent fix" : "ปรับปรุงเร่งด่วน", color: "#BA7517" },
              stay:        { emoji: "💚", label: lang === "en" ? "Inspiration" : "แรงบันดาลใจ", color: "#0F6E56" },
              strengths:   { emoji: "💪", label: lang === "en" ? "Strength" : "จุดแข็ง", color: "#3C3489" },
              risk:        { emoji: "🚨", label: lang === "en" ? "Risk" : "ปัจจัยเสี่ยง", color: "#791F1F" },
            };

            // Apply filters → filteredVoices
            var filteredVoices = qList.filter(function(v){
              if (pmFilter.pillar && v.pillar !== pmFilter.pillar) return false;
              if (pmFilter.dept && v.dept !== pmFilter.dept) return false;
              if (pmFilter.years && v.years !== pmFilter.years) return false;
              if (pmFilter.search) {
                var s = pmFilter.search.toLowerCase();
                if (v.text.toLowerCase().indexOf(s) < 0 && (v.assessor || "").toLowerCase().indexOf(s) < 0) return false;
              }
              return true;
            });
            // Distinct depts/years
            var voiceDeptSet = {}; var voiceYearsSet = {};
            qList.forEach(function(v){ if (v.dept) voiceDeptSet[v.dept] = true; if (v.years) voiceYearsSet[v.years] = true; });

            return (<div style={{ marginTop: 24, marginBottom: 12 }}>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", letterSpacing: "-0.01em" }}>
                    {lang === "en" ? "Priority Matrix" : "Priority Matrix · เลือกจัดลำดับจากเสียงพนักงาน"}
                  </div>
                  <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 2 }}>
                    {lang === "en" ? "Each row = one comment from one person. Tick what's important & urgent — items move into the matrix below." : "แต่ละแถว = 1 เสียงจากพนักงาน 1 คน · ติ๊ก ✓ สำคัญ / เร่งด่วน เพื่อจัดเข้า matrix ด้านล่าง"}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, fontSize: 11 }}>
                  <button onClick={applySuggested} title={lang === "en" ? "Apply suggested ticks for ALL voices (priority+risk → Do First, suggestions → Schedule)" : "Apply ค่าแนะนำให้เสียงทั้งหมด (priority+risk → ทำทันที, suggestions → วางแผน)"} style={{ padding: "5px 12px", background: "#fff", color: "#111827", border: "1px solid #E5E7EB", borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 500, cursor: "pointer" }}>
                    ✨ {lang === "en" ? "Apply suggestion (all)" : "ใช้ค่าแนะนำ (ทั้งหมด)"}
                  </button>
                  {customCount > 0 && <button onClick={resetAll} style={{ padding: "5px 12px", background: "#fff", color: "#9CA3AF", border: "1px solid #E5E7EB", borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 500, cursor: "pointer" }}>
                    {lang === "en" ? "Reset" : "ล้างค่า"}
                  </button>}
                </div>
              </div>

              {/* Filter Bar — minimal */}
              {qList.length > 0 && (<div style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 12px", background: "#FAFAFA", border: "1px solid #E5E7EB", borderRadius: 6, marginBottom: 10, fontSize: 11.5, flexWrap: "wrap" }}>
                <span style={{ color: "#9CA3AF", fontWeight: 600, fontSize: 10.5, letterSpacing: "0.04em", textTransform: "uppercase" }}>{lang === "en" ? "Filter" : "ตัวกรอง"}</span>
                <select value={pmFilter.pillar} onChange={function(e){ setPmFilter(Object.assign({}, pmFilter, { pillar: e.target.value })); }} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid #E5E7EB", fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer", minWidth: 200 }}>
                  <option value="">{lang === "en" ? "All pillars" : "ทุก pillar"}</option>
                  {["priority", "risk", "suggestions", "stay", "strengths"].map(function(pid){
                    var pm = pillarMeta[pid];
                    var n = qList.filter(function(v){ return v.pillar === pid; }).length;
                    return <option key={pid} value={pid}>{pm.emoji} {pm.label} ({n})</option>;
                  })}
                </select>
                <select value={pmFilter.dept} onChange={function(e){ setPmFilter(Object.assign({}, pmFilter, { dept: e.target.value })); }} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid #E5E7EB", fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                  <option value="">{lang === "en" ? "All depts" : "ทุกแผนก"}</option>
                  {Object.keys(voiceDeptSet).sort().map(function(d){ return <option key={d} value={d}>{d}</option>; })}
                </select>
                <select value={pmFilter.years} onChange={function(e){ setPmFilter(Object.assign({}, pmFilter, { years: e.target.value })); }} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid #E5E7EB", fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                  <option value="">{lang === "en" ? "All tenure" : "ทุกอายุงาน"}</option>
                  {Object.keys(voiceYearsSet).map(function(y){ return <option key={y} value={y}>{y}</option>; })}
                </select>
                <input value={pmFilter.search} onChange={function(e){ setPmFilter(Object.assign({}, pmFilter, { search: e.target.value })); }} placeholder={lang === "en" ? "Search text..." : "ค้นหาคำในข้อความ..."} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid #E5E7EB", fontSize: 11, fontFamily: ff, background: "#fff", outline: "none", flex: 1, minWidth: 140 }} />
                {(pmFilter.pillar || pmFilter.dept || pmFilter.years || pmFilter.search) && (
                  <button onClick={function(){ setPmFilter({ pillar: "", dept: "", years: "", search: "" }); }} style={{ padding: "4px 9px", background: "#fff", color: "#A32D2D", border: "1px solid #FECACA", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 600, cursor: "pointer" }}>
                    {lang === "en" ? "Clear" : "ล้าง"}
                  </button>
                )}
                <span style={{ marginLeft: "auto", fontSize: 11, color: "#9CA3AF", fontWeight: 600 }}>{filteredVoices.length} / {qList.length}</span>
              </div>)}

              {/* Voice Checklist */}
              {qList.length === 0 ? (
                <div style={{ padding: "30px 20px", background: "#FAFAFA", border: "1px solid #E5E7EB", borderRadius: 8, textAlign: "center", color: "#9CA3AF", fontSize: 12 }}>
                  {lang === "en" ? "No comments to display." : "ยังไม่มี comments จากพนักงาน"}
                </div>
              ) : filteredVoices.length === 0 ? (
                <div style={{ padding: "20px", background: "#FAFAFA", border: "1px solid #E5E7EB", borderRadius: 8, textAlign: "center", color: "#9CA3AF", fontSize: 12 }}>
                  {lang === "en" ? "No voices match the current filter." : "ไม่มีเสียงที่ตรงกับ filter — ลองเปลี่ยนเงื่อนไข"}
                </div>
              ) : (<div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", marginBottom: 18, maxHeight: 600, overflowY: "auto" }}>
                {filteredVoices.slice(0, 200).map(function(q, idx){
                  var r = resolve(q);
                  var hasUserChoice = !!choices[q.qi];
                  var b = (r.imp && r.urg) ? "do" : (r.imp ? "schedule" : (r.urg ? "delegate" : "eliminate"));
                  var displayBucket = hasUserChoice ? b : suggestedBucket(q);
                  var qc = QC[displayBucket];
                  var pm = pillarMeta[q.pillar] || pillarMeta.suggestions;
                  var sourceLine = canSeeAssessorPM && q.assessor ? q.assessor : "";
                  var deptYear = [q.dept, q.years].filter(function(x){ return x; }).join(" · ");
                  return (<div key={q.qi} style={{
                    padding: "10px 14px", borderBottom: (idx === filteredVoices.length - 1) ? "none" : "1px solid #F3F4F6",
                    display: "grid", gridTemplateColumns: "1fr 175px 95px", gap: 12, alignItems: "flex-start",
                    fontSize: 12, background: hasUserChoice ? "#FAFCFF" : "transparent", borderLeft: "3px solid " + pm.color + (hasUserChoice ? "" : "55"),
                  }}>
                    <div style={{ minWidth: 0 }}>
                      {/* pillar tag + source */}
                      <div style={{ fontSize: 10, color: "#9CA3AF", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
                        <span style={{ color: pm.color, fontWeight: 700 }}>{pm.emoji} {pm.label}</span>
                        {q.isMultiPart && <span style={{ color: "#9CA3AF" }}>· #{q.subIdx}/{q.subTotal}</span>}
                        <span style={{ color: "#D1D5DB" }}>·</span>
                        {sourceLine && <span style={{ color: "#374151", fontWeight: 600 }}>{sourceLine}</span>}
                        {sourceLine && deptYear && <span style={{ color: "#D1D5DB" }}>·</span>}
                        {deptYear && <span>{deptYear}</span>}
                      </div>
                      {/* text */}
                      <div style={{ color: "#111827", lineHeight: 1.55, fontSize: 12.5, wordBreak: "break-word" }} title={q.full}>
                        {q.text}
                      </div>
                      {/* themes (small chips) */}
                      {q.themes && q.themes.length > 0 && (<div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 5 }}>
                        {q.themes.slice(0, 4).map(function(tid){
                          var th = getThemeById(tid);
                          if (!th) return null;
                          return <span key={tid} style={{ padding: "1px 6px", background: th.color + "10", color: th.color, borderRadius: 3, fontSize: 9.5, fontWeight: 600 }}>{th.emoji} {th.label.split("·")[0].trim()}</span>;
                        })}
                      </div>)}
                    </div>
                    {/* checkboxes */}
                    <div style={{ display: "flex", gap: 5, justifyContent: "center", paddingTop: 2 }}>
                      {Box(r.imp, lang === "en" ? "Important" : "สำคัญ", function(){ toggleChoice(q.qi, "imp"); })}
                      {Box(r.urg, lang === "en" ? "Urgent" : "เร่งด่วน", function(){ toggleChoice(q.qi, "urg"); })}
                    </div>
                    {/* quadrant tag */}
                    <div style={{ textAlign: "right", paddingTop: 2 }}>
                      {hasUserChoice ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", background: qc.accent + "15", color: qc.accent, borderRadius: 10, fontSize: 10, fontWeight: 700 }}>
                          <span>{qc.n}</span><span>{qc.title}</span>
                        </span>
                      ) : (
                        <span title={lang === "en" ? "Suggestion only — click checkboxes" : "แค่คำแนะนำ — ติ๊ก ✓ ด้านซ้ายเพื่อ commit"} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", background: "transparent", color: "#9CA3AF", borderRadius: 10, fontSize: 10, fontWeight: 500, border: "1px dashed #E5E7EB" }}>
                          <span style={{ opacity: 0.7 }}>✨</span><span>{qc.title}</span>
                        </span>
                      )}
                    </div>
                  </div>);
                })}
                {filteredVoices.length > 200 && (<div style={{ padding: 10, textAlign: "center", color: "#9CA3AF", fontSize: 11, fontStyle: "italic", borderTop: "1px solid #F3F4F6" }}>
                  ...+ {filteredVoices.length - 200} {lang === "en" ? "more — refine filter to see them" : "เสียงอีกเยอะ · ใช้ filter เพื่อดูเพิ่ม"}
                </div>)}
              </div>)}

              {!canSeeAssessorPM && (<div style={{ marginBottom: 8, fontSize: 10, color: "#9CA3AF", textAlign: "center", fontStyle: "italic" }}>
                🔒 {lang === "en" ? "Names visible to Admin only" : "ชื่อผู้พูดแสดงเฉพาะ Admin เท่านั้น"}
              </div>)}

              {/* Status banner: shows when nothing committed yet */}
              {qList.length > 0 && customCount === 0 && (<div style={{ padding: "10px 14px", background: "#FFFBEB", border: "1px solid #FCD34D", borderRadius: 6, marginBottom: 12, fontSize: 11.5, color: "#92400E", lineHeight: 1.5 }}>
                {lang === "en"
                  ? "💡 Nothing committed yet. The dashed ✨ tags above are suggestions only — tick checkboxes manually, or use \"Apply suggestion\" to accept all at once."
                  : "💡 ยังไม่ได้เลือกอะไรเข้าตาราง — แท็ก ✨ ด้านบนเป็นแค่คำแนะนำของระบบ ให้กดติ๊ก ✓ เองในแต่ละแถว หรือกดปุ่ม \"ใช้ค่าแนะนำ\" เพื่อ apply ทุกข้อพร้อมกัน"}
              </div>)}

              {/* Live 2x2 Matrix */}
              <div style={{ display: "grid", gridTemplateColumns: "20px 1fr 1fr", gridTemplateRows: "auto 1fr 1fr 22px", fontFamily: ff, gap: 0 }}>
                {/* X-axis top labels */}
                <div></div>
                <div style={{ textAlign: "center", fontSize: 10, color: "#9CA3AF", fontWeight: 600, padding: "0 0 8px 0", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  {lang === "en" ? "Not Urgent" : "ไม่เร่งด่วน"}
                </div>
                <div style={{ textAlign: "center", fontSize: 10, color: "#111827", fontWeight: 700, padding: "0 0 8px 0", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  {lang === "en" ? "Urgent" : "เร่งด่วน"}
                </div>

                {/* Row 1 — Important */}
                <div style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", textAlign: "center", fontSize: 10, color: "#111827", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {lang === "en" ? "Important" : "สำคัญ"}
                </div>
                {["schedule", "do"].map(function(bk, i){
                  var qc = QC[bk]; var items = buckets[bk];
                  return (<div key={bk} style={{
                    background: "#fff",
                    border: "1px solid #E5E7EB",
                    borderRadius: i === 0 ? "8px 0 0 0" : "0 8px 0 0",
                    borderRight: i === 0 ? "none" : "1px solid #E5E7EB",
                    borderBottom: "none",
                    padding: 14, minHeight: 170,
                  }}>
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 3 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        <span style={{ fontSize: 18, fontWeight: 700, color: qc.accent, fontVariantNumeric: "tabular-nums" }}>{qc.n}</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>{qc.title}</span>
                      </div>
                      <span style={{ fontSize: 11, color: "#9CA3AF", fontVariantNumeric: "tabular-nums" }}>{items.length}</span>
                    </div>
                    <div style={{ fontSize: 10, color: "#9CA3AF", marginBottom: 11 }}>{qc.sub}</div>
                    {items.length === 0 ? (
                      <div style={{ fontSize: 11, color: "#D1D5DB", fontStyle: "italic", paddingTop: 4 }}>—</div>
                    ) : items.slice(0, 12).map(function(it){
                      var pmIt = pillarMeta[it.pillar] || pillarMeta.suggestions;
                      var src = canSeeAssessorPM && it.assessor ? it.assessor : (it.dept || "—");
                      var snippet = String(it.text || "");
                      if (snippet.length > 80) snippet = snippet.slice(0, 77).trim() + "...";
                      return (<div key={it.qi} title={it.full + (it.assessor ? "\n— " + it.assessor : "")} style={{
                        padding: "6px 0", fontSize: 11, lineHeight: 1.5, color: "#374151",
                        borderTop: "1px solid #F3F4F6",
                      }}>
                        <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                          <span style={{ fontSize: 12, marginTop: 1 }}>{pmIt.emoji}</span>
                          <span style={{ flex: 1, wordBreak: "break-word" }}>{snippet}</span>
                        </div>
                        <div style={{ fontSize: 9.5, color: "#9CA3AF", marginTop: 1, marginLeft: 18 }}>— {src}</div>
                      </div>);
                    })}
                    {items.length > 12 && <div style={{ fontSize: 10, color: "#9CA3AF", fontStyle: "italic", paddingTop: 4, textAlign: "right" }}>+ {items.length - 12} {lang === "en" ? "more" : "เพิ่มเติม"}</div>}
                  </div>);
                })}

                {/* Row 2 — Not Important */}
                <div style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", textAlign: "center", fontSize: 10, color: "#9CA3AF", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {lang === "en" ? "Not Important" : "ไม่สำคัญ"}
                </div>
                {["eliminate", "delegate"].map(function(bk, i){
                  var qc = QC[bk]; var items = buckets[bk];
                  return (<div key={bk} style={{
                    background: "#FAFAFA",
                    border: "1px solid #E5E7EB",
                    borderTop: "none",
                    borderRadius: i === 0 ? "0 0 0 8px" : "0 0 8px 0",
                    borderRight: i === 0 ? "none" : "1px solid #E5E7EB",
                    padding: 14, minHeight: 140,
                  }}>
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 3 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        <span style={{ fontSize: 18, fontWeight: 700, color: qc.accent, fontVariantNumeric: "tabular-nums" }}>{qc.n}</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>{qc.title}</span>
                      </div>
                      <span style={{ fontSize: 11, color: "#9CA3AF", fontVariantNumeric: "tabular-nums" }}>{items.length}</span>
                    </div>
                    <div style={{ fontSize: 10, color: "#9CA3AF", marginBottom: 11 }}>{qc.sub}</div>
                    {items.length === 0 ? (
                      <div style={{ fontSize: 11, color: "#D1D5DB", fontStyle: "italic", paddingTop: 4 }}>—</div>
                    ) : items.map(function(it){
                      return (<div key={it.qi} title={it.full} style={{
                        padding: "6px 0", fontSize: 11.5, lineHeight: 1.5, color: "#6B7280",
                        borderTop: "1px solid #ECEFF1", display: "flex", gap: 8,
                      }}>
                        <span style={{ color: qc.accent, fontWeight: 600, fontVariantNumeric: "tabular-nums", minWidth: 18 }}>{it.num}</span>
                        <span style={{ flex: 1 }}>{it.short}</span>
                        <span style={{ color: "#9CA3AF", fontVariantNumeric: "tabular-nums", fontSize: 10.5 }}>{it.avgPct}%</span>
                      </div>);
                    })}
                  </div>);
                })}

                <div></div>
                <div></div>
                <div></div>
              </div>

              <div style={{ marginTop: 10, fontSize: 10, color: "#9CA3AF", textAlign: "center", fontStyle: "italic", lineHeight: 1.6 }}>
                ✨ {lang === "en" ? "Suggestions are pillar-based · click ✓ to commit a voice into the matrix · saved per campaign" : "ค่าแนะนำตาม pillar ของเสียง · กด ✓ เพื่อ commit เสียงเข้า matrix · บันทึกตามแคมเปญ"}
                <br/>
                {lang === "en"
                  ? "Logic: 🎯 Urgent fix + 🚨 Risk → Do First · 💡 Suggestion → Schedule · 💚 Inspiration / 💪 Strength → not auto-suggested"
                  : "เกณฑ์: 🎯 ปรับปรุงเร่งด่วน + 🚨 risk → ทำทันที · 💡 ข้อเสนอแนะ → วางแผน · 💚 แรงบันดาลใจ / 💪 จุดแข็ง → ไม่แนะนำเข้า matrix"}
              </div>
            </div>);
          })()}
        </div>);
      })()}

      {/* ═══ EXECUTIVE DASHBOARD (CEO/HR overview) ═══ */}
      {view === "execDashboard" && (function(){
        var active = emps.filter(function(e){ return !(e.resign && e.resign.date); });
        var resigned = emps.filter(function(e){ return e.resign && e.resign.date; });
        var totalPayroll = active.reduce(function(s,e){ return s + (Number(e.sal||0) + Number(e.pa||0) + Number(e.dil||0)); }, 0);
        var avgKpi = active.length ? active.reduce(function(s,e){ return s + (Number(e.tk||0)); }, 0) / active.length : 0;
        var avgEng = active.length ? active.reduce(function(s,e){ return s + (Number(e.egs||0)); }, 0) / active.length : 0;
        // Headcount by company
        var byComp = {};
        active.forEach(function(e){ var c = e.company || "—"; byComp[c] = (byComp[c]||0) + 1; });
        // Headcount by dept
        var byDept = {};
        active.forEach(function(e){ var d = e.dept || "—"; byDept[d] = (byDept[d]||0) + 1; });
        // Headcount by BU (matrix — count fractional FTE)
        var byBUExec = {};
        active.forEach(function(e){
          var allocs = e.buAllocations || [];
          if (allocs.length === 0) return;
          allocs.forEach(function(a){
            var bu = a.bu || ""; if (!bu) return;
            if (!byBUExec[bu]) byBUExec[bu] = { count: 0, fte: 0 };
            byBUExec[bu].count++;
            byBUExec[bu].fte += (Number(a.pct) || 0) / 100;
          });
        });
        // Headcount by Group
        var byGroupExec = {};
        active.forEach(function(e){ if (e.group) byGroupExec[e.group] = (byGroupExec[e.group] || 0) + 1; });
        // Gender
        var gender = { ชาย: 0, หญิง: 0, อื่น: 0 };
        active.forEach(function(e){
          if (e.sex === "ชาย") gender["ชาย"]++;
          else if (e.sex === "หญิง") gender["หญิง"]++;
          else gender["อื่น"]++;
        });
        // Flight risk: engage < 3 + KPI < 70 + tenure > 2
        var flightRisk = active.filter(function(e){
          var tenure = e.sd ? (Date.now() - new Date(e.sd).getTime()) / (365.25 * 86400000) : 0;
          return (Number(e.egs||0) < 3) && (Number(e.tk||0) < 70) && tenure > 2;
        });
        // Probation due in next 14 days
        var today = new Date();
        var in14 = new Date(today.getTime() + 14 * 86400000);
        var probDue = active.filter(function(e){
          if (!e.p60 && !e.p119) return false;
          var d60 = e.p60 ? new Date(e.p60) : null;
          var d119 = e.p119 ? new Date(e.p119) : null;
          return (d60 && d60 >= today && d60 <= in14) || (d119 && d119 >= today && d119 <= in14);
        });
        // Birthdays this month
        var thisM = today.getMonth();
        var birthdays = active.filter(function(e){ if (!e.dob) return false; return new Date(e.dob).getMonth() === thisM; }).sort(function(a,b){ return new Date(a.dob).getDate() - new Date(b.dob).getDate(); });
        // Work anniversary this month
        var annivs = active.filter(function(e){ if (!e.sd) return false; return new Date(e.sd).getMonth() === thisM; }).sort(function(a,b){ return new Date(a.sd).getDate() - new Date(b.sd).getDate(); });
        // Gender pay gap
        var maleSal = active.filter(function(e){return e.sex==="ชาย";}).map(function(e){return Number(e.sal||0);});
        var femaleSal = active.filter(function(e){return e.sex==="หญิง";}).map(function(e){return Number(e.sal||0);});
        var avgMale = maleSal.length ? maleSal.reduce(function(s,n){return s+n;},0)/maleSal.length : 0;
        var avgFemale = femaleSal.length ? femaleSal.reduce(function(s,n){return s+n;},0)/femaleSal.length : 0;
        var payGap = avgMale && avgFemale ? Math.round((avgMale - avgFemale) / avgMale * 100) : 0;
        // Resignation stats (last 12 months)
        var y1ago = new Date(today.getTime() - 365 * 86400000);
        var resigLastYear = resigned.filter(function(e){ return e.resign.date && new Date(e.resign.date) >= y1ago; });

        function Metric(props) {
          return (<div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 }}>{props.label}</div>
            <div style={{ fontSize: 26, fontWeight: 500, color: props.color || C.tx, letterSpacing: "-0.02em" }}>{props.value}</div>
            {props.sub && <div style={{ fontSize: 11, color: C.txS, marginTop: 4 }}>{props.sub}</div>}
          </div>);
        }
        return (<div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
          <div style={{ fontSize: 12, color: C.txM, marginBottom: 4, letterSpacing: "0.06em", textTransform: "uppercase" }}>Overview</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: C.tx, letterSpacing: "-0.01em", marginBottom: 20 }}>Executive Dashboard</div>

          {/* Row 1: Key metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 16 }}>
            <Metric label="Active Headcount" value={active.length} sub={resigned.length + " ลาออก"} />
            <Metric label="Monthly Payroll" value={"฿" + Math.round(totalPayroll).toLocaleString()} sub={"~" + Math.round(totalPayroll/active.length).toLocaleString() + " / คน"} />
            <Metric label="Avg KPI" value={Math.round(avgKpi)} color={avgKpi >= 80 ? C.g : C.y} sub="/ 100" />
            <Metric label="Avg Engagement" value={avgEng.toFixed(1)} color={avgEng >= 4 ? C.g : C.y} sub="/ 5.0" />
          </div>

          {/* Row 2: Headcount breakdown */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>ตามบริษัท</div>
              {Object.keys(byComp).sort(function(a,b){ return byComp[b]-byComp[a]; }).map(function(k){
                var comp = getCompany(k);
                return (<div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid " + C.border }}>
                  <span style={{ fontSize: 12, color: C.tx }}><span style={{ color: comp ? comp.color : C.txM }}>●</span> {comp ? comp.name : k}</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: C.tx }}>{byComp[k]}</span>
                </div>);
              })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>ตามแผนก (Top 6)</div>
              {Object.keys(byDept).sort(function(a,b){ return byDept[b]-byDept[a]; }).slice(0,6).map(function(k){
                var pct = Math.round(byDept[k] / active.length * 100);
                return (<div key={k} style={{ padding: "5px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                    <span style={{ color: C.tx }}>{k}</span>
                    <span style={{ color: C.txS }}>{byDept[k]} · {pct}%</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, marginTop: 4, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: C.g }}></div>
                  </div>
                </div>);
              })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>Gender Pay Gap</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div><div style={{ fontSize: 11, color: C.txM }}>ชาย · {gender["ชาย"]} คน</div><div style={{ fontSize: 14, fontWeight: 500, color: C.tx }}>฿{Math.round(avgMale).toLocaleString()}</div></div>
                <div><div style={{ fontSize: 11, color: C.txM }}>หญิง · {gender["หญิง"]} คน</div><div style={{ fontSize: 14, fontWeight: 500, color: C.tx }}>฿{Math.round(avgFemale).toLocaleString()}</div></div>
              </div>
              <div style={{ marginTop: 12, padding: "8px 10px", background: Math.abs(payGap) > 10 ? C.rL : C.gL, color: Math.abs(payGap) > 10 ? C.r : C.g, borderRadius: 6, fontSize: 12, textAlign: "center" }}>
                Gap {payGap > 0 ? "+" : ""}{payGap}% (ชายได้มากกว่า)
              </div>
            </div>
          </div>

          {/* Row 2.5: BU + Group breakdown */}
          {(Object.keys(byBUExec).length > 0 || Object.keys(byGroupExec).length > 0) && (<div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 4 }}>🎯 ตาม BU (Business Unit)</div>
              <div style={{ fontSize: 10, color: C.txM, marginBottom: 10, fontStyle: "italic" }}>1 คนอยู่ได้หลาย BU พร้อมกัน · FTE = Full-Time Equivalent</div>
              {(function(){
                var rows = Object.keys(byBUExec).sort(function(a,b){ return byBUExec[b].fte - byBUExec[a].fte; });
                if (rows.length === 0) return <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 10 }}>ยังไม่มี BU allocation</div>;
                var maxFTE = Math.max.apply(null, rows.map(function(r){ return byBUExec[r].fte; }));
                return rows.map(function(bu){
                  var pct = maxFTE ? (byBUExec[bu].fte / maxFTE * 100) : 0;
                  var bColor = buColor(bu);
                  var bCode = buCode(bu);
                  return (<div key={bu} style={{ padding: "5px 0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                      <span style={{ color: C.tx, fontWeight: 500 }}>
                        <span style={{ display: "inline-block", padding: "1px 6px", background: bColor, color: bCode === "SN" ? "#000" : "#fff", borderRadius: 3, fontSize: 9.5, fontWeight: 700, marginRight: 5 }}>{bCode}</span>
                        {bu}
                      </span>
                      <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{byBUExec[bu].count} คน <span style={{ color: C.txM, fontSize: 10, fontWeight: 400 }}>· {byBUExec[bu].fte.toFixed(1)} FTE</span></span>
                    </div>
                    <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: bColor }} />
                    </div>
                  </div>);
                });
              })()}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🧭 ตาม Group</div>
              {Object.keys(byGroupExec).length === 0 ? (
                <div style={{ fontSize: 11, color: C.txM, textAlign: "center", padding: 10, fontStyle: "italic" }}>ยังไม่มีข้อมูล Group</div>
              ) : Object.keys(byGroupExec).sort(function(a,b){ return byGroupExec[b] - byGroupExec[a]; }).slice(0, 8).map(function(g){
                var pct = active.length ? (byGroupExec[g] / active.length * 100) : 0;
                return (<div key={g} style={{ padding: "5px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                    <span style={{ color: C.tx }}>{g}</span>
                    <span style={{ color: C.txS }}>{byGroupExec[g]} · {pct.toFixed(0)}%</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, marginTop: 4, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: "#0F6E56" }} />
                  </div>
                </div>);
              })}
            </div>
          </div>)}

          {/* Row 3: Alerts */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🔔 Probation Review ใน 14 วัน ({probDue.length})</div>
              {probDue.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>ไม่มีที่ต้อง review</div> :
                probDue.slice(0,5).map(function(e){
                  var d60 = e.p60 ? new Date(e.p60) : null;
                  var d119 = e.p119 ? new Date(e.p119) : null;
                  var target = (d60 && d60 >= today && d60 <= in14) ? { d: d60, lbl: "60 วัน" } : { d: d119, lbl: "119 วัน" };
                  var days = Math.ceil((target.d - today) / 86400000);
                  return (<div key={e.id} onClick={function(){ setView("main"); setSelId(e.id); setTab("info"); }} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid " + C.border, cursor: "pointer" }}>
                    <div>
                      <div style={{ fontSize: 12.5, color: C.tx }}>{e.name}</div>
                      <div style={{ fontSize: 10.5, color: C.txS }}>{e.ec} · {e.pos || "—"}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 11, color: days <= 3 ? C.r : C.o, fontWeight: 500 }}>{target.lbl} · อีก {days} วัน</div>
                      <div style={{ fontSize: 10, color: C.txM }}>{fmtDate(target.d.toISOString().slice(0,10))}</div>
                    </div>
                  </div>);
                })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>⚠️ Flight Risk ({flightRisk.length})</div>
              {flightRisk.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>ไม่มีที่เสี่ยงลาออก</div> :
                flightRisk.slice(0,5).map(function(e){
                  return (<div key={e.id} onClick={function(){ setView("main"); setSelId(e.id); setTab("info"); }} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid " + C.border, cursor: "pointer" }}>
                    <div>
                      <div style={{ fontSize: 12.5, color: C.tx }}>{e.name}</div>
                      <div style={{ fontSize: 10.5, color: C.txS }}>{e.pos || "—"}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 11, color: C.r }}>KPI {Math.round(e.tk||0)} · Eng {Number(e.egs||0).toFixed(1)}</div>
                    </div>
                  </div>);
                })}
            </div>
          </div>

          {/* Row 4: Celebrations */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🎂 วันเกิดเดือนนี้ ({birthdays.length})</div>
              {birthdays.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 10 }}>—</div> :
                birthdays.slice(0,5).map(function(e){ var d = new Date(e.dob).getDate(); return (<div key={e.id} style={{ fontSize: 12, padding: "4px 0", color: C.tx }}>{d} · {e.name}</div>); })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🎉 ครบรอบเข้างาน ({annivs.length})</div>
              {annivs.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 10 }}>—</div> :
                annivs.slice(0,5).map(function(e){ var d = new Date(e.sd).getDate(); var yrs = Math.round((today - new Date(e.sd)) / (365.25*86400000)); return (<div key={e.id} style={{ fontSize: 12, padding: "4px 0", color: C.tx }}>{d} · {e.name} ({yrs} ปี)</div>); })}
            </div>
            <div onClick={function(){ setView("resignations"); }} title={lang === "en" ? "Click to open full Resignation Dashboard" : "กดเพื่อเปิด Dashboard ลาออกเต็ม"} style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18, cursor: "pointer", transition: "border-color 0.15s" }} onMouseOver={function(e){ e.currentTarget.style.borderColor = C.g + "60"; }} onMouseOut={function(e){ e.currentTarget.style.borderColor = C.border; }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase" }}>📉 ลาออก 12 เดือน ({resigLastYear.length})</div>
                <span style={{ fontSize: 10, color: C.g, fontWeight: 600 }}>ดูทั้งหมด →</span>
              </div>
              {resigLastYear.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 10 }}>—</div> :
                resigLastYear.slice(0,5).map(function(e){ return (<div key={e.id} style={{ fontSize: 12, padding: "4px 0", color: C.tx }}><div>{e.name}</div><div style={{ fontSize: 10.5, color: C.txS }}>{e.resign.date} · {e.resign.reason}</div></div>); })}
            </div>
          </div>
        </div>);
      })()}

      {view === "careerFramework" && (function(){
        var canSee = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr");
        if (!canSee) return (<div style={{ maxWidth: "100%", margin: "40px auto", padding: 30, textAlign: "center", color: C.txM, fontSize: 13 }}>🔒 ต้องเป็น Admin / CEO / HR Manager เท่านั้น</div>);
        return (<div style={{ padding: "0 4px" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 14, padding: 4, background: C.bL, borderRadius: 8, width: "fit-content" }}>
            {[["families", "📁 Job Families"], ["compLib", "🌟 Competency Library"], ["levels", "📋 Level Requirements"], ["careerPath", "🎓 Career Path"]].map(function(t){ var active = cfTab === t[0]; return (<button key={t[0]} onClick={function(){ setCfTab(t[0]); }} style={{ padding: "8px 16px", border: "none", borderRadius: 6, cursor: "pointer", background: active ? "#fff" : "transparent", color: active ? C.tx : C.txS, fontFamily: ff, fontSize: 12, fontWeight: active ? 700 : 500, boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none" }}>{t[1]}</button>); })}
          </div>
          {cfTab === "families" && (<div>
            <Crd style={{ marginBottom: 12 }}>
              <CH right={<Tag color={C.g} bg={C.gL}>{JOB_FAMILIES.length} families</Tag>}>📁 Job Families</CH>
              <div style={{ padding: 12, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                {JOB_FAMILIES.map(function(jf){
                  var nEmps = emps.filter(function(e){ return (jf.depts || []).some(function(d){ return (e.dept || "").indexOf(d) >= 0 || d.indexOf(e.dept || "") >= 0; }); }).length;
                  var nComps = COMPETENCY_LIBRARY.functional.filter(function(co){ return co.family === jf.id; }).length;
                  return (<div key={jf.id} onClick={function(){ setCfSelectedFamily(jf.id); setCfTab("compLib"); }} style={{ cursor: "pointer", padding: 14, background: "#fff", border: "1.5px solid " + jf.color + "40", borderRadius: 8, borderLeft: "4px solid " + jf.color }}>
                    <div style={{ fontSize: 22 }}>{jf.icon}</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: jf.color, marginTop: 4 }}>{jf.name}</div>
                    <div style={{ fontSize: 10, color: C.txM, marginTop: 4 }}>📌 {(jf.depts || []).join(", ")}</div>
                    <div style={{ display: "flex", gap: 8, marginTop: 8, fontSize: 10 }}>
                      <span style={{ padding: "2px 8px", background: jf.color + "15", color: jf.color, borderRadius: 4, fontWeight: 700 }}>{nEmps} คน</span>
                      <span style={{ padding: "2px 8px", background: C.bL, color: C.txS, borderRadius: 4 }}>{nComps} comp.</span>
                    </div>
                  </div>);
                })}
              </div>
            </Crd>
            <Crd>
              <CH>📊 PG Career Levels</CH>
              <div style={{ padding: 12, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead><tr style={{ background: C.bL }}>
                    <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM }}>PG</th>
                    <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM }}>Title</th>
                    <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM }}>ประสบการณ์</th>
                    <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM }}>คุณวุฒิ</th>
                    <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM }}>Track</th>
                    <th style={{ padding: "6px 10px", textAlign: "center", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM }}>คน</th>
                  </tr></thead>
                  <tbody>{PG_LEVELS.map(function(lv){
                    var n = emps.filter(function(e){ return (e.lv || "") === lv.code; }).length;
                    var isLeader = lv.code === "PG 5";
                    return (<tr key={lv.code} style={{ borderBottom: "1px solid " + C.bL, background: isLeader ? "#FEF3C7" : "transparent" }}>
                      <td style={{ padding: "6px 10px", fontWeight: 800, color: C.g }}>{lv.code}</td>
                      <td style={{ padding: "6px 10px", fontWeight: 600 }}>{lv.title}</td>
                      <td style={{ padding: "6px 10px", color: C.txS, fontSize: 10.5 }}>{lv.exp}</td>
                      <td style={{ padding: "6px 10px", color: C.txS, fontSize: 10.5 }}>{lv.edu}</td>
                      <td style={{ padding: "6px 10px", fontSize: 10.5 }}>{lv.track}</td>
                      <td style={{ padding: "6px 10px", textAlign: "center", fontWeight: 700, color: C.b }}>{n}</td>
                    </tr>);
                  })}</tbody>
                </table>
              </div>
            </Crd>
          </div>)}
          {cfTab === "compLib" && (<div>
            <Crd style={{ marginBottom: 12 }}><CH right={<Tag color={C.g} bg={C.gL}>{COMPETENCY_LIBRARY.core.length + COMPETENCY_LIBRARY.functional.length + COMPETENCY_LIBRARY.leadership.length} total</Tag>}>🌟 Core Competency — POSSIBLE</CH>
              <div style={{ padding: 12, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
                {COMPETENCY_LIBRARY.core.map(function(co){ return (<div key={co.id} style={{ padding: 10, background: co.color + "10", border: "1px solid " + co.color + "40", borderRadius: 6, textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 900, color: co.color }}>{co.letter}</div><div style={{ fontSize: 11, fontWeight: 700, color: co.color, marginTop: 2 }}>{co.name}</div></div>); })}
              </div>
            </Crd>
            <Crd style={{ marginBottom: 12 }}><CH right={<select value={cfSelectedFamily} onChange={function(e){ setCfSelectedFamily(e.target.value); }} style={{ padding: "5px 10px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff" }}><option value="">🏢 ทุก Family</option>{JOB_FAMILIES.map(function(jf){ return <option key={jf.id} value={jf.id}>{jf.icon} {jf.name}</option>; })}</select>}>📚 Functional Competencies</CH>
              <div style={{ padding: 12 }}>
                {JOB_FAMILIES.filter(function(jf){ return !cfSelectedFamily || cfSelectedFamily === jf.id; }).map(function(jf){
                  var comps = COMPETENCY_LIBRARY.functional.filter(function(co){ return co.family === jf.id; });
                  return (<div key={jf.id} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", background: jf.color + "15", borderLeft: "4px solid " + jf.color, borderRadius: 4, marginBottom: 6 }}><span style={{ fontSize: 16 }}>{jf.icon}</span><span style={{ fontWeight: 700, color: jf.color, fontSize: 12.5 }}>{jf.name}</span><Tag color={jf.color} bg="#fff" style={{ fontSize: 9 }}>{comps.length}</Tag></div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                      {comps.map(function(co){ return (<div key={co.id} style={{ padding: "6px 10px", background: "#fff", border: "1px solid " + C.border, borderRadius: 5, fontSize: 11 }}>{co.name}</div>); })}
                    </div>
                  </div>);
                })}
              </div>
            </Crd>
            <Crd><CH right={<Tag color="#1FA9DF" bg="#1FA9DF15">เริ่ม PG 5</Tag>}>👑 Leadership Competencies (PG 5+)</CH>
              <div style={{ padding: 12, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                {COMPETENCY_LIBRARY.leadership.map(function(co){ return (<div key={co.id} style={{ padding: 10, background: "linear-gradient(135deg,#1FA9DF10 0%,#fff 100%)", border: "1px solid #1FA9DF40", borderRadius: 6, display: "flex", alignItems: "center", gap: 10 }}><div style={{ fontSize: 18 }}>👑</div><div style={{ flex: 1 }}><div style={{ fontWeight: 700, color: "#1FA9DF", fontSize: 12 }}>{co.name}</div><div style={{ fontSize: 10, color: C.txM, marginTop: 2 }}>เริ่ม PG {co.minPG} · ถึง PG {co.peakPG} (L4)</div></div></div>); })}
              </div>
            </Crd>
          </div>)}
          {cfTab === "levels" && (<div>
            <Crd>
              <CH right={<select value={cfSelectedFamily} onChange={function(e){ setCfSelectedFamily(e.target.value); }} style={{ padding: "5px 10px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff" }}><option value="">เลือก Family</option>{JOB_FAMILIES.map(function(jf){ return <option key={jf.id} value={jf.id}>{jf.icon} {jf.name}</option>; })}</select>}>📋 Required Level Matrix</CH>
              <div style={{ padding: 12 }}>
                {!cfSelectedFamily ? (<div style={{ padding: 30, textAlign: "center", color: C.txM, fontSize: 12 }}>👈 เลือก Job Family ก่อน</div>) : (function(){
                  var fam = JOB_FAMILIES.find(function(j){ return j.id === cfSelectedFamily; });
                  if (!fam) return null;
                  var comps = COMPETENCY_LIBRARY.functional.filter(function(co){ return co.family === fam.id; });
                  var pgs = ["PG 3", "PG 4", "PG 5", "PG 6", "PG 7", "PG 8"];
                  return (<div style={{ overflowX: "auto" }}>
                    <div style={{ marginBottom: 10, padding: "6px 10px", background: fam.color + "15", borderLeft: "4px solid " + fam.color, borderRadius: 4 }}><b style={{ color: fam.color }}>{fam.icon} {fam.name}</b></div>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                      <thead><tr style={{ background: C.bL }}><th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: C.txM, minWidth: 220 }}>Competency</th>{pgs.map(function(pg){ return <th key={pg} style={{ padding: "6px 8px", textAlign: "center", fontSize: 10, color: C.txM }}>{pg}</th>; })}</tr></thead>
                      <tbody>{comps.map(function(co){ return (<tr key={co.id} style={{ borderBottom: "1px solid " + C.bL }}><td style={{ padding: "6px 8px", fontWeight: 600 }}>{co.name}</td>{pgs.map(function(pg){ var L = defaultReqLevel(fam.id, pg); return (<td key={pg} style={{ padding: "6px 8px", textAlign: "center" }}><span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, background: levelColor(L) + "20", color: levelColor(L), fontWeight: 800, fontSize: 11 }}>L{L}</span></td>); })}</tr>); })}</tbody>
                    </table>
                  </div>);
                })()}
              </div>
            </Crd>
          </div>)}
          {cfTab === "careerPath" && (<div>
            <Crd>
              <CH right={<select value={cfSelectedFamily} onChange={function(e){ setCfSelectedFamily(e.target.value); }} style={{ padding: "5px 10px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff" }}><option value="">เลือก Family</option>{JOB_FAMILIES.map(function(jf){ return <option key={jf.id} value={jf.id}>{jf.icon} {jf.name}</option>; })}</select>}>🎓 Career Path Visualizer</CH>
              <div style={{ padding: 16 }}>
                {!cfSelectedFamily ? (<div style={{ padding: 30, textAlign: "center", color: C.txM, fontSize: 12 }}>👈 เลือก Job Family</div>) : (function(){
                  var fam = JOB_FAMILIES.find(function(j){ return j.id === cfSelectedFamily; });
                  if (!fam) return null;
                  var famEmps = emps.filter(function(e){ return (fam.depts || []).some(function(d){ return (e.dept || "").indexOf(d) >= 0 || d.indexOf(e.dept || "") >= 0; }); });
                  return (<div>
                    <div style={{ padding: 10, background: fam.color + "15", borderRadius: 6, marginBottom: 14, display: "flex", alignItems: "center", gap: 10 }}><div style={{ fontSize: 28 }}>{fam.icon}</div><div><div style={{ fontSize: 15, fontWeight: 800, color: fam.color }}>{fam.name}</div><div style={{ fontSize: 11, color: C.txM, marginTop: 2 }}>{famEmps.length} คน · {(fam.depts || []).join(", ")}</div></div></div>
                    <div style={{ padding: "8px 0" }}>
                      {PG_LEVELS.slice(0, 9).map(function(lv, i){
                        var nAtLevel = famEmps.filter(function(e){ return (e.lv || "") === lv.code; }).length;
                        var isLeader = i >= 4;
                        return (<div key={lv.code} style={{ display: "flex", alignItems: "stretch", marginBottom: 8 }}>
                          <div style={{ width: 70, padding: "10px 8px", background: isLeader ? fam.color : "#9CA3AF", color: "#fff", borderRadius: "6px 0 0 6px", textAlign: "center", fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>{lv.code}</div>
                          <div style={{ flex: 1, padding: 12, background: "#fff", border: "1px solid " + C.border, borderLeft: "none", borderRadius: "0 6px 6px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div><div style={{ fontWeight: 700, color: C.tx, fontSize: 13 }}>{lv.title}</div><div style={{ fontSize: 10, color: C.txM, marginTop: 2 }}>{lv.exp} · {lv.edu} {isLeader && <span style={{ color: "#1FA9DF", fontWeight: 700, marginLeft: 6 }}>👑 Leadership</span>}</div></div>
                            <div style={{ textAlign: "right" }}><div style={{ fontSize: 18, fontWeight: 800, color: nAtLevel > 0 ? fam.color : C.txM }}>{nAtLevel}</div><div style={{ fontSize: 9, color: C.txM }}>คน</div></div>
                          </div>
                        </div>);
                      })}
                    </div>
                  </div>);
                })()}
              </div>
            </Crd>
          </div>)}
        </div>);
      })()}

      {/* ═══ RESIGNATION DASHBOARD — บันทึกการลาออกครบทุกราย ═══ */}
      {view === "resignations" && (function(){
        var canSeeRsg = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr" || effectiveRoleKey === "hrStaff");
        if (!canSeeRsg) {
          return (<div style={{ maxWidth: "100%", margin: "40px auto", padding: 30, textAlign: "center", color: C.txM, fontSize: 13 }}>
            🔒 {lang === "en" ? "You don't have permission to view this page." : "คุณไม่มีสิทธิ์เข้าหน้านี้"}
          </div>);
        }
        var todayD = new Date();
        var resigned = emps.filter(function(e){ return e.resign && e.resign.date; });
        // เรียง ใหม่ → เก่า
        resigned.sort(function(a, b){ return (b.resign.date || "").localeCompare(a.resign.date || ""); });

        // ── Apply filters ──
        var rangeMs = { "30": 30, "90": 90, "180": 180, "365": 365 };
        var filtered = resigned.filter(function(e){
          if (rsgFilter.range && rsgFilter.range !== "all") {
            var days = rangeMs[rsgFilter.range] || 0;
            if (days) {
              var cutoff = new Date(todayD.getTime() - days * 86400000);
              if (new Date(e.resign.date) < cutoff) return false;
            }
          }
          if (rsgFilter.dept && e.dept !== rsgFilter.dept) return false;
          if (rsgFilter.bu && getBUList(e).indexOf(rsgFilter.bu) < 0) return false;
          if (rsgFilter.group && (e.group || "") !== rsgFilter.group) return false;
          if (rsgFilter.company && (e.company || "") !== rsgFilter.company) return false;
          if (rsgFilter.reason && e.resign.reason !== rsgFilter.reason) return false;
          if (rsgFilter.search) {
            var s = rsgFilter.search.toLowerCase();
            var hay = ((e.name || "") + " " + (e.ec || "") + " " + (e.pos || "") + " " + (e.resign.notes || "") + " " + (e.resign.exitInterview ? (e.resign.exitInterview.summary || "") + " " + (e.resign.exitInterview.like || "") + " " + (e.resign.exitInterview.dislike || "") + " " + (e.resign.exitInterview.suggestion || "") : "")).toLowerCase();
            if (hay.indexOf(s) < 0) return false;
          }
          return true;
        });

        // ── Stats ──
        var thisMonthStart = new Date(todayD.getFullYear(), todayD.getMonth(), 1);
        var resigThisMonth = resigned.filter(function(e){ return new Date(e.resign.date) >= thisMonthStart; });
        var y1agoD = new Date(todayD.getTime() - 365 * 86400000);
        var resigYear = resigned.filter(function(e){ return new Date(e.resign.date) >= y1agoD; });
        // Avg tenure (year)
        var tenures = resigned.map(function(e){
          if (!e.sd || !e.resign.date) return 0;
          return (new Date(e.resign.date) - new Date(e.sd)) / (365.25 * 86400000);
        }).filter(function(x){ return x > 0; });
        var avgTenure = tenures.length ? (tenures.reduce(function(s,n){ return s+n; }, 0) / tenures.length) : 0;
        // Avg rating
        var ratings = resigned.map(function(e){ return Number(e.resign.exitInterview && e.resign.exitInterview.avgRating || 0); }).filter(function(x){ return x > 0; });
        var avgRating = ratings.length ? (ratings.reduce(function(s,n){ return s+n; }, 0) / ratings.length) : 0;

        // ── Reason breakdown ──
        var byReason = {};
        resigned.forEach(function(e){ var r = e.resign.reason || "—"; byReason[r] = (byReason[r] || 0) + 1; });
        var reasonRows = Object.keys(byReason).sort(function(a,b){ return byReason[b] - byReason[a]; });
        var maxReason = reasonRows.length ? byReason[reasonRows[0]] : 1;

        // ── Dept breakdown ──
        var byDeptR = {};
        resigned.forEach(function(e){ var d = e.dept || "—"; byDeptR[d] = (byDeptR[d] || 0) + 1; });
        var deptRows = Object.keys(byDeptR).sort(function(a,b){ return byDeptR[b] - byDeptR[a]; });
        var maxDept = deptRows.length ? byDeptR[deptRows[0]] : 1;

        // ── Monthly timeline (last 12 months) ──
        var monthBuckets = [];
        for (var mi = 11; mi >= 0; mi--) {
          var dM = new Date(todayD.getFullYear(), todayD.getMonth() - mi, 1);
          var key = dM.getFullYear() + "-" + String(dM.getMonth() + 1).padStart(2, "0");
          monthBuckets.push({ key: key, label: ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."][dM.getMonth()] + " " + (dM.getFullYear() + 543).toString().slice(-2), count: 0 });
        }
        resigned.forEach(function(e){
          var d = e.resign.date ? new Date(e.resign.date) : null;
          if (!d) return;
          var k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
          var b = monthBuckets.find(function(x){ return x.key === k; });
          if (b) b.count++;
        });
        var maxMonth = monthBuckets.reduce(function(m,b){ return Math.max(m, b.count); }, 1);

        // Filter dropdowns
        var allDepts = {}; var allCompanies = {}; var allReasons = {};
        resigned.forEach(function(e){
          if (e.dept) allDepts[e.dept] = true;
          if (e.company) allCompanies[e.company] = true;
          if (e.resign.reason) allReasons[e.resign.reason] = true;
        });
        function clearFilters(){ setRsgFilter({ range: "all", dept: "", company: "", reason: "", search: "", bu: "", group: "" }); }
        var hasFilter = !!(rsgFilter.range !== "all" || rsgFilter.dept || rsgFilter.company || rsgFilter.reason || rsgFilter.search || rsgFilter.bu || rsgFilter.group);

        // Export
        function exportRsg(){
          var rows = filtered.map(function(e){
            var ei = e.resign.exitInterview || {};
            var tenureY = e.sd && e.resign.date ? ((new Date(e.resign.date) - new Date(e.sd)) / (365.25 * 86400000)).toFixed(2) : "";
            return {
              "รหัส": e.ec, "ชื่อ-สกุล": e.name, "ชื่อเล่น": e.nick || "",
              "บริษัท": e.company || "", "แผนก": e.dept || "", "ตำแหน่ง": e.pos || "",
              "วันเริ่มงาน": e.sd || "", "วันที่แจ้งลาออก": e.resign.date,
              "วันสุดท้าย": e.resign.lastDay || "", "อายุงาน (ปี)": tenureY,
              "เหตุผล": e.resign.reason, "Note": e.resign.notes || "",
              "Exit สรุป": ei.summary || "", "ประทับใจ": ei.like || "", "ไม่ประทับใจ": ei.dislike || "",
              "ข้อเสนอแนะ": ei.suggestion || "", "Avg Rating": ei.avgRating || "",
              "บันทึกโดย": e.resign.by || "", "เวลาบันทึก": e.resign.at || "",
            };
          });
          if (rows.length === 0) { alert("ไม่มีข้อมูลให้ export"); return; }
          var ws = XLSX.utils.json_to_sheet(rows);
          var wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Resignations");
          XLSX.writeFile(wb, "Resignations_" + new Date().toISOString().slice(0,10) + ".xlsx");
        }

        // KPI card helper
        function KPI(props) {
          return (<div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 }}>{props.label}</div>
            <div style={{ fontSize: 26, fontWeight: 500, color: props.color || C.tx, letterSpacing: "-0.02em" }}>{props.value}</div>
            {props.sub && <div style={{ fontSize: 11, color: C.txS, marginTop: 4 }}>{props.sub}</div>}
          </div>);
        }

        return (<div style={{ maxWidth: "100%", margin: "0 auto", padding: "20px 24px 60px" }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 12, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>{lang === "en" ? "Records" : "บันทึก"}</div>
              <div style={{ fontSize: 22, fontWeight: 500, color: C.tx, letterSpacing: "-0.01em" }}>📉 {lang === "en" ? "Resignation Dashboard" : "Dashboard การลาออก"}</div>
              <div style={{ fontSize: 12, color: C.txM, marginTop: 4 }}>{lang === "en" ? "All resignation records with exit interview details" : "บันทึกการลาออกพร้อม exit interview ทั้งหมด"} · {resigned.length} {lang === "en" ? "total" : "ราย"}</div>
            </div>
            <button onClick={exportRsg} disabled={filtered.length === 0} style={{ padding: "8px 16px", background: filtered.length === 0 ? C.bL : C.tx, color: filtered.length === 0 ? C.txM : "#fff", border: "1px solid " + (filtered.length === 0 ? C.border : C.tx), borderRadius: 6, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: filtered.length === 0 ? "default" : "pointer" }}>
              📊 {lang === "en" ? "Export Excel" : "Export Excel"} ({filtered.length})
            </button>
          </div>

          {/* KPI Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 18 }}>
            <KPI label={lang === "en" ? "Total Resigned" : "ลาออกทั้งหมด"} value={resigned.length} sub={(emps.length - resigned.length) + " " + (lang === "en" ? "still active" : "ยังทำงานอยู่")} />
            <KPI label={lang === "en" ? "This Month" : "เดือนนี้"} value={resigThisMonth.length} sub={resigYear.length + " " + (lang === "en" ? "in 12 months" : "ใน 12 เดือน")} color={resigThisMonth.length > 3 ? C.r : C.tx} />
            <KPI label={lang === "en" ? "Avg Tenure" : "อายุงานเฉลี่ย"} value={avgTenure.toFixed(1)} sub={lang === "en" ? "years before leaving" : "ปี ก่อนออก"} color={avgTenure < 1 ? C.r : avgTenure < 3 ? C.o : C.g} />
            <KPI label={lang === "en" ? "Avg Exit Rating" : "คะแนน Exit เฉลี่ย"} value={avgRating > 0 ? avgRating.toFixed(2) : "—"} sub={ratings.length + " " + (lang === "en" ? "interviews" : "ราย / 5")} color={avgRating < 3 ? C.r : avgRating < 4 ? C.o : C.g} />
          </div>

          {/* Charts row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 18 }}>
            {/* Monthly timeline */}
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>📅 {lang === "en" ? "12-Month Trend" : "ลาออกย้อนหลัง 12 เดือน"}</div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 90, paddingBottom: 4 }}>
                {monthBuckets.map(function(b){
                  var h = maxMonth ? (b.count / maxMonth * 80) : 0;
                  return (<div key={b.key} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }} title={b.label + ": " + b.count + " ราย"}>
                    <div style={{ fontSize: 9, color: C.txM, fontWeight: 600 }}>{b.count || ""}</div>
                    <div style={{ width: "100%", height: h, background: b.count > 0 ? C.r : C.bL, borderRadius: "2px 2px 0 0", minHeight: 2, transition: "height 0.2s" }} />
                  </div>);
                })}
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                {monthBuckets.map(function(b, i){
                  return (<div key={b.key} style={{ flex: 1, fontSize: 9, color: C.txM, textAlign: "center" }}>{i % 2 === 0 ? b.label.split(" ")[0] : ""}</div>);
                })}
              </div>
            </div>
            {/* By reason */}
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>📋 {lang === "en" ? "Top Reasons" : "เหตุผลหลัก"}</div>
              {reasonRows.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>—</div> :
                reasonRows.slice(0, 6).map(function(r){
                  var pct = (byReason[r] / maxReason) * 100;
                  return (<div key={r} onClick={function(){ setRsgFilter(Object.assign({}, rsgFilter, { reason: rsgFilter.reason === r ? "" : r })); }} style={{ padding: "5px 0", cursor: "pointer" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ color: rsgFilter.reason === r ? C.r : C.tx, fontWeight: rsgFilter.reason === r ? 600 : 400 }}>{r}</span>
                      <span style={{ color: C.txS, fontVariantNumeric: "tabular-nums" }}>{byReason[r]}</span>
                    </div>
                    <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: rsgFilter.reason === r ? C.r : C.r + "80" }} />
                    </div>
                  </div>);
                })}
            </div>
            {/* By dept */}
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🏢 {lang === "en" ? "By Department" : "ตามแผนก"}</div>
              {deptRows.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>—</div> :
                deptRows.slice(0, 6).map(function(d){
                  var pct = (byDeptR[d] / maxDept) * 100;
                  return (<div key={d} onClick={function(){ setRsgFilter(Object.assign({}, rsgFilter, { dept: rsgFilter.dept === d ? "" : d })); }} style={{ padding: "5px 0", cursor: "pointer" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ color: rsgFilter.dept === d ? C.g : C.tx, fontWeight: rsgFilter.dept === d ? 600 : 400 }}>{d}</span>
                      <span style={{ color: C.txS, fontVariantNumeric: "tabular-nums" }}>{byDeptR[d]}</span>
                    </div>
                    <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: rsgFilter.dept === d ? C.g : C.g + "80" }} />
                    </div>
                  </div>);
                })}
            </div>
          </div>

          {/* Filter Bar */}
          <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "10px 14px", background: C.card, border: "1px solid " + C.border, borderRadius: 8, marginBottom: 12, fontSize: 11.5, flexWrap: "wrap" }}>
            <span style={{ color: C.txM, fontWeight: 600, fontSize: 10.5, letterSpacing: "0.04em", textTransform: "uppercase" }}>{lang === "en" ? "Filter" : "ตัวกรอง"}</span>
            <select value={rsgFilter.range} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { range: e.target.value })); }} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
              <option value="all">{lang === "en" ? "All time" : "ทุกเวลา"}</option>
              <option value="30">{lang === "en" ? "Last 30 days" : "30 วันล่าสุด"}</option>
              <option value="90">{lang === "en" ? "Last 90 days" : "90 วันล่าสุด"}</option>
              <option value="180">{lang === "en" ? "Last 6 months" : "6 เดือนล่าสุด"}</option>
              <option value="365">{lang === "en" ? "Last 12 months" : "12 เดือนล่าสุด"}</option>
            </select>
            <select value={rsgFilter.dept} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { dept: e.target.value })); }} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
              <option value="">{lang === "en" ? "All depts" : "ทุกแผนก"}</option>
              {Object.keys(allDepts).sort().map(function(d){ return <option key={d} value={d}>{d}</option>; })}
            </select>
            <select value={rsgFilter.reason} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { reason: e.target.value })); }} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
              <option value="">{lang === "en" ? "All reasons" : "ทุกเหตุผล"}</option>
              {Object.keys(allReasons).sort().map(function(r){ return <option key={r} value={r}>{r}</option>; })}
            </select>
            {Object.keys(allCompanies).length > 1 && <select value={rsgFilter.company} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { company: e.target.value })); }} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
              <option value="">{lang === "en" ? "All companies" : "ทุกบริษัท"}</option>
              {Object.keys(allCompanies).sort().map(function(co){ return <option key={co} value={co}>{co}</option>; })}
            </select>}
            <select value={rsgFilter.bu || ""} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { bu: e.target.value })); }} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
              <option value="">{lang === "en" ? "All BUs" : "ทุก BU"}</option>
              {(function(){
                var found = {};
                resigned.forEach(function(e){ getBUList(e).forEach(function(b){ found[b] = true; }); });
                BU_LIST.forEach(function(b){ found[b] = true; });
                return Object.keys(found).sort().map(function(b){ return <option key={b} value={b}>🎯 {b}</option>; });
              })()}
            </select>
            {(function(){
              var grpSet = {};
              resigned.forEach(function(e){ if (e.group) grpSet[e.group] = true; });
              var grps = Object.keys(grpSet).sort();
              if (grps.length === 0) return null;
              return (<select value={rsgFilter.group || ""} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { group: e.target.value })); }} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                <option value="">{lang === "en" ? "All Groups" : "ทุก Group"}</option>
                {grps.map(function(g){ return <option key={g} value={g}>🧭 {g}</option>; })}
              </select>);
            })()}
            <input value={rsgFilter.search} onChange={function(e){ setRsgFilter(Object.assign({}, rsgFilter, { search: e.target.value })); }} placeholder={lang === "en" ? "Search name / note / interview..." : "ค้นหาชื่อ / note / interview..."} style={{ padding: "5px 9px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, background: "#fff", outline: "none", flex: 1, minWidth: 180 }} />
            {hasFilter && <button onClick={clearFilters} style={{ padding: "5px 10px", background: "#fff", color: C.r, border: "1px solid " + C.r + "55", borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>{lang === "en" ? "Clear" : "ล้าง"}</button>}
            <span style={{ marginLeft: "auto", fontSize: 11, color: C.txM, fontWeight: 600 }}>{filtered.length} / {resigned.length}</span>
          </div>

          {/* Records list */}
          {filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: C.txM, fontSize: 13, background: C.card, border: "1px solid " + C.border, borderRadius: 10 }}>
              {resigned.length === 0
                ? (lang === "en" ? "No resignation records yet." : "ยังไม่มีบันทึกการลาออก — เมื่อกดปุ่ม Resign บนการ์ดพนักงาน ข้อมูลจะมาอยู่ที่นี่")
                : (lang === "en" ? "No records match the filter." : "ไม่มีรายการที่ตรงกับ filter")}
            </div>
          ) : (<div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, overflow: "hidden" }}>
            {/* List header */}
            <div style={{ display: "grid", gridTemplateColumns: "32px 1.6fr 1fr 1fr 110px 110px 80px 60px", gap: 10, padding: "10px 14px", background: C.bL, borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              <span></span>
              <span>{lang === "en" ? "Employee" : "พนักงาน"}</span>
              <span>{lang === "en" ? "Dept · Position" : "แผนก · ตำแหน่ง"}</span>
              <span>{lang === "en" ? "Reason" : "เหตุผล"}</span>
              <span style={{ textAlign: "right" }}>{lang === "en" ? "Resigned" : "วันลาออก"}</span>
              <span style={{ textAlign: "right" }}>{lang === "en" ? "Last day" : "วันสุดท้าย"}</span>
              <span style={{ textAlign: "right" }}>{lang === "en" ? "Tenure" : "อายุงาน"}</span>
              <span style={{ textAlign: "right" }}>Exit</span>
            </div>
            {filtered.map(function(e, idx){
              var ei = e.resign.exitInterview || {};
              var tenureY = e.sd && e.resign.date ? ((new Date(e.resign.date) - new Date(e.sd)) / (365.25 * 86400000)) : 0;
              var isExp = !!rsgExpanded[e.id];
              var rt = Number(ei.avgRating || 0);
              return (<React.Fragment key={e.id}>
                <div onClick={function(){ setRsgExpanded(function(p){ var pp = Object.assign({}, p); pp[e.id] = !pp[e.id]; return pp; }); }}
                  style={{ display: "grid", gridTemplateColumns: "32px 1.6fr 1fr 1fr 110px 110px 80px 60px", gap: 10, padding: "10px 14px", borderBottom: (idx === filtered.length - 1 && !isExp) ? "none" : "1px solid " + C.border, fontSize: 12, alignItems: "center", cursor: "pointer", background: isExp ? C.bL : "transparent", transition: "background 0.12s" }}>
                  <span style={{ fontSize: 11, color: C.txM, transition: "transform 0.15s", transform: isExp ? "rotate(90deg)" : "rotate(0)", display: "inline-block" }}>▸</span>
                  <div>
                    <div style={{ fontSize: 12.5, color: C.tx, fontWeight: 500 }}>{e.name} {e.nick && <span style={{ color: C.txM, fontWeight: 400 }}>({e.nick})</span>}</div>
                    <div style={{ fontSize: 10.5, color: C.txS }}>{e.ec} · {e.company || "—"}</div>
                  </div>
                  <div style={{ fontSize: 11.5, color: C.tx }}>
                    <div>{e.dept || "—"}</div>
                    <div style={{ fontSize: 10.5, color: C.txS }}>{e.pos || "—"}</div>
                  </div>
                  <div style={{ fontSize: 11.5, color: C.tx }}>{e.resign.reason}</div>
                  <div style={{ textAlign: "right", fontSize: 11.5, color: C.tx, fontVariantNumeric: "tabular-nums" }}>{e.resign.date}</div>
                  <div style={{ textAlign: "right", fontSize: 11.5, color: C.txS, fontVariantNumeric: "tabular-nums" }}>{e.resign.lastDay || "—"}</div>
                  <div style={{ textAlign: "right", fontSize: 11.5, color: tenureY < 1 ? C.r : tenureY < 3 ? C.o : C.g, fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>{tenureY > 0 ? tenureY.toFixed(1) + " ปี" : "—"}</div>
                  <div style={{ textAlign: "right", fontSize: 11.5, fontWeight: 600, color: rt > 0 ? (rt >= 4 ? C.g : rt >= 3 ? C.o : C.r) : C.txM, fontVariantNumeric: "tabular-nums" }}>{rt > 0 ? rt.toFixed(1) : "—"}</div>
                </div>

                {/* Expanded detail */}
                {isExp && (<div style={{ padding: "14px 50px 18px", background: C.bL, borderBottom: idx === filtered.length - 1 ? "none" : "1px solid " + C.border, fontSize: 12 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                    <div>
                      <div style={{ fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 }}>📝 {lang === "en" ? "Exit Interview Summary" : "สรุป Exit Interview"}</div>
                      {ei.summary ? <div style={{ fontSize: 12, color: C.tx, lineHeight: 1.6, padding: 10, background: "#fff", borderRadius: 6, border: "1px solid " + C.border }}>{ei.summary}</div> : <div style={{ fontSize: 11.5, color: C.txM, fontStyle: "italic" }}>—</div>}
                      {e.resign.notes && <>
                        <div style={{ fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginTop: 10, marginBottom: 4 }}>📌 {lang === "en" ? "Note" : "หมายเหตุ"}</div>
                        <div style={{ fontSize: 12, color: C.txS, lineHeight: 1.55 }}>{e.resign.notes}</div>
                      </>}
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 }}>⭐ {lang === "en" ? "Ratings" : "คะแนน 8 ด้าน"} ({rt > 0 ? rt.toFixed(1) + " / 5" : "—"})</div>
                      {ei.ratings && Object.keys(ei.ratings).length > 0 ? (<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, fontSize: 11.5 }}>
                        {Object.keys(ei.ratings).map(function(rk){
                          var rv = Number(ei.ratings[rk]) || 0;
                          var lblMap = { welfare: "สวัสดิการ", career: "Career", environment: "บรรยากาศ", equipment: "อุปกรณ์", compensation: "ค่าตอบแทน", careOf: "การดูแล", cooperation: "ความร่วมมือ", teamwork: "ทีม" };
                          return (<div key={rk} style={{ display: "flex", justifyContent: "space-between", padding: "3px 8px", background: "#fff", borderRadius: 4, border: "1px solid " + C.border }}>
                            <span style={{ color: C.txS }}>{lblMap[rk] || rk}</span>
                            <span style={{ color: rv >= 4 ? C.g : rv >= 3 ? C.o : C.r, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{rv > 0 ? rv : "—"}</span>
                          </div>);
                        })}
                      </div>) : <div style={{ fontSize: 11.5, color: C.txM, fontStyle: "italic" }}>—</div>}
                    </div>
                  </div>

                  {(ei.like || ei.dislike || ei.suggestion) && (<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 14 }}>
                    {ei.like && (<div style={{ padding: 10, background: "#fff", border: "1px solid " + C.border, borderRadius: 6, borderLeft: "3px solid " + C.g }}>
                      <div style={{ fontSize: 10, color: C.g, fontWeight: 700, marginBottom: 4 }}>👍 {lang === "en" ? "Liked" : "ประทับใจ"}</div>
                      <div style={{ fontSize: 11.5, color: C.tx, lineHeight: 1.55 }}>{ei.like}</div>
                    </div>)}
                    {ei.dislike && (<div style={{ padding: 10, background: "#fff", border: "1px solid " + C.border, borderRadius: 6, borderLeft: "3px solid " + C.r }}>
                      <div style={{ fontSize: 10, color: C.r, fontWeight: 700, marginBottom: 4 }}>👎 {lang === "en" ? "Disliked" : "ไม่ประทับใจ"}</div>
                      <div style={{ fontSize: 11.5, color: C.tx, lineHeight: 1.55 }}>{ei.dislike}</div>
                    </div>)}
                    {ei.suggestion && (<div style={{ padding: 10, background: "#fff", border: "1px solid " + C.border, borderRadius: 6, borderLeft: "3px solid " + C.o }}>
                      <div style={{ fontSize: 10, color: C.o, fontWeight: 700, marginBottom: 4 }}>💡 {lang === "en" ? "Suggestion" : "ข้อเสนอแนะ"}</div>
                      <div style={{ fontSize: 11.5, color: C.tx, lineHeight: 1.55 }}>{ei.suggestion}</div>
                    </div>)}
                  </div>)}

                  {/* Attachments — รูป/PDF ของแบบฟอร์มกระดาษ */}
                  {(e.resign.attachments || []).length > 0 && (<div style={{ marginTop: 14 }}>
                    <div style={{ fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 }}>📎 {lang === "en" ? "Attached forms" : "ฟอร์มกระดาษที่แนบไว้"} ({(e.resign.attachments || []).length})</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 6 }}>
                      {(e.resign.attachments || []).map(function(a){
                        var isPdf = (a.type || "").indexOf("pdf") >= 0;
                        return (<div key={a.id} style={{ padding: 6, background: "#fff", border: "1px solid " + C.border, borderRadius: 5 }}>
                          {isPdf ? (
                            <a href={a.dataUrl} download={a.name} style={{ height: 80, display: "flex", alignItems: "center", justifyContent: "center", background: "#FEE2E2", borderRadius: 3, color: "#991B1B", fontSize: 22, textDecoration: "none" }} onClick={function(ev){ ev.stopPropagation(); }}>📄 PDF</a>
                          ) : (
                            <img src={a.dataUrl} alt={a.name} style={{ width: "100%", height: 80, objectFit: "cover", borderRadius: 3, cursor: "pointer" }} onClick={function(ev){ ev.stopPropagation(); window.open(a.dataUrl, "_blank"); }} />
                          )}
                          <div style={{ fontSize: 9.5, color: C.txS, marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={a.name}>{a.name}</div>
                        </div>);
                      })}
                    </div>
                  </div>)}

                  <div style={{ marginTop: 14, fontSize: 10, color: C.txM, display: "flex", gap: 14, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                    <div>
                      {lang === "en" ? "Recorded by" : "บันทึกโดย"}: <b style={{ color: C.tx }}>{e.resign.by || "—"}</b> · {e.resign.at || "—"}
                    </div>
                    <button onClick={function(ev){ ev.stopPropagation(); setView("main"); setSelId(e.id); setTab("info"); }} style={{ padding: "5px 12px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 500, cursor: "pointer" }}>
                      🔗 {lang === "en" ? "Open profile" : "ดูโปรไฟล์เต็ม"}
                    </button>
                  </div>
                </div>)}
              </React.Fragment>);
            })}
          </div>)}

          <div style={{ marginTop: 14, fontSize: 10.5, color: C.txM, textAlign: "center", fontStyle: "italic" }}>
            {lang === "en"
              ? "Click any row to expand exit interview details · Names visible to admin/hrMgr/CEO/hrStaff only"
              : "กดที่แถวเพื่อขยายดู Exit Interview · ข้อมูลเห็นได้เฉพาะ admin / HR Mgr / CEO / HR Staff"}
          </div>
        </div>);
      })()}

      {/* ═══ COMPENSATION & WELFARE DASHBOARD ═══ */}

      {/* ═══ TRAINING CENTER — ประวัติการอบรมส่วนกลาง ═══ */}
      {view === "trainingCenter" && (function(){
        var canSee = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr" || effectiveRoleKey === "hrStaff");
        if (!canSee) {
          return (<div style={{ maxWidth: "100%", margin: "40px auto", padding: 30, textAlign: "center", color: C.txM, fontSize: 13 }}>
            🔒 คุณไม่มีสิทธิ์เข้าหน้านี้
          </div>);
        }
        // Apply filters
        var list = (trainingSessions || []).slice();
        if (tsFilter.company !== "ALL") list = list.filter(function(s){ return s.company === tsFilter.company; });
        if (tsFilter.status !== "ALL") list = list.filter(function(s){ return s.status === tsFilter.status; });
        if (tsFilter.from) list = list.filter(function(s){ return (s.date || "") >= tsFilter.from; });
        if (tsFilter.to) list = list.filter(function(s){ return (s.date || "") <= tsFilter.to; });
        if (tsFilter.search) {
          var q = tsFilter.search.toLowerCase();
          list = list.filter(function(s){
            return (s.topic || "").toLowerCase().indexOf(q) >= 0 ||
                   (s.instructor || "").toLowerCase().indexOf(q) >= 0;
          });
        }
        // Sort: newest first
        list.sort(function(a, b){ return (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || ""); });

        // Stats
        var total = (trainingSessions || []).length;
        var scheduled = (trainingSessions || []).filter(function(s){ return s.status === "scheduled"; }).length;
        var completed = (trainingSessions || []).filter(function(s){ return s.status === "completed"; }).length;
        var totalAttendees = (trainingSessions || []).reduce(function(sum, s){ return sum + (s.attendees || []).length; }, 0);

        function statusBadge(st) {
          var map = { scheduled: { l: "📋 รออบรม", c: "#F59E0B", b: "#FEF3C7" },
                      completed: { l: "✅ เสร็จสิ้น", c: "#10B981", b: "#D1FAE5" },
                      archived:  { l: "📦 ปิด",     c: "#6B7280", b: "#E5E7EB" } };
          var m = map[st] || map.scheduled;
          return (<span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: 10, fontWeight: 700, color: m.c, background: m.b }}>{m.l}</span>);
        }

        // Phase 2 analytics
        var allS_ = (trainingSessions || []);
        var withFM11_ = allS_.filter(function(x){ return x.fm11 && x.fm11.overallAvg > 0; });
        var coAvgScore_ = withFM11_.length > 0 ? withFM11_.reduce(function(a, b){ return a + b.fm11.overallAvg; }, 0) / withFM11_.length : 0;
        var totalSpent_ = allS_.reduce(function(a, b){ var c = b.cost || {}; return a + (c.instructorFee||0) + (c.venue||0) + (c.material||0); }, 0);
        var totalMH_ = allS_.reduce(function(a, b){ return a + (b.attendees||[]).length * (b.hours||0); }, 0);
        var instMap_ = {};
        allS_.forEach(function(s){ if (!s.instructor) return; if (!instMap_[s.instructor]) instMap_[s.instructor] = { name: s.instructor, count: 0, scores: [], cost: 0 }; instMap_[s.instructor].count++; if (s.fm11 && s.fm11.overallAvg > 0) instMap_[s.instructor].scores.push(s.fm11.overallAvg); var c2 = s.cost||{}; instMap_[s.instructor].cost += (c2.instructorFee||0) + (c2.venue||0) + (c2.material||0); });
        var topInstr_ = Object.keys(instMap_).map(function(k){ var x = instMap_[k]; return { name: x.name, count: x.count, cost: x.cost, avgScore: x.scores.length > 0 ? x.scores.reduce(function(a, b){ return a + b; }, 0) / x.scores.length : 0 }; }).sort(function(a, b){ return b.avgScore - a.avgScore; }).slice(0, 5);
        var topicMap_ = {};
        allS_.forEach(function(s){ if (!s.topic) return; if (!topicMap_[s.topic]) topicMap_[s.topic] = { topic: s.topic, count: 0, scores: [], cost: 0, mh: 0 }; topicMap_[s.topic].count++; if (s.fm11 && s.fm11.overallAvg > 0) topicMap_[s.topic].scores.push(s.fm11.overallAvg); var c3 = s.cost||{}; topicMap_[s.topic].cost += (c3.instructorFee||0) + (c3.venue||0) + (c3.material||0); topicMap_[s.topic].mh += (s.attendees||[]).length * (s.hours||0); });
        var topTopics_ = Object.keys(topicMap_).map(function(k){ var x = topicMap_[k]; return { topic: x.topic, count: x.count, cost: x.cost, mh: x.mh, avgScore: x.scores.length > 0 ? x.scores.reduce(function(a, b){ return a + b; }, 0) / x.scores.length : 0 }; }).sort(function(a, b){ return b.avgScore - a.avgScore; }).slice(0, 5);
        var monthly_ = {};
        allS_.forEach(function(s){ if (!s.date) return; var mo = ""; if (s.date.indexOf("/") >= 0) { var p = s.date.split("/"); if (p.length === 3) mo = p[2] + "-" + String(p[1]).padStart(2, "0"); } else if (s.date.indexOf("-") >= 0) mo = s.date.slice(0, 7); if (!mo) return; if (!monthly_[mo]) monthly_[mo] = { month: mo, count: 0, scores: [], cost: 0 }; monthly_[mo].count++; if (s.fm11 && s.fm11.overallAvg > 0) monthly_[mo].scores.push(s.fm11.overallAvg); var c4 = s.cost||{}; monthly_[mo].cost += (c4.instructorFee||0) + (c4.venue||0) + (c4.material||0); });
        var monArr_ = Object.keys(monthly_).map(function(k){ var m = monthly_[k]; return { month: m.month, count: m.count, cost: m.cost, avgScore: m.scores.length > 0 ? m.scores.reduce(function(a, b){ return a + b; }, 0) / m.scores.length : 0 }; }).sort(function(a, b){ return a.month.localeCompare(b.month); }).slice(-12);
        var verdicts_ = { exc: 0, ok: 0, poor: 0, pend: 0 };
        allS_.forEach(function(s){ var v = s.fm11 && s.fm11.overallAvg || 0; if (v === 0) verdicts_.pend++; else if (v >= 4) verdicts_.exc++; else if (v >= 3) verdicts_.ok++; else verdicts_.poor++; });

        return (<div style={{ padding: "0 4px" }}>
          {/* Sub-view toggle */}
          <div style={{ display: "flex", gap: 6, marginBottom: 14, padding: 4, background: C.bL, borderRadius: 8, width: "fit-content" }}>
            {[["list", "📋 รายการคลาส"], ["dashboard", "📊 Dashboard"], ["catalog", "📚 Catalog"]].map(function(t){ var active = trainingSubView === t[0]; return (<button key={t[0]} onClick={function(){ setTrainingSubView(t[0]); }} style={{ padding: "8px 18px", border: "none", borderRadius: 6, cursor: "pointer", background: active ? "#fff" : "transparent", color: active ? C.tx : C.txS, fontFamily: ff, fontSize: 12, fontWeight: active ? 700 : 500, boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none" }}>{t[1]}</button>); })}
          </div>

          {trainingSubView === "dashboard" && (<div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
              <Crd style={{ padding: 14 }}><div style={{ fontSize: 10, color: C.txM }}>📚 จำนวนคลาสทั้งหมด</div><div style={{ fontSize: 26, fontWeight: 800, color: C.g, marginTop: 4 }}>{allS_.length}</div><div style={{ fontSize: 10, color: C.txS, marginTop: 2 }}>{withFM11_.length} คลาสมีผลประเมิน</div></Crd>
              <Crd style={{ padding: 14 }}><div style={{ fontSize: 10, color: C.txM }}>⭐ คะแนนเฉลี่ยบริษัท</div><div style={{ fontSize: 26, fontWeight: 800, color: coAvgScore_ >= 4 ? C.g : (coAvgScore_ >= 3 ? "#F59E0B" : C.r), marginTop: 4 }}>{coAvgScore_.toFixed(2)}<span style={{ fontSize: 12, color: C.txM }}>/5</span></div><div style={{ fontSize: 10, color: C.txS, marginTop: 2 }}>จาก {withFM11_.length} คลาส</div></Crd>
              <Crd style={{ padding: 14 }}><div style={{ fontSize: 10, color: C.txM }}>💰 ต้นทุนสะสม</div><div style={{ fontSize: 22, fontWeight: 800, color: C.b, marginTop: 4 }}>฿{totalSpent_.toLocaleString()}</div><div style={{ fontSize: 10, color: C.txS, marginTop: 2 }}>{allS_.length > 0 ? "เฉลี่ย ฿" + Math.round(totalSpent_ / allS_.length).toLocaleString() + "/คลาส" : "—"}</div></Crd>
              <Crd style={{ padding: 14 }}><div style={{ fontSize: 10, color: C.txM }}>👥 รวม คน × ชม.</div><div style={{ fontSize: 26, fontWeight: 800, color: C.o, marginTop: 4 }}>{totalMH_.toLocaleString()}</div><div style={{ fontSize: 10, color: C.txS, marginTop: 2 }}>{totalMH_ > 0 ? "฿" + Math.round(totalSpent_ / totalMH_).toLocaleString() + "/คน-ชม." : "—"}</div></Crd>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10, marginBottom: 12 }}>
              <Crd><CH>🏷️ Verdict Distribution</CH><div style={{ padding: 14 }}>
                {[["exc", "✅ คุ้มมาก (≥4.0)", C.g, "#D1FAE5"], ["ok", "🟡 พอใช้ (3.0-4.0)", "#F59E0B", "#FEF3C7"], ["poor", "🔴 ไม่คุ้ม (<3.0)", C.r, "#FEE2E2"], ["pend", "⏳ ยังไม่ประเมิน", C.txM, C.bL]].map(function(v){ var n = verdicts_[v[0]]; var pct = allS_.length > 0 ? (n / allS_.length) * 100 : 0; return (<div key={v[0]} style={{ marginBottom: 8 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}><span style={{ fontWeight: 600, color: v[2] }}>{v[1]}</span><span style={{ fontWeight: 700 }}>{n} ({pct.toFixed(0)}%)</span></div><div style={{ height: 10, background: v[3], borderRadius: 4, overflow: "hidden" }}><div style={{ width: pct + "%", height: "100%", background: v[2] }}></div></div></div>); })}
              </div></Crd>
              <Crd><CH>📈 Trend คะแนนเฉลี่ยรายเดือน</CH><div style={{ padding: 14 }}>
                {monArr_.length === 0 ? (<div style={{ padding: 30, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีข้อมูล</div>) : (function(){ var W = 600, H = 180, padL = 28, padR = 10, padT = 10, padB = 24; var chartW = W - padL - padR; var chartH = H - padT - padB; var n = monArr_.length; var xStep = n > 1 ? chartW / (n - 1) : 0; var pts = monArr_.map(function(m, i){ var x = padL + i * xStep; var y = padT + chartH - (m.avgScore / 5) * chartH; return [x, y, m]; }); var pathD = pts.map(function(p, i){ return (i === 0 ? "M" : "L") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" "); return (<svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto" }}>{[1, 2, 3, 4, 5].map(function(g){ var y = padT + chartH - (g / 5) * chartH; return (<g key={g}><line x1={padL} y1={y} x2={W - padR} y2={y} stroke={C.border} strokeDasharray="2,3" strokeWidth="0.5" /><text x={padL - 4} y={y + 3} fontSize="9" fill={C.txM} textAnchor="end" fontFamily={ff}>{g}</text></g>); })}<line x1={padL} y1={padT + chartH - 0.6 * chartH} x2={W - padR} y2={padT + chartH - 0.6 * chartH} stroke="#F59E0B" strokeDasharray="4,2" strokeWidth="1" opacity="0.5" /><line x1={padL} y1={padT + chartH - 0.8 * chartH} x2={W - padR} y2={padT + chartH - 0.8 * chartH} stroke={C.g} strokeDasharray="4,2" strokeWidth="1" opacity="0.5" /><path d={pathD} stroke={C.g} strokeWidth="2" fill="none" />{pts.map(function(p, i){ var col = p[2].avgScore >= 4 ? C.g : (p[2].avgScore >= 3 ? "#F59E0B" : C.r); return (<g key={i}><circle cx={p[0]} cy={p[1]} r="3.5" fill={col} stroke="#fff" strokeWidth="1.5" /><text x={p[0]} y={p[1] - 7} fontSize="9" fill={col} textAnchor="middle" fontWeight="700" fontFamily={ff}>{p[2].avgScore.toFixed(1)}</text><text x={p[0]} y={H - 8} fontSize="9" fill={C.txM} textAnchor="middle" fontFamily={ff}>{p[2].month.slice(2)}</text></g>); })}</svg>); })()}
              </div></Crd>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <Crd><CH>🏆 Top 5 วิทยากร</CH><div style={{ padding: 10 }}>
                {topInstr_.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีข้อมูล</div>}
                {topInstr_.map(function(t, i){ return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderBottom: "1px solid " + C.bL, fontSize: 12 }}><div style={{ width: 26, height: 26, borderRadius: 13, background: i === 0 ? "#FCD34D" : (i === 1 ? "#D1D5DB" : (i === 2 ? "#FCA5A5" : C.bL)), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11 }}>{i + 1}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{t.name}</div><div style={{ fontSize: 10, color: C.txM }}>{t.count} คลาส · ฿{t.cost.toLocaleString()}</div></div><div style={{ fontWeight: 800, color: t.avgScore >= 4 ? C.g : (t.avgScore >= 3 ? "#F59E0B" : C.r) }}>{t.avgScore > 0 ? t.avgScore.toFixed(2) : "—"}</div></div>); })}
              </div></Crd>
              <Crd><CH>🎯 Top 5 หัวข้อ</CH><div style={{ padding: 10 }}>
                {topTopics_.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีข้อมูล</div>}
                {topTopics_.map(function(t, i){ var roi = t.mh > 0 ? t.cost / t.mh : 0; return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderBottom: "1px solid " + C.bL, fontSize: 12 }}><div style={{ width: 26, height: 26, borderRadius: 13, background: i === 0 ? "#FCD34D" : (i === 1 ? "#D1D5DB" : (i === 2 ? "#FCA5A5" : C.bL)), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11 }}>{i + 1}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{t.topic}</div><div style={{ fontSize: 10, color: C.txM }}>{t.count} คลาส · ฿{Math.round(roi).toLocaleString()}/คน-ชม.</div></div><div style={{ fontWeight: 800, color: t.avgScore >= 4 ? C.g : (t.avgScore >= 3 ? "#F59E0B" : C.r) }}>{t.avgScore > 0 ? t.avgScore.toFixed(2) : "—"}</div></div>); })}
              </div></Crd>
            </div>
          </div>)}

          {trainingSubView === "catalog" && (function(){
            try {
              var catFilter = (tsFilter.search || "").toLowerCase();
              var typeFilter = tsFilter.catalogType || "ALL";
              var famFilter = tsFilter.catalogFamily || "ALL";
              var rows = DEFAULT_CATALOG.filter(function(c){
                if (typeFilter !== "ALL" && c.type !== typeFilter) return false;
                if (famFilter !== "ALL" && c.targetFamilies.indexOf("ALL") < 0 && c.targetFamilies.indexOf(famFilter) < 0) return false;
                if (catFilter && (c.name || "").toLowerCase().indexOf(catFilter) < 0 && (c.code || "").toLowerCase().indexOf(catFilter) < 0 && (c.desc || "").toLowerCase().indexOf(catFilter) < 0) return false;
                return true;
              });
              var typeCounts = { mandatory: 0, role_based: 0, development: 0, elective: 0 };
              DEFAULT_CATALOG.forEach(function(c){ if (typeCounts[c.type] !== undefined) typeCounts[c.type]++; });
              return (<div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
                  {[["mandatory","🔴 Mandatory","#EF4444","#FEE2E2"],["role_based","🟠 Role-based","#F59E0B","#FEF3C7"],["development","🟢 Development","#10B981","#D1FAE5"],["elective","🔵 Elective","#3B82F6","#DBEAFE"]].map(function(t){ return (<Crd key={t[0]} style={{ padding: 14, background: t[3] }}><div style={{ fontSize: 10, color: t[2], fontWeight: 700 }}>{t[1]}</div><div style={{ fontSize: 26, fontWeight: 800, color: t[2], marginTop: 4 }}>{typeCounts[t[0]]}</div><div style={{ fontSize: 10, color: C.txS, marginTop: 2 }}>หลักสูตร</div></Crd>); })}
                </div>
                <Crd style={{ marginBottom: 12 }}>
                  <div style={{ padding: 12, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <input value={tsFilter.search} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { search: e.target.value })); }} placeholder="🔍 ค้นหา หลักสูตร / รหัส" style={{ padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", width: 220 }} />
                    <select value={tsFilter.catalogType || "ALL"} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { catalogType: e.target.value })); }} style={{ padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                      <option value="ALL">📊 ทุกประเภท</option>
                      <option value="mandatory">🔴 Mandatory</option>
                      <option value="role_based">🟠 Role-based</option>
                      <option value="development">🟢 Development</option>
                      <option value="elective">🔵 Elective</option>
                    </select>
                    <select value={tsFilter.catalogFamily || "ALL"} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { catalogFamily: e.target.value })); }} style={{ padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                      <option value="ALL">🏢 ทุก Job Family</option>
                      {JOB_FAMILIES.map(function(jf){ return <option key={jf.id} value={jf.id}>{jf.icon} {jf.name}</option>; })}
                    </select>
                    <span style={{ marginLeft: "auto", fontSize: 11, color: C.txM, fontWeight: 600 }}>แสดง {rows.length} / {DEFAULT_CATALOG.length} หลักสูตร</span>
                  </div>
                </Crd>
                <Crd>
                  <CH>📚 Training Catalog — 28 หลักสูตรมาตรฐาน</CH>
                  <div style={{ padding: 10, overflowX: "auto" }}>
                    {rows.length === 0 && <div style={{ padding: 40, textAlign: "center", color: C.txM, fontSize: 13 }}>ไม่มีหลักสูตรที่ตรงกับ filter</div>}
                    {rows.length > 0 && (<table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead><tr style={{ background: C.bL }}>
                        <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>รหัส</th>
                        <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>ชื่อหลักสูตร</th>
                        <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>ประเภท</th>
                        <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>รูปแบบ</th>
                        <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>ชม.</th>
                        <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>กลุ่มเป้าหมาย</th>
                        <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>วิทยากร</th>
                      </tr></thead>
                      <tbody>{rows.map(function(c){
                        var tmeta = courseTypeMeta(c.type);
                        var famNames = c.targetFamilies.indexOf("ALL") >= 0 ? "ทุก Family" : c.targetFamilies.map(function(fid){ var f = JOB_FAMILIES.find(function(j){ return j.id === fid; }); return f ? f.icon + " " + f.name.split(" ")[0] : fid; }).join(", ");
                        var pgs = c.targetPGs.indexOf("ALL") >= 0 ? "ทุก PG" : c.targetPGs.join(", ");
                        return (<tr key={c.id} style={{ borderBottom: "1px solid " + C.bL }}>
                          <td style={{ padding: "8px 10px", fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: C.txS }}>{c.code}</td>
                          <td style={{ padding: "8px 10px" }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 10, color: C.txM, marginTop: 2 }}>{c.desc}</div></td>
                          <td style={{ padding: "8px 10px", textAlign: "center" }}><span style={{ display: "inline-block", padding: "3px 8px", borderRadius: 10, fontSize: 10, fontWeight: 700, background: tmeta.b, color: tmeta.c }}>{tmeta.l}</span></td>
                          <td style={{ padding: "8px 10px", textAlign: "center", fontSize: 11, color: C.txS }}>{c.format}</td>
                          <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: 700, color: C.g }}>{c.hours}</td>
                          <td style={{ padding: "8px 10px", fontSize: 11, color: C.txS }}>{famNames}<div style={{ fontSize: 10, color: C.txM, marginTop: 2 }}>{pgs} · {c.frequency}</div></td>
                          <td style={{ padding: "8px 10px", fontSize: 11, color: C.txS }}>{c.instructor}</td>
                        </tr>);
                      })}</tbody>
                    </table>)}
                  </div>
                </Crd>
              </div>);
            } catch (e) {
              return (<div style={{ padding: 40, textAlign: "center", color: C.r, fontSize: 13 }}>⚠️ Catalog Error: {String(e.message || e)}</div>);
            }
          })()}

          {trainingSubView === "list" && (<div>
          {/* Stats row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
            <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: C.g }}>{total}</div><div style={{ fontSize: 10, color: C.txM }}>คลาสทั้งหมด</div></Crd>
            <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: "#F59E0B" }}>{scheduled}</div><div style={{ fontSize: 10, color: C.txM }}>รออบรม</div></Crd>
            <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: "#10B981" }}>{completed}</div><div style={{ fontSize: 10, color: C.txM }}>เสร็จสิ้น</div></Crd>
            <Crd style={{ padding: 14, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 800, color: C.b }}>{totalAttendees}</div><div style={{ fontSize: 10, color: C.txM }}>คน × ครั้ง</div></Crd>
          </div>

          {/* Filters */}
          <Crd style={{ marginBottom: 12 }}>
            <div style={{ padding: 12, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input value={tsFilter.search} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { search: e.target.value })); }} placeholder="🔍 ค้นหา หัวข้อ / วิทยากร" style={{ padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", width: 220 }} />
              <select value={tsFilter.company} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { company: e.target.value })); }} style={{ padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                <option value="ALL">🏢 ทุกบริษัท</option>
                <option value="SYNTECH">SYNTECH</option>
                <option value="SYNINNO">SYNINNO</option>
              </select>
              <select value={tsFilter.status} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { status: e.target.value })); }} style={{ padding: "7px 10px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer" }}>
                <option value="ALL">📊 ทุกสถานะ</option>
                <option value="scheduled">📋 รออบรม</option>
                <option value="completed">✅ เสร็จสิ้น</option>
                <option value="archived">📦 ปิด</option>
              </select>
              <span style={{ fontSize: 11, color: C.txM }}>วันที่:</span>
              <input type="date" value={tsFilter.from} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { from: e.target.value })); }} style={{ padding: "6px 8px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
              <span style={{ fontSize: 11 }}>→</span>
              <input type="date" value={tsFilter.to} onChange={function(e){ setTsFilter(Object.assign({}, tsFilter, { to: e.target.value })); }} style={{ padding: "6px 8px", borderRadius: 6, border: "1.5px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
              <button onClick={function(){ setTsFilter({ company: "ALL", status: "ALL", from: "", to: "", search: "" }); }} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid " + C.border, background: "#fff", color: C.txM, fontFamily: ff, fontSize: 11, cursor: "pointer" }}>ล้าง filter</button>
              <span style={{ marginLeft: "auto", fontSize: 11, color: C.txM, fontWeight: 600 }}>แสดง {list.length} / {total} คลาส</span>
            </div>
          </Crd>

          {/* Session list */}
          <Crd>
            <CH>📚 ประวัติการอบรม</CH>
            <div style={{ padding: 10 }}>
              {list.length === 0 && <div style={{ padding: 40, textAlign: "center", color: C.txM, fontSize: 13 }}>
                <div style={{ fontSize: 48 }}>📭</div>
                <div style={{ marginTop: 8 }}>ยังไม่มี Training Session</div>
                <div style={{ fontSize: 11, marginTop: 4 }}>สร้างได้จากแท็บ Training ของพนักงาน → กดปุ่ม FM 14</div>
              </div>}
              {list.length > 0 && <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead><tr style={{ background: C.bL }}>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>📅 วันที่</th>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>📋 หัวข้อ</th>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>👨‍🏫 วิทยากร</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>🏢 บริษัท</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>👥 คน</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>📎 ไฟล์</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>⭐ คะแนน</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "2px solid " + C.border, fontSize: 11, color: C.txM }}>สถานะ</th>
                  </tr></thead>
                  <tbody>{list.map(function(s){
                    var nAtt = (s.attachments || []).length;
                    var avg = s.fm11 && s.fm11.overallAvg || 0;
                    return (<tr key={s.id} onClick={function(){ setSelectedTS(s.id); setTsTab("info"); }} style={{ cursor: "pointer", borderBottom: "1px solid " + C.bL }} onMouseEnter={function(e){ e.currentTarget.style.background = C.bL; }} onMouseLeave={function(e){ e.currentTarget.style.background = "transparent"; }}>
                      <td style={{ padding: "8px 10px", fontWeight: 600 }}>{s.date || "—"}</td>
                      <td style={{ padding: "8px 10px" }}>{s.topic}{s.time && <span style={{ fontSize: 10, color: C.txM, marginLeft: 6 }}>{s.time}</span>}</td>
                      <td style={{ padding: "8px 10px", color: C.txS }}>{s.instructor || "—"}</td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}><span style={{ fontSize: 10, fontWeight: 700, color: s.company === "SYNINNO" ? "#1FA9DF" : "#1D6B35" }}>{s.company}</span></td>
                      <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: 600 }}>{(s.attendees || []).length}</td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>{nAtt > 0 ? <span style={{ color: C.g, fontWeight: 600 }}>📎 {nAtt}</span> : <span style={{ color: C.txM }}>—</span>}</td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>{avg > 0 ? <span style={{ fontWeight: 700, color: avg >= 4 ? C.g : (avg >= 3 ? "#F59E0B" : C.r) }}>{avg.toFixed(1)}/5</span> : <span style={{ color: C.txM }}>—</span>}</td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>{statusBadge(s.status)}</td>
                    </tr>);
                  })}</tbody>
                </table>
              </div>}
            </div>
          </Crd>
          </div>)}
        </div>);
      })()}

      {view === "compDash" && (function(){
        var canSeeC = (role.canViewSalary && (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr" || effectiveRoleKey === "faMgr"));
        if (!canSeeC) return (<div style={{ maxWidth: "100%", margin: "40px auto", padding: 30, textAlign: "center", color: C.txM, fontSize: 13 }}>🔒 {lang === "en" ? "No permission" : "ไม่มีสิทธิ์เข้าหน้านี้"}</div>);

        var active = emps.filter(function(e){ return !(e.resign && e.resign.date); });
        var costs = active.map(function(e){ return Object.assign({ emp: e }, calcEmpCost(e, companyBenefits, active)); });
        var totals = costs.reduce(function(s, c){
          s.cashMonth += c.cashMonth; s.benefitMonth += c.benefitMonth;
          s.benefitYear += c.benefitYear; s.benefitOneTime += c.benefitOneTime;
          s.bonusYear += c.bonusYear; s.totalYear += c.totalYear;
          return s;
        }, { cashMonth: 0, benefitMonth: 0, benefitYear: 0, benefitOneTime: 0, bonusYear: 0, totalYear: 0 });
        var totalMonth = totals.cashMonth + totals.benefitMonth;
        var n = active.length || 1;
        var avgCostPerHead = totals.totalYear / n;
        var benefitShare = totals.totalYear > 0 ? ((totals.benefitMonth * 12 + totals.benefitYear + totals.benefitOneTime) / totals.totalYear * 100) : 0;

        // By dept
        var byDept = {};
        costs.forEach(function(c){
          var d = c.emp.dept || "—";
          if (!byDept[d]) byDept[d] = { count: 0, totalYear: 0, cashMonth: 0, benefitYear: 0 };
          byDept[d].count++;
          byDept[d].totalYear += c.totalYear;
          byDept[d].cashMonth += c.cashMonth;
          byDept[d].benefitYear += c.benefitYear + (c.benefitMonth * 12) + c.benefitOneTime;
        });
        var deptRows = Object.keys(byDept).sort(function(a,b){ return byDept[b].totalYear - byDept[a].totalYear; });

        // By company
        var byComp = {};
        costs.forEach(function(c){
          var co = c.emp.company || "—";
          if (!byComp[co]) byComp[co] = { count: 0, totalYear: 0 };
          byComp[co].count++;
          byComp[co].totalYear += c.totalYear;
        });
        var compRows = Object.keys(byComp).sort(function(a,b){ return byComp[b].totalYear - byComp[a].totalYear; });

        // By level
        var byLv = {};
        costs.forEach(function(c){
          var lv = c.emp.lv || "—";
          if (!byLv[lv]) byLv[lv] = { count: 0, totalYear: 0 };
          byLv[lv].count++;
          byLv[lv].totalYear += c.totalYear;
        });
        var lvRows = Object.keys(byLv).sort(function(a,b){ return byLv[b].totalYear - byLv[a].totalYear; });

        // By BU — แสดงครบ 5 BUs เสมอ เรียง SE→SS→SN→KT→SH (Synergy rule)
        var byBU = {};
        BU_LIST.forEach(function(bu){ byBU[bu] = { count: 0, totalYear: 0, headFraction: 0 }; });
        var unassigned = { count: 0, totalYear: 0, headFraction: 0 };
        costs.forEach(function(c){
          var allocs = (c.emp.buAllocations || []);
          if (allocs.length === 0) {
            unassigned.count++; unassigned.totalYear += c.totalYear; unassigned.headFraction += 1;
            return;
          }
          allocs.forEach(function(a){
            var bu = normalizeBU(a.bu);
            if (!bu || !byBU[bu]) return;
            var pct = (Number(a.pct) || 0) / 100;
            byBU[bu].count++;
            byBU[bu].totalYear += c.totalYear * pct;
            byBU[bu].headFraction += pct;
          });
        });
        // เรียงตาม BU_LIST (SE→SS→SN→KT→SH) — ไม่เรียงตาม cost
        var buRows = BU_LIST.slice();
        if (unassigned.count > 0) { byBU["(ยังไม่ระบุ BU)"] = unassigned; buRows.push("(ยังไม่ระบุ BU)"); }

        // By Group
        var byGroup = {};
        costs.forEach(function(c){
          var g = c.emp.group || "(ไม่มี Group)";
          if (!byGroup[g]) byGroup[g] = { count: 0, totalYear: 0 };
          byGroup[g].count++;
          byGroup[g].totalYear += c.totalYear;
        });
        var groupRows = Object.keys(byGroup).sort(function(a,b){ return byGroup[b].totalYear - byGroup[a].totalYear; });

        // Benefit utilization — derived จาก companyBenefits catalog
        var benefitUsage = {};
        companyBenefits.forEach(function(b){
          var eligibleCount = 0; var totalYear = 0;
          if (b.costType === "total") {
            // งบรวม — ราคาเดียวไม่ขึ้นกับจำนวนคน
            eligibleCount = countEligible(b, active);
            var totalAmt = Number(b.amount) || 0;
            totalYear = (b.freq === "monthly") ? totalAmt * 12 : totalAmt;
          } else {
            active.forEach(function(e){
              var isEligible = (b.scope === "all") || ((b.empIds || []).indexOf(e.id) >= 0);
              if (!isEligible) return;
              eligibleCount++;
              var amt = resolveBenefitAmount(b, e);
              if (b.freq === "monthly") totalYear += amt * 12;
              else totalYear += amt;
            });
          }
          benefitUsage[b.name] = { count: eligibleCount, totalYear: totalYear, cat: b.cat, b: b };
        });
        var benefitRows = Object.keys(benefitUsage).sort(function(a,b){ return benefitUsage[b].totalYear - benefitUsage[a].totalYear; });

        // Top 10 most expensive employees (by total annual cost)
        var topExpensive = costs.slice().sort(function(a,b){ return b.totalYear - a.totalYear; }).slice(0, 10);

        // Headcount cost projection helpers
        var avgYearlyCost = avgCostPerHead;

        function exportComp(){
          var rows = costs.map(function(c){
            return {
              "รหัส": c.emp.ec, "ชื่อ": c.emp.name, "บริษัท": c.emp.company || "",
              "แผนก": c.emp.dept || "", "ตำแหน่ง": c.emp.pos || "", "ระดับ": c.emp.lv || "",
              "เงินเดือน": c.emp.sal || 0, "ค่าตำแหน่ง": c.emp.pa || 0, "เบี้ยขยัน": c.emp.dil || 0,
              "Cash/เดือน": c.cashMonth, "Benefit/เดือน": c.benefitMonth,
              "Benefit/ปี": c.benefitYear, "Benefit ครั้งเดียว": c.benefitOneTime,
              "โบนัส/ปี": c.bonusYear, "Total Year (CTC)": c.totalYear,
              "จำนวนสวัสดิการ": (c.emp.benefits || []).filter(function(b){ return b.eligible !== false; }).length,
            };
          });
          var ws = XLSX.utils.json_to_sheet(rows);
          var wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Comp & Benefit");
          XLSX.writeFile(wb, "Compensation_Dashboard_" + new Date().toISOString().slice(0,10) + ".xlsx");
        }

        // ── Export Catalog เป็น Excel ──
        function exportCatalog(){
          var rows = companyBenefits.map(function(b){
            // ผูก empIds → empCodes (อ่านง่ายเวลาแก้ใน Excel)
            var empCodes = (b.empIds || []).map(function(id){ var em = emps.find(function(x){ return x.id === id; }); return em ? em.ec : ""; }).filter(function(x){ return x; }).join(", ");
            var t1 = (b.tiers || [])[0] || {}; var t2 = (b.tiers || [])[1] || {}; var t3 = (b.tiers || [])[2] || {};
            return {
              "ID": b.id || "",
              "Icon": b.icon || "",
              "Name": b.name || "",
              "Category": b.cat || "",
              "Amount": b.formula ? "" : (Number(b.amount) || 0),
              "Frequency": b.freq || "",
              "Cost Type": b.costType || "perPerson",
              "Formula": b.formula || "",
              "Scope": b.scope || "all",
              "Selected EmpCodes": empCodes,
              "Tier1_Match": (t1.match || []).join(", "),
              "Tier1_Amount": t1.amount || "",
              "Tier1_Label": t1.label || "",
              "Tier2_Match": (t2.match || []).join(", "),
              "Tier2_Amount": t2.amount || "",
              "Tier2_Label": t2.label || "",
              "Tier3_Match": (t3.match || []).join(", "),
              "Tier3_Amount": t3.amount || "",
              "Tier3_Label": t3.label || "",
            };
          });
          if (rows.length === 0) { alert("Catalog ว่าง — ยังไม่มีรายการให้ export"); return; }
          var ws = XLSX.utils.json_to_sheet(rows);
          var wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "BenefitCatalog");
          XLSX.writeFile(wb, "Benefit_Catalog_" + new Date().toISOString().slice(0,10) + ".xlsx");
        }

        // ── Import Catalog จาก Excel — replace ของเดิมหลัง confirm ──
        function importCatalog(evt){
          var file = evt.target.files && evt.target.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function(ev){
            try {
              var wb = XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
              var ws = wb.Sheets[wb.SheetNames[0]];
              var rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
              if (rows.length === 0) { alert("ไฟล์ว่าง"); evt.target.value = ""; return; }
              if (!confirm("Import " + rows.length + " รายการ?\n⚠️ การ import จะแทนที่ catalog ปัจจุบันทั้งหมด")) { evt.target.value = ""; return; }
              var imported = rows.map(function(r){
                var empCodes = String(r["Selected EmpCodes"] || "").split(",").map(function(s){ return s.trim(); }).filter(function(x){ return x; });
                var empIds = empCodes.map(function(ec){ var em = emps.find(function(x){ return x.ec === ec; }); return em ? em.id : null; }).filter(function(x){ return x; });
                var tiers = [];
                [1,2,3].forEach(function(i){
                  var match = String(r["Tier" + i + "_Match"] || "").split(",").map(function(s){ return s.trim(); }).filter(function(x){ return x; });
                  var amt = Number(r["Tier" + i + "_Amount"]) || 0;
                  if (match.length > 0 && amt > 0) {
                    tiers.push({ match: match, amount: amt, label: r["Tier" + i + "_Label"] || "" });
                  }
                });
                return {
                  id: r["ID"] || "ben_" + Math.random().toString(36).slice(2,9),
                  icon: r["Icon"] || "🎁",
                  name: r["Name"] || "",
                  cat: r["Category"] || "perks",
                  amount: Number(r["Amount"]) || 0,
                  freq: r["Frequency"] || "monthly",
                  costType: r["Cost Type"] || "perPerson",
                  formula: r["Formula"] || "",
                  scope: r["Scope"] || "all",
                  empIds: empIds,
                  tiers: tiers.length > 0 ? tiers : undefined,
                };
              }).filter(function(b){ return b.name; });
              setCompanyBenefits(imported);
              alert("✓ Import สำเร็จ " + imported.length + " รายการ");
            } catch(err){
              alert("Import ผิดพลาด: " + (err.message || err));
              console.error(err);
            }
            evt.target.value = "";
          };
          reader.readAsArrayBuffer(file);
        }

        function KPI(props) {
          return (<div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 }}>{props.label}</div>
            <div style={{ fontSize: 22, fontWeight: 600, color: props.color || C.tx, letterSpacing: "-0.02em" }}>{props.value}</div>
            {props.sub && <div style={{ fontSize: 11, color: C.txS, marginTop: 4 }}>{props.sub}</div>}
          </div>);
        }

        return (<div style={{ maxWidth: "100%", margin: "0 auto", padding: "20px 24px 60px" }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 12, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>{lang === "en" ? "Cost Analytics" : "วิเคราะห์ต้นทุน"}</div>
              <div style={{ fontSize: 22, fontWeight: 500, color: C.tx, letterSpacing: "-0.01em" }}>💰 {lang === "en" ? "Compensation & Welfare Dashboard" : "Dashboard เงินเดือนและสวัสดิการ"}</div>
              <div style={{ fontSize: 12, color: C.txM, marginTop: 4 }}>{n} {lang === "en" ? "active employees · CTC = Cost-to-Company (cash + benefits + bonus)" : "พนักงาน active · CTC = ต้นทุนรวมต่อปี (เงินเดือน + สวัสดิการ + โบนัส)"}</div>
            </div>
            <button onClick={exportComp} style={{ padding: "8px 16px", background: C.tx, color: "#fff", border: "1px solid " + C.tx, borderRadius: 6, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer" }}>
              📊 Export Excel
            </button>
          </div>

          {/* KPI Row 1 */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 14 }}>
            <KPI label={lang === "en" ? "Monthly Cash" : "Cash ต่อเดือน"} value={"฿" + Math.round(totals.cashMonth).toLocaleString()} sub={lang === "en" ? "salary + allowances" : "เงินเดือน + ค่าตำแหน่ง + เบี้ย"} color={C.g} />
            <KPI label={lang === "en" ? "Annual Benefits" : "สวัสดิการต่อปี"} value={"฿" + Math.round(totals.benefitMonth * 12 + totals.benefitYear + totals.benefitOneTime).toLocaleString()} sub={Math.round(benefitShare) + "% " + (lang === "en" ? "of total CTC" : "ของ total CTC")} color="#185FA5" />
            <KPI label={lang === "en" ? "Annual Bonus" : "โบนัสต่อปี"} value={"฿" + Math.round(totals.bonusYear).toLocaleString()} sub={(totals.bonusYear / Math.max(1, totals.cashMonth) * (1 / 12)).toFixed(1) + " " + (lang === "en" ? "× monthly cash" : "× cash/เดือน")} color="#BA7517" />
            <KPI label={lang === "en" ? "Total CTC / Year" : "Total CTC ต่อปี"} value={"฿" + Math.round(totals.totalYear).toLocaleString()} sub={"~฿" + Math.round(avgCostPerHead).toLocaleString() + " / " + (lang === "en" ? "head" : "คน")} color={C.tx} />
          </div>

          {/* KPI Row 2 — projections / planning */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 18 }}>
            <KPI label={lang === "en" ? "+1 Headcount Cost" : "เพิ่ม +1 คน"} value={"฿" + Math.round(avgYearlyCost).toLocaleString()} sub={lang === "en" ? "avg new hire cost / year" : "ตามต้นทุนเฉลี่ย / ปี"} color={C.o} />
            <KPI label={lang === "en" ? "+5 Headcount" : "เพิ่ม +5 คน"} value={"฿" + Math.round(avgYearlyCost * 5).toLocaleString()} sub={lang === "en" ? "estimated annual" : "ประมาณการต่อปี"} color={C.o} />
            <KPI label={lang === "en" ? "10% Salary Hike" : "ขึ้นเงิน 10%"} value={"+฿" + Math.round(totals.cashMonth * 12 * 0.1).toLocaleString()} sub={lang === "en" ? "additional / year" : "ต่อปี (ทั้งบริษัท)"} color={C.r} />
            <KPI label={lang === "en" ? "Benefit / Person / Mo" : "สวัสดิการ/คน/เดือน"} value={"฿" + Math.round(totals.benefitMonth / n).toLocaleString()} sub={lang === "en" ? "active monthly only" : "เฉพาะรายเดือน"} color="#185FA5" />
          </div>

          {/* Row: By Dept + By Company + By Level */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 12, marginBottom: 14 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🏢 {lang === "en" ? "Cost by Department" : "ต้นทุนตามแผนก"}</div>
              {deptRows.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 10 }}>—</div> :
                deptRows.slice(0, 8).map(function(d){
                  var pct = totals.totalYear ? (byDept[d].totalYear / totals.totalYear * 100) : 0;
                  return (<div key={d} style={{ padding: "5px 0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ color: C.tx }}>{d} <span style={{ color: C.txM, fontSize: 10 }}>({byDept[d].count})</span></span>
                      <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>฿{Math.round(byDept[d].totalYear).toLocaleString()} <span style={{ color: C.txM, fontWeight: 400, fontSize: 10 }}>· {pct.toFixed(1)}%</span></span>
                    </div>
                    <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: C.g }} />
                    </div>
                  </div>);
                })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🏛️ {lang === "en" ? "By Company" : "ตามบริษัท"}</div>
              {compRows.map(function(co){
                var pct = totals.totalYear ? (byComp[co].totalYear / totals.totalYear * 100) : 0;
                return (<div key={co} style={{ padding: "5px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                    <span style={{ color: C.tx }}>{co} <span style={{ color: C.txM, fontSize: 10 }}>({byComp[co].count})</span></span>
                    <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>฿{Math.round(byComp[co].totalYear).toLocaleString()}</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: "#185FA5" }} />
                  </div>
                </div>);
              })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🎯 {lang === "en" ? "By Level (PG)" : "ตามระดับ (PG)"}</div>
              {lvRows.slice(0, 8).map(function(lv){
                var pct = totals.totalYear ? (byLv[lv].totalYear / totals.totalYear * 100) : 0;
                return (<div key={lv} style={{ padding: "5px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                    <span style={{ color: C.tx }}>{lv} <span style={{ color: C.txM, fontSize: 10 }}>({byLv[lv].count})</span></span>
                    <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>฿{Math.round(byLv[lv].totalYear).toLocaleString()}</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: "#7B3FA0" }} />
                  </div>
                </div>);
              })}
            </div>
          </div>

          {/* Row: By BU (matrix allocation) + By Group */}
          <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 12, marginBottom: 14 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 4 }}>🎯 {lang === "en" ? "Cost by BU" : "ต้นทุนตาม BU"}</div>
              <div style={{ fontSize: 10, color: C.txM, marginBottom: 10, fontStyle: "italic" }}>{lang === "en" ? "Cost is prorated by employee % allocation across BUs" : "ต้นทุนถูกหารตาม % allocation ของพนักงาน — 1 คนกระจายเข้า BU ตาม %"}</div>
              {buRows.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>—</div> :
                buRows.map(function(bu){
                  var totalAllBU = buRows.reduce(function(s, x){ return s + byBU[x].totalYear; }, 0);
                  var pct = totalAllBU ? (byBU[bu].totalYear / totalAllBU * 100) : 0;
                  var bColor = buColor(bu);
                  var bCode = buCode(bu);
                  var hasData = byBU[bu].count > 0;
                  return (<div key={bu} style={{ padding: "5px 0", opacity: hasData ? 1 : 0.55 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ color: C.tx, fontWeight: 600 }}>
                        <span style={{ display: "inline-block", padding: "1px 6px", background: bColor, color: bCode === "SN" ? "#000" : "#fff", borderRadius: 3, fontSize: 9.5, fontWeight: 700, marginRight: 5 }}>{bCode}</span>
                        {bu} <span style={{ color: C.txM, fontSize: 10, fontWeight: 400 }}>({byBU[bu].count} คน · {byBU[bu].headFraction.toFixed(1)} FTE)</span>
                      </span>
                      <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>฿{Math.round(byBU[bu].totalYear).toLocaleString()} <span style={{ color: C.txM, fontWeight: 400, fontSize: 10 }}>· {pct.toFixed(1)}%</span></span>
                    </div>
                    <div style={{ height: 5, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: bColor }} />
                    </div>
                  </div>);
                })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🧭 {lang === "en" ? "By Group" : "ตาม Group"}</div>
              {groupRows.length === 0 || (groupRows.length === 1 && groupRows[0] === "(ไม่มี Group)") ? (
                <div style={{ fontSize: 11, color: C.txM, textAlign: "center", padding: 20, fontStyle: "italic" }}>ยังไม่มีข้อมูล Group — ใส่ field "Group" ในแท็บ Profile→Info</div>
              ) : groupRows.slice(0, 8).map(function(g){
                var pct = totals.totalYear ? (byGroup[g].totalYear / totals.totalYear * 100) : 0;
                return (<div key={g} style={{ padding: "5px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                    <span style={{ color: C.tx }}>{g} <span style={{ color: C.txM, fontSize: 10 }}>({byGroup[g].count})</span></span>
                    <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>฿{Math.round(byGroup[g].totalYear).toLocaleString()}</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: "#0F6E56" }} />
                  </div>
                </div>);
              })}
            </div>
          </div>

          {/* Row: Top 10 expensive + Benefit usage */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>💎 {lang === "en" ? "Top 10 Most Expensive" : "Top 10 ต้นทุนสูงสุด"}</div>
              {topExpensive.map(function(c, i){
                return (<div key={c.emp.id} onClick={function(){ setView("main"); setSelId(c.emp.id); setTab("comp"); }} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: i === topExpensive.length - 1 ? "none" : "1px solid " + C.border, cursor: "pointer" }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: C.txM, fontWeight: 700, minWidth: 18 }}>{i + 1}</span>
                    <div>
                      <div style={{ fontSize: 12, color: C.tx, fontWeight: 500 }}>{c.emp.name}</div>
                      <div style={{ fontSize: 10, color: C.txS }}>{c.emp.dept || "—"} · {c.emp.pos || "—"}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 12, color: C.tx, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>฿{Math.round(c.totalYear).toLocaleString()}</div>
                    <div style={{ fontSize: 9.5, color: C.txS }}>cash ฿{Math.round(c.cashMonth).toLocaleString()}/เดือน</div>
                  </div>
                </div>);
              })}
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 12 }}>🛡️ {lang === "en" ? "Benefit Utilization" : "สวัสดิการที่ใช้"}</div>
              {benefitRows.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>—</div> :
                benefitRows.slice(0, 10).map(function(bn){
                  var b = benefitUsage[bn]; var meta = BENEFIT_CATEGORIES[b.cat] || BENEFIT_CATEGORIES.perks;
                  var pct = (b.count / n) * 100;
                  return (<div key={bn} style={{ padding: "5px 0", borderBottom: "1px solid " + C.border }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ color: C.tx }}><span style={{ color: meta.color }}>{meta.icon}</span> {bn}</span>
                      <span style={{ color: C.tx, fontWeight: 600, fontVariantNumeric: "tabular-nums", fontSize: 11 }}>฿{Math.round(b.totalYear).toLocaleString()}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: C.txS, marginBottom: 3 }}>
                      <span>{b.count} / {n} {lang === "en" ? "covered" : "คน"} ({pct.toFixed(0)}%)</span>
                    </div>
                    <div style={{ height: 3, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: meta.color }} />
                    </div>
                  </div>);
                })}
            </div>
          </div>

          {/* ═══ COMPANY BENEFIT CATALOG MANAGEMENT ═══ */}
          <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16, marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.tx, letterSpacing: "-0.005em" }}>📋 Company Benefit Catalog</div>
                <div style={{ fontSize: 11, color: C.txM, marginTop: 2 }}>{lang === "en" ? "Master list of all benefits offered by the company. Add/edit/scope here — applies to all employees automatically." : "รายการสวัสดิการของบริษัทที่ admin จัดการกลาง · เพิ่ม/แก้/เลือกผู้รับ ได้ที่นี่ที่เดียว"}</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={function(){ exportCatalog(); }} title="Export catalog เป็น Excel" style={{ padding: "7px 14px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 6, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer" }}>
                  📥 Export
                </button>
                <button onClick={function(){ var inp = document.getElementById("catalog-import-file"); if (inp) inp.click(); }} title="Import catalog จาก Excel (จะ replace ของเดิม)" style={{ padding: "7px 14px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 6, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer" }}>
                  📤 Import
                </button>
                <input id="catalog-import-file" type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={importCatalog} />
                <button onClick={function(){
                  setBenefitModal({ mode: "add", item: { id: "ben_" + Math.random().toString(36).slice(2,9), name: "", cat: "perks", amount: 0, freq: "monthly", icon: "🎁", scope: "all", empIds: [], costType: "perPerson", tiers: [] } });
                }} style={{ padding: "7px 14px", background: C.g, color: "#fff", border: "none", borderRadius: 6, fontFamily: ff, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  + {lang === "en" ? "Add Benefit" : "เพิ่มสวัสดิการ"}
                </button>
              </div>
            </div>
            <div style={{ overflow: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: C.bL }}>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>Benefit</th>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>หมวด</th>
                    <th style={{ padding: "8px 10px", textAlign: "right", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>จำนวนเงิน</th>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>ความถี่</th>
                    <th style={{ padding: "8px 10px", textAlign: "left", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>ผู้ได้รับ</th>
                    <th style={{ padding: "8px 10px", textAlign: "right", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>รวม/ปี</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", borderBottom: "1px solid " + C.border, fontSize: 10, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", width: 110 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {companyBenefits.map(function(b){
                    var meta = BENEFIT_CATEGORIES[b.cat] || BENEFIT_CATEGORIES.perks;
                    var eligibleCount = (b.scope === "all") ? n : (b.empIds || []).length;
                    var usage = benefitUsage[b.name] || { totalYear: 0 };
                    return (<tr key={b.id} style={{ borderBottom: "1px solid " + C.bL }}>
                      <td style={{ padding: "8px 10px" }}>
                        <span style={{ fontSize: 14, marginRight: 6 }}>{b.icon || meta.icon}</span>
                        <span style={{ color: C.tx, fontWeight: 500 }}>{b.name}</span>
                        {b.formula && <span style={{ fontSize: 9.5, color: C.txM, marginLeft: 6, fontStyle: "italic" }}>(สูตร)</span>}
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <span style={{ padding: "1px 8px", background: meta.color + "15", color: meta.color, borderRadius: 10, fontSize: 10.5, fontWeight: 600 }}>{meta.icon} {meta.l}</span>
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: C.tx, fontWeight: 600 }}>
                        {b.tiers && b.tiers.length > 0 ? (
                          <div style={{ fontSize: 10.5 }}>
                            {b.tiers.map(function(t, ti){
                              return (<div key={ti} title={t.label} style={{ color: C.tx }}>
                                <span style={{ fontSize: 9, color: C.txM }}>{t.label || ("Tier " + (ti+1))}:</span>
                                <span style={{ marginLeft: 4, fontWeight: 700 }}>฿{Number(t.amount).toLocaleString()}</span>
                              </div>);
                            })}
                          </div>
                        ) : b.formula ? <span style={{ fontSize: 10.5, color: C.txM, fontStyle: "italic" }}>{b.formula === "pvd" ? "PVD% × เงินเดือน" : b.formula === "sso" ? "5% (≤750)" : "0.2%"}</span> : "฿" + (Number(b.amount)||0).toLocaleString()}
                        {b.costType === "total" && <div style={{ fontSize: 9, color: "#92400E", fontWeight: 700, marginTop: 1 }}>👥 งบรวม (ทีม)</div>}
                      </td>
                      <td style={{ padding: "8px 10px", color: C.txS, fontSize: 11.5 }}>{(BENEFIT_FREQ[b.freq] || BENEFIT_FREQ.monthly).l}</td>
                      <td style={{ padding: "8px 10px" }}>
                        {b.scope === "all" ? (
                          <span style={{ padding: "2px 9px", background: C.gL, color: C.g, borderRadius: 10, fontSize: 10.5, fontWeight: 700 }}>ทุกคน · {n}</span>
                        ) : (
                          <span style={{ padding: "2px 9px", background: "#FEF3C7", color: "#92400E", borderRadius: 10, fontSize: 10.5, fontWeight: 700 }}>เฉพาะ {eligibleCount} คน</span>
                        )}
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: meta.color, fontWeight: 700 }}>฿{Math.round(usage.totalYear).toLocaleString()}</td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>
                        <button onClick={function(){ setBenefitModal({ mode: "edit", item: Object.assign({}, b) }); }} style={{ padding: "3px 8px", background: "transparent", color: C.tx, border: "1px solid " + C.border, borderRadius: 4, fontFamily: ff, fontSize: 10.5, cursor: "pointer", marginRight: 4 }}>✏️ แก้</button>
                        <button onClick={function(){
                          if (!confirm("ลบสวัสดิการ \"" + b.name + "\"?\n(ของพนักงานทุกคนที่ได้รับ จะหายทั้งหมด)")) return;
                          setCompanyBenefits(function(prev){ return prev.filter(function(x){ return x.id !== b.id; }); });
                        }} style={{ padding: "3px 8px", background: "transparent", color: C.r, border: "1px solid " + C.r + "55", borderRadius: 4, fontFamily: ff, fontSize: 10.5, cursor: "pointer" }}>✕ ลบ</button>
                      </td>
                    </tr>);
                  })}
                </tbody>
              </table>
            </div>
            {companyBenefits.length === 0 && <div style={{ padding: 30, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีสวัสดิการใน catalog — กดปุ่ม "+ เพิ่มสวัสดิการ"</div>}
          </div>

          <div style={{ marginTop: 14, fontSize: 10.5, color: C.txM, textAlign: "center", fontStyle: "italic", lineHeight: 1.6 }}>
            {lang === "en"
              ? "CTC = Annual Cash + (Monthly Benefits × 12) + Yearly Benefits + One-time Benefits + Bonus · Click any row to see employee detail"
              : "CTC = Cash×12 + (สวัสดิการรายเดือน×12) + สวัสดิการรายปี + ครั้งเดียว + โบนัส · กดที่ Top 10 เพื่อเปิดหน้าพนักงาน"}
          </div>
        </div>);
      })()}

      {/* ═══ HR STRATEGIC DASHBOARD — รวม 5 หัวข้อใหญ่สำหรับ CEO/Board ═══ */}
      {view === "hrStrategic" && (function(){
        var canSeeHR = (effectiveRoleKey === "admin" || effectiveRoleKey === "ceo" || effectiveRoleKey === "hrMgr");
        if (!canSeeHR) return (<div style={{ maxWidth: "100%", margin: "40px auto", padding: 30, textAlign: "center", color: C.txM, fontSize: 13 }}>🔒 ไม่มีสิทธิ์</div>);

        var todayD = new Date();
        var active = emps.filter(function(e){ return !(e.resign && e.resign.date); });
        var resigned = emps.filter(function(e){ return e.resign && e.resign.date; });
        var totalEmps = emps.length;

        // ────────── 1. HEADCOUNT ──────────
        var byDept = {};
        active.forEach(function(e){ var d = e.dept || "—"; byDept[d] = (byDept[d]||0) + 1; });
        var deptRows = Object.keys(byDept).sort(function(a,b){ return byDept[b] - byDept[a]; });

        // Generation
        var byGen = {};
        active.forEach(function(e){
          var g = getGeneration(e.dob) || "ไม่ระบุ";
          byGen[g] = (byGen[g]||0) + 1;
        });
        var genRows = Object.keys(byGen).sort(function(a,b){ return byGen[b] - byGen[a]; });

        // Salary Budget vs Actual
        var actualSalByDept = {};
        active.forEach(function(e){ var d = e.dept || "—"; actualSalByDept[d] = (actualSalByDept[d]||0) + ((Number(e.sal)||0) + (Number(e.pa)||0) + (Number(e.dil)||0)) * 12; });
        var totalActualSal = Object.keys(actualSalByDept).reduce(function(s,k){ return s + actualSalByDept[k]; }, 0);
        var totalBudget = Object.keys(deptBudgets).reduce(function(s,k){ return s + (Number(deptBudgets[k]) || 0); }, 0);

        // ────────── 2. RETENTION ──────────
        // Turnover trend last 12 months
        var monthBuckets = [];
        for (var mi = 11; mi >= 0; mi--) {
          var dM = new Date(todayD.getFullYear(), todayD.getMonth() - mi, 1);
          var key = dM.getFullYear() + "-" + String(dM.getMonth() + 1).padStart(2, "0");
          monthBuckets.push({ key: key, label: ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."][dM.getMonth()] + " " + (dM.getFullYear() + 543).toString().slice(-2), count: 0, rate: 0 });
        }
        resigned.forEach(function(e){
          if (!e.resign.date) return;
          var k = e.resign.date.slice(0, 7);
          var b = monthBuckets.find(function(x){ return x.key === k; });
          if (b) b.count++;
        });
        monthBuckets.forEach(function(b){ b.rate = totalEmps > 0 ? (b.count / totalEmps * 100) : 0; });
        var maxMonth = monthBuckets.reduce(function(m, b){ return Math.max(m, b.count); }, 1);
        // 12-month total turnover
        var turnover12mo = monthBuckets.reduce(function(s, b){ return s + b.count; }, 0);
        var turnoverRate12mo = totalEmps > 0 ? (turnover12mo / totalEmps * 100) : 0;
        // QTD turnover (last 3 months)
        var turnoverQTD = monthBuckets.slice(-3).reduce(function(s, b){ return s + b.count; }, 0);
        // Stay rate (>1 yr tenure)
        var stayCount = active.filter(function(e){
          if (!e.sd) return false;
          var yrs = (todayD - new Date(e.sd)) / (365.25 * 86400000);
          return yrs >= 1;
        }).length;
        var stayRate = active.length > 0 ? (stayCount / active.length * 100) : 0;
        // Top resign reasons
        var byReason = {};
        resigned.forEach(function(e){ var r = e.resign.reason || "—"; byReason[r] = (byReason[r]||0) + 1; });
        var reasonRows = Object.keys(byReason).sort(function(a,b){ return byReason[b] - byReason[a]; });

        // ────────── 3. RECRUITMENT ──────────
        // Time to Fill — avg days from recruitmentStartDate to sd
        var ttfDays = []; var costList = []; var sourceCount = {};
        active.concat(resigned).forEach(function(e){
          if (e.recruitmentStartDate && e.sd) {
            var d = (new Date(e.sd) - new Date(e.recruitmentStartDate)) / 86400000;
            if (d > 0 && d < 365) ttfDays.push(d);
          }
          if (Number(e.hireCost) > 0) costList.push(Number(e.hireCost));
          if (e.hireSource) sourceCount[e.hireSource] = (sourceCount[e.hireSource]||0) + 1;
        });
        var avgTTF = ttfDays.length > 0 ? Math.round(ttfDays.reduce(function(s,d){ return s+d; }, 0) / ttfDays.length) : 0;
        var avgCost = costList.length > 0 ? Math.round(costList.reduce(function(s,c){ return s+c; }, 0) / costList.length) : 0;
        var totalCost = costList.reduce(function(s,c){ return s+c; }, 0);
        var sourceRows = Object.keys(sourceCount).sort(function(a,b){ return sourceCount[b] - sourceCount[a]; });

        // ────────── 4. PRODUCTIVITY ──────────
        // Revenue per employee
        var totalRevenue = Object.keys(companyRevenue).reduce(function(s,k){ return s + (Number(companyRevenue[k])||0); }, 0);
        var revPerEmp = active.length > 0 ? Math.round(totalRevenue / active.length) : 0;
        // Absenteeism — sick + personal leaves last 90 days
        var absDays = 0; var absCount = 0;
        var ago90 = new Date(todayD.getTime() - 90*86400000);
        active.forEach(function(e){
          (e.leaves || []).forEach(function(l){
            if (!l.dt) return; if (new Date(l.dt) < ago90) return;
            if (l.tp === "sick" || l.tp === "personal" || l.tp === "ลาป่วย" || l.tp === "ลากิจ") {
              absDays += (Number(l.days) || 1); absCount++;
            }
          });
        });
        var avgAbsRate = active.length > 0 ? (absDays / active.length).toFixed(1) : 0;
        // Training hours per person
        var trainHrTotal = 0; var trainPplCount = 0;
        active.forEach(function(e){
          var hrs = (e.trn || []).reduce(function(s,t){ return s + (Number(t.hr)||0); }, 0);
          if (hrs > 0) { trainHrTotal += hrs; trainPplCount++; }
        });
        var avgTrainHr = active.length > 0 ? (trainHrTotal / active.length).toFixed(1) : 0;

        // ────────── 5. HR ACTION PLAN ──────────
        // Sort by start date
        var planSorted = hrActionPlan.slice().sort(function(a,b){ return (a.startDate || "").localeCompare(b.startDate || ""); });

        function KPI(props) {
          return (<div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ fontSize: 10.5, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 5 }}>{props.label}</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: props.color || C.tx, letterSpacing: "-0.02em" }}>{props.value}</div>
            {props.sub && <div style={{ fontSize: 10.5, color: C.txS, marginTop: 3 }}>{props.sub}</div>}
          </div>);
        }
        function SectionHead(num, icon, title, desc) {
          return (<div style={{ marginTop: 22, marginBottom: 12, paddingBottom: 8, borderBottom: "2px solid " + C.border }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: C.g }}>{num}.</span>
              <span style={{ fontSize: 17, fontWeight: 700, color: C.tx }}>{icon} {title}</span>
            </div>
            {desc && <div style={{ fontSize: 11.5, color: C.txM, marginTop: 4, marginLeft: 32 }}>{desc}</div>}
          </div>);
        }

        function addPlanItem() {
          setHrActionPlan(function(p){ return p.concat([{ id: uid(), title: "", desc: "", owner: "", startDate: "", endDate: "", status: "planned", color: "#185FA5" }]); });
        }
        function updPlanItem(id, k, v) {
          setHrActionPlan(function(p){ return p.map(function(x){ return x.id === id ? Object.assign({}, x, (function(o){ o[k] = v; return o; })({})) : x; }); });
        }
        function rmPlanItem(id) {
          if (!confirm("ลบ priority นี้?")) return;
          setHrActionPlan(function(p){ return p.filter(function(x){ return x.id !== id; }); });
        }

        return (<div style={{ maxWidth: "100%", margin: "0 auto", padding: "20px 24px 60px" }}>
          {/* Header */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 12, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>HR Analytics</div>
            <div style={{ fontSize: 22, fontWeight: 600, color: C.tx, letterSpacing: "-0.01em" }}>📋 HR Strategic Dashboard</div>
            <div style={{ fontSize: 12, color: C.txM, marginTop: 4 }}>5 หัวข้อรายงานที่ CEO/Board ถามบ่อย — ข้อมูลอัปเดตอัตโนมัติจากระบบ · {todayD.toLocaleDateString("th-TH", {year:"numeric",month:"long",day:"numeric"})}</div>
          </div>

          {/* ═══ 1. HEADCOUNT ═══ */}
          {SectionHead(1, "👥", "Headcount Overview", "ภาพรวมกำลังคน · จำนวน · Generation · งบเงินเดือน")}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
            <KPI label="Total Active" value={active.length + " คน"} sub={resigned.length + " คนลาออก"} color={C.g} />
            <KPI label="แผนกทั้งหมด" value={deptRows.length} sub={"กระจายใน " + Object.keys(byGen).length + " Gen"} />
            <KPI label="Salary Cost / ปี" value={"฿" + Math.round(totalActualSal).toLocaleString()} sub={totalBudget > 0 ? ((totalActualSal / totalBudget * 100).toFixed(0) + "% ของงบ ฿" + Math.round(totalBudget).toLocaleString()) : "ยังไม่ตั้งงบ"} color={totalBudget > 0 && totalActualSal > totalBudget ? C.r : C.tx} />
            <KPI label="งบที่เหลือ" value={totalBudget > 0 ? "฿" + Math.round(totalBudget - totalActualSal).toLocaleString() : "—"} sub={totalBudget > 0 ? "ของบประมาณรวม" : "ตั้งงบในตารางด้านล่าง"} color={totalBudget - totalActualSal < 0 ? C.r : C.g} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.2fr", gap: 12, marginBottom: 16 }}>
            {/* By Dept */}
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>🏢 ตามแผนก</div>
              {deptRows.slice(0, 8).map(function(d){
                var pct = active.length ? (byDept[d] / active.length * 100) : 0;
                return (<div key={d} style={{ padding: "4px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5 }}>
                    <span style={{ color: C.tx }}>{d}</span>
                    <span style={{ color: C.txS, fontVariantNumeric: "tabular-nums" }}>{byDept[d]} ({pct.toFixed(0)}%)</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, marginTop: 3, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: C.g }} />
                  </div>
                </div>);
              })}
            </div>
            {/* By Generation */}
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>👨‍👩‍👧 Generation</div>
              {genRows.map(function(g){
                var color = GENERATION_COLORS[g] || "#6B7280";
                var pct = active.length ? (byGen[g] / active.length * 100) : 0;
                return (<div key={g} style={{ padding: "4px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5 }}>
                    <span style={{ color: C.tx, fontWeight: 500 }}>{g}</span>
                    <span style={{ color: C.txS, fontVariantNumeric: "tabular-nums" }}>{byGen[g]} ({pct.toFixed(0)}%)</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, marginTop: 3, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: color }} />
                  </div>
                </div>);
              })}
            </div>
            {/* Salary Budget vs Actual editor */}
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 4, letterSpacing: "0.04em", textTransform: "uppercase" }}>💰 งบเงินเดือนต่อแผนก (ต่อปี)</div>
              <div style={{ fontSize: 10, color: C.txM, marginBottom: 8, fontStyle: "italic" }}>กรอกงบที่ตั้งไว้ → เห็น % การใช้จริง</div>
              <div style={{ maxHeight: 240, overflowY: "auto" }}>
                {deptRows.slice(0, 10).map(function(d){
                  var actual = actualSalByDept[d] || 0;
                  var budget = Number(deptBudgets[d]) || 0;
                  var pct = budget > 0 ? (actual / budget * 100) : 0;
                  return (<div key={d} style={{ padding: "5px 0", borderBottom: "1px solid " + C.bL }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, marginBottom: 3 }}>
                      <span style={{ color: C.tx, fontWeight: 500 }}>{d}</span>
                      <input type="number" value={budget || ""} placeholder="งบ ฿" onChange={function(e){
                        setDeptBudgets(function(p){ var n = Object.assign({}, p); n[d] = Number(e.target.value) || 0; return n; });
                      }} style={{ width: 110, padding: "2px 5px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 10.5, fontFamily: ff, outline: "none", textAlign: "right" }} />
                    </div>
                    {budget > 0 && (<div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: C.txM }}>
                        <span>ใช้จริง: ฿{Math.round(actual).toLocaleString()}</span>
                        <span style={{ color: pct > 100 ? C.r : pct > 80 ? C.o : C.g, fontWeight: 600 }}>{pct.toFixed(0)}%</span>
                      </div>
                      <div style={{ height: 3, background: C.bL, borderRadius: 2, overflow: "hidden", marginTop: 2 }}>
                        <div style={{ width: Math.min(100, pct) + "%", height: "100%", background: pct > 100 ? C.r : pct > 80 ? C.o : C.g }} />
                      </div>
                    </div>)}
                  </div>);
                })}
              </div>
            </div>
          </div>

          {/* ═══ 2. RETENTION ═══ */}
          {SectionHead(2, "🛡️", "Retention & Stability", "การรักษาคน · Turnover · Stay Rate · เหตุผลลาออก")}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
            <KPI label="Turnover Rate (12 เดือน)" value={turnoverRate12mo.toFixed(1) + "%"} sub={turnover12mo + " คน / " + totalEmps + " ทั้งหมด"} color={turnoverRate12mo > 15 ? C.r : turnoverRate12mo > 8 ? C.o : C.g} />
            <KPI label="Turnover (3 เดือนล่าสุด)" value={turnoverQTD + " คน"} sub="QTD - Quarter to Date" color={turnoverQTD > 5 ? C.r : C.tx} />
            <KPI label="Stay Rate (>1 ปี)" value={stayRate.toFixed(1) + "%"} sub={stayCount + " / " + active.length + " คน"} color={stayRate >= 80 ? C.g : stayRate >= 60 ? C.o : C.r} />
            <KPI label="Top Reason" value={reasonRows[0] || "—"} sub={reasonRows[0] ? (byReason[reasonRows[0]] + " ครั้ง") : ""} color="#A32D2D" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>📉 Turnover Trend 12 เดือน</div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 100 }}>
                {monthBuckets.map(function(b){
                  var h = maxMonth ? (b.count / maxMonth * 80) : 0;
                  return (<div key={b.key} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }} title={b.label + ": " + b.count + " คน (" + b.rate.toFixed(1) + "%)"}>
                    <div style={{ fontSize: 9, color: C.txM, fontWeight: 600 }}>{b.count || ""}</div>
                    <div style={{ width: "100%", height: h, background: b.count > 0 ? "#A32D2D" : C.bL, borderRadius: "2px 2px 0 0", minHeight: 2 }} />
                  </div>);
                })}
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                {monthBuckets.map(function(b, i){
                  return (<div key={b.key} style={{ flex: 1, fontSize: 9, color: C.txM, textAlign: "center" }}>{i % 2 === 0 ? b.label.split(" ")[0] : ""}</div>);
                })}
              </div>
            </div>
            <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>📋 เหตุผลการลาออก (Top 6)</div>
              {reasonRows.length === 0 ? <div style={{ fontSize: 12, color: C.txM, textAlign: "center", padding: 20 }}>ยังไม่มี</div> :
                reasonRows.slice(0, 6).map(function(r){
                  var maxR = byReason[reasonRows[0]];
                  var pct = maxR ? (byReason[r] / maxR * 100) : 0;
                  return (<div key={r} style={{ padding: "4px 0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ color: C.tx }}>{r}</span>
                      <span style={{ color: C.txS, fontVariantNumeric: "tabular-nums" }}>{byReason[r]}</span>
                    </div>
                    <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: pct + "%", height: "100%", background: "#A32D2D" }} />
                    </div>
                  </div>);
                })}
            </div>
          </div>

          {/* ═══ 3. RECRUITMENT ═══ */}
          {SectionHead(3, "🎯", "Recruitment Effectiveness", "การสรรหา · Time to Fill · Cost · Source")}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
            <KPI label="Time to Fill (เฉลี่ย)" value={avgTTF + " วัน"} sub={ttfDays.length + " case ที่กรอกข้อมูล"} color={avgTTF > 60 ? C.r : avgTTF > 30 ? C.o : C.g} />
            <KPI label="Cost per Hire (เฉลี่ย)" value={"฿" + avgCost.toLocaleString()} sub={costList.length + " case ที่กรอกข้อมูล"} />
            <KPI label="Total Hire Cost" value={"฿" + totalCost.toLocaleString()} sub="รวมทั้งหมด" />
            <KPI label="Top Source" value={sourceRows[0] || "—"} sub={sourceRows[0] ? (sourceCount[sourceRows[0]] + " คน") : ""} color="#185FA5" />
          </div>
          <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>📊 Source of Hire — ช่องทางที่ได้คน</div>
            {sourceRows.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12, fontStyle: "italic" }}>ยังไม่มีข้อมูล — เปิดโปรไฟล์พนักงาน → แท็บ Info → กรอก "🎯 ช่องทางสรรหา"</div>
            ) : (<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {sourceRows.map(function(s){
                var maxS = sourceCount[sourceRows[0]];
                var pct = maxS ? (sourceCount[s] / maxS * 100) : 0;
                return (<div key={s} style={{ padding: "4px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}>
                    <span style={{ color: C.tx }}>🎯 {s}</span>
                    <span style={{ color: C.txS, fontVariantNumeric: "tabular-nums" }}>{sourceCount[s]} คน</span>
                  </div>
                  <div style={{ height: 4, background: C.bL, borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: pct + "%", height: "100%", background: "#185FA5" }} />
                  </div>
                </div>);
              })}
            </div>)}
          </div>

          {/* ═══ 4. PRODUCTIVITY & ENGAGEMENT ═══ */}
          {SectionHead(4, "⚡", "Productivity & Engagement", "ผลงาน + ความสุข · Revenue/คน · Absenteeism · Training")}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
            <KPI label="Revenue / Employee" value={totalRevenue > 0 ? "฿" + revPerEmp.toLocaleString() : "—"} sub={totalRevenue > 0 ? "Revenue ฿" + Math.round(totalRevenue).toLocaleString() + " / " + active.length + " คน" : "ยังไม่กรอก revenue"} color={C.g} />
            <KPI label="Absenteeism (90 วัน)" value={avgAbsRate + " วัน/คน"} sub={absDays + " วันรวม · " + absCount + " case"} color={Number(avgAbsRate) > 3 ? C.r : C.tx} />
            <KPI label="Training Hours / คน" value={avgTrainHr + " ชม."} sub={trainPplCount + " คนเข้าอบรมแล้ว / " + active.length} color={Number(avgTrainHr) >= 16 ? C.g : Number(avgTrainHr) >= 8 ? C.o : C.r} />
            <KPI label="Training Coverage" value={active.length ? Math.round(trainPplCount / active.length * 100) + "%" : "0%"} sub="คนที่เข้าอบรมอย่างน้อย 1 ครั้ง" />
          </div>
          {/* Company revenue input */}
          <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>💼 Revenue ต่อบริษัท (ต่อปี)</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              {COMPANIES.map(function(co){
                return (<div key={co.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: co.color + "10", borderRadius: 6 }}>
                  <span style={{ fontSize: 12, color: co.color, fontWeight: 700 }}>● {co.code}</span>
                  <input type="number" value={companyRevenue[co.code] || ""} placeholder="฿0" onChange={function(e){
                    setCompanyRevenue(function(p){ var n = Object.assign({}, p); n[co.code] = Number(e.target.value) || 0; return n; });
                  }} style={{ width: 140, padding: "4px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11.5, fontFamily: ff, outline: "none", textAlign: "right", fontWeight: 700 }} />
                </div>);
              })}
            </div>
          </div>

          {/* ═══ 5. HR ACTION PLAN ═══ */}
          {SectionHead(5, "🗓️", "Future Action Plan", "Top 3 Priorities + Timeline (Gantt)")}
          <div style={{ background: C.card, border: "1px solid " + C.border, borderRadius: 10, padding: 16, marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: C.txM }}>{planSorted.length} priorities</div>
              <button onClick={addPlanItem} style={{ padding: "5px 12px", background: C.g, color: "#fff", border: "none", borderRadius: 5, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>+ เพิ่ม Priority</button>
            </div>
            {planSorted.length === 0 ? (
              <div style={{ padding: 30, textAlign: "center", color: C.txM, fontSize: 12, fontStyle: "italic", background: C.bL, borderRadius: 6 }}>ยังไม่มี priorities — กดปุ่ม "+ เพิ่ม Priority" เพื่อตั้ง Top 3 + timeline</div>
            ) : (<>
              {/* Editable list */}
              <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
                {planSorted.map(function(p, i){
                  return (<div key={p.id} style={{ padding: 10, background: "#fff", border: "1px solid " + C.border, borderLeft: "4px solid " + (p.color || "#185FA5"), borderRadius: 5 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "26px 1.5fr 130px 130px 130px 100px 24px", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: C.g, textAlign: "center" }}>{i + 1}</span>
                      <input value={p.title || ""} onChange={function(e){ updPlanItem(p.id, "title", e.target.value); }} placeholder="ชื่อ Priority (เช่น ลด Turnover ให้ <8%)" style={{ padding: "5px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 12, fontWeight: 600, fontFamily: ff, outline: "none" }} />
                      <input type="date" value={p.startDate || ""} onChange={function(e){ updPlanItem(p.id, "startDate", e.target.value); }} title="วันที่เริ่ม" style={{ padding: "5px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                      <input type="date" value={p.endDate || ""} onChange={function(e){ updPlanItem(p.id, "endDate", e.target.value); }} title="วันสิ้นสุด" style={{ padding: "5px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                      <input value={p.owner || ""} onChange={function(e){ updPlanItem(p.id, "owner", e.target.value); }} placeholder="ผู้รับผิดชอบ" style={{ padding: "5px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                      <select value={p.status || "planned"} onChange={function(e){ updPlanItem(p.id, "status", e.target.value); }} style={{ padding: "5px 6px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, background: "#fff", cursor: "pointer", outline: "none" }}>
                        <option value="planned">📅 Planned</option>
                        <option value="in_progress">🔄 In Progress</option>
                        <option value="done">✅ Done</option>
                        <option value="blocked">🚫 Blocked</option>
                      </select>
                      <button onClick={function(){ rmPlanItem(p.id); }} style={{ background: "none", border: "none", color: C.r, cursor: "pointer", fontSize: 11 }}>✕</button>
                    </div>
                    <input value={p.desc || ""} onChange={function(e){ updPlanItem(p.id, "desc", e.target.value); }} placeholder="รายละเอียด / KPI / outcome" style={{ width: "100%", marginTop: 5, padding: "4px 8px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none", boxSizing: "border-box" }} />
                  </div>);
                })}
              </div>

              {/* Mini Gantt */}
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px dashed " + C.border }}>
                <div style={{ fontSize: 11, color: C.txM, fontWeight: 700, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>📊 Gantt Timeline (12 เดือน)</div>
                {(function(){
                  // Build 12-month bar starting from current month
                  var ganttStart = new Date(todayD.getFullYear(), todayD.getMonth(), 1);
                  var monthLabels = [];
                  for (var i = 0; i < 12; i++) {
                    var d = new Date(ganttStart.getFullYear(), ganttStart.getMonth() + i, 1);
                    monthLabels.push({ idx: i, label: ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."][d.getMonth()], year: d.getFullYear() });
                  }
                  function monthOffset(dateStr){
                    if (!dateStr) return 0;
                    var d = new Date(dateStr);
                    var diff = (d.getFullYear() - ganttStart.getFullYear()) * 12 + (d.getMonth() - ganttStart.getMonth()) + (d.getDate() - 1) / 30;
                    return Math.max(0, Math.min(12, diff));
                  }
                  var statusColor = { planned: "#94A3B8", in_progress: "#185FA5", done: "#0F6E56", blocked: "#A32D2D" };
                  return (<div style={{ overflow: "auto" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 6 }}>
                      {/* Header row */}
                      <div></div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 1 }}>
                        {monthLabels.map(function(m, i){
                          var isCurrent = (i === 0);
                          return (<div key={i} style={{ fontSize: 9.5, color: isCurrent ? C.g : C.txM, fontWeight: isCurrent ? 700 : 500, textAlign: "center", borderBottom: "1px solid " + C.border, padding: "3px 2px" }}>{m.label}</div>);
                        })}
                      </div>
                      {/* Bars */}
                      {planSorted.map(function(p){
                        var s = monthOffset(p.startDate);
                        var e = monthOffset(p.endDate);
                        var w = Math.max(0.3, e - s);
                        var color = statusColor[p.status] || "#94A3B8";
                        return (<React.Fragment key={p.id}>
                          <div style={{ fontSize: 11, color: C.tx, paddingRight: 6, display: "flex", alignItems: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.title}>{p.title || "—"}</div>
                          <div style={{ position: "relative", height: 22, background: "#FAFAFA", borderRadius: 3 }}>
                            {p.startDate && p.endDate && (
                              <div style={{ position: "absolute", top: 3, height: 16, background: color, left: (s/12*100) + "%", width: (w/12*100) + "%", borderRadius: 3, display: "flex", alignItems: "center", paddingLeft: 6, color: "#fff", fontSize: 9, fontWeight: 700, overflow: "hidden", whiteSpace: "nowrap" }}>
                                {p.owner || ""}
                              </div>
                            )}
                          </div>
                        </React.Fragment>);
                      })}
                    </div>
                  </div>);
                })()}
              </div>
            </>)}
          </div>

          <div style={{ marginTop: 18, fontSize: 10.5, color: C.txM, textAlign: "center", fontStyle: "italic" }}>
            💡 ข้อมูลส่วนใหญ่อัปเดตอัตโนมัติจากระบบ — ส่วนที่กรอกเอง: Salary Budget / Company Revenue / Action Plan ·
            กรอก Recruitment date / Cost / Source ในแท็บ Profile→Info ของพนักงานเพื่อให้ Section 3 มีข้อมูล
          </div>
        </div>);
      })()}

      {/* ═══ ORGANIZATION CHART (Synergy official format) ═══ */}
      {view === "orgChart" && (function(){
        // ── Level band config (ตรงกับแบบฟอร์ม Synergy) ──
        var BAND_CFG = {
          A: { lbl: "A Level 7-8", bg: "#FEF3C7", stripe: "#F5B01E" },
          B: { lbl: "B Level 5-6", bg: "#FEF9C3", stripe: "#FACC15" },
          C: { lbl: "C Level 3-4", bg: "#DCFCE7", stripe: "#6BC46B" },
          D: { lbl: "D Level 1-2", bg: "#BBF7D0", stripe: "#22C55E" },
        };
        // PG rows เรียงจากบนลงล่าง (PG สูง → ต่ำ)
        var PG_ROWS = [
          { lv: 8, band: "A" }, { lv: 7, band: "A" },
          { lv: 6, band: "B" }, { lv: 5, band: "B" },
          { lv: 4, band: "C" }, { lv: 3, band: "C" },
          { lv: 2, band: "D" }, { lv: 1, band: "D" },
        ];
        var EXEC_KW = ["CEO","CO-CEO","CMO","CTO","COO","CFO","CHIEF","CHAIRMAN","PRESIDENT","FOUNDER","CO-FOUNDER"];

        var comp = getCompany(orgCompany) || COMPANIES[0];
        // ถ้า mode = "bu" → ใช้ BU pseudo-object แทน comp
        // ใช้ standard hex codes จาก Synergy business rule
        var BU_COLORS = { "Smart Electronic": "#277150", "Smart Solutions": "#4ba870", "Synexta": "#facd03", "Kusto": "#737373", "Synhub": "#00a0e0" };
        if (orgMode === "bu") {
          comp = { code: orgBU, name: orgBU, color: BU_COLORS[orgBU] || "#374151" };
        }
        function isExecKw(e){
          var p = (e.pos || "").toUpperCase();
          for (var i = 0; i < EXEC_KW.length; i++) { if (p.indexOf(EXEC_KW[i]) >= 0) return true; }
          if (p.indexOf("C-LEVEL") >= 0 || (e.lv && String(e.lv).toLowerCase().indexOf("unclassified") >= 0)) return true;
          return false;
        }
        // หา manager ข้ามบริษัทที่ถูกอ้างโดยคนในบริษัทนี้
        var crossMgrKeys = {};
        emps.forEach(function(e){
          if (e.resign && e.resign.date) return;
          if (orgMode === "bu") {
            // ใน BU view — รวมเฉพาะคนใน BU นี้
            var bus = (e.buAllocations || []).map(function(a){ return a.bu; });
            if (bus.indexOf(orgBU) < 0) return;
          } else {
            var c = getCompany(e.company); var code = c ? c.code : "SYNTECH";
            if (code !== comp.code) return;
          }
          var ids = (e.managerIds && Array.isArray(e.managerIds)) ? e.managerIds : (e.managerId ? [e.managerId] : []);
          ids.forEach(function(mid){ if (mid) crossMgrKeys[mid] = true; });
        });
        var compEmps = emps.filter(function(e){
          if (e.resign && e.resign.date) return false;
          if (orgMode === "bu") {
            // BU view — กรองเฉพาะคนที่อยู่ใน BU นี้ (จาก buAllocations)
            var bus = (e.buAllocations || []).map(function(a){ return a.bu; });
            if (bus.indexOf(orgBU) >= 0) return true;
            if (isExecKw(e)) return true;  // C-Level ขึ้นทุกผัง
            var xKey2 = e.ec || e.id;
            return !!crossMgrKeys[xKey2];
          }
          var c = getCompany(e.company); var code = c ? c.code : "SYNTECH";
          if (code === comp.code) return true;
          if (isExecKw(e)) return true; // C-Level ทุกผัง
          var xKey = e.ec || e.id;
          return !!crossMgrKeys[xKey]; // manager ข้ามบริษัท
        });

        function levelNum(lv) {
          if (!lv) return null;
          var m = String(lv).match(/(\d+)/);
          return m ? parseInt(m[1], 10) : null;
        }
        function bandOf(lv){ var n = levelNum(lv); if (n == null) return "D"; if (n >= 7) return "A"; if (n >= 5) return "B"; if (n >= 3) return "C"; return "D"; }
        function execKind(e) {
          var p = (e.pos || "").toUpperCase();
          for (var i = 0; i < EXEC_KW.length; i++) {
            var k = EXEC_KW[i];
            if (p.indexOf(k) === 0 || p === k || p.indexOf(" "+k) >= 0 || p.indexOf(k+" ") >= 0) return k;
          }
          if (p.indexOf("C-LEVEL") >= 0 || (e.lv && String(e.lv).toLowerCase().indexOf("unclassified") >= 0)) return "C-LEVEL";
          return null;
        }

        // ── แยก exec vs staff ──
        var execs = compEmps.filter(function(e){ return execKind(e); });
        var staff = compEmps.filter(function(e){ return !execKind(e); });

        // ── จัด exec ตามลำดับ ──
        function execPriority(kind){
          if (!kind) return 99;
          if (kind === "CEO") return 1;
          if (kind === "CO-CEO") return 2;
          if (kind === "CMO") return 3;
          if (kind === "CTO") return 4;
          if (kind === "COO") return 5;
          if (kind === "CFO") return 6;
          if (kind === "C-LEVEL") return 8;
          return 9;
        }
        execs.sort(function(a,b){ return execPriority(execKind(a)) - execPriority(execKind(b)); });
        var top = execs.filter(function(e){ var k = execKind(e); return k === "CEO" || k === "CO-CEO"; });
        var cLev = execs.filter(function(e){ var k = execKind(e); return k !== "CEO" && k !== "CO-CEO"; });

        // ── แผนก: เรียงตามลำดับ Synergy Standard ──
        // Order: BD → MKT → PM → SC → R&D → PC/PD → QA → QS → HR&Admin → F&A
        var DEPT_ORDER_STANDARD = [
          { keys: ["BD", "Business Development"], label: "BD" },
          { keys: ["MKT", "Marketing"], label: "MKT" },
          { keys: ["PM", "PMO", "Program Management", "Project Management"], label: "PM" },
          { keys: ["SC", "Supply Chain", "Supply"], label: "SC" },
          { keys: ["R&D", "RD", "Research", "R&D & Engineering", "RD Engineering"], label: "R&D" },
          { keys: ["PC", "PD", "PC/PD", "Production", "Process & Production"], label: "PC/PD" },
          { keys: ["QA", "Quality"], label: "QA" },
          { keys: ["QS", "Quantity Surveyor"], label: "QS" },
          { keys: ["HR", "HR & Admin", "HR&Admin", "Admin", "Human Resource"], label: "HR & Admin" },
          { keys: ["F&A", "FA", "Finance", "Finance & Accounting", "Accounting"], label: "F&A" },
        ];
        function deptRank(deptName) {
          if (!deptName) return 999;
          var name = String(deptName).toLowerCase();
          for (var i = 0; i < DEPT_ORDER_STANDARD.length; i++) {
            var keys = DEPT_ORDER_STANDARD[i].keys;
            for (var j = 0; j < keys.length; j++) {
              if (name.indexOf(keys[j].toLowerCase()) >= 0) return i;
            }
          }
          return 999;  // dept ที่ไม่อยู่ใน standard list — ลำดับท้ายสุด
        }
        // เก็บ dept ที่มีจริง + เรียงตาม standard
        var deptSeen = {};
        staff.forEach(function(e){
          var d = e.dept || "ไม่ระบุ";
          deptSeen[d] = true;
        });
        var deptOrder = Object.keys(deptSeen).sort(function(a, b){
          var ra = deptRank(a), rb = deptRank(b);
          if (ra !== rb) return ra - rb;
          return a.localeCompare(b);  // tiebreak: alphabetical
        });
        // Group by dept × exact PG level (1-8); คนที่ไม่ระบุ lv หรืออยู่นอกช่วงจะไปที่ PG 1
        var grid = {};
        deptOrder.forEach(function(d){
          grid[d] = {};
          [1,2,3,4,5,6,7,8].forEach(function(n){ grid[d][n] = []; });
        });
        staff.forEach(function(e){
          var d = e.dept || "ไม่ระบุ"; var n = levelNum(e.lv);
          if (!n || n < 1 || n > 8) n = 1;
          if (grid[d] && grid[d][n]) grid[d][n].push(e);
        });
        // เรียงในแต่ละเซลล์: leaf (ไม่มีลูกน้อง) ไปด้านขวาสุด — เพื่อไม่ให้บัง tree manager
        deptOrder.forEach(function(d){
          [1,2,3,4,5,6,7,8].forEach(function(n){
            if (!grid[d] || !grid[d][n]) return;
            grid[d][n].sort(function(a, b){
              var aLeaf = !!a.noAutoSub ? 1 : 0;
              var bLeaf = !!b.noAutoSub ? 1 : 0;
              if (aLeaf !== bLeaf) return aLeaf - bLeaf;   // non-leaf ก่อน, leaf ทีหลัง
              return 0;
            });
          });
        });

        // ── Summary stats ──
        var sum = { unclassified: execs.length, mgmt: 0, sr: 0, officer: 0, employee: 0, freelance: 0, contract: 0 };
        staff.forEach(function(e){
          var n = levelNum(e.lv);
          if (n != null){
            if (n >= 7) sum.mgmt++;
            else if (n >= 5) sum.sr++;
            else if (n >= 1) sum.officer++;
            else sum.employee++;
          } else {
            sum.employee++;
          }
          var et = (e.et || "").toLowerCase();
          if (et.indexOf("freelance") >= 0) sum.freelance++;
          if (et.indexOf("สัญญา") >= 0 || et.indexOf("contract") >= 0) sum.contract++;
        });
        var total = compEmps.length;

        // ── helper: ดึงชื่อย่อตามภาษา ──
        function shortNameByLang(e) {
          if (lang === "en") {
            var en = (e.nameEn || "").trim();
            if (en) {
              en = en.replace(/^(Mr\.?|Mrs\.?|Ms\.?|Miss|Dr\.?|Prof\.?)\s+/i, "");
              var parts = en.split(/\s+/);
              if (parts.length > 0) return parts[0]; // first name
              return en;
            }
            // ไม่มี nameEn → fallback ไป Thai
          }
          return e.firstName || (e.name || "").split(" ").slice(-2, -1)[0] || e.name || "—";
        }
        function nickByLang(e) {
          // nickname มักเหมือนกันทั้งสองภาษา (ชื่อเล่นสะกดเดียว)
          return e.nick || e.nickname || "";
        }
        // helper: badge สำหรับ BU view (chip เดียว) — placed beside avatar
        function buBadgeForBU(e) {
          var allocs = e.buAllocations || [];
          if (orgMode !== "bu" || allocs.length === 0) return null;
          var inThis = allocs.find(function(a){ return normalizeBU(a.bu) === orgBU; });
          if (!inThis) return null;
          var color = BU_COLORS[orgBU] || "#374151";
          var tooltip = "BU Allocations:\n" + (allocs.map(function(a){ return "• " + normalizeBU(a.bu) + ": " + (a.pct||0) + "%"; }).join("\n"));
          return (<div title={tooltip} style={{
            position: "absolute", top: 0, bottom: 0, left: "100%",
            marginLeft: 4, zIndex: 3,
            display: "flex", alignItems: "center",
          }}>
            <div style={{
              background: color, color: orgBU === "Synexta" ? "#000" : "#fff",
              borderRadius: 8, padding: "1px 6px",
              fontSize: 9.5, fontWeight: 700, letterSpacing: "0.02em",
              border: "1px solid #fff", boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
              whiteSpace: "nowrap", lineHeight: 1.35,
            }}>{(inThis.pct || 0) + "%"}</div>
          </div>);
        }

        // helper: badge สำหรับ Company view (5 dots strip) — placed INSIDE card body (under name)
        // BU view → แสดง % เดียวของ BU ที่เลือก
        // Company view → แสดง BU ทั้งหมดเป็น stack chips สี ๆ ตาม BU
        function buBadge(e, isExec) {
          // ใช้เฉพาะ Company view — BU view ใช้ buBadgeForBU แยกต่างหาก
          if (orgMode !== "company") return null;
          var allocs = e.buAllocations || [];
          if (allocs.length === 0) return null;

          // Company view → แสดงเป็น compact dot strip INSIDE card (ไม่บังชื่อคนข้าง ๆ)
          // 5 dots ขนาดเล็ก (8x8px) สีตาม BU · มี % แค่บน dot ที่ active · hover เห็น tooltip ครบทั้ง 5
          var BU_SHORT = { "Smart Electronic": "SE", "Smart Solutions": "SS", "Synexta": "SN", "Kusto": "KT", "Synhub": "SH" };
          var fullList = getAllBUWithFallback(e);
          var fullTooltip = "BU Allocations:\n" + fullList.map(function(a){ return "• " + a.bu + " (" + (BU_SHORT[a.bu]||"") + "): " + (a.pct||0) + "%"; }).join("\n");
          // Return null — render badge ไว้ใน card แทน (ไม่ overflow ออกข้าง)
          // → ฟังก์ชันนี้คืน inline element ที่จะถูกใช้ใน empCard/execCard ตำแหน่ง "ใต้ name"
          return (<div title={fullTooltip} style={{
            display: "flex", justifyContent: "center", alignItems: "center", gap: 2,
            marginTop: 3, paddingTop: 3, borderTop: "1px dashed #E5E7EB",
            width: "100%",
          }}>
            {fullList.map(function(a, i){
              var color = BU_COLORS[a.bu] || "#374151";
              var has = (a.pct || 0) > 0;
              var pct = a.pct || 0;
              return (<div key={i} title={a.bu + ": " + pct + "%"} style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: 0,
                minWidth: 18,
              }}>
                <div style={{
                  width: has ? 14 : 6, height: has ? 14 : 6,
                  borderRadius: has ? 3 : "50%",
                  background: has ? color : "#E5E7EB",
                  border: has ? "none" : "none",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: BU_SHORT[a.bu] === "SN" ? "#000" : "#fff",
                  fontSize: 7, fontWeight: 800, lineHeight: 1,
                  transition: "all 0.12s",
                }}>{has && (BU_SHORT[a.bu] || "")}</div>
                {has && <div style={{ fontSize: 7, color: color, fontWeight: 700, marginTop: 1, lineHeight: 1 }}>{pct}%</div>}
              </div>);
            })}
          </div>);
        }

        // ── Small components ──
        function empCard(e) {
          var ln = levelNum(e.lv);
          var short = shortNameByLang(e);
          var nick = nickByLang(e);
          var refKey = e.ec || e.id;
          return (<div key={e.id}
            ref={function(el){ if (el) orgCardRefs.current[refKey] = el; else delete orgCardRefs.current[refKey]; }}
            onClick={function(){ setOrgPopup(e); }}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              cursor: "pointer", width: 122, marginBottom: 8,
              position: "relative", zIndex: 2,
            }}>
            <div style={{ position: "relative" }}>
              <Av n={e.name} sz={42} pic={e.pic} />
              {buBadgeForBU(e)}
            </div>
            <div style={{
              marginTop: 4, background: "#fff", border: "1px solid " + C.border,
              borderRadius: 4, padding: "6px 6px 6px", width: "100%", textAlign: "center",
              boxShadow: "0 1px 1px rgba(17,24,39,0.04)",
            }}>
              <div style={{ fontSize: 9.5, color: C.txS, lineHeight: 1.15, minHeight: 12 }}>{e.pos || "—"}</div>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: C.tx, lineHeight: 1.2, marginTop: 1 }}>
                {short}{nick ? " ("+nick+")" : ""}{ln != null ? " "+ln : ""}
              </div>
              {buBadge(e, false)}
            </div>
          </div>);
        }

        function execCard(e) {
          var k = execKind(e);
          var refKey = e.ec || e.id;
          return (<div key={e.id}
            ref={function(el){ if (el) orgCardRefs.current[refKey] = el; else delete orgCardRefs.current[refKey]; }}
            onClick={function(){ setOrgPopup(e); }}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer", width: 140, position: "relative", zIndex: 2 }}>
            <div style={{ position: "relative" }}>
              <Av n={e.name} sz={48} pic={e.pic} />
              {buBadgeForBU(e)}
            </div>
            <div style={{
              marginTop: 4, background: comp.color, color: "#fff",
              borderRadius: 3, padding: "6px 10px 7px", width: "100%", textAlign: "center",
              boxShadow: "0 1px 2px rgba(17,24,39,0.12)",
            }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.01em" }}>{k}</div>
              <div style={{ fontSize: 10, fontWeight: 500, marginTop: 1, opacity: 0.95 }}>{shortNameByLang(e)}</div>
              {buBadge(e, true)}
            </div>
          </div>);
        }

        return (<div style={{ background: "#fff", padding: 20 }}>
          {/* View mode toggle + Export buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11, color: C.txM, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>View by:</span>
            <div style={{ display: "flex", gap: 2, background: C.bL, padding: 3, borderRadius: 7 }}>
              <button onClick={function(){ setOrgMode("company"); }} style={{
                padding: "5px 14px", borderRadius: 5, border: "none", cursor: "pointer",
                fontFamily: ff, fontSize: 11.5, fontWeight: 600,
                background: orgMode === "company" ? "#fff" : "transparent",
                color: orgMode === "company" ? C.tx : C.txS,
                boxShadow: orgMode === "company" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              }}>🏢 Company</button>
              <button onClick={function(){ setOrgMode("bu"); }} style={{
                padding: "5px 14px", borderRadius: 5, border: "none", cursor: "pointer",
                fontFamily: ff, fontSize: 11.5, fontWeight: 600,
                background: orgMode === "bu" ? "#fff" : "transparent",
                color: orgMode === "bu" ? C.tx : C.txS,
                boxShadow: orgMode === "bu" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              }}>🎯 BU (Business Unit)</button>
            </div>

            {/* Export buttons + Auto-detect Leaf */}
            <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
              <button onClick={function(){
                // 🪄 Auto-detect Leaf nodes — heuristic ตามคำในตำแหน่งงาน + PG ต่ำ
                var LEAF_KW = [
                  "driver","คนขับ","พนักงานขับ",
                  "housekeeper","แม่บ้าน","คนทำความสะอาด","cleaner",
                  "gardener","คนสวน","คนทำสวน",
                  "messenger","พนักงานส่งเอกสาร",
                  "operator","ผู้ปฏิบัติการ",
                  "technician","ช่าง",
                  "guard","รปภ","พนักงานรักษาความปลอดภัย",
                  "junior","ผู้ช่วย ","assistant ","admin officer",
                  "intern","นักศึกษาฝึกงาน",
                  "trainee","ฝึกหัด",
                ];
                var candidates = emps.filter(function(e){
                  if (e.resign && e.resign.date) return false;
                  if (e.noAutoSub) return false;  // ตั้งไว้แล้ว ข้าม
                  var pg = parseInt(String(e.lv||"").match(/\d+/)||["0"])[0];
                  if (pg > 3) return false;        // PG > 3 ไม่ถือว่าเป็น leaf อัตโนมัติ
                  var pos = String(e.pos||"").toLowerCase();
                  return LEAF_KW.some(function(k){ return pos.indexOf(k.toLowerCase()) >= 0; });
                });
                if (candidates.length === 0) { alert("✓ ไม่พบคนใหม่ที่ควรเป็น leaf — chart น่าจะดีอยู่แล้ว"); return; }
                var msg = "🪄 Auto-detect พบ " + candidates.length + " คนที่น่าจะเป็น leaf node:\n\n" +
                  candidates.slice(0, 15).map(function(e){ return "• " + (e.name||e.ec) + " — " + (e.pos||"") + " (PG" + (e.lv||"?") + ")"; }).join("\n") +
                  (candidates.length > 15 ? "\n... + อีก " + (candidates.length - 15) + " คน" : "") +
                  "\n\nต้องการมาร์คทั้งหมดเป็น 🚫 Leaf node (ไม่รับ subordinate auto-infer) ไหม?";
                if (!confirm(msg)) return;
                var ids = candidates.map(function(e){ return e.id; });
                setEmps(function(prev){
                  return prev.map(function(e){ return ids.indexOf(e.id) >= 0 ? Object.assign({}, e, { noAutoSub: true }) : e; });
                });
                alert("✓ มาร์คเป็น Leaf แล้ว " + ids.length + " คน — เส้นใน Org Chart จะอัพเดทอัตโนมัติ");
              }} title="สแกนหา Driver/Housekeeper/Gardener ฯลฯ ที่ PG ต่ำ → มาร์คเป็น leaf อัตโนมัติ" style={{ padding: "6px 12px", background: "#FEF3C7", color: "#92400E", border: "1px solid #FCD34D", borderRadius: 5, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
                🪄 Auto-detect Leaf
              </button>
              <button onClick={function(){
                // 🪄 Apply Synergy Standard Org Structure (จาก PDF Apr 5, 2026)
                // Match employees by nickname (case-insensitive) — set managerIds + leaf flags
                var STRUCT = [
                  // [subordinate_nick, primary_nick_or_null, secondary_nick_or_null]
                  ["Noe", "Panuwat", null],
                  ["Petch", "Rassamee", null],
                  ["Non", "Ming", null],
                  ["Oat", "Noe", null],
                  ["Set", "Noe", null],
                  ["Ball", "Oat", null],
                  ["Aum", "Set", null],
                  ["Bell", "Set", null],
                  ["Dew", "Aum", "Bell"],     // Aum primary + Bell secondary (เส้นประ)
                  ["Suma", "Aum", "Bell"],    // Aum primary + Bell secondary (เส้นประ)
                  ["Kadoom", "Deaw", null],
                  ["Mie", "Deaw", null],
                  ["Chompoo", "Deaw", null],
                  ["Ohm", "Deaw", null],
                  ["Kwang", "Deaw", null],
                  ["Bew", "Aom", null],
                  ["Tom", "Aom", null],
                  ["Nuea", "Bew", null],
                  ["Mook", "Bew", null],
                  ["Nine", "Icy", null],
                  ["Kiet", "Nine", null],
                  ["Run", "Kiet", null],
                  ["Yui", "Au", null],
                  ["Som", "Yut", null],
                  ["Mai", "Yut", null],
                  ["Kung", "Som", null],
                  ["Boy", "Som", null],
                  ["Bank", "Som", null],
                  ["AE", "Kung", null],
                  ["Sai", "Kung", null],
                  ["Te", "Kung", null],
                  ["Book", "Gag", null],
                  ["Michelle", "Gag", null],
                  ["Nadear", "Book", "Michelle"],   // primary + secondary (dashed)
                ];
                var LEAF_NICKS = ["Mai","Run","Yui","AE","Sai","Te","Suma","Dew","Aum","Bell","Mook","Nuea","Boy","Bank","Petch","Nadear","Non","Tom","Joy","M","Kadoom","Mie","Chompoo","Ohm","Kwang"];

                function findByNick(nick) {
                  if (!nick) return null;
                  var n = String(nick).toLowerCase().trim();
                  return emps.find(function(e){
                    return !(e.resign && e.resign.date) && (e.nick||"").toLowerCase().trim() === n;
                  });
                }

                var updates = {};   // empId → { managerIds, noAutoSub }
                var unmatched = [];

                STRUCT.forEach(function(rule){
                  var subNick = rule[0], priNick = rule[1], secNick = rule[2];
                  var sub = findByNick(subNick);
                  if (!sub) { unmatched.push("👤 " + subNick); return; }
                  var pri = priNick ? findByNick(priNick) : null;
                  var sec = secNick ? findByNick(secNick) : null;
                  var ids = [];
                  if (pri) ids.push(pri.ec || pri.id);
                  else if (priNick) unmatched.push("👔 " + priNick + " (mgr ของ " + subNick + ")");
                  if (sec) ids.push(sec.ec || sec.id);
                  if (!updates[sub.id]) updates[sub.id] = {};
                  updates[sub.id].managerIds = ids;
                });
                LEAF_NICKS.forEach(function(nick){
                  var emp = findByNick(nick);
                  if (!emp) return;
                  if (!updates[emp.id]) updates[emp.id] = {};
                  updates[emp.id].noAutoSub = true;
                });

                var nUpdates = Object.keys(updates).length;
                var msg = "🪄 Apply Synergy Standard Org\n\n" +
                  "จะอัพเดท " + nUpdates + " คนตาม PDF (Oct 2026):\n" +
                  "• ตั้ง Manager ตามโครงสร้าง 34 ราย\n" +
                  "• Mark leaf node " + LEAF_NICKS.length + " ราย\n\n" +
                  (unmatched.length ? "⚠️ ไม่พบ " + unmatched.length + " คน:\n" + unmatched.slice(0, 10).join(", ") + (unmatched.length > 10 ? "\n+ อีก " + (unmatched.length - 10) : "") + "\n\n" : "✓ ครบทุกคน\n\n") +
                  "ดำเนินการต่อ?";
                if (!confirm(msg)) return;

                setEmps(function(prev){
                  return prev.map(function(e){
                    if (!updates[e.id]) return e;
                    var u = updates[e.id];
                    var n = Object.assign({}, e);
                    if (u.managerIds !== undefined) { n.managerIds = u.managerIds; n.managerId = undefined; }
                    if (u.noAutoSub !== undefined) n.noAutoSub = u.noAutoSub;
                    return n;
                  });
                });
                alert("✓ Apply เสร็จแล้ว " + nUpdates + " คน — Org Chart จะ refresh ทันที");
              }} title="Apply โครงสร้าง Manager ตาม PDF Synergy (Oct 2026)" style={{ padding: "6px 12px", background: "#E6F1FB", color: "#185FA5", border: "1px solid #185FA5", borderRadius: 5, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
                ✨ Apply Synergy Standard
              </button>

              {/* Zoom Controls */}
              <div style={{ display: "flex", gap: 0, alignItems: "stretch", border: "1px solid " + C.border, borderRadius: 5, overflow: "hidden" }}>
                <button onClick={function(){ setOrgZoom(Math.max(0.5, Math.round((orgZoom - 0.1) * 10) / 10)); }} title="Zoom Out" style={{ padding: "6px 10px", background: "#fff", color: C.tx, border: "none", fontFamily: ff, fontSize: 13, fontWeight: 700, cursor: "pointer", borderRight: "1px solid " + C.border }}>−</button>
                <button onClick={function(){ setOrgZoom(1.0); }} title="Reset to 100%" style={{ padding: "6px 8px", background: "#fff", color: C.tx, border: "none", fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer", borderRight: "1px solid " + C.border, minWidth: 50 }}>{Math.round(orgZoom * 100)}%</button>
                <button onClick={function(){ setOrgZoom(Math.min(2.0, Math.round((orgZoom + 0.1) * 10) / 10)); }} title="Zoom In" style={{ padding: "6px 10px", background: "#fff", color: C.tx, border: "none", fontFamily: ff, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>+</button>
              </div>
              <button onClick={function(){
                // Fit to viewport width
                var el = document.getElementById("org-print-area");
                if (!el) return;
                var inner = el.querySelector("[data-org-frame]") || el.firstElementChild;
                if (!inner) return;
                var contentW = inner.scrollWidth;
                var viewW = el.clientWidth;
                var fit = viewW / contentW;
                setOrgZoom(Math.max(0.4, Math.min(1.0, Math.round(fit * 100) / 100)));
              }} title="Fit chart ให้พอดีหน้าจอ" style={{ padding: "6px 10px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                ⛶ Fit
              </button>
              <button onClick={function(){
                // Print / Save as PDF — inject @media print rules + window.print()
                var styleId = "org-print-style";
                var existing = document.getElementById(styleId);
                if (existing) existing.remove();
                var style = document.createElement("style");
                style.id = styleId;
                style.textContent =
                  "@media print {" +
                  "  @page { size: A3 landscape; margin: 8mm; }" +
                  "  body * { visibility: hidden !important; }" +
                  "  #org-print-area, #org-print-area * { visibility: visible !important; }" +
                  "  #org-print-area { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; }" +
                  "  #org-print-area button, #org-print-area select { display: none !important; }" +
                  "  #org-print-area .org-controls { display: none !important; }" +
                  "}";
                document.head.appendChild(style);
                setTimeout(function(){
                  window.print();
                  setTimeout(function(){ try { document.head.removeChild(style); } catch(_){} }, 1500);
                }, 100);
              }} style={{ padding: "6px 12px", background: "#fff", color: C.tx, border: "1px solid " + C.border, borderRadius: 5, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
                🖨️ Print / Save PDF
              </button>
              <button onClick={function(){
                var btnEl = arguments[0] && arguments[0].currentTarget;
                function doExport(){
                  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ กำลังสร้าง..."; }
                  var el = document.getElementById("org-print-area");
                  if (!el) { alert("ไม่พบเนื้อหา"); return; }
                  window.html2canvas(el, {
                    backgroundColor: "#ffffff",
                    scale: 2,
                    useCORS: true,
                    logging: false,
                  }).then(function(canvas){
                    var link = document.createElement("a");
                    var label = orgMode === "bu" ? orgBU.replace(/\s+/g, "_") : (comp.code || "OrgChart");
                    link.download = "OrgChart_" + label + "_" + new Date().toISOString().slice(0,10) + ".png";
                    link.href = canvas.toDataURL("image/png");
                    link.click();
                    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "📷 Export PNG"; }
                  }).catch(function(err){
                    alert("Export ผิดพลาด: " + (err.message || err));
                    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "📷 Export PNG"; }
                  });
                }
                if (window.html2canvas) { doExport(); return; }
                if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ กำลังโหลด..."; }
                var script = document.createElement("script");
                script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
                script.onload = doExport;
                script.onerror = function(){
                  alert("โหลด html2canvas ไม่สำเร็จ — ตรวจสอบอินเตอร์เน็ต");
                  if (btnEl) { btnEl.disabled = false; btnEl.textContent = "📷 Export PNG"; }
                };
                document.head.appendChild(script);
              }} style={{ padding: "6px 12px", background: C.g, color: "#fff", border: "1px solid " + C.g, borderRadius: 5, fontFamily: ff, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
                📷 Export PNG
              </button>
            </div>
          </div>

          {/* Selector tabs — Company OR BU */}
          {orgMode === "company" ? (
            <div style={{ maxWidth: "100%", margin: "0 auto 16px", display: "flex", gap: 2, background: C.bL, padding: 3, borderRadius: 7, width: "fit-content" }}>
              {COMPANIES.map(function(cc){
                var isActive = cc.code === comp.code;
                return (<button key={cc.code} onClick={function(){ setOrgCompany(cc.code); }} style={{
                  padding: "6px 16px", borderRadius: 5, border: "none", cursor: "pointer",
                  fontFamily: ff, fontSize: 12, fontWeight: 600,
                  background: isActive ? cc.color : "transparent",
                  color: isActive ? "#fff" : C.txS,
                  letterSpacing: "-0.005em",
                }}>{cc.name}</button>);
              })}
            </div>
          ) : (
            <div style={{ maxWidth: "100%", margin: "0 auto 16px", display: "flex", gap: 2, background: C.bL, padding: 3, borderRadius: 7, width: "fit-content", flexWrap: "wrap" }}>
              {BU_LIST.map(function(bu){
                var isActive = bu === orgBU;
                var color = BU_COLORS[bu] || "#374151";
                var code = (BU_META[bu] || {}).code || bu.slice(0,2).toUpperCase();
                // Count people in this BU
                var n = emps.filter(function(e){ return !(e.resign && e.resign.date) && (e.buAllocations || []).some(function(a){ return normalizeBU(a.bu) === bu; }); }).length;
                return (<button key={bu} onClick={function(){ setOrgBU(bu); }} style={{
                  padding: "6px 14px", borderRadius: 5, border: "none", cursor: "pointer",
                  fontFamily: ff, fontSize: 12, fontWeight: 600,
                  background: isActive ? color : "transparent",
                  color: isActive ? (code === "SN" ? "#000" : "#fff") : C.txS,
                  letterSpacing: "-0.005em",
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  <span style={{ display: "inline-block", padding: "1px 5px", background: isActive ? "rgba(255,255,255,0.2)" : color, color: isActive ? "inherit" : (code === "SN" ? "#000" : "#fff"), borderRadius: 3, fontSize: 10, fontWeight: 800, marginRight: 1 }}>{code}</span>
                  {bu} <span style={{ fontSize: 10, opacity: 0.85, fontWeight: 500 }}>({n})</span>
                </button>);
              })}
            </div>
          )}

          {/* Chart scroll wrapper — ให้เลื่อนแนวนอนได้ถ้าแผนกเยอะ */}
          <div id="org-print-area" style={{
            maxWidth: "100%", margin: "0 auto", overflowX: "auto", overflowY: "hidden",
            border: "1px solid " + C.border, borderRadius: 6, background: "#fff",
          }}>
          {/* Chart frame — กว้างตามจำนวน dept อัตโนมัติ + apply zoom transform */}
          <div ref={orgGridRef} data-org-frame="true" style={{
            minWidth: 1200, position: "relative", background: "#fff",
            transform: "scale(" + orgZoom + ")",
            transformOrigin: "top left",
            width: orgZoom !== 1 ? (100 / orgZoom) + "%" : "100%",
          }}>
            {/* SVG overlay — z-index 1 = เหนือสีพื้นแถบ, ใต้การ์ด (เส้นจะไปอยู่หลังรูป/info box อัตโนมัติ) */}
            <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1 }}>
              {orgLines.map(function(ln, i){
                return (<path key={i} d={ln.d}
                  stroke={ln.dashed ? "#64748B" : "#475569"}
                  strokeWidth={ln.dashed ? 1.8 : 2.2}
                  fill="none"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  shapeRendering="crispEdges"
                  strokeDasharray={ln.dashed ? "5 3" : "none"}
                  opacity={ln.dashed ? 0.85 : 1} />);
              })}
            </svg>
            {/* Title banner — includes date for export/print */}
            <div style={{ background: comp.color, color: "#fff", padding: "14px 24px", textAlign: "center", letterSpacing: "-0.01em", position: "relative" }}>
              <div style={{ fontSize: 22, fontWeight: 700 }}>
                Organizational Chart {comp.code}
              </div>
              <div style={{ fontSize: 11, fontWeight: 500, opacity: 0.85, marginTop: 3, letterSpacing: "0.04em" }}>
                {orgMode === "bu" ? ("BU View · " + orgBU) : "Company View"}
                {" · As of "}
                {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                {" · Total " + compEmps.length + " people"}
              </div>
            </div>

            {/* Exec area */}
            <div style={{ position: "relative", padding: "24px 24px 12px" }}>
              <div style={{ position: "absolute", left: 24, top: 20, fontSize: 22, fontWeight: 800, color: comp.color, letterSpacing: "-0.02em" }}>{comp.code}</div>
              {/* Top exec (CEO/Co-CEO) */}
              {top.length > 0 && (<div style={{ display: "flex", justifyContent: "center", gap: 18, marginBottom: 14 }}>
                {top.map(execCard)}
              </div>)}
              {/* C-level */}
              {cLev.length > 0 && (<div style={{ display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap" }}>
                {cLev.map(execCard)}
              </div>)}
              {execs.length === 0 && (<div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ยังไม่มีผู้บริหาร (CEO/CMO/CTO/COO/CFO) สำหรับ {comp.code}</div>)}
            </div>

            {/* Dept labels row */}
            {deptOrder.length > 0 && (<div style={{
              display: "grid",
              gridTemplateColumns: "50px repeat(" + deptOrder.length + ", minmax(140px, 1fr))",
              gap: 3, padding: "8px 0 8px 0", background: "#F8FAF5", borderTop: "1px solid " + C.border,
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#fff", background: "#1F2937", display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: "0.04em", margin: "0 2px" }}>Dept.</div>
              {deptOrder.map(function(d){
                var dKey = "__dept__" + d;
                return (<div key={d}
                  ref={function(el){ if (el) orgCardRefs.current[dKey] = el; else delete orgCardRefs.current[dKey]; }}
                  style={{
                    background: comp.color, color: "#fff", padding: "5px 8px",
                    fontSize: 10.5, fontWeight: 700, textAlign: "center", borderRadius: 2,
                    letterSpacing: "0.01em", textTransform: "uppercase",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>{d}</div>);
              })}
            </div>)}

            {/* ── Continuous level grid: 8 PG rows × dept cols, bands เป็น bg เฉย ๆ ── */}
            {deptOrder.length > 0 && (<div style={{
              display: "grid",
              gridTemplateColumns: "50px repeat(" + deptOrder.length + ", minmax(150px, 1fr))",
              borderTop: "1px solid " + C.border,
              position: "relative",
              backgroundImage: "radial-gradient(circle, #9CA3AF33 0.8px, transparent 0.8px)",
              backgroundSize: "22px 22px",
              backgroundPosition: "11px 11px",
            }}>
              {/* Left labels: 4 band labels, each spans 2 rows */}
              {["A","B","C","D"].map(function(bk, bi){
                var cfg = BAND_CFG[bk];
                return (<div key={"lbl-"+bk} style={{
                  gridColumn: "1",
                  gridRow: (bi*2+1) + " / span 2",
                  background: cfg.stripe,
                  color: "#fff", fontSize: 10, fontWeight: 800,
                  writingMode: "vertical-rl", transform: "rotate(180deg)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  letterSpacing: "0.08em", padding: "8px 2px",
                  borderBottom: bi < 3 ? "1px solid #fff" : "none",
                }}>{cfg.lbl}</div>);
              })}
              {/* Dept × PG cells (ไม่มี backbone เส้นประ — ใช้ SVG overlay ด้านบนวาดเส้น manager→subordinate แทน) */}
              {PG_ROWS.map(function(row, rowIdx){
                var cfg = BAND_CFG[row.band];
                // เส้นแบ่งเฉพาะระหว่าง band (ก่อน PG 6, 4, 2)
                var bandBreak = (rowIdx > 0 && PG_ROWS[rowIdx-1].band !== row.band);
                return deptOrder.map(function(d, colIdx){
                  var cellEmps = (grid[d] && grid[d][row.lv]) || [];
                  return (<div key={row.lv + "-" + d} style={{
                    gridColumn: (colIdx + 2),
                    gridRow: (rowIdx + 1),
                    background: cfg.bg,
                    padding: cellEmps.length > 0 ? "10px 6px" : "2px",
                    minHeight: cellEmps.length > 0 ? 86 : 14,
                    display: "flex", flexWrap: "wrap", gap: 8,
                    justifyContent: "center", alignItems: "flex-start",
                    borderTop: bandBreak ? "1px solid " + C.border : "none",
                    /* NO position:relative / z-index — ให้ cell เป็น static เพื่อให้ SVG z-index 1 วาดทับพื้นหลังสีได้ */
                  }}>
                    {cellEmps.map(empCard)}
                  </div>);
                });
              }).reduce(function(a,b){ return a.concat(b); }, [])}
            </div>)}

            {/* Summary + Signature */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, padding: "16px 20px", background: "#fff", borderTop: "1px solid " + C.border }}>
              {/* Summary table */}
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: C.txM, letterSpacing: "0.06em", marginBottom: 6, textTransform: "uppercase" }}>{t.summary} {comp.code}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", border: "1px solid " + C.border, fontSize: 10.5, textAlign: "center" }}>
                  {[
                    ["Unclassified", sum.unclassified],
                    ["Mgmt (7-8)", sum.mgmt],
                    ["Senior (5-6)", sum.sr],
                    ["Officer (1-4)", sum.officer],
                    ["Employee", sum.employee],
                    ["Freelance", sum.freelance],
                    ["Contract", sum.contract],
                    ["Total", total],
                    ["Vacant", 0],
                  ].map(function(r, i){
                    return (<React.Fragment key={r[0]}>
                      <div style={{ padding: "5px 4px", borderRight: i < 8 ? "1px solid " + C.border : "none", borderBottom: "1px solid " + C.border, background: "#F8FAF5", fontWeight: 700, color: C.txS, fontSize: 9.5 }}>{r[0]}</div>
                    </React.Fragment>);
                  })}
                  {[sum.unclassified, sum.mgmt, sum.sr, sum.officer, sum.employee, sum.freelance, sum.contract, total, 0].map(function(v, i){
                    return (<div key={"v"+i} style={{ padding: "5px 4px", borderRight: i < 8 ? "1px solid " + C.border : "none", fontWeight: 600, color: C.tx }}>{v}</div>);
                  })}
                </div>
              </div>
              {/* Signature block — แก้ได้ (เซ็น + วันที่ + ชื่อ) */}
              {(function(){
                var sigData = orgSig[comp.code] || {};
                function SigCell(role, label) {
                  var data = sigData[role] || {};
                  var sig = data.sig || ""; var d = data.date || ""; var nm = data.name || "";
                  function uploadSig() {
                    var input = document.createElement("input");
                    input.type = "file"; input.accept = "image/*";
                    input.onchange = function(ev) {
                      var file = ev.target.files[0]; if (!file) return;
                      var reader = new FileReader();
                      reader.onload = function(re){
                        // บีบอัดให้ ≤ 400x150 PNG (รองรับ transparency)
                        var img = new Image();
                        img.onload = function(){
                          var MAX_W = 400, MAX_H = 150;
                          var w = img.width, h = img.height;
                          var s = Math.min(MAX_W/w, MAX_H/h, 1);
                          w = Math.round(w*s); h = Math.round(h*s);
                          var canvas = document.createElement("canvas");
                          canvas.width = w; canvas.height = h;
                          var ctx = canvas.getContext("2d");
                          ctx.drawImage(img, 0, 0, w, h);
                          var compressed = canvas.toDataURL("image/png");
                          saveOrgSig(comp.code, role, "sig", compressed);
                        };
                        img.src = re.target.result;
                      };
                      reader.readAsDataURL(file);
                    };
                    input.click();
                  }
                  return (<div style={{ borderRight: role === "prepBy" ? "1px solid " + C.border : "none", display: "flex", flexDirection: "column" }}>
                    <div style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700, borderBottom: "1px solid " + C.border, color: C.txS, fontSize: 10 }}>{label}</div>
                    {/* signature area */}
                    <div onClick={uploadSig} title={t.uploadSig} style={{
                      minHeight: 50, padding: "4px", display: "flex", alignItems: "center", justifyContent: "center",
                      borderBottom: "1px solid " + C.border, cursor: "pointer",
                      background: sig ? "#fff" : "#FAFAF7",
                    }}>
                      {sig ? (
                        <img src={sig} alt="signature" style={{ maxHeight: 46, maxWidth: "100%", objectFit: "contain" }} />
                      ) : (
                        <span style={{ fontSize: 10, color: C.txM, fontStyle: "italic" }}>{t.clickToSign}</span>
                      )}
                    </div>
                    {/* name editable */}
                    <input value={nm} onChange={function(e){ saveOrgSig(comp.code, role, "name", e.target.value); }}
                      placeholder={lang === "en" ? "(name)" : "(ชื่อ)"}
                      style={{ padding: "4px 8px", border: "none", borderBottom: "1px solid " + C.border, fontSize: 10, fontFamily: ff, textAlign: "center", outline: "none", color: C.tx, background: "transparent" }} />
                    {/* date editable */}
                    <div style={{ display: "flex", alignItems: "center", padding: "3px 8px", gap: 4 }}>
                      <span style={{ fontSize: 10, color: C.txS }}>{t.date}:</span>
                      <input type="date" value={d || new Date().toISOString().slice(0,10)} onChange={function(e){ saveOrgSig(comp.code, role, "date", e.target.value); }}
                        style={{ flex: 1, padding: "1px 3px", border: "none", fontSize: 10, fontFamily: ff, outline: "none", color: C.tx, background: "transparent" }} />
                      {sig && <button onClick={function(e){ e.stopPropagation(); saveOrgSig(comp.code, role, "sig", ""); }} title={t.clearSig} style={{ background: "none", border: "none", cursor: "pointer", color: C.r, fontSize: 11, padding: 0 }}>✕</button>}
                    </div>
                  </div>);
                }
                return (<div style={{ border: "1px solid " + C.border, fontSize: 10, color: C.txS, display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                  {SigCell("prepBy", t.preparedBy)}
                  {SigCell("appBy", t.approvedBy)}
                  <div style={{ gridColumn: "1 / -1", padding: "4px 8px", textAlign: "right", fontSize: 9, color: C.txM, borderTop: "1px solid " + C.border }}>HR-S-01</div>
                </div>);
              })()}
            </div>
          </div>
          </div>{/* end scroll wrapper */}

          {/* Helper note */}
          <div style={{ maxWidth: "100%", margin: "10px auto 0", fontSize: 11, color: C.txM, textAlign: "center" }}>
            {t.clickEmpDetail} {compEmps.length} {t.chartActiveSuffix} {comp.code}
          </div>

          {/* Click-confirm popup */}
          {orgPopup && (<div style={{
            position: "fixed", inset: 0, background: "rgba(17,24,39,0.55)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 1000, padding: 20,
          }} onClick={function(){ setOrgPopup(null); setOrgEditOpen(false); }}>
            <div style={{
              background: "#fff", borderRadius: 12, padding: "24px 28px 20px",
              maxWidth: 440, width: "100%", fontFamily: ff,
              boxShadow: "0 10px 40px rgba(17,24,39,0.25)",
              maxHeight: "90vh", overflowY: "auto",
            }} onClick={function(e){ e.stopPropagation(); }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                <Av n={orgPopup.name} sz={56} pic={orgPopup.pic} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: C.tx, lineHeight: 1.25, overflow: "hidden", textOverflow: "ellipsis" }}>{lang === "en" ? (orgPopup.nameEn || orgPopup.name) : orgPopup.name}</div>
                  <div style={{ fontSize: 12, color: C.txS, marginTop: 2 }}>{orgPopup.pos || "—"}</div>
                  <div style={{ fontSize: 11, color: C.txM, marginTop: 2 }}>
                    {orgPopup.dept || "—"}{orgPopup.lv ? " · " + orgPopup.lv : ""}{orgPopup.ec ? " · " + orgPopup.ec : ""}
                  </div>
                </div>
                {role.canEdit && (
                  <button onClick={function(){ setOrgEditOpen(!orgEditOpen); }} title="แก้ไขข้อมูล" style={{
                    padding: "4px 10px", background: orgEditOpen ? comp.color : "#fff",
                    color: orgEditOpen ? "#fff" : comp.color,
                    border: "1px solid " + comp.color, borderRadius: 6,
                    fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap",
                  }}>{orgEditOpen ? (lang === "en" ? "✓ Done" : "✓ เสร็จ") : (lang === "en" ? "✏️ Edit" : "✏️ แก้")}</button>
                )}
              </div>

              {/* ── Quick Edit (แก้ข้อมูลเร็วใน popup) ── */}
              {role.canEdit && orgEditOpen && (function(){
                function updField(field, value) {
                  var targetId = orgPopup.id;
                  setEmps(function(p){ return p.map(function(x){ if (x.id !== targetId) return x; var n = {}; n[field] = value; return Object.assign({}, x, n); }); });
                  var upd = {}; upd[field] = value;
                  setOrgPopup(Object.assign({}, orgPopup, upd));
                }
                var L = lang === "en" ? {
                  edit: "✏️ Quick Edit", name: "Full Name", nameEn: "Full Name (EN)", nick: "Nickname",
                  pos: "Position", dept: "Department", lv: "Level (PG)", company: "Company",
                  empCode: "Emp Code", autoSave: "Auto-saved (local + cloud) · chart updates instantly",
                } : {
                  edit: "✏️ แก้ไขข้อมูลเร็ว", name: "ชื่อ-สกุล (TH)", nameEn: "ชื่อ-สกุล (EN)", nick: "ชื่อเล่น",
                  pos: "ตำแหน่ง (pos)", dept: "แผนก (dept)", lv: "ระดับ (lv)", company: "บริษัท",
                  empCode: "Emp Code", autoSave: "แก้แล้วบันทึกอัตโนมัติ (local + cloud) · ผังจะ update ทันที",
                };
                return (<div style={{ marginBottom: 14, padding: "12px", background: comp.color + "0A", borderRadius: 7, border: "1px solid " + comp.color + "33" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: comp.color, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 8 }}>{L.edit}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label style={{ fontSize: 10, color: C.txS, display: "block" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.name}</span>
                      <input value={orgPopup.name || ""} onChange={function(e){ updField("name", e.target.value); }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.nameEn}</span>
                      <input value={orgPopup.nameEn || ""} onChange={function(e){ updField("nameEn", e.target.value); }} placeholder="Mr./Ms. ..." style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.nick}</span>
                      <input value={orgPopup.nick || ""} onChange={function(e){ updField("nick", e.target.value); }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.empCode}</span>
                      <input value={orgPopup.ec || ""} onChange={function(e){ updField("ec", e.target.value); }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block", gridColumn: "1 / -1" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.pos}</span>
                      <input value={orgPopup.pos || ""} onChange={function(e){ updField("pos", e.target.value); }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.dept}</span>
                      <input value={orgPopup.dept || ""} onChange={function(e){ updField("dept", e.target.value); }} list="dept-list-popup" style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none" }} />
                      <datalist id="dept-list-popup">{allDepts.map(function(d){ return <option key={d} value={d} />; })}</datalist>
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.lv}</span>
                      <select value={orgPopup.lv || ""} onChange={function(e){ updField("lv", e.target.value); }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none", background: "#fff" }}>
                        <option value="">—</option>
                        <option value="Unclassified">Unclassified (C-Level)</option>
                        <option value="PG 8">PG 8</option>
                        <option value="PG 7">PG 7</option>
                        <option value="PG 6">PG 6</option>
                        <option value="PG 5">PG 5</option>
                        <option value="PG 4">PG 4</option>
                        <option value="PG 3">PG 3</option>
                        <option value="PG 2">PG 2</option>
                        <option value="PG 1">PG 1</option>
                      </select>
                    </label>
                    <label style={{ fontSize: 10, color: C.txS, display: "block", gridColumn: "1 / -1" }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{L.company}</span>
                      <select value={orgPopup.company || ""} onChange={function(e){ updField("company", e.target.value); }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none", background: "#fff" }}>
                        <option value="">—</option>
                        {COMPANIES.map(function(cc){ return <option key={cc.code} value={cc.code}>{cc.name}</option>; })}
                      </select>
                    </label>
                  </div>
                  <div style={{ fontSize: 10, color: C.txM, marginTop: 8, fontStyle: "italic" }}>{L.autoSave}</div>
                </div>);
              })()}

              {/* ── Manager section (เฉพาะ role ที่แก้ได้) — รองรับหลายหัวหน้า ── */}
              {role.canEdit && (function(){
                // Normalize: ใช้ managerIds (array) ก่อน; fall back ไป managerId (string) สำหรับข้อมูลเก่า
                var mgrList = (orgPopup.managerIds && orgPopup.managerIds.length) ? orgPopup.managerIds.slice() :
                              (orgPopup.managerId ? [orgPopup.managerId] : []);
                function saveMgrs(newList){
                  var targetId = orgPopup.id;
                  setEmps(function(p){ return p.map(function(x){ if (x.id !== targetId) return x; return Object.assign({}, x, { managerIds: newList, managerId: newList[0] || "" }); }); });
                  setOrgPopup(Object.assign({}, orgPopup, { managerIds: newList, managerId: newList[0] || "" }));
                }
                var ML = lang === "en" ? {
                  title: "Managers", count: " people", notSet: "Not set",
                  add: "+ Add", autoInfer: "Auto-inferred from PG in same dept",
                  primary: "(primary)", secondary: "(secondary)",
                } : {
                  title: "หัวหน้า", count: " คน", notSet: "ยังไม่กำหนด",
                  add: "+ เพิ่ม", autoInfer: "ระบบ auto-infer จาก PG ใน dept เดียวกัน",
                  primary: "(หลัก)", secondary: "(รอง)",
                };
                return (<div style={{ marginBottom: 14, padding: "10px 12px", background: C.bL, borderRadius: 7, border: "1px solid " + C.border }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>{ML.title} · {mgrList.length > 0 ? mgrList.length + ML.count : ML.notSet}</div>
                    <button onClick={function(){ setOrgMgrSearch(""); setOrgMgrPicker(orgPopup); }} style={{
                      padding: "3px 10px", background: comp.color, color: "#fff",
                      border: "none", borderRadius: 4,
                      fontFamily: ff, fontSize: 10.5, fontWeight: 600, cursor: "pointer",
                    }}>{ML.add}</button>
                  </div>
                  {mgrList.length === 0 && (
                    <div style={{ fontSize: 11, color: C.txM, fontStyle: "italic", padding: "4px 0" }}>{ML.autoInfer}</div>
                  )}
                  {mgrList.map(function(mid, idx){
                    var mgr = emps.find(function(x){ return (x.ec || x.id) === mid; });
                    if (!mgr) return null;
                    return (<div key={mid} style={{
                      display: "flex", alignItems: "center", gap: 8, padding: "5px 8px",
                      background: "#fff", borderRadius: 5, marginBottom: 4,
                      border: "1px solid " + C.border,
                    }}>
                      <Av n={mgr.name} sz={24} pic={mgr.pic} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {lang === "en" ? (mgr.nameEn || mgr.name) : mgr.name} {idx === 0 ? <span style={{ fontSize: 9, fontWeight: 700, color: comp.color, marginLeft: 4 }}>{ML.primary}</span> : <span style={{ fontSize: 9, fontWeight: 500, color: C.txM, marginLeft: 4 }}>{ML.secondary}</span>}
                        </div>
                        <div style={{ fontSize: 10, color: C.txM, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mgr.pos || "—"} · {mgr.lv || "—"}</div>
                      </div>
                      <button onClick={function(){ var newList = mgrList.filter(function(_, i){ return i !== idx; }); saveMgrs(newList); }} title="ลบหัวหน้าคนนี้" style={{
                        background: "none", border: "none", cursor: "pointer",
                        color: C.r, fontSize: 14, padding: "2px 6px", lineHeight: 1,
                      }}>✕</button>
                    </div>);
                  })}
                </div>);
              })()}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button onClick={function(){ setOrgPopup(null); setOrgEditOpen(false); }} style={{
                  flex: "1 1 60px", padding: "9px 10px", background: C.bg,
                  border: "1px solid " + C.border, borderRadius: 7,
                  fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer", color: C.txS,
                }}>{lang === "en" ? "Close" : "ปิด"}</button>
                {role.canDelete && !(orgPopup.resign && orgPopup.resign.date) && (
                  <button onClick={function(){
                    var nm = (lang === "en" ? (orgPopup.nameEn || orgPopup.name) : orgPopup.name);
                    if (!confirm((lang === "en" ? "Resign " : "ทำลาออก ") + nm + "?")) return;
                    var target = orgPopup;
                    setOrgPopup(null); setOrgEditOpen(false);
                    setView("main"); setSelId(target.id); setTab("info");
                  }} style={{
                    flex: "1 1 100px", padding: "9px 10px", background: "#fff", color: C.r,
                    border: "1px solid " + C.r + "66", borderRadius: 7,
                    fontFamily: ff, fontSize: 11.5, fontWeight: 500, cursor: "pointer",
                  }}>🚪 {t.resign}</button>
                )}
                <button onClick={function(){
                  var target = orgPopup;
                  setOrgPopup(null); setOrgEditOpen(false);
                  setView("main"); setSelId(target.id); setTab("info");
                }} style={{
                  flex: "2 1 140px", padding: "9px 12px", background: comp.color, color: "#fff",
                  border: "none", borderRadius: 7,
                  fontFamily: ff, fontSize: 12, fontWeight: 600, cursor: "pointer",
                  letterSpacing: "-0.005em",
                }}>{lang === "en" ? "View Full Profile →" : "ดูโปรไฟล์เต็ม →"}</button>
              </div>
            </div>
          </div>)}

          {/* Manager Picker modal */}
          {orgMgrPicker && (function(){
            var target = orgMgrPicker;
            // รองรับเลือกข้ามบริษัทได้ (SYNTECH/SYNHUB/KUSTO โคกันได้)
            var candidates = emps.filter(function(x){
              if (x.id === target.id) return false;
              if (x.resign && x.resign.date) return false;
              if (orgMgrSearch) {
                var q = orgMgrSearch.toLowerCase();
                var hay = ((x.name || "") + " " + (x.nickname || "") + " " + (x.pos || "") + " " + (x.dept || "") + " " + (x.ec || "") + " " + (x.company || "")).toLowerCase();
                if (hay.indexOf(q) < 0) return false;
              }
              return true;
            });
            // group by company → dept → sort by PG desc (ภายในแผนกเดียวกัน)
            var byCoD = {};
            candidates.forEach(function(x){
              var cc = getCompany(x.company); var cCode = cc ? cc.code : "SYNTECH";
              if (!byCoD[cCode]) byCoD[cCode] = {};
              var d = x.dept || "ไม่ระบุ";
              if (!byCoD[cCode][d]) byCoD[cCode][d] = [];
              byCoD[cCode][d].push(x);
            });
            function lvN(lv){ if (!lv) return 0; var m = String(lv).match(/(\d+)/); return m ? parseInt(m[1],10) : 0; }
            // sort each dept
            Object.keys(byCoD).forEach(function(co){
              Object.keys(byCoD[co]).forEach(function(d){
                byCoD[co][d].sort(function(a,b){ return lvN(b.lv) - lvN(a.lv); });
              });
            });
            // company order: target's company first, then the others
            var targetCompany = getCompany(target.company); var tCode = targetCompany ? targetCompany.code : "SYNTECH";
            var companyOrder = [tCode].concat(COMPANIES.map(function(c){ return c.code; }).filter(function(c){ return c !== tCode; }));
            companyOrder = companyOrder.filter(function(c){ return byCoD[c]; });
            return (<div style={{
              position: "fixed", inset: 0, background: "rgba(17,24,39,0.6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: 1100, padding: 20,
            }} onClick={function(){ setOrgMgrPicker(null); }}>
              <div style={{
                background: "#fff", borderRadius: 12, padding: "20px 22px",
                maxWidth: 560, width: "100%", fontFamily: ff,
                boxShadow: "0 12px 48px rgba(17,24,39,0.3)",
                display: "flex", flexDirection: "column", maxHeight: "85vh",
              }} onClick={function(e){ e.stopPropagation(); }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.tx, marginBottom: 2 }}>{lang === "en" ? "Select manager of" : "เลือกหัวหน้าของ"} <span style={{ color: comp.color }}>{lang === "en" ? (target.nameEn || target.name) : target.name}</span></div>
                <div style={{ fontSize: 11, color: C.txM, marginBottom: 10 }}>{lang === "en" ? "Multi-select · cross-company OK · 1st = primary (solid) · rest = secondary (dashed)" : "เลือกได้หลายคน · ข้ามบริษัทได้ · คนแรก = หัวหน้าหลัก (เส้นทึบ) · ที่เหลือ = หัวหน้ารอง (เส้นประ)"}</div>
                <input placeholder={lang === "en" ? "🔍 Search name / position / dept..." : "🔍 ค้นหาชื่อ / ตำแหน่ง / แผนก..."} value={orgMgrSearch} onChange={function(e){ setOrgMgrSearch(e.target.value); }} style={{
                  width: "100%", padding: "8px 10px", borderRadius: 7,
                  border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", background: C.bL,
                  marginBottom: 10,
                }} />
                <div style={{ flex: 1, overflowY: "auto", border: "1px solid " + C.border, borderRadius: 7, background: "#FAFAF7" }}>
                  {companyOrder.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ไม่พบพนักงานที่ตรงเงื่อนไข</div>}
                  {companyOrder.map(function(coCode){
                    var co = getCompany(coCode) || { code: coCode, name: coCode, color: "#6B7280" };
                    var depts = Object.keys(byCoD[coCode]).sort();
                    return (<div key={coCode}>
                      {/* Company header (sticky) */}
                      <div style={{ padding: "7px 10px", background: co.color, color: "#fff", fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", position: "sticky", top: 0, zIndex: 2 }}>
                        🏛️ {co.name} ({coCode})
                      </div>
                      {depts.map(function(d){
                        return (<div key={coCode+"-"+d}>
                          <div style={{ padding: "5px 10px", background: "#EFF1F3", fontSize: 9.5, fontWeight: 700, color: C.txS, letterSpacing: "0.04em", textTransform: "uppercase", position: "sticky", top: 28, zIndex: 1 }}>{d}</div>
                          {byCoD[coCode][d].map(function(x){
                            var curList = (target.managerIds && target.managerIds.length) ? target.managerIds.slice() : (target.managerId ? [target.managerId] : []);
                            var xKey = x.ec || x.id;
                            var isSelected = curList.indexOf(xKey) >= 0;
                            var isCrossCo = (coCode !== tCode);
                            return (<div key={x.id} onClick={function(){
                              var targetId = target.id;
                              var newList = curList.slice();
                              if (isSelected) {
                                newList = newList.filter(function(k){ return k !== xKey; });
                              } else {
                                newList.push(xKey);
                              }
                              setEmps(function(p){ return p.map(function(e2){ if (e2.id !== targetId) return e2; return Object.assign({}, e2, { managerIds: newList, managerId: newList[0] || "" }); }); });
                              var updated = Object.assign({}, target, { managerIds: newList, managerId: newList[0] || "" });
                              setOrgPopup(updated);
                              setOrgMgrPicker(updated);
                            }} style={{
                              display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                              cursor: "pointer", borderBottom: "1px solid " + C.border,
                              background: isSelected ? comp.color + "18" : "transparent",
                            }} onMouseOver={function(ev){ ev.currentTarget.style.background = isSelected ? comp.color + "22" : comp.color + "10"; }} onMouseOut={function(ev){ ev.currentTarget.style.background = isSelected ? comp.color + "18" : "transparent"; }}>
                              <Av n={x.name} sz={28} pic={x.pic} />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 12, fontWeight: 600, color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {lang === "en" ? (x.nameEn || x.name) : x.name}
                                  {isCrossCo && <span style={{ marginLeft: 6, fontSize: 9, fontWeight: 700, color: co.color, padding: "1px 5px", background: co.color + "18", borderRadius: 3 }}>{coCode}</span>}
                                </div>
                                <div style={{ fontSize: 10.5, color: C.txS, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.pos || "—"} · {x.lv || "—"}</div>
                              </div>
                              <div style={{
                                width: 20, height: 20, borderRadius: 4,
                                border: "1.5px solid " + (isSelected ? comp.color : C.border),
                                background: isSelected ? comp.color : "#fff",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                color: "#fff", fontSize: 12, fontWeight: 700,
                              }}>{isSelected ? "✓" : ""}</div>
                            </div>);
                          })}
                        </div>);
                      })}
                    </div>);
                  })}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button onClick={function(){ setOrgMgrPicker(null); }} style={{
                    flex: 1, padding: "9px 12px", background: C.bg,
                    border: "1px solid " + C.border, borderRadius: 7,
                    fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer", color: C.txS,
                  }}>{lang === "en" ? "Close" : "ปิด"}</button>
                </div>
              </div>
            </div>);
          })()}
        </div>);
      })()}

      {/* ═══ MAIN EMPLOYEE DB VIEW ═══ */}
      {/* ═══ SURVEY IMPORT PREVIEW MODAL ═══ */}
      {surveyPreview && (function(){
        var sp = surveyPreview;
        var SL = lang === "en" ? {
          title: "📊 Survey Import Preview", file: "File", rows: "rows",
          info: "Survey Info", surveyName: "Survey Name", surveyType: "Type", surveyDate: "Date",
          mapping: "Column Mapping (auto-detected)",
          emailCol: "Email column", nameCol: "Name column", scoreCols: "Score columns",
          commentCols: "Comment columns", detected: "detected",
          matchResult: "Match Result", matched: "Matched", unmatched: "Not Found",
          unmatchedHint: "These rows will be skipped — names not found in employee database",
          cancel: "Cancel", confirm: "✓ Import",
          types: { engagement: "Employee Engagement", "360": "360° Feedback", wellness: "Workplace Wellness", exit: "Exit Interview", custom: "Custom Survey" },
        } : {
          title: "📊 Preview การ Import Survey", file: "ไฟล์", rows: "แถว",
          info: "ข้อมูลแบบสำรวจ", surveyName: "ชื่อแบบสำรวจ", surveyType: "ประเภท", surveyDate: "วันที่",
          mapping: "การจับคู่คอลัมน์ (ตรวจจับอัตโนมัติ)",
          emailCol: "Column ของ Email", nameCol: "Column ของ Name", scoreCols: "Columns คะแนน",
          commentCols: "Columns ความเห็น", detected: "รายการ",
          matchResult: "ผลการ Match", matched: "จับคู่ได้", unmatched: "ไม่พบ",
          unmatchedHint: "แถวเหล่านี้จะถูกข้าม — ไม่พบชื่อใน Database",
          cancel: "ยกเลิก", confirm: "✓ Import",
          types: { engagement: "Employee Engagement", "360": "360° Feedback", wellness: "Workplace Wellness", exit: "Exit Interview", custom: "แบบสำรวจอื่นๆ" },
        };
        return (<div style={{
          position: "fixed", inset: 0, background: "rgba(17,24,39,0.7)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 1100, padding: 20,
        }} onClick={function(){ setSurveyPreview(null); }}>
          <div style={{
            background: "#fff", borderRadius: 14,
            maxWidth: 720, width: "100%", maxHeight: "90vh", overflow: "hidden", fontFamily: ff,
            boxShadow: "0 20px 60px rgba(17,24,39,0.4)",
            display: "flex", flexDirection: "column",
          }} onClick={function(e){ e.stopPropagation(); }}>
            {/* Header */}
            <div style={{ padding: "14px 20px", borderBottom: "1px solid " + C.border, background: C.bL2 || "#E8F4FD" }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#1976D2" }}>{SL.title}</div>
              <div style={{ fontSize: 11, color: C.txS, marginTop: 2 }}>{SL.file}: <b>{sp.fileName}</b> · {sp.totalRows} {SL.rows}</div>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              {/* Survey info */}
              <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>{SL.info}</div>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
                <label style={{ fontSize: 10, color: C.txS }}>
                  <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{SL.surveyName}</span>
                  <input value={sp.surveyName} onChange={function(e){ setSurveyPreview(Object.assign({}, sp, { surveyName: e.target.value })); }} style={{ width: "100%", padding: "6px 8px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none" }} />
                </label>
                <label style={{ fontSize: 10, color: C.txS }}>
                  <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{SL.surveyType}</span>
                  <select value={sp.surveyType} onChange={function(e){ setSurveyPreview(Object.assign({}, sp, { surveyType: e.target.value })); }} style={{ width: "100%", padding: "6px 8px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", background: "#fff" }}>
                    <option value="engagement">{SL.types.engagement}</option>
                    <option value="360">{SL.types["360"]}</option>
                    <option value="wellness">{SL.types.wellness}</option>
                    <option value="exit">{SL.types.exit}</option>
                    <option value="custom">{SL.types.custom}</option>
                  </select>
                </label>
                <label style={{ fontSize: 10, color: C.txS }}>
                  <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{SL.surveyDate}</span>
                  <input type="date" value={sp.surveyDate} onChange={function(e){ setSurveyPreview(Object.assign({}, sp, { surveyDate: e.target.value })); }} style={{ width: "100%", padding: "6px 8px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none" }} />
                </label>
              </div>

              {/* Column mapping — editable */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, letterSpacing: "0.04em", textTransform: "uppercase" }}>{SL.mapping}</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {mappingTemplates.length > 0 && (<select value="" onChange={function(e){
                    var t = mappingTemplates.find(function(x){ return x.id === e.target.value; });
                    if (!t) return;
                    setSurveyPreview(Object.assign({}, sp, {
                      emailCol: sp.headers.indexOf(t.emailCol) >= 0 ? t.emailCol : sp.emailCol,
                      nameCol: sp.headers.indexOf(t.nameCol) >= 0 ? t.nameCol : sp.nameCol,
                      assessorCol: sp.headers.indexOf(t.assessorCol) >= 0 ? t.assessorCol : sp.assessorCol,
                      assessedCol: sp.headers.indexOf(t.assessedCol) >= 0 ? t.assessedCol : sp.assessedCol,
                      cycleCol: sp.headers.indexOf(t.cycleCol) >= 0 ? t.cycleCol : sp.cycleCol,
                      yearsCol: sp.headers.indexOf(t.yearsCol) >= 0 ? t.yearsCol : sp.yearsCol,
                      deptCol: sp.headers.indexOf(t.deptCol) >= 0 ? t.deptCol : sp.deptCol,
                      scoreCols: (t.scoreCols || []).filter(function(c){ return sp.headers.indexOf(c) >= 0; }),
                      commentCols: (t.commentCols || []).filter(function(c){ return sp.headers.indexOf(c) >= 0; }),
                      skippedAggregate: (t.skippedAggregate || []).filter(function(c){ return sp.headers.indexOf(c) >= 0; }),
                    }));
                    e.target.value = "";
                  }} style={{ padding: "4px 8px", fontSize: 10, fontFamily: ff, border: "1px solid " + C.border, borderRadius: 4, cursor: "pointer", background: "#fff" }}>
                    <option value="">📂 {lang === "en" ? "Load Template" : "โหลด Template"}</option>
                    {mappingTemplates.map(function(t){ return <option key={t.id} value={t.id}>{t.name}</option>; })}
                  </select>)}
                  <button onClick={function(){ setSurveyPreview(Object.assign({}, sp, { editMapping: !sp.editMapping })); }} style={{
                    padding: "4px 10px", background: sp.editMapping ? "#1976D2" : "#fff", color: sp.editMapping ? "#fff" : "#1976D2",
                    border: "1.5px solid #1976D2", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 700, cursor: "pointer",
                  }}>{sp.editMapping ? "✓ " + (lang === "en" ? "Done" : "เสร็จ") : "✏ " + (lang === "en" ? "Edit Mapping" : "แก้ Mapping")}</button>
                </div>
              </div>
              {!sp.editMapping ? (<div style={{ padding: 10, background: C.bL, borderRadius: 7, border: "1px solid " + C.border, marginBottom: 16, fontSize: 11 }}>
                {sp.emailCol && <div style={{ marginBottom: 4 }}><b>{SL.emailCol}:</b> <span style={{ color: C.g }}>{sp.emailCol}</span></div>}
                {sp.nameCol && <div style={{ marginBottom: 4 }}><b>{SL.nameCol}:</b> <span style={{ color: C.g }}>{sp.nameCol}</span></div>}
                {sp.assessedCol && <div style={{ marginBottom: 4 }}><b>{lang === "en" ? "Assessed person column" : "Column ผู้ถูกประเมิน"}:</b> <span style={{ color: "#1976D2", fontWeight: 700 }}>{sp.assessedCol}</span></div>}
                {sp.assessorCol && <div style={{ marginBottom: 4 }}><b>{lang === "en" ? "Assessor column" : "Column ผู้ประเมิน"}:</b> <span style={{ color: "#1976D2" }}>{sp.assessorCol}</span></div>}
                <div style={{ marginBottom: 4 }}><b>{SL.scoreCols}:</b> <span style={{ color: C.g, fontWeight: 700 }}>{sp.scoreCols.length} {SL.detected}</span> <span style={{ color: C.txM, fontSize: 10 }}>({sp.scoreCols.slice(0,5).join(", ")}{sp.scoreCols.length > 5 ? "..." : ""})</span></div>
                <div style={{ marginBottom: 4 }}><b>{SL.commentCols}:</b> <span style={{ color: C.b }}>{sp.commentCols.length} {SL.detected}</span> {sp.commentCols.length > 0 && <span style={{ color: C.txM, fontSize: 10 }}>({sp.commentCols.slice(0,3).join(", ")})</span>}</div>
              </div>) : (<div style={{ padding: 12, background: "#F0F9FF", borderRadius: 7, border: "1.5px solid #1976D2", marginBottom: 16, fontSize: 11 }}>
                <div style={{ fontSize: 10, color: C.txS, marginBottom: 10, fontStyle: "italic" }}>
                  💡 {lang === "en" ? "Pick which column represents what — system will re-process matching when you save." : "เลือกว่า column ไหนคืออะไร — กดเสร็จแล้วระบบจะ match ใหม่"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                  {[
                    { k: "emailCol", l: lang === "en" ? "📧 Email" : "📧 Email" },
                    { k: "nameCol", l: lang === "en" ? "👤 Name" : "👤 ชื่อ" },
                    { k: "assessorCol", l: lang === "en" ? "✏ Assessor (who answered)" : "✏ ผู้ประเมิน" },
                    { k: "assessedCol", l: lang === "en" ? "🎯 Assessed Person (360° only)" : "🎯 ผู้ถูกประเมิน (360° เท่านั้น)" },
                    { k: "cycleCol", l: lang === "en" ? "📅 Cycle/Round" : "📅 รอบการประเมิน" },
                    { k: "yearsCol", l: lang === "en" ? "⏱ Years of Service" : "⏱ ระยะเวลาทำงาน" },
                    { k: "deptCol", l: lang === "en" ? "🏢 Department" : "🏢 แผนก" },
                  ].map(function(field){
                    return (<label key={field.k} style={{ fontSize: 10, color: C.txS }}>
                      <span style={{ display: "block", marginBottom: 2, fontWeight: 600 }}>{field.l}</span>
                      <select value={sp[field.k] || ""} onChange={function(e){
                        var newVal = e.target.value || null;
                        setSurveyPreview(Object.assign({}, sp, { [field.k]: newVal }));
                      }} style={{ width: "100%", padding: "5px 7px", borderRadius: 4, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none", background: "#fff" }}>
                        <option value="">— {lang === "en" ? "(none)" : "(ไม่มี)"} —</option>
                        {sp.headers.map(function(h){ return <option key={h} value={h}>{String(h).slice(0, 80)}</option>; })}
                      </select>
                    </label>);
                  })}
                </div>
                {/* Score / Comment / Skip multi-select */}
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.txM, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.04em" }}>{lang === "en" ? "Categorize each remaining column:" : "จัดประเภทแต่ละ column ที่เหลือ:"}</div>
                  <div style={{ maxHeight: 200, overflowY: "auto", border: "1px solid " + C.border, borderRadius: 5, background: "#fff" }}>
                    {sp.headers.map(function(h){
                      // Skip role-assigned columns
                      var roleCols = [sp.emailCol, sp.nameCol, sp.assessorCol, sp.assessedCol, sp.cycleCol, sp.yearsCol, sp.deptCol];
                      if (roleCols.indexOf(h) >= 0) return null;
                      var category = "";
                      if (sp.scoreCols.indexOf(h) >= 0) category = "score";
                      else if (sp.commentCols.indexOf(h) >= 0) category = "comment";
                      else if ((sp.skippedAggregate || []).indexOf(h) >= 0) category = "skip";
                      return (<div key={h} style={{ display: "grid", gridTemplateColumns: "1fr 130px", gap: 6, padding: "4px 8px", borderBottom: "1px solid " + C.border, alignItems: "center", fontSize: 10 }}>
                        <span style={{ color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={h}>{String(h).slice(0, 80)}</span>
                        <select value={category} onChange={function(e){
                          var newCat = e.target.value;
                          setSurveyPreview(function(prev){
                            var s = (prev.scoreCols || []).filter(function(c){ return c !== h; });
                            var c = (prev.commentCols || []).filter(function(x){ return x !== h; });
                            var sk = (prev.skippedAggregate || []).filter(function(x){ return x !== h; });
                            if (newCat === "score") s.push(h);
                            else if (newCat === "comment") c.push(h);
                            else if (newCat === "skip") sk.push(h);
                            return Object.assign({}, prev, { scoreCols: s, commentCols: c, skippedAggregate: sk });
                          });
                        }} style={{ padding: "3px 5px", border: "1px solid " + C.border, borderRadius: 3, fontSize: 10, fontFamily: ff, background: category === "score" ? "#1D6B3520" : category === "comment" ? "#1976D220" : category === "skip" ? "#C0392B20" : "#fff", cursor: "pointer" }}>
                          <option value="">— {lang === "en" ? "Unassigned" : "ยังไม่กำหนด"} —</option>
                          <option value="score">📊 {lang === "en" ? "Score Question" : "ข้อคำถาม (Score)"}</option>
                          <option value="comment">💬 {lang === "en" ? "Comment" : "ความเห็น (Comment)"}</option>
                          <option value="skip">⏭ {lang === "en" ? "Skip (aggregate)" : "ข้าม (Total/%/รวม)"}</option>
                        </select>
                      </div>);
                    }).filter(Boolean)}
                  </div>
                </div>
                {/* Re-match + Save Template */}
                <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                  <button onClick={function(){
                    var nm = prompt(lang === "en" ? "Save mapping as template — name?" : "บันทึก mapping เป็น template — ตั้งชื่อ:", sp.surveyName.slice(0, 40));
                    if (!nm) return;
                    var tpl = {
                      id: uid(), name: nm, createdAt: new Date().toISOString(),
                      emailCol: sp.emailCol, nameCol: sp.nameCol,
                      assessorCol: sp.assessorCol, assessedCol: sp.assessedCol,
                      cycleCol: sp.cycleCol, yearsCol: sp.yearsCol, deptCol: sp.deptCol,
                      scoreCols: sp.scoreCols.slice(),
                      commentCols: sp.commentCols.slice(),
                      skippedAggregate: (sp.skippedAggregate || []).slice(),
                    };
                    setMappingTemplates(function(prev){ return [tpl].concat(prev); });
                    alert(lang === "en" ? "✓ Saved template: " + nm : "✓ บันทึก template: " + nm);
                  }} style={{ padding: "5px 12px", background: "#1976D2", color: "#fff", border: "none", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 700, cursor: "pointer" }}>💾 {lang === "en" ? "Save as Template" : "บันทึกเป็น Template"}</button>
                  {mappingTemplates.length > 0 && (<button onClick={function(){
                    if (!confirm(lang === "en" ? "Delete all saved mapping templates?" : "ลบ mapping templates ทั้งหมด?")) return;
                    setMappingTemplates([]);
                  }} style={{ padding: "5px 12px", background: "#fff", color: C.r, border: "1px solid " + C.r + "55", borderRadius: 4, fontFamily: ff, fontSize: 10, fontWeight: 600, cursor: "pointer" }}>🗑 {lang === "en" ? "Clear All Templates" : "ล้าง Templates"}</button>)}
                </div>
                <div style={{ marginTop: 8, padding: "6px 10px", background: C.yL, borderRadius: 4, fontSize: 10, color: C.y, border: "1px solid " + C.y + "33" }}>
                  ⚠ {lang === "en" ? "Note: Changes to mapping will be applied when you click Import (re-aggregation happens automatically)." : "หมายเหตุ: การเปลี่ยน mapping จะมีผลเมื่อกด Import (ระบบ re-aggregate ให้อัตโนมัติ)"}
                </div>
              </div>)}
              {!sp.editMapping && sp.skippedAggregate && sp.skippedAggregate.length > 0 && (<div style={{ marginTop: -10, marginBottom: 16, padding: "5px 10px", background: "#FFF8E1", borderRadius: 4, border: "1px solid " + C.y + "40", fontSize: 11 }}>
                <b style={{ color: "#A47917" }}>⏭ {lang === "en" ? "Skipped aggregate columns" : "ข้าม column สรุป (ไม่ใช่คำถาม)"}:</b>
                <span style={{ color: C.txM, fontSize: 10, marginLeft: 4 }}>{sp.skippedAggregate.join(" · ")}</span>
              </div>)}

              {/* 360 mode hint */}
              {sp.mode === "360" && (<div style={{ padding: "8px 12px", background: "#E8F4FD", borderRadius: 7, marginBottom: 12, fontSize: 11, color: "#1976D2", border: "1px solid #1976D233" }}>
                🎯 <b>{lang === "en" ? "360° Mode detected" : "ตรวจพบโหมด 360°"}</b> — {lang === "en" ? "1 row = 1 assessor evaluating 1 person · groups by " : "1 แถว = ผู้ประเมิน 1 คน · จัดกลุ่มตาม "}<b>{sp.assessedCol}</b>
              </div>)}
              {/* Engagement mode hint */}
              {sp.mode === "generic" && sp.isEngagement && (<div style={{ padding: "8px 12px", background: "#F3E8FF", borderRadius: 7, marginBottom: 12, fontSize: 11, color: "#7B3FA0", border: "1px solid #7B3FA033" }}>
                💼 <b>{lang === "en" ? "Engagement Survey detected" : "ตรวจพบโหมด Engagement Survey"}</b> — {lang === "en" ? "1 row = 1 employee's opinion of company · matched by assessor name (" : "1 แถว = ความเห็นของพนักงาน 1 คนต่อองค์กร · จับคู่ด้วยชื่อผู้ประเมิน ("}<b>{sp.matchedByAssessor}</b>{lang === "en" ? " matched by name)" : " คน match ด้วยชื่อ)"}
              </div>)}

              {/* Match result */}
              <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>{SL.matchResult}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
                <div style={{ padding: 12, background: C.gL, borderRadius: 7, border: "1px solid " + C.g + "33" }}>
                  <div style={{ fontSize: 10, color: C.txS, marginBottom: 4 }}>✓ {SL.matched} {sp.mode === "360" ? (lang === "en" ? "(person being assessed)" : "(ผู้ถูกประเมิน)") : ""}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: C.g }}>{sp.matched.length}</div>
                </div>
                <div style={{ padding: 12, background: C.rL, borderRadius: 7, border: "1px solid " + C.r + "33" }}>
                  <div style={{ fontSize: 10, color: C.txS, marginBottom: 4 }}>⚠ {SL.unmatched}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: C.r }}>{sp.unmatched.length}</div>
                </div>
              </div>

              {/* Matched preview */}
              {sp.matched.length > 0 && (<div style={{ marginBottom: 12 }}>
                {(function(){
                  var ambigCount = sp.matched.filter(function(m){ return m.ambiguous; }).length;
                  return (<div style={{ fontSize: 11, fontWeight: 700, color: C.g, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
                    <span>✓ {SL.matched} ({sp.matched.length})</span>
                    {ambigCount > 0 && <span style={{ color: "#D4761A", fontWeight: 700 }}>⚠ {ambigCount} {lang === "en" ? "ambiguous — please pick" : "ชื่อซ้ำ — กรุณาเลือก"}</span>}
                  </div>);
                })()}
                <div style={{ maxHeight: 320, overflowY: "auto", border: "1px solid " + C.border, borderRadius: 6, fontSize: 11, background: "#FAFAF7" }}>
                  {sp.matched.map(function(m, i){
                    var isAmbig = m.ambiguous;
                    return (<div key={i} style={{ borderBottom: "1px solid " + C.border, background: isAmbig ? "#FFF8E1" : "transparent" }}>
                      {/* Top row */}
                      <div style={{ padding: "6px 10px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        {sp.mode === "360" && <span style={{ background: isAmbig ? "#D4761A" : "#E8F4FD", color: isAmbig ? "#fff" : "#1976D2", padding: "2px 7px", borderRadius: 3, fontSize: 10, fontWeight: 700, minWidth: 60, textAlign: "center" }}>"{m.assessed}"</span>}
                        <span style={{ color: C.txM, fontSize: 11 }}>→</span>
                        {m.candidates && m.candidates.length > 1 ? (
                          <select value={m.emp.id} onChange={function(ev){
                            var pickId = ev.target.value;
                            setSurveyPreview(function(prev){
                              var newMatched = prev.matched.slice();
                              newMatched[i] = Object.assign({}, newMatched[i], { emp: newMatched[i].candidates.find(function(c){ return c.id === pickId; }) || newMatched[i].emp });
                              return Object.assign({}, prev, { matched: newMatched });
                            });
                          }} style={{
                            flex: "1 1 200px", padding: "4px 6px", borderRadius: 5,
                            border: "1.5px solid " + (isAmbig ? "#D4761A" : C.border),
                            fontSize: 11, fontWeight: 600, fontFamily: ff, outline: "none",
                            background: "#fff", cursor: "pointer",
                          }}>
                            {m.candidates.map(function(c){
                              var displayName = lang === "en" ? (c.nameEn || c.name) : c.name;
                              return <option key={c.id} value={c.id}>{displayName} · {c.dept || "—"} · {c.lv || "—"} · {c.ec || ""}</option>;
                            })}
                          </select>
                        ) : (
                          <span style={{ flex: 1, fontWeight: 600 }}>{lang === "en" ? (m.emp.nameEn || m.emp.name) : m.emp.name} <span style={{ color: C.txS, fontWeight: 400 }}>· {m.emp.dept || "—"}</span></span>
                        )}
                        {sp.mode === "360" && <span style={{ background: C.gL, color: C.g, padding: "2px 7px", borderRadius: 3, fontSize: 10, fontWeight: 700 }}>{m.feedbacks.length} {lang === "en" ? "assessors" : "ผู้ประเมิน"}</span>}
                        {/* ✂ Split button (only when ambiguous + 360 mode + 2+ feedbacks) */}
                        {isAmbig && sp.mode === "360" && m.feedbacks.length >= 2 && (
                          <button onClick={function(){
                            setSurveyPreview(function(prev){
                              var newMatched = prev.matched.slice();
                              var t = newMatched[i];
                              var splitMode = !t.splitMode;
                              // Initialize per-row assignments to default candidate
                              var assignments = t.feedbackAssignments || t.feedbacks.map(function(){ return t.emp.id; });
                              newMatched[i] = Object.assign({}, t, { splitMode: splitMode, feedbackAssignments: assignments });
                              return Object.assign({}, prev, { matched: newMatched });
                            });
                          }} title={lang === "en" ? "Split rows: assign each assessor to different person" : "แยกแถว: กำหนดแต่ละผู้ประเมินไปคนละคน"} style={{
                            background: m.splitMode ? "#D4761A" : "#fff",
                            color: m.splitMode ? "#fff" : "#D4761A",
                            border: "1.5px solid #D4761A", borderRadius: 4,
                            fontFamily: ff, fontSize: 10, fontWeight: 700,
                            padding: "3px 8px", cursor: "pointer",
                          }}>{m.splitMode ? "✓ " + (lang === "en" ? "Splitting" : "กำลังแยก") : "✂ Split"}</button>
                        )}
                        <button onClick={function(){
                          setSurveyPreview(function(prev){
                            var newMatched = prev.matched.slice();
                            var newUnmatched = prev.unmatched.slice();
                            newUnmatched.push({ assessed: m.assessed, count: m.feedbacks.length, sample: m.feedbacks[0].data });
                            newMatched.splice(i, 1);
                            return Object.assign({}, prev, { matched: newMatched, unmatched: newUnmatched });
                          });
                        }} title={lang === "en" ? "Skip this person" : "ข้ามคนนี้"} style={{ background: "none", border: "none", cursor: "pointer", color: C.r, fontSize: 11, padding: "2px 4px" }}>✕</button>
                      </div>

                      {/* Split sub-table — per row assignment */}
                      {m.splitMode && (function(){
                        // Find columns
                        var assessorColLocal = sp.assessorCol;
                        var yearsColLocal = sp.yearsCol;
                        var deptColLocal = sp.deptCol;
                        // Group counts (per candidate)
                        var counts = {};
                        m.candidates.forEach(function(c){ counts[c.id] = 0; });
                        counts["__skip__"] = 0;
                        (m.feedbackAssignments || []).forEach(function(aid){ if (counts[aid] != null) counts[aid]++; });
                        return (<div style={{ padding: "6px 10px 10px 10px", background: "#FFFAF0", borderTop: "1px dashed " + C.border }}>
                          <div style={{ fontSize: 10, color: "#A47917", marginBottom: 6, fontWeight: 600 }}>
                            ✂ {lang === "en" ? "Assign each row to a person:" : "กำหนดแต่ละแถวว่าเป็นของคนไหน:"}
                            <span style={{ marginLeft: 8 }}>
                              {m.candidates.map(function(c){
                                var displayName = lang === "en" ? (c.nameEn || c.name) : c.name;
                                return <span key={c.id} style={{ marginRight: 8, padding: "1px 6px", background: "#fff", borderRadius: 3, border: "1px solid " + C.border, fontWeight: 700 }}>{displayName.split(" ")[0]}: <span style={{ color: C.g }}>{counts[c.id]}</span></span>;
                              })}
                              {counts["__skip__"] > 0 && <span style={{ marginRight: 8, padding: "1px 6px", background: C.rL, borderRadius: 3, border: "1px solid " + C.r + "44", fontWeight: 700, color: C.r }}>{lang === "en" ? "Skip" : "ข้าม"}: {counts["__skip__"]}</span>}
                            </span>
                          </div>
                          <table style={{ width: "100%", fontSize: 10, borderCollapse: "collapse" }}>
                            <thead>
                              <tr style={{ background: "#fff", color: C.txM }}>
                                <th style={{ padding: "3px 5px", textAlign: "left", border: "1px solid " + C.border }}>#</th>
                                <th style={{ padding: "3px 5px", textAlign: "left", border: "1px solid " + C.border }}>{lang === "en" ? "Assessor" : "ผู้ประเมิน"}</th>
                                <th style={{ padding: "3px 5px", textAlign: "left", border: "1px solid " + C.border }}>{lang === "en" ? "Years" : "ระยะเวลา"}</th>
                                <th style={{ padding: "3px 5px", textAlign: "left", border: "1px solid " + C.border }}>{lang === "en" ? "Dept" : "ฝ่าย"}</th>
                                <th style={{ padding: "3px 5px", textAlign: "left", border: "1px solid " + C.border }}>{lang === "en" ? "Assign to" : "กำหนดให้"}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {m.feedbacks.map(function(fb, fi){
                                var assignedId = (m.feedbackAssignments || [])[fi] || m.emp.id;
                                return (<tr key={fi}>
                                  <td style={{ padding: "3px 5px", border: "1px solid " + C.border, color: C.txM }}>{fb.row}</td>
                                  <td style={{ padding: "3px 5px", border: "1px solid " + C.border, fontWeight: 600 }}>{assessorColLocal ? String(fb.data[assessorColLocal] || "—") : "—"}</td>
                                  <td style={{ padding: "3px 5px", border: "1px solid " + C.border, color: C.txS }}>{yearsColLocal ? String(fb.data[yearsColLocal] || "—") : "—"}</td>
                                  <td style={{ padding: "3px 5px", border: "1px solid " + C.border, color: C.txS }}>{deptColLocal ? String(fb.data[deptColLocal] || "—") : "—"}</td>
                                  <td style={{ padding: "3px 5px", border: "1px solid " + C.border }}>
                                    <select value={assignedId} onChange={function(ev){
                                      var newAssign = ev.target.value;
                                      setSurveyPreview(function(prev){
                                        var newMatched = prev.matched.slice();
                                        var t = newMatched[i];
                                        var newAssignments = (t.feedbackAssignments || t.feedbacks.map(function(){ return t.emp.id; })).slice();
                                        newAssignments[fi] = newAssign;
                                        newMatched[i] = Object.assign({}, t, { feedbackAssignments: newAssignments });
                                        return Object.assign({}, prev, { matched: newMatched });
                                      });
                                    }} style={{
                                      width: "100%", padding: "2px 4px", borderRadius: 4,
                                      border: "1px solid " + C.border, fontSize: 10, fontFamily: ff,
                                      background: "#fff", cursor: "pointer",
                                    }}>
                                      {m.candidates.map(function(c){
                                        var dn = lang === "en" ? (c.nameEn || c.name) : c.name;
                                        var first = dn.split(" ")[0];
                                        return <option key={c.id} value={c.id}>{first} · {c.dept || "—"} · {c.ec || ""}</option>;
                                      })}
                                      <option value="__skip__">— {lang === "en" ? "Skip this row" : "ข้ามแถวนี้"} —</option>
                                    </select>
                                  </td>
                                </tr>);
                              })}
                            </tbody>
                          </table>
                        </div>);
                      })()}
                    </div>);
                  })}
                </div>
                {(function(){
                  var ambigCount = sp.matched.filter(function(m){ return m.ambiguous; }).length;
                  if (ambigCount === 0) return null;
                  return (<div style={{ marginTop: 6, padding: "6px 10px", background: "#FFF8E1", borderRadius: 6, fontSize: 10, color: "#A47917" }}>
                    💡 {lang === "en" ? "Yellow rows = same nickname matches multiple people. Use ▼ dropdown to pick one, OR click ✂ Split to assign each row to a different person." : "แถวสีเหลือง = พบพนักงานชื่อเล่นเดียวกันหลายคน · ใช้ ▼ เลือกคนเดียว หรือกด ✂ Split เพื่อแยกแต่ละแถวไปคนละคน"}
                  </div>);
                })()}
              </div>)}

              {/* Unmatched preview */}
              {sp.unmatched.length > 0 && (<div>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.r, marginBottom: 4 }}>⚠ {SL.unmatched} ({sp.unmatched.length})</div>
                <div style={{ fontSize: 10, color: C.txM, marginBottom: 6, fontStyle: "italic" }}>{SL.unmatchedHint}</div>
                <div style={{ maxHeight: 100, overflowY: "auto", border: "1px solid " + C.r + "33", borderRadius: 6, fontSize: 11, background: C.rL }}>
                  {sp.unmatched.slice(0, 30).map(function(u, i){
                    return (<div key={i} style={{ padding: "4px 10px", borderBottom: "1px solid " + C.border }}>
                      <span style={{ color: C.r, fontWeight: 600 }}>{sp.mode === "360" ? u.assessed : u.name}</span>
                      {sp.mode === "360" && u.count && <span style={{ color: C.txM, marginLeft: 6 }}>({u.count} {lang === "en" ? "assessors" : "ผู้ประเมิน"})</span>}
                    </div>);
                  })}
                  {sp.unmatched.length > 30 && <div style={{ padding: "4px 10px", color: C.txM, fontStyle: "italic" }}>... +{sp.unmatched.length - 30} more</div>}
                </div>
              </div>)}
            </div>

            {/* Footer */}
            <div style={{ padding: "12px 20px", borderTop: "1px solid " + C.border, background: C.bg, display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={function(){ setSurveyPreview(null); }} style={{ padding: "9px 16px", background: "#fff", color: C.txS, border: "1px solid " + C.border, borderRadius: 7, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer" }}>{SL.cancel}</button>
              <button onClick={applySurveyImport} disabled={sp.matched.length === 0} style={{ padding: "9px 18px", background: sp.matched.length === 0 ? C.txM : "#1976D2", color: "#fff", border: "none", borderRadius: 7, fontFamily: ff, fontSize: 13, fontWeight: 700, cursor: sp.matched.length === 0 ? "not-allowed" : "pointer", opacity: sp.matched.length === 0 ? 0.5 : 1 }}>{SL.confirm} {sp.matched.length} {lang === "en" ? "records" : "records"}</button>
            </div>
          </div>
        </div>);
      })()}

      {/* ═══ BULK ACTIONS HUB ═══ */}
      {bulk.open && (function(){
        var BL = lang === "en" ? {
          title: "🪄 Bulk Actions", subtitle: "Apply same action to multiple employees at once",
          back: "← Back", apply: "✓ Apply to", people: "people", close: "Close",
          step1: "Step 1: Pick action", step2: "Step 2: Fill details", step3: "Step 3: Select employees",
          search: "🔍 Search name, code, dept...", selectAll: "✓ All", clear: "✕ Clear",
          showing: "Showing", selected: "Selected",
          actions: [
            { id: "training", icon: "📚", title: "Bulk Training", desc: "Add training course to multiple employees" },
            { id: "license",  icon: "📜", title: "Bulk License/Cert", desc: "Issue license or certificate" },
            { id: "asset",    icon: "💼", title: "Bulk Asset", desc: "Assign asset (laptop, phone, uniform)" },
            { id: "salary",   icon: "💰", title: "Bulk Salary % Raise", desc: "Apply % raise to selected" },
            { id: "kpi",      icon: "🎯", title: "Bulk KPI Score", desc: "Set KPI score for selected" },
            { id: "bu",       icon: "🎯", title: "Bulk BU Allocation", desc: "Assign a BU + % to many employees" },
            { id: "group",    icon: "🧭", title: "Bulk Group", desc: "Assign a Group to many employees" },
            { id: "manager",  icon: "👔", title: "Bulk Set Manager", desc: "Assign a manager to many subordinates at once" },
          ],
        } : {
          title: "🪄 Bulk Actions", subtitle: "ทำรวมหลายคนในครั้งเดียว",
          back: "← ย้อนกลับ", apply: "✓ บันทึกให้", people: "คน", close: "ปิด",
          step1: "ขั้นที่ 1: เลือกประเภท", step2: "ขั้นที่ 2: กรอกรายละเอียด", step3: "ขั้นที่ 3: เลือกพนักงาน",
          search: "🔍 ค้นหาชื่อ, รหัส, แผนก...", selectAll: "✓ เลือกทั้งหมด", clear: "✕ ล้าง",
          showing: "กำลังแสดง", selected: "เลือก",
          actions: [
            { id: "training", icon: "📚", title: "อบรมหลายคน", desc: "เพิ่มประวัติอบรมให้พนักงานพร้อมกัน" },
            { id: "license",  icon: "📜", title: "ใบอนุญาต/Cert", desc: "บันทึกใบอนุญาต/ใบรับรอง" },
            { id: "asset",    icon: "💼", title: "แจกของให้พนักงาน", desc: "Laptop, มือถือ, Uniform, ฯลฯ" },
            { id: "salary",   icon: "💰", title: "ปรับเงินเดือน %", desc: "ขึ้นเงินเดือน % ทั้งกลุ่ม" },
            { id: "kpi",      icon: "🎯", title: "บันทึก KPI", desc: "ตั้งคะแนน KPI ให้กลุ่ม" },
            { id: "bu",       icon: "🎯", title: "เพิ่ม BU ให้หลายคน", desc: "กำหนด BU + % พร้อมกันหลายคน" },
            { id: "group",    icon: "🧭", title: "กำหนด Group ให้หลายคน", desc: "ตั้งค่า Group พร้อมกันหลายคน" },
            { id: "manager",  icon: "👔", title: "ตั้งหัวหน้าให้หลายคน", desc: "เลือก manager + เลือกลูกน้องหลายคน → set พร้อมกัน" },
          ],
        };
        // Filter candidates
        var candidates = emps.filter(function(e){
          if (e.resign && e.resign.date) return false;
          if (bulk.filterCo) { var c = getCompany(e.company); var code = c ? c.code : ""; if (code !== bulk.filterCo) return false; }
          if (bulk.filterDept && e.dept !== bulk.filterDept) return false;
          if (bulk.search) {
            var s = bulk.search.toLowerCase();
            var hay = ((e.name||"") + " " + (e.nameEn||"") + " " + (e.nick||"") + " " + (e.ec||"") + " " + (e.dept||"") + " " + (e.pos||"")).toLowerCase();
            if (hay.indexOf(s) < 0) return false;
          }
          return true;
        });
        // group by dept
        var byD = {}; candidates.forEach(function(x){ var d = x.dept || "—"; if (!byD[d]) byD[d] = []; byD[d].push(x); });
        var depts = Object.keys(byD).sort();

        function FormField(label, value, onChange, type, options) {
          if (type === "select") {
            return (<label style={{ fontSize: 10, color: C.txS, display: "block" }}>
              <span style={{ display: "block", marginBottom: 3, fontWeight: 600 }}>{label}</span>
              <select value={value || ""} onChange={onChange} style={{ width: "100%", padding: "6px 8px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", background: "#fff" }}>
                <option value="">—</option>
                {options.map(function(o){ return <option key={o} value={o}>{o}</option>; })}
              </select>
            </label>);
          }
          if (type === "textarea") {
            return (<label style={{ fontSize: 10, color: C.txS, display: "block" }}>
              <span style={{ display: "block", marginBottom: 3, fontWeight: 600 }}>{label}</span>
              <textarea value={value || ""} onChange={onChange} rows={2} style={{ width: "100%", padding: "6px 8px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", resize: "vertical" }} />
            </label>);
          }
          return (<label style={{ fontSize: 10, color: C.txS, display: "block" }}>
            <span style={{ display: "block", marginBottom: 3, fontWeight: 600 }}>{label}</span>
            <input type={type || "text"} value={value || ""} onChange={onChange} style={{ width: "100%", padding: "6px 8px", borderRadius: 5, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none" }} />
          </label>);
        }

        function FileField(label, value, onChange) {
          return (<label style={{ fontSize: 10, color: C.txS, display: "block" }}>
            <span style={{ display: "block", marginBottom: 3, fontWeight: 600 }}>{label}</span>
            <input type="file" accept="image/*,application/pdf" onChange={function(e){
              var f = e.target.files[0]; if (!f) return;
              var rd = new FileReader(); rd.onload = function(re){ onChange(re.target.result); }; rd.readAsDataURL(f);
            }} style={{ width: "100%", fontSize: 11, fontFamily: ff }} />
            {value && <div style={{ marginTop: 3, fontSize: 10, color: C.g }}>✓ {lang === "en" ? "Uploaded" : "อัพโหลดแล้ว"}</div>}
          </label>);
        }

        return (<div style={{
          position: "fixed", inset: 0, background: "rgba(17,24,39,0.65)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 1100, padding: 20,
        }} onClick={function(){ setBulk({ open: false, action: null, form: {}, selected: [], search: "", filterDept: "", filterCo: "" }); }}>
          <div style={{
            background: "#fff", borderRadius: 14, padding: "0",
            maxWidth: 720, width: "100%", maxHeight: "90vh", overflow: "hidden", fontFamily: ff,
            boxShadow: "0 20px 60px rgba(17,24,39,0.4)",
            display: "flex", flexDirection: "column",
          }} onClick={function(e){ e.stopPropagation(); }}>
            {/* Header */}
            <div style={{ padding: "16px 20px", borderBottom: "1px solid " + C.border, background: C.gL, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.g, letterSpacing: "-0.005em" }}>{BL.title}</div>
                <div style={{ fontSize: 11, color: C.txS, marginTop: 2 }}>{BL.subtitle}</div>
              </div>
              <button onClick={function(){ setBulk({ open: false, action: null, form: {}, selected: [], search: "", filterDept: "", filterCo: "" }); }} style={{ background: "none", border: "none", cursor: "pointer", color: C.txM, fontSize: 22, padding: "0 4px" }}>✕</button>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              {!bulk.action && (<div>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>{BL.step1}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {BL.actions.map(function(a){
                    return (<button key={a.id} onClick={function(){ openBulk(a.id); }} style={{
                      padding: "14px 16px", background: "#fff", border: "1.5px solid " + C.border, borderRadius: 10,
                      textAlign: "left", cursor: "pointer", fontFamily: ff, transition: "all 0.15s",
                    }} onMouseOver={function(ev){ ev.currentTarget.style.borderColor = C.g; ev.currentTarget.style.background = C.gL; }} onMouseOut={function(ev){ ev.currentTarget.style.borderColor = C.border; ev.currentTarget.style.background = "#fff"; }}>
                      <div style={{ fontSize: 22, marginBottom: 4 }}>{a.icon}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.tx, marginBottom: 2 }}>{a.title}</div>
                      <div style={{ fontSize: 11, color: C.txS, lineHeight: 1.4 }}>{a.desc}</div>
                    </button>);
                  })}
                </div>
              </div>)}

              {bulk.action && (<div>
                <button onClick={function(){ setBulk(function(p){ return Object.assign({}, p, { action: null, form: {}, selected: [] }); }); }} style={{ background: "none", border: "none", cursor: "pointer", color: C.txS, fontSize: 12, fontFamily: ff, marginBottom: 10, padding: 0 }}>{BL.back}</button>

                {/* ── Form per action ── */}
                <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>{BL.step2}</div>
                <div style={{ padding: 14, background: C.bL, borderRadius: 8, border: "1px solid " + C.border, marginBottom: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {bulk.action === "training" && (<React.Fragment>
                    {FormField(lang === "en" ? "Course Name" : "ชื่อหลักสูตร", bulk.form.nm, function(e){ setBulkForm("nm", e.target.value); })}
                    {FormField(lang === "en" ? "Date" : "วันที่", bulk.form.dt, function(e){ setBulkForm("dt", e.target.value); }, "date")}
                    {FormField(lang === "en" ? "Time" : "เวลา", bulk.form.time, function(e){ setBulkForm("time", e.target.value); })}
                    {FormField(lang === "en" ? "Hours" : "ชั่วโมง", bulk.form.hr, function(e){ setBulkForm("hr", e.target.value); }, "number")}
                    {FormField(lang === "en" ? "Trainer" : "ผู้สอน", bulk.form.trn, function(e){ setBulkForm("trn", e.target.value); })}
                    {FormField(lang === "en" ? "Location" : "สถานที่", bulk.form.loc, function(e){ setBulkForm("loc", e.target.value); })}
                    {FormField(lang === "en" ? "Type" : "ประเภท", bulk.form.tp, function(e){ setBulkForm("tp", e.target.value); }, "select", ["In-house", "External", "Online", "On-the-job"])}
                    {FormField(lang === "en" ? "Result" : "ผล", bulk.form.res, function(e){ setBulkForm("res", e.target.value); }, "select", lang === "en" ? ["Passed", "Failed", "In Progress"] : ["ผ่าน", "ไม่ผ่าน", "กำลังเรียน"])}
                    <div style={{ gridColumn: "1 / -1" }}>{FileField(lang === "en" ? "Certificate / Attendance Sheet (PDF/Image)" : "ใบ Cert / บันทึกการอบรม (PDF/รูป)", bulk.form.cert, function(v){ setBulkForm("cert", v); })}</div>
                  </React.Fragment>)}

                  {bulk.action === "license" && (<React.Fragment>
                    {FormField(lang === "en" ? "License/Cert Name" : "ชื่อใบอนุญาต", bulk.form.nm, function(e){ setBulkForm("nm", e.target.value); })}
                    {FormField(lang === "en" ? "Number" : "เลขที่", bulk.form.no, function(e){ setBulkForm("no", e.target.value); })}
                    {FormField(lang === "en" ? "Issue Date" : "วันที่ออก", bulk.form.issue, function(e){ setBulkForm("issue", e.target.value); }, "date")}
                    {FormField(lang === "en" ? "Expiry Date" : "วันหมดอายุ", bulk.form.exp, function(e){ setBulkForm("exp", e.target.value); }, "date")}
                    <div style={{ gridColumn: "1 / -1" }}>{FileField(lang === "en" ? "Document File (PDF/Image)" : "ไฟล์เอกสาร (PDF/รูป)", bulk.form.file, function(v){ setBulkForm("file", v); })}</div>
                  </React.Fragment>)}

                  {bulk.action === "asset" && (<React.Fragment>
                    {FormField(lang === "en" ? "Asset Type" : "ประเภท", bulk.form.type, function(e){ setBulkForm("type", e.target.value); }, "select", ["Laptop", "Desktop PC", "Monitor", "Mobile Phone", "SIM Card", "ID Card", "Keycard", "Vehicle Key", "Uniform", "Headphone", "Tablet"])}
                    {FormField(lang === "en" ? "Asset Name/Model" : "ชื่อ/รุ่น", bulk.form.name, function(e){ setBulkForm("name", e.target.value); })}
                    {FormField(lang === "en" ? "Serial / Tag (auto-generate?)" : "Serial / Tag (auto?)", bulk.form.serial, function(e){ setBulkForm("serial", e.target.value); })}
                    {FormField(lang === "en" ? "Issue Date" : "วันที่แจก", bulk.form.dt, function(e){ setBulkForm("dt", e.target.value); }, "date")}
                    <div style={{ gridColumn: "1 / -1" }}>{FormField(lang === "en" ? "Note" : "หมายเหตุ", bulk.form.note, function(e){ setBulkForm("note", e.target.value); }, "textarea")}</div>
                  </React.Fragment>)}

                  {bulk.action === "salary" && (<React.Fragment>
                    {FormField(lang === "en" ? "Effective Date" : "วันที่มีผล", bulk.form.dt, function(e){ setBulkForm("dt", e.target.value); }, "date")}
                    {FormField(lang === "en" ? "% Raise (e.g. 5)" : "ปรับ % (เช่น 5)", bulk.form.pct, function(e){ setBulkForm("pct", e.target.value); }, "number")}
                    {FormField(lang === "en" ? "Performance Score (0-100)" : "Performance Score (0-100)", bulk.form.score, function(e){ setBulkForm("score", e.target.value); }, "number")}
                    {FormField(lang === "en" ? "Grade" : "Grade", bulk.form.grade, function(e){ setBulkForm("grade", e.target.value); }, "select", ["A+","A","A-","B+","B","B-","C+","C","C-","D+","D"])}
                    <div style={{ gridColumn: "1 / -1" }}>{FormField(lang === "en" ? "Note" : "หมายเหตุ", bulk.form.nt, function(e){ setBulkForm("nt", e.target.value); }, "textarea")}</div>
                    <div style={{ gridColumn: "1 / -1", padding: "8px 10px", background: C.yL, borderRadius: 6, fontSize: 11, color: C.y, border: "1px solid " + C.y + "33" }}>
                      ⚠ {lang === "en" ? "This will update salary (sal) and add to history (salH) for each selected employee" : "ระบบจะอัพเดท sal + เพิ่มเข้า salH ของพนักงานที่เลือกทุกคน"}
                    </div>
                  </React.Fragment>)}

                  {bulk.action === "kpi" && (<React.Fragment>
                    {FormField(lang === "en" ? "Total KPI Score (0-100)" : "KPI Total (0-100)", bulk.form.score, function(e){ setBulkForm("score", e.target.value); }, "number")}
                    {FormField(lang === "en" ? "Corporate KPI" : "Corporate KPI", bulk.form.ck, function(e){ setBulkForm("ck", e.target.value); }, "number")}
                    {FormField(lang === "en" ? "Individual KPI" : "Individual KPI", bulk.form.ik, function(e){ setBulkForm("ik", e.target.value); }, "number")}
                  </React.Fragment>)}

                  {bulk.action === "bu" && (<React.Fragment>
                    {FormField(lang === "en" ? "BU" : "BU", bulk.form.bu, function(e){ setBulkForm("bu", e.target.value); }, "select", BU_LIST)}
                    {FormField(lang === "en" ? "% Allocation" : "% Allocation", bulk.form.pct || 100, function(e){ setBulkForm("pct", e.target.value); }, "number")}
                    {FormField(lang === "en" ? "Mode" : "วิธีบันทึก", bulk.form.mode || "add", function(e){ setBulkForm("mode", e.target.value); }, "select", lang === "en" ? ["add","replace"] : ["add","replace"])}
                    <div style={{ gridColumn: "1 / -1", padding: "8px 10px", background: "#FFFBEB", borderRadius: 6, fontSize: 11, color: "#92400E", border: "1px solid #FCD34D55" }}>
                      💡 <b>add</b> = เพิ่ม BU นี้เข้าไป (ของเดิมยังอยู่ · ถ้ามี BU นี้แล้ว → อัพเดท %) <br/>
                      💡 <b>replace</b> = ลบของเดิมทั้งหมด แล้วใส่ BU นี้แทน
                    </div>
                  </React.Fragment>)}

                  {bulk.action === "manager" && (<React.Fragment>
                    {(function(){
                      var available = emps.filter(function(x){ return x.ec && !(x.resign && x.resign.date); });
                      return (<div style={{ gridColumn: "1 / -1" }}>
                        <label style={{ fontSize: 11, color: C.txM, fontWeight: 600, display: "block", marginBottom: 5 }}>👔 Manager (หัวหน้า)</label>
                        <select value={bulk.form.mgr || ""} onChange={function(e){ setBulkForm("mgr", e.target.value); }} style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, background: "#fff", outline: "none", cursor: "pointer", boxSizing: "border-box" }}>
                          <option value="">— เลือกหัวหน้า —</option>
                          {available.map(function(x){ return <option key={x.ec} value={x.ec}>{x.ec} · {x.name}{x.nick ? " ("+x.nick+")" : ""} · {x.dept || ""} · {x.lv || ""}</option>; })}
                        </select>
                        <div style={{ marginTop: 8, fontSize: 10.5, color: "#92400E", padding: "6px 10px", background: "#FEF3C7", borderRadius: 5 }}>
                          💡 Tip: เลือก manager แล้วเลือกพนักงานที่จะตั้งให้เป็นลูกน้อง — จะ set <b>Primary Manager</b> ของทุกคนพร้อมกัน (ของเดิมจะถูกแทนที่)
                        </div>
                      </div>);
                    })()}
                  </React.Fragment>)}

                  {bulk.action === "group" && (<React.Fragment>
                    {(function(){
                      var allGroups = {};
                      emps.forEach(function(x){ if (x.group) allGroups[x.group] = true; });
                      var opts = Object.keys(allGroups).sort();
                      return (<div style={{ gridColumn: "1 / -1" }}>
                        <label style={{ fontSize: 11, color: C.txM, fontWeight: 600, display: "block", marginBottom: 5 }}>{lang === "en" ? "Group" : "Group"}</label>
                        <input list="bulk-group-options" value={bulk.form.group || ""} onChange={function(e){ setBulkForm("group", e.target.value); }} placeholder={lang === "en" ? "Pick from dropdown or type new..." : "เลือกจาก dropdown หรือพิมพ์ใหม่..."} style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid " + C.border, fontSize: 12.5, fontFamily: ff, outline: "none", boxSizing: "border-box" }} />
                        <datalist id="bulk-group-options">
                          {opts.map(function(g){ return <option key={g} value={g} />; })}
                        </datalist>
                      </div>);
                    })()}
                  </React.Fragment>)}
                </div>

                {/* ── Employee selector ── */}
                <div style={{ fontSize: 11, fontWeight: 700, color: C.txM, marginBottom: 8, letterSpacing: "0.04em", textTransform: "uppercase" }}>{BL.step3}</div>
                <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                  <input value={bulk.search} onChange={function(e){ setBulk(function(p){ return Object.assign({}, p, { search: e.target.value }); }); }} placeholder={BL.search} style={{ flex: "2 1 200px", padding: "7px 10px", borderRadius: 6, border: "1px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none" }} />
                  <select value={bulk.filterCo} onChange={function(e){ setBulk(function(p){ return Object.assign({}, p, { filterCo: e.target.value }); }); }} style={{ padding: "7px 10px", borderRadius: 6, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none", background: "#fff" }}>
                    <option value="">{lang === "en" ? "All Companies" : "ทุกบริษัท"}</option>
                    {COMPANIES.map(function(cc){ return <option key={cc.code} value={cc.code}>{cc.code}</option>; })}
                  </select>
                  <select value={bulk.filterDept} onChange={function(e){ setBulk(function(p){ return Object.assign({}, p, { filterDept: e.target.value }); }); }} style={{ padding: "7px 10px", borderRadius: 6, border: "1px solid " + C.border, fontSize: 11, fontFamily: ff, outline: "none", background: "#fff" }}>
                    <option value="">{lang === "en" ? "All Depts" : "ทุกแผนก"}</option>
                    {allDepts.map(function(d){ return <option key={d} value={d}>{d}</option>; })}
                  </select>
                  <button onClick={function(){ setBulk(function(p){ return Object.assign({}, p, { selected: candidates.map(function(x){ return x.id; }) }); }); }} style={{ padding: "6px 10px", background: C.g, color: "#fff", border: "none", borderRadius: 6, fontFamily: ff, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>{BL.selectAll}</button>
                  <button onClick={function(){ setBulk(function(p){ return Object.assign({}, p, { selected: [] }); }); }} style={{ padding: "6px 10px", background: "#fff", color: C.r, border: "1px solid " + C.r + "55", borderRadius: 6, fontFamily: ff, fontSize: 11, fontWeight: 500, cursor: "pointer" }}>{BL.clear}</button>
                </div>
                <div style={{ border: "1px solid " + C.border, borderRadius: 6, maxHeight: 240, overflowY: "auto", background: "#FAFAF7" }}>
                  {depts.length === 0 && <div style={{ padding: 16, textAlign: "center", color: C.txM, fontSize: 12 }}>{lang === "en" ? "No employees match" : "ไม่พบพนักงาน"}</div>}
                  {depts.map(function(d){
                    return (<div key={d}>
                      <div style={{ padding: "5px 10px", background: "#EFF1F3", fontSize: 10, fontWeight: 700, color: C.txS, position: "sticky", top: 0, zIndex: 1 }}>{d} ({byD[d].length})</div>
                      {byD[d].map(function(x){
                        var isSel = bulk.selected.indexOf(x.id) >= 0;
                        return (<label key={x.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", cursor: "pointer", borderBottom: "1px solid " + C.border, background: isSel ? C.gL : "transparent" }}>
                          <input type="checkbox" checked={isSel} onChange={function(){ toggleBulkSel(x.id); }} style={{ accentColor: C.g, cursor: "pointer" }} />
                          <Av n={x.name} sz={24} pic={x.pic} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{lang === "en" ? (x.nameEn || x.name) : x.name}</div>
                            <div style={{ fontSize: 10, color: C.txS, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.pos || "—"} · {x.lv || "—"} · {x.ec || ""}</div>
                          </div>
                        </label>);
                      })}
                    </div>);
                  })}
                </div>
                <div style={{ marginTop: 6, fontSize: 11, color: C.txM, textAlign: "right" }}>{BL.showing} {candidates.length} · {BL.selected}: <b style={{ color: C.g }}>{bulk.selected.length}</b></div>
              </div>)}
            </div>

            {/* Footer */}
            {bulk.action && (<div style={{ padding: "12px 20px", borderTop: "1px solid " + C.border, background: C.bg, display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={function(){ setBulk({ open: false, action: null, form: {}, selected: [], search: "", filterDept: "", filterCo: "" }); }} style={{ padding: "9px 16px", background: "#fff", color: C.txS, border: "1px solid " + C.border, borderRadius: 7, fontFamily: ff, fontSize: 12, fontWeight: 500, cursor: "pointer" }}>{BL.close}</button>
              <button onClick={applyBulk} disabled={bulk.selected.length === 0} style={{ padding: "9px 18px", background: bulk.selected.length === 0 ? C.txM : C.g, color: "#fff", border: "none", borderRadius: 7, fontFamily: ff, fontSize: 13, fontWeight: 700, cursor: bulk.selected.length === 0 ? "not-allowed" : "pointer", opacity: bulk.selected.length === 0 ? 0.5 : 1 }}>{BL.apply} {bulk.selected.length} {BL.people}</button>
            </div>)}
          </div>
        </div>);
      })()}

      {view === "main" && <div style={{ maxWidth: "100%", margin: "0 auto", display: "grid", gridTemplateColumns: "260px 1fr", minHeight: "calc(100vh - 52px)" }}>
        {/* ═══ SIDEBAR ═══ */}
        <aside style={{ background: "#fff", borderRight: "1.5px solid " + C.border, padding: "10px 0", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "0 10px", marginBottom: 6 }}>
            <input placeholder={"🔍 " + t.searchPlaceholder} value={search} onChange={function (e) { setSearch(e.target.value); }}
              style={{ width: "100%", padding: "7px 10px", borderRadius: 7, border: "1.5px solid " + C.border, fontSize: 12, fontFamily: ff, outline: "none", background: C.bL }} />
          </div>

          {/* ─── SORT & FILTER PANEL ─── */}
          <div style={{ padding: "0 10px", marginBottom: 4 }}>
            <button onClick={function(){setShowSort(!showSort);}} style={{ width: "100%", padding: "5px 10px", borderRadius: 7, border: "1.5px solid " + (activeFilters > 0 ? C.g : C.border), background: activeFilters > 0 ? C.gL : C.bL, cursor: "pointer", fontFamily: ff, fontSize: 11, fontWeight: 600, color: activeFilters > 0 ? C.g : C.txS, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span>🔽 {t.sortFilter} {activeFilters > 0 ? "(" + activeFilters + ")" : ""}</span>
              <span style={{ fontSize: 10 }}>{showSort ? "▲" : "▼"}</span>
            </button>
            {showSort && <div style={{ marginTop: 4, padding: 8, background: C.bL, borderRadius: 8, border: "1px solid " + C.border, maxHeight: 420, overflowY: "auto" }}>
              {/* helper: wrap setter → set value + ปิด panel อัตโนมัติ */}
              {(function(){ return null; })()}
              {/* Global sort (single-select) */}
              <div style={{ marginBottom: 5 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.txM, marginBottom: 2 }}>📊 เรียงตาม</div>
                <select value={sortBy} onChange={function(e){ setSortBy(e.target.value); setShowSort(false); }} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid " + (sortBy !== "default" ? C.g : C.border), fontSize: 10, fontWeight: 600, fontFamily: ff, outline: "none", cursor: "pointer", background: sortBy !== "default" ? C.gL : "#fff" }}>
                  <option value="default">ค่าเริ่มต้น</option>
                  {SORT_OPTS.map(function(o){ return <option key={o.id} value={o.id}>{o.icon + " " + o.l}</option>; })}
                </select>
              </div>
              <MSelect label={"🏛️ " + t.company} defaultText={t.allCompanies} selected={fCompany} onChange={function(v){ setFCompany(v); setShowSort(false); }}
                options={COMPANIES.map(function(c){ return { v: c.code, l: "● " + c.name }; })} />
              <MSelect label={"🎯 BU"} defaultText="ทุก BU" selected={fBU} onChange={function(v){ setFBU(v); setShowSort(false); }}
                options={(function(){
                  // รวม BU จาก master + จาก data จริงที่อาจมี custom BU
                  var found = {};
                  emps.forEach(function(e){ (e.buAllocations || []).forEach(function(a){ if (a.bu) found[a.bu] = true; }); });
                  BU_LIST.forEach(function(b){ found[b] = true; });
                  return Object.keys(found).sort().map(function(b){ return { v: b, l: b }; });
                })()} />
              <MSelect label={"🧭 Group"} defaultText="ทุก Group" selected={fGroup} onChange={function(v){ setFGroup(v); setShowSort(false); }}
                options={(function(){
                  var groups = {};
                  emps.forEach(function(e){ if (e.group) groups[e.group] = true; });
                  return Object.keys(groups).sort().map(function(g){ return { v: g, l: g }; });
                })()} />
              <MSelect label={"🏢 " + t.department} defaultText={t.allDepartments} selected={filterDept} onChange={function(v){ setFilterDept(v); setShowSort(false); }}
                options={allDepts.map(function(d){ return { v: d, l: d }; })}
                sortable sortDir={sortBy === "dept" ? "asc" : null}
                onSort={function(dir){ if (dir === "asc") setSortBy("dept"); setShowSort(false); }} />
              <MSelect label={"💼 " + t.position} defaultText={t.allPositions} selected={fPos} onChange={function(v){ setFPos(v); setShowSort(false); }}
                options={allPos2.map(function(p){ return { v: p, l: p }; })}
                sortable sortDir={sortBy === "pos" ? "asc" : null}
                onSort={function(dir){ if (dir === "asc") setSortBy("pos"); setShowSort(false); }} />
              <MSelect label={"📊 " + t.level} defaultText={t.allLevels} selected={filterLv} onChange={function(v){ setFilterLv(v); setShowSort(false); }}
                options={allLvs.map(function(l){ return { v: l, l: l }; })}
                sortable sortDir={sortBy === "lv-asc" ? "asc" : sortBy === "lv-desc" ? "desc" : null}
                onSort={function(dir){ setSortBy(dir === "asc" ? "lv-asc" : "lv-desc"); setShowSort(false); }} />
              <MSelect label={"📍 " + t.location} defaultText={t.allLocations} selected={fLoc} onChange={function(v){ setFLoc(v); setShowSort(false); }}
                options={allLocs.map(function(l){ return { v: l, l: l }; })} />
              <MSelect label={"📋 " + t.employeeType} defaultText={t.allTypes} selected={fEmpType} onChange={function(v){ setFEmpType(v); setShowSort(false); }}
                options={allEts.map(function(et){ return { v: et, l: et }; })} />
              <MSelect label={"⚧ " + t.gender} defaultText={t.all} selected={fSex} onChange={function(v){ setFSex(v); setShowSort(false); }}
                options={allSex.map(function(s){ return { v: s, l: s }; })} />
              <MSelect label={"💍 " + t.maritalStatus} defaultText={t.all} selected={fMarital} onChange={function(v){ setFMarital(v); setShowSort(false); }}
                options={allMs.map(function(m){ return { v: m, l: m }; })} />
              <MSelect label={"🎂 " + t.birthMonth} defaultText={t.allMonths} selected={fBirthM} onChange={function(v){ setFBirthM(v); setShowSort(false); }}
                options={[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){ return { v: String(m), l: MONTHS[m] }; })} />
              <div style={{ marginBottom: 5 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.txM, marginBottom: 2 }}>🎂 {t.birthday}</div>
                <select value={fBirthDay} onChange={function(e){ setFBirthDay(e.target.value); setShowSort(false); }} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid " + (fBirthDay ? C.g : C.border), fontSize: 10, fontWeight: 600, fontFamily: ff, outline: "none", cursor: "pointer", background: fBirthDay ? C.gL : "#fff" }}>
                  <option value="">{t.noFilter}</option>
                  <option value="today">🎂 {t.today}</option>
                  <option value="thisWeek">📅 {t.thisWeek}</option>
                  <option value="thisMonth">📅 {t.thisMonth}</option>
                </select>
              </div>
              <MSelect label={"🩸 " + t.bloodType} defaultText={t.allTypes} selected={fBlood} onChange={function(v){ setFBlood(v); setShowSort(false); }}
                options={allBloods.map(function(b){ return { v: b, l: t.typePrefix + b }; })} />
              <MSelect label={"🧠 " + t.mbti} defaultText={t.allMBTI} selected={fMbti} onChange={function(v){ setFMbti(v); setShowSort(false); }}
                options={allMbtis.map(function(m){ return { v: m, l: m }; })} />
              <MSelect label={"🎯 " + t.disc} defaultText={t.allDISC} selected={fDisc} onChange={function(v){ setFDisc(v); setShowSort(false); }}
                options={allDiscs.map(function(d){ return { v: d, l: d }; })} />
              <MSelect label={"⭐ " + t.performanceGrade} defaultText={t.allGrades} selected={fGrade} onChange={function(v){ setFGrade(v); setShowSort(false); }}
                options={["A+","A","A-","B+","B","B-","C+","C","C-","D+","D"].map(function(g){ return { v: g, l: "Grade " + g }; })} />
              <div style={{ marginBottom: 5 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.txM, marginBottom: 2 }}>⚠ {t.skillGap}</div>
                <select value={fGap} onChange={function(e){ setFGap(e.target.value); setShowSort(false); }} style={{ width: "100%", padding: "4px 6px", borderRadius: 5, border: "1px solid " + (fGap ? C.g : C.border), fontSize: 10, fontWeight: 600, fontFamily: ff, outline: "none", cursor: "pointer", background: fGap ? C.gL : "#fff" }}>
                  <option value="">{t.all}</option>
                  <option value="hasGap">{t.hasGap}</option>
                  <option value="noGap">{t.allPassed}</option>
                </select>
              </div>
              <MSelect label={"📚 " + t.trainings} defaultText={t.allCourses} selected={fTrain} onChange={function(v){ setFTrain(v); setShowSort(false); }}
                options={allTrains.map(function(tr){ return { v: tr, l: tr }; })} />
              {activeFilters > 0 && <button onClick={clearAllFilters} style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "none", background: C.rL, color: C.r, fontSize: 11, fontWeight: 700, fontFamily: ff, cursor: "pointer", marginTop: 8 }}>{t.clearAllFilters}</button>}
              <div style={{ fontSize: 10, color: C.txM, marginTop: 4, textAlign: "center", fontWeight: 700 }}>{t.showing} {filtered.length}/{emps.length} {t.people}</div>
            </div>}
          </div>

          {/* ─── DASHBOARD SUMMARY ─── */}
          <div style={{ padding: "0 10px", marginBottom: 4 }}>
            <button onClick={function(){setShowDash(!showDash);}} style={{ width: "100%", padding: "5px 10px", borderRadius: 7, border: "1.5px solid " + C.border, background: showDash ? C.bL2 : C.bL, cursor: "pointer", fontFamily: ff, fontSize: 11, fontWeight: 600, color: showDash ? C.b : C.txS, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span>📊 {t.dashboardSummary}</span>
              <span style={{ fontSize: 10 }}>{showDash ? "▲" : "▼"}</span>
            </button>
            {showDash && function(){var dd=getDashData();return(<div style={{ marginTop: 4, padding: 8, background: C.bL, borderRadius: 8, border: "1px solid " + C.border, maxHeight: 350, overflowY: "auto", fontSize: 10 }}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginBottom:6}}>
                {[["👥 จำนวน",dd.total+" คน",C.g],["💰 เงินเดือนเฉลี่ย","฿"+Math.round(dd.avgSal).toLocaleString(),C.b],["📊 KPI เฉลี่ย",dd.avgKpi.toFixed(1),dd.avgKpi>=80?C.g:C.y],["💚 Engage เฉลี่ย",dd.avgEng.toFixed(1)+"/5",dd.avgEng>=4?C.g:C.y],["🏆 Incentive เฉลี่ย",dd.avgInc>0?dd.avgInc.toFixed(1)+"/10":"—",dd.avgInc>=8?C.g:dd.avgInc>=6?C.y:C.txM],["⚠ Skill Gap",dd.totalGap+" ด้าน",dd.totalGap>0?C.r:C.g],["📚 อบรมรวม",dd.trainCount+" ครั้ง",C.b],["🚀 Promote",dd.promoCount+" ครั้ง",C.g]].map(function(x,i){return(<div key={i} style={{padding:5,background:"#fff",borderRadius:6,textAlign:"center"}}><div style={{fontSize:8,color:C.txM}}>{x[0]}</div><div style={{fontSize:12,fontWeight:800,color:x[2]}}>{x[1]}</div></div>);})}
              </div>
              {dd.bdayThisMonth.length>0&&<div style={{marginBottom:6}}><div style={{fontSize:9,fontWeight:700,color:C.o,marginBottom:2}}>🎂 เกิดเดือนนี้ ({dd.bdayThisMonth.length})</div>{dd.bdayThisMonth.map(function(b,i){return<div key={i} style={{fontSize:10,padding:"1px 0"}}>• วันที่ {b.day} — {b.name}</div>;})}</div>}
              {Object.keys(dd.deptCount).length>0&&<div style={{marginBottom:4}}><div style={{fontSize:9,fontWeight:700,color:C.txM,marginBottom:2}}>🏢 แผนก</div>{Object.keys(dd.deptCount).map(function(d){return<div key={d} style={{display:"flex",justifyContent:"space-between",padding:"1px 0"}}><span>{d}</span><span style={{fontWeight:700}}>{dd.deptCount[d]}</span></div>;})}</div>}
              {Object.keys(dd.lvCount).length>0&&<div style={{marginBottom:4}}><div style={{fontSize:9,fontWeight:700,color:C.txM,marginBottom:2}}>📊 ระดับ</div>{Object.keys(dd.lvCount).sort().map(function(l){return<div key={l} style={{display:"flex",justifyContent:"space-between",padding:"1px 0"}}><span>{l}</span><span style={{fontWeight:700}}>{dd.lvCount[l]}</span></div>;})}</div>}
              {Object.keys(dd.sexCount).length>0&&<div style={{marginBottom:4}}><div style={{fontSize:9,fontWeight:700,color:C.txM,marginBottom:2}}>⚧ เพศ</div>{Object.keys(dd.sexCount).map(function(s){return<div key={s} style={{display:"flex",justifyContent:"space-between",padding:"1px 0"}}><span>{s}</span><span style={{fontWeight:700}}>{dd.sexCount[s]}</span></div>;})}</div>}
              {Object.keys(dd.bloodCount).length>0&&<div style={{marginBottom:4}}><div style={{fontSize:9,fontWeight:700,color:C.txM,marginBottom:2}}>🩸 กรุ๊ปเลือด</div>{Object.keys(dd.bloodCount).sort().map(function(b){return<div key={b} style={{display:"flex",justifyContent:"space-between",padding:"1px 0"}}><span>กรุ๊ป {b}</span><span style={{fontWeight:700}}>{dd.bloodCount[b]}</span></div>;})}</div>}
              {Object.keys(dd.mbtiCount).length>0&&<div style={{marginBottom:4}}><div style={{fontSize:9,fontWeight:700,color:C.txM,marginBottom:2}}>🧠 MBTI</div>{Object.keys(dd.mbtiCount).sort().map(function(m){return<div key={m} style={{display:"flex",justifyContent:"space-between",padding:"1px 0"}}><span>{m}</span><span style={{fontWeight:700}}>{dd.mbtiCount[m]}</span></div>;})}</div>}
              {Object.keys(dd.gradeCount).length>0&&<div style={{marginBottom:4}}><div style={{fontSize:9,fontWeight:700,color:C.txM,marginBottom:2}}>⭐ Performance Grade</div>{["A+","A","A-","B+","B","B-","C+","C","C-","D+","D"].map(function(g){return dd.gradeCount[g]?<div key={g} style={{display:"flex",justifyContent:"space-between",padding:"1px 0"}}><span style={{color:gradeColor(g),fontWeight:700}}>{g}</span><span style={{fontWeight:700}}>{dd.gradeCount[g]}</span></div>:null;})}</div>}
            </div>);}()}
          </div>

          {/* ─── Active / Resigned Toggle ─── */}
          <div style={{ padding: "0 10px", marginBottom: 6 }}>
            <div style={{ display: "flex", gap: 0, background: C.bL, padding: 3, borderRadius: 8, border: "1px solid " + C.border }}>
              {[
                { v: "active", l: "👥 " + t.active, c: C.g },
                { v: "resigned", l: "👋 " + t.resigned, c: C.r },
                { v: "all", l: "📋 " + t.all, c: C.b },
              ].map(function(opt){
                var active = viewResign === opt.v;
                var count = emps.filter(function(e){
                  var isR = !!(e.resign && e.resign.date);
                  return opt.v === "all" ? true : (opt.v === "resigned" ? isR : !isR);
                }).length;
                return (
                  <button key={opt.v} onClick={function(){ setViewResign(opt.v); }} style={{
                    flex: 1, padding: "5px 6px", borderRadius: 6, border: "none", cursor: "pointer",
                    fontFamily: ff, fontSize: 10, fontWeight: 700,
                    background: active ? opt.c : "transparent",
                    color: active ? "#fff" : C.txS,
                  }}>{opt.l} ({count})</button>
                );
              })}
            </div>
          </div>

          <div style={{ padding: "0 10px", marginBottom: 6 }}>
            <div style={{ display: "flex", gap: 4 }}>
              {role.canDelete ? <Btn v="primary" style={{ flex: 1, padding: "6px 8px" }} onClick={addEmp}>+ เพิ่ม</Btn> : <Btn v="soft" style={{ flex: 1, padding: "6px 8px", opacity: 0.5, cursor: "not-allowed" }} onClick={function(){alert("คุณไม่มีสิทธิ์เพิ่มพนักงาน\nสิทธิ์: " + role.name);}}>🔒 เพิ่ม</Btn>}
              {role.canImport ? <Btn v="soft" style={{ padding: "6px 8px", background: C.bL2, color: C.b, border: "1px solid " + C.b + "30" }} onClick={function(){if(importRef.current)importRef.current.click();}}>📥 Import</Btn> : <Btn v="soft" style={{ padding: "6px 8px", opacity: 0.5, cursor: "not-allowed" }} onClick={function(){alert("คุณไม่มีสิทธิ์ Import\nสิทธิ์: " + role.name);}}>🔒 Import</Btn>}
            </div>
            <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
              {role.canExport ? <Btn v="soft" style={{ flex: 1, padding: "5px 8px", fontSize: 11 }} onClick={handleExport}>📤 Export Excel</Btn> : <Btn v="soft" style={{ flex: 1, padding: "5px 8px", fontSize: 11, opacity: 0.5, cursor: "not-allowed" }} onClick={function(){alert("คุณไม่มีสิทธิ์ Export");}}>🔒 Export</Btn>}
            </div>
            {role.canImport && <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
              <Btn v="soft" style={{ flex: 1, padding: "5px 8px", fontSize: 10, background: "#FFF4E6", color: "#D4761A", border: "1px solid #D4761A40" }} onClick={function(){ if (ezyAttRef.current) ezyAttRef.current.click(); }}>📥 EzyHR Attend.</Btn>
              <Btn v="soft" style={{ flex: 1, padding: "5px 8px", fontSize: 10, background: "#F3E8FF", color: "#7B3FA0", border: "1px solid #7B3FA040" }} onClick={function(){ if (ezyLvRef.current) ezyLvRef.current.click(); }}>📥 EzyHR Leave</Btn>
            </div>}
            {role.canImport && <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
              <Btn v="soft" style={{ flex: 2, padding: "5px 8px", fontSize: 10, background: "#E8F4FD", color: "#1976D2", border: "1px solid #1976D240" }} onClick={function(){ if (surveyImpRef.current) surveyImpRef.current.click(); }}>📊 {lang === "en" ? "Import Survey" : "📊 Import Survey"}</Btn>
              <Btn v="soft" style={{ flex: 1, padding: "5px 6px", fontSize: 10, background: C.rL, color: C.r, border: "1px solid " + C.r + "40" }} onClick={function(){
                var isImportSrc = function(s){ return s.source && (s.source.indexOf("Microsoft Forms") >= 0 || s.source.indexOf("Forms/Excel") >= 0 || s.source.indexOf("Engagement Import") >= 0); };
                var totalSurveys = 0;
                emps.forEach(function(e){ if (e.surveys) totalSurveys += e.surveys.filter(isImportSrc).length; });
                if (totalSurveys === 0) { alert(lang === "en" ? "No imported surveys to clear" : "ไม่มี survey ที่ import มา"); return; }
                if (!confirm((lang === "en" ? "Delete " : "ลบ ") + totalSurveys + (lang === "en" ? " imported survey records from all employees? (Manual entries are kept)" : " records ที่ import มา ออกจากพนักงานทั้งหมด? (records ที่กรอกเองยังอยู่)"))) return;
                setEmps(function(prev){
                  return prev.map(function(e){
                    if (!e.surveys || e.surveys.length === 0) return e;
                    var kept = e.surveys.filter(function(s){ return !isImportSrc(s); });
                    if (kept.length === e.surveys.length) return e;
                    return Object.assign({}, e, { surveys: kept });
                  });
                });
                alert((lang === "en" ? "✓ Cleared " : "✓ ลบแล้ว ") + totalSurveys + (lang === "en" ? " records" : " records"));
              }}>🗑 {lang === "en" ? "Clear" : "ล้าง"}</Btn>
            </div>}
            <input ref={importRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleImport} />
            <input ref={ezyAttRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleEzyAttendance} />
            <input ref={ezyLvRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleEzyLeave} />
            <input ref={surveyImpRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleSurveyImport} />
            {importStatus && <div style={{ marginTop: 4, padding: "5px 8px", borderRadius: 6, background: importStatus.includes("✓") ? C.gL : importStatus.includes("⚠") ? C.rL : C.bL2, fontSize: 11, fontWeight: 600, color: importStatus.includes("✓") ? C.g : importStatus.includes("⚠") ? C.r : C.b, textAlign: "center" }}>{importStatus}</div>}
            <div style={{ marginTop: 6, padding: "6px 8px", background: role.color + "10", borderRadius: 6, borderLeft: "3px solid " + role.color, fontSize: 10 }}>
              <div style={{ fontWeight: 700, color: role.color }}>{role.icon} {role.name}</div>
              <div style={{ color: C.txM, fontSize: 9, marginTop: 2 }}>{role.desc}</div>
              {role.scope === "self" && <button onClick={function(){
                if (!emp) { alert("กรุณาเลือกพนักงานก่อน"); return; }
                var fields = [["ph","เบอร์โทรศัพท์"],["em","อีเมล"],["addr1","ที่อยู่"],["line","Line ID"],["ecn","ผู้ติดต่อฉุกเฉิน"],["ecp","เบอร์ฉุกเฉิน"]];
                var fieldKey = prompt("เลือกฟิลด์ที่ต้องการแก้ไข:\n" + fields.map(function(f,i){return (i+1)+". "+f[1];}).join("\n") + "\n\nพิมพ์เลข 1-" + fields.length + ":", "1");
                var idx = Number(fieldKey) - 1;
                if (isNaN(idx) || idx < 0 || idx >= fields.length) return;
                reqEdit(fields[idx][0], fields[idx][1], emp[fields[idx][0]]);
              }} style={{ marginTop: 6, width: "100%", padding: "5px 8px", background: role.color, color: "#fff", border: "none", borderRadius: 5, fontFamily: ff, fontSize: 10, fontWeight: 700, cursor: "pointer" }}>📝 ขอแก้ไขข้อมูล</button>}
            </div>
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {filtered.map(function (e) {
              var active = e.id === selId;
              var comp = getCompany(e.company);
              var bulletColor = comp ? comp.color : C.txM;
              return (
                <div key={e.id} style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer",
                  background: active ? C.bL : "transparent",
                  borderRadius: 6, margin: "0 6px 2px", transition: "background 0.12s",
                }}
                  onMouseOver={function(ev){ if (!active) ev.currentTarget.style.background = C.bL + "80"; }}
                  onMouseOut={function(ev){ if (!active) ev.currentTarget.style.background = "transparent"; }}
                  onClick={function () {
                    setSelId(e.id);
                    setTab("info");
                    setTimeout(function(){
                      var m = document.getElementById("synergy-main-content");
                      if (m) m.scrollTop = 0;
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }, 0);
                  }}>
                  <span title={comp ? comp.name : "ยังไม่ระบุบริษัท"} style={{ width: 6, height: 6, borderRadius: "50%", background: bulletColor, flexShrink: 0, opacity: comp ? 1 : 0.25 }}></span>
                  <Av n={e.name} sz={30} pic={e.pic} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", letterSpacing: "-0.005em" }}>{e.name || "(ไม่มีชื่อ)"}</div>
                    <div style={{ fontSize: 11, color: C.txS, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 1 }}>
                      {e.pos || "—"}{e.lv ? " · " + e.lv : ""}
                    </div>
                  </div>
                  <button onClick={function (ev) { ev.stopPropagation(); rmEmp(e.id); }} style={{ background: "none", border: "none", color: C.txM, cursor: "pointer", fontSize: 12, opacity: 0, padding: 4, transition: "opacity 0.15s" }} title="ลบ"
                    onMouseOver={function(ev){ ev.currentTarget.style.opacity = "0.8"; ev.currentTarget.style.color = C.r; }}
                    onMouseOut={function(ev){ ev.currentTarget.style.opacity = "0"; }}>✕</button>
                </div>
              );
            })}
            {filtered.length === 0 && <div style={{ padding: 20, textAlign: "center", color: C.txM, fontSize: 12 }}>ไม่พบพนักงาน</div>}
          </div>
        </aside>

        <main id="synergy-main-content" style={{ padding: 14, overflowY: "auto", maxHeight: "calc(100vh - 48px)" }}>
          {emp && (
            <div>
              {/* Resignation Banner */}
              {emp.resign && emp.resign.date && (
                <div style={{ marginBottom: 12, padding: "12px 16px", background: C.rL, borderRadius: 12, border: "1.5px solid " + C.r + "60", display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 24 }}>👋</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: C.r }}>พนักงานลาออกแล้ว</div>
                    <div style={{ fontSize: 12, color: C.txS, marginTop: 2 }}>
                      <b>วันลาออก:</b> {emp.resign.date}
                      {emp.resign.lastDay && <span> · <b>วันทำงานสุดท้าย:</b> {emp.resign.lastDay}</span>}
                    </div>
                    {emp.resign.reason && <div style={{ fontSize: 12, color: C.txS, marginTop: 2 }}><b>เหตุผล:</b> {emp.resign.reason}</div>}
                    {emp.resign.notes && <div style={{ fontSize: 11, color: C.txM, marginTop: 2, fontStyle: "italic" }}>{emp.resign.notes}</div>}
                    <div style={{ fontSize: 9, color: C.txM, marginTop: 4 }}>บันทึกโดย {emp.resign.by || "—"} เมื่อ {emp.resign.at || "—"}</div>
                  </div>
                  {(role.canDelete || role.canEdit) && (
                    <button onClick={function(){
                      if (!confirm("คืนสภาพพนักงานคนนี้ให้กลับมาทำงานปกติ?")) return;
                      upd("resign", null);
                      setHist(function(p){ return [{ id: uid(), t: thNow(), who: currentUser ? currentUser.name : "ระบบ", f: "Restore", fr: "ลาออก", to: "ทำงานปกติ" }].concat(p).slice(0, 200); });
                    }} style={{ padding: "8px 14px", background: C.g, color: "#fff", border: "none", borderRadius: 8, fontFamily: ff, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>♻️ คืนสภาพ</button>
                  )}
                </div>
              )}
              {/* Compact Profile Header — only essentials */}
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24, paddingBottom: 20, borderBottom: "1px solid " + C.border, opacity: emp.resign && emp.resign.date ? 0.6 : 1 }}>
                <Av n={emp.name} sz={48} pic={emp.pic} onPic={function (data) { upd("pic", data); }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 500, color: C.tx, letterSpacing: "-0.01em", lineHeight: 1.3 }}>
                    {emp.name || "(ไม่มีชื่อ)"}
                    {emp.nick && <span style={{ fontSize: 13, color: C.txM, fontWeight: 400, marginLeft: 8 }}>{emp.nick}</span>}
                  </div>
                  <div style={{ fontSize: 13, color: C.txS, marginTop: 3 }}>
                    {emp.pos || "—"}{emp.dept ? " · " + emp.dept : ""}
                    {(function(){ var c = getCompany(emp.company); return c ? <span style={{ marginLeft: 10, color: c.color }}>● {c.code}</span> : null; })()}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 24, flexShrink: 0, alignItems: "center" }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>KPI</div>
                    <div style={{ fontSize: 18, fontWeight: 500, color: C.tx, marginTop: 1, fontFamily: "'Inter',sans-serif" }}>{Math.round(emp.tk || 0)}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 10, color: C.txM, letterSpacing: "0.06em", textTransform: "uppercase" }}>Engage</div>
                    <div style={{ fontSize: 18, fontWeight: 500, color: C.tx, marginTop: 1, fontFamily: "'Inter',sans-serif" }}>{Number(emp.egs || 0).toFixed(1)}</div>
                  </div>
                  {(role.canDelete || role.canEdit) && !(emp.resign && emp.resign.date) && (
                    <button onClick={function(){
                      var today = new Date().toISOString().slice(0,10);
                      setRsgDate(today); setRsgLast(today); setRsgReason(""); setRsgNotes("");
                      setRsgSummary(""); setRsgRatings({}); setRsgLike(""); setRsgDislike(""); setRsgSuggest("");
                      setRsgAttachments([]); setRsgPreview(null);
                      setRsgOpen(true);
                    }} title={t.resign} style={{
                      padding: "5px 12px", background: "transparent", color: C.txS,
                      border: "1px solid " + C.border, borderRadius: 6, fontFamily: ff,
                      fontSize: 12, fontWeight: 500, cursor: "pointer", letterSpacing: "-0.005em",
                    }}
                    onMouseOver={function(ev){ ev.currentTarget.style.color = C.r; ev.currentTarget.style.borderColor = C.r + "40"; }}
                    onMouseOut={function(ev){ ev.currentTarget.style.color = C.txS; ev.currentTarget.style.borderColor = C.border; }}>{t.resign}</button>
                  )}
                </div>
              </div>
              {(function(){
                // ── Group allowed tabs by their `g` field (Option A: 6 main groups) ──
                var byGroup = {};
                allowedTabs.forEach(function(t){
                  var g = t.g || "home";
                  if (!byGroup[g]) byGroup[g] = [];
                  byGroup[g].push(t);
                });
                // Determine current group from current tab
                var currentTabObj = TABS.find(function(t){ return t.id === tab; });
                var currentGroup = currentTabObj ? (currentTabObj.g || "home") : "home";
                // Visible groups (มีอย่างน้อย 1 sub-tab ที่ allowed)
                var visibleGroups = TAB_GROUPS.filter(function(g){ return byGroup[g.id] && byGroup[g.id].length > 0; });

                function navToGroup(gid){
                  var subs = byGroup[gid] || [];
                  if (subs.length === 0) return;
                  // ถ้า tab ปัจจุบันอยู่ในกลุ่มนี้แล้ว → ไม่ต้อง switch
                  if (currentGroup === gid) return;
                  setTab(subs[0].id);
                  setTimeout(function(){
                    var m = document.getElementById("synergy-main-content");
                    if (m) m.scrollTop = 0;
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }, 0);
                }
                function navToTab(tid){
                  setTab(tid);
                  setTimeout(function(){
                    var m = document.getElementById("synergy-main-content");
                    if (m) m.scrollTop = 0;
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }, 0);
                }

                var subTabs = byGroup[currentGroup] || [];
                return (<>
                  {/* Primary nav — group buttons (6 รายการ) */}
                  <div style={{ display: "flex", gap: 4, marginBottom: 0, overflowX: "auto", borderBottom: "1px solid " + C.border }}>
                    {visibleGroups.map(function(g){
                      var isActive = currentGroup === g.id;
                      return (<button key={g.id} onClick={function(){ navToGroup(g.id); }} title={g.desc}
                        style={{
                          padding: "11px 18px", marginBottom: -1,
                          border: "none", borderBottom: isActive ? "2px solid " + C.g : "2px solid transparent",
                          cursor: "pointer", fontSize: 13, fontWeight: isActive ? 600 : 500, fontFamily: ff, whiteSpace: "nowrap",
                          background: "transparent",
                          color: isActive ? C.g : C.txS,
                          letterSpacing: "-0.005em",
                          transition: "color 0.15s, border-color 0.15s, font-weight 0.15s",
                          display: "flex", alignItems: "center", gap: 6,
                        }}
                        onMouseOver={function(e){ if (!isActive) e.currentTarget.style.color = C.tx; }}
                        onMouseOut={function(e){ if (!isActive) e.currentTarget.style.color = C.txS; }}>
                        <span style={{ fontSize: 14 }}>{g.icon}</span>
                        <span>{g.l}</span>
                      </button>);
                    })}
                  </div>

                  {/* Sub-tabs — เฉพาะกลุ่มที่มีมากกว่า 1 ลูก */}
                  {subTabs.length > 1 && (<div style={{
                    display: "flex", gap: 2, padding: "8px 4px", marginBottom: 16,
                    background: C.bL, borderRadius: 0, overflowX: "auto", flexWrap: "wrap",
                  }}>
                    {subTabs.map(function(t){
                      var isActive = tab === t.id;
                      return (<button key={t.id} onClick={function(){ navToTab(t.id); }} style={{
                        padding: "6px 12px", border: "none",
                        borderRadius: 5, cursor: "pointer", fontSize: 12, fontWeight: isActive ? 600 : 500,
                        fontFamily: ff, whiteSpace: "nowrap",
                        background: isActive ? "#fff" : "transparent",
                        color: isActive ? C.tx : C.txS,
                        boxShadow: isActive ? "0 1px 2px rgba(0,0,0,0.05)" : "none",
                        transition: "all 0.12s",
                      }}
                      onMouseOver={function(e){ if (!isActive) e.currentTarget.style.color = C.tx; }}
                      onMouseOut={function(e){ if (!isActive) e.currentTarget.style.color = C.txS; }}>
                        {(t.tk && T[lang] && T[lang][t.tk]) ? T[lang][t.tk] : t.l}
                      </button>);
                    })}
                  </div>)}
                  {subTabs.length <= 1 && <div style={{ height: 16 }}></div>}
                </>);
              })()}
              {renderTab()}
            </div>
          )}
        </main>
      </div>}


      {rsgOpen && emp && (<div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }} onClick={function(){ setRsgOpen(false); }}>
        <div style={{ background: "#fff", borderRadius: 12, padding: 28, maxWidth: 520, fontFamily: ff }} onClick={function(e){ e.stopPropagation(); }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: C.r, marginBottom: 6 }}>⚠️ ฟอร์มลาออกอยู่ระหว่างซ่อม</div>
          <button onClick={function(){ setRsgOpen(false); }} style={{ padding: "10px 22px", background: C.g, color: "#fff", border: "none", borderRadius: 7, fontFamily: ff, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>ปิด</button>
        </div>
      </div>)}
    </div>
  );
}
