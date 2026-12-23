import Book3D from '../Book3D.jsx';
import { useApp } from '../../context/AppContext.jsx';

// The 3D book, fed from the admin's multilingual book data.
export default function BookArt({ book, w = 130, open, delay, hov, onClick }) {
  const { lang, pick, catName } = useApp();
  const b = {
    c1: book.colors?.c1 || '#ff8a00', c2: book.colors?.c2 || '#5e2a0d', ink: book.colors?.ink || '#fff4e2',
    cover: book.cover, cat: book.category, t: { [lang]: pick(book.title) }, a: pick(book.author),
  };
  return <Book3D book={b} w={w} lang={lang} T={{ cats: { [book.category]: catName(book.category) } }} open={open} delay={delay} hov={hov} onClick={onClick} />;
}

export function Stars({ r = 5 }) {
  const n = Math.round(r);
  return <span className="stars" aria-label={r + '/5'}>{'★'.repeat(n)}<span>{'★'.repeat(5 - n)}</span></span>;
}

export function MiniCover({ book }) {
  return <span className="mini" style={book.cover ? { backgroundImage: `url("${book.cover}")` } : { '--c1': book.colors?.c1 }} />;
}
