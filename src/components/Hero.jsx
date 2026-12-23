import Book3D from './Book3D.jsx';
import { useWidth } from '../lib/useWidth.js';

export default function Hero({ T, lang, featured, onOpen }) {
  const narrow = useWidth() < 520;
  return (
    <section className="hero">
      <div>
        <div className="kicker glass reveal"><i />{T.kicker}</div>
        <h1 className="reveal" style={{ animationDelay: '.08s' }}>{T.title}</h1>
        <p className="sub reveal" style={{ animationDelay: '.16s' }}>{T.sub}</p>
        <div className="ctas reveal" style={{ animationDelay: '.24s' }}>
          <a href="#books" className="btn primary">{T.cta} {lang === 'ar' ? '←' : '→'}</a>
          <button className="btn ghost" onClick={() => onOpen(featured)}>▶ {T.cta2}</button>
        </div>
        <div className="stats reveal" style={{ animationDelay: '.32s' }}>
          {T.stats.map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}
        </div>
      </div>
      <div className="stage">
        <div className="ring glass" />
        <div className="float">
          <Book3D book={featured} w={narrow ? 160 : 210} lang={lang} T={T} delay={0.2} hov onClick={() => onOpen(featured)} />
        </div>
        <div className="chipf glass" style={{ top: '14%', insetInlineStart: '2%', animationDelay: '-1s' }}>
          <span className="dot">★</span><div>{T.chip1[0]}<small>{T.chip1[1]}</small></div>
        </div>
        <div className="chipf glass" style={{ bottom: '14%', insetInlineEnd: '0%', animationDelay: '-3s' }}>
          <span className="dot">♪</span><div>{T.chip2[0]}<small>{T.chip2[1]}</small></div>
        </div>
      </div>
    </section>
  );
}
