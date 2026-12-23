import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import Ic from '../ui/Ic.jsx';
import { Brand, SECTIONS, useGoSection } from './Header.jsx';

export const SOCIAL = [['facebook', 'facebook'], ['instagram', 'instagram'], ['youtube', 'youtube'], ['telegram', 'telegram'], ['x', 'xlogo'], ['tiktok', 'tiktok']];

export function SocialLinks() {
  const { settings } = useApp();
  const list = SOCIAL.filter(([k]) => settings.social?.[k]);
  if (!list.length) return null;
  return (
    <div className="socials">
      {list.map(([k, ic]) => (
        <a key={k} href={settings.social[k]} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={k}><Ic n={ic} size={18} /></a>
      ))}
    </div>
  );
}

export default function Footer() {
  const { t, pick, settings } = useApp();
  const go = useGoSection();
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-in">
          <div>
            <Brand />
            <p className="muted" style={{ marginTop: 14, maxWidth: 360 }}>{pick(settings.heroSub)}</p>
            <SocialLinks />
          </div>
          <div>
            <h4>{t('menu')}</h4>
            <div className="ftr-links">{SECTIONS.slice(0, 4).map(([id, k]) => <button key={id} onClick={() => go(id)}>{t(k)}</button>)}</div>
          </div>
          <div>
            <h4>{t('account')}</h4>
            <div className="ftr-links">
              <Link to="/books">{t('books')}</Link>
              <Link to="/account">{t('my_library')}</Link>
              <Link to="/cart">{t('cart')}</Link>
              <button onClick={() => go('contact')}>{t('contact')}</button>
            </div>
          </div>
        </div>
        <div className="ftr-bottom"><span>© {new Date().getFullYear()} {pick(settings.sub)} · {t('rights')}</span><span>العربية · English · Soomaali</span></div>
      </div>
    </footer>
  );
}
