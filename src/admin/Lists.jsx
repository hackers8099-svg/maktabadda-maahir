import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import Ic from '../components/ui/Ic.jsx';
import { Confirm, TriField, triMissing } from './parts.jsx';

export function Categories() {
  const { t, db, pick, notify, fail, publicBooks } = useApp();
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const save = (e) => {
    e.preventDefault();
    if (triMissing(edit.name).length === 3) return;
    api.saveCategory(edit).then(() => { setEdit(null); notify(t('t_saved')); }, fail);
  };
  return (
    <>
      <div className="adm-head"><h1>{t('categories')}</h1><button className="btn btn-primary" onClick={() => setEdit({ id: '', name: { ar: '', en: '', so: '' } })}><Ic n="plus" size={18} />{t('add_category')}</button></div>
      {edit && (
        <form className="card form-stack" onSubmit={save} style={{ marginBottom: 18, maxWidth: 560 }}>
          <TriField label={t('name')} value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} required />
          <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary">{t('save')}</button><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>{t('cancel')}</button></div>
        </form>
      )}
      <div className="card" style={{ padding: 10 }}>
        <table className="table">
          <thead><tr><th>AR</th><th>EN</th><th>SO</th><th>{t('books')}</th><th /></tr></thead>
          <tbody>{db.categories.map((c) => (
            <tr key={c.id}>
              <td data-l="AR">{c.name.ar}</td><td data-l="EN">{c.name.en}</td><td data-l="SO">{c.name.so}</td>
              <td data-l={t('books')}>{publicBooks.filter((b) => b.category === c.id).length}</td>
              <td><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                <button className="icon-btn" onClick={() => setEdit(structuredClone(c))} aria-label={t('edit')}><Ic n="edit" size={18} /></button>
                <button className="icon-btn" onClick={() => setDel(c)} aria-label={t('delete')}><Ic n="trash" size={18} /></button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {del && <Confirm text={t('confirm_delete') + ' — ' + pick(del.name)} onYes={() => { api.deleteCategory(del.id).then(() => notify(t('t_deleted')), fail); setDel(null); }} onNo={() => setDel(null)} />}
    </>
  );
}

export function OrdersAdmin() {
  const { t, db, pick, bookById, lang } = useApp();
  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
  const userName = (id) => db.users.find((u) => u.id === id)?.name || '—';
  return (
    <>
      <div className="adm-head"><h1>{t('orders')} <small className="muted">({db.orders.length})</small></h1></div>
      <div className="card" style={{ padding: 10 }}>
        {db.orders.length === 0 ? <p className="muted" style={{ padding: 16 }}>{t('orders_empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('order_no')}</th><th>{t('customer')}</th><th>{t('books')}</th><th>{t('pay_method')}</th><th>{t('amount')}</th><th>{t('date')}</th></tr></thead>
            <tbody>{db.orders.map((o) => (
              <tr key={o.id}>
                <td data-l={t('order_no')} dir="ltr">#{o.id.slice(2, 8)}</td>
                <td data-l={t('customer')}>{userName(o.userId)}</td>
                <td data-l={t('books')}>{o.items.map((i) => pick(bookById(i.id)?.title)).join('، ')}</td>
                <td data-l={t('pay_method')}>{o.method}</td>
                <td data-l={t('amount')}><b>${o.total.toFixed(2)}</b></td>
                <td data-l={t('date')}>{fmt.format(o.date)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </>
  );
}

export function UsersAdmin() {
  const { t, db, lang } = useApp();
  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' });
  return (
    <>
      <div className="adm-head"><h1>{t('users')} <small className="muted">({db.users.length})</small></h1></div>
      <div className="card" style={{ padding: 10 }}>
        <table className="table">
          <thead><tr><th>{t('name')}</th><th>{t('f_email')}</th><th>{t('role')}</th><th>{t('books')}</th><th>{t('date')}</th></tr></thead>
          <tbody>{db.users.map((u) => (
            <tr key={u.id}>
              <td data-l={t('name')}><b>{u.name}</b></td>
              <td data-l={t('f_email')} dir="ltr">{u.email}</td>
              <td data-l={t('role')}><span className={'pill' + (u.role === 'admin' ? '' : ' draft')}>{t(u.role)}</span></td>
              <td data-l={t('books')}>{(db.library[u.id] || []).length}</td>
              <td data-l={t('date')}>{fmt.format(u.joined)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

export function Messages() {
  const { t, db, lang, notify, fail } = useApp();
  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <>
      <div className="adm-head"><h1>{t('messages')}</h1></div>
      {db.messages.length === 0 ? <div className="card"><p className="muted">{t('no_messages')}</p></div> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {db.messages.map((m) => (
            <article className={'card msg' + (m.read ? '' : ' unread')} key={m.id}>
              <div className="msg-head">
                <div><b>{m.name}</b>{m.subject && <span className="muted"> · {m.subject}</span>}<br />
                  <small className="muted" dir="ltr">{[m.email, m.phone].filter(Boolean).join(' · ')}</small></div>
                <small className="muted">{fmt.format(m.date)}</small>
              </div>
              <p style={{ whiteSpace: 'pre-wrap', margin: '12px 0' }}>{m.message}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {m.email && <a className="btn btn-line btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(m.subject || '')}`}><Ic n="mail" size={16} />{t('email')}</a>}
                {m.phone && <a className="btn btn-line btn-sm" href={`https://wa.me/${m.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><Ic n="chat" size={16} />WhatsApp</a>}
                {!m.read && <button className="btn btn-ghost btn-sm" onClick={() => api.markMessage(m.id).catch(fail)}><Ic n="check" size={16} />{t('mark_read')}</button>}
                <button className="btn btn-ghost btn-sm" onClick={() => { api.deleteMessage(m.id).then(() => notify(t('t_deleted')), fail); }}><Ic n="trash" size={16} />{t('delete')}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
