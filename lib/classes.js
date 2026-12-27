// Classes. A teacher creates one and hands out its code; students join with it.
// A teacher can only ever read students who are in a class that teacher owns.
import crypto from 'crypto';
import * as store from './store.js';
import { HttpError, str, limit } from './guard.js';
import { fullProgress, summaries } from './progress.js';
import { COURSE_IDS } from './topics.js';
import { removeClassWork } from './assign.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alikes
const newCode = () => Array.from({ length: 7 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const MAX_CLASSES = 30, MAX_STUDENTS = 200;
const isId = (v) => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);

export async function classesOf(user) {
  const teacher = user.role === 'teacher';
  const ids = await store.one('SMEMBERS', `${teacher ? 'teach' : 'joined'}:${user.uid}`);
  const list = (await store.mget(ids.map((id) => `class:${id}`))).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
  if (!teacher) return list.map((c) => ({ id: c.id, name: c.name, course: c.course, teacher: c.teacher, note: c.note || '' }));
  const counts = await store.cmd(list.map((c) => ['HLEN', `members:${c.id}`]));
  return list.map((c, i) => ({ ...c, students: counts[i] }));
}

// Invitations by email. Teachers can invite any address, and a student sees the
// invitation only after proving that address is theirs. Nothing is shared until
// they accept, so typing in an email never opens anyone's work.
const proven = (u) => u.emailVerified || u.provider === 'microsoft.com';
export async function invitesOf(user) {
  if (user.role !== 'student' || !user.email) return [];
  const ids = await store.one('SMEMBERS', `invites:${user.email.toLowerCase()}`);
  if (!ids.length) return [];
  if (!proven(user)) return [{ hidden: true }];
  const joined = new Set(await store.one('SMEMBERS', `joined:${user.uid}`));
  return (await store.mget(ids.map((id) => `class:${id}`))).filter((c) => c && !joined.has(c.id)).map((c) => ({ id: c.id, name: c.name, teacher: c.teacher }));
}
const uninvite = (cid, email) => [['HDEL', `invited:${cid}`, email], ['SREM', `invites:${email}`, cid]];

async function ownClass(ctx, id) {
  const c = isId(id) ? await store.get(`class:${id}`) : null;
  // Same answer for "not yours" and "doesn't exist", so ids can't be probed.
  if (!c || ctx.user.role !== 'teacher' || c.owner !== ctx.user.uid) throw new HttpError(404, 'That class was not found.');
  return c;
}

export async function readClasses(ctx) {
  const { id, student } = ctx.query;
  if (!id) return { classes: await classesOf(ctx.user) };
  const c = await ownClass(ctx, id);
  const members = store.asObject(await store.one('HGETALL', `members:${c.id}`));
  const show = (u) => ({ uid: u.uid, name: u.name, email: u.email, verified: u.emailVerified || u.provider === 'microsoft.com', joinedAt: Number(members[u.uid]) });
  if (student) {
    const u = isId(student) && Object.hasOwn(members, student) ? await store.get(`user:${student}`) : null;
    if (!u) throw new HttpError(404, 'That student is not in this class.');
    return { class: c, student: show(u), progress: await fullProgress(u.uid) };
  }
  const users = (await store.mget(Object.keys(members).map((uid) => `user:${uid}`))).filter(Boolean);
  const sums = await summaries(users.map((u) => u.uid));
  const invited = Object.keys(store.asObject(await store.one('HGETALL', `invited:${c.id}`))).sort();
  return { class: c, invited, students: users.map((u, i) => ({ ...show(u), ...sums[i] })) };
}

export async function removeClass(id) {
  const c = await store.get(`class:${id}`);
  if (!c) return;
  await removeClassWork(id);
  const invited = Object.keys(store.asObject(await store.one('HGETALL', `invited:${id}`)));
  const uids = Object.keys(store.asObject(await store.one('HGETALL', `members:${id}`)));
  await store.cmd([
    ...uids.map((u) => ['SREM', `joined:${u}`, id]),
    ...invited.map((e) => ['SREM', `invites:${e}`, id]),
    ['SREM', `teach:${c.owner}`, id],
    ['DEL', `invited:${id}`, `class:${id}`, `members:${id}`, `classcode:${c.code}`]
  ], { atomic: true });
}

const className = (b) => { const n = str(b.name, 60, 'Class name', { required: true }).replace(/[\p{C}<>]/gu, '').trim(); if (!n) throw new HttpError(400, 'Give the class a name.'); return n; };
const courseOf = (b) => (COURSE_IDS.includes(b.course) ? b.course : '');
async function claimCode(id) {
  for (let i = 0; i < 5; i++) { const code = newCode(); if (await store.one('SET', `classcode:${code}`, JSON.stringify(id), 'NX')) return code; }
  throw new HttpError(500, 'Could not make a class code. Try again.');
}

export async function changeClasses(ctx) {
  const { user, body: b } = ctx;
  if (b.action === 'join') {
    if (user.role !== 'student') throw new HttpError(403, 'Only student accounts can join a class.');
    await limit('join', { uid: user.uid });
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), email = (user.email || '').toLowerCase();
    const invited = isId(b.invite) && proven(user) && await store.one('HEXISTS', `invited:${b.invite}`, email);
    const id = invited ? b.invite : code.length === 7 ? await store.get(`classcode:${code}`) : null;
    const c = id && await store.get(`class:${id}`);
    if (!c) throw new HttpError(404, b.invite ? 'That invitation is no longer open.' : 'No class has that code. Check it with your teacher.');
    if (c.closed && !invited) throw new HttpError(403, 'This class is not taking new students right now.');
    if (b.confirm !== true) return { preview: { name: c.name, teacher: c.teacher } };
    const [size, mine] = await store.cmd([['HLEN', `members:${id}`], ['SCARD', `joined:${user.uid}`]]);
    if (size >= MAX_STUDENTS) throw new HttpError(409, 'This class is full.');
    if (mine >= MAX_CLASSES) throw new HttpError(409, "You're in too many classes. Leave one first.");
    await store.cmd([['HSETNX', `members:${id}`, user.uid, Date.now()], ['SADD', `joined:${user.uid}`, id], ...(proven(user) ? uninvite(id, email) : [])], { atomic: true });
    return { ok: true, name: c.name };
  }
  if (b.action === 'leave') {
    if (!isId(b.id)) throw new HttpError(400, 'Which class?');
    await store.cmd([['HDEL', `members:${b.id}`, user.uid], ['SREM', `joined:${user.uid}`, b.id]], { atomic: true });
    return { ok: true };
  }

  if (b.action === 'decline') {
    if (!isId(b.id) || !proven(user)) throw new HttpError(400, 'Which class?');
    await store.cmd(uninvite(b.id, user.email.toLowerCase()), { atomic: true });
    return { ok: true };
  }

  if (user.role !== 'teacher') throw new HttpError(403, 'Only teacher accounts can manage classes.');
  if (b.action === 'create') {
    const name = className(b);
    if (await store.one('SCARD', `teach:${user.uid}`) >= MAX_CLASSES) throw new HttpError(409, `You can have up to ${MAX_CLASSES} classes.`);
    const id = crypto.randomBytes(9).toString('base64url');
    const c = { id, name, course: courseOf(b), code: await claimCode(id), owner: user.uid, teacher: user.name, closed: false, createdAt: Date.now() };
    await store.cmd([['SET', `class:${id}`, JSON.stringify(c)], ['SADD', `teach:${user.uid}`, id]], { atomic: true });
    return { class: c };
  }
  const c = await ownClass(ctx, b.id);
  if (b.action === 'update') {
    const next = { ...c, name: className(b), course: courseOf(b), closed: b.closed === true, teacher: user.name, note: 'note' in b ? str(b.note, 500, 'The note').trim() : c.note || '' };
    await store.put([[`class:${c.id}`, next]]);
    return { class: next };
  }
  if (b.action === 'newCode') {
    const next = { ...c, code: await claimCode(c.id) };
    await store.cmd([['SET', `class:${c.id}`, JSON.stringify(next)], ['DEL', `classcode:${c.code}`]], { atomic: true });
    return { class: next };
  }
  if (b.action === 'invite') {
    const emails = [...new Set((Array.isArray(b.emails) ? b.emails : []).map((e) => String(e).trim().toLowerCase()))].slice(0, MAX_STUDENTS);
    const good = emails.filter((e) => e.length <= 200 && /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]+$/.test(e));
    if (!good.length) throw new HttpError(400, 'Enter at least one email address.');
    await limit('invite', { uid: user.uid });
    if (await store.one('HLEN', `invited:${c.id}`) + good.length > MAX_STUDENTS) throw new HttpError(409, `A class can have up to ${MAX_STUDENTS} open invitations.`);
    const members = Object.keys(store.asObject(await store.one('HGETALL', `members:${c.id}`)));
    const inClass = new Set((await store.mget(members.map((u) => `user:${u}`))).filter(Boolean).map((u) => (u.email || '').toLowerCase()));
    const fresh = good.filter((e) => !inClass.has(e));
    if (fresh.length) await store.cmd(fresh.flatMap((e) => [['HSET', `invited:${c.id}`, e, Date.now()], ['SADD', `invites:${e}`, c.id]]), { atomic: true });
    return { added: fresh.length, already: good.length - fresh.length, skipped: emails.filter((e) => e && !good.includes(e)).slice(0, 20) };
  }
  if (b.action === 'uninvite') {
    await store.cmd(uninvite(c.id, str(b.email, 200, 'Email', { required: true }).toLowerCase()), { atomic: true });
    return { ok: true };
  }
  if (b.action === 'remove') {
    if (!isId(b.student)) throw new HttpError(400, 'Which student?');
    await store.cmd([['HDEL', `members:${c.id}`, b.student], ['SREM', `joined:${b.student}`, c.id]], { atomic: true });
    return { ok: true };
  }
  if (b.action === 'delete') { await removeClass(c.id); return { ok: true }; }
  throw new HttpError(400, 'Unknown action.');
}
