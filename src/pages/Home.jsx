import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { useReveal } from '../lib/useReveal.js';
import { useWidth } from '../lib/useWidth.js';
import BookArt from '../components/ui/BookArt.jsx';
import BookCard from '../components/ui/BookCard.jsx';
import Ic from '../components/ui/Ic.jsx';
import HScroll from '../components/ui/HScroll.jsx';
import { SocialLinks } from '../components/layout/Footer.jsx';
import { SECTIONS } from '../components/layout/Header.jsx';

export default function Home() {
  const { setActiveSection, lang } = useApp();
  const loc = useLocation();
  const nav = useNavigate();
  useReveal([lang]);

  // arriving from another page with a section to show
  useEffect(() => {
    const to = loc.state?.to;
    if (to) {
      setTimeout(() => document.getElementById(to)?.scrollIntoView({ behavior: 'smooth' }), 80);
      nav('.', { replace: true, state: null });
    }
  }, [loc.state]); // eslint-disable-line react-hooks/exhaustive-deps

  // highlight the nav link of the section on screen
  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (vis) setActiveSection(vis.target.id);
    }, { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.25, 0.5] });
    els.forEach((e) => io.observe(e));
    return () => { io.disconnect(); setActiveSection('hero'); };
  }, [setActiveSection]);

  return (
    <>
      <Hero />
      <BooksSection />
      <WeekSection />
      <Features />
      <About />
      <AppSection />
      <Faq />
      <Contact />
    </>
  );
}

function Hero() {
  const { settings, pick, t, bookById, publicBooks } = useApp();
  const narrow = useWidth() < 560;
  const book = bookById(settings.heroBookId) || publicBooks[0];
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (
    <section className="hero" id="hero">
      <div className="wrap hero-in">
        <div className="hero-copy">
          <span className="kicker">{pick(settings.sub)}</span>
          <h1>{pick(settings.heroTitle)}</h1>
          <p>{pick(settings.heroSub)}</p>
          <div className="hero-ctas">
            <button className="btn btn-primary" onClick={() => go('books')}>{t('browse')}<Ic n="arrow" size={18} className="flip-rtl" /></button>
            {book && <Link to={`/books/${book.id}`} className="btn btn-line"><Ic n="play" size={16} />{t('watch')}</Link>}
          </div>
          <div className="hero-stats">
            {settings.stats.map((s, i) => <div key={i}><b>{s.value}</b><span>{pick(s.label)}</span></div>)}
          </div>
        </div>
        <div className="hero-art">
          <div className="arch"><div className="arch-in">{book && <Link to={`/books/${book.id}`} aria-label={pick(book.title)}><BookArt book={book} w={narrow ? 150 : 200} hov delay={0.3} /></Link>}</div></div>
        </div>
      </div>
    </section>
  );
}

function BooksSection() {
  const { t, db, publicBooks, pick } = useApp();
  const [cat, setCat] = useState('all');
  const list = publicBooks.filter((b) => cat === 'all' || b.category === cat).slice(0, 8);
  return (
    <section className="sec" id="books">
      <div className="wrap">
        <div className="sec-head reveal"><span className="kicker">{t('books')}</span><h2>{t('browse')}</h2></div>
        <HScroll variant="chips-hs" className="chips" role="tablist">
          <button className={'chip' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')} role="tab" aria-selected={cat === 'all'}>{t('all')}</button>
          {db.categories.map((c) => <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)} role="tab" aria-selected={cat === c.id}>{pick(c.name)}</button>)}
        </HScroll>
        <div className="grid" key={cat}>{list.map((b, i) => <BookCard key={b.id} book={b} i={i} />)}</div>
        {list.length === 0 && <p className="empty">{t('no_results')}</p>}
        <div style={{ textAlign: 'center', marginTop: 34 }}><Link to="/books" className="btn btn-line">{t('view_all')}<Ic n="arrow" size={18} className="flip-rtl" /></Link></div>
      </div>
    </section>
  );
}

