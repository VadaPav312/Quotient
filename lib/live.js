// Live class events. A teacher hosts; anyone with the code joins from a phone,
// no account needed. Browsers ask for news every second or so, which works on
// serverless hosting. Everything about an event is deleted after six hours.
//
//   live:CODE        the event, with its answers. Only the host changes it.
//   live:CODE:p      player id → { name, team, key }
//   live:CODE:s      player id → score        live:CODE:t   team → right answers
//   live:CODE:a:N    player id → their answer to question N
import crypto from 'crypto';
import * as store from './store.js';
import { HttpError, str, limit } from './guard.js';
import { grade, makeBank } from './grade.js';

const TTL = 6 * 3600, MAX_PLAYERS = 250, GRACE = 1500;
export const KINDS = ['map', 'race', 'tug', 'spot', 'poll'];
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const code6 = () => Array.from({ length: 6 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32);
const readCode = (v) => { const c = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) throw new HttpError(404, 'No live event has that code.'); return c; };
const K = (c, part = '') => `live:${c}${part && `:${part}`}`;
const map = (r) => Object.fromEntries(Object.entries(store.asObject(r)).map(([k, v]) => [k, JSON.parse(v)]));
const cleanName = (v) => str(v, 60, 'Name', { required: true }).replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);

function cleanQuestion(q, kind) {
  const secs = Math.max(5, Math.min(300, Math.round(Number(q?.secs) || 30)));
  // Questions from the problem bank are made here from their number. Their text
  // is shown as markup, so it must never come from someone's browser.
  if (q?.t) {
    let p;
    try { p = makeBank(String(q.t).slice(0, 60), Math.abs(Number(q.seed) | 0), [1, 2, 3].includes(q.d) ? q.d : 1); } catch { throw new HttpError(400, 'That topic was not found.'); }
    return { q: p.q, bank: true, secs, choices: p.choices, right: p.choices.indexOf(p.key), why: null };
  }
  const text = str(q?.q, 600, 'A question', { required: true });
  if (Array.isArray(q.choices) && q.choices.length) {
    const choices = q.choices.slice(0, 6).map((c) => str(c, 200, 'A choice', { required: true })), right = Number(q.right);
    if (choices.length < 2) throw new HttpError(400, 'A question needs at least two choices.');
    if (kind !== 'poll' && !(Number.isInteger(right) && right >= 0 && right < choices.length)) throw new HttpError(400, 'Mark the right choice.');
    return { q: text, bank: false, secs, choices, right: kind === 'poll' ? -1 : right, why: cleanWhy(q.why) };
  }
  if (kind === 'poll') throw new HttpError(400, 'A poll needs choices.');
  return {
    q: text, bank: false, secs, type: ['num', 'expr', 'set', 'text'].includes(q.type) ? q.type : '', answer: str(q.answer, 200, 'The answer', { required: true }), show: str(q.show, 300, 'The answer'),
    bugs: (Array.isArray(q.bugs) ? q.bugs : []).slice(0, 8).map((b) => ({ id: str(b?.id, 20, 'Mistake', { required: true }), title: str(b.title, 80, 'Mistake'), value: str(b.value, 100, 'Mistake', { required: true }), ...cleanWhy(b) }))
  };
}
const cleanWhy = (w) => (w ? { before: str(w.before, 200, 'Line'), after: str(w.after, 200, 'Line') } : null);

// Right, or which known mistake gives exactly this answer.
function judge(q, given) {
  if (q.choices) { const i = Number(given); return { ok: i === q.right, bug: -1 }; }
  if (grade(given, q.answer, q.type)) return { ok: true, bug: -1 };
  return { ok: false, bug: q.bugs.findIndex((b) => grade(given, b.value, q.type)) };
}
const points = (ok, ms, secs) => (ok ? Math.round(500 + 500 * Math.max(0, 1 - ms / (secs * 1000))) : 0);

async function load(c) {
  const g = await store.get(K(c));
  if (!g) throw new HttpError(404, 'No live event has that code. Check it with your teacher.');
  return g;
}
const save = (g) => store.cmd([['SET', K(g.code), JSON.stringify(g), 'EX', TTL]]);
const open = (g, now = Date.now()) => g.state === 'ask' && now <= g.ends;

