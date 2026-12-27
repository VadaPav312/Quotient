// Sign-in sessions.
//
// After Firebase confirms who someone is, the server issues its own session: a
// random token in an HttpOnly cookie, which page scripts can't read. Only the
// token's hash is stored, so a database leak exposes no usable sessions.
// A second cookie, q_user, holds the name and role so pages can draw the menu
// at once. It is a hint for display only and is never trusted by the server.
import crypto from 'crypto';
import * as store from './store.js';

const NAME = (ctx) => (ctx.secure ? '__Host-q_session' : 'q_session');
const HINT = 'q_user';
const LONG = 14 * 86400, SHORT = 12 * 3600; // "stay signed in" or not, in seconds
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');

export function readCookie(ctx, name) {
  for (const part of String(ctx.req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) { try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return ''; } }
  }
  return '';
}
const cookie = (ctx, name, value, { age, http }) =>
  `${name}=${encodeURIComponent(value)}; Path=/; SameSite=Lax${http ? '; HttpOnly' : ''}${ctx.secure ? '; Secure' : ''}${age == null ? '' : `; Max-Age=${age}`}`;

export const hasSession = (ctx) => !!(readCookie(ctx, NAME(ctx)) || readCookie(ctx, HINT));
export function clearCookies(ctx) {
  ctx.setCookie(cookie(ctx, NAME(ctx), '', { age: 0, http: true }));
  ctx.setCookie(cookie(ctx, HINT, '', { age: 0 }));
}
export function setHint(ctx, user, long) {
  ctx.setCookie(cookie(ctx, HINT, JSON.stringify({ id: user.uid, name: user.name, role: user.role, keep: !!long }), { age: long ? LONG : null }));
}

export async function createSession(ctx, user, long) {
  const token = crypto.randomBytes(32).toString('base64url');
  const sv = Number(await store.one('GET', `sv:${user.uid}`)) || 0;
  await store.one('SET', `sess:${hash(token)}`, JSON.stringify({ uid: user.uid, sv, long: !!long }), 'EX', long ? LONG : SHORT);
  ctx.setCookie(cookie(ctx, NAME(ctx), token, { age: long ? LONG : null, http: true }));
  setHint(ctx, user, long);
}

export async function loadUser(ctx) {
  const token = readCookie(ctx, NAME(ctx));
  if (!/^[\w-]{43}$/.test(token)) return null;
  const s = await store.get(`sess:${hash(token)}`);
  if (!s) return null;
  const [user, sv] = await store.mget([`user:${s.uid}`, `sv:${s.uid}`]);
  if (!user || (Number(sv) || 0) !== s.sv) return null; // deleted, or signed out everywhere
  ctx.session = { key: `sess:${hash(token)}`, long: s.long };
  return user;
}

export async function endSession(ctx) {
  if (ctx.session) await store.one('DEL', ctx.session.key);
  clearCookies(ctx);
}
export const endAllSessions = (uid) => store.one('INCR', `sv:${uid}`);
