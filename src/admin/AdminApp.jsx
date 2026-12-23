import { useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { Brand, LangMenu } from '../components/layout/Header.jsx';
import Ic from '../components/ui/Ic.jsx';
import Overview from './Overview.jsx';
import BooksAdmin from './BooksAdmin.jsx';
import BookForm from './BookForm.jsx';
import { Categories, Messages, OrdersAdmin, UsersAdmin } from './Lists.jsx';
import SiteSettings from './SiteSettings.jsx';
import '../styles/admin.css';

const NAV = [
  ['', 'dash', 'overview'], ['books', 'book', 'books'], ['categories', 'tag', 'categories'], ['orders', 'receipt', 'orders'],
  ['users', 'users', 'users'], ['messages', 'mail', 'messages'], ['settings', 'gear', 'site_settings'],
];

export default function AdminApp() {
  const { user, t, theme, toggleTheme, db } = useApp();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ back: loc.pathname }} />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  const unread = db.messages.filter((m) => !m.read).length;

  return (
    <div className="adm">
      <aside className={'adm-side' + (open ? ' open' : '')}>
        <div className="adm-brand"><Brand /></div>
        <nav aria-label={t('admin_panel')}>
          {NAV.map(([p, ic, k]) => (
            <NavLink key={k} to={'/admin' + (p ? '/' + p : '')} end={!p} onClick={() => setOpen(false)}>
              <Ic n={ic} size={19} />{t(k)}{k === 'messages' && unread > 0 && <span className="adm-badge">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="adm-back"><Ic n="back" size={18} className="flip-rtl" />{t('back_to_site')}</Link>
      </aside>
      {open && <div className="drawer-ov adm-ov" onClick={() => setOpen(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button className="icon-btn adm-burger" onClick={() => setOpen(true)} aria-label={t('menu')}><Ic n="menu" /></button>
          <b className="adm-title">{t('admin_panel')}</b>
          <div className="hdr-tools">
            <LangMenu />
            <button className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? t('theme_light') : t('theme_dark')}><Ic n={theme === 'dark' ? 'sun' : 'moon'} /></button>
            <span className="avatar" title={user.name}>{user.name.slice(0, 1)}</span>
          </div>
        </header>
        <div className="adm-body">
          <Routes>
            <Route index element={<Overview />} />
            <Route path="books" element={<BooksAdmin />} />
            <Route path="books/new" element={<BookForm />} />
            <Route path="books/:id" element={<BookForm />} />
            <Route path="categories" element={<Categories />} />
            <Route path="orders" element={<OrdersAdmin />} />
            <Route path="users" element={<UsersAdmin />} />
            <Route path="messages" element={<Messages />} />
            <Route path="settings" element={<SiteSettings />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
