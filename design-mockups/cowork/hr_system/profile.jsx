/* Synergy HR — Employee Profile page (full tabbed) */

/* ── extra i18n strings for profile ── */
Object.assign(STR, {
  back:        { th: 'ย้อนกลับ', en: 'Back' },
  profile:     { th: 'Profile', en: 'Profile' },
  reqEdit2:    { th: 'ขอแก้ไข', en: 'Request edit' },
  edit2:       { th: 'Edit', en: 'Edit' },
  // tab labels (match real app)
  tSummary:    { th: 'Overview', en: 'Overview' },
  tInfo:       { th: 'Info', en: 'Info' },
  tResume:     { th: 'Resume', en: 'Resume' },
  tSkill:      { th: 'Skills', en: 'Skills' },
  tTrain:      { th: 'Training', en: 'Training' },
  tSalary:     { th: 'Salary', en: 'Salary' },
  tPayroll:    { th: 'Payroll', en: 'Payroll' },
  tKpi:        { th: 'KPI', en: 'KPI' },
  tCareer:     { th: 'Career', en: 'Career' },
  tEngage:     { th: 'Engagement', en: 'Engagement' },
  tLeave:      { th: 'Time & Leave', en: 'Time & Leave' },
  tDocs:       { th: 'Documents', en: 'Documents' },
  tAppraisal:  { th: 'Appraisal', en: 'Appraisal' },
  tAi:         { th: 'AI Adoption', en: 'AI Adoption' },
  // info labels
  empCode:     { th: 'รหัสพนักงาน', en: 'Employee code' },
  nickname:    { th: 'ชื่อเล่น', en: 'Nickname' },
  prefName:    { th: 'Prefix', en: 'Prefix' },
  birthdate:   { th: 'วันเกิด', en: 'Date of birth' },
  natId:       { th: 'เลขบัตรประชาชน', en: 'National ID' },
  gender:      { th: 'เพศ', en: 'Gender' },
  nationality: { th: 'สัญชาติ', en: 'Nationality' },
  religion:    { th: 'ศาสนา', en: 'Religion' },
  martial:     { th: 'สถานภาพ', en: 'Marital status' },
  address:     { th: 'ที่อยู่ปัจจุบัน', en: 'Current address' },
  phone2:      { th: 'เบอร์โทรศัพท์', en: 'Phone' },
  email2:      { th: 'Email', en: 'Email' },
  lineId:      { th: 'LINE ID', en: 'LINE ID' },
  deptLbl:     { th: 'Department', en: 'Department' },
  position:    { th: 'Position', en: 'Position' },
  bu:          { th: 'Business Unit', en: 'Business Unit' },
  managerLbl:  { th: 'Reports to', en: 'Reports to' },
  pgLbl:       { th: 'Grade (PG)', en: 'Grade (PG)' },
  typeLbl:     { th: 'Employment type', en: 'Employment type' },
  startDate:   { th: 'Start date', en: 'Start date' },
  tenureLbl:   { th: 'Tenure', en: 'Tenure' },
  probEnd:     { th: 'Probation ends', en: 'Probation ends' },
  // skills
  possibleFw:  { th: 'POSSIBLE Framework', en: 'POSSIBLE Framework' },
  coreComp:    { th: 'Core competencies', en: 'Core competencies' },
  funcSkills:  { th: 'Functional skills', en: 'Functional skills' },
  reqLvl:      { th: 'Required', en: 'Required' },
  curLvl:      { th: 'Current', en: 'Current' },
  // training
  trainingHist:{ th: 'Training history', en: 'Training history' },
  trainingHrs: { th: 'ชม. อบรมปีนี้', en: 'Training hrs this year' },
  courses:     { th: 'คอร์ส', en: 'Courses' },
  completed:   { th: 'Completed', en: 'Completed' },
  pending:     { th: 'Pending', en: 'Pending' },
  // kpi
  kpiQ:        { th: 'ไตรมาส', en: 'Q' },
  kpiAtt:      { th: 'KPI attainment', en: 'KPI attainment' },
  kpiScore:    { th: 'คะแนนรวม', en: 'Overall score' },
  // leave
  annualLeave: { th: 'Annual leave', en: 'Annual leave' },
  sickLeave:   { th: 'Sick leave', en: 'Sick leave' },
  personalLeave:{ th: 'Personal leave', en: 'Personal leave' },
  remaining:   { th: 'คงเหลือ', en: 'Remaining' },
  used:        { th: 'ใช้ไปแล้ว', en: 'Used' },
  totalDays:   { th: 'สิทธิ์รวม', en: 'Entitlement' },
  // salary
  hiddenSalary:{ th: 'ข้อมูลเงินเดือนซ่อนอยู่ตามสิทธิ์ RBAC', en: 'Salary hidden by RBAC permission' },
});

