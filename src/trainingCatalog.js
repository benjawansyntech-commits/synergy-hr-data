// ═══════════════════════════════════════════════════════════════
// Training Catalog — 28 default courses across all categories
// (Phase 4 — separate module to keep App.jsx safe from edits)
// ═══════════════════════════════════════════════════════════════

export var DEFAULT_CATALOG = [
  { id: "c_orient",     code: "MAN-001", name: "Company Orientation",                type: "mandatory", format: "Classroom", hours: 8,  frequency: "Once on hire",  instructor: "Internal-HR", targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: ["core_0","core_1"], prerequisites: [], desc: "ปฐมนิเทศพนักงานใหม่" },
  { id: "c_possible",   code: "MAN-002", name: "POSSIBLE Culture Workshop",          type: "mandatory", format: "Workshop",  hours: 6,  frequency: "Annual",        instructor: "Internal-HR", targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: ["core_0","core_1","core_2","core_3","core_4","core_5","core_6","core_7","core_8","core_9"], prerequisites: [], desc: "วัฒนธรรมองค์กร POSSIBLE 10 ข้อ" },
  { id: "c_safety",     code: "MAN-003", name: "Safety in Workplace",                type: "mandatory", format: "Classroom", hours: 4,  frequency: "Annual",        instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: ["f_safety"], prerequisites: [], desc: "ความปลอดภัยในการทำงาน" },
  { id: "c_ethics",     code: "MAN-004", name: "จรรยาบรรณและจริยธรรม",                  type: "mandatory", format: "Online",    hours: 2,  frequency: "Annual",        instructor: "Internal-HR", targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: ["core_3"], prerequisites: [], desc: "จริยธรรมทางธุรกิจ" },
  { id: "c_iso9001",    code: "MAN-005", name: "ISO 9001 Awareness",                 type: "mandatory", format: "Classroom", hours: 4,  frequency: "Annual",        instructor: "External",    targetFamilies: ["eng_rd","pd_qa","sc_ops"], targetPGs: ["ALL"], competencies: ["f_doc_iso","f_quality_std"], prerequisites: [], desc: "ตื่นรู้มาตรฐาน ISO 9001" },
  { id: "c_pdpa",       code: "MAN-006", name: "PDPA (Personal Data Protection)",    type: "mandatory", format: "Online",    hours: 2,  frequency: "Annual",        instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: [], prerequisites: [], desc: "พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล" },
  { id: "c_cyber",      code: "MAN-007", name: "Cybersecurity Basics",               type: "mandatory", format: "Online",    hours: 3,  frequency: "Annual",        instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: [], prerequisites: [], desc: "พื้นฐานความปลอดภัยทางไซเบอร์" },
  { id: "c_antibribe",  code: "MAN-008", name: "Anti-Bribery & Compliance",          type: "mandatory", format: "Online",    hours: 2,  frequency: "Annual",        instructor: "Internal-HR", targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: ["core_3"], prerequisites: [], desc: "ต่อต้านการให้สินบน" },
  { id: "c_eng_design", code: "ENG-101", name: "Engineering Design Fundamentals",    type: "role_based", format: "Classroom", hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["eng_rd"], targetPGs: ["PG 3","PG 4"], competencies: ["f_tech_design"], prerequisites: [], desc: "หลักการออกแบบทางวิศวกรรม" },
  { id: "c_eng_pdl",    code: "ENG-201", name: "Product Development Lifecycle",      type: "role_based", format: "Workshop",  hours: 24, frequency: "Once",          instructor: "External",    targetFamilies: ["eng_rd"], targetPGs: ["PG 4","PG 5"], competencies: ["f_pdl","f_dfm"], prerequisites: ["c_eng_design"], desc: "วงจรการพัฒนาผลิตภัณฑ์" },
  { id: "c_qa_spc",     code: "QA-101",  name: "Statistical Process Control (SPC)",  type: "role_based", format: "Classroom", hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["pd_qa"], targetPGs: ["PG 3","PG 4","PG 5"], competencies: ["f_spc"], prerequisites: [], desc: "ควบคุมคุณภาพด้วยสถิติ" },
  { id: "c_qa_8d",      code: "QA-201",  name: "Root Cause Analysis (8D, 5-Why)",    type: "role_based", format: "Workshop",  hours: 8,  frequency: "Once",          instructor: "Internal",    targetFamilies: ["pd_qa","eng_rd"], targetPGs: ["PG 4","PG 5"], competencies: ["f_rca"], prerequisites: [], desc: "การวิเคราะห์สาเหตุ" },
  { id: "c_qa_kaizen",  code: "QA-202",  name: "Lean & Kaizen Practitioner",         type: "role_based", format: "Workshop",  hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["pd_qa","sc_ops"], targetPGs: ["PG 4","PG 5","PG 6"], competencies: ["f_lean"], prerequisites: [], desc: "Lean Manufacturing + Kaizen" },
  { id: "c_sales_neg",  code: "SAL-201", name: "Negotiation Skills",                 type: "role_based", format: "Workshop",  hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["sales_bd"], targetPGs: ["PG 4","PG 5","PG 6"], competencies: ["f_negotiation"], prerequisites: [], desc: "เทคนิคการเจรจา" },
  { id: "c_mkt_digital",code: "MKT-201", name: "Digital Marketing Masterclass",      type: "role_based", format: "Online",    hours: 20, frequency: "Once",          instructor: "External",    targetFamilies: ["mkt"], targetPGs: ["PG 3","PG 4","PG 5"], competencies: ["f_digital_mkt","f_analytics"], prerequisites: [], desc: "การตลาดดิจิทัล SEO/SEM" },
  { id: "c_hr_law",     code: "HR-101",  name: "Thai Labor Law",                     type: "role_based", format: "Classroom", hours: 8,  frequency: "Annual",        instructor: "External",    targetFamilies: ["hr"], targetPGs: ["ALL"], competencies: ["f_labor_law"], prerequisites: [], desc: "กฎหมายแรงงานไทย" },
  { id: "c_hr_perf",    code: "HR-201",  name: "Performance Management System",      type: "role_based", format: "Workshop",  hours: 16, frequency: "Once",          instructor: "Internal-HR", targetFamilies: ["hr"], targetPGs: ["PG 5","PG 6","PG 7"], competencies: ["f_perf_mgmt"], prerequisites: [], desc: "การประเมินผลและพัฒนา" },
  { id: "c_fa_tax",     code: "FA-101",  name: "Thai Tax & BOI Compliance",          type: "role_based", format: "Classroom", hours: 8,  frequency: "Annual",        instructor: "External",    targetFamilies: ["fa"], targetPGs: ["ALL"], competencies: ["f_tax_boi"], prerequisites: [], desc: "ภาษีและสิทธิประโยชน์ BOI" },
  { id: "c_fa_budget",  code: "FA-201",  name: "Budgeting & Forecasting",            type: "role_based", format: "Workshop",  hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["fa"], targetPGs: ["PG 4","PG 5","PG 6"], competencies: ["f_budget","f_fin_analysis"], prerequisites: [], desc: "การจัดทำงบประมาณ" },
  { id: "c_pmo_pmp",    code: "PMO-301", name: "Project Management Professional",    type: "role_based", format: "Classroom", hours: 35, frequency: "Once",          instructor: "External",    targetFamilies: ["pmo"], targetPGs: ["PG 5","PG 6","PG 7"], competencies: ["f_pm_plan","f_risk_mgmt"], prerequisites: [], desc: "PMP / PMBOK Guide" },
  { id: "c_lead_first", code: "LEAD-101",name: "First-time Manager Training",        type: "development", format: "Workshop",  hours: 24, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["PG 5","PG 6"], competencies: ["l_coaching","l_people_dev","l_decision"], prerequisites: [], desc: "สำหรับหัวหน้าใหม่" },
  { id: "c_lead_coach", code: "LEAD-201",name: "Coaching for Performance",           type: "development", format: "Workshop",  hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["PG 5","PG 6","PG 7"], competencies: ["l_coaching","l_people_dev"], prerequisites: ["c_lead_first"], desc: "โค้ชเพื่อพัฒนาผลงาน" },
  { id: "c_lead_strat", code: "LEAD-301",name: "Strategic Thinking & Planning",      type: "development", format: "Workshop",  hours: 16, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["PG 6","PG 7","PG 8"], competencies: ["l_strategic","l_business"], prerequisites: [], desc: "การคิดและวางแผนเชิงกลยุทธ์" },
  { id: "c_lead_change",code: "LEAD-401",name: "Change Management for Leaders",      type: "development", format: "Workshop",  hours: 12, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["PG 6","PG 7","PG 8"], competencies: ["l_change","l_stakeholder"], prerequisites: [], desc: "นำการเปลี่ยนแปลง" },
  { id: "c_lead_exec",  code: "LEAD-501",name: "Executive Leadership Program",       type: "development", format: "Workshop",  hours: 40, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["PG 8","PG 9","Unclassified"], competencies: ["l_strategic","l_innov_lead","l_business"], prerequisites: [], desc: "ผู้บริหารระดับสูง" },
  { id: "c_elect_eng",  code: "ELE-101", name: "Business English Communication",     type: "elective",   format: "Online",    hours: 30, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: ["core_9"], prerequisites: [], desc: "ภาษาอังกฤษเพื่อธุรกิจ" },
  { id: "c_elect_excel",code: "ELE-201", name: "Advanced Excel",                     type: "elective",   format: "Online",    hours: 12, frequency: "Once",          instructor: "External",    targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: [], prerequisites: [], desc: "Excel ขั้นสูง" },
  { id: "c_elect_ai",   code: "ELE-301", name: "AI Tools for Productivity",          type: "elective",   format: "Workshop",  hours: 8,  frequency: "Once",          instructor: "Internal",    targetFamilies: ["ALL"], targetPGs: ["ALL"], competencies: [], prerequisites: [], desc: "ใช้ AI เพิ่ม productivity" },
];

