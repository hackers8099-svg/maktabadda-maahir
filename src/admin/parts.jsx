import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { LANGS } from '../lib/strings.js';
import Ic from '../components/ui/Ic.jsx';

// One field in three languages, with AR | EN | SO tabs and a warning dot on empty ones.
export function TriField({ label, value = {}, onChange, area = false, required = false }) {
  const { lang, t } = useApp();
  const [tab, setTab] = useState(lang);
  const missing = (l) => required && !String(value[l] || '').trim();
  return (
    <div className="tri">
      <div className="tri-head">
        <span>{label}</span>
        <div className="tri-tabs" role="tablist">
          {LANGS.map((l) => (
            <button type="button" key={l.id} role="tab" aria-selected={tab === l.id} className={tab === l.id ? 'on' : ''} onClick={() => setTab(l.id)} title={missing(l.id) ? t('missing_tr') : l.name}>
              {l.code}{missing(l.id) && <i className="miss" aria-label={t('missing_tr')} />}
            </button>
          ))}
        </div>
      </div>
      {area
        ? <textarea className="textarea" dir={tab === 'ar' ? 'rtl' : 'ltr'} lang={tab} value={value[tab] || ''} onChange={(e) => onChange({ ...value, [tab]: e.target.value })} />
        : <input className="input" dir={tab === 'ar' ? 'rtl' : 'ltr'} lang={tab} value={value[tab] || ''} onChange={(e) => onChange({ ...value, [tab]: e.target.value })} />}
    </div>
  );
}

export const triMissing = (v) => ['ar', 'en', 'so'].filter((l) => !String(v?.[l] || '').trim());

export function Confirm({ text, onYes, onNo }) {
  const { t } = useApp();
  return (
    <div className="drawer-ov" style={{ display: 'grid', placeItems: 'center', padding: 20 }} onClick={onNo}>
      <div className="card" role="alertdialog" aria-modal="true" style={{ maxWidth: 380, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <Ic n="trash" size={34} style={{ color: 'var(--danger)', margin: '0 auto 12px' }} />
        <h3 style={{ marginBottom: 18 }}>{text}</h3>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button className="btn btn-ghost" onClick={onNo} autoFocus>{t('cancel')}</button>
          <button className="btn btn-danger" onClick={onYes}>{t('delete')}</button>
        </div>
      </div>
    </div>
  );
}

export function Stat({ ic, label, value }) {
  return <div className="stat-card"><span className="info-ic"><Ic n={ic} /></span><div><small>{label}</small><b>{value}</b></div></div>;
}
