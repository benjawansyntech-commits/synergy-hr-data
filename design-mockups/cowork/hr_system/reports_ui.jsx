/* Synergy HR — REPORTS shared chart components + i18n
   Hand-built SVG/CSS data-viz in the SYNERGY palette. Reused across all report pages. */

Object.assign(STR, {
  // exec dashboard
  execTitle:   { th: 'แดชบอร์ดผู้บริหาร', en: 'Executive Dashboard' },
  execSub:     { th: 'ภาพรวมกำลังคนและตัวชี้วัดระดับองค์กร', en: 'Workforce & org-level KPIs at a glance' },
  periodMonth: { th: 'เดือนนี้', en: 'This month' },
  periodQ:     { th: 'ไตรมาสนี้', en: 'This quarter' },
  periodYear:  { th: 'ปีนี้', en: 'This year' },
  export:      { th: 'ส่งออกรายงาน', en: 'Export report' },
  asOf:        { th: 'ข้อมูล ณ', en: 'As of' },
  kHeadcount:  { th: 'กำลังคนทั้งหมด', en: 'Total headcount' },
  kRetention:  { th: 'อัตราคงอยู่', en: 'Retention rate' },
  kPayroll:    { th: 'ค่าใช้จ่ายบุคลากร/เดือน', en: 'Monthly payroll' },
  kTurnover:   { th: 'อัตราการลาออก', en: 'Turnover rate' },
  kEngageK:    { th: 'ความผูกพันเฉลี่ย', en: 'Avg. engagement' },
  vsLast:      { th: 'จากเดือนก่อน', en: 'vs last month' },
  byBU:        { th: 'กำลังคนตามหน่วยธุรกิจ', en: 'Headcount by business unit' },
  byDept:      { th: 'กำลังคนตามแผนก', en: 'Headcount by department' },
  byType:      { th: 'สัดส่วนประเภทพนักงาน', en: 'Employment type' },
  trendTitle:  { th: 'แนวโน้มกำลังคน', en: 'Workforce trend' },
  trendSub:    { th: 'เข้าใหม่ · ลาออก · กำลังคนสุทธิ (6 เดือน)', en: 'Joiners · leavers · net headcount (6 mo)' },
  joiners:     { th: 'เข้าใหม่', en: 'Joiners' },
  leavers:     { th: 'ลาออก', en: 'Leavers' },
  headcount:   { th: 'กำลังคน', en: 'Headcount' },
  engageTitle: { th: 'ความผูกพันตามหน่วยธุรกิจ', en: 'Engagement by BU' },
  kpiTitle:    { th: 'ผลสำเร็จ KPI องค์กร', en: 'Org KPI attainment' },
  total:       { th: 'รวม', en: 'Total' },
  people2:     { th: 'คน', en: 'ppl' },
  permanent:   { th: 'ประจำ', en: 'Permanent' },
  probation2:  { th: 'ทดลองงาน', en: 'Probation' },
  outsource2:  { th: 'Outsource', en: 'Outsource' },
  target:      { th: 'เป้า', en: 'Target' },
});

