import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../api/store.js';
import { LANGS } from '../../lib/strings.js';
import Ic from '../ui/Ic.jsx';
import Dropdown from '../ui/Dropdown.jsx';

export const SECTIONS = [
  ['hero', 'home'], ['books', 'books'], ['week', 'week'], ['features', 'features'],
  ['about', 'about'], ['app', 'app'], ['faq', 'faq'], ['contact', 'contact'],
];

// Scrolls to a home-page section, coming back to the home page first if needed.
export function useGoSection() {
  const nav = useNavigate();
  const loc = useLocation();
  return (id) => {
    if (loc.pathname === '/') {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else nav('/', { state: { to: id } });
  };
}

export function Brand() {
  const { settings, pick, lang } = useApp();
  return (
    <Link to="/" className="brand" aria-label={pick(settings.name)}>
      {settings.logo ? <img src={settings.logo} alt="" className="brand-logo" /> : <span className="brand-mark"><Ic n="book" size={19} /></span>}
      <span className="brand-txt">
        <b className={lang === 'ar' ? 'callig' : ''}>{pick(settings.name)}</b>
        <small>{pick(settings.sub)}</small>
      </span>
    </Link>
  );
}

export function LangMenu() {
  const { lang, setLang, t } = useApp();
  const cur = LANGS.find((l) => l.id === lang);
  return (
    <Dropdown label={<><Ic n="globe" size={17} /><span>{cur.code}</span><span className="sr">{t('language')}</span></>}>
      {LANGS.map((l) => (
        <button key={l.id} role="menuitemradio" aria-checked={lang === l.id} className={'dd-item' + (lang === l.id ? ' on' : '')} onClick={() => setLang(l.id)} lang={l.id}>
          <span className="code">{l.code}</span><span>{l.name}</span>{lang === l.id && <Ic n="check" size={16} className="tick" />}
        </button>
      ))}
    </Dropdown>
  );
}

function UserMenu() {
  const { user, t, notify } = useApp();
  const nav = useNavigate();
  if (!user) return <Link to="/login" className="icon-btn" aria-label={t('login')} title={t('login')}><Ic n="user" /></Link>;
  return (
    <Dropdown button={({ open, toggle }) => (
      <button className="icon-btn" aria-haspopup="true" aria-expanded={open} aria-label={t('account')} onClick={toggle}>
        <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
      </button>
    )}>
      <div className="dd-head"><b>{user.name}</b><small>{user.email}</small></div>
      <div className="dd-sep" />
      {user.role === 'admin' && <><Link to="/admin" className="dd-item"><Ic n="dash" size={18} />{t('admin_panel')}</Link><div className="dd-sep" /></>}
      <Link to="/account" className="dd-item"><Ic n="library" size={18} />{t('my_library')}</Link>
      <Link to="/account/orders" className="dd-item"><Ic n="receipt" size={18} />{t('my_orders')}</Link>
      <Link to="/account/favorites" className="dd-item"><Ic n="heart" size={18} />{t('favorites')}</Link>
      <Link to="/account/settings" className="dd-item"><Ic n="gear" size={18} />{t('settings')}</Link>
      <div className="dd-sep" />
      <button className="dd-item" onClick={() => { nav('/'); api.signOut().then(() => notify(t('logout'))); }}><Ic n="logout" size={18} />{t('logout')}</button>
    </Dropdown>
  );
}

export default function Header() {
  const { t, theme, toggleTheme, cart, activeSection } = useApp();
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  const go = useGoSection();
  const onHome = loc.pathname === '/';
  const isOn = (id) => (onHome ? activeSection === id : id === 'books' && loc.pathname.startsWith('/books'));

  return (
    <header className="hdr">
      <div className="wrap hdr-in">
        <Brand />
        <nav className="hdr-nav" aria-label={t('menu')}>
          {SECTIONS.map(([id, k]) => (
            <button key={id} className={isOn(id) ? 'on' : ''} aria-current={isOn(id) ? 'true' : undefined} onClick={() => go(id)}>{t(k)}</button>
          ))}
        </nav>
        <div className="hdr-tools">
          <span className="hide-sm"><LangMenu /></span>
          <button className="icon-btn hide-sm" onClick={toggleTheme} aria-label={theme === 'dark' ? t('theme_light') : t('theme_dark')} title={theme === 'dark' ? t('theme_light') : t('theme_dark')}>
            <Ic n={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <Link to="/cart" className="icon-btn" aria-label={t('cart')} title={t('cart')}>
            <Ic n="bag" />{cart.length > 0 && <span className="dot-count" key={cart.length}>{cart.length}</span>}
          </Link>
          <UserMenu />
          <button className="icon-btn burger" onClick={() => setDrawer(true)} aria-label={t('menu')}><Ic n="menu" /></button>
        </div>
      </div>

      {drawer && createPortal(
        <div dir={document.documentElement.dir}>
          <div className="drawer-ov" onClick={() => setDrawer(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={t('menu')}>
            <div className="drawer-top"><Brand /><button className="icon-btn" onClick={() => setDrawer(false)} aria-label={t('close')}><Ic n="x" /></button></div>
            {SECTIONS.map(([id, k]) => (
              <button key={id} className={'dd-item' + (isOn(id) ? ' on' : '')} onClick={() => { setDrawer(false); setTimeout(() => go(id), 50); }}>{t(k)}</button>
            ))}
            <div className="dd-sep" />
            <DrawerPrefs />
          </aside>
        </div>, document.body
      )}
    </header>
  );
}

function DrawerPrefs() {
  const { t, lang, setLang, theme, setTheme } = useApp();
  return (
    <>
      <small className="muted" style={{ fontWeight: 700, marginTop: 6 }}>{t('language')}</small>
      <div className="seg">{LANGS.map((l) => <button key={l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)}>{l.code}</button>)}</div>
      <small className="muted" style={{ fontWeight: 700, marginTop: 10 }}>{t('theme')}</small>
      <div className="seg">
        <button className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')}>{t('light')}</button>
        <button className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')}>{t('dark')}</button>
      </div>
    </>
  );
}
