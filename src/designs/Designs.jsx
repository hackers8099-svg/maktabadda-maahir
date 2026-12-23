import { useEffect, useState } from 'react';
import Nav from '../components/Nav.jsx';
import Hero from '../components/Hero.jsx';
import BookList from '../components/BookList.jsx';
import BookModal from '../components/BookModal.jsx';
import PaySheet from '../components/PaySheet.jsx';
import Book3D from '../components/Book3D.jsx';
import { IcBag, IcBook, IcSearch, Stars } from '../components/Icons.jsx';
import { BOOKS, money } from '../data/books.js';
import { I18N, LANGS, isRtl } from '../i18n.js';
import { useTheme } from '../lib/useTheme.js';
import { useWidth } from '../lib/useWidth.js';
import { D6, D7, D8, D9, D10 } from './Designs2.jsx';

const DESIGNS = [
  { n: 1, name: 'Glass',  d: 'Muraayad Apple ah — kan hadda' },
  { n: 2, name: 'Bento',  d: 'Sanduuqyo kala weyn, sida bogga Apple' },
  { n: 3, name: 'Swiss',  d: 'Fudud, xariiqyo, qoraal weyn, hadh la\'aan' },
  { n: 4, name: 'Qaanso', d: 'Bunni madow, qaanso Islaami ah sida poster-ka' },
  { n: 5, name: 'Clay',   d: 'Jilicsan oo ciyaar leh — carruurta ayuu ku habboon yahay' },
  { n: 6, name: 'Warqad', d: 'Warqad la daabacay — shaabad, xarriiq qalin, kaararka buugaagta' },
  { n: 7, name: 'Armaajo', d: 'Armaajo dhab ah — buug ka soo jiid, faahfaahin ayaa hoos ka soo baxda' },
  { n: 8, name: 'Majallad', d: 'Majallad — tiro weyn, oraah, liiska cadadka' },
  { n: 9, name: 'Daftar', d: 'Buug-qoraal — marker, qalin gacan, sawirro dhejis ah' },
  { n: 10, name: 'Deggan', d: 'Qol akhris deggan — salaan, sii wad akhriska, liis fudud' },
];

// extra words the designs need
const X = {
  ar: { offline: 'اقرأ بدون إنترنت', offlineSub: 'حمّل الكتاب مرة واحدة واقرأه في أي مكان', all: 'كل الكتب', new: 'جديد', featured: 'كتاب الأسبوع', cats: 'الأقسام', listen: 'استمع' },
  en: { offline: 'Read offline', offlineSub: 'Download once, read anywhere', all: 'All books', new: 'New', featured: 'Book of the week', cats: 'Categories', listen: 'Listen' },
  so: { offline: 'Akhri internet la\'aan', offlineSub: 'Hal mar soo deji, meel kasta ka akhri', all: 'Dhammaan buugaagta', new: 'Cusub', featured: 'Buugga toddobaadka', cats: 'Qaybaha', listen: 'Dhagayso' },
};

function Lang({ lang, setLang, className = '' }) {
  return (
    <div className={'lang ' + className}>
      {LANGS.map((l) => <button key={l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)}>{l.label}</button>)}
    </div>
  );
}

function CartBtn({ count, onClick, className = '' }) {
  return (
    <button className={'cartbtn ' + className} onClick={onClick} aria-label="cart">
      <IcBag />{count > 0 && <span className="cnt" key={count}>{count}</span>}
    </button>
  );
}

/* ---------- 1 · GLASS (the current site) ---------- */
function D1(p) {
  const [theme, toggle] = useTheme();
  return (
    <div className="app" dir={p.dir}>
      <div className="bg"><div className="blob b1" /><div className="blob b2" /><div className="blob b3" /></div>
      <Nav T={p.T} lang={p.lang} setLang={p.setLang} cartCount={p.cart.length} onCart={p.onCart} theme={theme} onTheme={toggle} />
      <main>
        <Hero T={p.T} lang={p.lang} featured={BOOKS[0]} onOpen={p.onOpen} />
        <BookList T={p.T} lang={p.lang} inCart={p.inCart} toggleCart={p.toggleCart} onOpen={p.onOpen} />
      </main>
    </div>
  );
}

