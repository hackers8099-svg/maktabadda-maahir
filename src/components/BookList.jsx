import { useState } from 'react';
import Book3D from './Book3D.jsx';
import { IcSearch, Stars } from './Icons.jsx';
import { BOOKS, money } from '../data/books.js';

export default function BookList({ T, lang, inCart, toggleCart, onOpen }) {
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const list = BOOKS.filter((b) =>
    (cat === 'all' || b.cat === cat) &&
    (!query || Object.values(b.t).some((s) => s.toLowerCase().includes(query)) || b.a.toLowerCase().includes(query)));

  return (
    <section className="section" id="books">
      <div className="sec-head">
        <h2>{T.popular}</h2>
        <label className="search glass"><IcSearch /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} /></label>
      </div>
      <div className="chips">
        {Object.entries(T.cats).map(([id, l]) => (
          <button key={id} className={'chip' + (cat === id ? ' on' : '')} onClick={() => setCat(id)}>{l}</button>
        ))}
      </div>

      {list.length === 0 && <p className="empty-res">{T.noRes}</p>}

      {/* key re-mounts the grid so the entrance animation plays again */}
      <div className="grid" key={lang + cat}>
        {list.map((b, i) => (
          <div className="card glass" key={b.id} style={{ '--d': i * 0.07 + 's' }} onClick={() => onOpen(b)}>
            <Book3D book={b} w={130} lang={lang} T={T} delay={i * 0.07 + 0.1} />
            <div className="meta">
              <h3>{b.t[lang]}</h3>
              <div className="au">{b.a}</div>
              <div className="row">
                <div><div className="price">{money(b.price)}</div><Stars r={b.rating} /></div>
                <button className={'add' + (inCart(b.id) ? ' done' : '')} aria-label={T.addCart}
                  onClick={(e) => { e.stopPropagation(); toggleCart(b.id); }}>
                  {inCart(b.id) ? '✓' : '+'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
