import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { refresh } from './api/store.js';
import { isNative } from './lib/payments.js';
import { errorText } from './lib/strings.js';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import Ic from './components/ui/Ic.jsx';
import Home from './pages/Home.jsx';
import Books from './pages/Books.jsx';
import BookPage from './pages/BookPage.jsx';
import Cart from './pages/Cart.jsx';
import Login from './pages/Login.jsx';
import Reader from './pages/Reader.jsx';
import Account, { Favorites, Library, Orders, Settings } from './pages/account/Account.jsx';

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));
const Setup = lazy(() => import('./pages/Setup.jsx'));

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Toast() {
  const { toast } = useApp();
  return <div aria-live="polite" className="sr-live">{toast && <div className="toast" key={toast.id}>{toast.msg}</div>}</div>;
}

// Bottom tab bar — only inside the Play Store / App Store apps.
function TabBar() {
  const { t, cart } = useApp();
  const items = [['/', 'book', 'home'], ['/books', 'search', 'books'], ['/cart', 'bag', 'cart'], ['/account', 'user', 'account']];
  return (
    <nav className="tabbar" aria-label={t('menu')}>
      {items.map(([to, ic, k]) => (
        <NavLink key={to} to={to} end={to === '/'}>
          <Ic n={ic} size={22} />{t(k)}{to === '/cart' && cart.length > 0 && <span className="dot-count" style={{ top: 2, insetInlineEnd: '28%' }}>{cart.length}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

function SiteLayout() {
  const native = isNative();
  return (
    <div className={native ? 'has-tabbar' : ''} style={native ? { paddingBottom: 70 } : undefined}>
      <a href="#main" className="sr" onFocus={(e) => e.target.classList.remove('sr')} onBlur={(e) => e.target.classList.add('sr')}>Skip</a>
      <Header />
      <main id="main"><Outlet /></main>
      <Footer />
      {native && <TabBar />}
    </div>
  );
}

// Until the first answer from the server: a spinner, the first-time setup, or what went wrong.
function Gate({ children }) {
  const { db, t } = useApp();
  if (db.ready) return children;
  const wait = <div className="page"><div className="spinner" style={{ margin: '30vh auto 0' }} /></div>;
  if (!db.error) return wait;
  if (db.error === 'setup_needed') return <Suspense fallback={wait}><Setup /></Suspense>;
  return (
    <div className="page"><div className="empty" role="alert" style={{ marginTop: '20vh' }}>
      <h3>{errorText(t, { message: db.error })}</h3>
      {import.meta.env.DEV && <p dir="ltr">Start MySQL in XAMPP, then run: npm start</p>}
      <br /><button className="btn btn-primary" onClick={refresh}>{t('retry')}</button>
    </div></div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Gate>
      <HashRouter>
        <ScrollTop />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<Home />} />
            <Route path="books" element={<Books />} />
            <Route path="books/:id" element={<BookPage />} />
            <Route path="cart" element={<Cart />} />
            <Route path="login" element={<Login />} />
            <Route path="account" element={<Account />}>
              <Route index element={<Library />} />
              <Route path="orders" element={<Orders />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Home />} />
          </Route>
          <Route path="read/:id" element={<Reader />} />
          <Route path="admin/*" element={<Suspense fallback={<div className="page"><div className="spinner" style={{ margin: '80px auto' }} /></div>}><AdminApp /></Suspense>} />
        </Routes>
        <Toast />
      </HashRouter>
      </Gate>
    </AppProvider>
  );
}
