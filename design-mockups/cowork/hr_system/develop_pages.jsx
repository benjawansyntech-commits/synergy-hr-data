/* Synergy HR — DEVELOP pages: Training Center + Career Framework */

/* ── Training Center ── */
const CATALOG = [
  { code:'MAN-001', name:'Company Orientation',           type:'mandatory',  format:'Classroom', hours:8,  family:'ALL', desc:'ปฐมนิเทศพนักงานใหม่' },
  { code:'MAN-002', name:'POSSIBLE Culture Workshop',     type:'mandatory',  format:'Workshop',  hours:6,  family:'ALL', desc:'วัฒนธรรมองค์กร POSSIBLE 10 ข้อ' },
  { code:'MAN-003', name:'Safety in Workplace',           type:'mandatory',  format:'Classroom', hours:4,  family:'ALL', desc:'ความปลอดภัยในการทำงาน' },
  { code:'MAN-004', name:'จรรยาบรรณและจริยธรรม',            type:'mandatory',  format:'Online',    hours:2,  family:'ALL', desc:'จริยธรรมทางธุรกิจ' },
  { code:'MAN-005', name:'ISO 9001 Awareness',            type:'mandatory',  format:'Classroom', hours:4,  family:'eng_rd', desc:'ตื่นรู้มาตรฐาน ISO 9001' },
  { code:'MAN-006', name:'PDPA Compliance',               type:'mandatory',  format:'Online',    hours:2,  family:'ALL', desc:'พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล' },
  { code:'MAN-007', name:'Cybersecurity Basics',          type:'mandatory',  format:'Online',    hours:3,  family:'ALL', desc:'พื้นฐานความปลอดภัยทางไซเบอร์' },
  { code:'MAN-008', name:'Anti-Bribery & Compliance',     type:'mandatory',  format:'Online',    hours:2,  family:'ALL', desc:'ต่อต้านการให้สินบน' },
  { code:'ENG-101', name:'Engineering Design Fundamentals',type:'role_based', format:'Classroom', hours:16, family:'eng_rd', desc:'หลักการออกแบบทางวิศวกรรม' },
  { code:'ENG-201', name:'Product Development Lifecycle', type:'role_based', format:'Workshop',  hours:24, family:'eng_rd', desc:'วงจรการพัฒนาผลิตภัณฑ์' },
  { code:'QA-101',  name:'Statistical Process Control',   type:'role_based', format:'Classroom', hours:16, family:'pd_qa', desc:'ควบคุมคุณภาพด้วยสถิติ' },
  { code:'QA-201',  name:'Root Cause Analysis (8D,5-Why)',type:'role_based', format:'Workshop',  hours:8,  family:'pd_qa', desc:'การวิเคราะห์สาเหตุ' },
  { code:'QA-202',  name:'Lean & Kaizen Practitioner',    type:'role_based', format:'Workshop',  hours:16, family:'sc_ops', desc:'Lean Manufacturing + Kaizen' },
  { code:'SAL-201', name:'Negotiation Skills',            type:'role_based', format:'Workshop',  hours:16, family:'sales_bd', desc:'เทคนิคการเจรจา' },
  { code:'MKT-201', name:'Digital Marketing Masterclass', type:'role_based', format:'Online',    hours:20, family:'mkt', desc:'การตลาดดิจิทัล SEO/SEM' },
  { code:'HR-101',  name:'Thai Labor Law',                type:'role_based', format:'Classroom', hours:8,  family:'hr', desc:'กฎหมายแรงงานไทย' },
  { code:'HR-201',  name:'Performance Management System', type:'role_based', format:'Workshop',  hours:16, family:'hr', desc:'การประเมินผลและพัฒนา' },
  { code:'FA-101',  name:'Thai Tax & BOI Compliance',     type:'role_based', format:'Classroom', hours:8,  family:'fa', desc:'ภาษีและสิทธิประโยชน์ BOI' },
  { code:'PMO-301', name:'Project Management (PMP)',      type:'role_based', format:'Classroom', hours:35, family:'pmo', desc:'PMP / PMBOK Guide' },
  { code:'LEAD-101',name:'First-time Manager Training',   type:'development',format:'Workshop',  hours:24, family:'ALL', desc:'สำหรับหัวหน้าใหม่' },
  { code:'LEAD-201',name:'Coaching for Performance',      type:'development',format:'Workshop',  hours:16, family:'ALL', desc:'โค้ชเพื่อพัฒนาผลงาน' },
  { code:'LEAD-301',name:'Strategic Thinking & Planning', type:'development',format:'Workshop',  hours:16, family:'ALL', desc:'การคิดและวางแผนเชิงกลยุทธ์' },
  { code:'LEAD-401',name:'Change Management for Leaders', type:'development',format:'Workshop',  hours:12, family:'ALL', desc:'นำการเปลี่ยนแปลง' },
  { code:'LEAD-501',name:'Executive Leadership Program',  type:'development',format:'Workshop',  hours:40, family:'ALL', desc:'ผู้บริหารระดับสูง' },
  { code:'ELE-101', name:'Business English Communication',type:'elective',   format:'Online',    hours:30, family:'ALL', desc:'ภาษาอังกฤษเพื่อธุรกิจ' },
  { code:'ELE-201', name:'Advanced Excel',                type:'elective',   format:'Online',    hours:12, family:'ALL', desc:'Excel ขั้นสูง' },
  { code:'ELE-301', name:'AI Tools for Productivity',     type:'elective',   format:'Workshop',  hours:8,  family:'ALL', desc:'ใช้ AI เพิ่ม productivity' },
];