const SKILL_LVL = ['—', 'L1 รู้', 'L2 ทำได้', 'L3 สอนได้', 'L4 Expert'];
const SKILL_CLR = ['#D1D5DB', '#F59E0B', '#3B82F6', '#10B981', '#2E7D52'];
const POSSIBLE_LETTERS = [
  { k:'P', n:'Possibility',   c:'#2E7D52' },
  { k:'O', n:'Ownership',     c:'#1565C0' },
  { k:'S', n:'Successor',     c:'#6A1B9A' },
  { k:'S', n:'Sincere',       c:'#C62828' },
  { k:'I', n:'Ideation',      c:'#E65100' },
  { k:'B', n:'Be Better',     c:'#00838F' },
  { k:'L', n:'Learner',       c:'#33691E' },
  { k:'E', n:'Empathy',       c:'#AD1457' },
  { k:'Y', n:'Yes we Can',    c:'#F57F17' },
  { k:'C', n:'Communication', c:'#0277BD' },
];

const BU_BG = { SYNTECH:'#1C5239', SYNHUB:'#0E3A5E', KUSTO:'#2A2520', GROUP:'#1C5239' };

function ProfileAvatar({ emp, size = 72, style = {} }) {
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: BU_BG[emp.bu], color: '#fff', fontWeight: 700, fontSize: size * 0.34, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '3px solid rgba(255,255,255,.3)', ...style }}>
      {emp.av}
    </div>
  );
}

/* ─── Profile Header ─── */
function ProfileHeader({ emp, lang, t }) {
  return (
    <div className="pf-header" style={{ '--bu-bg': BU_BG[emp.bu] }}>
      <div className="pf-header__inner">
        <ProfileAvatar emp={emp} size={80} />
        <div className="pf-header__txt">
          <div className="pf-header__name">{emp.th}</div>
          <div className="pf-header__sub">{emp.en}</div>
          <div className="pf-header__role">{lang === 'th' ? emp.posTh : emp.posEn} · {DEPTS[emp.dept][lang]}</div>
          <div className="pf-header__tags">
            <span className="pf-tag pf-tag--code">{emp.code}</span>
            <span className="pf-tag pf-tag--pg">PG {emp.pg}</span>
            <span className="pf-tag pf-tag--bu">{emp.bu}</span>
            <StatusBadge status={emp.status} t={t} />
          </div>
        </div>
        <div className="pf-header__acts">
          <Btn variant="ghost" size="sm" icon="file-edit">{t('reqEdit2')}</Btn>
          <Btn variant="primary" size="sm" icon="pencil">{t('edit2')}</Btn>
        </div>
      </div>
    </div>
  );
}

/* ─── Tab Bar ─── */
const TAB_GROUPS_PF = [
  { id: 'summary',  label: 'Overview',     icon: 'layout-dashboard' },
  { id: 'info',     label: 'Info',         icon: 'user-round' },
  { id: 'skill',    label: 'Skills',       icon: 'zap' },
  { id: 'train',    label: 'Training',     icon: 'graduation-cap' },
  { id: 'kpi',      label: 'KPI',          icon: 'target' },
  { id: 'salary',   label: 'Salary',       icon: 'banknote' },
  { id: 'leave',    label: 'Time & Leave', icon: 'calendar-days' },
  { id: 'appraisal',label: 'Appraisal',   icon: 'clipboard-check' },
  { id: 'career',   label: 'Career',       icon: 'route' },
  { id: 'docs',     label: 'Documents',    icon: 'folder-open' },
  { id: 'ai',       label: 'AI Adoption',  icon: 'cpu' },
];

function TabBar({ active, setActive }) {
  return (
    <div className="pf-tabs">
      {TAB_GROUPS_PF.map(tb => (
        <button key={tb.id} className={`pf-tab ${active === tb.id ? 'is-on' : ''}`} onClick={() => setActive(tb.id)}>
          <Icon name={tb.icon} size={15} sw={active === tb.id ? 2.4 : 2} />
          {tb.label}
        </button>
      ))}
    </div>
  );
}

