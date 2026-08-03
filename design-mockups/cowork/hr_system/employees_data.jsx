/* Synergy HR — Employees page (list, filters, table/grid, detail drawer) */

Object.assign(STR, {
  empTitle:   { th: 'รายชื่อพนักงาน', en: 'Employees' },
  empSub:     { th: 'จัดการข้อมูลพนักงานทั้งหมดในระบบ', en: 'Manage all employee records' },
  addEmp:     { th: 'เพิ่มพนักงานใหม่', en: 'Add employee' },
  exportXls:  { th: 'ส่งออก Excel', en: 'Export Excel' },
  searchEmp:  { th: 'ค้นหาชื่อ / รหัส / ตำแหน่ง…', en: 'Search name / code / role…' },
  colCode:    { th: 'รหัส', en: 'Code' },
  colName:    { th: 'พนักงาน', en: 'Employee' },
  colDept:    { th: 'แผนก', en: 'Department' },
  colPos:     { th: 'ตำแหน่ง', en: 'Position' },
  colLevel:   { th: 'ระดับ', en: 'Level' },
  colType:    { th: 'ประเภท', en: 'Type' },
  colStatus:  { th: 'สถานะ', en: 'Status' },
  colStart:   { th: 'เริ่มงาน', en: 'Start date' },
  allDepts:   { th: 'ทุกแผนก', en: 'All departments' },
  allStatus:  { th: 'ทุกสถานะ', en: 'All statuses' },
  sortBy:     { th: 'เรียงลำดับ', en: 'Sort' },
  sCodeAsc:   { th: 'รหัส น้อย→มาก', en: 'Code ↑' },
  sCodeDesc:  { th: 'รหัส มาก→น้อย', en: 'Code ↓' },
  sNameAsc:   { th: 'ชื่อ ก-ฮ', en: 'Name A–Z' },
  sLevel:     { th: 'ระดับ สูง→ต่ำ', en: 'Level ↓' },
  sStart:     { th: 'เริ่มงานล่าสุด', en: 'Newest joiners' },
  stActive:   { th: 'ทำงานอยู่', en: 'Active' },
  stProbation:{ th: 'ทดลองงาน', en: 'Probation' },
  stLeave:    { th: 'ลาพัก', en: 'On leave' },
  stResigned: { th: 'ลาออก', en: 'Resigned' },
  tPerm:      { th: 'ประจำ', en: 'Permanent' },
  tProbation: { th: 'ทดลองงาน', en: 'Probation' },
  tOutsource: { th: 'Outsource', en: 'Outsource' },
  showing:    { th: 'แสดง', en: 'Showing' },
  ofTotal:    { th: 'จาก', en: 'of' },
  people:     { th: 'คน', en: 'people' },
  selected:   { th: 'เลือกแล้ว', en: 'selected' },
  items:      { th: 'รายการ', en: 'items' },
  clearSel:   { th: 'ล้าง', en: 'Clear' },
  changeStat: { th: 'เปลี่ยนสถานะ', en: 'Change status' },
  del:        { th: 'ลบ', en: 'Delete' },
  noResult:   { th: 'ไม่พบรายการที่ค้นหา', en: 'No matching records' },
  viewProfile:{ th: 'ดูโปรไฟล์', en: 'View profile' },
  edit:       { th: 'แก้ไขข้อมูล', en: 'Edit' },
  reqEdit:    { th: 'ขอแก้ไขข้อมูล', en: 'Request edit' },
  tabOverview:{ th: 'ภาพรวม', en: 'Overview' },
  tabSkills:  { th: 'ทักษะ', en: 'Skills' },
  tabTraining:{ th: 'การอบรม', en: 'Training' },
  fEmail:     { th: 'อีเมล', en: 'Email' },
  fPhone:     { th: 'เบอร์โทร', en: 'Phone' },
  fStart:     { th: 'วันเริ่มงาน', en: 'Start date' },
  fTenure:    { th: 'อายุงาน', en: 'Tenure' },
  fBU:        { th: 'หน่วยธุรกิจ', en: 'Business unit' },
  fManager:   { th: 'หัวหน้างาน', en: 'Reports to' },
  fSalary:    { th: 'เงินเดือน', en: 'Salary' },
  hidden:     { th: 'ซ่อนอยู่', en: 'Hidden' },
  years:      { th: 'ปี', en: 'yrs' },
  months:     { th: 'เดือน', en: 'mo' },
  newEmp:     { th: 'เพิ่มพนักงานใหม่', en: 'New employee' },
  save:       { th: 'บันทึก', en: 'Save' },
  cancel:     { th: 'ยกเลิก', en: 'Cancel' },
  fldName:    { th: 'ชื่อ-สกุล (ไทย)', en: 'Full name (Thai)' },
  fldNameEn:  { th: 'ชื่อ-สกุล (อังกฤษ)', en: 'Full name (English)' },
  reqApproval:{ th: 'การเพิ่มพนักงานต้องผ่านการอนุมัติ', en: 'New records require approval' },
  coreSkills: { th: 'ทักษะหลัก', en: 'Core skills' },
  recentTrain:{ th: 'อบรมล่าสุด', en: 'Recent training' },
});