const TYPE_META = {
  mandatory:   { label:'Mandatory',   color:'#B53D2F', bg:'#FCE6DD' },
  role_based:  { label:'Role-based',  color:'#C78116', bg:'#FDF4D4' },
  development: { label:'Development', color:'#2E7D52', bg:'#E9F0EB' },
  elective:    { label:'Elective',    color:'#3C6E91', bg:'#DCE9F1' },
};

const FORMAT_ICON = { Classroom:'building-2', Workshop:'users', Online:'monitor' };

function TypeBadge({ type }) {
  const m = TYPE_META[type] || { label:type, color:'#6B7280', bg:'#F3F4F6' };
  return <span className="tc-badge" style={{ color:m.color, background:m.bg }}>{m.label}</span>;
}

function TrainingCenterPage({ t, lang }) {
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState('all');
  const [formatFilter, setFormatFilter] = React.useState('all');
  const [enrolled, setEnrolled] = React.useState({});
  const [toast, setToast] = React.useState('');

  const flash = msg => { setToast(msg); setTimeout(()=>setToast(''),2000); };
  const enroll = code => {
    setEnrolled(s=>({...s,[code]:true}));
    flash(lang==='th'?'ลงทะเบียนสำเร็จ':'Enrolled successfully');
  };

  const filtered = CATALOG.filter(c => {
    if (typeFilter !== 'all' && c.type !== typeFilter) return false;
    if (formatFilter !== 'all' && c.format !== formatFilter) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.code.toLowerCase().includes(search.toLowerCase()) && !c.desc.includes(search)) return false;
    return true;
  });

  const totalHrs = CATALOG.reduce((s,c)=>s+c.hours,0);
  const mandCount = CATALOG.filter(c=>c.type==='mandatory').length;

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Training Center</h2>
          <p className="hr-pagehead__sub">จัดการการอบรมและพัฒนาบุคลากร · {CATALOG.length} courses · {totalHrs}h total</p>
        </div>
        <div className="rp-headctrl">
          <Btn variant="primary" size="sm" icon="plus">Add course</Btn>
          <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
        </div>
      </div>

      <div className="rp-stats">
        <StatTile t={t} icon="library" label="Total courses" value={String(CATALOG.length)} delta={null} spark={[22,23,24,25,26,27]} />
        <StatTile t={t} icon="shield-check" label="Mandatory" value={String(mandCount)} delta={null} spark={[6,6,7,7,8,8]} sparkColor="var(--hr-red)" />
        <StatTile t={t} icon="clock" label="Total training hours" value={totalHrs+'h'} delta={null} spark={[280,295,310,325,340,totalHrs]} />
        <StatTile t={t} icon="users" label="Active learners" value="42" delta={12.5} spark={[30,33,36,38,40,42]} />
        <StatTile t={t} icon="percent" label="Mandatory compliance" value="94%" delta={2.1} spark={[85,87,89,91,92,94]} />
      </div>

      <RCard title="Course catalog" right={
        <div className="tc-toolbar">
          <div className="hr-tb__search" style={{maxWidth:240}}>
            <Icon name="search" size={16} color="var(--hr-muted)" />
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder={lang==='th'?'ค้นหาหลักสูตร…':'Search courses…'} />
          </div>
          <select className="hr-select" value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>
            <option value="all">All types</option>
            {Object.keys(TYPE_META).map(k=><option key={k} value={k}>{TYPE_META[k].label}</option>)}
          </select>
          <select className="hr-select" value={formatFilter} onChange={e=>setFormatFilter(e.target.value)}>
            <option value="all">All formats</option>
            <option value="Classroom">Classroom</option>
            <option value="Workshop">Workshop</option>
            <option value="Online">Online</option>
          </select>
        </div>
      }>
        <div className="tc-count">{lang==='th'?'แสดง':'Showing'} {filtered.length} {lang==='th'?'หลักสูตร':'courses'}</div>
        <div className="tc-list">
          {filtered.map(c=>(
            <div className="tc-row" key={c.code}>
              <div className="tc-row__ico"><Icon name={FORMAT_ICON[c.format]||'book-open'} size={18} color="var(--hr-green)" sw={1.8} /></div>
              <div className="tc-row__body">
                <div className="tc-row__top">
                  <span className="tc-row__code">{c.code}</span>
                  <strong className="tc-row__name">{c.name}</strong>
                  <TypeBadge type={c.type} />
                </div>
                <div className="tc-row__sub">{c.desc} · {c.format} · {c.hours}h</div>
              </div>
              <button
                className={`tc-enroll ${enrolled[c.code]?'is-done':''}`}
                onClick={()=>!enrolled[c.code]&&enroll(c.code)}>
                {enrolled[c.code]?<><Icon name="check" size={15} sw={2.4} />Enrolled</>:<>Enroll</>}
              </button>
            </div>
          ))}
          {filtered.length===0 && <div className="hr-empty" style={{padding:'32px 0'}}><Icon name="search-x" size={28} color="var(--hr-muted)" /><p>{lang==='th'?'ไม่พบหลักสูตร':'No courses found'}</p></div>}
        </div>
      </RCard>
      {toast && <div className="hr-toast"><Icon name="check-circle" size={17} color="#fff" />{toast}</div>}
    </div>
  );
}

