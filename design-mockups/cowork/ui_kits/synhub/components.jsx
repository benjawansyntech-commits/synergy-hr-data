/* SYNHUB UI Kit — atoms, header, footer */

function Icon({ name, size = 20, color = 'currentColor', sw = 2.25 }) {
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

function SHButton({ variant = 'primary', children, onClick, icon }) {
  return <button className={`sh-btn sh-btn--${variant}`} onClick={onClick}>{children}{icon && <Icon name={icon} size={18} />}</button>;
}

function SHLogo({ height = 30 }) {
  return <img src="../../assets/logos/synhub-wordmark.png" alt="SYNHUB" style={{ height, display: 'block' }} />;
}

function SHHeader({ onApply }) {
  const [open, setOpen] = React.useState(false);
  const nav = [['Programs', '#programs'], ['Community', '#community'], ['Events', '#events'], ['Space', '#space']];
  return (
    <header className="sh-header">
      <div className="sh-container sh-header__row">
        <a href="#top" className="sh-header__brand"><SHLogo height={30} /></a>
        <nav className="sh-header__nav">{nav.map(([l, h]) => <a key={l} href={h}>{l}</a>)}</nav>
        <div className="sh-header__actions">
          <a href="#" className="sh-header__login">Member login</a>
          <SHButton variant="primary" onClick={onApply}>Apply now</SHButton>
        </div>
        <button className="sh-header__burger" onClick={() => setOpen(!open)}><Icon name={open ? 'x' : 'menu'} size={24} /></button>
      </div>
      {open && <div className="sh-header__mobile">{nav.map(([l, h]) => <a key={l} href={h} onClick={() => setOpen(false)}>{l}</a>)}<SHButton variant="primary" onClick={() => { setOpen(false); onApply(); }}>Apply now</SHButton></div>}
    </header>
  );
}

function SHFooter() {
  return (
    <footer className="sh-footer">
      <div className="sh-container sh-footer__top">
        <div className="sh-footer__brand">
          <SHLogo height={30} />
          <p>Where Thailand's founders build what's next. Incubation, acceleration, consultancy and studio space for Innovation-Driven Enterprises.</p>
          <div className="sh-footer__social">
            {['globe', 'mail', 'message-circle', 'youtube'].map(s => <a key={s} href="#" aria-label={s}><Icon name={s} size={18} color="#fff" /></a>)}
          </div>
        </div>
        <div className="sh-footer__cols">
          {[['Programs', ['Incubator', 'Accelerator', 'Consultancy', 'Studio space']], ['Community', ['Founders', 'Mentors', 'Investors', 'Events']], ['Group', ['SYNERGY GROUP', 'SYNTECH', 'KUSTO & CO', 'Contact']]].map(([h, items]) => (
            <div key={h}><h5>{h}</h5>{items.map(i => <a key={i} href="#">{i}</a>)}</div>
          ))}
        </div>
      </div>
      <div className="sh-container sh-footer__bar"><span>© 2025 Synergy Innovation — a SYNERGY GROUP company · Pathumthani</span></div>
    </footer>
  );
}

Object.assign(window, { Icon, SHButton, SHLogo, SHHeader, SHFooter });
