// Accounts: signing in and out, first-time setup, profile, export, deletion.
import * as store from './store.js';
import { HttpError, str } from './guard.js';
import { publicConfig, verifyIdToken, deleteFirebaseUser } from './firebase.js';
import { createSession, endSession, endAllSessions, setHint, clearCookies } from './session.js';
import { fullProgress } from './progress.js';
import { classesOf, removeClass, invitesOf } from './classes.js';
import { workOf, eraseWork, erasePages, myWork } from './assign.js';

export const cleanName = (s) => String(s || '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
export const publicUser = (u) => u && ({ uid: u.uid, name: u.name, email: u.email, role: u.role, provider: u.provider, verified: isVerified(u), createdAt: u.createdAt });
// Microsoft signs people in itself but never sets the email_verified flag.
export const isVerified = (u) => u.emailVerified || u.provider === 'microsoft.com';

export async function authInfo(ctx) {
  return { user: publicUser(ctx.user), config: store.storeMode === 'none' ? null : publicConfig(), contact: (process.env.CONTACT_EMAIL || '').trim() };
}

export async function auth(ctx) {
  const { action } = ctx.body;
  if (action === 'login') {
    const t = await verifyIdToken(ctx.body.idToken);
    const old = await store.get(`user:${t.uid}`);
    const user = old
      ? { ...old, email: t.email, emailVerified: t.emailVerified, provider: t.provider }
      : { uid: t.uid, email: t.email, emailVerified: t.emailVerified, provider: t.provider, name: cleanName(t.name), role: null, createdAt: Date.now(), agreedAt: null };
    // Someone could register an address they don't own and wait. Once the real
    // owner proves it's theirs, every earlier session ends.
    if (old && !old.emailVerified && t.emailVerified) await endAllSessions(t.uid);
    await store.put([[`user:${t.uid}`, user]]);
    await createSession(ctx, user, ctx.body.remember === true);
    return { user: publicUser(user) };
  }
  if (action === 'logout') { await endSession(ctx); return { ok: true }; }
  if (action === 'logoutAll') {
    if (!ctx.user) throw new HttpError(401, 'Sign in to do that.');
    await endAllSessions(ctx.user.uid);
    clearCookies(ctx);
    return { ok: true };
  }
  throw new HttpError(400, 'Unknown action.');
}

export async function accountInfo(ctx) {
  const u = ctx.user;
  const [progress, classes] = await Promise.all([fullProgress(u.uid), classesOf(u)]);
  if (ctx.query.export) {
    const decks = (await store.mget((await store.one('SMEMBERS', `userdecks:${u.uid}`)).map((id) => `deck:${id}`))).filter(Boolean).map(({ keyHash, owner, ...d }) => d);
    return { exportedAt: new Date().toISOString(), account: u, progress, classes, decks, assignments: await workOf(u.uid) };
  }
  if (u.role !== 'student') return { user: publicUser(u), progress, classes };
  const [work, invites] = await Promise.all([myWork(u.uid), invitesOf(u)]);
  return { user: publicUser(u), progress, classes, work, invites, now: Date.now() };
}

export async function accountUpdate(ctx) {
  const u = ctx.user, b = ctx.body;
  if (b.action === 'setup' || b.action === 'profile') {
    const name = cleanName(str(b.name, 200, 'Name', { required: true }));
    if (name.length < 2) throw new HttpError(400, 'Enter your name.');
    const next = { ...u, name };
    if (b.action === 'setup') {
      if (!['student', 'teacher'].includes(b.role)) throw new HttpError(400, 'Choose student or teacher.');
      if (b.agree !== true) throw new HttpError(400, 'Please agree to the terms to continue.');
      if (b.role === 'teacher' && !isVerified(u)) throw new HttpError(403, 'Teachers need to verify their email first.');
      if (u.role && u.role !== b.role && (await classesOf(u)).length) throw new HttpError(409, 'Leave or delete your classes before changing your account type.');
      next.role = b.role;
      next.agreedAt = u.agreedAt || Date.now();
    }
    await store.put([[`user:${u.uid}`, next]]);
    setHint(ctx, next, ctx.session.long);
    return { user: publicUser(next) };
  }
  throw new HttpError(400, 'Unknown action.');
}

// Deleting needs a sign-in from the last few minutes, not just an open session.
export async function accountDelete(ctx) {
  const u = ctx.user;
  const t = await verifyIdToken(ctx.body.idToken, { maxAge: 300 });
  if (t.uid !== u.uid) throw new HttpError(403, 'Sign in with the same account to delete it.');
  for (const id of await store.one('SMEMBERS', `teach:${u.uid}`)) await removeClass(id);
  const joined = await store.one('SMEMBERS', `joined:${u.uid}`);
  const decks = await store.one('SMEMBERS', `userdecks:${u.uid}`);
  await eraseWork(u.uid, joined);
  await erasePages(u.uid);
  await store.cmd([
    ...joined.map((id) => ['HDEL', `members:${id}`, u.uid]),
    ...decks.flatMap((id) => [['DEL', `deck:${id}`, `deckmeta:${id}`, `deckviews:${id}`], ['ZREM', 'decks:recent', id]]),
    ['DEL', `user:${u.uid}`, `prog:${u.uid}`, `tests:${u.uid}`, `log:${u.uid}`, `joined:${u.uid}`, `teach:${u.uid}`, `userdecks:${u.uid}`]
  ], { atomic: true });
  await endSession(ctx);
  try { await deleteFirebaseUser(ctx.body.idToken); } catch (e) { console.error(e.message); }
  return { ok: true };
}
