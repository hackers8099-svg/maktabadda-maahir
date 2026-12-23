import { LANGS } from '../i18n.js';
import { IcBag, IcBook, IcMoon, IcSun } from './Icons.jsx';

export default function Nav({ T, lang, setLang, cartCount, onCart, theme, onTheme }) {
  return (
    <nav className="nav glass">
      <div className="logo">
        <div className="logo-ic"><IcBook /></div>
        <span className={lang === 'ar' ? 'callig' : ''}>{T.brand}<small>{T.brandSub}</small></span>
      </div>
      <div className="navlinks">
        {T.nav.map((n, i) => <a key={n} href="#books" className={i === 0 ? 'on' : ''}>{n}</a>)}
      </div>
      <div className="spacer" />
      <div className="seg">
        {LANGS.map((l) => (
          <button key={l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)}>{l.label}</button>
        ))}
      </div>
      <button className="icon-btn theme-btn" onClick={onTheme} aria-label={theme === 'dark' ? 'light mode' : 'dark mode'} key={theme}>
        {theme === 'dark' ? <IcSun /> : <IcMoon />}
      </button>
      <button className="icon-btn" onClick={onCart} aria-label="cart">
        <IcBag />
        {cartCount > 0 && <span className="badge" key={cartCount}>{cartCount}</span>}
      </button>
    </nav>
  );
}
