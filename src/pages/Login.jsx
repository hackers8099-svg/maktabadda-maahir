import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/store.js';
import { errorText } from '../lib/strings.js';
import Ic from '../components/ui/Ic.jsx';

export default function Login() {
  const { t, notify, pick, settings } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  const [isNew, setIsNew] = useState(false);
  // 'forgot' and 'code' are kept in the address history: on a phone the page may reload
  // while the reader is in the email app.
  const step = loc.state?.step;
  const go = (next, email) => { setErr(''); nav('/login', { replace: true, state: { back: loc.state?.back, step: next, email } }); };
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (isNew && !f.name.trim()) { setErr(t('required')); return; }
    if (!/^\S+@\S+\.\S+$/.test(f.email)) { setErr(t('invalid_email')); return; }
    if (!f.password) { setErr(t('required')); return; }
    setBusy(true);
    try {
      const u = isNew ? await api.register(f.name, f.email, f.password) : await api.signIn(f.email, f.password);
      if (!u) throw new Error('offline'); // signed in, but the data could not be read again
      notify(t('t_welcome', { n: u.name }));
      nav(loc.state?.back || (u.role === 'admin' ? '/admin' : '/account'), { replace: true });
    } catch (x) { setErr(errorText(t, x)); setBusy(false); }
  };

  if (step) return <Forgot key={step} step={step} go={go} email={loc.state.email || f.email} back={loc.state.back} />;

  return (
    <div className="page"><div className="wrap auth">
      <div className="card">
        <div className="auth-arch"><Ic n="book" size={28} /></div>
        <h1>{t(isNew ? 'register' : 'login')}</h1>
        <p className="sub">{t('login_sub')}</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }} noValidate>
          {isNew && <label className="field"><span>{t('f_name')}</span><input className="input" value={f.name} onChange={up('name')} autoComplete="name" /></label>}
          <label className="field"><span>{t('f_email')}</span><input className="input" type="email" dir="ltr" value={f.email} onChange={up('email')} autoComplete="email" /></label>
          <label className="field"><span>{t('password')}</span><input className="input" type="password" dir="ltr" value={f.password} onChange={up('password')} autoComplete={isNew ? 'new-password' : 'current-password'} />
            {isNew && <small className="muted">{t('password_hint')}</small>}</label>
          {!isNew && <button type="button" className="link-btn" onClick={() => go('forgot', f.email)}>{t('forgot')}</button>}
          {err && <span className="err-msg" role="alert">{err}</span>}
          <button className="btn btn-primary btn-block" disabled={busy}>{t(isNew ? 'register' : 'sign_in')}</button>
        </form>
        <p className="note" style={{ marginTop: 16 }}>{t(isNew ? 'have_account' : 'no_account')}</p>
        <button className="btn btn-ghost btn-block" onClick={() => { setIsNew(!isNew); setErr(''); }}>{t(isNew ? 'sign_in' : 'register')}</button>
      </div>
      <p className="note" style={{ marginTop: 16 }}>{pick(settings.sub)}</p>
    </div></div>
  );
}

// Forgot password: first the email, then the emailed code with the new password.
function Forgot({ step, go, email: first, back }) {
  const { t, lang, notify } = useApp();
  const nav = useNavigate();
  const [email, setEmail] = useState(first || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const typed = (set) => (e) => { set(e.target.value); setErr(''); };
  const attempt = async (work) => {
    setErr(''); setBusy(true);
    try { await work(); } catch (x) { setErr(errorText(t, x)); }
    setBusy(false);
  };
  const send = () => attempt(async () => {
    await api.forgotPassword(email.trim(), lang);
    notify(t('t_code_sent'));
    if (step !== 'code') go('code', email.trim());
  });

  const submit = (e) => {
    e.preventDefault();
    if (step === 'forgot') {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr(t('invalid_email')); return; }
      send();
      return;
    }
    if (!code.trim() || !password) { setErr(t('required')); return; }
    attempt(async () => {
      const u = await api.resetPassword(email, code, password);
      if (!u) throw new Error('offline'); // changed, but the data could not be read again
      notify(t('t_password_changed'));
      nav(back || (u.role === 'admin' ? '/admin' : '/account'), { replace: true });
    });
  };

  return (
    <div className="page"><div className="wrap auth">
      <div className="card">
        <div className="auth-arch"><Ic n={step === 'code' ? 'mail' : 'lock'} size={28} /></div>
        <h1>{t(step === 'code' ? 'code_title' : 'forgot_title')}</h1>
        <p className="sub">{t(step === 'code' ? 'code_sub' : 'forgot_sub')}</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }} noValidate>
          <label className="field"><span>{t('f_email')}</span><input className="input" type="email" dir="ltr" value={email} onChange={typed(setEmail)} autoComplete="email" disabled={step === 'code'} /></label>
          {step === 'code' && <>
            <label className="field"><span>{t('code')}</span><input className="input code" dir="ltr" inputMode="numeric" maxLength={9} value={code} onChange={typed(setCode)} autoComplete="one-time-code" autoFocus /></label>
            <label className="field"><span>{t('new_password')}</span><input className="input" type="password" dir="ltr" value={password} onChange={typed(setPassword)} autoComplete="new-password" />
              <small className="muted">{t('password_hint')}</small></label>
          </>}
          {err && <span className="err-msg" role="alert">{err}</span>}
          <button className="btn btn-primary btn-block" disabled={busy}>{t(step === 'code' ? 'change_password' : 'send_code')}</button>
          {step === 'code' && <button type="button" className="btn btn-ghost btn-block" disabled={busy} onClick={send}>{t('resend')}</button>}
        </form>
        <button className="link-btn" style={{ display: 'block', margin: '12px auto 0' }} onClick={() => go()}>{t('back_to_login')}</button>
      </div>
    </div></div>
  );
}
