import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useWidth } from '../lib/useWidth.js';
import BookArt, { Stars } from '../components/ui/BookArt.jsx';
import BookCard from '../components/ui/BookCard.jsx';
import Ic from '../components/ui/Ic.jsx';
import HScroll from '../components/ui/HScroll.jsx';

export default function BookPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, pick, price, catName, bookById, publicBooks, inCart, addToCart, owns, isFav, toggleFav, user, lang } = useApp();
  const book = bookById(id);
  const [open, setOpen] = useState(false);
  const narrow = useWidth() < 560;
  useEffect(() => { setOpen(false); const tm = setTimeout(() => setOpen(true), 900); window.scrollTo(0, 0); return () => clearTimeout(tm); }, [id]);

  if (!book) return <div className="page"><div className="wrap empty"><Ic n="book" size={40} /><h3>{t('not_found')}</h3><Link className="btn btn-line" to="/books">{t('books')}</Link></div></div>;

  const own = owns(book.id);
  const similar = publicBooks.filter((b) => b.id !== book.id && b.category === book.category).concat(publicBooks.filter((b) => b.id !== book.id && b.category !== book.category)).slice(0, 6);
  const formats = book.files?.length ? [...new Set(book.files.map((f) => f.kind))].join(' · ') : 'PDF';
  const buy = () => { if (!inCart(book.id)) addToCart(book.id); nav('/cart'); };

  return (
    <div className="page"><div className="wrap">
      <button className="crumb" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/books'))}><Ic n="back" size={18} className="flip-rtl" />{t('back')}</button>
      <div className="bk">
        <div className="bk-stage">
          <BookArt book={book} w={narrow ? 140 : 200} open={open} onClick={() => setOpen(!open)} />
          <span className="hint">{open ? t('close_book') : t('open_book')}</span>
        </div>
        <div>
          <div className="tags"><span className="tag">{catName(book.category)}</span><span className="tag">{formats}</span>{book.free && <span className="tag">{t('free')}</span>}</div>
          <h1>{pick(book.title)}</h1>
          <div className="muted">{pick(book.author)} · <Stars r={book.rating} /> {Number(book.rating).toFixed(1)}</div>
          <div className="bk-actions">
            <span className="bk-price">{price(book)}</span>
            {own ? (
              <Link to={`/read/${book.id}`} className="btn btn-primary"><Ic n="book" size={18} />{t('read_now')}</Link>
            ) : (
              <>
                <button className="btn btn-primary" onClick={buy}><Ic n="lock" size={17} />{book.free ? t('get_free') : t('buy_now')}</button>
                <button className="btn btn-line" onClick={() => addToCart(book.id)} disabled={inCart(book.id)}>{inCart(book.id) ? t('in_cart') : t('add_to_cart')}</button>
              </>
            )}
            {user && (
              <button className="icon-btn" onClick={() => toggleFav(book.id)} aria-pressed={isFav(book.id)} aria-label={isFav(book.id) ? t('fav_remove') : t('fav_add')} title={isFav(book.id) ? t('fav_remove') : t('fav_add')}
                style={isFav(book.id) ? { color: 'var(--accent)' } : undefined}><Ic n="heart" fill={isFav(book.id) ? 'currentColor' : 'none'} /></button>
            )}
          </div>
          {!own && <Link to={`/read/${book.id}?preview=1`} className="btn btn-ghost btn-sm"><Ic n="eye" size={16} />{t('preview')}</Link>}
          <p className="bk-desc" lang={lang}>{pick(book.description)}</p>
          <div className="facts">
            <div><b>{book.pages}</b><span>{t('pages')}</span></div>
            <div><b>{formats.split(' · ')[0]}</b><span>{t('format')}</span></div>
            <div><b>{catName(book.category)}</b><span>{t('category')}</span></div>
          </div>
        </div>
      </div>
      {similar.length > 0 && (
        <section style={{ marginTop: 60 }}>
          <h2 style={{ fontSize: 26, marginBottom: 18 }}>{t('similar')}</h2>
          <HScroll variant="row-hs" className="row-scroll">{similar.map((b, i) => <BookCard key={b.id} book={b} i={i} />)}</HScroll>
        </section>
      )}
    </div></div>
  );
}
