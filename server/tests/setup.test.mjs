// Run it with: npm run api:test   (see setup.sh)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const [B, SERVER, XAMPP] = process.argv.slice(2); let ok = 0, bad = 0;
const t = (n, c, x = '') => { c ? ok++ : (bad++, console.log('FAIL', n, JSON.stringify(x)?.slice(0, 300))); };
const call = async (m, p, b, headers = {}) => {
  const r = await fetch(B + '/api/' + p, { method: m, headers: { ...(b && { 'Content-Type': 'application/json' }), ...headers }, body: b && JSON.stringify(b) });
  return { s: r.status, d: await r.json().catch(() => null) };
};
const sql = (q) => spawnSync(XAMPP + '/mysql/bin/mysql.exe', ['-u', 'root', '-h', '127.0.0.1', '-N', '-e', q], { encoding: 'utf8' }).stdout.trim();
const env = SERVER + '/.env', DB = 'maktabad_setuptest';
const good = { email: 'Owner@Example.com', password: 'setup-test-pass', host: '127.0.0.1', port: '3306', name: DB, user: 'root', dbPassword: '' };
const setup = (patch = {}, headers) => call('POST', 'setup', { ...good, ...patch }, headers);
const error = async (n, patch, key, headers) => { const r = await setup(patch, headers); t(n, r.d?.error === key, r); };

let r = await call('GET', 'state'); t('website is told to show the setup page', r.s === 503 && r.d.error === 'setup_needed', r);
t('nothing else is open', (await call('POST', 'login', { email: 'a@b.co', password: 'x' })).d.error === 'setup_needed');
r = await call('GET', 'setup'); t('info', r.d.needsCode === false && r.d.writable === true, r);
await error('another website cannot fill it in', {}, 'forbidden', { Origin: 'https://evil.example' });
await error('nor one with a similar name', {}, 'forbidden', { Origin: 'http://localhost.evil.example' });
await error('bad email', { email: 'x' }, 'invalid_email');
await error('weak password', { password: 'short' }, 'weak_password');
await error('bad database name', { name: 'a`; drop database x' }, 'db_fields');
await error('bad host', { host: '127.0.0.1;dbname=mysql' }, 'db_fields');
await error('wrong database password', { user: 'mk_setuptest', dbPassword: 'no' }, 'db_login');
await error('no permission', { user: 'mk_setuptest', dbPassword: 'p@s:s/w#"%41 $x', name: 'maktabad_setupother' }, 'db_access');
await error('MySQL is not there', { port: '1' }, 'db_unreachable');
await error('tables of another program', { name: 'maktabad_setupother' }, 'db_not_empty');
t('and they are untouched', sql('select id from maktabad_setupother.users; select count(*) from information_schema.tables where table_schema="maktabad_setupother"').split(/\s+/).join() === '7,1');

// A migration that breaks half way leaves an empty database and no .env
const broken = SERVER + '/prisma/migrations/29990101000000_broken'; mkdirSync(broken); writeFileSync(broken + '/migration.sql', 'CREATE TABLE `half` (`id` INTEGER);\nCREATE NONSENSE;\n');
r = await setup(); rmSync(broken, { recursive: true });
t('broken half way', r.s === 500 && !existsSync(env) && sql(`select count(*) from information_schema.tables where table_schema='${DB}'`) === '0', r);

// It works, with a user whose password is full of special characters
const twice = await Promise.all([1, 2].map(() => setup({ user: 'mk_setuptest', dbPassword: 'p@s:s/w#"%41 $x' }, { Origin: 'http://127.0.0.1:5190' }))); // the website's own port
r = twice.find((x) => x.s === 200); t('set up', /^[a-f0-9]{64}$/.test(r?.d.token), twice);
t('two clicks: once only', twice.filter((x) => x.s === 200).length === 1, twice);
const auth = { Authorization: 'Bearer ' + r?.d.token };
r = await call('GET', 'state', undefined, auth); t('signed in as the admin, with the first data', r.d?.books?.length === 8 && r.d.users.find((u) => u.id === r.d.session)?.role === 'admin' && r.d.settings.name.ar === 'مكتبة الماهر', r);
let text = readFileSync(env, 'utf8'); t('.env', text.startsWith('# Made') && /^PAYMENTS_DEMO=1$/m.test(text) && text.includes('ADMIN_EMAIL="owner@example.com"') && !text.includes(good.password), text.length);
t('closed afterwards', (await setup()).s === 404 && (await call('GET', 'setup')).s === 404);
t('sign in again', (await call('POST', 'login', good)).s === 200);

// A copied database keeps its own accounts
rmSync(env); r = await setup({ email: 'new@example.com', password: 'another-pass' }); t('existing library', r.d?.existing === true && !r.d.token, r);
t('its admin stays', (await call('POST', 'login', good)).s === 200 && (await call('POST', 'login', { email: 'new@example.com', password: 'another-pass' })).s === 401);
t('nothing doubled', (await call('GET', 'state')).d.books.length === 8);

// On a real host (not "npm run api") the owner proves the site is theirs with a code from a private file
rmSync(env); const codeFile = SERVER + '/storage/setup-code.txt';
const host = (m, p, b, origin = 'https://books.example.com') => {
  const body = b ? JSON.stringify(b) : '', file = SERVER + '/public/index.php';
  const out = spawnSync(XAMPP + '/php/php-cgi.exe', ['-d', 'error_log='], { cwd: XAMPP + '/php', input: body, encoding: 'utf8', env: { ...process.env, REDIRECT_STATUS: '1', GATEWAY_INTERFACE: 'CGI/1.1', REQUEST_METHOD: m, REQUEST_URI: '/api/' + p, SCRIPT_FILENAME: file, HTTP_HOST: 'books.example.com', HTTP_ORIGIN: origin, CONTENT_TYPE: 'application/json', CONTENT_LENGTH: String(Buffer.byteLength(body)), REMOTE_ADDR: '203.0.113.9' } }).stdout;
  try { return JSON.parse(out.slice(out.indexOf('\r\n\r\n') + 4)); } catch { return { raw: out }; }
};
r = host('GET', 'setup'); t('host asks for the code', r.needsCode === true && existsSync(codeFile), r);
t('no code', host('POST', 'setup', good).error === 'setup_code'); t('wrong code', host('POST', 'setup', { ...good, code: 'x' }).error === 'setup_code');
t('host: another website', host('POST', 'setup', { ...good, code: readFileSync(codeFile, 'utf8').trim() }, 'https://evil.example').error === 'forbidden');
t('still not set up', !existsSync(env));
const code = readFileSync(codeFile, 'utf8').trim(); host('GET', 'setup'); t('the code stays the same', readFileSync(codeFile, 'utf8').trim() === code);
r = host('POST', 'setup', { ...good, code }); t('right code', r.existing === true && !existsSync(codeFile), r);
text = existsSync(env) ? readFileSync(env, 'utf8') : ''; t('demo is off on a host', /^PAYMENTS_DEMO=0$/m.test(text) && /^MAIL_DEMO=0$/m.test(text));
console.log('setup: ' + ok + ' passed, ' + bad + ' failed'); process.exitCode = bad ? 1 : 0;