// Helper: get visual meta for course type badges
export function courseTypeMeta(t){
  var map = {
    mandatory:  { l: "🔴 Mandatory",  c: "#EF4444", b: "#FEE2E2" },
    role_based: { l: "🟠 Role-based", c: "#F59E0B", b: "#FEF3C7" },
    development:{ l: "🟢 Development",c: "#10B981", b: "#D1FAE5" },
    elective:   { l: "🔵 Elective",   c: "#3B82F6", b: "#DBEAFE" },
  };
  return map[t] || { l: t, c: "#6B7280", b: "#F3F4F6" };
}

// Filter courses applicable to an employee based on their PG + Job Family
export function coursesForEmployee(emp, jobFamilyId) {
  if (!emp) return [];
  var empPg = emp.lv || "";
  return DEFAULT_CATALOG.filter(function(c){
    var famMatch = c.targetFamilies.indexOf("ALL") >= 0 || c.targetFamilies.indexOf(jobFamilyId) >= 0;
    var pgMatch  = c.targetPGs.indexOf("ALL") >= 0 || c.targetPGs.indexOf(empPg) >= 0;
    return famMatch && pgMatch;
  });
}

// Suggest courses to close competency gaps
export function suggestCoursesForGap(targetCompetencyIds) {
  // Score each course by how many target competencies it covers
  var scored = DEFAULT_CATALOG.map(function(c){
    var matches = (c.competencies || []).filter(function(id){ return targetCompetencyIds.indexOf(id) >= 0; }).length;
    return { course: c, matches: matches };
  }).filter(function(s){ return s.matches > 0; });
  // Sort by most matches first
  scored.sort(function(a, b){ return b.matches - a.matches; });
  return scored;
}
