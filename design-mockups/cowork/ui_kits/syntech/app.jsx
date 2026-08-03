/* SYNTECH UI Kit — page sections + app */

function Hero({ onQuote }) {
  return (
    <section className="st-hero" id="top">
      <div className="st-container st-hero__inner">
        <div className="st-hero__copy">
          <div className="st-eyebrow">Smart Electronic Solutions · B2B</div>
          <h1 className="st-hero__title">จากต้นแบบ<br/>สู่สายการผลิตจริง</h1>
          <p className="st-hero__lead">Engineering design, rapid prototyping and high-mix low-volume mass production for automotive, smart city, healthtech, energy and industrial clients.</p>
          <div className="st-hero__cta">
            <STButton variant="primary" onClick={onQuote} icon="arrow-right">เริ่มต้นโครงการ</STButton>
            <STButton variant="outline" icon="play">Watch the line</STButton>
          </div>
          <div className="st-hero__stats">
            {[['250+', 'Products shipped'], ['15+', 'Years engineering'], ['ISO', '9001 certified']].map(([n, l]) => (
              <div key={l}><strong>{n}</strong><span>{l}</span></div>
            ))}
          </div>
        </div>
        <div className="st-hero__art">
          <img src="../../assets/logos/syntech-mark.png" alt="" className="st-hero__mark" />
        </div>
      </div>
    </section>
  );
}

const CAPS = [
  ['pencil-ruler', 'Engineering design', 'Schematic, PCB layout, mechanical & firmware co-design under one roof.'],
  ['box', 'Rapid prototyping', 'Working prototypes in weeks — iterate fast, validate early.'],
  ['factory', 'Mass production', 'High-mix, low-volume manufacturing built to spec and traceable.'],
  ['shield-check', 'Testing & QA', 'Functional, environmental and compliance testing in-house.'],
];

function Capabilities() {
  return (
    <section className="st-section" id="cap">
      <div className="st-container">
        <div className="st-section__head">
          <div className="st-eyebrow">Capabilities</div>
          <h2 className="st-section__title">One partner, end to end</h2>
        </div>
        <div className="st-cap-grid">
          {CAPS.map(([ic, t, d], i) => (
            <article className="st-cap" key={t}>
              <div className="st-cap__ico"><Icon name={ic} size={22} color="#286E50" /></div>
              <h3>{t}</h3>
              <p>{d}</p>
              <span className="st-cap__num">0{i + 1}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const INDUSTRIES = {
  Automotive: ['ECU & sensor modules', 'In-cabin electronics', 'EV charging controllers'],
  'Smart city': ['IoT gateways', 'Environmental sensing', 'Smart metering'],
  Healthtech: ['Patient monitoring', 'Diagnostic devices', 'Wearable sensors'],
  Energy: ['BMS & inverters', 'Grid monitoring', 'Solar optimisers'],
};

function Industries() {
  const keys = Object.keys(INDUSTRIES);
  const [active, setActive] = React.useState(keys[0]);
  return (
    <section className="st-section st-section--tint" id="ind">
      <div className="st-container">
        <div className="st-section__head">
          <div className="st-eyebrow">Industries</div>
          <h2 className="st-section__title">Built for demanding sectors</h2>
        </div>
        <div className="st-ind">
          <div className="st-ind__tabs">
            {keys.map(k => (
              <button key={k} className={`st-ind__tab ${active === k ? 'is-active' : ''}`} onClick={() => setActive(k)}>
                {k}<Icon name="chevron-right" size={16} />
              </button>
            ))}
          </div>
          <div className="st-ind__panel">
            <h3>{active}</h3>
            <ul>
              {INDUSTRIES[active].map(x => (
                <li key={x}><Icon name="check" size={17} color="#286E50" />{x}</li>
              ))}
            </ul>
            <STButton variant="ghost" icon="arrow-up-right">Case studies</STButton>
          </div>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ['Discover', 'Requirements, constraints, target cost & volume.'],
  ['Design', 'Schematic, layout, mechanical, firmware.'],
  ['Prototype', 'Build, bring-up, validate, iterate.'],
  ['Produce', 'NPI, pilot run, scale to mass production.'],
];

function Process() {
  return (
    <section className="st-section" id="proc">
      <div className="st-container">
        <div className="st-section__head">
          <div className="st-eyebrow">Process</div>
          <h2 className="st-section__title">A clear path to the line</h2>
        </div>
        <div className="st-steps">
          {STEPS.map(([t, d], i) => (
            <div className="st-step" key={t}>
              <div className="st-step__n">{i + 1}</div>
              <h4>{t}</h4>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA({ onQuote }) {
  return (
    <section className="st-cta" id="about">
      <div className="st-container st-cta__inner">
        <div>
          <h2>พร้อมเปลี่ยนไอเดียให้เป็นผลิตภัณฑ์?</h2>
          <p>Tell us about your product. We'll scope it from prototype to production.</p>
        </div>
        <STButton variant="accent" onClick={onQuote} icon="arrow-right">Get a quote</STButton>
      </div>
    </section>
  );
}

function QuoteDrawer({ open, onClose }) {
  const [sent, setSent] = React.useState(false);
  React.useEffect(() => { if (open) setSent(false); }, [open]);
  if (!open) return null;
  return (
    <div className="st-drawer__scrim" onClick={onClose}>
      <aside className="st-drawer" onClick={e => e.stopPropagation()}>
        <div className="st-drawer__head">
          <h3>{sent ? 'Thank you' : 'Request a quote'}</h3>
          <button onClick={onClose} className="st-drawer__close"><Icon name="x" size={20} /></button>
        </div>
        {sent ? (
          <div className="st-drawer__done">
            <div className="st-drawer__check"><Icon name="check" size={30} color="#fff" /></div>
            <p>We've received your request and will reply within one business day.</p>
            <STButton variant="outline" onClick={onClose}>Close</STButton>
          </div>
        ) : (
          <form className="st-form" onSubmit={e => { e.preventDefault(); setSent(true); }}>
            <label>ชื่อบริษัท / Company<input required placeholder="Acme Co., Ltd." /></label>
            <label>อีเมล / Email<input required type="email" placeholder="you@company.com" /></label>
            <label>Project type
              <select><option>New product design</option><option>Prototyping only</option><option>Mass production</option><option>Testing & QA</option></select>
            </label>
            <label>รายละเอียด / Brief<textarea rows="3" placeholder="What are you building?"></textarea></label>
            <STButton variant="primary" icon="send">Submit request</STButton>
          </form>
        )}
      </aside>
    </div>
  );
}

function App() {
  const [quote, setQuote] = React.useState(false);
  const openQuote = () => setQuote(true);
  return (
    <div className="brand-syntech st-page">
      <STHeader onQuote={openQuote} />
      <Hero onQuote={openQuote} />
      <Capabilities />
      <Industries />
      <Process />
      <CTA onQuote={openQuote} />
      <STFooter />
      <QuoteDrawer open={quote} onClose={() => setQuote(false)} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
