/* Synergy HR — Executive Dashboard (REPORTS) */

function ExecPage({ t, lang }) {
  const [period, setPeriod] = React.useState('month');
  const periods = [['month', 'periodMonth'], ['q', 'periodQ'], ['year', 'periodYear']];

  const BU = [
    { label: 'SYNTECH', value: 26, color: '#286E50' },
    { label: 'SYNHUB', value: 14, color: '#00A0DC' },
    { label: 'KUSTO', value: 11, color: '#161310' },
    { label: 'GROUP', value: 7, color: '#86BBA3' },
  ];
  const TYPE = [
    { label: t('permanent'), value: 49, color: '#286E50' },
    { label: t('probation2'), value: 6, color: '#E0A100' },
    { label: t('outsource2'), value: 3, color: '#94A19A' },
  ];
  const DEPTS_BARS = [
    { label: lang === 'th' ? 'วิศวกรรม' : 'Engineering', value: 16, color: '#286E50' },
    { label: lang === 'th' ? 'ฝ่ายผลิต' : 'Production', value: 12, color: '#2F8060' },
    { label: lang === 'th' ? 'ฝ่ายขาย' : 'Sales', value: 8, color: '#3E9472' },
    { label: lang === 'th' ? 'การตลาด' : 'Marketing', value: 6, color: '#57A98A' },
    { label: lang === 'th' ? 'การเงิน' : 'Finance', value: 5, color: '#70BCA0' },
    { label: lang === 'th' ? 'ไอที' : 'IT', value: 4, color: '#86BBA3' },
    { label: lang === 'th' ? 'ทรัพยากรบุคคล' : 'HR', value: 4, color: '#9CCBB6' },
    { label: lang === 'th' ? 'ปฏิบัติการ' : 'Operations', value: 3, color: '#B6D8C9' },
  ];
  const TREND = [
    { m: lang === 'th' ? 'ม.ค.' : 'Jan', head: 52, join: 2, leave: 1 },
    { m: lang === 'th' ? 'ก.พ.' : 'Feb', head: 53, join: 1, leave: 0 },
    { m: lang === 'th' ? 'มี.ค.' : 'Mar', head: 55, join: 3, leave: 1 },
    { m: lang === 'th' ? 'เม.ย.' : 'Apr', head: 56, join: 2, leave: 1 },
    { m: lang === 'th' ? 'พ.ค.' : 'May', head: 57, join: 2, leave: 1 },
    { m: lang === 'th' ? 'มิ.ย.' : 'Jun', head: 58, join: 1, leave: 0 },
  ];
  const ENGAGE = [
    { label: 'SYNTECH', value: 76, color: '#286E50' },
    { label: 'SYNHUB', value: 82, color: '#00A0DC' },
    { label: 'KUSTO', value: 80, color: '#5B5B5B' },
    { label: 'GROUP', value: 78, color: '#86BBA3' },
  ];

  return (
    <div className="hr-page hr-page--wide rp-page">
      <div className="hr-pagehead">
        <div>
          <h2 className="hr-pagehead__title">{t('execTitle')}</h2>
          <p className="hr-pagehead__sub">{t('execSub')} · {t('asOf')} 2 {lang === 'th' ? 'มิ.ย. 2569' : 'Jun 2026'}</p>
        </div>
        <div className="rp-headctrl">
          <div className="rp-seg">
            {periods.map(([k, key]) => (
              <button key={k} className={period === k ? 'is-on' : ''} onClick={() => setPeriod(k)}>{t(key)}</button>
            ))}
          </div>
          <Btn variant="ghost" size="sm" icon="file-down">{t('export')}</Btn>
        </div>
      </div>

      {/* stat strip */}
      <div className="rp-stats">
        <StatTile t={t} icon="users" label={t('kHeadcount')} value="58" delta={3.6} spark={[52,53,55,56,57,58]} />
        <StatTile t={t} icon="shield-check" label={t('kRetention')} value="96.6" unit="%" delta={0.4} spark={[95,95.5,96,96.2,96.4,96.6]} />
        <StatTile t={t} icon="banknote" label={t('kPayroll')} value="฿4.21" unit="M" delta={1.2} spark={[3.9,3.95,4.0,4.1,4.15,4.21]} />
        <StatTile t={t} icon="user-minus" label={t('kTurnover')} value="1.7" unit="%" delta={-0.3} deltaGood={true} sparkColor="#E0A100" spark={[2.4,2.1,2.0,1.9,1.8,1.7]} />
        <StatTile t={t} icon="heart-handshake" label={t('kEngageK')} value="3.9" unit="/5" delta={2.6} sparkColor="#00A0DC" spark={[3.6,3.7,3.8,3.8,3.9,3.9]} />
      </div>

      {/* charts row */}
      <div className="rp-grid3">
        <RCard title={t('byBU')}>
          <div className="rp-donutrow">
            <Donut segments={BU} centerTop="58" centerSub={t('total')} />
            <Legend items={BU} />
          </div>
        </RCard>
        <RCard title={t('byType')}>
          <div className="rp-donutrow">
            <Donut segments={TYPE} centerTop="58" centerSub={t('people2')} />
            <Legend items={TYPE} />
          </div>
        </RCard>
        <RCard title={t('byDept')}>
          <HBars items={DEPTS_BARS} />
        </RCard>
      </div>

      {/* trend */}
      <RCard title={t('trendTitle')} sub={t('trendSub')}
        right={<div className="rp-tlegend">
          <span><i style={{ background: '#00A0DC' }} />{t('joiners')}</span>
          <span><i style={{ background: '#E0A100' }} />{t('leavers')}</span>
          <span><i className="line" style={{ background: '#286E50' }} />{t('headcount')}</span>
        </div>}>
        <TrendChart data={TREND} t={t} />
      </RCard>

      {/* engagement + kpi */}
      <div className="rp-grid2">
        <RCard title={t('engageTitle')}>
          <div className="rp-gauges">
            {ENGAGE.map(e => <Gauge key={e.label} value={e.value} color={e.color} label={e.label} />)}
          </div>
        </RCard>
        <RCard title={t('kpiTitle')}>
          <div className="rp-kpibig">
            <Gauge value={85} size={188} color="#286E50" />
            <div className="rp-kpibig__txt">
              <strong>85%</strong>
              <span>{t('target')} 90% · +5% {t('vsLast')}</span>
              <HBars items={[
                { label: 'KPI A', value: 92, color: '#286E50' },
                { label: 'KPI B', value: 88, color: '#2F8060' },
                { label: 'KPI C', value: 74, color: '#E0A100' },
              ]} unit="%" />
            </div>
          </div>
        </RCard>
      </div>
    </div>
  );
}

function App() {
  const [lang, setLang] = React.useState(() => localStorage.getItem('hr_lang') || 'th');
  const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem('hr_rail') === '1');
  const [active, setActive] = React.useState('execDash');
  const [openGroups, setOpenGroups] = React.useState({ reports: true, develop: true, ops: true, settings: false });
  const toggleGroup = (id) => setOpenGroups(s => ({ ...s, [id]: !s[id] }));
  const t = makeT(lang);
  React.useEffect(() => { document.documentElement.lang = lang; localStorage.setItem('hr_lang', lang); }, [lang]);
  React.useEffect(() => { localStorage.setItem('hr_rail', collapsed ? '1' : '0'); }, [collapsed]);

  return (
    <div className={`brand-syntech hr-app ${collapsed ? 'is-collapsed' : ''}`}>
      <Sidebar t={t} collapsed={collapsed} active={active} setActive={setActive} openGroups={openGroups} toggleGroup={toggleGroup} />
      <div className="hr-main">
        <Topbar t={t} lang={lang} setLang={setLang} collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className="hr-scroll"><ExecPage t={t} lang={lang} /></div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
