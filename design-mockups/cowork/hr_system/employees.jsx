/* Synergy HR — Employees page: toolbar, table, grid, drawer, add modal, App */

const BU_COLOR = { SYNTECH: '#286E50', SYNHUB: '#00A0DC', KUSTO: '#161310', GROUP: '#1C4F39' };

function Avatar({ emp, size = 38 }) {
  return <span className="hr-av" style={{ width: size, height: size, background: BU_COLOR[emp.bu], fontSize: size * 0.36 }}>{emp.av}</span>;
}

function Toolbar({ t, lang, query, setQuery, dept, setDept, status, setStatus, sort, setSort, view, setView, onAdd, onExport }) {
  return (
    <div className="hr-tb">
      <div className="hr-tb__search">
        <Icon name="search" size={17} color="var(--fg3)" />
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('searchEmp')} />
        {query && <button onClick={() => setQuery('')} className="hr-tb__clear"><Icon name="x" size={15} /></button>}
      </div>
      <select className="hr-select" value={dept} onChange={e => setDept(e.target.value)}>
        <option value="all">{t('allDepts')}</option>
        {Object.keys(DEPTS).map(k => <option key={k} value={k}>{DEPTS[k][lang]}</option>)}
      </select>
      <select className="hr-select" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="all">{t('allStatus')}</option>
        <option value="active">{t('stActive')}</option>
        <option value="probation">{t('stProbation')}</option>
        <option value="leave">{t('stLeave')}</option>
        <option value="resigned">{t('stResigned')}</option>
      </select>
      <select className="hr-select" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="code-asc">{t('sCodeAsc')}</option>
        <option value="code-desc">{t('sCodeDesc')}</option>
        <option value="name-asc">{t('sNameAsc')}</option>
        <option value="level-desc">{t('sLevel')}</option>
        <option value="start-desc">{t('sStart')}</option>
      </select>
      <div className="hr-viewtoggle">
        <button className={view === 'table' ? 'is-on' : ''} onClick={() => setView('table')} title="Table"><Icon name="list" size={17} /></button>
        <button className={view === 'grid' ? 'is-on' : ''} onClick={() => setView('grid')} title="Grid"><Icon name="layout-grid" size={17} /></button>
      </div>
      <div className="hr-tb__spacer" />
      <Btn variant="ghost" size="sm" icon="file-down" onClick={onExport}>{t('exportXls')}</Btn>
      <Btn variant="primary" size="sm" icon="user-plus" onClick={onAdd}>{t('addEmp')}</Btn>
    </div>
  );
}

function RowMenu({ t, onClose, onView }) {
  return (
    <>
      <div className="hr-menu__scrim" onClick={onClose} />
      <div className="hr-rowmenu">
        <button onClick={() => { onClose(); onView(); }}><Icon name="eye" size={16} />{t('viewProfile')}</button>
        <button onClick={onClose}><Icon name="pencil" size={16} />{t('edit')}</button>
        <button onClick={onClose}><Icon name="file-edit" size={16} />{t('reqEdit')}</button>
        <div className="hr-rowmenu__sep" />
        <button className="is-danger" onClick={onClose}><Icon name="trash-2" size={16} />{t('del')}</button>
      </div>
    </>
  );
}