// ── What a player's phone may see. Answers only once the round is over. ──
async function playerView(g, b) {
  const pid = String(b.pid || ''), now = Date.now(), base = { code: g.code, kind: g.kind, title: g.title, state: g.state, starts: g.started, n: g.qi, total: g.qs.length, now };
  if (!/^[\w-]{8,24}$/.test(pid)) return { ...base, me: null };
  const [me, given, score, teams, count] = await store.cmd([['HGET', K(g.code, 'p'), pid], ['HGET', K(g.code, `a:${g.qi}`), pid], ['HGET', K(g.code, 's'), pid], ['HGETALL', K(g.code, 't')], ['HLEN', K(g.code, 'p')]]);
  const p = me && JSON.parse(me);
  if (!p || p.key !== hash(b.key)) return { ...base, me: null };
  const out = { ...base, players: count, me: { name: p.name, team: p.team, score: Number(score || 0) }, teams: g.kind === 'tug' ? store.asObject(teams) : undefined };
  const q = g.qs[g.qi], a = given && JSON.parse(given);
  if (q && ['ask', 'show'].includes(g.state)) {
    out.q = { q: q.q, bank: q.bank, choices: q.choices, secs: q.secs, ends: g.ends };
    if (a) out.mine = { v: a.v };
    if (g.state === 'show') {
      out.answer = q.choices ? { right: q.right } : { show: q.show || q.answer };
      if (a) out.mine = { v: a.v, ok: a.ok, pts: a.pts };
      const why = a && !a.ok && g.sent && (a.bug >= 0 ? q.bugs?.[a.bug] : q.choices ? q.why : null);
      if (why?.after) out.why = { before: why.before, after: why.after };
    }
  }
  if (g.state === 'end') { const all = Object.values(store.asObject(await store.one('HGETALL', K(g.code, 's')))).map(Number); out.place = 1 + all.filter((s) => s > Number(score || 0)).length; }
  return out;
}

// ── What the teacher's screen sees. ──
async function hostView(g) {
  const now = Date.now(), [p, s, t, a] = await store.cmd([['HGETALL', K(g.code, 'p')], ['HGETALL', K(g.code, 's')], ['HGETALL', K(g.code, 't')], ['HGETALL', K(g.code, `a:${g.qi}`)]]);
  const people = map(p), scores = store.asObject(s), answers = Object.entries(map(a)).filter(([, x]) => x.at <= now);
  const out = {
    ...g, owner: undefined, host: true, now, teams: store.asObject(t),
    players: Object.entries(people).map(([id, x]) => ({ id, name: x.name, team: x.team, bot: x.bot, score: Number(scores[id] || 0), in: false })),
    answers: answers.map(([id, x]) => ({ name: people[id]?.name || '', id, v: x.v, ok: x.ok, bug: x.bug, ms: x.ms, pts: x.pts, bot: people[id]?.bot }))
  };
  if (g.state === 'end') { // the lesson of the whole event
    const all = await store.cmd(g.qs.map((_, i) => ['HGETALL', K(g.code, `a:${i}`)]));
    const tally = {};
    out.rounds = all.map((r, i) => { const list = Object.values(map(r)); list.forEach((x) => { const b = g.qs[i].bugs?.[x.bug]; if (b) { const m = tally[b.id] ||= { id: b.id, title: b.title, n: 0, before: b.before, after: b.after }; m.n++; } }); return { q: g.qs[i].q, bank: g.qs[i].bank, n: list.length, ok: list.filter((x) => x.ok).length }; });
    out.mistakes = Object.values(tally).sort((x, y) => y.n - x.n);
  }
  return out;
}

const BOTS = ['Ada', 'Blaise', 'Carl', 'Emmy', 'Euler', 'Grace', 'Hypatia', 'Isaac', 'Katherine', 'Leibniz', 'Maryam', 'Ramanujan', 'Sofia', 'Terence', 'Alan', 'Dorothy'];
// Practice players answer over a few seconds, some of them with real mistakes.
function botAnswers(g, people) {
  const q = g.qs[g.qi];
  return Object.entries(people).filter(([, p]) => p.bot).map(([id]) => {
    const r = Math.random(), ms = Math.round((0.12 + Math.random() * 0.45) * q.secs * 1000);
    let v;
    if (q.choices) v = String(q.right >= 0 && r < 0.55 ? q.right : crypto.randomInt(q.choices.length));
    else v = r < 0.45 || !q.bugs.length ? q.answer : q.bugs[r < 0.8 ? 0 : crypto.randomInt(q.bugs.length)].value;
    const j = judge(q, v);
    return [id, { v, ms, at: g.started + ms, ...j, pts: g.kind === 'poll' ? 0 : points(j.ok, ms, q.secs) }];
  });
}

