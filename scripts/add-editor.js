// Manage Announcements editor accounts in .env (EDITORS=...).
//   npm run add-editor                 add or change an editor (prompts)
//   npm run add-editor -- --list       list editor usernames
//   npm run add-editor -- --remove bob remove an editor
// Passwords are typed hidden and only their scrypt hash is saved.
import fs from 'fs';
import readline from 'readline';
import { hashPassword } from '../lib/auth.js';

const ENV = new URL('../.env', import.meta.url);
const text = fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '';
const match = text.match(/^EDITORS=(.*)$/m);
const raw = match ? match[1].replace(/^"|"$/g, '') : '';
const accounts = new Map(raw.split(',').filter((e) => e.includes(':')).map((e) => { const i = e.indexOf(':'); return [e.slice(0, i), e.slice(i + 1)]; }));

function write() {
  const line = `EDITORS="${[...accounts].map(([u, h]) => `${u}:${h}`).join(',')}"`;
  const next = match ? text.replace(/^EDITORS=.*$/m, line) : `${text.replace(/\n*$/, '\n')}\n# Announcements editors (npm run add-editor)\n${line}\n`;
  fs.writeFileSync(ENV, next);
}

const args = process.argv.slice(2);
if (args[0] === '--list') {
  console.log(accounts.size ? [...accounts.keys()].join('\n') : 'No editors yet.');
  process.exit(0);
}
if (args[0] === '--remove') {
  const u = String(args[1] || '').toLowerCase();
  if (!accounts.delete(u)) { console.log(`No editor named "${u}".`); process.exit(1); }
  write();
  console.log(`Removed ${u}. Restart the server (and update EDITORS on Vercel) to apply.`);
  process.exit(0);
}

// Hidden-input prompt (falls back to plain lines when stdin isn't a terminal).
const tty = process.stdin.isTTY;
const lines = tty ? null : fs.readFileSync(0, 'utf8').split('\n');
function ask(q, hidden) {
  if (!tty) return Promise.resolve((lines.shift() || '').trim());
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.startsWith(q)) process.stdout.write(q); };
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(a.trim()); });
  });
}

const username = (args[0] || await ask('Username: ')).toLowerCase();
if (!/^[a-z0-9_.-]{3,40}$/.test(username)) { console.log('Username must be 3-40 characters: letters, numbers, . _ -'); process.exit(1); }
const pass = await ask('Password (at least 8 characters): ', true);
if (pass.length < 8) { console.log('Password is too short.'); process.exit(1); }
const again = await ask('Repeat password: ', true);
if (pass !== again) { console.log("Passwords don't match."); process.exit(1); }

const existed = accounts.has(username);
accounts.set(username, hashPassword(pass));
write();
console.log(`${existed ? 'Updated' : 'Added'} editor "${username}" in .env.`);
console.log('Restart the server to apply. For Vercel, copy the EDITORS line from .env into Settings → Environment Variables.');
