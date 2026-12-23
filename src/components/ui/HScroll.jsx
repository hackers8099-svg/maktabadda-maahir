import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import Ic from './Ic.jsx';

// A horizontal row with «previous / next» buttons at its ends.
// Buttons only appear when there is more to see on that side, and follow RTL.
export default function HScroll({ className = '', variant = '', children, ...rest }) {
  const ref = useRef();
  const { dir, t } = useApp();
  const [edge, setEdge] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // negative in RTL
    setEdge({ start: pos > 4, end: max - pos > 4 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    [...el.children].forEach((c) => ro.observe(c));
    return () => { el.removeEventListener('scroll', measure); ro.disconnect(); };
  }, [measure, children]);

  // forward = towards the end of the row (left in Arabic, right in English)
  const move = (forward) => {
    const el = ref.current;
    const step = Math.max(160, el.clientWidth * 0.8) * (forward ? 1 : -1) * (dir === 'rtl' ? -1 : 1);
    el.scrollBy({ left: step, behavior: 'smooth' });
  };

  return (
    <div className={`hs ${variant} ${edge.start ? 'pad-start' : ''} ${edge.end ? 'pad-end' : ''}`}>
      {edge.start && <button type="button" className="hs-btn start" onClick={() => move(false)} aria-label={t('prev')}><Ic n="back" size={18} className="flip-rtl" /></button>}
      <div ref={ref} className={'hs-track ' + className} {...rest}>{children}</div>
      {edge.end && <button type="button" className="hs-btn end" onClick={() => move(true)} aria-label={t('next')}><Ic n="arrow" size={18} className="flip-rtl" /></button>}
    </div>
  );
}
