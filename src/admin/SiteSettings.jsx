import { useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { shrinkImage } from '../api/files.js';
import { SOCIAL } from '../components/layout/Footer.jsx';
import Ic from '../components/ui/Ic.jsx';
import { TriField } from './parts.jsx';

const empty3 = () => ({ ar: '', en: '', so: '' });

export default function SiteSettings() {
  const { t, settings, notify, fail, db, pick } = useApp();
  const [s, setS] = useState(() => structuredClone(settings));
  const logoIn = useRef();
  const up = (k, v) => setS((x) => ({ ...x, [k]: v }));
  const save = (e) => {
    e.preventDefault();
    api.saveSettings(s).then(() => notify(t('t_saved')), fail);
  };
  const onLogo = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { up('logo', await shrinkImage(f, 256, 'image/png')); } catch { notify(t('e_bad_image')); }
    e.target.value = '';
  };
  const list = (k, i, patch) => up(k, s[k].map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <form onSubmit={save}>
      <div className="adm-head"><h1>{t('site_settings')}</h1><button className="btn btn-primary"><Ic n="check" size={18} />{t('save')}</button></div>
      <div className="settings-grid">
        <section className="card form-stack">
          <h3>{t('logo')} · {t('site_name')}</h3>
          <div className="logo-row">
            <div className="logo-box">{s.logo ? <img src={s.logo} alt="" /> : <Ic n="book" size={30} />}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-line btn-sm" onClick={() => logoIn.current.click()}><Ic n="upload" size={16} />{t('upload_logo')}</button>
              {s.logo && <button type="button" className="btn btn-ghost btn-sm" onClick={() => up('logo', '')}>{t('remove_logo')}</button>}
            </div>
            <input ref={logoIn} type="file" hidden accept="image/*" onChange={onLogo} />
          </div>
          <TriField label={t('site_name')} value={s.name} onChange={(v) => up('name', v)} required />
          <TriField label={t('site_sub')} value={s.sub} onChange={(v) => up('sub', v)} required />
        </section>

        <section className="card form-stack">
          <h3>{t('home')}</h3>
          <TriField label={t('hero_title')} value={s.heroTitle} onChange={(v) => up('heroTitle', v)} required />
          <TriField label={t('hero_sub')} value={s.heroSub} onChange={(v) => up('heroSub', v)} area required />
          <div className="form-grid">
            <label className="field"><span>{t('hero_book')}</span>
              <select className="select" value={s.heroBookId} onChange={(e) => up('heroBookId', Number(e.target.value))}>{db.books.filter((b) => b.status !== 'deleted').map((b) => <option key={b.id} value={b.id}>{pick(b.title)}</option>)}</select></label>
            <label className="field"><span>{t('week_book')}</span>
              <select className="select" value={s.weekBookId} onChange={(e) => up('weekBookId', Number(e.target.value))}>{db.books.filter((b) => b.status !== 'deleted').map((b) => <option key={b.id} value={b.id}>{pick(b.title)}</option>)}</select></label>
          </div>
        </section>

        <section className="card form-stack">
          <h3>{t('about')}</h3>
          <TriField label={t('about_text')} value={s.about} onChange={(v) => up('about', v)} area required />
          <div className="field"><span>{t('stats')}</span></div>
          {s.stats.map((st, i) => (
            <div className="repeat" key={i}>
              <label className="field" style={{ maxWidth: 120 }}><span>{t('value')}</span><input className="input" dir="ltr" value={st.value} onChange={(e) => list('stats', i, { value: e.target.value })} /></label>
              <div style={{ flex: 1 }}><TriField label={t('label')} value={st.label} onChange={(v) => list('stats', i, { label: v })} /></div>
              <button type="button" className="icon-btn" onClick={() => up('stats', s.stats.filter((_, j) => j !== i))} aria-label={t('delete')}><Ic n="trash" size={17} /></button>
            </div>
          ))}
          <div><button type="button" className="btn btn-ghost btn-sm" onClick={() => up('stats', [...s.stats, { value: '', label: empty3() }])}><Ic n="plus" size={16} />{t('add_item')}</button></div>
        </section>

        <section className="card form-stack">
          <h3>{t('contact_info')}</h3>
          <div className="form-grid">
            <label className="field"><span>{t('phone')}</span><input className="input" dir="ltr" value={s.contact.phone} onChange={(e) => up('contact', { ...s.contact, phone: e.target.value })} /></label>
            <label className="field"><span>WhatsApp</span><input className="input" dir="ltr" value={s.contact.whatsapp} onChange={(e) => up('contact', { ...s.contact, whatsapp: e.target.value })} /></label>
            <label className="field full"><span>{t('email')}</span><input className="input" dir="ltr" type="email" value={s.contact.email} onChange={(e) => up('contact', { ...s.contact, email: e.target.value })} /></label>
          </div>
          <TriField label={t('address')} value={s.contact.address} onChange={(v) => up('contact', { ...s.contact, address: v })} />
          <h3 style={{ marginTop: 8 }}>{t('social')}</h3>
          <div className="form-grid">
            {SOCIAL.map(([k, ic]) => (
              <label className="field" key={k}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ic n={ic} size={15} />{k}</span>
                <input className="input" dir="ltr" placeholder="https://" value={s.social[k] || ''} onChange={(e) => up('social', { ...s.social, [k]: e.target.value })} /></label>
            ))}
          </div>
          <h3 style={{ marginTop: 8 }}>{t('app_links')}</h3>
          <div className="form-grid">
            <label className="field"><span>Google Play</span><input className="input" dir="ltr" placeholder="https://play.google.com/…" value={s.appLinks.play} onChange={(e) => up('appLinks', { ...s.appLinks, play: e.target.value })} /></label>
            <label className="field"><span>App Store</span><input className="input" dir="ltr" placeholder="https://apps.apple.com/…" value={s.appLinks.appstore} onChange={(e) => up('appLinks', { ...s.appLinks, appstore: e.target.value })} /></label>
          </div>
        </section>

        <section className="card form-stack wide">
          <h3>{t('faq_items')}</h3>
          {s.faq.map((f, i) => (
            <div className="repeat faq-edit" key={i}>
              <div style={{ flex: 1, display: 'grid', gap: 10 }}>
                <TriField label={`${t('question')} ${i + 1}`} value={f.q} onChange={(v) => list('faq', i, { q: v })} required />
                <TriField label={t('answer')} value={f.a} onChange={(v) => list('faq', i, { a: v })} area required />
              </div>
              <button type="button" className="icon-btn" onClick={() => up('faq', s.faq.filter((_, j) => j !== i))} aria-label={t('delete')}><Ic n="trash" size={17} /></button>
            </div>
          ))}
          <div><button type="button" className="btn btn-ghost btn-sm" onClick={() => up('faq', [...s.faq, { q: empty3(), a: empty3() }])}><Ic n="plus" size={16} />{t('add_item')}</button></div>
        </section>
      </div>
      <div style={{ marginTop: 20 }}><button className="btn btn-primary"><Ic n="check" size={18} />{t('save')}</button></div>
    </form>
  );
}
