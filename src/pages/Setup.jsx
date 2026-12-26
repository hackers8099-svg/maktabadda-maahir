import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api, refresh } from '../api/store.js';
import { LANGS, errorText } from '../lib/strings.js';
import Ic from '../components/ui/Ic.jsx';

// Shown by itself while the server is not connected to a database yet.
// The usual XAMPP values are already filled in, so most people only choose the admin account.
export default function Setup() {
  const { t, lang, setLang, theme, toggleTheme, notify } = useApp();
  const [info, setInfo] = useState(null);
  const [f, setF] = useState({ email: '', password: '', code: '', host: '127.0.0.1', port: '3306', name: 'maktabad', user: 'root', dbPassword: '' });
  const [err, setErr] = useState(''); // a key, so the message follows the language
  const [busy, setBusy] = useState(false);
  const field = (k) => ({ className: 'input', dir: 'ltr', value: f[k], onChange: (e) => { setF({ ...f, [k]: e.target.value }); setErr(''); } });

  useEffect(() => {
    document.title = t('setup_title');
  }, [t]);
  useEffect(() => {
    api.setupInfo().then((i) => {
      setInfo(i);
      // On a real host the database has its own user: nothing to guess there.
      if (i.needsCode) setF((x) => ({ ...x, host: 'localhost', name: '', user: '' }));
    }).catch(refresh);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) { setErr('invalid_email'); return; }
    if (f.password.length < 8) { setErr('weak_password'); return; }
    if (!f.host.trim() || !f.name.trim() || !f.user.trim() || (info.needsCode && !f.code.trim())) { setErr('required'); return; }
    setBusy(true);
    try {
      const { existing } = await api.setup(f);
      window.location.hash = existing ? '#/login' : '#/admin';
      notify(t(existing ? 't_setup_existing' : 't_setup_done'));
      await refresh();
    } catch (x) {
      if (x.message === 'setup_done') { refresh(); return; }
      setErr(x.message); setBusy(false);
    }
  };

  if (!info) return <div className="page"><div className="spinner" style={{ margin: '30vh auto 0' }} /></div>;

  return (
    <main className="page"><div className="wrap auth setup">
      <div className="setup-top">
        <div className="seg" role="group" aria-label={t('language')}>
          {LANGS.map((l) => <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)}>{l.name}</button>)}
        </div>
        <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={t(theme === 'dark' ? 'theme_light' : 'theme_dark')}><Ic n={theme === 'dark' ? 'sun' : 'moon'} /></button>
      </div>
      <div className="card">
        <div className="auth-arch"><Ic n="gear" size={28} /></div>
        <h1>{t('setup_title')}</h1>
        <p className="sub">{t('setup_sub')}</p>
        {!info.writable && <p className="err-msg" role="alert" style={{ marginBottom: 14 }}>{t('e_not_writable')}</p>}
        <form onSubmit={submit} noValidate>
          {info.needsCode && (
            <fieldset disabled={busy}>
              <legend>{t('setup_code')}</legend>
              <label className="field"><span className="sr">{t('setup_code')}</span><input {...field('code')} autoComplete="off" />
                <small className="muted">{t('setup_code_hint')} <bdi dir="ltr">storage/setup-code.txt</bdi></small></label>
            </fieldset>
          )}
          <fieldset disabled={busy}>
            <legend>{t('setup_db')}</legend>
            <p className="muted">{t(info.needsCode ? 'setup_db_host' : 'setup_db_local')}</p>
            <div className="setup-row">
              <label className="field"><span>{t('db_host')}</span><input {...field('host')} autoComplete="off" /></label>
              <label className="field"><span>{t('db_port')}</span><input {...field('port')} inputMode="numeric" autoComplete="off" /></label>
            </div>
            <label className="field"><span>{t('db_name')}</span><input {...field('name')} autoComplete="off" /></label>
            <label className="field"><span>{t('db_user')}</span><input {...field('user')} autoComplete="off" /></label>
            <label className="field"><span>{t('db_password')}</span><input {...field('dbPassword')} type="password" autoComplete="off" />
              {!info.needsCode && <small className="muted">{t('db_password_hint')}</small>}</label>
          </fieldset>
          <fieldset disabled={busy}>
            <legend>{t('setup_admin')}</legend>
            <label className="field"><span>{t('f_email')}</span><input {...field('email')} type="email" autoComplete="username" /></label>
            <label className="field"><span>{t('password')}</span><input {...field('password')} type="password" autoComplete="new-password" />
              <small className="muted">{t('password_hint')}</small></label>
          </fieldset>
          {err && <span className="err-msg" role="alert">{errorText(t, { message: err })}</span>}
          <button className="btn btn-primary btn-block" disabled={busy || !info.writable}>{t(busy ? 'setup_busy' : 'setup_go')}</button>
        </form>
      </div>
    </div></main>
  );
}
