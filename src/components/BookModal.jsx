import { useEffect, useState } from 'react';
import Book3D from './Book3D.jsx';
import { IcBook, IcLock, IcX, Stars } from './Icons.jsx';
import { money } from '../data/books.js';
import { useWidth } from '../lib/useWidth.js';

export default function BookModal({ book, lang, T, inCart, onClose, onBuy, onAdd }) {
  const [open, setOpen] = useState(false);
  const narrow = useWidth() < 520;
  // open the book shortly after the modal appears
  useEffect(() => { const t = setTimeout(() => setOpen(true), 650); return () => clearTimeout(t); }, []);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal glass" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn close" onClick={onClose} aria-label="close"><IcX /></button>
        <div className="modal-stage">
          <Book3D book={book} w={narrow ? 140 : 190} lang={lang} T={T} open={open} onClick={() => setOpen(!open)} />
          <div className="hint">{T.hint}</div>
        </div>
        <div className="mstack">
          <div className="tags"><span className="tag-s">{T.cats[book.cat]}</span><span className="tag-s">PDF · EPUB · Audio</span></div>
          <h2>{book.t[lang]}</h2>
          <div className="au">{book.a} · <Stars r={book.rating} /> {book.rating.toFixed(1)}</div>
          <p className="desc">{book.d[lang]}</p>
          <div className="facts">
            <div><b>{book.pages}</b><span>{T.pages}</span></div>
            <div><b>PDF</b><span>{T.format}</span></div>
            <div><b>{T.langName}</b><span>{T.lang}</span></div>
          </div>
          <div className="buyrow">
            <span className="price">{money(book.price)}</span>
            <button className="btn primary" onClick={onBuy}><IcLock /> {T.buy}</button>
            <button className="btn ghost" onClick={onAdd}>{inCart ? '✓ ' + T.inCart : T.addCart}</button>
          </div>
          <div>
            <button className="btn ghost small" onClick={() => setOpen(!open)}><IcBook /> {open ? T.closeB : T.open}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
