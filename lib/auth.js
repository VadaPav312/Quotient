// Editor accounts for the Announcements board.
//
// Accounts live in the EDITORS environment variable, never in the database:
//   EDITORS="alice:scrypt.<salt>.<hash>,bob:scrypt.<salt>.<hash>"
// Create entries with `npm run add-editor`. Passwords are hashed with scrypt;
// only the hash is ever stored. A successful login sets an HttpOnly,
// SameSite=Strict cookie holding a signed, expiring session token.
import crypto from 'crypto';
import { HttpError } from './guard.js';

const COOKIE = 'q_editor';
const SESSION_DAYS = 7;
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, SCRYPT.keylen, SCRYPT);
  return `scrypt.${b64(salt)}.${b64(hash)}`;
}

function verifyHash(password, stored) {
  const [kind, salt, hash] = String(stored || '').split('.');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const want = Buffer.from(hash, 'base64url');
  const got = crypto.scryptSync(String(password), Buffer.from(salt, 'base64url'), want.length, SCRYPT);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

export function editors() {
  const out = new Map();
  for (const entry of String(process.env.EDITORS || '').split(',')) {
    const i = entry.indexOf(':');
    if (i < 1) continue;
    out.set(entry.slice(0, i).trim().toLowerCase(), entry.slice(i + 1).trim());
  }
  return out;
}
export const editorsConfigured = () => editors().size > 0;

// Signing key: SESSION_SECRET if set, otherwise derived from the (secret)
// account list, so changing any password signs everyone out.
function secret() {
  return process.env.SESSION_SECRET || crypto.createHash('sha256').update(`quotient-session:${process.env.EDITORS || ''}`).digest('hex');
}
const sign = (data) => b64(crypto.createHmac('sha256', secret()).update(data).digest());

function makeToken(user) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const data = `${b64(user)}.${exp}`;
  return `${data}.${sign(data)}`;
}

function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

// Returns the signed-in username, or null.
export function currentEditor(ctx) {
  const token = readCookie(ctx?.headers?.cookie, COOKIE);
  const [u, exp, sig] = token.split('.');
  if (!u || !exp || !sig) return null;
  const expected = sign(`${u}.${exp}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Date.now() > Number(exp)) return null;
  const user = Buffer.from(u, 'base64url').toString('utf8');
  return editors().has(user) ? user : null; // removed accounts lose access at once
}

function cookie(value, maxAgeSec, secure) {
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/api/announce; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

// A dummy hash so unknown usernames take as long as wrong passwords.
const DUMMY = hashPassword(crypto.randomBytes(12).toString('hex'));

export function login(ctx, username, password) {
  if (!editorsConfigured()) throw new HttpError(503, 'No editor accounts are set up yet. Run "npm run add-editor" on the server.');
  const user = String(username || '').trim().toLowerCase().slice(0, 40);
  const pass = String(password || '').slice(0, 200);
  const stored = editors().get(user);
  const ok = verifyHash(pass, stored || DUMMY) && !!stored;
  if (!ok) throw new HttpError(401, 'Wrong username or password.');
  ctx.setCookie(cookie(makeToken(user), SESSION_DAYS * 86400, ctx.secure));
  return user;
}

export function logout(ctx) {
  ctx.setCookie(cookie('', 0, ctx.secure));
}
