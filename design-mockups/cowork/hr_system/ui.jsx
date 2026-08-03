/* Synergy HR — shared atoms, icons, bilingual i18n */

/* ---- i18n ----------------------------------------------------------------- */
const STR = {
  appName:      { th: 'ระบบฐานข้อมูลพนักงาน', en: 'Employee Database' },
  appShort:     { th: 'Synergy HR', en: 'Synergy HR' },
  save:         { th: 'บันทึก', en: 'Save' },
  saving:       { th: 'กำลังบันทึก…', en: 'Saving…' },
  saved:        { th: 'บันทึกแล้ว', en: 'All changes saved' },
  bulk:         { th: 'จัดการกลุ่ม', en: 'Bulk' },
  previewAs:    { th: 'แสดงผลในมุมมอง…', en: 'Preview as…' },
  search:       { th: 'ค้นหาพนักงาน คำสั่ง…', en: 'Search people, actions…' },
  employees:    { th: 'พนักงาน', en: 'Employees' },
  home:         { th: 'หน้าหลัก', en: 'Home' },
  // groups
  gReports:     { th: 'รายงาน', en: 'Reports' },
  gDevelop:     { th: 'พัฒนาบุคลากร', en: 'Develop' },
  gOps:         { th: 'ปฏิบัติการ', en: 'Operations' },
  gSettings:    { th: 'ตั้งค่า', en: 'Settings' },
  // nav items
  execDash:     { th: 'แดชบอร์ดผู้บริหาร', en: 'Executive Dashboard' },
  comp:         { th: 'ค่าตอบแทนและสวัสดิการ', en: 'Comp & Welfare' },
  strategic:    { th: 'กลยุทธ์ HR', en: 'HR Strategic' },
  survey:       { th: 'วิเคราะห์แบบสำรวจ', en: 'Survey Analytics' },
  resign:       { th: 'การลาออก', en: 'Resignations' },
  trainCenter:  { th: 'ศูนย์ฝึกอบรม', en: 'Training Center' },
  career:       { th: 'กรอบเส้นทางอาชีพ', en: 'Career Framework' },
  orgChart:     { th: 'ผังองค์กร', en: 'Org Chart' },
  daily:        { th: 'สถานะรายวัน', en: 'Daily Status' },
  docGen:       { th: 'สร้างเอกสาร', en: 'Document Generator' },
  docLib:       { th: 'คลังเอกสาร', en: 'Document Library' },
  trainCat:     { th: 'แคตตาล็อกอบรม', en: 'Training Catalog' },
  email:        { th: 'เขียนอีเมล', en: 'Email Composer' },
  approvals:    { th: 'การอนุมัติ', en: 'Approvals' },
  payroll:      { th: 'เงินเดือน', en: 'Payroll' },
  prefs:        { th: 'การตั้งค่าระบบ', en: 'System Settings' },
  roles:        { th: 'สิทธิ์ผู้ใช้', en: 'Roles & Access' },
  // greeting
  gmMorning:    { th: 'อรุณสวัสดิ์', en: 'Good morning' },
  gmAfternoon:  { th: 'สวัสดีตอนบ่าย', en: 'Good afternoon' },
  gmEvening:    { th: 'สวัสดีตอนเย็น', en: 'Good evening' },
  greetHi:      { th: 'สวัสดีตอนเช้า คุณ', en: 'Welcome back, ' },
  greetSub:     { th: 'ภาพรวมระบบ HR Synergy Group วันนี้', en: "Here's your Synergy Group HR overview for today" },
  viewPeople:   { th: 'ดูรายชื่อพนักงาน', en: 'View employees' },
  execBtn:      { th: 'Dashboard ผู้บริหาร', en: 'Executive dashboard' },
  // KPIs
  kTotal:       { th: 'พนักงานทั้งหมด', en: 'Total employees' },
  kActive:      { th: 'ทำงานอยู่', en: 'Active' },
  kPending:     { th: 'รออนุมัติ', en: 'Pending approval' },
  kTraining:    { th: 'อบรมเดือนนี้', en: 'Training this month' },
  kTotalSub:    { th: 'ไม่มีคนเข้าใหม่เดือนนี้', en: 'No new hires this month' },
  kActiveSub:   { th: 'ลาออก 1 คน', en: '1 resignation' },
  kPendingSub:  { th: 'ต้องดำเนินการ', en: 'Needs your action' },
  kPendingEmpty:{ th: 'ไม่มีคำขอค้างอยู่', en: 'No pending requests' },
  kTrainEmpty:  { th: 'ยังไม่มีคลาสเดือนนี้', en: 'No classes scheduled' },
  needAction:   { th: 'ต้องดำเนินการ', en: 'Action needed' },
  overdue:      { th: 'เกินกำหนด', en: 'Overdue' },
  allClear:     { th: 'เรียบร้อย', en: 'All clear' },
  // team metrics
  teamTitle:    { th: 'ตัวชี้วัดทีม', en: 'Team metrics' },
  teamSub:      { th: 'ภาพรวมประจำเดือน', en: 'Monthly overview' },
  mTraining:    { th: 'การอบรม', en: 'Training' },
  mHiring:      { th: 'การจ้างงาน', en: 'Hiring' },
  mEngage:      { th: 'ความผูกพัน', en: 'Engagement' },
  mKpi:         { th: 'KPI องค์กร', en: 'Org KPI' },
  mTrainSub:    { th: 'เป้าหมายรายปี', en: 'of annual target' },
  mHireSub:     { th: 'เข้าใหม่ 0 คน', en: '0 new joiners' },
  mEngageSub:   { th: 'เฉลี่ย 3.9 / 5', en: 'avg. 3.9 / 5' },
  mKpiSub:      { th: 'บรรลุเป้าหมาย', en: 'of goals met' },
  // pending
  pendTitle:    { th: 'ทำต่อจากที่ค้าง', en: 'Pick up where you left off' },
  pendSub:      { th: '3 งานรอคุณอยู่', en: '3 tasks waiting for you' },
  t1:           { th: 'อนุมัติคำขอลา 3 รายการ', en: 'Approve 3 leave requests' },
  t1m:          { th: 'เกินกำหนด 2 วัน', en: 'Overdue by 2 days' },
  t2:           { th: 'ตรวจสอบเอกสารพนักงานใหม่', en: 'Review new-hire documents' },
  t2m:          { th: 'อัปเดตล่าสุด 1 ชม. ที่แล้ว', en: 'Updated 1 hour ago' },
  t3:           { th: 'ส่งรายงาน KPI ประจำเดือน', en: 'Submit monthly KPI report' },
  t3m:          { th: 'ครบกำหนดวันนี้ 17:00', en: 'Due today, 5:00 PM' },
  act:          { th: 'ดำเนินการ', en: 'Take action' },
  view:         { th: 'เปิดดู', en: 'Open' },
};

