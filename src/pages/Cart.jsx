import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { paymentMethods } from '../lib/payments.js';
import { MiniCover } from '../components/ui/BookArt.jsx';
import Ic from '../components/ui/Ic.jsx';

export default function Cart() {
  const { t, pick, price, cart, bookById, removeFromCart, clearCart, user, owns, db, fail } = useApp();
  const nav = useNavigate();
  const methods = paymentMethods();
  const [method, setMethod] = useState(methods[0].id);
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('cart');
  const items = cart.map(bookById).filter((b) => b && !owns(b.id));
  const total = items.reduce((s, b) => s + (b.free ? 0 : Number(b.price)), 0);
  const kind = methods.find((m) => m.id === method)?.kind;

  const checkout = async () => {
    if (!user) { nav('/login', { state: { back: '/cart' } }); return; }
    setStep('processing');
    try {
      await api.createOrder(items.map((b) => b.id), method, phone);
      clearCart();
      setStep('done');
    } catch (e) { setStep('cart'); fail(e); }
  };

  if (step === 'done' || step === 'processing') {
    return (
      <div className="page"><div className="wrap"><div className="card" style={{ maxWidth: 480, margin: '40px auto' }}>
        <div className="sent">
          {step === 'processing' ? <><div className="spinner" /><h3>{t('processing')}</h3><p className="muted">{t('processing_sub')}</p></> : <>
            <svg className="check-anim" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" /><path d="M26 43l11 11 21-23" /></svg>
            <h3>{t('success')}</h3><p className="muted">{t('success_sub')}</p>
            <Link to="/account" className="btn btn-primary"><Ic n="library" size={18} />{t('go_library')}</Link>
          </>}
        </div>
      </div></div></div>
    );
  }

  return (
    <div className="page"><div className="wrap">
      <h1 className="page-title" style={{ marginBottom: 24 }}>{t('cart')}</h1>
      {items.length === 0 ? (
        <div className="empty"><Ic n="bag" size={44} /><h3>{t('cart_empty')}</h3><p>{t('cart_empty_sub')}</p><br /><Link to="/books" className="btn btn-primary">{t('browse')}</Link></div>
      ) : (
        <div className="cart">
          <div>
            {items.map((b) => (
              <div className="cart-item" key={b.id}>
                <MiniCover book={b} />
                <div className="nm"><Link to={`/books/${b.id}`} style={{ textDecoration: 'none' }}><b>{pick(b.title)}</b></Link><small>{pick(b.author)}</small></div>
                <b>{price(b)}</b>
                <button className="icon-btn" onClick={() => removeFromCart(b.id)} aria-label={t('remove')} title={t('remove')}><Ic n="trash" size={18} /></button>
              </div>
            ))}
          </div>
          <div className="card summary">
            <div className="total-row" style={{ borderTop: 0, marginTop: 0 }}><span>{t('total')}</span><b>${total.toFixed(2)}</b></div>
            {total > 0 && <>
              <div className="field"><span>{t('pay_method')}</span></div>
              <div className="methods" role="radiogroup" aria-label={t('pay_method')}>
                {methods.map((m) => (
                  <button key={m.id} role="radio" aria-checked={method === m.id} className={'method' + (method === m.id ? ' on' : '')} onClick={() => setMethod(m.id)}>
                    <i style={{ background: m.c }}>{m.s}</i>{m.n}
                  </button>
                ))}
              </div>
              {kind === 'mobile' && <label className="field" style={{ marginBottom: 14 }}><span>{t('phone_number')}</span><input className="input" dir="ltr" inputMode="tel" placeholder="+252 6X XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></label>}
              {kind === 'card' && <label className="field" style={{ marginBottom: 14 }}><span>{t('card_number')}</span><input className="input" dir="ltr" inputMode="numeric" placeholder="•••• •••• •••• ••••" autoComplete="cc-number" /></label>}
              {kind === 'store' && <p className="note">{t('store_note')}</p>}
            </>}
            <button className="btn btn-primary btn-block" onClick={checkout}><Ic n="lock" size={17} />{user ? `${t('pay')} $${total.toFixed(2)}` : t('login_to_buy')}</button>
            {db.demoPayments && <p className="note">{t('demo_note')}</p>}
          </div>
        </div>
      )}
    </div></div>
  );
}
