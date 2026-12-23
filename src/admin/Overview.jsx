import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Ic from '../components/ui/Ic.jsx';
import { Stat } from './parts.jsx';

export default function Overview() {
  const { t, db, pick, bookById, lang } = useApp();
  const sales = db.orders.reduce((s, o) => s + o.total, 0);
  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' });
  const userName = (id) => db.users.find((u) => u.id === id)?.name || '—';
  return (
    <>
      <div className="adm-head"><h1>{t('overview')}</h1><Link to="/admin/books/new" className="btn btn-primary"><Ic n="plus" size={18} />{t('add_book')}</Link></div>
      <div className="stats-grid">
        <Stat ic="receipt" label={t('sales')} value={'$' + sales.toFixed(2)} />
        <Stat ic="book" label={t('books')} value={db.books.filter((b) => b.status !== 'deleted').length} />
        <Stat ic="users" label={t('users')} value={db.users.length} />
        <Stat ic="mail" label={t('messages')} value={db.messages.filter((m) => !m.read).length + ' / ' + db.messages.length} />
      </div>
      <div className="card" style={{ marginTop: 22 }}>
        <h3 style={{ marginBottom: 12 }}>{t('recent_orders')}</h3>
        {db.orders.length === 0 ? <p className="muted">{t('orders_empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('order_no')}</th><th>{t('customer')}</th><th>{t('books')}</th><th>{t('amount')}</th><th>{t('date')}</th></tr></thead>
            <tbody>{db.orders.slice(0, 6).map((o) => (
              <tr key={o.id}>
                <td data-l={t('order_no')} dir="ltr">#{o.id.slice(2, 8)}</td>
                <td data-l={t('customer')}>{userName(o.userId)}</td>
                <td data-l={t('books')}>{o.items.map((i) => pick(bookById(i.id)?.title)).join('، ')}</td>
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
