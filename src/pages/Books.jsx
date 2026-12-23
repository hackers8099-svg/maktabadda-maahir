import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import BookCard from '../components/ui/BookCard.jsx';
import Ic from '../components/ui/Ic.jsx';
import HScroll from '../components/ui/HScroll.jsx';

export default function Books() {
  const { t, db, publicBooks, pick } = useApp();
  const [sp, setSp] = useSearchParams();
  const cat = sp.get('cat') || 'all';
  const q = sp.get('q') || '';
  const sort = sp.get('sort') || 'new';
  const set = (k, v) => { const n = new URLSearchParams(sp); if (!v || v === 'all' || (k === 'sort' && v === 'new')) n.delete(k); else n.set(k, v); setSp(n, { replace: true }); };

  const count = (id) => publicBooks.filter((b) => id === 'all' || b.category === id).length;
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = publicBooks.filter((b) => (cat === 'all' || b.category === cat) &&
      (!s || [...Object.values(b.title || {}), ...Object.values(b.author || {})].some((x) => String(x).toLowerCase().includes(s))));
    const price = (b) => (b.free ? 0 : b.price);
    if (sort === 'low') l = [...l].sort((a, b) => price(a) - price(b));
    else if (sort === 'high') l = [...l].sort((a, b) => price(b) - price(a));
    else if (sort === 'rating') l = [...l].sort((a, b) => b.rating - a.rating);
    else l = [...l].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return l;
  }, [publicBooks, cat, q, sort]);

  return (
    <div className="page"><div className="wrap">
      <h1 className="page-title">{t('books')}</h1>
      <p className="muted" style={{ marginBottom: 24 }}>{t('features_sub')}</p>
      <div className="shop">
        <HScroll className="filters" role="group" aria-label={t('category')}>
          <h4>{t('category')}</h4>
          <button className={'filter-item' + (cat === 'all' ? ' on' : '')} onClick={() => set('cat', 'all')}>{t('all')}<small>{count('all')}</small></button>
          {db.categories.map((c) => (
            <button key={c.id} className={'filter-item' + (cat === c.id ? ' on' : '')} onClick={() => set('cat', c.id)}>{pick(c.name)}<small>{count(c.id)}</small></button>
          ))}
        </HScroll>
        <div>
          <div className="toolbar">
            <label className="search"><Ic n="search" size={18} /><span className="sr">{t('search_ph')}</span>
              <input className="input" type="search" value={q} placeholder={t('search_ph')} onChange={(e) => set('q', e.target.value)} />
            </label>
            <label><span className="sr">{t('sort')}</span>
              <select className="select" value={sort} onChange={(e) => set('sort', e.target.value)}>
                <option value="new">{t('sort_new')}</option><option value="low">{t('sort_low')}</option>
                <option value="high">{t('sort_high')}</option><option value="rating">{t('sort_rating')}</option>
              </select>
            </label>
            <span className="count" aria-live="polite">{t('results', { n: list.length })}</span>
          </div>
          {list.length ? (
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))' }} key={cat + sort}>
              {list.map((b, i) => <BookCard key={b.id} book={b} i={i} />)}
            </div>
          ) : (
            <div className="empty"><Ic n="search" size={40} /><h3>{t('no_results')}</h3>
              <button className="btn btn-line" onClick={() => setSp({}, { replace: true })}>{t('clear_filters')}</button></div>
          )}
        </div>
      </div>
    </div></div>
  );
}
