import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { prettySize, shrinkImage, uploadFile } from '../api/files.js';
import BookArt from '../components/ui/BookArt.jsx';
import Ic from '../components/ui/Ic.jsx';
import { TriField, triMissing } from './parts.jsx';

const blank = (cat) => ({
  title: { ar: '', en: '', so: '' }, author: { ar: '', en: '', so: '' }, description: { ar: '', en: '', so: '' },
  price: 4.99, free: false, category: cat, pages: 100, rating: 5, cover: '', files: [], previewPages: 10,
  colors: { c1: '#ff8a00', c2: '#5e2a0d', ink: '#fff4e2' }, status: 'draft',
});

export default function BookForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, db, pick, bookById, notify, fail } = useApp();
  const existing = id ? bookById(id) : null;
  const [b, setB] = useState(() => (existing ? structuredClone(existing) : blank(db.categories[0]?.id)));
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const coverIn = useRef();
  const fileIn = useRef();
  const up = (k, v) => setB((x) => ({ ...x, [k]: v }));

  const onCover = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { up('cover', await shrinkImage(f, 700)); } catch { notify(t('e_bad_image')); }
    e.target.value = '';
  };
  const onFile = async (e) => {
    const list = [...(e.target.files || [])];
    e.target.value = '';
    setUploading(true);
    try {
      for (const f of list) {
        const saved = await uploadFile(f);
        setB((x) => ({ ...x, files: [...x.files, saved] }));
      }
    } catch (x) { fail(x); }
    setUploading(false);
  };
  // The server deletes a removed file when the book is saved.
  const removeFile = (key) => up('files', b.files.filter((f) => f.key !== key));

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (!pick(b.title).trim() && triMissing(b.title).length === 3) er.title = t('required');
    if (!b.free && !(Number(b.price) > 0)) er.price = t('required');
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await api.saveBook({ ...b, price: b.free ? 0 : Number(b.price), pages: Number(b.pages) || 1, previewPages: Number(b.previewPages) || 0 });
      notify(t('t_saved'));
      nav('/admin/books');
    } catch (x) { fail(x); setBusy(false); }
  };

  const missing = [...new Set([...triMissing(b.title), ...triMissing(b.author), ...triMissing(b.description)])];

  return (
    <form onSubmit={save} noValidate>
      <div className="adm-head">
        <h1>{existing ? t('edit_book') : t('add_book')}</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={() => nav('/admin/books')}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={busy || uploading}><Ic n="check" size={18} />{t('save_book')}</button>
        </div>
      </div>
      {missing.length > 0 && <p className="warn"><Ic n="languages" size={18} />{t('missing_tr')}: {missing.join(' · ').toUpperCase()}</p>}

      <div className="form-cols">
        <div className="card form-stack">
          <TriField label={t('title')} value={b.title} onChange={(v) => up('title', v)} required />
          {errs.title && <span className="err-msg">{errs.title}</span>}
          <TriField label={t('author')} value={b.author} onChange={(v) => up('author', v)} required />
          <TriField label={t('description')} value={b.description} onChange={(v) => up('description', v)} area required />

          <div className="form-grid">
            <label className="field"><span>{t('category')}</span>
              <select className="select" value={b.category} onChange={(e) => up('category', e.target.value)}>
                {db.categories.map((c) => <option key={c.id} value={c.id}>{pick(c.name)}</option>)}
              </select>
            </label>
            <label className="field"><span>{t('status')}</span>
              <select className="select" value={b.status} onChange={(e) => up('status', e.target.value)}>
                <option value="published">{t('published')}</option><option value="draft">{t('draft')}</option>
              </select>
            </label>
            <label className={'field' + (errs.price ? ' err' : '')}><span>{t('price')}</span>
              <input className="input" type="number" min="0" step="0.01" dir="ltr" value={b.free ? 0 : b.price} disabled={b.free} onChange={(e) => up('price', e.target.value)} />
              {errs.price && <span className="err-msg">{errs.price}</span>}
            </label>
            <label className="check" style={{ alignSelf: 'end' }}><input type="checkbox" checked={b.free} onChange={(e) => up('free', e.target.checked)} />{t('free_book')}</label>
            <label className="field"><span>{t('pages')}</span><input className="input" type="number" min="1" dir="ltr" value={b.pages} onChange={(e) => up('pages', e.target.value)} /></label>
            <label className="field"><span>{t('preview_pages')}</span><input className="input" type="number" min="0" dir="ltr" value={b.previewPages} onChange={(e) => up('previewPages', e.target.value)} /></label>
          </div>

          <div className="field"><span>{t('files')}</span>
            <div className="files">
              {b.files.map((f) => (
                <div className="file-row" key={f.key}>
                  <span className="info-ic"><Ic n={f.kind === 'Audio' ? 'headphones' : 'file'} size={18} /></span>
                  <div><b>{f.name}</b><small className="muted"> · {f.kind} · {prettySize(f.size)}</small></div>
                  <button type="button" className="icon-btn" onClick={() => removeFile(f.key)} aria-label={t('delete')}><Ic n="trash" size={17} /></button>
                </div>
              ))}
              <button type="button" className="drop" disabled={uploading} onClick={() => fileIn.current.click()}><Ic n="upload" size={22} />{uploading ? t('uploading') : t('upload_file')}</button>
              <input ref={fileIn} type="file" hidden multiple accept=".pdf,.epub,application/pdf,application/epub+zip,audio/*" onChange={onFile} />
              <small className="muted">{t('file_private')}</small>
            </div>
          </div>
        </div>

        <div className="form-side">
          <div className="card">
            <h3 style={{ marginBottom: 14 }}>{t('live_preview')}</h3>
            <div className="live"><BookArt book={b} w={150} hov /></div>
            <p style={{ textAlign: 'center', fontWeight: 800, marginTop: 14 }}>{pick(b.title) || '—'}</p>
            <p className="muted" style={{ textAlign: 'center', fontSize: 13 }}>{pick(b.author)}</p>
          </div>
          <div className="card form-stack">
            <div className="field"><span>{t('cover')}</span>
              {b.cover && <img src={b.cover} alt="" className="cover-thumb" />}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-line btn-sm" onClick={() => coverIn.current.click()}><Ic n="upload" size={16} />{t('upload_cover')}</button>
                {b.cover && <button type="button" className="btn btn-ghost btn-sm" onClick={() => up('cover', '')}>{t('remove_cover')}</button>}
              </div>
              <input ref={coverIn} type="file" hidden accept="image/*" onChange={onCover} />
            </div>
            {!b.cover && (
              <div className="field"><span>{t('cover_colors')}</span>
                <div className="swatches">
                  {['c1', 'c2', 'ink'].map((k) => <input key={k} type="color" value={b.colors[k]} onChange={(e) => up('colors', { ...b.colors, [k]: e.target.value })} aria-label={k} />)}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
