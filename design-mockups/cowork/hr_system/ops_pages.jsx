/* Synergy HR — OPERATIONS pages: OrgChart, Daily, DocGen, DocLib, TrainCatalog, Email */

/* ── Org Chart ── */
const ORG = {
  code:'CEO', name:'คุณ ทักษิณ วงศ์สุวรรณ', en:'Takshin Wongsuwan', title:'Chief Executive Officer', dept:'GROUP', bu:'GROUP',
  children:[
    { code:'SYN-018', name:'นาย สมชาย พัฒนกุล', title:'Finance Director', dept:'fin', bu:'GROUP', children:[] },
    { code:'SYN-001', name:'น.ส. เบญจวรรณ โชคคำจุน', title:'HR Manager', dept:'hr', bu:'GROUP', children:[
      { code:'SYN-053', name:'น.ส. พิมพ์ชนก ใจงาม', title:'Recruiter', dept:'hr', bu:'GROUP', children:[] },
    ]},
    { code:'SYN-009', name:'นาย ธนกฤต อินทรเดช', title:'Head of Engineering', dept:'eng', bu:'SYNTECH', children:[
      { code:'SYN-014', name:'นาย ปกรณ์ วงศ์สุวรรณ', title:'Senior Engineer', dept:'eng', bu:'SYNTECH', children:[] },
      { code:'SYN-031', name:'นาย กมล รัตนพงษ์', title:'Production Lead', dept:'prod', bu:'SYNTECH', children:[
        { code:'SYN-027', name:'นาย รุ่งโรจน์ แสนสุข', title:'Warehouse Officer', dept:'ops', bu:'SYNTECH', children:[] },
      ]},
    ]},
    { code:'SYN-037', name:'นาย วรเมธ สุขใจ', title:'Marketing Manager', dept:'mkt', bu:'SYNHUB', children:[
      { code:'SYN-040', name:'น.ส. ณัฐนิช พูลสวัสดิ์', title:'Digital Marketer', dept:'mkt', bu:'SYNHUB', children:[] },
    ]},
    { code:'SYN-045', name:'นาย จิรายุ มั่นคง', title:'Sales Manager', dept:'sales', bu:'KUSTO', children:[
      { code:'SYN-048', name:'น.ส. อรปรียา ทองดี', title:'Sales Executive', dept:'sales', bu:'KUSTO', children:[] },
    ]},
  ]
};
const BU_CLR2 = { SYNTECH:'#1C5239', SYNHUB:'#0E3A5E', KUSTO:'#2A2520', GROUP:'#3C6E91' };

function OrgNode({ node, depth=0 }) {
  const [open, setOpen] = React.useState(true);
  const hasChildren = node.children && node.children.length > 0;
  const av = node.name.replace(/นาย |น\.ส\. |นาง /,'').slice(0,2);
  return (
    <div className="org-node">
      <div className={`org-card ${depth===0?'org-card--root':''}`} style={{ '--oc':BU_CLR2[node.bu]||'#2E7D52' }}>
        <div className="org-card__av" style={{ background:BU_CLR2[node.bu]||'#2E7D52' }}>{av}</div>
        <div className="org-card__txt">
          <strong>{node.name}</strong>
          <span>{node.title}</span>
          <div className="org-card__tags"><span className="org-card__code">{node.code}</span><span className="org-card__bu">{node.bu}</span></div>
        </div>
        {hasChildren && <button className="org-card__tog" onClick={()=>setOpen(!open)}><Icon name={open?'chevron-up':'chevron-down'} size={15} sw={2.4} /></button>}
      </div>
      {hasChildren && open && (
        <div className="org-children">
          {node.children.map(c=><OrgNode key={c.code} node={c} depth={depth+1} />)}
        </div>
      )}
    </div>
  );
}

function OrgChartPage({ t, lang }) {
  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Org Chart</h2>
          <p className="hr-pagehead__sub">ผังองค์กร SYNERGY GROUP · คลิกลูกศรเพื่อยุบ-ขยายสาขา</p>
        </div>
        <div className="rp-headctrl">
          <Btn variant="ghost" size="sm" icon="printer">Print</Btn>
          <Btn variant="ghost" size="sm" icon="file-down">Export PDF</Btn>
        </div>
      </div>
      <div className="org-wrap"><OrgNode node={ORG} /></div>
    </div>
  );
}

