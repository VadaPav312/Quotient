// Assigned work: homework, quizzes, tests, uploaded worksheets and Learn goals.
//
//   asg:<id>        the assignment with its questions and answer key
//   asgs:<class>    hash: assignment id → what lists need, without questions
//   subs:<id>       hash: student → their tries, with marks
//   grades:<id>     hash: student → what the teacher set (points, comment, extra time)
//   scores:<class>  hash: "<assignment>:<student>" → one line for the gradebook
//   ans:<id>:<uid>  answers saved while a try is open
//   did:<uid>       assignments a student has opened, so deleting is complete
//   wpage:<id>      one worksheet page (JPEG); pageuse:<id> lists who uses it
//
// The answer key leaves the server only for the teacher, or for a student once
// the teacher's settings allow it (see visible()).
import crypto from 'crypto';
import * as store from './store.js';
import { HttpError, str } from './guard.js';
import { mark, makeBank, modeOf } from './grade.js';
import { TOPIC_IDS } from './topics.js';
import { logged } from './progress.js';
import { hashStr, rng } from '../public/assets/js/topics/kit.js';

const MIN = 60_000, GRACE = 20_000; // late network, not late students
const MAX_Q = 60, MAX_PAGES = 8, MAX_PER_CLASS = 200, MAX_TEACHER_PAGES = 150;
const isId = (v) => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
const bad = (m) => new HttpError(400, m);
const parse = (v) => (v == null ? null : JSON.parse(v));
const round = (n) => Math.round(n * 100) / 100;
const newId = () => crypto.randomBytes(9).toString('base64url');
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);

// ── Reading and checking what a teacher sends ────────────────────────────
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const number = (v, lo, hi, d) => { const n = Number(v); return v == null || v === '' || !Number.isFinite(n) ? d : Math.max(lo, Math.min(hi, n)); };
const when = (v, name) => { if (v == null || v === '') return null; const n = Number(v); if (!Number.isFinite(n) || n < 1.5e12 || n > 4e12) throw bad(`${name} is not a valid date.`); return Math.round(n); };

function readSettings(b) {
  const title = str(b.title, 100, 'Title', { required: true }).replace(/[\p{C}<>]/gu, '').trim();
  if (!title) throw bad('Give it a title.');
  const s = {
    title, kind: oneOf(b.kind, ['practice', 'homework', 'quiz', 'test', 'learn'], 'homework'),
    note: str(b.note, 2000, 'Instructions').trim(),
    draft: b.draft === true,
    opens: when(b.opens, 'The open date'), due: when(b.due, 'The due date'),
    late: b.late === true, penalty: number(b.penalty, 0, 100, 0),
    limit: Math.round(number(b.limit, 0, 300, 0)), tries: Math.round(number(b.tries, 1, 10, 1)), keep: oneOf(b.keep, ['best', 'last'], 'best'),
    shuffle: b.shuffle === true, vary: b.vary === true, typed: b.typed === true, hints: b.hints === true, noai: b.noai === true,
    show: oneOf(b.show, ['none', 'score', 'marks', 'answers'], 'score'), when: oneOf(b.when, ['submit', 'due', 'release'], 'submit'),
    only: Array.isArray(b.only) && b.only.length ? [...new Set(b.only.filter(isId))].slice(0, 200) : null
  };
  if (s.opens && s.due && s.opens >= s.due) throw bad('The due date has to be after the open date.');
  if (s.when === 'due' && !s.due) throw bad('Results are set to show after the due date, so add a due date.');
  return s;
}
function readQuestions(list) {
  if (!Array.isArray(list) || !list.length) throw bad('Add at least one question.');
  if (list.length > MAX_Q) throw bad(`An assignment can have up to ${MAX_Q} questions.`);
  return list.map((q, i) => {
    const n = `Question ${i + 1}`, pts = round(number(q?.pts, 0, 100, 1));
    if (q?.src === 'bank') {
      if (!TOPIC_IDS.has(q.t) || !Number.isInteger(q.seed) || ![1, 2, 3].includes(q.d)) throw bad(`${n} is not from the problem bank.`);
      return { src: 'bank', t: q.t, seed: q.seed, d: q.d, pts, p: makeBank(q.t, q.seed, q.d) };
    }
    const kind = oneOf(q?.kind, ['typed', 'choice', 'written'], 'typed');
    const o = { src: 'own', kind, pts, q: str(q?.q, 3000, n, { required: true }).trim(), why: str(q?.why, 3000, `${n}: the explanation`).trim() };
    if (!o.q) throw bad(`${n} is empty.`);
    if (kind === 'typed') { o.answer = str(q.answer, 300, `${n}: the answer`).trim(); if (!o.answer) throw bad(`${n} needs an answer. Choose "Written" if you want to grade it yourself.`); }
    if (kind === 'choice') {
      o.choices = (Array.isArray(q.choices) ? q.choices : []).slice(0, 6).map((c) => str(c, 500, `${n}: a choice`).trim());
      o.correct = Number(q.correct);
      if (o.choices.length < 2 || o.choices.some((c) => !c)) throw bad(`${n} needs at least 2 choices, all filled in.`);
      if (!Number.isInteger(o.correct) || o.correct < 0 || o.correct >= o.choices.length) throw bad(`${n}: mark which choice is right.`);
    }
    if (kind === 'written') o.answer = str(q.answer, 1000, `${n}: the sample answer`).trim();
    return o;
  });
}

