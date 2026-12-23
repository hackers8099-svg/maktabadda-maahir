import { useEffect, useRef, useState } from 'react';
import Ic from './Ic.jsx';

// Small accessible dropdown: closes on outside click, Escape, or choosing an item.
export default function Dropdown({ label, button, children, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', off);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className={'dd ' + className + (open ? ' open' : '')} ref={ref}>
      {button ? button({ open, toggle: () => setOpen(!open) }) : (
        <button className="dd-btn" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)}>
          {label}<Ic n="chev" size={16} className="chev" />
        </button>
      )}
      {open && <div className="dd-panel" role="menu" onClick={(e) => { if (e.target.closest('.dd-item')) setOpen(false); }}>{children}</div>}
    </div>
  );
}
