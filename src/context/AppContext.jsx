import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { api, getDb, subscribe } from '../api/store.js';
import { errorText, translate } from '../lib/strings.js';
import { useTheme } from '../lib/useTheme.js';

const Ctx = createContext(null);
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

export function AppProvider({ children }) {
  const db = useSyncExternalStore(subscribe, getDb);
  const [lang, setLangState] = useState(() => { const l = read('mk-lang2', 'ar'); return ['ar', 'en', 'so'].includes(l) ? l : 'ar'; });
  const [theme, toggleTheme, setTheme] = useTheme();
  const [cart, setCart] = useState(() => read('mk-cart', []));
  const [toast, setToast] = useState(null);
  const [activeSection, setActiveSection] = useState('hero');
  const toastTimer = useRef();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const setLang = (l) => { setLangState(l); write('mk-lang2', l); };
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  useEffect(() => { write('mk-cart', cart); }, [cart]);

  const t = useCallback((k, v) => translate(lang, k, v), [lang]);
  const pick = useCallback((o) => (o ? o[lang] || o.ar || o.en || o.so || '' : ''), [lang]);
  const user = db.users.find((u) => u.id === db.session) || null;
  const settings = db.settings;
  useEffect(() => { if (settings.name) document.title = pick(settings.name); }, [settings.name, pick]);

  const notify = useCallback((msg) => {
    setToast({ msg, id: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Shows what went wrong when the server refuses or cannot be reached.
  const fail = useCallback((e) => notify(errorText(t, e)), [notify, t]);

  const value = useMemo(() => {
    const books = db.books.filter((b) => b.status === 'published' || user?.role === 'admin');
    const owned = user ? db.library[user.id] || [] : [];
    const favs = user ? db.favorites[user.id] || [] : [];
    return {
      db, settings, lang, setLang, dir, t, pick, theme, toggleTheme, setTheme, user, toast, notify, fail,
      activeSection, setActiveSection,
      publicBooks: db.books.filter((b) => b.status === 'published'),
      books,
      bookById: (id) => db.books.find((b) => String(b.id) === String(id)),
      catName: (id) => pick(db.categories.find((c) => c.id === id)?.name) || '',
      cart,
      inCart: (id) => cart.includes(id),
      addToCart: (id) => { if (!cart.includes(id)) { setCart([...cart, id]); notify(t('t_added')); } },
      removeFromCart: (id) => { setCart(cart.filter((x) => x !== id)); notify(t('t_removed')); },
      clearCart: () => setCart([]),
      owns: (id) => owned.includes(id),
      owned,
      isFav: (id) => favs.includes(id),
      favs,
      toggleFav: (id) => user && api.toggleFavorite(id).catch(fail),
      price: (b) => (b.free || !b.price ? t('free') : '$' + Number(b.price).toFixed(2)),
    };
  }, [db, settings, lang, dir, t, pick, theme, toggleTheme, setTheme, user, toast, notify, fail, activeSection, cart]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