function makeT(lang) { return (k) => (STR[k] ? STR[k][lang] : k); }

const NUM = { th: '0123456789', en: '0123456789' };
function fmtNum(n, lang) {
  return String(n);
}
function thaiDate(d, lang) {
  const days = { th: ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'], en: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] };
  const months = {
    th: ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'],
    en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  };
  const dow = days[lang][d.getDay()], day = d.getDate(), mo = months[lang][d.getMonth()];
  if (lang === 'th') return `วัน${dow}ที่ ${day} ${mo} ${d.getFullYear() + 543}`;
  return `${dow}, ${day} ${mo} ${d.getFullYear()}`;
}

/* ---- icon ----------------------------------------------------------------- */
function Icon({ name, size = 20, color = 'currentColor', sw = 2, style }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (window.lucide && ref.current) {
      ref.current.innerHTML = '';
      const el = document.createElement('i');
      el.setAttribute('data-lucide', name);
      ref.current.appendChild(el);
      window.lucide.createIcons({ attrs: { width: size, height: size, stroke: color, 'stroke-width': sw }, nameAttr: 'data-lucide' });
    }
  });
  return <span ref={ref} className="hr-ic" style={{ width: size, height: size, ...style }} />;
}

/* ---- atoms ---------------------------------------------------------------- */
function Btn({ variant = 'primary', size = 'md', children, onClick, icon, iconRight, type = 'button' }) {
  return (
    <button type={type} className={`hr-btn hr-btn--${variant} hr-btn--${size}`} onClick={onClick}>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 15 : 17} />}
    </button>
  );
}

function Badge({ tone = 'neutral', children, icon }) {
  return <span className={`hr-badge hr-badge--${tone}`}>{icon && <Icon name={icon} size={13} sw={2.4} />}{children}</span>;
}

function Progress({ value, tone = 'green' }) {
  return (
    <div className="hr-prog">
      <div className={`hr-prog__fill hr-prog__fill--${tone}`} style={{ width: Math.max(2, Math.min(100, value)) + '%' }} />
    </div>
  );
}

Object.assign(window, { STR, makeT, fmtNum, thaiDate, Icon, Btn, Badge, Progress });
