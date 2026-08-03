/* Synergy HR — REPORTS pages content: Comp, Strategic, Survey, Resignations */

/* ─── Comp & Welfare ─── */
function CompPage({ t, lang }) {
  const [period, setPeriod] = React.useState('month');
  const periods = [['month','periodMonth'],['q','periodQ'],['year','periodYear']];

  const salByPG = [
    { label:'PG 1-2', value:18500, color:'var(--hr-sage)' },
    { label:'PG 3-4', value:28200, color:'#7E9A87' },
    { label:'PG 5',   value:45000, color:'var(--hr-green)' },
    { label:'PG 6',   value:68000, color:'var(--hr-green)' },
    { label:'PG 7',   value:92000, color:'var(--hr-green-deep)' },
    { label:'PG 8+',  value:145000, color:'var(--hr-green-deep)' },
  ];
  const benefits = [
    { label:'ประกันสุขภาพ', value:42, color:'var(--hr-green)' },
    { label:'กองทุนสำรองเลี้ยงชีพ', value:28, color:'var(--hr-blue)' },
    { label:'โบนัส', value:18, color:'var(--hr-gold)' },
    { label:'อื่นๆ', value:12, color:'var(--hr-sage)' },
  ];
  const deptSal = [
    { label:'Engineering', value:62000, color:'var(--hr-green)' },
    { label:'Finance',     value:55000, color:'#2A7048' },
    { label:'IT',          value:58000, color:'#3E9472' },
    { label:'Marketing',   value:46000, color:'#57A98A' },
    { label:'Sales',       value:43000, color:'#70BCA0' },
    { label:'HR',          value:42000, color:'#86BBA3' },
    { label:'Operations',  value:32000, color:'#9CCBB6' },
  ];

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Comp &amp; Welfare</h2>
          <p className="hr-pagehead__sub">ภาพรวมค่าตอบแทนและสวัสดิการ · Compensation &amp; benefits overview</p>
        </div>
        <div className="rp-headctrl">
          <div className="rp-seg">
            {periods.map(([k,key]) => <button key={k} className={period===k?'is-on':''} onClick={()=>setPeriod(k)}>{t(key)}</button>)}
          </div>
          <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
        </div>
      </div>

      <div className="rp-stats">
        <StatTile t={t} icon="banknote" label="Total payroll / เดือน" value="฿4.21M" delta={1.2} spark={[3.9,3.95,4.0,4.1,4.15,4.21]} />
        <StatTile t={t} icon="calculator" label="Avg. salary" value="฿72,600" delta={3.1} spark={[68,69,70,71,72,72.6]} />
        <StatTile t={t} icon="trending-up" label="Salary increase YoY" value="5.8%" delta={0.3} sparkColor="var(--hr-blue)" spark={[4.2,4.5,4.8,5.0,5.5,5.8]} />
        <StatTile t={t} icon="shield" label="Benefits cost / เดือน" value="฿620K" delta={2.1} sparkColor="var(--hr-gold)" spark={[580,590,600,608,615,620]} />
        <StatTile t={t} icon="percent" label="Payroll / Revenue" value="18.4%" delta={-0.6} deltaGood={true} sparkColor="var(--hr-sage)" spark={[20,19.5,19,18.9,18.6,18.4]} />
      </div>

      <div className="rp-grid3">
        <RCard title="Salary distribution by PG" className="">
          <HBars items={salByPG.map(i=>({...i, value: Math.round(i.value/1000*10)/10}))} unit="K" />
        </RCard>
        <RCard title="Benefits breakdown">
          <div className="rp-donutrow">
            <Donut segments={benefits.map(b=>({...b}))} size={160} centerTop="฿620K" centerSub="benefits" />
            <Legend items={benefits} />
          </div>
        </RCard>
        <RCard title="Avg salary by department">
          <HBars items={deptSal.map(i=>({...i, value: Math.round(i.value/1000*10)/10}))} unit="K" />
        </RCard>
      </div>

      <RCard title="Payroll trend (6 months)" sub="Total payroll cost ฿M">
        <TrendChart data={[
          {m:'ม.ค.',head:3.92,join:0.08,leave:0.02},{m:'ก.พ.',head:3.97,join:0.05,leave:0.01},
          {m:'มี.ค.',head:4.02,join:0.06,leave:0.01},{m:'เม.ย.',head:4.10,join:0.09,leave:0.02},
          {m:'พ.ค.',head:4.15,join:0.06,leave:0.01},{m:'มิ.ย.',head:4.21,join:0.07,leave:0.01},
        ]} t={t} />
      </RCard>
    </div>
  );
}

