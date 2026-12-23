// Talks to the PHP server. On the website it is at /api of the same address;
// the phone apps need its full address in VITE_API_URL when they are built.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const KEY = 'mk-token';

let token = null;
try { token = localStorage.getItem(KEY); } catch { /* private mode */ }

export function setToken(t) {
  token = t;
  try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}
export const hasToken = () => !!token;

// error.message is a key of the "e_..." texts in strings.js
export async function request(method, path, body, as = 'json') {
  const form = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${BASE}/${path}`, {
      method,
      headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && !form && { 'Content-Type': 'application/json' }) },
      body: form ? body : body && JSON.stringify(body),
    });
  } catch { throw new Error('offline'); }
  if (res.ok && as === 'blob') return res.blob();
  // Anything but JSON means the PHP server itself did not answer.
  const data = await res.json().catch(() => { throw new Error('offline'); });
  if (!res.ok) throw new Error(data.error || 'server_error');
  return data;
}

/** Address of a picture stored on the server. */
export const mediaUrl = (p) => (p && p.startsWith('media/') ? `${BASE}/${p}` : p || '');
