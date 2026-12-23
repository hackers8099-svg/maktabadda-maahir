const svg = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' };

export const IcBook = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2.2" {...svg}><path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5" /><path d="M8 7h7" /></svg>
);
export const IcBag = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" strokeWidth="2" {...svg}><path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>
);
export const IcX = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2.4" {...svg}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const IcSearch = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" strokeWidth="2.2" {...svg} style={{ opacity: 0.6 }}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const IcLock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2.4" {...svg}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);
export const IcSun = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2.2" {...svg}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
export const IcMoon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2.2" {...svg}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>
);
export const Orn = () => (
  <svg viewBox="0 0 100 100" className="orn" fill="none" stroke="currentColor" strokeWidth="2.2">
    <rect x="22" y="22" width="56" height="56" /><rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" />
    <circle cx="50" cy="50" r="13" /><circle cx="50" cy="50" r="4" fill="currentColor" />
  </svg>
);
export const Stars = ({ r }) => {
  const n = Math.round(r);
  return <span className="stars">{'★'.repeat(n)}<span>{'★'.repeat(5 - n)}</span></span>;
};