async function create(ctx) {
  const { user, body: b } = ctx;
  if (user?.role !== 'teacher') throw new HttpError(403, 'Sign in as a teacher to host a live event.');
  await limit('liveHost', { uid: user.uid });
  const kind = KINDS.includes(b.kind) ? b.kind : 'map';
  if (!Array.isArray(b.qs) || !b.qs.length || b.qs.length > 20) throw new HttpError(400, 'Add between 1 and 20 questions.');
  let cls = null;
  if (b.class) { cls = await store.get(`class:${String(b.class).slice(0, 40)}`); if (!cls || cls.owner !== user.uid) throw new HttpError(404, 'That class was not found.'); }
  const g = { kind, title: str(b.title, 80, 'Title').trim() || 'Live event', owner: user.uid, cls: cls?.id || '', state: 'lobby', qi: -1, started: 0, ends: 0, sent: false, qs: b.qs.map((q) => cleanQuestion(q, kind)), at: Date.now() };
  for (let i = 0; i < 6; i++) {
    g.code = code6();
    if (await store.one('SET', K(g.code), JSON.stringify(g), 'NX', 'EX', TTL)) {
      if (cls) await store.one('SET', `livein:${cls.id}`, JSON.stringify(g.code), 'EX', TTL);
      return hostView(g);
    }
  }
  throw new HttpError(500, 'Could not make a code. Try again.');
}

async function join(ctx) {
  const { body: b, user } = ctx, g = await load(readCode(b.code)), name = cleanName(b.name || user?.name);
  if (!name) throw new HttpError(400, 'Type a name to play with.');
  if (g.state === 'end') throw new HttpError(409, 'This event has ended.');
  const people = map(await store.one('HGETALL', K(g.code, 'p'))), n = Object.keys(people).length;
  if (n >= MAX_PLAYERS) throw new HttpError(409, 'This event is full.');
  const taken = new Set(Object.values(people).map((p) => p.name.toLowerCase()));
  let shown = name;
  for (let i = 2; taken.has(shown.toLowerCase()); i++) shown = `${name} ${i}`;
  const pid = crypto.randomBytes(9).toString('base64url'), key = crypto.randomBytes(16).toString('base64url');
  const sides = Object.values(people).reduce((s, p) => { s[p.team]++; return s; }, { A: 0, B: 0 }), team = sides.A <= sides.B ? 'A' : 'B';
  await store.cmd([['HSET', K(g.code, 'p'), pid, JSON.stringify({ name: shown, team, key: hash(key) })], ['EXPIRE', K(g.code, 'p'), TTL]]);
  return { pid, key, ...(await playerView(g, { pid, key })) };
}

async function answer(ctx) {
  const { body: b } = ctx, g = await load(readCode(b.code)), now = Date.now(), pid = String(b.pid || '');
  const p = JSON.parse((await store.one('HGET', K(g.code, 'p'), pid)) || 'null');
  if (!p || p.key !== hash(b.key)) throw new HttpError(403, 'Join the event again.');
  if (g.state !== 'ask' || Number(b.n) !== g.qi || now > g.ends + GRACE) throw new HttpError(409, "Time's up for that question.");
  const q = g.qs[g.qi], v = str(b.v, 100, 'Answer', { required: true }).trim();
  if (!v || (q.choices && !(Number.isInteger(Number(v)) && q.choices[Number(v)] !== undefined))) throw new HttpError(400, 'Pick an answer.');
  const ms = Math.max(0, now - g.started), j = judge(q, v), pts = g.kind === 'poll' ? 0 : points(j.ok, ms, q.secs), at = K(g.code, `a:${g.qi}`);
  if (!await store.one('HSETNX', at, pid, JSON.stringify({ v, ms, at: now, ...j, pts }))) throw new HttpError(409, 'You already answered.');
  await store.cmd([['EXPIRE', at, TTL], ...(pts ? [['HINCRBY', K(g.code, 's'), pid, pts], ['EXPIRE', K(g.code, 's'), TTL]] : []), ...(j.ok ? [['HINCRBY', K(g.code, 't'), p.team, 1], ['EXPIRE', K(g.code, 't'), TTL]] : [])]);
  return { ok: true };
}

