// npm start, or a double click on start.bat: starts everything and opens the website.
// Whatever already runs is used as it is. The first time, the website shows its setup page.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const SITE = 'http://127.0.0.1:5190';
const fail = (msg) => { console.error('\n' + msg + '\n'); process.exit(1); };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const open = (port) => new Promise((done) => {
  const s = connect({ port, host: '127.0.0.1' });
  const end = (yes) => { s.destroy(); done(yes); };
  s.setTimeout(1000, () => end(false)).once('connect', () => end(true)).once('error', () => end(false));
});
const opened = async (port, seconds) => {
  for (let i = 0; i < seconds * 2; i++) { if (await open(port)) return true; await wait(500); }
  return false;
};

if (!existsSync(join(root, 'node_modules/vite'))) {
  console.log('First time: installing the website packages. This takes a few minutes...');
  const r = spawnSync('npm install', { cwd: root, stdio: 'inherit', shell: true });
  if (r.status !== 0) fail('npm install did not finish. Check the internet connection and try again.');
}

if (!(await open(3306))) {
  const xampp = ['C:/xampp', 'D:/xampp'].find((p) => existsSync(p + '/mysql/bin/mysqld.exe'));
  if (xampp) {
    console.log('Starting MySQL...');
    // On its own, so closing this window does not cut the database off in the middle of its work.
    spawn(xampp + '/mysql/bin/mysqld.exe', ['--defaults-file=' + xampp + '/mysql/bin/my.ini', '--standalone'], { cwd: xampp, detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
  // The setup page can also use a database on another address, so this is not the end.
  if (!xampp || !(await opened(3306, 20))) console.log('MySQL is not running. Install XAMPP in C:\\xampp, or press Start next to MySQL in its Control Panel.');
}

const children = [];
const start = (args) => {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });
  child.on('exit', (code) => { if (code) stop(code); });
  children.push(child);
};
const stop = (code = 0) => {
  // Windows does not stop a program's own children (PHP) with it, so ask for the whole tree.
  for (const c of children) process.platform === 'win32' ? spawnSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore' }) : c.kill();
  process.exit(code);
};
process.on('SIGINT', () => stop());

if (!(await open(8090))) start(['server/bin/run.mjs']);
if (!(await open(5190))) start(['node_modules/vite/bin/vite.js', '--strictPort']);
if (!(await opened(8090, 30)) || !(await opened(5190, 30))) { console.error('\nThe website did not start. The reason is written above.\n'); stop(1); }

console.log(`\nThe library is open at ${SITE}\nKeep this window open. To stop: Ctrl+C\n`);
if (!process.env.NO_OPEN) {
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', SITE]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [SITE]];
  spawn(cmd, args, { stdio: 'ignore', windowsHide: true }).on('error', () => {});
}
