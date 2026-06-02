/* Synergy HR — app shell: sidebar (collapsible groups + rail) + top bar */

// Built pages navigate; everything else is a visual-only stub in this kit.
const PAGE_OF = {
  home: 'index.html',
  employees: 'Employees.html',
  execDash: 'ExecutiveDashboard.html',
  comp: 'CompWelfare.html',
  strategic: 'HRStrategic.html',
  survey: 'SurveyAnalytics.html',
  resign: 'Resignations.html',
  trainCenter: 'TrainingCenter.html',
  career: 'CareerFramework.html',
  orgChart: 'OrgChart.html',
  daily: 'DailyStatus.html',
  docGen: 'DocGenerator.html',
  docLib: 'DocLibrary.html',
  trainCat: 'TrainCatalog.html',
  email: 'EmailComposer.html',
};
// helper: navigate to employee profile
function goProfile(code) { window.location.href = 'EmployeeProfile.html?code=' + code; }
function hrGo(id, setActive) {
  if (PAGE_OF[id]) { window.location.href = PAGE_OF[id]; } else { setActive(id); }
}

const NAV_PINNED = [
  { id: 'home', icon: 'layout-dashboard', key: 'home' },
  { id: 'employees', icon: 'users', key: 'employees', count: 58 },
];
const NAV_GROUPS = [
  { id: 'reports', key: 'gReports', items: [['execDash', 'line-chart'], ['comp', 'wallet'], ['strategic', 'target'], ['survey', 'bar-chart-3'], ['resign', 'user-minus']] },
  { id: 'develop', key: 'gDevelop', items: [['trainCenter', 'graduation-cap'], ['career', 'route']] },
  { id: 'ops', key: 'gOps', items: [['orgChart', 'network'], ['daily', 'calendar-check'], ['docGen', 'file-plus-2'], ['docLib', 'folder'], ['trainCat', 'book-open'], ['email', 'mail'], ['approvals', 'circle-check-big'], ['payroll', 'banknote']] },
  { id: 'settings', key: 'gSettings', items: [['prefs', 'settings'], ['roles', 'shield-check']] },
];

function NavItem({ icon, label, active, collapsed, badge, onClick }) {
  return (
    <button className={`hr-nav__item ${active ? 'is-active' : ''}`} onClick={onClick} title={collapsed ? label : undefined}>
      <Icon name={icon} size={19} sw={active ? 2.3 : 2} />
      {!collapsed && <span className="hr-nav__label">{label}</span>}
      {!collapsed && badge != null && <span className="hr-nav__badge">{badge}</span>}
    </button>
  );
}