const total = (a) => (a.kind === 'learn' ? a.topics.length * 4 : round(sum(a.qs, (q) => q.pts)));
const metaOf = (a) => { const { qs, note, ...m } = a; return { ...m, n: a.kind === 'learn' ? a.topics.length : qs.length, pts: total(a), written: (qs || []).some((q) => q.kind === 'written') }; };

// ── The questions as one student gets them ───────────────────────────────
const allBank = (a) => a.qs.every((q) => q.src === 'bank');
const seedOf = (a, uid, n, i) => hashStr(`${a.id}:${uid}:${n}:${i}`);
// vary: the same topics and difficulty, with that student's own numbers. They
// come from a fixed seed, so nothing extra has to be stored.
function questionsFor(a, uid, n) {
  if (!a.vary) return a.qs;
  return a.qs.map((q, i) => (q.src === 'bank' ? { ...q, p: makeBank(q.t, seedOf(a, uid, n, i) & 0x3fffffff, q.d) } : q));
}
function orderFor(a, uid, n) {
  const idx = a.qs.map((_, i) => i);
  return a.shuffle ? rng(seedOf(a, uid, n, 'order')).shuffle(idx) : idx;
}
function studentQuestion(a, uid, n, q, i) {
  const mode = modeOf(q, a.typed), own = q.src === 'own';
  let choices = mode === 'choice' ? (own ? q.choices : q.p.choices).map((t, id) => ({ id, t })) : [];
  if (a.shuffle) choices = rng(seedOf(a, uid, n, `c${i}`)).shuffle(choices);
  return { i, src: own ? 'ai' : 'bank', q: own ? q.q : q.p.q, mode, choices, pts: q.pts, like: own || mode !== 'input' ? '' : q.p.ans.type, ...(a.hints && !own ? { hint: q.p.hint } : {}) };
}
const keyOf = (a, q) => {
  const mode = modeOf(q, a.typed);
  if (q.src === 'own') return { answer: mode === 'choice' ? q.choices[q.correct] : q.answer, right: mode === 'choice' ? q.correct : null, steps: q.why ? [q.why] : [] };
  return { answer: q.p.a, right: mode === 'choice' ? q.p.choices.indexOf(q.p.key) : null, steps: q.p.steps };
};

// ── Scores ───────────────────────────────────────────────────────────────
const dueFor = (a, g) => g?.due || a.due;
const closed = (a, g, now) => { const d = dueFor(a, g); return !!d && now > d && !a.late; };
const openTry = (sub) => { const t = sub?.tries.at(-1); return t && !t.end ? t : null; };
const triesFor = (a, g) => a.tries + (g?.more || 0);
const canStart = (a, g, sub, now) => !openTry(sub) && (sub?.tries.length || 0) < triesFor(a, g) && !closed(a, g, now) && (!a.opens || now >= a.opens);

function tally(a, g, sub, n) {
  const t = sub.tries[n];
  let pts = 0, waiting = 0;
  const marks = a.qs.map((q, i) => { const m = q.credit ? q.pts : g?.q?.[`${n}.${i}`] ?? t.marks[i]; if (m == null) waiting++; else pts += m; return m; });
  if (t.late && a.penalty) pts *= 1 - a.penalty / 100;
  return { pts: round(pts), waiting, marks };
}
// The try that counts, as one line for lists and the gradebook.
function lineFor(a, g, sub) {
  const max = total(a), done = (sub?.tries || []).map((t, n) => (t.end ? { n, t, ...tally(a, g, sub, n) } : null)).filter(Boolean);
  const o = openTry(sub), base = { m: max, n: done.length };
  if (g?.excused) return { ...base, s: 'excused' };
  if (!done.length) return o ? { ...base, s: 'open', d: o.deadline } : null;
  const pick = a.keep === 'last' ? done.at(-1) : done.reduce((x, y) => (y.pts > x.pts ? y : x));
  return { ...base, s: pick.waiting ? 'review' : 'done', p: pick.pts, e: pick.t.end, l: !!pick.t.late, k: pick.n, ...(o ? { d: o.deadline } : {}) };
}
// What a student may see of their finished work right now.
function visible(a, g, sub, now) {
  if (!sub?.tries.some((t) => t.end) || a.show === 'none') return 'none';
  if (a.when === 'release' && !a.released) return 'none';
  if (a.when === 'due' && now < (dueFor(a, g) || Infinity)) return 'none';
  // Answers would give away a retake with the same questions.
  if (a.show === 'answers' && !(a.vary && allBank(a)) && (openTry(sub) || canStart(a, g, sub, now))) return 'marks';
  return a.show;
}

