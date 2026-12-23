import { useEffect, useState } from 'react';

// Light / dark. Until the person picks one, it follows the phone or computer.
const KEY = 'mk-theme';
const mq = () => window.matchMedia('(prefers-color-scheme: dark)');
const readSaved = () => { try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch { return null; } };

export function useTheme() {
  const [saved, setSaved] = useState(readSaved);
  const [systemDark, setSystemDark] = useState(() => mq().matches);

  useEffect(() => {
    const m = mq();
    const on = (e) => setSystemDark(e.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  const theme = saved || (systemDark ? 'dark' : 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (saved) root.dataset.theme = saved; else delete root.dataset.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#1c0d05' : '#fbf4ea';
  }, [saved, theme]);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setSaved(next);
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
  };

  // choose(null) goes back to following the device
  const choose = (mode) => {
    setSaved(mode);
    try { if (mode) localStorage.setItem(KEY, mode); else localStorage.removeItem(KEY); } catch { /* private mode */ }
  };

  return [theme, toggle, choose, saved];
}
