// Try accounts without a Firebase project: npm run dev:auth
// Starts Firebase's own sign-in emulator (downloaded on first use) and the app
// in test mode. Accounts and data are made up and stay on this computer; the
// real database is not touched.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const HOST = '127.0.0.1:9099', PROJECT = 'demo-quotient';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quotient-auth-'));
fs.writeFileSync(path.join(dir, 'firebase.json'), JSON.stringify({ emulators: { auth: { host: '127.0.0.1', port: 9099 }, ui: { enabled: false }, singleProjectMode: true } }));

const kids = [];
const run = (cmd, args, opts) => { const p = spawn(cmd, args, { stdio: 'inherit', ...opts }); kids.push(p); p.on('exit', stop); return p; };
let stopping = false;
function stop() { if (stopping) return; stopping = true; kids.forEach((k) => k.kill('SIGINT')); setTimeout(() => process.exit(), 1500); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);

run('npx', ['-y', 'firebase-tools@16', 'emulators:start', '--only', 'auth', '--project', PROJECT], { cwd: dir });
for (let i = 0; ; i++) {
  try { await fetch(`http://${HOST}/`); break; } catch { if (stopping || i > 180) process.exit(1); await new Promise((r) => setTimeout(r, 1000)); }
}
run(process.execPath, ['server.js'], { env: { ...process.env, STORE: 'file', STORE_FILE: path.join(process.cwd(), 'data', 'dev-auth-store.json'), FIREBASE_AUTH_EMULATOR_HOST: HOST, FIREBASE_PROJECT_ID: PROJECT, FIREBASE_API_KEY: 'demo-key' } });
