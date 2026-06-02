/* KUSTO & CO UI Kit — sections + app */

function Hero({ onOrder }) {
  return (
    <section className="k-hero" id="top">
      <div className="k-container k-hero__inner">
        <div className="k-hero__copy">
          <span className="k-eyebrow">Eco-friendly café · est. 2025</span>
          <h1 className="k-hero__title">กาแฟคั่วสด<br/>ทุกเช้า</h1>
          <p className="k-hero__lead">Slow mornings, single-origin beans roasted in-house, and a space that's kinder to the planet. fresh-roasted every morning.</p>
          <div className="k-hero__cta">
            <KBtn variant="primary" onClick={onOrder} icon="arrow-right">Order ahead</KBtn>
            <KBtn variant="text">View the menu</KBtn>
          </div>
        </div>
        <image-slot id="kusto-hero" class="k-hero__img" shape="rounded" radius="6" placeholder="Drop a café photo"></image-slot>
      </div>
    </section>
  );
}

const MENU = {
  Coffee: [['Espresso', 'เอสเพรสโซ่', 65], ['Flat White', 'แฟลตไวต์', 95], ['Single-origin V60', 'ดริปกาแฟ', 120], ['Iced Latte', 'ลาเต้เย็น', 105]],
  Tea: [['Jasmine Green', 'ชาเขียวมะลิ', 80], ['Thai Oolong', 'ชาอู่หลง', 90], ['Lemongrass Tisane', 'ตะไคร้', 85]],
  Pastry: [['Almond Croissant', 'ครัวซองต์อัลมอนด์', 110], ['Banana Bread', 'ขนมปังกล้วย', 85], ['Sourdough Toast', 'ขนมปังซาวร์โดว์', 95]],
  Cold: [['Cold Brew', 'โคลด์บรูว์', 110], ['Matcha Tonic', 'มัทฉะโทนิค', 125], ['House Kombucha', 'คอมบูชา', 95]],
};

function Menu({ onOrder }) {
  const cats = Object.keys(MENU);
  const [cat, setCat] = React.useState(cats[0]);
  return (
    <section className="k-section" id="menu">
      <div className="k-container">
        <div className="k-section__head"><span className="k-eyebrow">Menu</span><h2>What's brewing</h2></div>
        <div className="k-menu__tabs">
          {cats.map(c => <button key={c} className={`k-menu__tab ${cat === c ? 'is-active' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <div className="k-menu__list">
          {MENU[cat].map(([en, th, price]) => (
            <div className="k-menu__item" key={en}>
              <div className="k-menu__name"><span className="k-menu__en">{en}</span><span className="k-menu__th">{th}</span></div>
              <div className="k-menu__dots"></div>
              <span className="k-menu__price">฿{price}</span>
            </div>
          ))}
        </div>
        <div className="k-menu__foot"><KBtn variant="outline" onClick={onOrder} icon="arrow-right">Order ahead for pickup</KBtn></div>
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="k-section k-section--paper" id="story">
      <div className="k-container k-story">
        <image-slot id="kusto-story" class="k-story__img" shape="rounded" radius="6" placeholder="Drop an interior photo"></image-slot>
        <div className="k-story__copy">
          <span className="k-eyebrow">Our story</span>
          <h2>A downtown room that slows you down</h2>
          <p>We started KUSTO & CO to make good coffee feel unhurried — beans roasted in small batches, ceramics from local makers, and plants in every corner. It doubles as an event space for the neighbourhood.</p>
          <KBtn variant="text" icon="arrow-up-right">Read more</KBtn>
        </div>
      </div>
    </section>
  );
}

const ECO = [
  ['leaf', 'Compostable everything', 'Cups, lids and straws that break down — no single-use plastic.'],
  ['recycle', 'Spent-grounds program', 'We give used coffee grounds to local urban gardens.'],
  ['milk', 'Local & plant-based', 'Dairy from nearby farms; oat and almond always on the bar.'],
];

function Eco() {
  return (
    <section className="k-section" id="eco">
      <div className="k-container">
        <div className="k-section__head k-section__head--center"><span className="k-eyebrow">Sustainability</span><h2>Kinder to the planet</h2></div>
        <div className="k-eco">
          {ECO.map(([ic, t, d]) => (
            <div className="k-eco__item" key={t}>
              <Icon name={ic} size={26} color="#161310" sw={1.4} />
              <h4>{t}</h4>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Visit() {
  return (
    <section className="k-section k-section--paper" id="visit">
      <div className="k-container k-visit">
        <div className="k-visit__copy">
          <span className="k-eyebrow">Visit</span>
          <h2>Find us downtown</h2>
          <dl className="k-visit__info">
            <div><dt><Icon name="map-pin" size={17} sw={1.5} /></dt><dd>128 Sukhumvit Soi 33, Bangkok</dd></div>
            <div><dt><Icon name="clock" size={17} sw={1.5} /></dt><dd>Mon–Sun · 7:00–20:00</dd></div>
            <div><dt><Icon name="phone" size={17} sw={1.5} /></dt><dd>+66 2 000 0000</dd></div>
          </dl>
          <KBtn variant="primary" icon="arrow-right">Book the event space</KBtn>
        </div>
        <image-slot id="kusto-map" class="k-visit__img" shape="rounded" radius="6" placeholder="Drop a map / storefront photo"></image-slot>
      </div>
    </section>
  );
}

function OrderSheet({ open, onClose }) {
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { if (open) setDone(false); }, [open]);
  if (!open) return null;
  return (
    <div className="k-sheet__scrim" onClick={onClose}>
      <div className="k-sheet" onClick={e => e.stopPropagation()}>
        <button className="k-sheet__close" onClick={onClose}><Icon name="x" size={20} /></button>
        {done ? (
          <div className="k-sheet__done">
            <Icon name="check-circle" size={40} color="#161310" sw={1.4} />
            <h3>Order placed</h3>
            <p>We'll have it ready at the bar in about 12 minutes. See you soon.</p>
            <KBtn variant="primary" onClick={onClose}>Done</KBtn>
          </div>
        ) : (
          <>
            <h3 className="k-sheet__title">Order ahead</h3>
            <p className="k-sheet__sub">Pick up at 128 Sukhumvit Soi 33</p>
            <form className="k-form" onSubmit={e => { e.preventDefault(); setDone(true); }}>
              <label>Name<input required placeholder="Your name" /></label>
              <label>Drink<select><option>Flat White · ฿95</option><option>Single-origin V60 · ฿120</option><option>Cold Brew · ฿110</option><option>Matcha Tonic · ฿125</option></select></label>
              <label>Pickup time<select><option>As soon as possible</option><option>In 30 minutes</option><option>In 1 hour</option></select></label>
              <KBtn variant="primary" icon="arrow-right">Place order</KBtn>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function App() {
  const [order, setOrder] = React.useState(false);
  const open = () => setOrder(true);
  return (
    <div className="brand-kusto k-page">
      <KHeader onOrder={open} />
      <Hero onOrder={open} />
      <Menu onOrder={open} />
      <Story />
      <Eco />
      <Visit />
      <KFooter />
      <OrderSheet open={order} onClose={() => setOrder(false)} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