function Table({ t, lang, rows, selected, toggle, toggleAll, allSel, onOpen }) {
  const [menu, setMenu] = React.useState(null);
  return (
    <div className="hr-tablewrap">
      <table className="hr-table">
        <thead>
          <tr>
            <th className="hr-th-check"><label className="hr-check"><input type="checkbox" checked={allSel} onChange={toggleAll} /><span /></label></th>
            <th>{t('colCode')}</th>
            <th>{t('colName')}</th>
            <th>{t('colDept')}</th>
            <th>{t('colPos')}</th>
            <th>{t('colLevel')}</th>
            <th>{t('colType')}</th>
            <th>{t('colStatus')}</th>
            <th>{t('colStart')}</th>
            <th className="hr-th-act"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(e => (
            <tr key={e.code} className={selected.includes(e.code) ? 'is-sel' : ''} onClick={() => onOpen(e)}>
              <td onClick={ev => ev.stopPropagation()}><label className="hr-check"><input type="checkbox" checked={selected.includes(e.code)} onChange={() => toggle(e.code)} /><span /></label></td>
              <td className="hr-mono">{e.code}</td>
              <td>
                <div className="hr-empcell">
                  <Avatar emp={e} />
                  <div className="hr-empcell__txt"><strong>{e.th}</strong><span>{e.en}</span></div>
                </div>
              </td>
              <td>{DEPTS[e.dept][lang]}</td>
              <td>{lang === 'th' ? e.posTh : e.posEn}</td>
              <td><span className="hr-pg">{e.pg ? 'PG ' + e.pg : '—'}</span></td>
              <td><span className="hr-type">{t(e.type === 'perm' ? 'tPerm' : e.type === 'probation' ? 'tProbation' : 'tOutsource')}</span></td>
              <td><StatusBadge status={e.status} t={t} /></td>
              <td className="hr-muted">{fmtDate(e.start, lang)}</td>
              <td onClick={ev => ev.stopPropagation()} className="hr-td-act">
                <button className="hr-kebab" onClick={() => setMenu(menu === e.code ? null : e.code)}><Icon name="ellipsis-vertical" size={18} /></button>
                {menu === e.code && <RowMenu t={t} onClose={() => setMenu(null)} onView={() => onOpen(e)} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <div className="hr-empty"><Icon name="search-x" size={30} color="var(--fg3)" /><p>{t('noResult')}</p></div>}
    </div>
  );
}

function Grid({ t, lang, rows, onOpen }) {
  if (rows.length === 0) return <div className="hr-empty"><Icon name="search-x" size={30} color="var(--fg3)" /><p>{t('noResult')}</p></div>;
  return (
    <div className="hr-cardgrid">
      {rows.map(e => (
        <button className="hr-ecard" key={e.code} onClick={() => onOpen(e)}>
          <div className="hr-ecard__top">
            <Avatar emp={e} size={46} />
            <StatusBadge status={e.status} t={t} />
          </div>
          <strong className="hr-ecard__name">{e.th}</strong>
          <span className="hr-ecard__role">{lang === 'th' ? e.posTh : e.posEn}</span>
          <div className="hr-ecard__meta">
            <span><Icon name="building-2" size={13} />{DEPTS[e.dept][lang]}</span>
            <span className="hr-mono">{e.code} · PG {e.pg}</span>
          </div>
        </button>
      ))}
    </div>
  );
}

function Drawer({ t, lang, emp, onClose }) {
  const [tab, setTab] = React.useState('overview');
  React.useEffect(() => { setTab('overview'); }, [emp]);
  if (!emp) return null;
  const facts = [
    ['mail', t('fEmail'), emp.email],
    ['phone', t('fPhone'), emp.phone],
    ['calendar', t('fStart'), fmtDate(emp.start, lang)],
    ['hourglass', t('fTenure'), tenure(emp.start, lang)],
    ['building-2', t('fBU'), emp.bu],
    ['user', t('fManager'), emp.mgr],
  ];
  return (
    <div className="hr-drawer__scrim" onClick={onClose}>
      <aside className="hr-drawer" onClick={e => e.stopPropagation()}>
        <button className="hr-drawer__close" onClick={onClose}><Icon name="x" size={20} /></button>
        <div className="hr-drawer__hero" style={{ '--bu': BU_COLOR[emp.bu] }}>
          <Avatar emp={emp} size={64} />
          <div className="hr-drawer__id">
            <h3>{emp.th}</h3>
            <span>{emp.en}</span>
            <div className="hr-drawer__tags">
              <span className="hr-mono">{emp.code}</span>
              <span className="hr-pg">PG {emp.pg}</span>
              <StatusBadge status={emp.status} t={t} />
            </div>
          </div>
        </div>
        <p className="hr-drawer__role">{lang === 'th' ? emp.posTh : emp.posEn} · {DEPTS[emp.dept][lang]}</p>

        <div className="hr-drawer__tabs">
          {['overview', 'skills', 'training'].map(k => (
            <button key={k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>
              {t(k === 'overview' ? 'tabOverview' : k === 'skills' ? 'tabSkills' : 'tabTraining')}
            </button>
          ))}
        </div>

        <div className="hr-drawer__body">
          {tab === 'overview' && (
            <div className="hr-facts">
              {facts.map(([ic, label, val]) => (
                <div className="hr-fact" key={label}>
                  <span className="hr-fact__ic"><Icon name={ic} size={16} color="var(--syn-green)" /></span>
                  <div><span className="hr-fact__k">{label}</span><span className="hr-fact__v">{val}</span></div>
                </div>
              ))}
              <div className="hr-fact">
                <span className="hr-fact__ic"><Icon name="banknote" size={16} color="var(--syn-green)" /></span>
                <div><span className="hr-fact__k">{t('fSalary')}</span><span className="hr-fact__v hr-muted">•••••• ({t('hidden')})</span></div>
              </div>
            </div>
          )}
          {tab === 'skills' && (
            <div className="hr-skillwrap">
              <span className="hr-drawer__lbl">{t('coreSkills')}</span>
              <div className="hr-skills">{emp.skills.map(s => <span className="hr-skill" key={s}>{s}</span>)}</div>
            </div>
          )}
          {tab === 'training' && (
            <div className="hr-trainwrap">
              <span className="hr-drawer__lbl">{t('recentTrain')}</span>
              {[['ISO 9001 Awareness', '2026-02-11'], ['Leadership Essentials', '2025-11-04']].map(([n, d]) => (
                <div className="hr-trainrow" key={n}><Icon name="award" size={16} color="var(--syn-green)" /><strong>{n}</strong><span className="hr-muted">{fmtDate(d, lang)}</span></div>
              ))}
            </div>
          )}
        </div>

        <div className="hr-drawer__foot">
          <Btn variant="secondary" size="md" icon="user-round" onClick={() => goProfile(emp.code)}>{t('viewProfile')}</Btn>
          <Btn variant="primary" size="md" icon="pencil">{t('edit')}</Btn>
        </div>
      </aside>
    </div>
  );
}

function AddModal({ t, open, onClose, onSave }) {
  if (!open) return null;
  return (
    <div className="hr-modal__scrim" onClick={onClose}>
      <div className="hr-modal" onClick={e => e.stopPropagation()}>
        <div className="hr-modal__head"><h3>{t('newEmp')}</h3><button onClick={onClose}><Icon name="x" size={20} /></button></div>
        <form className="hr-mform" onSubmit={e => { e.preventDefault(); onSave(); }}>
          <label>{t('fldName')}<input required placeholder="น.ส. ..." /></label>
          <label>{t('fldNameEn')}<input placeholder="..." /></label>
          <div className="hr-mform__row">
            <label>{t('colDept')}<select>{Object.keys(DEPTS).map(k => <option key={k}>{DEPTS[k].th}</option>)}</select></label>
            <label>{t('colType')}<select><option>{t('tPerm')}</option><option>{t('tProbation')}</option><option>{t('tOutsource')}</option></select></label>
          </div>
          <label>{t('colPos')}<input placeholder="ตำแหน่ง" /></label>
          <p className="hr-mform__note"><Icon name="info" size={14} color="var(--syn-yellow-deep)" />{t('reqApproval')}</p>
          <div className="hr-mform__foot">
            <Btn variant="ghost" size="md" onClick={onClose}>{t('cancel')}</Btn>
            <Btn variant="primary" size="md" icon="check" type="submit">{t('save')}</Btn>
          </div>
        </form>
      </div>
    </div>
  );
}

function App() {
  const [lang, setLang] = React.useState(() => localStorage.getItem('hr_lang') || 'th');
  const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem('hr_rail') === '1');
  const [active, setActive] = React.useState('employees');
  const [openGroups, setOpenGroups] = React.useState({ reports: true, develop: true, ops: true, settings: false });
  const toggleGroup = (id) => setOpenGroups(s => ({ ...s, [id]: !s[id] }));
  const t = makeT(lang);
  React.useEffect(() => { document.documentElement.lang = lang; localStorage.setItem('hr_lang', lang); }, [lang]);
  React.useEffect(() => { localStorage.setItem('hr_rail', collapsed ? '1' : '0'); }, [collapsed]);

  const [list, setList] = React.useState(EMPLOYEES);
  const [query, setQuery] = React.useState('');
  const [dept, setDept] = React.useState('all');
  const [status, setStatus] = React.useState('all');
  const [sort, setSort] = React.useState('code-asc');
  const [view, setView] = React.useState('table');
  const [selected, setSelected] = React.useState([]);
  const [drawer, setDrawer] = React.useState(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [toast, setToast] = React.useState('');

  const rows = React.useMemo(() => {
    let r = list.filter(e => {
      if (dept !== 'all' && e.dept !== dept) return false;
      if (status !== 'all' && e.status !== status) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!(e.code.toLowerCase().includes(q) || e.th.includes(query) || e.en.toLowerCase().includes(q) || e.posTh.includes(query) || e.posEn.toLowerCase().includes(q))) return false;
      }
      return true;
    });
    const by = {
      'code-asc': (a, b) => a.code.localeCompare(b.code),
      'code-desc': (a, b) => b.code.localeCompare(a.code),
      'name-asc': (a, b) => a.th.localeCompare(b.th, 'th'),
      'level-desc': (a, b) => b.pg - a.pg,
      'start-desc': (a, b) => b.start.localeCompare(a.start),
    }[sort];
    return [...r].sort(by);
  }, [list, query, dept, status, sort]);

  const toggle = (code) => setSelected(s => s.includes(code) ? s.filter(c => c !== code) : [...s, code]);
  const allSel = rows.length > 0 && rows.every(e => selected.includes(e.code));
  const toggleAll = () => setSelected(allSel ? [] : rows.map(e => e.code));
  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  return (
    <div className={`brand-syntech hr-app ${collapsed ? 'is-collapsed' : ''}`}>
      <Sidebar t={t} collapsed={collapsed} active={active} setActive={setActive} openGroups={openGroups} toggleGroup={toggleGroup} />
      <div className="hr-main">
        <Topbar t={t} lang={lang} setLang={setLang} collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className="hr-scroll">
          <div className="hr-page hr-page--wide">
            <div className="hr-pagehead">
              <div>
                <h2 className="hr-pagehead__title">{t('empTitle')} <span className="hr-pagehead__count">{list.length}</span></h2>
                <p className="hr-pagehead__sub">{t('empSub')}</p>
              </div>
            </div>

            <Toolbar t={t} lang={lang} query={query} setQuery={setQuery} dept={dept} setDept={setDept}
              status={status} setStatus={setStatus} sort={sort} setSort={setSort} view={view} setView={setView}
              onAdd={() => setAddOpen(true)} onExport={() => flash(lang === 'th' ? 'กำลังส่งออก Excel…' : 'Exporting Excel…')} />

            {selected.length > 0 && (
              <div className="hr-bulkbar">
                <span className="hr-bulkbar__n"><Icon name="check-check" size={16} />{t('selected')} {selected.length} {t('items')}</span>
                <div className="hr-bulkbar__acts">
                  <button onClick={() => flash(t('changeStat'))}><Icon name="refresh-cw" size={15} />{t('changeStat')}</button>
                  <button onClick={() => flash(t('exportXls'))}><Icon name="file-down" size={15} />{t('exportXls')}</button>
                  <button className="is-danger" onClick={() => { setList(l => l.filter(e => !selected.includes(e.code))); setSelected([]); }}><Icon name="trash-2" size={15} />{t('del')}</button>
                </div>
                <button className="hr-bulkbar__clear" onClick={() => setSelected([])}>{t('clearSel')}</button>
              </div>
            )}

            {view === 'table'
              ? <Table t={t} lang={lang} rows={rows} selected={selected} toggle={toggle} toggleAll={toggleAll} allSel={allSel} onOpen={setDrawer} />
              : <Grid t={t} lang={lang} rows={rows} onOpen={setDrawer} />}

            <div className="hr-pagefoot">{t('showing')} {rows.length} {t('ofTotal')} {list.length} {t('people')}</div>
          </div>
        </div>
      </div>
      <Drawer t={t} lang={lang} emp={drawer} onClose={() => setDrawer(null)} />
      <AddModal t={t} open={addOpen} onClose={() => setAddOpen(false)} onSave={() => { setAddOpen(false); flash(lang === 'th' ? 'ส่งคำขอเพิ่มพนักงานแล้ว รออนุมัติ' : 'Submitted for approval'); }} />
      {toast && <div className="hr-toast"><Icon name="check-circle" size={17} color="#fff" />{toast}</div>}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
