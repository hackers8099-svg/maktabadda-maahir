// The data every page reads. It comes from the PHP server in one piece (GET /api/state),
// already limited to what this visitor may see. After a change it is read again.
import { hasToken, mediaUrl, request, setToken } from './client.js';

const EMPTY = {
  ready: false, error: null,
  settings: {}, demoPayments: false, categories: [], books: [], users: [], orders: [], messages: [],
  library: {}, favorites: {}, progress: {}, session: null,
};

let db = EMPTY;
const subs = new Set();
const set = (patch) => { db = { ...db, ...patch }; subs.forEach((f) => f()); };

export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const getDb = () => db;

let latest = 0;
export async function refresh() {
  const n = ++latest;
  try {
    const s = await request('GET', 'state');
    if (n !== latest) return; // a newer answer is on its way
    if (!s.session && hasToken()) setToken(null); // expired
    set({
      ...s, ready: true, error: null,
      settings: { ...s.settings, logo: mediaUrl(s.settings.logo) },
      books: s.books.map((b) => ({ ...b, cover: mediaUrl(b.cover) })),
    });
  } catch (e) {
    if (n === latest) set({ error: e.message });
  }
}
refresh();

const change = async (method, path, body) => { const r = await request(method, path, body); await refresh(); return r; };
const enter = async (path, body) => {
  const { token } = await request('POST', path, body);
  setToken(token);
  await refresh();
  return db.users.find((u) => u.id === db.session);
};

let progressTimer;

export const api = {
  // first-time setup, only while the server has no database
  setupInfo: () => request('GET', 'setup'),
  setup: async (f) => { const r = await request('POST', 'setup', f); setToken(r.token || null); return r; },

  // account
  signIn: (email, password) => enter('login', { email, password }),
  register: (name, email, password) => enter('register', { name, email, password }),
  forgotPassword: (email, lang) => request('POST', 'password/forgot', { email, lang }),
  resetPassword: (email, code, password) => enter('password/reset', { email, code, password }),
  signOut: async () => { await request('POST', 'logout').catch(() => {}); setToken(null); await refresh(); },
  saveMe: (patch) => change('POST', 'me', patch),

  // readers
  createOrder: (books, method, phone) => change('POST', 'orders', { books, method, phone }),
  toggleFavorite: (bookId) => {
    const on = !(db.favorites[db.session] || []).includes(bookId);
    return change(on ? 'POST' : 'DELETE', 'favorites/' + bookId);
  },
  saveProgress: (bookId, page) => {
    const mine = db.progress[db.session] || {};
    if (mine[bookId] === page) return;
    set({ progress: { ...db.progress, [db.session]: { ...mine, [bookId]: page } } });
    clearTimeout(progressTimer); // turning pages fast sends only the last one
    progressTimer = setTimeout(() => request('POST', 'progress/' + bookId, { page }).catch(() => {}), 500);
  },
  sendMessage: (msg) => change('POST', 'messages', msg),

  // admin
  saveSettings: (s) => change('POST', 'admin/settings', s),
  saveCategory: (c) => change('POST', 'admin/categories' + (c.id ? '/' + c.id : ''), c),
  deleteCategory: (id) => change('DELETE', 'admin/categories/' + id),
  saveBook: (b) => change('POST', 'admin/books' + (b.id ? '/' + b.id : ''), b),
  deleteBook: (id) => change('DELETE', 'admin/books/' + id),
  markMessage: (id, read = true) => change('POST', 'admin/messages/' + id, { read }),
  deleteMessage: (id) => change('DELETE', 'admin/messages/' + id),
};