/* ── Career Framework ── */
const PG_DATA = [
  { code:'PG 1', title:'Operator / Technician', exp:'0–3 ปี', edu:'ต่ำกว่าป.ตรี', track:'Officer', color:'#9AA59E' },
  { code:'PG 2', title:'Operator / Technician', exp:'3+ ปี',   edu:'ต่ำกว่าป.ตรี', track:'Officer', color:'#7E9A87' },
  { code:'PG 3', title:'Officer',               exp:'0–3 ปี',  edu:'อนุปริญญา/ป.ตรี', track:'Officer', color:'#6E9B7A' },
  { code:'PG 4', title:'Officer',               exp:'3+ ปี',   edu:'ป.ตรี+', track:'Officer', color:'#57A98A' },
  { code:'PG 5', title:'Senior Officer',         exp:'5+ ปี',   edu:'ป.ตรี+', track:'🌟 Leadership Start', color:'#3E9472' },
  { code:'PG 6', title:'Asst. Manager',          exp:'7+ ปี',   edu:'—', track:'Management', color:'#2E7D52' },
  { code:'PG 7', title:'Manager',                exp:'10+ ปี',  edu:'—', track:'Management', color:'#1C6843' },
  { code:'PG 8', title:'Senior Manager',         exp:'12+ ปี',  edu:'—', track:'Senior Mgmt', color:'#1C5239' },
  { code:'PG 9', title:'Director / VP',          exp:'—', edu:'—', track:'Executive', color:'#0F3D2A' },
];
const JOB_FAM = [
  { id:'eng_rd', name:'Engineering & R&D', icon:'cpu', color:'#1D6B35', count:16 },
  { id:'pd_qa',  name:'Product Dev & Quality', icon:'shield-check', color:'#7B3FA0', count:8 },
  { id:'sc_ops', name:'Supply Chain & Ops', icon:'package', color:'#0277BD', count:5 },
  { id:'mkt',    name:'Marketing & Brand', icon:'megaphone', color:'#E65100', count:6 },
  { id:'sales_bd',name:'Sales & BD', icon:'briefcase', color:'#C62828', count:8 },
  { id:'hr',     name:'HR & Admin', icon:'users', color:'#AD1457', count:4 },
  { id:'fa',     name:'Finance & Accounting', icon:'landmark', color:'#1565C0', count:5 },
  { id:'pmo',    name:'PMO', icon:'layout-dashboard', color:'#6A1B9A', count:3 },
  { id:'incub',  name:'Incubation & Innovation', icon:'rocket', color:'#00838F', count:3 },
];

