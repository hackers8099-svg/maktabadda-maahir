// npm run api:setup  -> makes .env, the tables and the first data
// npm run api:password -> asks for a new admin password (another account: -- its@email)
// npm run api        -> starts the PHP API on http://127.0.0.1:8090
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fail = (msg) => { console.error('\n' + msg + '\n'); process.exit(1); };
const run = (cmd, args, cwd = root) => {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const php = [process.env.PHP_BIN, 'C:/xampp/php/php.exe', 'D:/xampp/php/php.exe'].find((p) => p && existsSync(p))
  ?? (spawnSync('php', ['-v']).status === 0 ? 'php' : null);
if (!php) fail('PHP was not found. Install XAMPP in C:\\xampp, or set PHP_BIN to the full path of php.exe.');

// XAMPP's php.ini has paths without a drive letter (\xampp\php\ext), so PHP must start on XAMPP's
// drive. Uploads and errors get their own places: the web server moves to this folder later.
const runPhp = (...args) => run(php, ['-d', `upload_tmp_dir=${tmpdir()}`, '-d', 'error_log=', ...args], php === 'php' ? root : dirname(php));

if (process.argv[2] === 'setup') {
  const env = join(root, '.env');
  if (!existsSync(env)) {
    // A random admin password, kept only in server/.env
    const text = readFileSync(join(root, '.env.example'), 'utf8');
    writeFileSync(env, text.replace('ADMIN_PASSWORD=""', `ADMIN_PASSWORD="${randomBytes(9).toString('hex')}"`));
    console.log('Made server/.env - the admin email and password are in it.');
  }
  const prisma = join(root, 'node_modules/prisma/build/index.js');
  if (!existsSync(prisma)) fail('Run this first:  npm --prefix server install');
  run(process.execPath, [prisma, 'migrate', 'deploy']);
  runPhp(join(root, 'bin/seed.php'));
} else if (process.argv[2] === 'password') {
  // Typed letters are not shown.
  const hidden = new Writable({ write: (_c, _e, done) => done() });
  const lines = createInterface({ input: process.stdin, output: hidden, terminal: process.stdin.isTTY })[Symbol.asyncIterator]();
  const ask = async (label) => {
    process.stdout.write(label);
    const { value = '' } = await lines.next();
    process.stdout.write('\n');
    return value;
  };
  const first = await ask('New password (8 letters or more, not shown): ');
  if (first !== await ask('Type it again: ')) fail('The two passwords are different. Nothing was changed.');
  process.env.NEW_PASSWORD = first;
  runPhp(join(root, 'bin/password.php'), process.argv[3] ?? '');
  process.exit(0);
} else {
  if (!existsSync(join(root, '.env'))) console.log('First time: open the website, its setup page connects the database.');
  console.log('API: http://127.0.0.1:8090/api/state');
  runPhp('-d', 'upload_max_filesize=200M', '-d', 'post_max_size=210M', '-S', '127.0.0.1:8090', '-t', join(root, 'public'), join(root, 'public/index.php'));
}
