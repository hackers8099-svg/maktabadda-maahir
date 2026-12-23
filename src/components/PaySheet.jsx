import { useState } from 'react';
import { IcBook, IcLock } from './Icons.jsx';
import { money } from '../data/books.js';
import { pay, paymentMethods } from '../lib/payments.js';

export default function PaySheet({ items, lang, T, onClose, onRemove, onPaid }) {
  const methods = paymentMethods();
  const [method, setMethod] = useState(methods[0].id);
  const [step, setStep] = useState('form'); // form → processing → done
  const [phone, setPhone] = useState('');
  const total = items.reduce((s, b) => s + b.price, 0);
  const kind = methods.find((m) => m.id === method).kind;

  const submit = async () => {
    setStep('processing');
    await pay({ items, method, phone });
    setStep('done');
    onPaid();
  };

  return (
    <>
      <div className="sheet-ov" onClick={step === 'processing' ? undefined : onClose} />
      <div className="sheet glass">
        <div className="grab" />

        {step === 'form' && (
          <div className="mstack">
            <h3>{T.checkout}</h3>
            {items.length === 0 ? <p className="lbl center">{T.empty}</p> : (
              <div className="items">
                {items.map((b) => (
                  <div className="item" key={b.id}>
                    <div className={'mini' + (b.cover ? ' has-img' : '')}
                      style={b.cover ? { backgroundImage: `url("${b.cover}")` } : { '--c1': b.c1, '--c2': b.c2 }} />
                    <div className="nm">{b.t[lang]}<small>{b.a}</small></div>
                    <b>{money(b.price)}</b>
                    {onRemove && <button className="rm" onClick={() => onRemove(b.id)}>×</button>}
                  </div>
                ))}
              </div>
            )}
            <div className="total"><span>{T.total}</span><b>{money(total)}</b></div>
            <div className="lbl">{T.method}</div>
            <div className="methods">
              {methods.map((m) => (
                <button key={m.id} className={'method' + (method === m.id ? ' on' : '')} onClick={() => setMethod(m.id)}>
                  <span className="md" style={{ background: m.c }}>{m.s}</span>{m.n}
                </button>
              ))}
            </div>
            <div>
              {kind === 'mobile' && (
                <div className="field" dir="ltr">
                  <span>+252</span>
                  <input inputMode="tel" placeholder={T.phone} value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              )}
              {kind === 'card' && (
                <>
                  <div className="field" dir="ltr"><input inputMode="numeric" placeholder={T.card} /></div>
                  <div className="field2" dir="ltr">
                    <div className="field"><input placeholder={T.exp} /></div>
                    <div className="field"><input placeholder="CVC" /></div>
                  </div>
                </>
              )}
              {kind === 'store' && <p className="lbl">{T.storeNote}</p>}
            </div>
            <button className="btn primary block" disabled={!items.length} onClick={submit}>
              <IcLock /> {T.pay} <bdi>{money(total)}</bdi>
            </button>
            <div className="demo">{T.demo}</div>
          </div>
        )}

        {step === 'processing' && (
          <div className="state"><div className="spinner" /><h4>{T.processing}</h4><p>{T.processingSub}</p></div>
        )}

        {step === 'done' && (
          <div className="state">
            <svg className="check" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" /><path d="M26 43l11 11 21-23" /></svg>
            <h4>{T.done}</h4><p>{T.doneSub}</p>
            <button className="btn primary block" onClick={onClose}><IcBook /> {T.read}</button>
          </div>
        )}
      </div>
    </>
  );
}