/* ─── HR Strategic ─── */
function StrategicPage({ t, lang }) {
  const initiatives = [
    { name:'Succession Planning', progress:72, status:'on-track', owner:'HR Manager' },
    { name:'Competency Framework', progress:90, status:'near-done', owner:'HROD' },
    { name:'AI Adoption Program', progress:45, status:'on-track', owner:'IT + HR' },
    { name:'HRIS v2 Migration', progress:68, status:'at-risk', owner:'IT' },
    { name:'Employer Branding', progress:30, status:'on-track', owner:'HR + MKT' },
  ];
  const statusColor = { 'on-track':'var(--hr-green)', 'near-done':'var(--hr-blue)', 'at-risk':'var(--hr-red)' };
  const statusLabel = { 'on-track':'On track', 'near-done':'Near done', 'at-risk':'At risk' };

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">HR Strategic</h2>
          <p className="hr-pagehead__sub">กลยุทธ์ HR และตัวชี้วัดเชิงกลยุทธ์ · Strategic HR metrics &amp; planning</p>
        </div>
        <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
      </div>

      <div className="rp-stats">
        <StatTile t={t} icon="users" label="Headcount plan vs actual" value="97%" delta={2.1} spark={[90,92,93,95,96,97]} />
        <StatTile t={t} icon="arrow-up-right" label="Internal promotion rate" value="22%" delta={5.0} spark={[15,16,17,18,20,22]} />
        <StatTile t={t} icon="timer" label="Time to hire (avg days)" value="28d" delta={-4} deltaGood={true} sparkColor="var(--hr-gold)" spark={[38,36,34,32,30,28]} />
        <StatTile t={t} icon="receipt" label="Cost per hire" value="฿18.5K" delta={-2.1} deltaGood={true} sparkColor="var(--hr-blue)" spark={[22,21,20.5,20,19,18.5]} />
        <StatTile t={t} icon="star" label="Talent readiness index" value="74%" delta={8.0} spark={[60,63,66,68,71,74]} />
      </div>

      <div className="rp-grid2">
        <RCard title="Workforce plan vs actual (2026)">
          <TrendChart data={[
            {m:'Q1',head:55,join:3,leave:1},{m:'Q2',head:58,join:4,leave:1},
            {m:'Q3 (plan)',head:62,join:5,leave:1},{m:'Q4 (plan)',head:65,join:4,leave:1},
          ]} t={t} />
        </RCard>
        <RCard title="Strategic initiatives">
          <div className="rp-initiatives">
            {initiatives.map(ini => (
              <div className="rp-initiative" key={ini.name}>
                <div className="rp-initiative__top">
                  <span className="rp-initiative__name">{ini.name}</span>
                  <span className="rp-initiative__badge" style={{ color: statusColor[ini.status], background: statusColor[ini.status]+'22' }}>{statusLabel[ini.status]}</span>
                </div>
                <div className="rp-initiative__sub">{ini.owner}</div>
                <div className="rp-initiative__bar">
                  <div className="rp-hbar__track" style={{ flex:1 }}><div className="rp-hbar__fill" style={{ width:ini.progress+'%', background: statusColor[ini.status] }} /></div>
                  <span className="rp-initiative__pct">{ini.progress}%</span>
                </div>
              </div>
            ))}
          </div>
        </RCard>
      </div>

      <RCard title="Org health — talent tier distribution">
        <div className="rp-gauges">
          {[['High potential','15%','var(--hr-green)',15],['Strong performer','34%','var(--hr-blue)',34],['Core contributor','38%','var(--hr-sage)',38],['Needs support','13%','var(--hr-amber)',13]].map(([l,v,c,n])=>(
            <div key={l} className="rp-gauge-item">
              <Gauge value={n} size={140} color={c} />
              <div className="rp-gauge__l" style={{ color:c, fontWeight:600 }}>{v}</div>
              <div className="rp-gauge__s">{l}</div>
            </div>
          ))}
        </div>
      </RCard>
    </div>
  );
}

