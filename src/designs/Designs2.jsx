// Designs 6–10: made to feel drawn by a person, not generated —
// paper, shelves, magazine layout, marker and pen, and a quiet reading room.
import { useState } from 'react';
import Book3D from '../components/Book3D.jsx';
import { IcBag, IcBook } from '../components/Icons.jsx';
import { BOOKS, money } from '../data/books.js';
import { LANGS } from '../i18n.js';
import { useWidth } from '../lib/useWidth.js';

export const Y = {
  ar: {
    issue: 'العدد الأول · ديسمبر ٢٠٢٦', new: 'صدر حديثًا', no: 'رقم', fig: 'الشكل ١', open: 'مفتوح الآن',
    pick: 'اختر كتابًا من الرف', quote: 'القراءة سفرٌ لا يحتاج إلى جواز.', by: '— معهد الماهر', inside: 'في هذا العدد',
    note: 'جديد هذا الأسبوع!', look: 'انظر هنا', hours: (h) => `≈ ${h} ساعات قراءة`, cont: 'تابع القراءة',
    page: (a, b) => `الصفحة ${a} من ${b}`, today: 'اقتراح اليوم', todayText: 'إن كان لديك وقت هادئ الليلة، فابدأ بـ',
    morning: 'صباح الخير', evening: 'مساء الخير', yourShelf: 'رفّك', more: 'المزيد',
  },
  en: {
    issue: 'Issue no. 1 · December 2026', new: 'Just out', no: 'No.', fig: 'Fig. 1', open: 'Open now',
    pick: 'Pick a book off the shelf', quote: 'Reading is a journey that needs no passport.', by: '— Mahir Institute', inside: 'In this issue',
    note: 'New this week!', look: 'look here', hours: (h) => `≈ ${h} h read`, cont: 'Continue reading',
    page: (a, b) => `Page ${a} of ${b}`, today: 'Today’s pick', todayText: 'If you have a quiet evening tonight, start with',
    morning: 'Good morning', evening: 'Good evening', yourShelf: 'Your shelf', more: 'More',
  },
  so: {
    issue: 'Cadadka 1aad · Diseembar 2026', new: 'Hadda soo baxay', no: 'Lam.', fig: 'Sawir 1', open: 'Hadda furan',
    pick: 'Buug ka qaado armaajada', quote: 'Akhrisku waa safar aan baasaboor u baahnayn.', by: '— Machadka Maahir', inside: 'Cadadkan waxaa ku jira',
    note: 'Cusub toddobaadkan!', look: 'halkan eeg', hours: (h) => `≈ ${h} saac akhris`, cont: 'Sii wad akhriska',
    page: (a, b) => `Bogga ${a} ee ${b}`, today: 'Talada maanta', todayText: 'Haddii aad caawa waqti deggan haysato, ku bilow',
    morning: 'Subax wanaagsan', evening: 'Fiid wanaagsan', yourShelf: 'Armaajadaada', more: 'Wax badan',
  },
};

const Lang = ({ lang, setLang, cls }) => (
  <div className={'hl-lang ' + cls}>
    {LANGS.map((l) => <button key={l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)}>{l.label}</button>)}
  </div>
);
const Cart = ({ count, onClick, cls }) => (
  <button className={'hl-cart ' + cls} onClick={onClick} aria-label="cart">
    <IcBag />{count > 0 && <span key={count}>{count}</span>}
  </button>
);
const AddBtn = ({ on, onClick, cls, label = '+' }) => (
  <button className={cls + (on ? ' on' : '')} onClick={(e) => { e.stopPropagation(); onClick(); }}>{on ? '✓' : label}</button>
);

/* hand-drawn strokes (SVG paths with a little wobble on purpose) */
const Scribble = () => (
  <svg className="scribble" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
    <path d="M3 13 C 60 5, 110 17, 160 10 S 250 6, 297 11" />
  </svg>
);
const Circle = () => (
  <svg className="hand-circle" viewBox="0 0 220 80" preserveAspectRatio="none" aria-hidden="true">
    <path d="M30 14 C 80 0, 190 2, 210 30 C 228 58, 150 78, 90 74 C 30 70, 0 52, 12 30 C 20 14, 50 8, 70 9" />
  </svg>
);
const Arrow = () => (
  <svg className="hand-arrow" viewBox="0 0 120 90" aria-hidden="true">
    <path d="M8 12 C 40 4, 86 20, 98 62" /><path d="M84 52 L 99 66 L 108 46" />
  </svg>
);

