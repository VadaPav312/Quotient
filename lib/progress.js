// Learning progress.
//
// One Redis hash per student, prog:<uid>, holds everything a teacher's roster
// needs, so a class of 35 loads with 35 cheap reads:
//   n:<topic> c:<topic> x:<topic>   answered, correct, "sure but wrong"
//   L:<key>                         finished part → when
//   r:<topic>                       next review, "<due>|<gap in days>"
//   d:<date> k:<date> e:<date>      that day's answers, correct, seconds
//   tn tp last                      tests taken, sum of their %, last active
// The last 300 answers, in order, are in the list log:<uid> as "topic|1 or 0|time":
// what the forecast in public/assets/js/foresight.js reads.
// Tests are also kept in full in the list tests:<uid>.
import * as store from './store.js';
import { HttpError } from './guard.js';
import { TOPIC_IDS, COURSE_IDS, validDone } from './topics.js';

const DAY = 864e5;
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
const iso = (t) => new Date(t).toISOString().slice(0, 10);

export async function saveProgress(ctx) {
  const { uid } = ctx.user, b = ctx.body, now = Date.now(), key = `prog:${uid}`;
  if (!/^[\w-]{8,40}$/.test(b.batch || '')) throw new HttpError(400, 'Bad batch.');
  if (!Array.isArray(b.events) || b.events.length > 300) throw new HttpError(400, 'Bad events.');
  // The student's own date, if it's a real "today" somewhere in the world.
  const day = /^\d{4}-\d{2}-\d{2}$/.test(b.day || '') && Math.abs(Date.parse(b.day) - now) < 2 * DAY ? b.day : iso(now);

  const add = new Map(), cmds = [];
  const inc = (f, n = 1) => { if (n) add.set(f, (add.get(f) || 0) + n); };
  const log = [], when = (v) => (Number.isFinite(Number(v)) && v ? int(v, now - 30 * DAY, now) : now);
  const answer = (t, ok, sure, at) => {
    if (t !== 'ai') log.push([when(at), t, ok]);
    inc(`n:${t}`); inc(`d:${day}`);
    if (ok) { inc(`c:${t}`); inc(`k:${day}`); } else if (sure) inc(`x:${t}`);
  };
  for (const e of b.events) {
    if (e?.k === 'a' && (TOPIC_IDS.has(e.t) || e.t === 'ai')) answer(e.t, e.ok === true, e.sure === true, e.at);
    if (e?.k === 'l' && validDone(e.key)) cmds.push(['HSETNX', key, `L:${e.key}`, now]);
    if (e?.k === 'r' && TOPIC_IDS.has(e.t)) cmds.push(['HSET', key, `r:${e.t}`, `${int(e.due, now - 400 * DAY, now + 400 * DAY)}|${int(e.gap, 1, 365)}`]);
    if (e?.k === 't' && COURSE_IDS.includes(e.course) && Array.isArray(e.marks) && e.marks.length && e.marks.length <= 60) {
      const marks = e.marks.filter((m) => Array.isArray(m) && TOPIC_IDS.has(m[0])).map(([t, ok]) => [t, ok === 1 ? 1 : 0]);
      if (!marks.length) continue;
      marks.forEach(([t, ok]) => answer(t, !!ok, false, e.at));
      const right = marks.filter((m) => m[1]).length, pct = Math.round((100 * right) / marks.length);
      inc('tn'); inc('tp', pct);
      cmds.push(['LPUSH', `tests:${uid}`, JSON.stringify({ title: String(e.title || 'Test').slice(0, 100), course: e.course, n: marks.length, right, pct, used: int(e.used, 0, 36000), at: int(e.at, now - 30 * DAY, now), marks })]);
      cmds.push(['LTRIM', `tests:${uid}`, 0, 199]);
    }
  }
  inc(`e:${day}`, int(b.secs, 0, 1800));
  for (const [f, n] of add) cmds.push(['HINCRBY', key, f, n]);
  cmds.push(...logged(uid, log));
  if (!cmds.length) return { ok: true };
  cmds.push(['HSET', key, 'last', now]);

  // A batch resent after a dropped connection must not count twice.
  const once = `batch:${uid}:${b.batch}`;
  if (!(await store.one('SET', once, 1, 'NX', 'EX', 7 * 86400))) return { ok: true, repeat: true };
  try { await store.cmd(cmds, { atomic: true }); } catch (e) { await store.one('DEL', once).catch(() => {}); throw e; }
  return { ok: true };
}

// Adds answers to the log, oldest first, keeping the newest 300.
export const logged = (uid, list) => (list.length ? [['LPUSH', `log:${uid}`, ...list.sort((a, b) => a[0] - b[0]).map(([at, t, ok]) => `${t}|${ok ? 1 : 0}|${at}`)], ['LTRIM', `log:${uid}`, 0, 299]] : []);

const num = (v) => Number(v) || 0;
function unpack(h) {
  const p = { last: num(h.last), attempts: 0, correct: 0, secs: 0, topics: {}, done: {}, reviews: {}, days: {}, testN: num(h.tn), testAvg: num(h.tn) ? Math.round(num(h.tp) / num(h.tn)) : null };
  for (const [f, v] of Object.entries(h)) {
    const i = f.indexOf(':'), kind = f.slice(0, i), id = f.slice(i + 1);
    if (kind === 'n' || kind === 'c' || kind === 'x') {
      (p.topics[id] ||= [0, 0, 0])['ncx'.indexOf(kind)] = num(v);
      if (kind === 'n') p.attempts += num(v);
      if (kind === 'c') p.correct += num(v);
    } else if (kind === 'L') p.done[id] = num(v);
    else if (kind === 'r') p.reviews[id] = String(v).split('|').map(Number);
    else if (kind === 'd' || kind === 'k' || kind === 'e') {
      (p.days[id] ||= [0, 0, 0])['dke'.indexOf(kind)] = num(v);
      if (kind === 'e') p.secs += num(v);
    }
  }
  return p;
}

export async function fullProgress(uid) {
  const [h, tests, log] = await store.cmd([['HGETALL', `prog:${uid}`], ['LRANGE', `tests:${uid}`, 0, 199], ['LRANGE', `log:${uid}`, 0, 127]]);
  return { ...unpack(store.asObject(h)), tests: tests.map((t) => JSON.parse(t)), log };
}

// One line per student for the teacher's class list.
export async function summaries(uids) {
  const rows = await store.cmd(uids.flatMap((u) => [['HGETALL', `prog:${u}`], ['LRANGE', `log:${u}`, 0, 127]]));
  return uids.map((_, i) => {
    const r = rows[i * 2], log = rows[i * 2 + 1];
    const p = unpack(store.asObject(r));
    const week = [0, 0, 0, 0], from = iso(Date.now() - 6.5 * DAY); // answers, correct, seconds, days active
    for (const [d, v] of Object.entries(p.days)) if (d >= from) { v.forEach((x, i) => { week[i] += x; }); if (v[0] || v[2] > 60) week[3]++; }
    const mastered = {};
    for (const k of Object.keys(p.done)) if (k.endsWith(':3') && !k.includes(':cp:')) { const c = k.split('.')[0]; mastered[c] = (mastered[c] || 0) + 1; }
    return { last: p.last, attempts: p.attempts, correct: p.correct, secs: p.secs, week, mastered, testN: p.testN, testAvg: p.testAvg, topics: p.topics, log };
  });
}
