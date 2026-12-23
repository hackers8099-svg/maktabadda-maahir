import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { MiniCover } from '../components/ui/BookArt.jsx';
import Ic from '../components/ui/Ic.jsx';
import { Confirm, triMissing } from './parts.jsx';

export default function BooksAdmin() {
  const { t, db, pick, catName, price, notify, fail } = useApp();
  const [q, setQ] = useState('');
  const [del, setDel] = useState(null);
  const s = q.trim().toLowerCase();
  const all = db.books.filter((b) => b.status !== 'deleted');
  const list = all.filter((b) => !s || Object.values(b.title).some((x) => x.toLowerCase().includes(s)));
  const remove = () => { api.deleteBook(del.id).then(() => notify(t('t_deleted')), fail); setDel(null); };
  return (
    <>
      <div className="adm-head"><h1>{t('books')} <small className="muted">({all.length})</small></h1><Link to="/admin/books/new" className="btn btn-primary"><Ic n="plus" size={18} />{t('add_book')}</Link></div>
      <label className="search" style={{ maxWidth: 420, marginBottom: 16, display: 'block' }}><Ic n="search" size={18} /><input className="input" type="search" placeholder={t('search_ph')} value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="card" style={{ padding: 10 }}>
        <table className="table">
          <thead><tr><th>{t('title')}</th><th>{t('category')}</th><th>{t('price')}</th><th>{t('status')}</th><th /></tr></thead>
          <tbody>
            {list.map((b) => {
              const miss = [...new Set([...triMissing(b.title), ...triMissing(b.description)])];
              return (
                <tr key={b.id}>
                  <td data-l={t('title')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><MiniCover book={b} />
                      <div><b>{pick(b.title)}</b><br /><small className="muted">{pick(b.author)}</small>
                        {miss.length > 0 && <><br /><small style={{ color: 'var(--danger)', fontWeight: 700 }}>{t('missing_tr')}: {miss.join(', ').toUpperCase()}</small></>}</div>
                    </div>
                  </td>
                  <td data-l={t('category')}>{catName(b.category)}</td>
                  <td data-l={t('price')}>{price(b)}</td>
                  <td data-l={t('status')}><span className={'pill' + (b.status === 'draft' ? ' draft' : '')}>{t(b.status === 'draft' ? 'draft' : 'published')}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <Link to={`/books/${b.id}`} className="icon-btn" aria-label={t('preview')} title={t('preview')}><Ic n="eye" size={18} /></Link>
                      <Link to={`/admin/books/${b.id}`} className="icon-btn" aria-label={t('edit')} title={t('edit')}><Ic n="edit" size={18} /></Link>
                      <button className="icon-btn" onClick={() => setDel(b)} aria-label={t('delete')} title={t('delete')}><Ic n="trash" size={18} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {del && <Confirm text={t('confirm_delete') + ' — ' + pick(del.title)} onYes={remove} onNo={() => setDel(null)} />}
    </>
  );
}