/* ---------- 6 · WARQAD (printed paper) ---------- */
export function D6({ T, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const y = Y[lang];
  const f = BOOKS[0];
  const narrow = useWidth() < 700;
  return (
    <div className="d6" dir={dir}>
      <header className="d6-mast">
        <div className="d6-meta"><span>{y.issue}</span><span className="d6-tools"><Lang lang={lang} setLang={setLang} cls="prn" /><Cart count={cart.length} onClick={onCart} cls="prn" /></span></div>
        <div className="d6-title">{T.brand}</div>
        <nav className="d6-nav">{T.nav.map((n) => <a key={n} href="#d6">{n}</a>)}</nav>
      </header>

      <section className="d6-hero" key={lang}>
        <div className="d6-copy">
          <span className="d6-kick">{y.new}</span>
          <h1>{T.title}<Scribble /></h1>
          <p>{T.sub}</p>
          <a href="#d6" className="d6-link">{T.cta} <span aria-hidden="true">{dir === 'rtl' ? '←' : '→'}</span></a>
        </div>
        <figure className="d6-fig">
          <Book3D book={f} w={narrow ? 150 : 200} lang={lang} T={T} hov delay={0.2} onClick={() => onOpen(f)} />
          <span className="d6-stamp"><b>{money(f.price)}</b><small>{y.new}</small></span>
          <figcaption>{f.t[lang]} — {f.a}</figcaption>
        </figure>
      </section>

      <div className="d6-rule" />
      <section className="d6-cards" id="d6" key={'c' + lang}>
        {BOOKS.map((b, i) => (
          <article className="d6-card" key={b.id} style={{ '--i': i, '--r': ((i % 3) - 1) * 0.6 + 'deg' }} onClick={() => onOpen(b)}>
            <div className="d6-card-top"><span>{y.no} {String(b.id).padStart(2, '0')}</span><span>{T.cats[b.cat]}</span></div>
            <div className="d6-card-mid">
              <Book3D book={b} w={78} lang={lang} T={T} delay={0.1 + i * 0.05} />
              <div><h3>{b.t[lang]}</h3><p>{b.a}</p><p className="d6-pages">{b.pages} {T.pages}</p></div>
            </div>
            <div className="d6-card-bot"><span className="d6-price">{money(b.price)}</span>
              <AddBtn on={inCart(b.id)} onClick={() => toggleCart(b.id)} cls="d6-add" label={T.addCart} /></div>
          </article>
        ))}
      </section>
    </div>
  );
}

/* ---------- 7 · ARMAAJO (bookshelf of spines) ---------- */
// plain old books that fill the shelf around the ones for sale: [colour, width, height]
const FILL = [
  [['#c9a27c', 30, 214], ['#8b5a3c', 38, 236], ['#e2c9a6', 26, 198], ['#6f3b1f', 34, 228], ['#d8b48a', 28, 206]],
  [['#7a4a2a', 36, 232], ['#e6cfae', 24, 204], ['#a8754e', 32, 220], ['#caa47e', 40, 240], ['#5e2a0d', 28, 212], ['#e9d6bd', 30, 200]],
];
export function D7({ T, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const y = Y[lang];
  const [picked, setPicked] = useState(BOOKS[0].id);
  const b = BOOKS.find((x) => x.id === picked);
  const rows = [BOOKS.slice(0, 5), BOOKS.slice(5)];
  return (
    <div className="d7" dir={dir}>
      <header className="d7-top">
        <div className="d7-sign"><IcBook /><b>{T.brand}</b></div>
        <span className="d7-open"><i />{y.open}</span>
        <span className="d7-sp" />
        <Lang lang={lang} setLang={setLang} cls="wood" /><Cart count={cart.length} onClick={onCart} cls="wood" />
      </header>
      <section className="d7-intro" key={lang}>
        <h1>{T.title}</h1>
        <p className="d7-hint">{y.pick} <Arrow /></p>
      </section>

      <section className="d7-case" key={'s' + lang}>
        {rows.map((row, r) => (
          <div className="d7-row" key={r}>
            <div className="d7-books">
              {FILL[r].slice(0, 3).map((c, i) => <span key={'a' + i} className="d7-filler" aria-hidden="true" style={{ '--c': c[0], '--w': c[1] + 'px', '--h': c[2] + 'px' }} />)}
              {row.map((bk, i) => (
                <button key={bk.id} className={'d7-spine' + (picked === bk.id ? ' out' : '')}
                  style={{ '--c': bk.c1, '--ink': bk.ink, '--w': Math.max(54, Math.min(84, bk.pages / 6)) + 'px', '--h': 200 + ((bk.id * 37) % 56) + 'px', '--i': r * 5 + i }}
                  onClick={() => setPicked(bk.id)} aria-label={bk.t[lang]}>
                  <span className="d7-band" /><span className="d7-txt">{bk.t[lang]}</span><span className="d7-band" />
                </button>
              ))}
              {FILL[r].slice(3).map((c, i) => <span key={'b' + i} className="d7-filler" aria-hidden="true" style={{ '--c': c[0], '--w': c[1] + 'px', '--h': c[2] + 'px' }} />)}
              <span className={'d7-lean' + (r ? ' alt' : '')} aria-hidden="true" />
              <span className="d7-end" aria-hidden="true" />
            </div>
            <div className="d7-plank" />
          </div>
        ))}
      </section>

      <section className="d7-detail" key={picked + lang}>
        <div className="d7-cover"><Book3D book={b} w={140} lang={lang} T={T} hov onClick={() => onOpen(b)} /></div>
        <div className="d7-info">
          <span className="d7-cat">{T.cats[b.cat]}</span>
          <h2>{b.t[lang]}</h2>
          <p className="d7-au">{b.a} · {b.pages} {T.pages}</p>
          <p>{b.d[lang]}</p>
          <div className="d7-buy"><b>{money(b.price)}</b>
            <button className="d7-btn" onClick={() => onOpen(b)}>{T.buy}</button>
            <AddBtn on={inCart(b.id)} onClick={() => toggleCart(b.id)} cls="d7-add" label={T.addCart} />
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------- 8 · MAJALLAD (editorial magazine) ---------- */
export function D8({ T, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const y = Y[lang];
  const f = BOOKS[0];
  const narrow = useWidth() < 700;
  return (
    <div className="d8" dir={dir}>
      <header className="d8-top">
        <b>{T.brand}</b><span className="d8-issue">{y.issue}</span>
        <nav>{T.nav.map((n) => <a key={n} href="#d8">{n}</a>)}</nav>
        <Lang lang={lang} setLang={setLang} cls="mag" /><Cart count={cart.length} onClick={onCart} cls="mag" />
      </header>

      <section className="d8-cover" key={lang}>
        <div className="d8-big">{String(BOOKS.length).padStart(2, '0')}</div>
        <h1>{T.title}</h1>
        <figure className="d8-fig">
          <div className="d8-frame"><Book3D book={f} w={narrow ? 150 : 190} lang={lang} T={T} hov delay={0.25} onClick={() => onOpen(f)} /></div>
          <figcaption><b>{y.fig}.</b> {f.t[lang]}, {f.a}</figcaption>
        </figure>
        <div className="d8-lede"><p className="d8-first">{f.d[lang]}</p><p>{T.sub}</p></div>
      </section>

      <blockquote className="d8-quote"><span aria-hidden="true">“</span>{y.quote}<cite>{y.by}</cite></blockquote>

      <section className="d8-index" id="d8" key={'i' + lang}>
        <h2>{y.inside}</h2>
        <ol>
          {BOOKS.map((b, i) => (
            <li key={b.id} style={{ '--i': i }} onClick={() => onOpen(b)}>
              <span className="d8-pg">{String(12 + i * 8).padStart(3, '0')}</span>
              <div className="d8-it"><h3>{b.t[lang]}</h3><p>{b.d[lang]}</p><small>{b.a} · {T.cats[b.cat]}</small></div>
              <div className="d8-end"><b>{money(b.price)}</b><AddBtn on={inCart(b.id)} onClick={() => toggleCart(b.id)} cls="d8-add" /></div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ---------- 9 · DAFTAR (notebook, marker and pen) ---------- */
export function D9({ T, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const y = Y[lang];
  const f = BOOKS[0];
  const narrow = useWidth() < 700;
  return (
    <div className={'d9' + (lang === 'ar' ? ' ar' : '')} dir={dir}>
      <header className="d9-top">
        <div className="d9-sticker"><i className="tape" />{T.brand}</div>
        <span className="d9-sp" />
        <Lang lang={lang} setLang={setLang} cls="ink" /><Cart count={cart.length} onClick={onCart} cls="ink" />
      </header>

      <section className="d9-hero" key={lang}>
        <div className="d9-copy">
          <h1><span className="d9-hl">{T.title}</span></h1>
          <p>{T.sub}</p>
          <div className="d9-cta"><a href="#d9" className="d9-btn">{T.cta}</a><Circle /></div>
          <div className="d9-notes">
            {T.stats.map(([a, s], i) => <div className="d9-note" key={s} style={{ '--r': [-3, 2, -1][i] + 'deg' }}><b>{a}</b><span>{s}</span></div>)}
          </div>
        </div>
        <div className="d9-art">
          <span className="d9-look">{y.look}</span><Arrow />
          <Book3D book={f} w={narrow ? 150 : 200} lang={lang} T={T} hov delay={0.2} onClick={() => onOpen(f)} />
          <span className="d9-new">{y.note}</span>
        </div>
      </section>

      <section className="d9-wall" id="d9" key={'w' + lang}>
        {BOOKS.map((b, i) => (
          <div className="d9-pol" key={b.id} style={{ '--i': i, '--r': [-2.5, 1.5, -1, 2.2][i % 4] + 'deg' }} onClick={() => onOpen(b)}>
            <i className="tape" />
            <div className="d9-pic"><Book3D book={b} w={96} lang={lang} T={T} delay={0.1 + i * 0.06} /></div>
            <h3>{b.t[lang]}</h3>
            <div className="d9-row"><span className="d9-price">{money(b.price)}</span><AddBtn on={inCart(b.id)} onClick={() => toggleCart(b.id)} cls="d9-add" /></div>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ---------- 10 · DEGGAN (quiet reading room) ---------- */
export function D10({ T, lang, setLang, cart, onCart, onOpen, inCart, toggleCart, dir }) {
  const y = Y[lang];
  const f = BOOKS[0];
  const pick = BOOKS[3];
  const greet = new Date().getHours() < 12 ? y.morning : y.evening;
  const read = 230;
  return (
    <div className="d10" dir={dir}>
      <header className="d10-top">
        <b>{T.brand}</b><span className="d10-sp" />
        <Lang lang={lang} setLang={setLang} cls="calm" /><Cart count={cart.length} onClick={onCart} cls="calm" />
      </header>
      <main className="d10-col" key={lang}>
        <p className="d10-greet">{greet}.</p>
        <h1>{T.title}</h1>

        <section className="d10-cont" onClick={() => onOpen(f)}>
          <Book3D book={f} w={74} lang={lang} T={T} delay={0.15} />
          <div className="d10-cont-in">
            <small>{y.cont}</small>
            <h2>{f.t[lang]}</h2>
            <div className="d10-bar"><i style={{ width: Math.round((read / f.pages) * 100) + '%' }} /></div>
            <span>{y.page(read, f.pages)}</span>
          </div>
        </section>

        <p className="d10-today"><small>{y.today}</small>{y.todayText} <button onClick={() => onOpen(pick)}>{pick.t[lang]}</button>.</p>

        <h3 className="d10-h">{y.yourShelf}</h3>
        <ul className="d10-list">
          {BOOKS.map((b, i) => (
            <li key={b.id} style={{ '--i': i }} onClick={() => onOpen(b)}>
              <span className="d10-thumb" style={{ '--c1': b.c1 }} />
              <div className="d10-it"><b>{b.t[lang]}</b><span>{b.a} · {y.hours(Math.max(1, Math.round(b.pages * 1.2 / 60)))}</span></div>
              <span className="d10-pr">{money(b.price)}</span>
              <AddBtn on={inCart(b.id)} onClick={() => toggleCart(b.id)} cls="d10-add" />
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