function WeekSection() {
  const { t, settings, bookById, publicBooks, pick, price, catName } = useApp();
  const book = bookById(settings.weekBookId) || publicBooks[1];
  const ref = useRef();
  const [open, setOpen] = useState(false);
  const narrow = useWidth() < 560;
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setOpen(e.isIntersecting), { threshold: 0.6 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  if (!book) return null;
  return (
    <section className="sec" id="week">
      <div className="wrap">
        <div className="week reveal">
          <div className="week-stage" ref={ref}><BookArt book={book} w={narrow ? 130 : 170} open={open} onClick={() => setOpen(!open)} /></div>
          <div>
            <span className="kicker">{t('week')} · {t('week_sub')}</span>
            <h3>{pick(book.title)}</h3>
            <span className="muted">{pick(book.author)} · {catName(book.category)}</span>
            <p>{pick(book.description)}</p>
            <div className="hero-ctas" style={{ justifyContent: 'inherit' }}>
              <Link to={`/books/${book.id}`} className="btn btn-primary">{price(book)} · {t('buy_now')}</Link>
              <Link to={`/read/${book.id}?preview=1`} className="btn btn-line"><Ic n="eye" size={18} />{t('preview')}</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Features() {
  const { t } = useApp();
  const items = [['download', 'f1'], ['headphones', 'f2'], ['languages', 'f3'], ['devices', 'f4']];
  return (
    <section className="sec" id="features">
      <div className="wrap">
        <div className="sec-head reveal"><span className="kicker">{t('features')}</span><h2>{t('features_sub')}</h2></div>
        <div className="feats">
          {items.map(([ic, k], i) => (
            <div className="feat reveal" key={k} style={{ transitionDelay: i * 80 + 'ms' }}>
              <div className="feat-ic"><Ic n={ic} size={24} /></div>
              <h3>{t(k + '_t')}</h3><p>{t(k + '_d')}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function About() {
  const { t, settings, pick } = useApp();
  return (
    <section className="sec" id="about">
      <div className="wrap about">
        <div className="reveal">
          <span className="kicker">{t('about')}</span>
          <h2 style={{ fontSize: 'clamp(28px,4vw,42px)', fontWeight: 800, margin: '4px 0 16px' }} className={undefined}>{pick(settings.sub)}</h2>
          <p>{pick(settings.about)}</p>
        </div>
        <div className="about-stats">
          {settings.stats.map((s, i) => <div className="about-stat reveal" key={i} style={{ transitionDelay: i * 90 + 'ms' }}><b>{s.value}</b><span>{pick(s.label)}</span></div>)}
        </div>
      </div>
    </section>
  );
}

function AppSection() {
  const { t, settings } = useApp();
  const Store = ({ href, ic, small, big }) => {
    const inner = <><Ic n={ic} size={26} /><span><small>{small}</small><b>{big}</b></span></>;
    return href ? <a className="store" href={href} target="_blank" rel="noopener noreferrer">{inner}</a> : <span className="store" aria-disabled="true">{inner}</span>;
  };
  return (
    <section className="sec" id="app">
      <div className="wrap">
        <div className="appdl reveal">
          <div><h2>{t('app_title')}</h2><p>{t('app_sub')}</p></div>
          <div className="stores">
            <Store href={settings.appLinks?.play} ic="android" small={t('get_on')} big="Google Play" />
            <Store href={settings.appLinks?.appstore} ic="apple" small={t('download_on')} big="App Store" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const { t, settings, pick } = useApp();
  return (
    <section className="sec" id="faq">
      <div className="wrap">
        <div className="sec-head reveal"><span className="kicker">{t('faq')}</span><h2>{t('faq_title')}</h2></div>
        <div className="faq">
          {settings.faq.map((f, i) => (
            <details key={i} className="reveal" style={{ transitionDelay: i * 60 + 'ms' }}>
              <summary>{pick(f.q)}<Ic n="plus" size={20} /></summary>
              <p>{pick(f.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const { t, settings, pick, user, fail } = useApp();
  const empty = { name: user?.name || '', phone: '', email: user?.email || '', subject: '', message: '' };
  const [f, setF] = useState(empty);
  const [err, setErr] = useState({});
  const [state, setState] = useState('form');
  const c = settings.contact || {};

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = t('required');
    if (!f.message.trim()) er.message = t('required');
    if (!f.email.trim() && !f.phone.trim()) er.email = t('required');
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = t('invalid_email');
    setErr(er);
    if (Object.keys(er).length) { document.querySelector(`[name="${Object.keys(er)[0]}"]`)?.focus(); return; }
    setState('sending');
    api.sendMessage(f).then(() => setState('sent'), (x) => { setState('form'); fail(x); });
  };
  const field = (k, label, props = {}) => (
    <label className={'field' + (err[k] ? ' err' : '') + (props.full ? ' full' : '')}>
      <span>{label}</span>
      {props.area
        ? <textarea className="textarea" name={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!err[k]} />
        : <input className="input" name={k} type={props.type || 'text'} inputMode={props.mode} dir={props.ltr ? 'ltr' : undefined} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!err[k]} autoComplete={props.ac} />}
      {err[k] && <span className="err-msg" role="alert">{err[k]}</span>}
    </label>
  );

  return (
    <section className="sec" id="contact">
      <div className="wrap">
        <div className="sec-head reveal"><span className="kicker">{t('contact')}</span><h2>{t('contact')}</h2><p>{t('contact_sub')}</p></div>
        <div className="contact">
          <div className="card reveal">
            {state === 'sent' ? (
              <div className="sent">
                <svg className="check-anim" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" /><path d="M26 43l11 11 21-23" /></svg>
                <h3>{t('sent')}</h3><p className="muted">{t('sent_sub')}</p>
                <button className="btn btn-line" onClick={() => { setF(empty); setState('form'); }}>{t('send_another')}</button>
              </div>
            ) : (
              <form className="form-grid" onSubmit={submit} noValidate>
                {field('name', t('f_name'), { ac: 'name' })}
                {field('phone', t('f_phone'), { type: 'tel', mode: 'tel', ltr: true, ac: 'tel' })}
                {field('email', t('f_email'), { type: 'email', ltr: true, ac: 'email' })}
                {field('subject', t('f_subject'))}
                {field('message', t('f_message'), { area: true, full: true })}
                <div className="full"><button className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? t('sending') : t('send')}<Ic n="arrow" size={18} className="flip-rtl" /></button></div>
              </form>
            )}
          </div>
          <div className="card reveal">
            <div className="info-list">
              {c.phone && <div className="info-item"><span className="info-ic"><Ic n="phone" /></span><div><small>{t('phone')}</small><a href={'tel:' + c.phone} dir="ltr">{c.phone}</a></div></div>}
              {c.whatsapp && <div className="info-item"><span className="info-ic"><Ic n="chat" /></span><div><small>WhatsApp</small><a href={'https://wa.me/' + c.whatsapp.replace(/\D/g, '')} target="_blank" rel="noopener noreferrer" dir="ltr">{c.whatsapp}</a></div></div>}
              {c.email && <div className="info-item"><span className="info-ic"><Ic n="mail" /></span><div><small>{t('email')}</small><a href={'mailto:' + c.email}>{c.email}</a></div></div>}
              {pick(c.address) && <div className="info-item"><span className="info-ic"><Ic n="pin" /></span><div><small>{t('address')}</small><span>{pick(c.address)}</span></div></div>}
              {!c.phone && !c.whatsapp && !c.email && !pick(c.address) && <p className="muted">{t('contact_sub')}</p>}
              <div><small className="muted" style={{ fontWeight: 700 }}>{t('follow')}</small><SocialLinks /></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