async function host(ctx) {
  const { body: b, user } = ctx, g = await load(readCode(b.code));
  if (!user || g.owner !== user.uid) throw new HttpError(403, 'Only the host can do that.');
  if (b.do === 'next') {
    if (g.state === 'ask' && open(g)) throw new HttpError(409, 'Finish this question first.');
    if (g.qi + 1 >= g.qs.length) g.state = 'end';
    else {
      const now = Date.now();
      Object.assign(g, { state: 'ask', qi: g.qi + 1, sent: false, started: now + 3000 }); // three seconds to get ready
      g.ends = g.started + g.qs[g.qi].secs * 1000;
      const list = botAnswers(g, map(await store.one('HGETALL', K(g.code, 'p'))));
      if (list.length) {
        const people = map(await store.one('HGETALL', K(g.code, 'p')));
        await store.cmd([['HSET', K(g.code, `a:${g.qi}`), ...list.flatMap(([id, a]) => [id, JSON.stringify(a)])], ['EXPIRE', K(g.code, `a:${g.qi}`), TTL], ...list.filter(([, a]) => a.ok).flatMap(([id, a]) => [['HINCRBY', K(g.code, 't'), people[id].team, 1], ...(a.pts ? [['HINCRBY', K(g.code, 's'), id, a.pts]] : [])]), ['EXPIRE', K(g.code, 's'), TTL], ['EXPIRE', K(g.code, 't'), TTL]]);
      }
    }
  } else if (b.do === 'show') { if (g.state !== 'ask') throw new HttpError(409, 'No question is open.'); g.state = 'show'; g.ends = Math.min(g.ends, Date.now()); } else if (b.do === 'send') { if (g.state !== 'show') throw new HttpError(409, 'Show the answers first.'); g.sent = true; } else if (b.do === 'end') g.state = 'end';
  else if (b.do === 'add') {
    if (g.state !== 'show' && g.state !== 'lobby') throw new HttpError(409, 'Finish this question first.');
    if (g.qs.length >= 20) throw new HttpError(409, 'An event can have up to 20 questions.');
    g.qs.push(cleanQuestion(b.question, g.kind));
  } else if (b.do === 'kick') await store.cmd([['HDEL', K(g.code, 'p'), String(b.id || '')], ['HDEL', K(g.code, 's'), String(b.id || '')]]);
  else if (b.do === 'bots') {
    if (g.state !== 'lobby') throw new HttpError(409, 'Add practice players before you start.');
    const people = map(await store.one('HGETALL', K(g.code, 'p'))), have = Object.values(people).filter((p) => p.bot).length, add = BOTS.slice(have, have + 12);
    if (add.length) await store.cmd([['HSET', K(g.code, 'p'), ...add.flatMap((name, i) => [crypto.randomBytes(9).toString('base64url'), JSON.stringify({ name, bot: true, team: (have + i) % 2 ? 'B' : 'A', key: '-' })])], ['EXPIRE', K(g.code, 'p'), TTL]]);
  } else if (b.do !== 'look') throw new HttpError(400, 'Unknown action.');
  if (!['look', 'kick', 'bots'].includes(b.do)) await save(g);
  if (g.state === 'end' && g.cls) await store.one('DEL', `livein:${g.cls}`);
  return hostView(g);
}

// Events running now in the classes a signed-in student has joined.
async function mine(ctx) {
  if (!ctx.user) return { live: [] };
  const ids = await store.one('SMEMBERS', `${ctx.user.role === 'teacher' ? 'teach' : 'joined'}:${ctx.user.uid}`);
  const codes = (await store.mget(ids.map((id) => `livein:${id}`))).filter(Boolean);
  return { live: (await store.mget(codes.map((c) => K(c)))).filter((g) => g && g.state !== 'end').map((g) => ({ code: g.code, title: g.title, kind: g.kind })) };
}

export async function live(ctx) {
  const run = { create, join, answer, host, mine, look: async () => playerView(await load(readCode(ctx.body.code)), ctx.body) }[ctx.body.action];
  if (!run || !Object.hasOwn({ create, join, answer, host, mine, look: 1 }, ctx.body.action)) throw new HttpError(400, 'Unknown action.');
  return run(ctx);
}