function CareerPage({ t, lang }) {
  const [selFam, setSelFam] = React.useState(null);
  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Career Framework</h2>
          <p className="hr-pagehead__sub">กรอบเส้นทางอาชีพ PG 1–9 · {JOB_FAM.length} job families · {JOB_FAM.reduce((s,f)=>s+f.count,0)} positions</p>
        </div>
      </div>

      <div className="rp-grid2">
        {/* PG ladder */}
        <RCard title="Grade ladder (PG 1–9)">
          <div className="cf-ladder">
            {[...PG_DATA].reverse().map((pg,i)=>(
              <div className="cf-rung" key={pg.code} style={{ '--clr': pg.color }}>
                <div className="cf-rung__code" style={{ background:pg.color }}>{pg.code}</div>
                <div className="cf-rung__body">
                  <div className="cf-rung__title">{pg.title}</div>
                  <div className="cf-rung__meta">{pg.exp} · {pg.track}</div>
                </div>
                <div className="cf-rung__bar"><div className="cf-rung__fill" style={{ width:(((i+1)/PG_DATA.length)*100)+'%', background:pg.color }} /></div>
              </div>
            ))}
          </div>
        </RCard>

        {/* Job families */}
        <RCard title="Job families" sub={selFam?JOB_FAM.find(f=>f.id===selFam)?.name:'เลือก family เพื่อดูรายละเอียด'}>
          <div className="cf-families">
            {JOB_FAM.map(f=>(
              <button key={f.id} className={`cf-fam ${selFam===f.id?'is-on':''}`} onClick={()=>setSelFam(selFam===f.id?null:f.id)} style={{ '--fc':f.color }}>
                <span className="cf-fam__ico"><Icon name={f.icon} size={18} color={selFam===f.id?'#fff':f.color} sw={1.8} /></span>
                <div className="cf-fam__txt">
                  <strong>{f.name}</strong>
                  <span>{f.count} positions</span>
                </div>
              </button>
            ))}
          </div>
          {selFam && (
            <div className="cf-famdetail">
              {(() => {
                const f = JOB_FAM.find(x=>x.id===selFam);
                const courses = CATALOG.filter(c=>c.family===selFam||c.family==='ALL').slice(0,5);
                return <>
                  <div className="cf-famdetail__head" style={{ color:f.color }}>Recommended training ({courses.length} courses)</div>
                  {courses.map(c=><div className="cf-famdetail__row" key={c.code}><TypeBadge type={c.type} /><span>{c.name}</span><span className="hr-muted">{c.hours}h</span></div>)}
                </>;
              })()}
            </div>
          )}
        </RCard>
      </div>

      <RCard title="Competency matrix — POSSIBLE Core Framework">
        <div className="cf-possible-grid">
          {['P','O','S','S','I','B','L','E','Y','C'].map((k,i)=>{
            const names = ['Possibility','Ownership','Successor','Sincere','Ideation','Be Better','Learner','Empathy','Yes we Can','Communication'];
            const colors = ['#2E7D52','#1565C0','#6A1B9A','#C62828','#E65100','#00838F','#33691E','#AD1457','#F57F17','#0277BD'];
            return (
              <div key={i} className="cf-pc">
                <div className="cf-pc__k" style={{ background:colors[i] }}>{k}</div>
                <div className="cf-pc__n">{names[i]}</div>
                <div className="cf-pc__req">Required PG 3+</div>
              </div>
            );
          })}
        </div>
      </RCard>
    </div>
  );
}

Object.assign(window, { TrainingCenterPage, CareerPage, TypeBadge });
