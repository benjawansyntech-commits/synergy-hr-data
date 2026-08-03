/* SYNHUB UI Kit — sections + app */

function Hero({ onApply }) {
  return (
    <section className="sh-hero" id="top">
      <div className="sh-hero__blob sh-hero__blob--1"></div>
      <div className="sh-hero__blob sh-hero__blob--2"></div>
      <div className="sh-container sh-hero__inner">
        <span className="sh-pill"><span className="sh-pill__dot"></span>Cohort 7 — applications open</span>
        <h1 className="sh-hero__title">พื้นที่ของคน<br/>สร้างสตาร์ทอัพ</h1>
        <p className="sh-hero__lead">Where founders build what's next. Incubation, acceleration, consultancy and a studio space for Innovation-Driven Enterprises.</p>
        <div className="sh-hero__cta">
          <SHButton variant="primary" onClick={onApply} icon="arrow-right">Apply to join</SHButton>
          <SHButton variant="ghost" icon="calendar">Upcoming events</SHButton>
        </div>
        <div className="sh-hero__stats">
          {[['120+', 'Startups incubated'], ['฿480M', 'Funding raised'], ['60+', 'Mentors & partners']].map(([n, l]) => (
            <div key={l}><strong>{n}</strong><span>{l}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}

const PROGRAMS = {
  Incubator: ['ic-rocket', 'For idea→MVP teams', '12-week structured programme with mentorship, workspace and a small grant.'],
  Accelerator: ['trending-up', 'For traction-stage startups', 'Investor readiness, growth playbooks and demo-day access.'],
  Consultancy: ['lightbulb', 'For corporates & SMEs', 'Innovation sprints and digi-tech advisory from the SYNERGY network.'],
  Studio: ['layout-grid', 'For builders who need space', 'Co-working desks, meeting rooms and a prototyping studio downtown.'],
};
const PROG_ICONS = { Incubator: 'rocket', Accelerator: 'trending-up', Consultancy: 'lightbulb', Studio: 'layout-grid' };

function Programs({ onApply }) {
  const keys = Object.keys(PROGRAMS);
  const [active, setActive] = React.useState(keys[0]);
  const [, tag, desc] = PROGRAMS[active];
  return (
    <section className="sh-section" id="programs">
      <div className="sh-container">
        <div className="sh-head"><span className="sh-eyebrow">Programs</span><h2>Four ways to build with us</h2></div>
        <div className="sh-prog">
          <div className="sh-prog__tabs">
            {keys.map(k => (
              <button key={k} className={`sh-prog__tab ${active === k ? 'is-active' : ''}`} onClick={() => setActive(k)}>
                <span className="sh-prog__ico"><Icon name={PROG_ICONS[k]} size={20} color={active === k ? '#fff' : '#00A0DC'} /></span>{k}
              </button>
            ))}
          </div>
          <div className="sh-prog__panel">
            <span className="sh-prog__tag">{tag}</span>
            <h3>{active}</h3>
            <p>{desc}</p>
            <SHButton variant="primary" onClick={onApply} icon="arrow-right">Apply for {active}</SHButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function Community() {
  const logos = ['Seedstars', 'AIS', 'depa', 'NIA', 'SCB10X', 'True', 'Krungsri', 'Bualuang'];
  return (
    <section className="sh-section sh-section--green" id="community">
      <div className="sh-container">
        <div className="sh-head sh-head--center"><span className="sh-eyebrow sh-eyebrow--light">Community</span><h2>Backed by a network that ships</h2></div>
        <div className="sh-partners">{logos.map(l => <div className="sh-partner" key={l}>{l}</div>)}</div>
      </div>
    </section>
  );
}

const EVENTS = [
  ['JUN 14', 'Founder Friday: Fundraising 101', 'Workshop · 18:00', 'rocket'],
  ['JUN 22', 'Cohort 7 Demo Day', 'Showcase · 13:00', 'presentation'],
  ['JUL 03', 'HealthTech Meetup', 'Networking · 17:30', 'heart-pulse'],
];

function Events() {
  return (
    <section className="sh-section" id="events">
      <div className="sh-container">
        <div className="sh-head sh-head--row"><div><span className="sh-eyebrow">Events</span><h2>What's on at the hub</h2></div><SHButton variant="ghost" icon="arrow-up-right">Full calendar</SHButton></div>
        <div className="sh-events">
          {EVENTS.map(([d, t, m, ic]) => {
            const [mo, day] = d.split(' ');
            return (
              <article className="sh-event" key={t}>
                <div className="sh-event__date"><span>{mo}</span><strong>{day}</strong></div>
                <div className="sh-event__body"><div className="sh-event__ic"><Icon name={ic} size={18} color="#00A0DC" /></div><h4>{t}</h4><p>{m}</p></div>
                <button className="sh-event__rsvp">RSVP<Icon name="arrow-right" size={15} /></button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ApplyModal({ open, onClose }) {
  const [step, setStep] = React.useState(0);
  React.useEffect(() => { if (open) setStep(0); }, [open]);
  if (!open) return null;
  return (
    <div className="sh-modal__scrim" onClick={onClose}>
      <div className="sh-modal" onClick={e => e.stopPropagation()}>
        <button className="sh-modal__close" onClick={onClose}><Icon name="x" size={20} /></button>
        {step === 0 ? (
          <>
            <span className="sh-pill sh-pill--static"><span className="sh-pill__dot"></span>Cohort 7</span>
            <h3 className="sh-modal__title">Apply to SYNHUB</h3>
            <form className="sh-form" onSubmit={e => { e.preventDefault(); setStep(1); }}>
              <div className="sh-form__row">
                <label>Founder name<input required placeholder="Your name" /></label>
                <label>Email<input required type="email" placeholder="you@startup.co" /></label>
              </div>
              <label>Startup<input required placeholder="What are you building?" /></label>
              <label>Program<select><option>Incubator</option><option>Accelerator</option><option>Consultancy</option><option>Studio space</option></select></label>
              <SHButton variant="primary" icon="arrow-right">Submit application</SHButton>
            </form>
          </>
        ) : (
          <div className="sh-modal__done">
            <div className="sh-modal__check"><Icon name="check" size={32} color="#fff" /></div>
            <h3 className="sh-modal__title">You're in the queue! 🚀</h3>
            <p>Our team reviews applications weekly. Watch your inbox for next steps.</p>
            <SHButton variant="primary" onClick={onClose}>Done</SHButton>
          </div>
        )}
      </div>
    </div>
  );
}

function App() {
  const [apply, setApply] = React.useState(false);
  const open = () => setApply(true);
  return (
    <div className="brand-synhub sh-page">
      <SHHeader onApply={open} />
      <Hero onApply={open} />
      <Programs onApply={open} />
      <Community />
      <Events />
      <SHFooter />
      <ApplyModal open={apply} onClose={() => setApply(false)} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