// Learn goals are scored from the student's Learn progress: 4 quarters a topic.
function learnLine(a, g, prog) {
  const limit = a.late ? Infinity : dueFor(a, g) || Infinity;
  let p = 0, last = 0;
  for (const t of a.topics) for (let k = 0; k < 4; k++) { const at = Number(prog[`L:${t}:${k}`]); if (at && at <= limit) { p++; last = Math.max(last, at); } }
  const m = a.topics.length * 4;
  if (g?.excused) return { s: 'excused', m, n: 0 };
  return p ? { s: p === m ? 'done' : 'open', p, m, n: 1, e: last } : null;
}

// ── Storage helpers ──────────────────────────────────────────────────────
const readAsg = (id) => (isId(id) ? store.get(`asg:${id}`) : null);
async function lock(key, fn) {
  const k = `lock:${key}`;
  for (let i = 0; i < 25; i++) {
    if (await store.one('SET', k, 1, 'NX', 'EX', 15)) { try { return await fn(); } finally { await store.one('DEL', k).catch(() => {}); } }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new HttpError(409, 'Still saving. Try again in a moment.');
}
const saveSub = (a, uid, sub, g) => {
  const line = lineFor(a, g, sub);
  return [['HSET', `subs:${a.id}`, uid, JSON.stringify(sub)], line ? ['HSET', `scores:${a.cid}`, `${a.id}:${uid}`, JSON.stringify(line)] : ['HDEL', `scores:${a.cid}`, `${a.id}:${uid}`]];
};
async function loadWork(a, uid) {
  const [s, g, ans] = await store.cmd([['HGET', `subs:${a.id}`, uid], ['HGET', `grades:${a.id}`, uid], ['GET', `ans:${a.id}:${uid}`]]);
  return { sub: parse(s), g: parse(g), saved: parse(ans) };
}
const cleanGiven = (a, given) => a.qs.map((q, i) => { const v = Array.isArray(given) ? given[i] : null; return typeof v === 'string' ? v.slice(0, q.kind === 'written' ? 5000 : 300) : ''; });

// Grades the open try and closes it. Runs inside lock().
async function finish(a, uid, w, { given, away = 0, end, auto = false }) {
  const n = w.sub.tries.length - 1, t = w.sub.tries[n], qs = questionsFor(a, uid, n), due = dueFor(a, w.g);
  t.given = cleanGiven(a, given);
  t.marks = qs.map((q, i) => mark(q, t.given[i], a.typed));
  t.end = end; t.auto = auto; t.away = Math.round(number(away, 0, 999, 0));
  t.late = !!due && end > due + GRACE;
  const cmds = [...saveSub(a, uid, w.sub, w.g), ['DEL', `ans:${a.id}:${uid}`, `testing:${uid}`], ['HSET', `prog:${uid}`, 'last', end]];
  // Counts toward topic progress only if the student may already know the marks.
  if (['marks', 'answers'].includes(visible(a, w.g, w.sub, end))) {
    const add = {}, log = [], day = new Date(end).toISOString().slice(0, 10), inc = (f) => { add[f] = (add[f] || 0) + 1; };
    qs.forEach((q, i) => { if (q.src !== 'bank' || !t.given[i]) return; log.push([end, q.t, !!t.marks[i]]); inc(`n:${q.t}`); inc(`d:${day}`); if (t.marks[i]) { inc(`c:${q.t}`); inc(`k:${day}`); } });
    for (const [f, v] of Object.entries(add)) cmds.push(['HINCRBY', `prog:${uid}`, f, v]);
    cmds.push(...logged(uid, log));
  }
  await store.cmd(cmds, { atomic: true });
}
// Time ran out while the page was closed: hand in what was saved.
async function settle(a, uid, w, now) {
  const t = openTry(w.sub);
  if (!t?.deadline || now <= t.deadline + GRACE) return w;
  return lock(`${a.id}:${uid}`, async () => {
    const fresh = await loadWork(a, uid), o = openTry(fresh.sub);
    if (o?.deadline && now > o.deadline + GRACE) await finish(a, uid, fresh, { given: fresh.saved?.given, away: fresh.saved?.away, end: o.deadline, auto: true });
    return { ...fresh, saved: null };
  });
}

// ── Who may do what ──────────────────────────────────────────────────────
const gone = () => new HttpError(404, 'That assignment was not found.');
async function ownClass(user, id) {
  const c = isId(id) ? await store.get(`class:${id}`) : null;
  if (!c || user.role !== 'teacher' || c.owner !== user.uid) throw new HttpError(404, 'That class was not found.');
  return c;
}
async function ownAsg(user, id) {
  const a = await readAsg(id);
  if (!a || user.role !== 'teacher' || a.owner !== user.uid) throw gone();
  return a;
}
async function myAsg(user, id) {
  const a = await readAsg(id);
  if (!a || a.draft || (a.only && !a.only.includes(user.uid)) || !(await store.one('HEXISTS', `members:${a.cid}`, user.uid))) throw gone();
  return a;
}
async function roster(cid) {
  const uids = Object.keys(store.asObject(await store.one('HGETALL', `members:${cid}`)));
  return (await store.mget(uids.map((u) => `user:${u}`))).filter(Boolean).map((u) => ({ uid: u.uid, name: u.name, email: u.email }));
}
const listAsgs = async (cid) => Object.values(store.asObject(await store.one('HGETALL', `asgs:${cid}`))).map((v) => JSON.parse(v)).sort((x, y) => (y.due || y.createdAt) - (x.due || x.createdAt));

// ── GET ──────────────────────────────────────────────────────────────────
export async function readAssign(ctx) {
  const { user, query: q } = ctx, now = Date.now();
  if (q.page) return page(user, q.id, q.page);
  if (user.role === 'teacher') return q.id ? teacherOne(user, q.id, now) : gradebook(user, q.class, now);
  return q.id ? studentOne(user, q.id, q.try, now) : { now, items: await myWork(user.uid, now) };
}

async function page(user, id, pid) {
  if (user.role === 'teacher') { if (!(await store.one('SMEMBERS', `pagesof:${user.uid}`)).includes(pid)) throw new HttpError(404, 'That page was not found.'); }
  else { const a = await myAsg(user, id); if (!a.pages?.includes(pid) || !(await store.one('HEXISTS', `subs:${id}`, user.uid))) throw new HttpError(404, 'That page was not found.'); }
  if (!isId(pid)) throw new HttpError(404, 'That page was not found.');
  const p = await store.get(`wpage:${pid}`);
  if (!p) throw new HttpError(404, 'That page was not found.');
  return p;
}

async function gradebook(user, cid, now) {
  const c = await ownClass(user, cid);
  const [students, list] = await Promise.all([roster(c.id), listAsgs(c.id)]);
  const learn = list.filter((a) => a.kind === 'learn'), work = list.filter((a) => a.kind !== 'learn');
  const [scores, progs, learnGrades] = await Promise.all([
    store.cmd([['HGETALL', `scores:${c.id}`]]).then(([r]) => store.asObject(r)),
    learn.length ? store.cmd(students.map((s) => ['HGETALL', `prog:${s.uid}`])) : [],
    store.cmd(learn.map((a) => ['HGETALL', `grades:${a.id}`]))
  ]);
  const rows = {};
  for (const s of students) rows[s.uid] = {};
  for (const a of work) for (const s of students) {
    let line = parse(scores[`${a.id}:${s.uid}`]);
    if (line?.d && now > line.d + GRACE) { const full = await readAsg(a.id), w = await settle(full, s.uid, await loadWork(full, s.uid), now); line = lineFor(full, w.g, w.sub); }
    if (line) rows[s.uid][a.id] = line;
  }
  learn.forEach((a, k) => { const gs = store.asObject(learnGrades[k]); students.forEach((s, i) => { const l = learnLine(a, parse(gs[s.uid]), store.asObject(progs[i])); if (l) rows[s.uid][a.id] = l; }); });
  return { now, class: c, students, assignments: list, scores: rows };
}

async function teacherOne(user, id, now) {
  const a = await ownAsg(user, id), c = await store.get(`class:${a.cid}`);
  const students = (await roster(a.cid)).filter((s) => !a.only || a.only.includes(s.uid));
  const [subsR, gradesR] = await store.cmd([['HGETALL', `subs:${id}`], ['HGETALL', `grades:${id}`]]);
  const subs = store.asObject(subsR), grades = store.asObject(gradesR);
  const progs = a.kind === 'learn' ? await store.cmd(students.map((s) => ['HGETALL', `prog:${s.uid}`])) : [];
  const out = [];
  for (const [i, s] of students.entries()) {
    const g = parse(grades[s.uid]);
    if (a.kind === 'learn') { const h = store.asObject(progs[i]); out.push({ ...s, g, line: learnLine(a, g, h), quarters: a.topics.map((t) => [0, 1, 2, 3].filter((k) => h[`L:${t}:${k}`]).length) }); continue; }
    let w = { sub: parse(subs[s.uid]), g };
    w = await settle(a, s.uid, w, now);
    out.push({ ...s, g, line: lineFor(a, w.g, w.sub), tries: (w.sub?.tries || []).map((t, n) => (t.end ? { start: t.start, end: t.end, late: t.late, auto: t.auto, away: t.away, given: t.given, ...tally(a, w.g, w.sub, n), ...(a.vary ? { own: questionsFor(a, s.uid, n).map((q) => (q.src === 'bank' ? q.p : null)) } : {}) } : { start: t.start, deadline: t.deadline })) });
  }
  return { now, a: { ...a, pts: total(a) }, class: c, students: out };
}

const card = (a, c, g, line, vis) => ({
  id: a.id, cid: a.cid, class: c?.name || '', teacher: c?.teacher || '', title: a.title, kind: a.kind, opens: a.opens, due: dueFor(a, g), late: a.late, penalty: a.penalty, limit: a.limit ? Math.round(a.limit * (g?.time || 1)) : 0, tries: triesFor(a, g), n: a.n ?? a.qs?.length ?? a.topics?.length, pts: a.pts ?? total(a), topics: a.topics,
  status: line?.s || 'new', done: line?.n || 0, turnedIn: line?.e || null, wasLate: !!line?.l, going: !!line?.d || line?.s === 'open',
  score: line && vis !== 'none' && line.p != null ? { p: line.p, m: line.m, waiting: line.s === 'review' } : null
});
// Everything assigned to one student, newest due date first.
export async function myWork(uid, now = Date.now()) {
  const cids = await store.one('SMEMBERS', `joined:${uid}`);
  if (!cids.length) return [];
  const [classes, ...lists] = await Promise.all([store.mget(cids.map((c) => `class:${c}`)), ...cids.map(listAsgs)]);
  const flat = lists.flatMap((l, i) => l.filter((a) => !a.draft && (!a.only || a.only.includes(uid))).map((a) => [a, classes[i]])).filter(([, c]) => c);
  if (!flat.length) return [];
  const [prog, ...r] = await store.cmd([['HGETALL', `prog:${uid}`], ...flat.flatMap(([a]) => [['HGET', `grades:${a.id}`, uid], ['HGET', `scores:${a.cid}`, `${a.id}:${uid}`]])]);
  const h = store.asObject(prog), out = [];
  for (const [i, [a, c]] of flat.entries()) {
    let g = parse(r[2 * i]), line = parse(r[2 * i + 1]), vis;
    if (a.kind === 'learn') { line = learnLine(a, g, h); vis = 'score'; }
    else if (line) {
      if (line.d && now > line.d + GRACE) { const full = await readAsg(a.id), w = await settle(full, uid, await loadWork(full, uid), now); g = w.g; line = lineFor(full, g, w.sub); }
      // visible() needs only whether a try is finished; the level itself doesn't matter here.
      vis = line?.n ? visible({ ...a, show: a.show === 'answers' ? 'marks' : a.show }, g, { tries: [{ end: 1 }] }, now) : 'none';
    }
    out.push(card(a, c, g, line, vis || 'none'));
  }
  return out;
}

async function studentOne(user, id, which, now) {
  const a = await myAsg(user, id), c = await store.get(`class:${a.cid}`), uid = user.uid;
  const w = await settle(a, uid, await loadWork(a, uid), now), { sub, g } = w;
  if (a.kind === 'learn') { const h = store.asObject(await store.one('HGETALL', `prog:${uid}`)); return { now, a: { ...card(a, c, g, learnLine(a, g, h), 'score'), note: a.note }, quarters: a.topics.map((t) => [0, 1, 2, 3].filter((k) => h[`L:${t}:${k}`]).length), comment: g?.comment || '' }; }
  const vis = visible(a, g, sub, now), line = lineFor(a, g, sub), waiting = a.opens && now < a.opens;
  const out = {
    now,
    a: { ...card(a, c, g, line, vis), note: waiting ? '' : a.note, pages: waiting ? [] : a.pages || [], noai: a.noai, keep: a.keep, hasWritten: a.qs.some((q) => q.kind === 'written') },
    canStart: canStart(a, g, sub, now) && !g?.excused, closed: closed(a, g, now), visible: vis,
    later: a.show === 'none' ? 'never' : a.when, comment: vis !== 'none' ? g?.comment || '' : '', excused: !!g?.excused
  };
  const o = openTry(sub);
  if (o) {
    const n = sub.tries.length - 1, qs = questionsFor(a, uid, n);
    out.open = { n, start: o.start, deadline: o.deadline, given: w.saved?.n === n ? w.saved.given : [], away: w.saved?.n === n ? w.saved.away : 0, qs: orderFor(a, uid, n).map((i) => studentQuestion(a, uid, n, qs[i], i)) };
  } else if (!out.canStart || sub) out.a.pages = sub && ['marks', 'answers'].includes(vis) ? out.a.pages : [];
  else out.a.pages = []; // shown once they start, so a timed worksheet can't be read early
  const done = (sub?.tries || []).map((t, n) => (t.end ? { n, start: t.start, end: t.end, late: !!t.late, auto: !!t.auto, ...(vis === 'none' ? {} : (({ pts, waiting: wq }) => ({ pts, waiting: wq }))(tally(a, g, sub, n))) } : null)).filter(Boolean);
  out.tries = done;
  if (done.length && ['marks', 'answers'].includes(vis)) {
    const n = done.some((t) => t.n === Number(which)) && which !== undefined ? Number(which) : line.k, t = sub.tries[n], qs = questionsFor(a, uid, n), { marks } = tally(a, g, sub, n);
    out.review = { n, qs: orderFor(a, uid, n).map((i) => ({ ...studentQuestion(a, uid, n, qs[i], i), given: t.given[i], mark: marks[i], ...(vis === 'answers' ? keyOf(a, qs[i]) : {}) })) };
  }
  return out;
}

// ── POST ─────────────────────────────────────────────────────────────────
export async function changeAssign(ctx) {
  const { user, body: b } = ctx, now = Date.now();
  if (['start', 'save', 'submit'].includes(b.action)) {
    if (user.role !== 'student') throw new HttpError(403, 'Only students can turn in work.');
    return studentAction(user, b, now);
  }
  if (user.role !== 'teacher') throw new HttpError(403, 'Only teacher accounts can do that.');
  const run = { page: uploadPage, assign: saveAssign, remove: removeOne, release, grade, fix, closeTry }[Object.hasOwn(b, 'action') ? b.action : ''];
  if (!run) throw bad('Unknown action.');
  return run(user, b, now);
}

async function studentAction(user, b, now) {
  const a = await myAsg(user, b.id), uid = user.uid;
  if (a.kind === 'learn') throw bad('Open this one in Learn.');
  if (b.action === 'save') {
    const w = await loadWork(a, uid), t = openTry(w.sub);
    if (!t || w.sub.tries.length - 1 !== b.n) throw new HttpError(409, 'This was already turned in.');
    if (t.deadline && now > t.deadline + GRACE) throw new HttpError(409, 'Time is up.');
    await store.one('SET', `ans:${a.id}:${uid}`, JSON.stringify({ n: b.n, given: cleanGiven(a, b.given), away: number(b.away, 0, 999, 0) }));
    return { ok: true, now };
  }
  return lock(`${a.id}:${uid}`, async () => {
    const w = await loadWork(a, uid);
    if (b.action === 'start') {
      if (openTry(w.sub)) return { ok: true };
      if (a.opens && now < a.opens) throw new HttpError(403, 'This is not open yet.');
      if (w.g?.excused) throw new HttpError(403, "You're excused from this one.");
      if (closed(a, w.g, now)) throw new HttpError(403, 'The due date has passed.');
      if (!canStart(a, w.g, w.sub, now)) throw new HttpError(403, "You've used all your tries.");
      const sub = w.sub || { tries: [] }, due = dueFor(a, w.g);
      const ends = [a.limit ? now + a.limit * (w.g?.time || 1) * MIN : null, due && !a.late ? due : null].filter(Boolean);
      const deadline = ends.length ? Math.min(...ends) : null;
      sub.tries.push({ start: now, deadline });
      await store.cmd([...saveSub(a, uid, sub, w.g), ['SADD', `did:${uid}`, a.id], ['DEL', `ans:${a.id}:${uid}`],
        ...(a.noai ? [['SET', `testing:${uid}`, 1, 'EX', Math.ceil(Math.min(deadline ? deadline - now + GRACE : 3 * 60 * MIN, 5 * 60 * MIN) / 1000)]] : [])], { atomic: true });
      return { ok: true };
    }
    const t = openTry(w.sub);
    if (!t || w.sub.tries.length - 1 !== b.n) return { ok: true, already: true };
    const over = t.deadline && now > t.deadline + GRACE;
    await finish(a, uid, w, over ? { given: w.saved?.given, away: w.saved?.away, end: t.deadline, auto: true } : { given: b.given, away: b.away, end: now, auto: b.auto === true });
    return { ok: true };
  });
}

async function uploadPage(user, b) {
  const data = str(b.data, 700_000, 'That page', { required: true });
  if (!data.startsWith('/9j/') || !/^[A-Za-z0-9+/]+=*$/.test(data)) throw bad('That page is not a JPEG picture.');
  const mine = `pagesof:${user.uid}`;
  if (await store.one('SCARD', mine) >= MAX_TEACHER_PAGES) {
    const ids = await store.one('SMEMBERS', mine), alive = await store.cmd(ids.map((id) => ['EXISTS', `wpage:${id}`])), dead = ids.filter((_, i) => !alive[i]);
    if (dead.length) await store.one('SREM', mine, ...dead);
    if (ids.length - dead.length >= MAX_TEACHER_PAGES) throw new HttpError(409, `You have ${MAX_TEACHER_PAGES} worksheet pages saved, which is the most allowed. Delete an old assignment first.`);
  }
  const id = newId();
  // Unused uploads disappear after two days; saving an assignment keeps its pages.
  await store.cmd([['SET', `wpage:${id}`, JSON.stringify({ mime: 'image/jpeg', data }), 'EX', 2 * 86400], ['SADD', mine, id]], { atomic: true });
  return { id };
}
const usePages = (aid, add, drop) => [...add.flatMap((p) => [['PERSIST', `wpage:${p}`], ['SADD', `pageuse:${p}`, aid]]), ...drop.map((p) => ['SREM', `pageuse:${p}`, aid])];
async function dropUnused(owner, pages) {
  if (!pages.length) return;
  const left = await store.cmd(pages.map((p) => ['SCARD', `pageuse:${p}`])), dead = pages.filter((_, i) => !left[i]);
  if (dead.length) await store.cmd([['DEL', ...dead.flatMap((p) => [`wpage:${p}`, `pageuse:${p}`])], ['SREM', `pagesof:${owner}`, ...dead]]);
}

// Every student's line again, after the key, the points or the rules changed.
async function rescore(a, { regrade = false } = {}) {
  const [s, gr] = await store.cmd([['HGETALL', `subs:${a.id}`], ['HGETALL', `grades:${a.id}`]]), subs = store.asObject(s), grades = store.asObject(gr), cmds = [];
  for (const [uid, v] of Object.entries(subs)) {
    const sub = JSON.parse(v);
    if (regrade) sub.tries.forEach((t, n) => { if (t.end) t.marks = questionsFor(a, uid, n).map((q, i) => mark(q, t.given[i], a.typed)); });
    cmds.push(...saveSub(a, uid, sub, parse(grades[uid])));
  }
  if (cmds.length) await store.cmd(cmds, { atomic: true });
}

async function saveAssign(user, b, now) {
  const s = readSettings(b), old = b.id ? await ownAsg(user, b.id) : null;
  const learn = s.kind === 'learn';
  if (old && (old.kind === 'learn') !== learn) throw bad('Make a new assignment to change between Learn goals and questions.');
  const body = {};
  if (learn) {
    body.topics = [...new Set((Array.isArray(b.topics) ? b.topics : []).filter((t) => TOPIC_IDS.has(t)))].slice(0, 40);
    if (!body.topics.length) throw bad('Pick at least one topic.');
  } else {
    const started = old && (await store.one('HLEN', `subs:${old.id}`)) > 0;
    if (started) {
      // Students already have these questions, so only the rules can change here.
      // Wrong keys are corrected with "fix", which regrades everyone.
      body.qs = old.qs; body.pages = old.pages; s.vary = old.vary; s.shuffle = old.shuffle; s.typed = old.typed;
    } else {
      body.qs = readQuestions(b.qs);
      body.pages = [...new Set(Array.isArray(b.pages) ? b.pages.filter(isId) : [])].slice(0, MAX_PAGES);
      if (body.pages.length) {
        const mine = new Set(await store.one('SMEMBERS', `pagesof:${user.uid}`)), alive = await store.cmd(body.pages.map((p) => ['EXISTS', `wpage:${p}`]));
        if (!body.pages.every((p, i) => mine.has(p) && alive[i])) throw bad('A worksheet page is missing. Upload the worksheet again.');
      }
    }
    if (JSON.stringify(body.qs).length > 600_000) throw new HttpError(413, 'That is too much text for one assignment.');
  }
  const targets = old ? [old.cid] : [...new Set(Array.isArray(b.classes) ? b.classes : [])].slice(0, 30);
  if (!targets.length) throw bad('Choose a class.');
  const made = [];
  for (const cid of targets) {
    const c = await ownClass(user, cid);
    if (!old && await store.one('HLEN', `asgs:${cid}`) >= MAX_PER_CLASS) throw new HttpError(409, `${c.name} already has ${MAX_PER_CLASS} assignments. Delete some first.`);
    const a = { ...s, only: targets.length > 1 ? null : s.only, ...body, id: old?.id || newId(), cid, owner: user.uid, createdAt: old?.createdAt || now, released: old?.released || false };
    const was = old?.pages || [], is = a.pages || [];
    await store.cmd([['SET', `asg:${a.id}`, JSON.stringify(a)], ['HSET', `asgs:${cid}`, a.id, JSON.stringify(metaOf(a))], ...usePages(a.id, is, was.filter((p) => !is.includes(p)))], { atomic: true });
    if (old) { await dropUnused(user.uid, was.filter((p) => !is.includes(p))); if (!learn) await rescore(a); }
    made.push(a.id);
  }
  return { ids: made };
}
const putAsg = (a) => store.cmd([['SET', `asg:${a.id}`, JSON.stringify(a)], ['HSET', `asgs:${a.cid}`, a.id, JSON.stringify(metaOf(a))]], { atomic: true });

export async function deleteAsg(a) {
  const [s, g] = await store.cmd([['HGETALL', `subs:${a.id}`], ['HGETALL', `grades:${a.id}`]]);
  const uids = Object.keys({ ...store.asObject(s), ...store.asObject(g) });
  await store.cmd([
    ...uids.flatMap((u) => [['SREM', `did:${u}`, a.id], ['DEL', `ans:${a.id}:${u}`], ['HDEL', `scores:${a.cid}`, `${a.id}:${u}`]]),
    ...usePages(a.id, [], a.pages || []), ['HDEL', `asgs:${a.cid}`, a.id], ['DEL', `asg:${a.id}`, `subs:${a.id}`, `grades:${a.id}`]
  ], { atomic: true });
  await dropUnused(a.owner, a.pages || []);
}
export async function removeClassWork(cid) {
  for (const m of await listAsgs(cid)) { const a = await readAsg(m.id); if (a) await deleteAsg(a); }
  await store.one('DEL', `asgs:${cid}`, `scores:${cid}`);
}
// For deleting and downloading a student's account.
export async function workOf(uid) {
  const list = (await store.mget((await store.one('SMEMBERS', `did:${uid}`)).map((id) => `asg:${id}`))).filter(Boolean), out = [];
  for (const a of list) {
    const { sub, g } = await loadWork(a, uid);
    if (!sub) continue;
    const vis = visible(a, g, sub, Date.now());
    out.push({ title: a.title, kind: a.kind, tries: sub.tries.map((t, n) => ({ started: t.start, turnedIn: t.end || null, answers: t.given || [], ...(vis !== 'none' && t.end ? { points: tally(a, g, sub, n).pts, of: total(a) } : {}) })), ...(vis !== 'none' && g?.comment ? { comment: g.comment } : {}) });
  }
  return out;
}
export async function eraseWork(uid, cids) {
  const ids = await store.one('SMEMBERS', `did:${uid}`), list = (await store.mget(ids.map((id) => `asg:${id}`))).filter(Boolean), cmds = [['DEL', `did:${uid}`, `testing:${uid}`]];
  for (const a of list) cmds.push(['HDEL', `subs:${a.id}`, uid], ['DEL', `ans:${a.id}:${uid}`], ['HDEL', `scores:${a.cid}`, `${a.id}:${uid}`]);
  // Teachers can set grades or extra time before a student opens the work.
  for (const cid of cids) for (const m of await listAsgs(cid)) cmds.push(['HDEL', `grades:${m.id}`, uid], ['HDEL', `scores:${cid}`, `${m.id}:${uid}`]);
  for (const a of list) cmds.push(['HDEL', `grades:${a.id}`, uid]);
  await store.cmd(cmds, { atomic: true });
}
export async function erasePages(uid) {
  const ids = await store.one('SMEMBERS', `pagesof:${uid}`);
  await store.one('DEL', `pagesof:${uid}`, ...ids.flatMap((p) => [`wpage:${p}`, `pageuse:${p}`]));
}

async function removeOne(user, b) { await deleteAsg(await ownAsg(user, b.id)); return { ok: true }; }
async function release(user, b) { const a = await ownAsg(user, b.id); a.released = b.on !== false; await putAsg(a); return { ok: true }; }

// Points, comment, excused, extra time, extra tries or a new due date for one student.
async function grade(user, b) {
  const a = await ownAsg(user, b.id);
  if (!isId(b.student) || !(await store.one('HEXISTS', `members:${a.cid}`, b.student))) throw new HttpError(404, 'That student is not in this class.');
  return lock(`${a.id}:${b.student}`, async () => {
    const w = await loadWork(a, b.student), g = w.g || {};
    if (b.points && typeof b.points === 'object') {
      g.q ||= {};
      for (const [k, v] of Object.entries(b.points)) {
        const [n, i] = k.split('.').map(Number);
        if (!/^\d+\.\d+$/.test(k) || !w.sub?.tries[n]?.end || !a.qs?.[i]) throw bad('That question was not found.');
        if (v === null || v === '') delete g.q[k]; else g.q[k] = round(number(v, 0, Math.max(a.qs[i].pts, 0) * 2, 0)); // room for extra credit
      }
    }
    if ('comment' in b) g.comment = str(b.comment, 2000, 'Comment').trim();
    if ('excused' in b) g.excused = b.excused === true;
    if ('due' in b) g.due = when(b.due, 'The due date');
    if ('time' in b) g.time = oneOf(Number(b.time), [1, 1.25, 1.5, 2, 3], 1);
    if ('more' in b) g.more = Math.round(number(b.more, 0, 5, 0));
    // A longer deadline also applies to work that is open right now.
    const t = openTry(w.sub);
    if (t && ('due' in b || 'time' in b)) { const due = dueFor(a, g), ends = [a.limit ? t.start + a.limit * (g.time || 1) * MIN : null, due && !a.late ? due : null].filter(Boolean); t.deadline = ends.length ? Math.min(...ends) : null; }
    // A new due date also decides again what counted as late.
    if ('due' in b) w.sub?.tries.forEach((x) => { if (x.end) { const due = dueFor(a, g); x.late = !!due && x.end > due + GRACE; } });
    const cmds = [['HSET', `grades:${a.id}`, b.student, JSON.stringify(g)]];
    if (a.kind !== 'learn') {
      if (w.sub) cmds.push(...saveSub(a, b.student, w.sub, g));
      else { const line = lineFor(a, g, null); cmds.push(line ? ['HSET', `scores:${a.cid}`, `${a.id}:${b.student}`, JSON.stringify(line)] : ['HDEL', `scores:${a.cid}`, `${a.id}:${b.student}`]); }
    }
    await store.cmd(cmds, { atomic: true });
    return { ok: true };
  });
}
// Corrects one question for everybody: a new key, or full points for all.
async function fix(user, b) {
  const a = await ownAsg(user, b.id), q = a.qs?.[b.i];
  if (!q) throw bad('That question was not found.');
  if ('credit' in b) q.credit = b.credit === true;
  if ('pts' in b) q.pts = round(number(b.pts, 0, 100, q.pts));
  if (q.src === 'own' && 'answer' in b && q.kind !== 'choice') { const v = str(b.answer, q.kind === 'written' ? 1000 : 300, 'Answer').trim(); if (!v && q.kind === 'typed') throw bad('Enter the right answer.'); q.answer = v; }
  if (q.kind === 'choice' && 'correct' in b) { if (!Number.isInteger(b.correct) || !q.choices[b.correct]) throw bad('Mark which choice is right.'); q.correct = b.correct; }
  await putAsg(a);
  await rescore(a, { regrade: true });
  return { ok: true };
}
// Turns in a student's open try for them, with what they have saved.
async function closeTry(user, b, now) {
  const a = await ownAsg(user, b.id);
  if (!isId(b.student) || !(await store.one('HEXISTS', `members:${a.cid}`, b.student))) throw new HttpError(404, 'That student is not in this class.');
  return lock(`${a.id}:${b.student}`, async () => {
    const w = await loadWork(a, b.student);
    if (openTry(w.sub)) await finish(a, b.student, w, { given: w.saved?.given, away: w.saved?.away, end: now, auto: true });
    return { ok: true };
  });
}