/* ─── Survey Analytics ─── */
function SurveyPage({ t, lang }) {
  const categories = [
    { label:'Management', score:78, color:'var(--hr-green)' },
    { label:'Work environment', score:82, color:'var(--hr-blue)' },
    { label:'Career growth', score:71, color:'var(--hr-gold)' },
    { label:'Culture & values', score:85, color:'#6A4B96' },
    { label:'Wellness & balance', score:74, color:'var(--hr-sage)' },
    { label:'Compensation', score:67, color:'var(--hr-red)' },
  ];
  const byBU = [
    { label:'SYNTECH', value:76, color:'var(--hr-green)' },
    { label:'SYNHUB', value:82, color:'var(--hr-blue)' },
    { label:'KUSTO', value:80, color:'#5B5B5B' },
    { label:'GROUP', value:78, color:'var(--hr-sage)' },
  ];

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Survey Analytics</h2>
          <p className="hr-pagehead__sub">วิเคราะห์ผลสำรวจความผูกพัน · Employee engagement survey results</p>
        </div>
        <div className="rp-headctrl">
          <span className="rp-chip">รอบล่าสุด: Q1/2026</span>
          <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
        </div>
      </div>

      <div className="rp-stats">
        <StatTile t={t} icon="heart-handshake" label="Engagement score" value="78%" delta={4.2} spark={[68,70,72,74,76,78]} />
        <StatTile t={t} icon="users" label="Participation rate" value="91%" delta={6.0} spark={[78,81,83,86,89,91]} sparkColor="var(--hr-blue)" />
        <StatTile t={t} icon="message-square" label="Responses" value="53" delta={null} spark={[42,44,46,48,51,53]} />
        <StatTile t={t} icon="thumbs-up" label="eNPS" value="+32" delta={8.0} spark={[18,21,24,26,29,32]} sparkColor="var(--hr-gold)" />
        <StatTile t={t} icon="alert-circle" label="Low satisfaction areas" value="1" delta={-1} deltaGood={true} sparkColor="var(--hr-red)" spark={[4,3,3,2,2,1]} />
      </div>

      <div className="rp-grid2">
        <RCard title="Engagement by category">
          <div className="rp-catbars">
            {categories.map(c=>(
              <div key={c.label} className="rp-catbar">
                <span className="rp-catbar__l">{c.label}</span>
                <div className="rp-hbar__track" style={{ flex:1 }}>
                  <div className="rp-hbar__fill" style={{ width:c.score+'%', background:c.color }} />
                </div>
                <span className="rp-catbar__v" style={{ color:c.score>=75?'var(--hr-green)':c.score>=65?'var(--hr-gold)':'var(--hr-red)' }}>{c.score}%</span>
              </div>
            ))}
          </div>
        </RCard>
        <RCard title="Engagement by Business Unit">
          <div className="rp-gauges">
            {byBU.map(b=>(
              <Gauge key={b.label} value={b.value} size={150} color={b.color} label={b.label} sub={b.value+'%'} />
            ))}
          </div>
        </RCard>
      </div>

      <RCard title="Engagement trend (12 months)" sub="Overall score % rolling">
        <TrendChart data={[
          {m:'ก.ค.25',head:68,join:2,leave:0},{m:'ส.ค.25',head:69,join:2,leave:0},
          {m:'ก.ย.25',head:71,join:2,leave:0},{m:'ต.ค.25',head:72,join:2,leave:0},
          {m:'พ.ย.25',head:74,join:3,leave:0},{m:'ธ.ค.25',head:76,join:2,leave:0},
        ]} t={t} />
      </RCard>
    </div>
  );
}

