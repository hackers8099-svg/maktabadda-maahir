import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import BookArt, { Stars } from './BookArt.jsx';
import Ic from './Ic.jsx';

// Arch-shaped book card used across the site.
export default function BookCard({ book, i = 0, w = 112, footer }) {
  const { pick, price, inCart, addToCart, removeFromCart, owns, t } = useApp();
  const own = owns(book.id);
  return (
    <article className="acard" style={{ '--i': i }}>
      <div className="acard-art">
        <BookArt book={book} w={w} delay={0.1 + i * 0.05} />
        {(book.free || own) && <span className="acard-badge">{own ? t('owned') : t('free')}</span>}
      </div>
      <h3><Link to={`/books/${book.id}`} className="stretch">{pick(book.title)}</Link></h3>
      <span className="au">{pick(book.author)}</span>
      {footer || (
        <div className="acard-row">
          <div><b>{price(book)}</b><br /><Stars r={book.rating} /></div>
          {!own && (
            <button className={'add' + (inCart(book.id) ? ' on' : '')} aria-label={inCart(book.id) ? t('in_cart') : t('add_to_cart')} title={inCart(book.id) ? t('in_cart') : t('add_to_cart')}
              onClick={(e) => { e.preventDefault(); inCart(book.id) ? removeFromCart(book.id) : addToCart(book.id); }}>
              <Ic n={inCart(book.id) ? 'check' : 'plus'} size={18} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