/* ---------- 2 · BENTO ---------- */
function D2({ T, x, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const narrow = useWidth() < 700;
  const f = BOOKS[0];
  return (
    <div className="d2" dir={dir}>
      <header className="d2-top">
        <div className="d2-brand"><span className="d2-mark"><IcBook /></span><b>{T.brand}</b></div>
        <nav className="d2-links">{T.nav.slice(0, 3).map((n) => <a key={n} href="#d2">{n}</a>)}</nav>
        <div className="d2-tools"><Lang lang={lang} setLang={setLang} /><CartBtn count={cart.length} onClick={onCart} /></div>
      </header>

      <div className="bento" id="d2" key={lang}>
        <section className="tile big" style={{ '--i': 0 }}>
          <div className="big-text">
            <span className="pill">{x.featured}</span>
            <h1>{T.title}</h1>
            <p>{T.sub}</p>
            <button className="d2-btn" onClick={() => onOpen(f)}>{T.cta2}</button>
          </div>
          <div className="big-book"><Book3D book={f} w={narrow ? 130 : 180} lang={lang} T={T} hov delay={0.2} onClick={() => onOpen(f)} /></div>
        </section>
        <section className="tile stat orange" style={{ '--i': 1 }}><b>{T.stats[0][0]}</b><span>{T.stats[0][1]}</span></section>
        <section className="tile stat brown" style={{ '--i': 2 }}><b>{T.stats[1][0]}</b><span>{T.stats[1][1]}</span></section>
        <section className="tile wide cats" style={{ '--i': 3 }}>
          <h3>{x.cats}</h3>
          <div className="cat-row">{Object.entries(T.cats).slice(1).map(([id, l]) => <span key={id}>{l}</span>)}</div>
        </section>
        {BOOKS.slice(1, 5).map((b, i) => (
          <section className="tile book" key={b.id} style={{ '--i': 4 + i }} onClick={() => onOpen(b)}>
            <Book3D book={b} w={92} lang={lang} T={T} delay={0.3 + i * 0.08} />
            <div className="bk-meta"><h4>{b.t[lang]}</h4><span>{money(b.price)}</span></div>
            <button className={'d2-add' + (inCart(b.id) ? ' on' : '')} onClick={(e) => { e.stopPropagation(); toggleCart(b.id); }}>{inCart(b.id) ? '✓' : '+'}</button>
          </section>
        ))}
        <section className="tile wide offline" style={{ '--i': 8 }}>
          <div><h3>{x.offline}</h3><p>{x.offlineSub}</p></div>
          <span className="dl"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg></span>
        </section>
        {BOOKS.slice(5).map((b, i) => (
          <section className="tile book" key={b.id} style={{ '--i': 9 + i }} onClick={() => onOpen(b)}>
            <Book3D book={b} w={92} lang={lang} T={T} delay={0.5 + i * 0.08} />
            <div className="bk-meta"><h4>{b.t[lang]}</h4><span>{money(b.price)}</span></div>
            <button className={'d2-add' + (inCart(b.id) ? ' on' : '')} onClick={(e) => { e.stopPropagation(); toggleCart(b.id); }}>{inCart(b.id) ? '✓' : '+'}</button>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ---------- 3 · SWISS ---------- */
function D3({ T, x, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  return (
    <div className="d3" dir={dir}>
      <header className="d3-top">
        <b>{T.brand}</b>
        <nav>{T.nav.map((n) => <a key={n} href="#d3">{n}</a>)}</nav>
        <Lang lang={lang} setLang={setLang} className="flat" />
        <CartBtn count={cart.length} onClick={onCart} className="flat" />
      </header>
      <section className="d3-hero" key={lang}>
        <div className="d3-num">01</div>
        <h1>{T.title}</h1>
        <div className="d3-side">
          <p>{T.sub}</p>
          <a href="#d3" className="d3-btn">{T.cta}</a>
        </div>
        <div className="d3-sq" />
      </section>
      <section className="d3-list" id="d3" key={'l' + lang}>
        <div className="d3-head"><span>{x.all}</span><span>{BOOKS.length}</span></div>
        {BOOKS.map((b, i) => (
          <div className="d3-row" key={b.id} style={{ '--i': i }} onClick={() => onOpen(b)}>
            <span className="d3-idx">{String(i + 1).padStart(2, '0')}</span>
            <span className="d3-bk"><Book3D book={b} w={44} lang={lang} T={T} delay={0.1 + i * 0.05} /></span>
            <span className="d3-ti">{b.t[lang]}</span>
            <span className="d3-au">{b.a}</span>
            <span className="d3-cat">{T.cats[b.cat]}</span>
            <span className="d3-pr">{money(b.price)}</span>
            <button className={'d3-add' + (inCart(b.id) ? ' on' : '')} onClick={(e) => { e.stopPropagation(); toggleCart(b.id); }}>{inCart(b.id) ? '✓' : '+'}</button>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ---------- 4 · QAANSO (arch, dark) ---------- */
function D4({ T, x, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const narrow = useWidth() < 700;
  const f = BOOKS[0];
  return (
    <div className="d4" dir={dir}>
      <header className="d4-top">
        <b className="callig">{T.brand}</b>
        <nav>{T.nav.slice(0, 3).map((n) => <a key={n} href="#d4">{n}</a>)}</nav>
        <div className="d4-tools"><Lang lang={lang} setLang={setLang} className="dark" /><CartBtn count={cart.length} onClick={onCart} className="dark" /></div>
      </header>
      <section className="d4-hero" key={lang}>
        <span className="d4-kicker">{T.kicker}</span>
        <h1 className={lang === 'ar' ? 'callig' : ''}>{T.title}</h1>
        <div className="d4-arch">
          <div className="d4-arch-in"><Book3D book={f} w={narrow ? 150 : 200} lang={lang} T={T} hov delay={0.3} onClick={() => onOpen(f)} /></div>
        </div>
        <p>{T.sub}</p>
        <div className="d4-ctas"><a href="#d4" className="d4-btn">{T.cta}</a><button className="d4-btn line" onClick={() => onOpen(f)}>{T.cta2}</button></div>
      </section>
      <section className="d4-books" id="d4">
        <h2>{T.popular}</h2>
        <div className="d4-grid" key={'g' + lang}>
          {BOOKS.map((b, i) => (
            <div className="d4-card" key={b.id} style={{ '--i': i }} onClick={() => onOpen(b)}>
              <div className="d4-card-arch"><Book3D book={b} w={110} lang={lang} T={T} delay={0.15 + i * 0.07} /></div>
              <h3>{b.t[lang]}</h3>
              <span className="d4-au">{b.a}</span>
              <div className="d4-row"><b>{money(b.price)}</b>
                <button className={'d4-add' + (inCart(b.id) ? ' on' : '')} onClick={(e) => { e.stopPropagation(); toggleCart(b.id); }}>{inCart(b.id) ? '✓' : '+'}</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- 5 · CLAY ---------- */
function D5({ T, x, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const [cat, setCat] = useState('all');
  const narrow = useWidth() < 700;
  const f = BOOKS[0];
  const list = BOOKS.filter((b) => cat === 'all' || b.cat === cat);
  return (
    <div className="d5" dir={dir}>
      <header className="d5-top">
        <div className="d5-brand"><span className="d5-mark"><IcBook /></span><b>{T.brand}</b></div>
        <label className="d5-search"><IcSearch /><input placeholder={T.search} /></label>
        <Lang lang={lang} setLang={setLang} className="clay" />
        <CartBtn count={cart.length} onClick={onCart} className="clay" />
      </header>
      <section className="d5-hero" key={lang}>
        <div className="d5-bubble b1" /><div className="d5-bubble b2" /><div className="d5-bubble b3" />
        <div className="d5-text">
          <span className="d5-tag">{x.new}</span>
          <h1>{T.title}</h1>
          <p>{T.sub}</p>
          <div className="d5-ctas"><a href="#d5" className="d5-btn">{T.cta}</a><button className="d5-btn soft" onClick={() => onOpen(f)}>{x.listen}</button></div>
        </div>
        <div className="d5-stage"><Book3D book={f} w={narrow ? 150 : 200} lang={lang} T={T} hov delay={0.2} onClick={() => onOpen(f)} /></div>
      </section>
      <div className="d5-chips" id="d5">
        {Object.entries(T.cats).map(([id, l]) => <button key={id} className={cat === id ? 'on' : ''} onClick={() => setCat(id)}>{l}</button>)}
      </div>
      <div className="d5-grid" key={lang + cat}>
        {list.map((b, i) => (
          <div className="d5-card" key={b.id} style={{ '--i': i }} onClick={() => onOpen(b)}>
            <div className="d5-card-top" style={{ '--c': b.c1 }}><Book3D book={b} w={110} lang={lang} T={T} delay={0.1 + i * 0.07} /></div>
            <h3>{b.t[lang]}</h3>
            <div className="d5-row"><Stars r={b.rating} /><b>{money(b.price)}</b></div>
            <button className={'d5-add' + (inCart(b.id) ? ' on' : '')} onClick={(e) => { e.stopPropagation(); toggleCart(b.id); }}>{inCart(b.id) ? '✓ ' + T.inCart : T.addCart}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

const VIEWS = { 1: D1, 2: D2, 3: D3, 4: D4, 5: D5, 6: D6, 7: D7, 8: D8, 9: D9, 10: D10 };

export default function Designs() {
  const [n, setN] = useState(() => { try { return Number(localStorage.getItem('mk-design')) || 6; } catch { return 1; } });
  const [lang, setLang] = useState(() => { try { return I18N[localStorage.getItem('mk-lang')] ? localStorage.getItem('mk-lang') : 'ar'; } catch { return 'ar'; } });
  const [sel, setSel] = useState(null);
  const [cart, setCart] = useState([]);
  const [pay, setPay] = useState(null);
  const T = I18N[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang; document.documentElement.dir = dir;
    try { localStorage.setItem('mk-lang', lang); } catch { /* ignore */ }
  }, [lang]);
  useEffect(() => {
    try { localStorage.setItem('mk-design', String(n)); } catch { /* ignore */ }
    document.body.dataset.design = n;
    window.scrollTo({ top: 0 });
  }, [n]);
  useEffect(() => {
    const k = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') { if (pay) setPay(null); else setSel(null); }
      const k2 = e.key === '0' ? '10' : e.key;
      if (VIEWS[k2]) setN(Number(k2));
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [pay]);

  const inCart = (id) => cart.includes(id);
  const toggleCart = (id) => setCart((c) => (c.includes(id) ? c.filter((v) => v !== id) : [...c, id]));
  const View = VIEWS[n];
  const cur = DESIGNS[n - 1];

  return (
    <>
      <View key={n} T={T} x={X[lang]} lang={lang} setLang={setLang} dir={dir} cart={cart}
        onCart={() => setPay({ fromCart: true })} onOpen={setSel} inCart={inCart} toggleCart={toggleCart} />

      {sel && (
        <div className="app" dir={dir} style={{ minHeight: 0, padding: 0 }}>
          <BookModal key={sel.id + lang} book={sel} lang={lang} T={T} inCart={inCart(sel.id)}
            onClose={() => setSel(null)} onAdd={() => toggleCart(sel.id)} onBuy={() => setPay({ items: [sel], fromCart: false })} />
        </div>
      )}
      {pay && (
        <div className="app" dir={dir} style={{ minHeight: 0, padding: 0 }}>
          <PaySheet lang={lang} T={T} items={pay.fromCart ? BOOKS.filter((b) => cart.includes(b.id)) : pay.items}
            onRemove={pay.fromCart ? toggleCart : null} onClose={() => setPay(null)} onPaid={() => { if (pay.fromCart) setCart([]); }} />
        </div>
      )}

      {!sel && !pay && (
        <div className="dpick" dir="ltr">
          <div className="dpick-desc">{cur.d}</div>
          <div className="dpick-row">
            {DESIGNS.map((d) => (
              <button key={d.n} className={n === d.n ? 'on' : ''} onClick={() => setN(d.n)}>{d.n}<span> · {d.name}</span></button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