function Sidebar({ t, collapsed, active, setActive, openGroups, toggleGroup }) {
  return (
    <aside className={`hr-side ${collapsed ? 'is-rail' : ''}`}>
      <div className="hr-side__brand">
        <img src="../assets/logos/syntech-mark.png" alt="" className="hr-side__mark" />
        {!collapsed && (
          <div className="hr-side__brandtxt">
            <strong>{t('appShort')}</strong>
            <span>SYNERGY GROUP</span>
          </div>
        )}
      </div>

      <nav className="hr-side__nav">
        <div className="hr-nav__pinned">
          {NAV_PINNED.map(n => (
            <NavItem key={n.id} icon={n.icon} label={t(n.key)} badge={n.count} collapsed={collapsed}
              active={active === n.id} onClick={() => hrGo(n.id, setActive)} />
          ))}
        </div>

        {NAV_GROUPS.map(g => {
          const open = openGroups[g.id];
          return (
            <div className="hr-nav__group" key={g.id}>
              {!collapsed ? (
                <button className="hr-nav__ghead" onClick={() => toggleGroup(g.id)} aria-expanded={open}>
                  <span>{t(g.key)}</span>
                  <Icon name="chevron-down" size={15} sw={2.4} style={{ transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .18s' }} />
                </button>
              ) : <div className="hr-nav__rail-sep" />}
              {(open || collapsed) && (
                <div className="hr-nav__gitems">
                  {g.items.map(([key, icon]) => (
                    <NavItem key={key} icon={icon} label={t(key)} collapsed={collapsed}
                      active={active === key} onClick={() => hrGo(key, setActive)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="hr-side__foot">
        <NavItem icon="life-buoy" label={t('view')} collapsed={collapsed} onClick={() => {}} />
      </div>
    </aside>
  );
}

function PreviewMenu({ t, lang }) {
  const [open, setOpen] = React.useState(false);
  const roles = { th: ['พนักงาน', 'หัวหน้างาน', 'ฝ่าย HR', 'ผู้บริหาร'], en: ['Employee', 'Manager', 'HR', 'Executive'] };
  const [sel, setSel] = React.useState(null);
  return (
    <div className="hr-prevwrap">
      <button className={`hr-prev ${open ? 'is-open' : ''}`} onClick={() => setOpen(!open)}>
        <Icon name="eye" size={16} sw={2} />
        <span>{sel != null ? roles[lang][sel] : t('previewAs')}</span>
        <Icon name="chevron-down" size={15} sw={2.4} />
      </button>
      {open && (
        <>
          <div className="hr-menu__scrim" onClick={() => setOpen(false)} />
          <div className="hr-menu">
            {roles[lang].map((r, i) => (
              <button key={r} className={`hr-menu__item ${sel === i ? 'is-sel' : ''}`} onClick={() => { setSel(i); setOpen(false); }}>
                <Icon name="user-round" size={16} />{r}{sel === i && <Icon name="check" size={15} style={{ marginLeft: 'auto' }} color="#286E50" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Topbar({ t, lang, setLang, collapsed, setCollapsed }) {
  const [saving, setSaving] = React.useState(false);
  const doSave = () => { setSaving(true); setTimeout(() => setSaving(false), 1400); };
  return (
    <header className="hr-top">
      <div className="hr-top__left">
        <button className="hr-iconbtn" onClick={() => setCollapsed(!collapsed)} title="Toggle sidebar"><Icon name="panel-left" size={19} /></button>
        <h1 className="hr-top__title">{t('appName')}</h1>
        <span className={`hr-savechip ${saving ? 'is-saving' : ''}`}>
          <Icon name={saving ? 'loader' : 'check'} size={13} sw={2.6} />
          {saving ? t('saving') : t('saved')}
        </span>
      </div>

      <div className="hr-top__search">
        <Icon name="search" size={17} color="var(--fg3)" />
        <input placeholder={t('search')} />
        <kbd>⌘K</kbd>
      </div>

      <div className="hr-top__right">
        <Btn variant="primary" size="sm" icon="save" onClick={doSave}>{t('save')}</Btn>
        <Btn variant="ghost" size="sm" icon="list-checks">{t('bulk')}</Btn>
        <PreviewMenu t={t} lang={lang} />
        <div className="hr-top__divider" />
        <button className="hr-langtoggle" onClick={() => setLang(lang === 'th' ? 'en' : 'th')}>
          <span className={lang === 'th' ? 'is-on' : ''}>TH</span>
          <span className={lang === 'en' ? 'is-on' : ''}>EN</span>
        </button>
        <button className="hr-iconbtn" title="Notifications"><Icon name="bell" size={19} /><span className="hr-iconbtn__dot" /></button>
        <button className="hr-iconbtn" title="Help"><Icon name="circle-help" size={19} /></button>
        <div className="hr-user">
          <div className="hr-user__av">BC</div>
          <div className="hr-user__txt">
            <strong>Benjawan C.</strong>
            <span>System Admin · IT</span>
          </div>
          <Icon name="chevron-down" size={15} color="var(--fg3)" />
        </div>
      </div>
    </header>
  );
}

Object.assign(window, { Sidebar, Topbar });
