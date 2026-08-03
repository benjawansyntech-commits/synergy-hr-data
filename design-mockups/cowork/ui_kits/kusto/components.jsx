/* KUSTO & CO UI Kit — atoms, header, footer */

function Icon({ name, size = 20, color = 'currentColor', sw = 1.6 }) {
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
  return <span ref={ref} style={{ display: 'inline-flex', width: size, height: size }} />;
}

function KBtn({ variant = 'primary', children, onClick, icon }) {
  return <button className={`k-btn k-btn--${variant}`} onClick={onClick}>{children}{icon && <Icon name={icon} size={16} />}</button>;
}

function KHeader({ onOrder }) {
  const [open, setOpen] = React.useState(false);
  const nav = [['Menu', '#menu'], ['Our story', '#story'], ['Sustainability', '#eco'], ['Visit', '#visit']];
  return (
    <header className="k-header">
      <div className="k-container k-header__row">
        <button className="k-header__burger" onClick={() => setOpen(!open)}><Icon name={open ? 'x' : 'menu'} size={22} /></button>
        <nav className="k-header__nav k-header__nav--left">{nav.slice(0, 2).map(([l, h]) => <a key={l} href={h}>{l}</a>)}</nav>
        <a href="#top" className="k-header__brand"><img src="../../assets/logos/kusto-lockup.png" alt="KUSTO & CO" /></a>
        <nav className="k-header__nav k-header__nav--right">{nav.slice(2).map(([l, h]) => <a key={l} href={h}>{l}</a>)}</nav>
        <div className="k-header__actions"><KBtn variant="outline" onClick={onOrder}>Order ahead</KBtn></div>
      </div>
      {open && <div className="k-header__mobile">{nav.map(([l, h]) => <a key={l} href={h} onClick={() => setOpen(false)}>{l}</a>)}<KBtn variant="primary" onClick={() => { setOpen(false); onOrder(); }}>Order ahead</KBtn></div>}
    </header>
  );
}

function KFooter() {
  return (
    <footer className="k-footer">
      <div className="k-container k-footer__inner">
        <div className="k-footer__brand">
          <img src="../../assets/logos/kusto-lockup.png" alt="KUSTO & CO" />
          <p>Fresh-roasted every morning, kinder to the planet.<br/>Downtown café & event services.</p>
        </div>
        <div className="k-footer__cols">
          <div><h5>Visit</h5><a href="#">Sukhumvit, Bangkok</a><a href="#">Mon–Sun · 7:00–20:00</a></div>
          <div><h5>Follow</h5><a href="#">Instagram</a><a href="#">Facebook</a><a href="#">LINE</a></div>
          <div><h5>Group</h5><a href="#">SYNERGY GROUP</a><a href="#">Events & catering</a><a href="#">Contact</a></div>
        </div>
      </div>
      <div className="k-container k-footer__bar"><span>© 2025 KUSTO & CO — a SYNERGY GROUP company</span><span>Privacy · Terms</span></div>
    </footer>
  );
}

Object.assign(window, { Icon, KBtn, KHeader, KFooter });