const DEPTS = {
  hr:   { th: 'ทรัพยากรบุคคล', en: 'Human Resources' },
  fin:  { th: 'การเงินและบัญชี', en: 'Finance & Accounting' },
  eng:  { th: 'วิศวกรรม', en: 'Engineering' },
  prod: { th: 'ฝ่ายผลิต', en: 'Production' },
  it:   { th: 'เทคโนโลยีสารสนเทศ', en: 'IT' },
  mkt:  { th: 'การตลาด', en: 'Marketing' },
  sales:{ th: 'ฝ่ายขาย', en: 'Sales' },
  ops:  { th: 'ปฏิบัติการ', en: 'Operations' },
};

const EMPLOYEES = [
  { code: 'SYN-001', av: 'บญ', th: 'น.ส. เบญจวรรณ โชคคำจุน', en: 'Benjawan Chokkamjun', dept: 'hr', posTh: 'ผู้จัดการฝ่าย HR', posEn: 'HR Manager', pg: 7, type: 'perm', status: 'active', start: '2017-03-06', bu: 'GROUP', mgr: 'CEO', email: 'benjawan@synergy.co.th', phone: '081-234-5678', skills: ['Labor Law', 'Leadership', 'Mentoring'] },
  { code: 'SYN-014', av: 'ปก', th: 'นาย ปกรณ์ วงศ์สุวรรณ', en: 'Pakorn Wongsuwan', dept: 'eng', posTh: 'วิศวกรอาวุโส', posEn: 'Senior Engineer', pg: 6, type: 'perm', status: 'active', start: '2018-07-02', bu: 'SYNTECH', mgr: 'SYN-009', email: 'pakorn@syntech.co.th', phone: '089-101-2233', skills: ['PCB Design', 'Firmware', 'Problem Solving'] },
  { code: 'SYN-009', av: 'ธน', th: 'นาย ธนกฤต อินทรเดช', en: 'Thanakrit Intharadet', dept: 'eng', posTh: 'หัวหน้าวิศวกรรม', posEn: 'Head of Engineering', pg: 7, type: 'perm', status: 'active', start: '2016-01-11', bu: 'SYNTECH', mgr: 'CEO', email: 'thanakrit@syntech.co.th', phone: '086-555-0091', skills: ['Systems', 'Leadership', 'Decision Making'] },
  { code: 'SYN-022', av: 'ศิ', th: 'น.ส. ศิริพร แก้วมณี', en: 'Siriporn Kaewmanee', dept: 'fin', posTh: 'นักบัญชีอาวุโส', posEn: 'Senior Accountant', pg: 5, type: 'perm', status: 'active', start: '2019-05-20', bu: 'GROUP', mgr: 'SYN-018', email: 'siriporn@synergy.co.th', phone: '082-771-9920', skills: ['Tax & Compliance', 'Attention to Detail'] },
  { code: 'SYN-031', av: 'กม', th: 'นาย กมล รัตนพงษ์', en: 'Kamol Rattanapong', dept: 'prod', posTh: 'หัวหน้าสายการผลิต', posEn: 'Production Lead', pg: 5, type: 'perm', status: 'active', start: '2020-02-17', bu: 'SYNTECH', mgr: 'SYN-009', email: 'kamol@syntech.co.th', phone: '084-220-1145', skills: ['Lean', 'Teamwork', 'Time Management'] },
  { code: 'SYN-040', av: 'ณฐ', th: 'น.ส. ณัฐนิช พูลสวัสดิ์', en: 'Natnich Poolsawat', dept: 'mkt', posTh: 'นักการตลาดดิจิทัล', posEn: 'Digital Marketer', pg: 4, type: 'perm', status: 'leave', start: '2021-08-09', bu: 'SYNHUB', mgr: 'SYN-037', email: 'natnich@synhub.co.th', phone: '090-334-8821', skills: ['Content', 'Creativity', 'Presentation'] },
  { code: 'SYN-037', av: 'วร', th: 'นาย วรเมธ สุขใจ', en: 'Woramet Sukjai', dept: 'mkt', posTh: 'ผู้จัดการการตลาด', posEn: 'Marketing Manager', pg: 6, type: 'perm', status: 'active', start: '2018-11-26', bu: 'SYNHUB', mgr: 'CEO', email: 'woramet@synhub.co.th', phone: '081-908-7766', skills: ['Branding', 'Negotiation', 'Public Speaking'] },
  { code: 'SYN-048', av: 'อร', th: 'น.ส. อรปรียา ทองดี', en: 'Onpreeya Thongdee', dept: 'sales', posTh: 'เจ้าหน้าที่ขาย', posEn: 'Sales Executive', pg: 3, type: 'perm', status: 'active', start: '2022-01-04', bu: 'KUSTO', mgr: 'SYN-045', email: 'onpreeya@kusto.co.th', phone: '083-112-4567', skills: ['Communication', 'Negotiation'] },
  { code: 'SYN-052', av: 'ภู', th: 'นาย ภูริช เจริญสุข', en: 'Phurich Charoensuk', dept: 'it', posTh: 'นักพัฒนาระบบ', posEn: 'Software Developer', pg: 4, type: 'probation', status: 'probation', start: '2026-04-01', bu: 'SYNHUB', mgr: 'SYN-009', email: 'phurich@synhub.co.th', phone: '088-456-1199', skills: ['React', 'Node.js', 'Critical Thinking'] },
  { code: 'SYN-053', av: 'พิ', th: 'น.ส. พิมพ์ชนก ใจงาม', en: 'Phimchanok Jaingam', dept: 'hr', posTh: 'เจ้าหน้าที่สรรหา', posEn: 'Recruiter', pg: 3, type: 'probation', status: 'probation', start: '2026-05-12', bu: 'GROUP', mgr: 'SYN-001', email: 'phimchanok@synergy.co.th', phone: '085-667-3321', skills: ['Interviewing', 'Active Listening'] },
  { code: 'SYN-018', av: 'สม', th: 'นาย สมชาย พัฒนกุล', en: 'Somchai Pattanakul', dept: 'fin', posTh: 'ผู้อำนวยการการเงิน', posEn: 'Finance Director', pg: 7, type: 'perm', status: 'active', start: '2015-09-01', bu: 'GROUP', mgr: 'CEO', email: 'somchai@synergy.co.th', phone: '081-445-9080', skills: ['Strategy', 'Leadership', 'BOI'] },
  { code: 'SYN-045', av: 'จ', th: 'นาย จิรายุ มั่นคง', en: 'Jirayu Mankong', dept: 'sales', posTh: 'ผู้จัดการฝ่ายขาย', posEn: 'Sales Manager', pg: 6, type: 'perm', status: 'active', start: '2019-03-15', bu: 'KUSTO', mgr: 'CEO', email: 'jirayu@kusto.co.th', phone: '089-220-3344', skills: ['Negotiation', 'Leadership'] },
  { code: 'SYN-027', av: 'รุ', th: 'นาย รุ่งโรจน์ แสนสุข', en: 'Rungroj Saensuk', dept: 'ops', posTh: 'เจ้าหน้าที่คลังสินค้า', posEn: 'Warehouse Officer', pg: 2, type: 'outsource', status: 'active', start: '2023-06-19', bu: 'SYNTECH', mgr: 'SYN-031', email: 'rungroj@syntech.co.th', phone: '087-556-7781', skills: ['Logistics', 'Work Ethic'] },
  { code: 'SYN-006', av: 'มา', th: 'น.ส. มาลี ศรีสุข', en: 'Malee Srisuk', dept: 'eng', posTh: 'วิศวกรทดสอบ', posEn: 'Test Engineer', pg: 4, type: 'perm', status: 'resigned', start: '2020-10-05', bu: 'SYNTECH', mgr: 'SYN-009', email: 'malee@syntech.co.th', phone: '082-009-1212', skills: ['QA', 'Attention to Detail'] },
];

