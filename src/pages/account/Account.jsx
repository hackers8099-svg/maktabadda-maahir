import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../api/store.js';
import { LANGS } from '../../lib/strings.js';
import BookCard from '../../components/ui/BookCard.jsx';
import Ic from '../../components/ui/Ic.jsx';
import HScroll from '../../components/ui/HScroll.jsx';

export default function Account() {
  const { user, t } = useApp();
  if (!user) return <Navigate to="/login" replace state={{ back: '/account' }} />;
  const items = [['', 'library', 'my_library'], ['orders', 'receipt', 'my_orders'], ['favorites', 'heart', 'favorites'], ['settings', 'gear', 'settings']];
  return (
    <div className="page"><div className="wrap">
      <h1 className="page-title" style={{ marginBottom: 24 }}>{t('account')}</h1>
      <div className="acct">
        <HScroll className="side-nav" role="navigation" aria-label={t('account')}>
          {items.map(([p, ic, k]) => <NavLink key={k} to={'/account' + (p ? '/' + p : '')} end><Ic n={ic} size={18} />{t(k)}</NavLink>)}
        </HScroll>
        <div><Outlet /></div>
      </div>
    </div></div>
  );
}

const Empty = ({ ic, text, cta = true }) => {
  const { t } = useApp();
  return <div className="empty"><Ic n={ic} size={42} /><h3>{text}</h3><br />{cta && <Link to="/books" className="btn btn-primary">{t('browse')}</Link>}</div>;
};

export function Library() {
  const { t, owned, bookById, db, user } = useApp();
  const books = owned.map(bookById).filter(Boolean);
  const prog = db.progress[user.id] || {};
  if (!books.length) return <Empty ic="library" text={t('library_empty')} />;
  return (
    <div className="lib-grid">
      {books.map((b, i) => {
        const p = prog[b.id] || 0;
        const pct = Math.min(100, Math.round((p / (b.pages || 1)) * 100));
        return (
          <BookCard key={b.id} book={b} i={i} footer={
            <>
              <div className="progress" aria-label={pct + '%'}><i style={{ width: pct + '%' }} /></div>
              <div style={{ padding: '10px 6px 0' }}><Link to={`/read/${b.id}`} className="btn btn-primary btn-sm btn-block lift">{p ? t('continue') : t('start')}</Link></div>
            </>
          } />
        );
      })}
    </div>
  );
}

export function Orders() {
  const { t, db, user, bookById, pick, lang } = useApp();
  const list = db.orders.filter((o) => o.userId === user.id);
  if (!list.length) return <Empty ic="receipt" text={t('orders_empty')} />;
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : lang === 'so' ? 'so' : 'en', { dateStyle: 'medium' });
  return (
    <div className="card" style={{ padding: 10 }}>
      <table className="table">
        <thead><tr><th>{t('order_no')}</th><th>{t('date')}</th><th>{t('books')}</th><th>{t('amount')}</th><th>{t('status')}</th></tr></thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id}>
              <td data-l={t('order_no')} dir="ltr">#{o.id.slice(2, 8)}</td>
              <td data-l={t('date')}>{fmt.format(o.date)}</td>
              <td data-l={t('books')}>{o.items.map((i) => pick(bookById(i.id)?.title)).join('، ')}</td>
              <td data-l={t('amount')}><b>${o.total.toFixed(2)}</b></td>
              <td data-l={t('status')}><span className="pill">{t('paid')}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Favorites() {
  const { t, favs, bookById } = useApp();
  const books = favs.map(bookById).filter(Boolean);
  if (!books.length) return <Empty ic="heart" text={t('favorites_empty')} />;
  return <div className="lib-grid">{books.map((b, i) => <BookCard key={b.id} book={b} i={i} />)}</div>;
}

export function Settings() {
  const { t, user, notify, fail, lang, setLang, theme, setTheme } = useApp();
  const [name, setName] = useState(user.name);
  return (
    <div className="card" style={{ display: 'grid', gap: 22, maxWidth: 560 }}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { api.saveMe({ name: name.trim() }).then(() => notify(t('t_saved')), fail); } }} style={{ display: 'grid', gap: 12 }}>
        <label className="field"><span>{t('display_name')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <label className="field"><span>{t('f_email')}</span><input className="input" value={user.email} dir="ltr" disabled /></label>
        <div><button className="btn btn-primary">{t('save')}</button></div>
      </form>
      <div className="field"><span>{t('language')}</span>
        <div className="seg">{LANGS.map((l) => <button key={l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)}>{l.code} · {l.name}</button>)}</div>
      </div>
      <div className="field"><span>{t('theme')}</span>
        <div className="seg">
          <button className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')}>{t('light')}</button>
          <button className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')}>{t('dark')}</button>
        </div>
      </div>
    </div>
  );
}
