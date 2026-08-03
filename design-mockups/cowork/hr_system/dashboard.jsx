/* Synergy HR — Home dashboard content + App */

function Greeting({ t, lang }) {
  const now = new Date();
  const h = now.getHours();
  const gm = h < 12 ? 'gmMorning' : h < 17 ? 'gmAfternoon' : 'gmEvening';
  return (
    <section className="hr-greet">
      <img src="../assets/logos/syntech-mark.png" alt="" className="hr-greet__wm" />
      <div className="hr-greet__body">
        <span className="hr-eyebrow"><Icon name="sparkles" size={14} sw={2.2} color="var(--syn-green)" />{t(gm)}</span>
        <h2 className="hr-greet__title">{t('greetHi')}Benjawan <span className="hr-greet__wave">👋</span></h2>
        <p className="hr-greet__date">{thaiDate(now, lang)} · {t('greetSub')}</p>
        <div className="hr-greet__cta">
          <Btn variant="primary" icon="users">{t('viewPeople')}</Btn>
          <Btn variant="secondary" icon="line-chart">{t('execBtn')}</Btn>
        </div>
      </div>
    </section>
  );
}

function KpiCard({ icon, label, value, sub, state, t }) {
  const badge = state === 'action' ? <Badge tone="warn" icon="alert-triangle">{t('needAction')}</Badge>
    : state === 'overdue' ? <Badge tone="danger" icon="alert-circle">{t('overdue')}</Badge>
    : state === 'good' ? <Badge tone="ok" icon="arrow-up">{t('allClear')}</Badge> : null;
  return (
    <article className={`hr-kpi hr-kpi--${state}`}>
      <div className="hr-kpi__top">
        <span className="hr-kpi__ico"><Icon name={icon} size={20} sw={2.1} /></span>
        {badge}
      </div>
      <div className="hr-kpi__val">{value}</div>
      <div className="hr-kpi__label">{label}</div>
      <div className="hr-kpi__sub">
        {state === 'empty' && <Icon name="minus" size={13} sw={2.6} />}
        {sub}
      </div>
    </article>
  );
}

function Kpis({ t }) {
  // States demonstrate the full set: normal · good · action · empty
  const cards = [
    { icon: 'users', label: t('kTotal'), value: '58', sub: t('kTotalSub'), state: 'normal' },
    { icon: 'user-round-check', label: t('kActive'), value: '57', sub: t('kActiveSub'), state: 'good' },
    { icon: 'clock', label: t('kPending'), value: '3', sub: t('kPendingSub'), state: 'action' },
    { icon: 'graduation-cap', label: t('kTraining'), value: '0', sub: t('kTrainEmpty'), state: 'empty' },
  ];
  return (
    <section className="hr-grid4">
      {cards.map(c => <KpiCard key={c.label} {...c} t={t} />)}
    </section>
  );
}

function Metric({ label, value, sub, tone }) {
  return (
    <article className="hr-metric">
      <div className="hr-metric__head">
        <span className="hr-metric__label">{label}</span>
        <span className={`hr-metric__val hr-metric__val--${tone}`}>{value}%</span>
      </div>
      <p className="hr-metric__sub">{sub}</p>
      <Progress value={value} tone={tone} />
    </article>
  );
}

function TeamMetrics({ t }) {
  const m = [
    { label: t('mTraining'), value: 92, sub: t('mTrainSub'), tone: 'green' },
    { label: t('mHiring'), value: 67, sub: t('mHireSub'), tone: 'amber' },
    { label: t('mEngage'), value: 78, sub: t('mEngageSub'), tone: 'cyan' },
    { label: t('mKpi'), value: 85, sub: t('mKpiSub'), tone: 'green' },
  ];
  return (
    <section className="hr-block">
      <div className="hr-block__head">
        <h3><Icon name="target" size={19} sw={2.2} color="var(--syn-green)" />{t('teamTitle')}</h3>
        <span className="hr-block__sub">{t('teamSub')}</span>
      </div>
      <div className="hr-grid4">{m.map(x => <Metric key={x.label} {...x} />)}</div>
    </section>
  );
}

function TaskCard({ icon, title, meta, state, t }) {
  const tone = state === 'overdue' ? 'danger' : state === 'action' ? 'warn' : 'neutral';
  return (
    <article className={`hr-task hr-task--${state}`}>
      <span className="hr-task__ico"><Icon name={icon} size={20} sw={2} /></span>
      <div className="hr-task__body">
        <h4>{title}</h4>
        <span className="hr-task__meta">
          {state !== 'normal' && <Icon name={state === 'overdue' ? 'alert-circle' : 'clock'} size={13} sw={2.4} />}
          {meta}
        </span>
      </div>
      <button className="hr-task__act">{t('act')}<Icon name="arrow-right" size={15} sw={2.2} /></button>
    </article>
  );
}

function PendingTasks({ t }) {
  const tasks = [
    { icon: 'calendar-x', title: t('t1'), meta: t('t1m'), state: 'overdue' },
    { icon: 'file-search', title: t('t3'), meta: t('t3m'), state: 'action' },
    { icon: 'folder-check', title: t('t2'), meta: t('t2m'), state: 'normal' },
  ];
  return (
    <section className="hr-block">
      <div className="hr-block__head">
        <h3><Icon name="rocket" size={19} sw={2.2} color="var(--syn-green)" />{t('pendTitle')}</h3>
        <span className="hr-block__sub">{t('pendSub')}</span>
      </div>
      <div className="hr-tasks">{tasks.map(x => <TaskCard key={x.title} {...x} t={t} />)}</div>
    </section>
  );
}

function App() {
  const [lang, setLang] = React.useState(() => localStorage.getItem('hr_lang') || 'th');
  const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem('hr_rail') === '1');
  const [active, setActive] = React.useState('home');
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
        <div className="hr-scroll">
          <div className="hr-page">
            <Greeting t={t} lang={lang} />
            <Kpis t={t} />
            <TeamMetrics t={t} />
            <PendingTasks t={t} />
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
