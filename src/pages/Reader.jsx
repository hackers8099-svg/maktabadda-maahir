import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { getFile } from '../api/files.js';
import Ic from '../components/ui/Ic.jsx';

// Full-screen reader. Shows the uploaded PDF if there is one; otherwise sample pages.
export default function Reader() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { t, pick, bookById, owns, user, db, price, fail } = useApp();
  const book = bookById(id);
  const own = book && (owns(book.id) || user?.role === 'admin');
  const previewOnly = !own || sp.get('preview') === '1';
  const limit = previewOnly ? Math.max(1, book?.previewPages || 10) : book?.pages || 1;
  const saved = (user && db.progress[user.id]?.[book?.id]) || 1;
  const [page, setPage] = useState(previewOnly ? 1 : saved);
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let u;
    const pdf = book?.files?.find((f) => f.kind === 'PDF');
    if (pdf && !previewOnly) getFile(pdf.key).then((blob) => { if (blob) { u = URL.createObjectURL(blob); setUrl(`${u}#page=${saved}`); } }).catch(fail);
    return () => u && URL.revokeObjectURL(u);
  }, [book?.id, previewOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (user && own && !previewOnly) api.saveProgress(book.id, page); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e) => {
      const fwd = document.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const bck = document.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd) setPage((p) => Math.min(limit + (previewOnly ? 1 : 0), p + 1));
      if (e.key === bck) setPage((p) => Math.max(1, p - 1));
      if (e.key === 'Escape') nav(-1);
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [limit, previewOnly, nav]);

  if (!book) return <Navigate to="/books" replace />;
  const ended = previewOnly && page > limit;
  // The server gives the PDF to owners only; others see the sample pages.
  const showPdf = url && !previewOnly;

  return (
    <div className="reader" role="dialog" aria-label={pick(book.title)}>
      <div className="reader-bar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('back')}><Ic n="back" className="flip-rtl" /></button>
        <b>{pick(book.title)}{previewOnly && <span className="muted"> · {t('preview')}</span>}</b>
        {!showPdf && !ended && <span className="muted" style={{ fontSize: 13 }}>{t('page_of', { a: page, b: previewOnly ? limit : book.pages })}</span>}
      </div>
      <div className="reader-body" style={showPdf ? { padding: 0, display: 'block' } : undefined}>
        {showPdf ? <iframe className="reader-frame" src={url} title={pick(book.title)} /> : ended ? (
          <div className="sheet preview-end">
            <Ic n="lock" size={40} />
            <h2>{t('preview_end')}</h2>
            <Link to={`/books/${book.id}`} className="btn btn-primary">{price(book)} · {book.free ? t('get_free') : t('buy_now')}</Link>
          </div>
        ) : (
          <article className="sheet" key={page}>
            {page === 1 ? <h2>{pick(book.title)}</h2> : null}
            {page === 1 && <p style={{ textAlign: 'center' }}>{pick(book.author)}</p>}
            <p>{pick(book.description)}</p>
            <div className="lines">{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ width: 70 + ((i * 37 + page * 13) % 30) + '%' }} />)}</div>
            <p className="note">{t('sample_note')}</p>
          </article>
        )}
      </div>
      {!showPdf && !ended && (
        <div className="reader-foot">
          <button className="btn btn-ghost btn-sm" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}><Ic n="back" size={16} className="flip-rtl" />{t('prev')}</button>
          <span className="muted" style={{ fontSize: 13, minWidth: 70, textAlign: 'center' }}>{page} / {previewOnly ? limit : book.pages}</span>
          <button className="btn btn-primary btn-sm" onClick={() => setPage(page + 1)} disabled={!previewOnly && page >= book.pages}>{t('next')}<Ic n="arrow" size={16} className="flip-rtl" /></button>
        </div>
      )}
    </div>
  );
}