/* ─── Resignations ─── */
function ResignPage({ t, lang }) {
  const reasons = [
    { label:'Better opportunity', value:38, color:'var(--hr-blue)' },
    { label:'Career growth', value:24, color:'var(--hr-gold)' },
    { label:'Personal reasons', value:18, color:'var(--hr-sage)' },
    { label:'Relocation', value:11, color:'#6A4B96' },
    { label:'Other', value:9, color:'var(--hr-border2)' },
  ];
  const byDept = [
    { label:'Engineering', value:3, color:'var(--hr-red)' },
    { label:'Sales', value:2, color:'var(--hr-gold)' },
    { label:'Marketing', value:1, color:'var(--hr-sage)' },
    { label:'Operations', value:1, color:'var(--hr-sage)' },
  ];
  const monthly = [
    {m:'ม.ค.',head:0,join:1,leave:1},{m:'ก.พ.',head:0,join:0,leave:0},
    {m:'มี.ค.',head:0,join:0,leave:1},{m:'เม.ย.',head:0,join:1,leave:1},
    {m:'พ.ค.',head:0,join:0,leave:1},{m:'มิ.ย.',head:0,join:0,leave:0},
  ];
  const exits = [
    { name:'น.ส. มาลี ศรีสุข', dept:'Engineering', tenure:'1ปี 8เดือน', pg:'PG 4', reason:'Better opportunity', date:'2026-05-31' },
    { name:'นาย สุรชัย ดีงาม', dept:'Sales', tenure:'2ปี 3เดือน', pg:'PG 3', reason:'Career growth', date:'2026-04-15' },
    { name:'น.ส. ปิยะนันท์ ชัยศรี', dept:'Marketing', tenure:'0ปี 11เดือน', pg:'PG 3', reason:'Personal reasons', date:'2026-03-31' },
  ];

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">Resignations</h2>
          <p className="hr-pagehead__sub">การลาออกและ turnover analysis · Resignation tracking &amp; exit insights</p>
        </div>
        <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
      </div>

      <div className="rp-stats">
        <StatTile t={t} icon="user-minus" label="ลาออกปีนี้ (YTD)" value="7" delta={-2} deltaGood={true} sparkColor="var(--hr-red)" spark={[12,10,9,8,7,7]} />
        <StatTile t={t} icon="percent" label="Voluntary turnover rate" value="3.4%" delta={-0.8} deltaGood={true} sparkColor="var(--hr-gold)" spark={[5.2,4.8,4.4,4.0,3.7,3.4]} />
        <StatTile t={t} icon="hourglass" label="Avg tenure at exit" value="1.8ปี" delta={null} spark={[1.4,1.5,1.6,1.7,1.7,1.8]} />
        <StatTile t={t} icon="calendar-clock" label="Avg time to replace" value="34d" delta={-6} deltaGood={true} sparkColor="var(--hr-blue)" spark={[52,48,44,40,37,34]} />
        <StatTile t={t} icon="building-2" label="Dept affected most" value="Eng" delta={null} spark={[1,2,2,3,3,3]} sparkColor="var(--hr-red)" />
      </div>

      <div className="rp-grid3">
        <RCard title="Reasons for leaving">
          <div className="rp-donutrow">
            <Donut segments={reasons} size={160} centerTop="7" centerSub="resigned" />
            <Legend items={reasons} total={100} />
          </div>
        </RCard>
        <RCard title="Resignations by dept">
          <HBars items={byDept} />
        </RCard>
        <RCard title="Monthly trend (6 months)" sub="Leavers per month">
          <TrendChart data={monthly} t={t} />
        </RCard>
      </div>

      <RCard title="Exit records">
        <div className="rp-exittable">
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead>
              <tr>{['พนักงาน','Department','PG','Tenure','Reason','Effective date'].map(h=>(
                <th key={h} className="rp-th">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {exits.map(e=>(
                <tr key={e.name} className="rp-tr">
                  <td className="rp-td"><strong>{e.name}</strong></td>
                  <td className="rp-td">{e.dept}</td>
                  <td className="rp-td"><span className="hr-pg">{e.pg}</span></td>
                  <td className="rp-td hr-muted">{e.tenure}</td>
                  <td className="rp-td">{e.reason}</td>
                  <td className="rp-td hr-muted">{fmtDate(e.date,'en')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </RCard>
    </div>
  );
}

Object.assign(window, { CompPage, StrategicPage, SurveyPage, ResignPage });