/* ---- Sparkline ---- */
function Sparkline({ data, color = '#286E50', w = 96, h = 30 }) {
  const max = Math.max(...data), min = Math.min(...data), rng = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - min) / rng) * (h - 6)}`).join(' ');
  const area = `0,${h} ${pts} ${w},${h}`;
  const id = 'sp' + Math.random().toString(36).slice(2, 7);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="rp-spark">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".22" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---- StatTile ---- */
function StatTile({ icon, label, value, unit, delta, deltaGood = true, spark, sparkColor, t }) {
  const up = delta != null && delta >= 0;
  return (
    <div className="rp-stat">
      <div className="rp-stat__top">
        <span className="rp-stat__ico"><Icon name={icon} size={18} sw={2.1} /></span>
        {delta != null && (
          <span className={`rp-delta ${deltaGood ? 'is-good' : 'is-bad'}`}>
            <Icon name={up ? 'trending-up' : 'trending-down'} size={13} sw={2.4} />{Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="rp-stat__val">{value}{unit && <span className="rp-stat__unit">{unit}</span>}</div>
      <div className="rp-stat__label">{label}</div>
      <div className="rp-stat__foot">
        {spark && <Sparkline data={spark} color={sparkColor || '#286E50'} />}
        {t && <span className="rp-stat__vs">{t('vsLast')}</span>}
      </div>
    </div>
  );
}

/* ---- Donut ---- */
function Donut({ segments, size = 168, thickness = 24, centerTop, centerSub }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="rp-donutwrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF2F0" strokeWidth={thickness} />
          {segments.map((s, i) => {
            const dash = (s.value / total) * c;
            const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-off} strokeLinecap="butt" />;
            off += dash; return el;
          })}
        </g>
        <text x="50%" y="47%" textAnchor="middle" className="rp-donut__top">{centerTop}</text>
        <text x="50%" y="62%" textAnchor="middle" className="rp-donut__sub">{centerSub}</text>
      </svg>
    </div>
  );
}

function Legend({ items, total }) {
  const sum = total || items.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div className="rp-legend">
      {items.map(s => (
        <div className="rp-legend__row" key={s.label}>
          <span className="rp-legend__dot" style={{ background: s.color }} />
          <span className="rp-legend__l">{s.label}</span>
          <span className="rp-legend__v">{s.value}</span>
          <span className="rp-legend__p">{Math.round((s.value / sum) * 100)}%</span>
        </div>
      ))}
    </div>
  );
}

/* ---- Horizontal bars ---- */
function HBars({ items, unit }) {
  const max = Math.max(...items.map(i => i.value)) || 1;
  return (
    <div className="rp-hbars">
      {items.map(i => (
        <div className="rp-hbar" key={i.label}>
          <span className="rp-hbar__l">{i.label}</span>
          <div className="rp-hbar__track"><div className="rp-hbar__fill" style={{ width: (i.value / max) * 100 + '%', background: i.color || '#286E50' }} /></div>
          <span className="rp-hbar__v">{i.value}{unit || ''}</span>
        </div>
      ))}
    </div>
  );
}

/* ---- Trend (joiners/leavers bars + headcount line) ---- */
function TrendChart({ data, t }) {
  const W = 660, H = 240, padL = 36, padR = 16, padT = 16, padB = 30;
  const iw = W - padL - padR, ih = H - padT - padB;
  const maxBar = Math.max(...data.map(d => Math.max(d.join, d.leave))) || 1;
  const heads = data.map(d => d.head);
  const hMax = Math.max(...heads), hMin = Math.min(...heads), hRng = (hMax - hMin) || 1;
  const n = data.length, slot = iw / n, bw = 11;
  const yBar = v => padT + ih - (v / (maxBar * 1.25)) * ih;
  const xC = i => padL + slot * i + slot / 2;
  const yLine = v => padT + ih - ((v - hMin) / hRng) * (ih * 0.8) - ih * 0.1;
  const linePts = data.map((d, i) => `${xC(i)},${yLine(d.head)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rp-trend" preserveAspectRatio="xMidYMid meet">
      {[0, .25, .5, .75, 1].map((g, i) => (
        <line key={i} x1={padL} x2={W - padR} y1={padT + ih * g} y2={padT + ih * g} stroke="#EEF2F0" strokeWidth="1" />
      ))}
      {data.map((d, i) => (
        <g key={i}>
          <rect x={xC(i) - bw - 2} y={yBar(d.join)} width={bw} height={padT + ih - yBar(d.join)} rx="3" fill="#00A0DC" />
          <rect x={xC(i) + 2} y={yBar(d.leave)} width={bw} height={padT + ih - yBar(d.leave)} rx="3" fill="#E0A100" />
          <text x={xC(i)} y={H - 10} textAnchor="middle" className="rp-trend__x">{d.m}</text>
        </g>
      ))}
      <polyline points={linePts} fill="none" stroke="#286E50" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((d, i) => <circle key={i} cx={xC(i)} cy={yLine(d.head)} r="3.5" fill="#fff" stroke="#286E50" strokeWidth="2" />)}
    </svg>
  );
}

/* ---- Gauge (semicircle %) ---- */
function Gauge({ value, size = 150, color = '#286E50', label, sub }) {
  const r = size / 2 - 14, cx = size / 2, cy = size / 2;
  const circ = Math.PI * r;
  const dash = (value / 100) * circ;
  return (
    <div className="rp-gauge">
      <svg width={size} height={size / 2 + 16} viewBox={`0 0 ${size} ${size / 2 + 16}`}>
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#EEF2F0" strokeWidth="12" strokeLinecap="round" />
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${dash} ${circ}`} />
        <text x="50%" y={cy - 2} textAnchor="middle" className="rp-gauge__v">{value}%</text>
      </svg>
      {label && <div className="rp-gauge__l">{label}</div>}
      {sub && <div className="rp-gauge__s">{sub}</div>}
    </div>
  );
}

/* ---- Report card shell ---- */
function RCard({ title, sub, right, children, className = '' }) {
  return (
    <section className={`rp-card ${className}`}>
      <div className="rp-card__head">
        <div><h3 className="rp-card__title">{title}</h3>{sub && <span className="rp-card__sub">{sub}</span>}</div>
        {right}
      </div>
      <div className="rp-card__body">{children}</div>
    </section>
  );
}

Object.assign(window, { Sparkline, StatTile, Donut, Legend, HBars, TrendChart, Gauge, RCard });