const STATUS_META = {
  active:    { tone: 'ok', dot: '#2F9E5F' },
  probation: { tone: 'warn', dot: '#E0A100' },
  leave:     { tone: 'info', dot: '#00A0DC' },
  resigned:  { tone: 'muted', dot: '#94A19A' },
};

function StatusBadge({ status, t }) {
  const m = STATUS_META[status];
  const label = { active: 'stActive', probation: 'stProbation', leave: 'stLeave', resigned: 'stResigned' }[status];
  return <span className={`hr-sbadge hr-sbadge--${m.tone}`}><span className="hr-sbadge__dot" style={{ background: m.dot }} />{t(label)}</span>;
}

function tenure(start, lang) {
  const s = new Date(start), n = new Date('2026-06-02');
  let mo = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth());
  if (mo < 0) mo = 0;
  const y = Math.floor(mo / 12), rm = mo % 12;
  const yL = lang === 'th' ? 'ปี' : 'y', mL = lang === 'th' ? 'ด.' : 'm';
  return y > 0 ? `${y} ${yL}${rm ? ' ' + rm + ' ' + mL : ''}` : `${rm} ${mL}`;
}
function fmtDate(d, lang) {
  const dt = new Date(d);
  const mTh = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const mEn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  if (lang === 'th') return `${dt.getDate()} ${mTh[dt.getMonth()]} ${dt.getFullYear() + 543}`;
  return `${mEn[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}

Object.assign(window, { DEPTS, EMPLOYEES, STATUS_META, StatusBadge, tenure, fmtDate });
