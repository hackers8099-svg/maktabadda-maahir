import { Orn } from './Icons.jsx';
import { isRtl } from '../i18n.js';

// A 3D book: spins in on mount, tilts on hover, and with `open` the cover
// swings open and two pages turn after it.
export default function Book3D({ book, w, lang, T, open = false, delay = 0, hov = false, onClick }) {
  const style = { '--w': w + 'px', '--c1': book.c1, '--c2': book.c2, '--ink': book.ink, '--d': delay + 's' };
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  return (
    <div className={'book3d' + (open ? ' open' : '') + (hov ? ' hov' : '')} style={style} dir="ltr" onClick={onClick}>
      <div className="b-shadow" />
      <div className="b-intro">
        <div className="b-inner">
          <div className="b-back" />
          <div className="b-spine" />
          <div className="b-edge" />
          <div className="b-top" />
          <div className="b-page base">
            <div className="face paper"><Orn /><div className="pt" dir={dir}>{book.t[lang]}</div><div className="lines" /></div>
          </div>
          <div className="b-page f1">
            <div className="face paper"><div className="lines" /></div>
            <div className="face paper back"><div className="lines" /></div>
          </div>
          <div className="b-page f2">
            <div className="face paper"><div className="lines" /></div>
            <div className="face paper back"><div className="pt big">بسم الله</div><div className="lines" /></div>
          </div>
          <div className="b-cover">
            {book.cover ? (
              <div className="face cover-front has-img" style={{ backgroundImage: `url("${book.cover}")` }} role="img" aria-label={book.t[lang]} />
            ) : (
              <div className="face cover-front" dir={dir}>
                <div className="cat">{T.cats[book.cat]}</div>
                <Orn />
                <div><div className="ti">{book.t[lang]}</div><div className="au">{book.a}</div></div>
              </div>
            )}
            <div className="face back cover-inside" />
          </div>
        </div>
      </div>
    </div>
  );
}