/* ── Daily Status ── */
const DAILY = EMPLOYEES.map((e,i)=>{
  const statuses = ['present','present','present','present','leave','present','wfh','present','present','present','present','present','present','present'];
  const times = ['08:02','08:15','08:08','—','—','08:30','08:45','08:12','08:00','08:18','08:05','07:58','09:12','08:22'];
  return { ...e, daily: statuses[i]||'present', checkIn: times[i]||'08:15' };
});
const DAILY_CLR = { present:'var(--hr-green)', leave:'var(--hr-blue)', wfh:'var(--hr-gold)', absent:'var(--hr-red)' };
const DAILY_LBL = { present:'Present', leave:'On leave', wfh:'WFH', absent:'Absent' };

function DailyPage({ t, lang }) {
  const today = new Date('2026-06-02');
  const summary = { present:11, leave:1, wfh:1, absent:0, total:14 };
  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Daily Status</h2>
          <p className="hr-pagehead__sub">สถานะรายวัน · วันจันทร์ที่ 2 มิถุนายน 2569</p>
        </div>
        <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
      </div>

      <div className="rp-stats">
        {[['user-check','Present',summary.present,'var(--hr-green)'],['umbrella-off','On Leave',summary.leave,'var(--hr-blue)'],['home','WFH',summary.wfh,'var(--hr-gold)'],['user-x','Absent',summary.absent,'var(--hr-red)'],['users','Total',summary.total,'var(--hr-sage)']].map(([ic,lbl,val,clr])=>(
          <div key={lbl} className="rp-stat">
            <div className="rp-stat__top"><span className="rp-stat__ico" style={{ background:clr+'22', color:clr }}><Icon name={ic} size={18} sw={2} /></span></div>
            <div className="rp-stat__val" style={{ color:clr }}>{val}</div>
            <div className="rp-stat__label">{lbl}</div>
          </div>
        ))}
      </div>

      <RCard title="Attendance today">
        <table style={{ width:'100%', borderCollapse:'collapse' }}>
          <thead>
            <tr>{['Employee','Department','Position','Status','Check-in','Grade'].map(h=><th key={h} className="rp-th">{h}</th>)}</tr>
          </thead>
          <tbody>
            {DAILY.map(e=>(
              <tr key={e.code} className="rp-tr">
                <td className="rp-td">
                  <div className="hr-empcell">
                    <span className="hr-av" style={{ width:34, height:34, background:BU_CLR2[e.bu], fontSize:13 }}>{e.av}</span>
                    <div className="hr-empcell__txt"><strong>{e.th}</strong><span className="hr-mono">{e.code}</span></div>
                  </div>
                </td>
                <td className="rp-td">{DEPTS[e.dept][lang]}</td>
                <td className="rp-td">{lang==='th'?e.posTh:e.posEn}</td>
                <td className="rp-td"><span className="daily-badge" style={{ color:DAILY_CLR[e.daily], background:DAILY_CLR[e.daily]+'1A' }}><span style={{ width:7, height:7, borderRadius:'50%', background:DAILY_CLR[e.daily], display:'inline-block', marginRight:5 }} />{DAILY_LBL[e.daily]}</span></td>
                <td className="rp-td hr-mono">{e.checkIn}</td>
                <td className="rp-td"><span className="hr-pg">PG {e.pg}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </RCard>
    </div>
  );
}

/* ── Document Generator ── */
const FORMS = [
  { id:'salary', icon:'trending-up', emoji:'📈', name:'Salary Increase Letter', nameT:'จดหมายปรับเงินเดือน', color:'#2E7D52', bg:'#E9F0EB' },
  { id:'bonus',  icon:'banknote',    emoji:'💰', name:'Bonus Letter',           nameT:'จดหมายโบนัส',       color:'#A6884A', bg:'#F1EAD9' },
  { id:'travel', icon:'plane',       emoji:'✈️', name:'ขออนุมัติปฏิบัติงานนอกพื้นที่', nameT:'Out-of-area Work Request', color:'#3C6E91', bg:'#DCE9F1' },
  { id:'fm06',   icon:'clipboard',   emoji:'📋', name:'FM 06 — แบบประเมินทดลองงาน (PG 5+)', nameT:'Probation Eval (PG 5+)', color:'#6A1B9A', bg:'#EDE0F5' },
  { id:'fm07',   icon:'clipboard',   emoji:'📋', name:'FM 07 — แบบประเมินทดลองงาน (PG 1–4)', nameT:'Probation Eval (PG 1-4)', color:'#6A1B9A', bg:'#EDE0F5' },
  { id:'fm12',   icon:'users',       emoji:'👥', name:'FM 12 — ใบขอกำลังคน', nameT:'Manpower Request Form', color:'#C62828', bg:'#FDEAEA' },
  { id:'fm17',   icon:'alert-triangle', emoji:'⚠️', name:'FM 17 — หนังสือลงโทษทางวินัย', nameT:'Disciplinary Letter', color:'#B53D2F', bg:'#FCE6DD' },
  { id:'fm19',   icon:'graduation-cap', emoji:'🎓', name:'FM 19 — แบบฟอร์มปฐมนิเทศ', nameT:'Onboarding Form', color:'#1C5239', bg:'#E9F0EB' },
];

function DocGenPage({ t, lang }) {
  const [sel, setSel] = React.useState(null);
  const [empSel, setEmpSel] = React.useState('');
  const [generated, setGenerated] = React.useState(false);

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Document Generator</h2>
          <p className="hr-pagehead__sub">สร้างเอกสาร HR · {FORMS.length} templates พร้อม letterhead 3 บริษัท</p>
        </div>
      </div>
      <div className="dg-wrap">
        <div className="dg-templates">
          <div className="rp-card__head" style={{ marginBottom:14 }}>
            <h3 className="rp-card__title">เลือก Template</h3>
          </div>
          <div className="dg-grid">
            {FORMS.map(f=>(
              <button key={f.id} className={`dg-card ${sel===f.id?'is-sel':''}`} style={{ '--dc':f.color, '--db':f.bg }} onClick={()=>{ setSel(f.id); setGenerated(false); }}>
                <span className="dg-card__emoji">{f.emoji}</span>
                <strong className="dg-card__name">{f.name}</strong>
                <span className="dg-card__sub">{f.nameT}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="dg-panel rp-card">
          {!sel ? (
            <div className="dg-empty"><Icon name="file-plus-2" size={40} color="var(--hr-subtle)" sw={1.2} /><p>เลือก template จากด้านซ้าย</p></div>
          ) : !generated ? (
            <>
              <div className="rp-card__head"><h3 className="rp-card__title">{FORMS.find(f=>f.id===sel)?.name}</h3></div>
              <div className="dg-form">
                <label>พนักงาน<select value={empSel} onChange={e=>setEmpSel(e.target.value)}>
                  <option value="">— เลือกพนักงาน —</option>
                  {EMPLOYEES.map(e=><option key={e.code} value={e.code}>{e.th} ({e.code})</option>)}
                </select></label>
                <label>Business Unit<select>
                  <option>SYNERGY GROUP</option><option>SYNTECH</option><option>SYNHUB</option><option>KUSTO & CO</option>
                </select></label>
                <label>วันที่เอกสาร<input type="date" defaultValue="2026-06-02" /></label>
                {(sel==='salary'||sel==='bonus') && <label>จำนวนเงิน (฿)<input type="number" placeholder="0.00" /></label>}
                <Btn variant="primary" size="md" icon="file-text" onClick={()=>setGenerated(true)}>Generate document</Btn>
              </div>
            </>
          ) : (
            <div className="dg-preview">
              <div className="dg-preview__head"><div className="dg-preview__logo" style={{ background:BU_CLR2.GROUP }}>S</div><div><strong>SYNERGY GROUP</strong><br/><span>128 Sukhumvit Soi 33, Bangkok</span></div></div>
              <div className="dg-preview__title">{FORMS.find(f=>f.id===sel)?.name}</div>
              <div className="dg-preview__body">
                <p>เรียน {EMPLOYEES.find(e=>e.code===empSel)?.th || 'พนักงาน'}</p>
                <p>เรื่อง {FORMS.find(f=>f.id===sel)?.name}</p>
                <p>บริษัทขอแจ้งให้ทราบว่า ตามมติที่ประชุมคณะกรรมการบริหาร วันที่ 2 มิถุนายน 2569 บริษัทได้พิจารณา...</p>
                <p style={{ marginTop:48 }}>ลงชื่อ ________________________________</p>
                <p>( นางสาวเบญจวรรณ โชคคำจุน )<br/>ผู้จัดการฝ่ายทรัพยากรบุคคล</p>
              </div>
              <div className="dg-preview__foot">
                <Btn variant="ghost" size="sm" icon="pencil" onClick={()=>setGenerated(false)}>Edit</Btn>
                <Btn variant="primary" size="sm" icon="printer">Print / PDF</Btn>
                <Btn variant="secondary" size="sm" icon="download">Download</Btn>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Document Library ── */
const DOC_CATS = [
  { id:'manual',    label:'Quality Manual',       color:'#1C5239', count:2  },
  { id:'procedure', label:'Procedure (QP)',         color:'#2563EB', count:14 },
  { id:'wi',        label:'Work Instruction (WI)', color:'#7C3AED', count:28 },
  { id:'form',      label:'Form (FM)',              color:'#B45309', count:19 },
  { id:'record',    label:'Record (FR)',            color:'#0F766E', count:11 },
  { id:'policy',    label:'Policy',                color:'#991B1B', count:5  },
  { id:'external',  label:'External Standard',     color:'#6B7280', count:8  },
  { id:'other',     label:'Other',                 color:'#71717a', count:3  },
];
const SAMPLE_DOCS = [
  { name:'QM-001 Quality Manual Rev.4',        cat:'manual',    dept:'QA', size:'1.2 MB',  date:'2026-03-15', ext:'pdf' },
  { name:'QP-001 Document Control Procedure',  cat:'procedure', dept:'QA', size:'245 KB',  date:'2026-04-01', ext:'pdf' },
  { name:'QP-012 Corrective Action (8D)',       cat:'procedure', dept:'QA', size:'198 KB',  date:'2026-02-20', ext:'pdf' },
  { name:'WI-034 PCB Assembly Inspection',      cat:'wi',        dept:'Engineering', size:'3.1 MB', date:'2026-05-10', ext:'pdf' },
  { name:'FM-06 Probation Eval (PG5+)',         cat:'form',      dept:'HR', size:'82 KB',   date:'2026-01-08', ext:'docx' },
  { name:'FM-12 Manpower Request',              cat:'form',      dept:'HR', size:'64 KB',   date:'2025-12-01', ext:'docx' },
  { name:'Policy — PDPA & Data Privacy',        cat:'policy',    dept:'HR', size:'310 KB',  date:'2026-03-01', ext:'pdf' },
  { name:'ISO 9001:2015 Standard',              cat:'external',  dept:'QA', size:'4.2 MB',  date:'2023-10-01', ext:'pdf' },
];
const EXT_ICON = { pdf:'📕', docx:'📘', xlsx:'📗', pptx:'📙' };

function DocLibPage({ t, lang }) {
  const [catFilter, setCatFilter] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const filtered = SAMPLE_DOCS.filter(d=>(catFilter==='all'||d.cat===catFilter)&&(!search||d.name.toLowerCase().includes(search.toLowerCase())));
  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Document Library</h2>
          <p className="hr-pagehead__sub">คลังเอกสาร ISO / Policy / Procedure · {DOC_CATS.reduce((s,c)=>s+c.count,0)} files</p>
        </div>
        <div className="rp-headctrl">
          <Btn variant="primary" size="sm" icon="upload">Upload file</Btn>
        </div>
      </div>
      <div className="dl-wrap">
        <div className="dl-cats">
          <button className={`dl-cat ${catFilter==='all'?'is-on':''}`} onClick={()=>setCatFilter('all')}>
            <Icon name="folder" size={16} /> All files <span>{DOC_CATS.reduce((s,c)=>s+c.count,0)}</span>
          </button>
          {DOC_CATS.map(c=>(
            <button key={c.id} className={`dl-cat ${catFilter===c.id?'is-on':''}`} onClick={()=>setCatFilter(c.id)} style={{ '--dc':c.color }}>
              <Icon name="folder" size={16} color={catFilter===c.id?c.color:'var(--hr-muted)'} />
              {c.label} <span>{c.count}</span>
            </button>
          ))}
        </div>
        <div className="dl-main">
          <div className="dl-toolbar">
            <div className="hr-tb__search" style={{ maxWidth:300 }}>
              <Icon name="search" size={16} color="var(--hr-muted)" />
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search documents…" />
            </div>
          </div>
          <div className="dl-list">
            {filtered.map(d=>{
              const cat = DOC_CATS.find(c=>c.id===d.cat);
              return (
                <div className="dl-row" key={d.name}>
                  <span className="dl-row__icon">{EXT_ICON[d.ext]||'📄'}</span>
                  <div className="dl-row__body"><strong>{d.name}</strong><span>{cat?.label} · {d.dept} · {d.date}</span></div>
                  <span className="dl-row__size hr-muted">{d.size}</span>
                  <button className="dl-row__dl"><Icon name="download" size={16} /></button>
                </div>
              );
            })}
            {filtered.length===0 && <div className="hr-empty" style={{padding:'30px 0'}}><Icon name="folder-x" size={28} color="var(--hr-muted)" /><p>No documents found</p></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Training Catalog (employee view) ── */
function TrainCatalogPage({ t, lang }) {
  const [search, setSearch] = React.useState('');
  const [type, setType] = React.useState('all');
  const [enrolled2, setEnrolled2] = React.useState({});
  const [toast, setToast] = React.useState('');
  const flash2 = msg => { setToast(msg); setTimeout(()=>setToast(''),2000); };
  const rows = CATALOG.filter(c=>
    (type==='all'||c.type===type)&&
    (!search||c.name.toLowerCase().includes(search.toLowerCase())||c.desc.includes(search))
  );
  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Training Catalog</h2>
          <p className="hr-pagehead__sub">แคตตาล็อกหลักสูตรอบรม · เลือกและลงทะเบียนได้โดยตรง</p>
        </div>
      </div>
      <div className="tc-types">
        {['all',...Object.keys(TYPE_META)].map(k=>(
          <button key={k} className={`tc-typebtn ${type===k?'is-on':''}`} style={type===k&&k!=='all'?{background:TYPE_META[k]?.bg,color:TYPE_META[k]?.color}:{}} onClick={()=>setType(k)}>
            {k==='all'?'All courses':TYPE_META[k].label} <span className="tc-typebtn__ct">{k==='all'?CATALOG.length:CATALOG.filter(c=>c.type===k).length}</span>
          </button>
        ))}
        <div className="hr-tb__search" style={{ maxWidth:260, marginLeft:'auto' }}>
          <Icon name="search" size={16} color="var(--hr-muted)" />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" />
        </div>
      </div>
      <div className="tc-cards">
        {rows.map(c=>(
          <div className="tc-ccard" key={c.code}>
            <div className="tc-ccard__top">
              <TypeBadge type={c.type} />
              <span className="tc-ccard__hrs"><Icon name="clock" size={13} sw={2} />{c.hours}h</span>
            </div>
            <strong className="tc-ccard__name">{c.name}</strong>
            <p className="tc-ccard__desc">{c.desc}</p>
            <div className="tc-ccard__foot">
              <span className="tc-ccard__fmt"><Icon name={FORMAT_ICON[c.format]||'book-open'} size={14} sw={1.8} />{c.format}</span>
              <button className={`tc-enroll ${enrolled2[c.code]?'is-done':''}`} onClick={()=>{ if(!enrolled2[c.code]){setEnrolled2(s=>({...s,[c.code]:true}));flash2('Enrolled: '+c.name.slice(0,20)+'…')} }}>
                {enrolled2[c.code]?'Enrolled ✓':'Enroll'}
              </button>
            </div>
          </div>
        ))}
      </div>
      {toast && <div className="hr-toast"><Icon name="check-circle" size={17} color="#fff" />{toast}</div>}
    </div>
  );
}

/* ── Email Composer ── */
const EMAIL_TEMPLATES = [
  { id:'welcome', icon:'party-popper', name:'Welcome Email', nameT:'อีเมลต้อนรับพนักงานใหม่', subject:'ยินดีต้อนรับสู่ SYNERGY GROUP!', body:'เรียน คุณ [ชื่อพนักงาน]\n\nในนามของบริษัท SYNERGY GROUP ขอต้อนรับคุณเข้าสู่ครอบครัวของเรา!\n\nวันเริ่มงานของคุณคือ [วันที่] เวลา 08:30 น. กรุณามาที่ชั้น 5 ฝ่าย HR เพื่อรับการปฐมนิเทศ\n\nติดต่อสอบถามเพิ่มเติม: hr@synergy.co.th\n\nด้วยความยินดี\nฝ่ายทรัพยากรบุคคล' },
  { id:'confirm_train', icon:'graduation-cap', name:'Training Confirmation', nameT:'ยืนยันการลงทะเบียนอบรม', subject:'ยืนยันการลงทะเบียน [ชื่อหลักสูตร]', body:'เรียน คุณ [ชื่อพนักงาน]\n\nขอยืนยันการลงทะเบียนอบรม [ชื่อหลักสูตร]\nวันที่: [วันที่]\nสถานที่: [ที่อยู่]\nวิทยากร: [ชื่อวิทยากร]\n\nกรุณาตอบรับการเข้าร่วมภายใน 3 วัน' },
  { id:'probation', icon:'calendar-check', name:'Probation Notice', nameT:'แจ้งผลการทดลองงาน', subject:'แจ้งผลการประเมินทดลองงาน', body:'เรียน คุณ [ชื่อพนักงาน]\n\nบริษัทขอแจ้งผลการประเมินทดลองงาน 120 วัน\nผลการประเมิน: [ผ่าน/ไม่ผ่าน]\n\nรายละเอียดเพิ่มเติมจะแนบในเอกสาร FM-06' },
  { id:'kpi_reminder', icon:'target', name:'KPI Submission Reminder', nameT:'เตือน KPI ประจำไตรมาส', subject:'⏰ กรุณาส่ง KPI ภายใน [วันที่]', body:'เรียน คุณ [ชื่อหัวหน้า/พนักงาน]\n\nขอแจ้งเตือนกำหนดส่ง KPI ไตรมาส [Q]\nDeadline: [วันที่] 17:00 น.\n\nกรุณาเข้าระบบ HR เพื่อบันทึกผลการดำเนินงาน' },
  { id:'birthday', icon:'cake', name:'Birthday Greeting', nameT:'อวยพรวันเกิด', subject:'🎂 Happy Birthday คุณ [ชื่อ]!', body:'Happy Birthday คุณ [ชื่อ]!\n\nขอให้มีสุขภาพดี มีความสุข และประสบความสำเร็จในทุกด้าน\n\nจาก ทีม SYNERGY GROUP 🎉' },
];

function EmailPage({ t, lang }) {
  const [sel, setSel] = React.useState(null);
  const [to, setTo] = React.useState('');
  const [body, setBody] = React.useState('');
  const [sent, setSent] = React.useState(false);

  const pick = (tmpl) => { setSel(tmpl.id); setBody(tmpl.body); setSent(false); };

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Email Composer</h2>
          <p className="hr-pagehead__sub">เขียนและส่งอีเมล HR จาก template สำเร็จรูป</p>
        </div>
      </div>
      <div className="em-wrap">
        <div className="em-side">
          <div className="em-side__head">Templates</div>
          {EMAIL_TEMPLATES.map(tmpl=>(
            <button key={tmpl.id} className={`em-tmpl ${sel===tmpl.id?'is-on':''}`} onClick={()=>pick(tmpl)}>
              <Icon name={tmpl.icon} size={17} sw={1.8} color={sel===tmpl.id?'var(--hr-green)':'var(--hr-muted)'} />
              <div><strong>{tmpl.name}</strong><span>{tmpl.nameT}</span></div>
            </button>
          ))}
        </div>
        <div className="em-main rp-card">
          {!sel ? (
            <div className="dg-empty"><Icon name="mail" size={40} color="var(--hr-subtle)" sw={1.2} /><p>เลือก template จากด้านซ้าย</p></div>
          ) : sent ? (
            <div className="em-sent"><Icon name="check-circle" size={48} color="var(--hr-green)" sw={1.5} /><h3>ส่งอีเมลเรียบร้อยแล้ว</h3><p>ส่งถึง: {to||'(recipient)'}</p><Btn variant="outline" size="md" onClick={()=>setSent(false)}>Compose another</Btn></div>
          ) : (
            <>
              <div className="rp-card__head"><h3 className="rp-card__title">{EMAIL_TEMPLATES.find(x=>x.id===sel)?.name}</h3></div>
              <div className="em-form">
                <label>To<select value={to} onChange={e=>setTo(e.target.value)}>
                  <option value="">— เลือกผู้รับ —</option>
                  {EMPLOYEES.map(e=><option key={e.code} value={e.email}>{e.th} — {e.email}</option>)}
                </select></label>
                <label>Subject<input defaultValue={EMAIL_TEMPLATES.find(x=>x.id===sel)?.subject} /></label>
                <label>Body<textarea rows={10} value={body} onChange={e=>setBody(e.target.value)} /></label>
                <div className="em-foot">
                  <Btn variant="ghost" size="md" icon="paperclip">Attach</Btn>
                  <Btn variant="primary" size="md" icon="send" onClick={()=>setSent(true)}>Send email</Btn>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { OrgChartPage, DailyPage, DocGenPage, DocLibPage, TrainCatalogPage, EmailPage });
