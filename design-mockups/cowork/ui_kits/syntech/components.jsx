/* SYNTECH UI Kit — atoms, header, footer (shared via window) */

function Icon({ name, size = 20, color = 'currentColor', sw = 2, style }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (window.lucide && ref.current) {
      ref.current.innerHTML = '';
      const el = document.createElement('i');
      el.setAttribute('data-lucide', name);
      ref.current.appendChild(el);
      window.lucide.createIcons({
        attrs: { width: size, height: size, stroke: color, 'stroke-width': sw },
        nameAttr: 'data-lucide',
      });
    }
  });
  return <span ref={ref} style={{ display: 'inline-flex', width: size, height: size, ...style }} />;
}

function STButton({ variant = 'primary', children, onClick, icon }) {
  return (
    <button className={`st-btn st-btn--${variant}`} onClick={onClick}>
      {children}
      {icon && <Icon name={icon} size={17} />}
    </button>
  );
}

function STLogo({ height = 30 }) {
  return <img src="../../assets/logos/syntech-wordmark.png" alt="SYNTECH" style={{ height, display: 'block' }} />;
}

function STHeader({ onQuote }) {
  const [open, setOpen] = React.useState(false);
  const nav = [['Capabilities', '#cap'], ['Industries', '#ind'], ['Process', '#proc'], ['About', '#about']];
  return (
    <header className="st-header">
      <div className="st-container st-header__row">
        <a href="#top" className="st-header__brand"><STLogo height={28} /></a>
        <nav className="st-header__nav">
          {nav.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
        </nav>
        <div className="st-header__actions">
          <a href="#" className="st-header__lang">TH</a>
          <STButton variant="primary" onClick={onQuote} icon="arrow-right">Get a quote</STButton>
        </div>
        <button className="st-header__burger" onClick={() => setOpen(!open)} aria-label="Menu">
          <Icon name={open ? 'x' : 'menu'} size={22} />
        </button>
      </div>
      {open && (
        <div className="st-header__mobile">
          {nav.map(([label, href]) => <a key={label} href={href} onClick={() => setOpen(false)}>{label}</a>)}
          <STButton variant="primary" onClick={() => { setOpen(false); onQuote(); }}>Get a quote</STButton>
        </div>
      )}
    </header>
  );
}

function STFooter() {
  const cols = [
    ['Company', ['About', 'Careers', 'News', 'Contact']],
    ['Capabilities', ['Engineering design', 'Prototyping', 'Mass production', 'Testing & QA']],
    ['Industries', ['Automotive', 'Smart city', 'Healthtech', 'Energy']],
  ];
  return (
    <footer className="st-footer">
      <div className="st-container st-footer__grid">
        <div className="st-footer__brand">
          <STLogo height={26} />
          <p>Synergy with possible — tech solution.<br/>Research & develop of turnkey electronics, IoT and healthcare products, from prototype to mass production.</p>
          <div className="st-footer__loc"><Icon name="map-pin" size={15} color="#FFD20A" /> Pathumthani, Thailand</div>
        </div>
        {cols.map(([h, items]) => (
          <div key={h} className="st-footer__col">
            <h5>{h}</h5>
            {items.map(i => <a key={i} href="#">{i}</a>)}
          </div>
        ))}
      </div>
      <div className="st-container st-footer__bar">
        <span>© 2025 Synergy Technology Co., Ltd. — a SYNERGY GROUP company</span>
        <span className="st-footer__legal">Privacy · Terms</span>
      </div>
    </footer>
  );
}

Object.assign(window, { Icon, STButton, STLogo, STHeader, STFooter });