/* ─── Overview Tab ─── */
function TabOverview({ emp, lang, t }) {
  const facts = [
    ['mail', t('email2'), emp.email],
    ['phone', t('phone2'), emp.phone],
    ['calendar', t('startDate'), fmtDate(emp.start, lang)],
    ['hourglass', t('tenureLbl'), tenure(emp.start, lang)],
    ['building-2', t('bu'), emp.bu],
    ['user', t('managerLbl'), emp.mgr],
  ];
  return (
    <div className="pf-body pf-overview">
      <div className="pf-section">
        <div className="pf-section__head">ข้อมูลการจ้างงาน</div>
        <div className="pf-facts">
          {facts.map(([ic, label, val]) => (
            <div className="pf-fact" key={label}>
              <span className="pf-fact__ic"><Icon name={ic} size={16} color="var(--hr-green)" sw={2} /></span>
              <div><span className="pf-fact__k">{label}</span><span className="pf-fact__v">{val}</span></div>
            </div>
          ))}
        </div>
      </div>
      <div className="pf-section">
        <div className="pf-section__head">Skills snapshot</div>
        <div className="pf-skills">{emp.skills.map(s => <span className="pf-skill" key={s}>{s}</span>)}</div>
      </div>
      <div className="pf-section">
        <div className="pf-section__head">Training (ปีนี้)</div>
        <div className="pf-trainmini">
          {[['award','Leadership Essentials','2025-11-04','Completed'],['book-open','ISO 9001 Awareness','2026-02-11','Completed'],['clock','Lean Fundamentals','2026-06-15','Upcoming']].map(([ic,n,d,s])=>(
            <div className="pf-trainrow" key={n}>
              <span className={`pf-trainrow__ic pf-trainrow__ic--${s==='Completed'?'ok':'pend'}`}><Icon name={ic} size={15} /></span>
              <div><strong>{n}</strong><span>{fmtDate(d,lang)} · {s}</span></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Info Tab ─── */
function TabInfo({ emp, lang, t }) {
  const personal = [
    [t('empCode'), emp.code], [t('prefName'), 'นาย'], [t('nickname'), 'เอ'],
    [t('gender'), 'ชาย'], [t('birthdate'), '15 ม.ค. 2534'], [t('nationality'), 'ไทย'],
    [t('martial'), 'โสด'], [t('natId'), '1••••••••••••'],
  ];
  const contact = [
    [t('email2'), emp.email], [t('phone2'), emp.phone],
    [t('lineId'), '@' + emp.en.split(' ')[0].toLowerCase()],
    [t('address'), '123 ถ. พหลโยธิน แขวงสามเสนใน เขตพญาไท กรุงเทพฯ 10400'],
  ];
  const employment = [
    [t('deptLbl'), DEPTS[emp.dept][lang]], [t('position'), lang==='th'?emp.posTh:emp.posEn],
    [t('bu'), emp.bu], [t('managerLbl'), emp.mgr],
    [t('pgLbl'), 'PG '+emp.pg], [t('typeLbl'), t(emp.type==='perm'?'tPerm':emp.type==='probation'?'tProbation':'tOutsource')],
    [t('startDate'), fmtDate(emp.start,lang)], [t('tenureLbl'), tenure(emp.start,lang)],
  ];
  return (
    <div className="pf-body">
      <InfoSection title="Personal information" rows={personal} />
      <InfoSection title="Contact" rows={contact} />
      <InfoSection title="Employment" rows={employment} />
    </div>
  );
}
function InfoSection({ title, rows }) {
  return (
    <div className="pf-section">
      <div className="pf-section__head">{title}</div>
      <div className="pf-inforows">
        {rows.map(([k,v])=>(
          <div className="pf-inforow" key={k}>
            <span className="pf-inforow__k">{k}</span>
            <span className="pf-inforow__v">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Skills Tab ─── */
function TabSkills({ emp, t }) {
  const scores = { P:7,O:6,S:5,S2:8,I:6,B:7,L:8,E:7,Y:6,C:7 };
  const vals = Object.values(scores);
  return (
    <div className="pf-body">
      <div className="pf-section">
        <div className="pf-section__head">{t('possibleFw')}</div>
        <div className="pf-possible">
          {POSSIBLE_LETTERS.map((p, i) => {
            const score = vals[i] || 5;
            return (
              <div className="pf-pc" key={i}>
                <div className="pf-pc__letter" style={{ background: p.c }}>{p.k}</div>
                <div className="pf-pc__name">{p.n}</div>
                <div className="pf-pc__bar">
                  <div className="pf-pc__fill" style={{ width: (score/10)*100+'%', background: p.c }} />
                </div>
                <div className="pf-pc__score">{score}/10</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="pf-section">
        <div className="pf-section__head">{t('funcSkills')}</div>
        <div className="pf-skills2">
          {[['Technical Design','eng_rd',3,3],['Documentation (ISO)','eng_rd',2,3],['Problem Solving','core',4,3],['Cross-func Collaboration','eng_rd',3,2],['Project Planning','pmo',2,3]].map(([nm,fam,cur,req])=>(
            <div className="pf-skill2" key={nm}>
              <div className="pf-skill2__name">{nm}</div>
              <div className="pf-skill2__track">
                {[1,2,3,4].map(l=>(
                  <span key={l} className="pf-skill2__dot" style={{ background: l<=cur ? SKILL_CLR[cur] : '#E5E7EB' }} title={SKILL_LVL[l]} />
                ))}
              </div>
              <span className="pf-skill2__req" title={'Required: '+SKILL_LVL[req]}>req L{req}</span>
              <span className="pf-skill2__cur" style={{ color: cur>=req ? 'var(--hr-green)' : 'var(--hr-red)' }}>{SKILL_LVL[cur]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Training Tab ─── */
function TabTraining({ emp, lang, t }) {
  const courses = [
    { name:'Leadership Essentials', type:'Leadership', date:'2025-11-04', hrs:16, status:'completed' },
    { name:'ISO 9001 Awareness', type:'Quality', date:'2026-02-11', hrs:8, status:'completed' },
    { name:'Lean & Kaizen Basics', type:'Operations', date:'2026-04-20', hrs:12, status:'completed' },
    { name:'Project Management (PMP Prep)', type:'PMO', date:'2026-06-15', hrs:24, status:'upcoming' },
  ];
  const totalHrs = courses.filter(c=>c.status==='completed').reduce((s,c)=>s+c.hrs,0);
  return (
    <div className="pf-body">
      <div className="pf-train-summary">
        {[[totalHrs+'h', t('trainingHrs')],['3', t('completed')],['1', t('pending')]].map(([v,l])=>(
          <div className="pf-train-kpi" key={l}><strong>{v}</strong><span>{l}</span></div>
        ))}
      </div>
      <div className="pf-section">
        <div className="pf-section__head">{t('trainingHist')}</div>
        <div className="pf-trainlist">
          {courses.map(c=>(
            <div className={`pf-trainitem pf-trainitem--${c.status}`} key={c.name}>
              <span className="pf-trainitem__ico">
                <Icon name={c.status==='completed'?'check-circle':'clock'} size={18} sw={2} />
              </span>
              <div className="pf-trainitem__body">
                <strong>{c.name}</strong>
                <span>{c.type} · {fmtDate(c.date, lang)} · {c.hrs}h</span>
              </div>
              <span className={`hr-sbadge ${c.status==='completed'?'hr-sbadge--ok':'hr-sbadge--warn'}`}>
                <span className="hr-sbadge__dot" style={{ background: c.status==='completed'?'#2E7D52':'#C78116' }} />
                {c.status==='completed'?t('completed'):t('pending')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── KPI Tab ─── */
function TabKPI({ emp, t }) {
  const quarters = [
    { q:'Q1/2026', score:88, items:[['Revenue target','95%'],['Project delivery','82%'],['Team satisfaction','87%']] },
    { q:'Q4/2025', score:82, items:[['Revenue target','78%'],['Project delivery','85%'],['Team satisfaction','84%']] },
    { q:'Q3/2025', score:79, items:[['Revenue target','80%'],['Project delivery','75%'],['Team satisfaction','82%']] },
  ];
  return (
    <div className="pf-body">
      {quarters.map((q,i)=>(
        <div className="pf-section" key={q.q}>
          <div className="pf-kpi-head">
            <div className="pf-section__head" style={{margin:0}}>{q.q}</div>
            <span className="pf-kpi-score" style={{ color: q.score>=85?'var(--hr-green)':q.score>=75?'var(--hr-gold)':'var(--hr-red)' }}>{q.score}%</span>
          </div>
          <div className="pf-kpi-items">
            {q.items.map(([n,v])=>(
              <div className="pf-kpi-item" key={n}>
                <span className="pf-kpi-item__n">{n}</span>
                <div className="pf-kpi-item__bar">
                  <div className="pf-kpi-item__fill" style={{ width:v, background: parseInt(v)>=85?'var(--hr-green)':parseInt(v)>=75?'var(--hr-gold)':'var(--hr-red)' }} />
                </div>
                <span className="pf-kpi-item__v">{v}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Leave Tab ─── */
function TabLeave({ t }) {
  const types = [
    { label:t('annualLeave'),  total:10, used:4, color:'var(--hr-green)' },
    { label:t('sickLeave'),    total:30, used:2, color:'var(--hr-blue)' },
    { label:t('personalLeave'),total:3,  used:1, color:'var(--hr-gold)' },
  ];
  return (
    <div className="pf-body">
      <div className="pf-section">
        <div className="pf-section__head">Leave balance (ปี 2569)</div>
        <div className="pf-leaves">
          {types.map(lv=>(
            <div className="pf-leave" key={lv.label}>
              <div className="pf-leave__head">
                <span className="pf-leave__l">{lv.label}</span>
                <span className="pf-leave__remain" style={{ color: lv.color }}>{lv.total - lv.used} {t('remaining')}</span>
              </div>
              <Progress value={((lv.total-lv.used)/lv.total)*100} tone={lv.color==='var(--hr-green)'?'green':lv.color==='var(--hr-blue)'?'cyan':'amber'} />
              <div className="pf-leave__foot">
                <span>{t('used')}: {lv.used}d</span>
                <span>{t('totalDays')}: {lv.total}d</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Salary Tab (RBAC masked) ─── */
function TabSalary({ t }) {
  return (
    <div className="pf-body">
      <div className="pf-salary-gate">
        <Icon name="lock-keyhole" size={36} color="var(--hr-subtle)" sw={1.5} />
        <p>{t('hiddenSalary')}</p>
        <span>Role: <strong>HR Staff</strong> — ไม่มีสิทธิ์ดูข้อมูลเงินเดือน</span>
      </div>
    </div>
  );
}

/* ─── Stub Tab ─── */
function TabStub({ label }) {
  return (
    <div className="pf-body pf-stub">
      <Icon name="construction" size={32} color="var(--hr-subtle)" sw={1.5} />
      <p>หน้า <strong>{label}</strong> พร้อมใช้งานในระบบจริง</p>
    </div>
  );
}

/* ─── Profile Page ─── */
function ProfilePage({ empCode, t, lang, onBack }) {
  const emp = EMPLOYEES.find(e => e.code === empCode) || EMPLOYEES[0];
  const [tab, setTab] = React.useState('summary');

  const content = {
    summary:   <TabOverview emp={emp} lang={lang} t={t} />,
    info:      <TabInfo emp={emp} lang={lang} t={t} />,
    skill:     <TabSkills emp={emp} t={t} />,
    train:     <TabTraining emp={emp} lang={lang} t={t} />,
    kpi:       <TabKPI emp={emp} t={t} />,
    salary:    <TabSalary t={t} />,
    leave:     <TabLeave t={t} />,
    appraisal: <TabStub label="Appraisal" />,
    career:    <TabStub label="Career" />,
    docs:      <TabStub label="Documents" />,
    ai:        <TabStub label="AI Adoption" />,
  };

  return (
    <div className="hr-page pf-page">
      {/* breadcrumb */}
      <div className="pf-crumb">
        <button onClick={onBack} className="pf-crumb__back"><Icon name="arrow-left" size={16} sw={2.4} />{t('back')}</button>
        <span>/</span>
        <span>{lang==='th'?'รายชื่อพนักงาน':'Employees'}</span>
        <span>/</span>
        <strong>{emp.th}</strong>
      </div>
      <ProfileHeader emp={emp} lang={lang} t={t} />
      <div className="pf-wrap">
        <aside className="pf-aside">
          <div className="pf-mini">
            <ProfileAvatar emp={emp} size={64} style={{ margin:'0 auto 14px' }} />
            <div className="pf-mini__name">{emp.th}</div>
            <div className="pf-mini__sub">{lang==='th'?emp.posTh:emp.posEn}</div>
            <div className="pf-mini__tags">
              <span className="pf-tag pf-tag--pg">PG {emp.pg}</span>
              <span className="pf-tag pf-tag--bu">{emp.bu}</span>
            </div>
          </div>
          <nav className="pf-sidenav">
            {TAB_GROUPS_PF.map(tb=>(
              <button key={tb.id} className={`pf-sidenav__item ${tab===tb.id?'is-on':''}`} onClick={()=>setTab(tb.id)}>
                <Icon name={tb.icon} size={16} sw={tab===tb.id?2.4:1.8} />
                {tb.label}
              </button>
            ))}
          </nav>
        </aside>
        <main className="pf-main">
          <TabBar active={tab} setActive={setTab} />
          {content[tab] || <TabStub label={tab} />}
        </main>
      </div>
    </div>
  );
}

Object.assign(window, { ProfilePage });
