// End-to-end checks of accounts, progress, classes and decks against the real
// handlers, using a throwaway data file and test-mode sign-in tokens.
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import assert from 'assert/strict';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quotient-test-'));
Object.assign(process.env, { STORE: 'file', STORE_FILE: path.join(dir, 'db.json'), FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:1', FIREBASE_PROJECT_ID: 'demo-test', FIREBASE_API_KEY: 'k', AI_DAILY_LIMIT: '0' });
for (const k of ['VERCEL', 'NODE_ENV']) delete process.env[k];

const routes = {};
for (const f of fs.readdirSync(new URL('../api/', import.meta.url))) routes[`/api/${f.slice(0, -3)}`] = (await import(`../api/${f}`)).default;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  req.query = Object.fromEntries(u.searchParams);
  routes[u.pathname](req, res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const token = (sub, extra = {}) => `${b64({ alg: 'none' })}.${b64({ iss: 'https://securetoken.google.com/demo-test', aud: 'demo-test', sub, auth_time: now(), iat: now(), exp: now() + 3600, email: `${sub}@school.test`, email_verified: true, name: sub, firebase: { sign_in_provider: 'google.com' }, ...extra })}.`;

class Person {
  constructor() { this.jar = {}; }
  async call(method, url, body, headers = {}) {
    const res = await fetch(BASE + url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers }, body: body && (typeof body === 'string' ? body : JSON.stringify(body)) });
    this.set = res.headers.getSetCookie();
    for (const c of this.set) { const [kv] = c.split(';'); const i = kv.indexOf('='); if (/Max-Age=0/.test(c)) delete this.jar[kv.slice(0, i)]; else this.jar[kv.slice(0, i)] = kv.slice(i + 1); }
    return { status: res.status, data: await res.json(), headers: res.headers };
  }
  async join(sub, role, extra) {
    const r = await this.call('POST', '/api/auth', { action: 'login', idToken: token(sub, extra), remember: true });
    assert.equal(r.status, 200, r.data.error);
    if (role) { const s = await this.call('POST', '/api/account', { action: 'setup', role, name: `${sub} <b>Name</b>`, agree: true }); assert.equal(s.status, 200, s.data.error); }
    return this;
  }
}
let n = 0;
const test = async (name, fn) => { try { await fn(); n++; } catch (e) { console.log(`✗ ${name}\n${e.stack}`); process.exitCode = 1; } };

const ann = new Person(), bob = new Person(), tea = new Person(), eve = new Person(), guest = new Person();
let cls;

await test('guests are kept out', async () => {
  for (const [m, u, b] of [['GET', '/api/account'], ['GET', '/api/progress'], ['GET', '/api/classes'], ['POST', '/api/classes', { action: 'create', name: 'x' }], ['POST', '/api/progress', {}]]) assert.equal((await guest.call(m, u, b)).status, 401, `${m} ${u}`);
});
await test('bad tokens are refused', async () => {
  const tryIt = async (t) => (await guest.call('POST', '/api/auth', { action: 'login', idToken: t })).status;
  assert.equal(await tryIt('junk'), 401);
  assert.equal(await tryIt(token('x', { aud: 'other-project' })), 401);
  assert.equal(await tryIt(token('x', { exp: now() - 5 })), 401);
  assert.equal(await tryIt(token('x', { auth_time: now() - 7200 })), 401);
  assert.equal(await tryIt(token('../x')), 401);
  assert.equal(await tryIt(token('x', { firebase: { sign_in_provider: 'anonymous' } })), 403);
  assert.deepEqual(guest.jar, {});
});
await test('sign-in, setup and cookie flags', async () => {
  await ann.join('ann', 'student'); 
  await bob.join('bob', 'student'); await tea.join('tea', 'teacher'); await eve.join('eve', 'teacher');
  const u = (await ann.call('GET', '/api/auth')).data.user;
  assert.equal(u.name, 'ann bName/b'); assert.equal(u.role, 'student');
  await new Person().call('POST', '/api/auth', { action: 'login', idToken: token('cookie') });
  const p = new Person(); await p.call('POST', '/api/auth', { action: 'login', idToken: token('cookie') });
  const session = p.set.find((c) => c.startsWith('q_session')), hint = p.set.find((c) => c.startsWith('q_user'));
  assert.match(session, /HttpOnly/); assert.match(session, /SameSite=Lax/); assert.doesNotMatch(session, /Max-Age/); assert.doesNotMatch(hint, /HttpOnly/);
});
await test('a teacher with an unverified email is held back', async () => {
  const p = await new Person().join('newt', null, { email_verified: false, firebase: { sign_in_provider: 'password' } });
  assert.equal((await p.call('POST', '/api/account', { action: 'setup', role: 'teacher', name: 'Newt', agree: true })).status, 403);
  assert.equal((await p.call('POST', '/api/account', { action: 'setup', role: 'student', name: 'Newt', agree: false })).status, 400);
});
await test('proving an email ends sessions opened before', async () => {
  const squatter = await new Person().join('vic', 'student', { email_verified: false, firebase: { sign_in_provider: 'password' } });
  assert.ok((await squatter.call('GET', '/api/auth')).data.user);
  await new Person().join('vic');
  assert.equal((await squatter.call('GET', '/api/auth')).data.user, null);
});
await test('other sites cannot use a session', async () => {
  assert.equal((await ann.call('POST', '/api/account', { action: 'profile', name: 'Hacked' }, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await ann.call('POST', '/api/account', { action: 'profile', name: 'Hacked' }, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await ann.call('POST', '/api/account', '{"action":"profile","name":"Hacked"}', { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await ann.call('PATCH', '/api/account', {})).status, 405);
  assert.equal((await ann.call('POST', '/api/account', '{bad')).status, 400);
  assert.equal((await ann.call('POST', '/api/account', { action: 'profile', name: 'x'.repeat(30_000) })).status, 413);
});
await test('progress is saved once and only for real topics', async () => {
  const batch = { batch: 'batch-0001', secs: 300, events: [
    { k: 'a', t: 'alg1.slope', ok: true }, { k: 'a', t: 'alg1.slope', ok: false, sure: true }, { k: 'a', t: 'alg1.fake', ok: true }, { k: 'a', t: '__proto__', ok: true },
    { k: 'l', key: 'alg1.slope:3' }, { k: 'l', key: 'alg1:cp:0' }, { k: 'l', key: 'alg1:cp:99' }, { k: 'l', key: 'alg1.slope:9' },
    { k: 'r', t: 'alg1.slope', due: Date.now() + 3 * 864e5, gap: 3 },
    { k: 't', title: 'Unit 1', course: 'alg1', used: 600, at: Date.now(), pct: 100, marks: [['alg1.integers', 1], ['alg1.fractions', 0], ['nope', 1]] }, null] };
  assert.equal((await ann.call('POST', '/api/progress', batch)).status, 200);
  assert.equal((await ann.call('POST', '/api/progress', batch)).data.repeat, true);
  const p = (await ann.call('GET', '/api/progress')).data;
  assert.deepEqual(p.topics['alg1.slope'], [2, 1, 1]);
  assert.equal(p.attempts, 4); assert.equal(p.secs, 300); assert.equal(p.tests.length, 1); assert.equal(p.tests[0].pct, 50);
  assert.deepEqual(Object.keys(p.done).sort(), ['alg1.slope:3', 'alg1:cp:0']);
  assert.equal(p.reviews['alg1.slope'][1], 3);
  // The answer log the forecast reads: newest first, real times kept, odd ones pulled into range.
  assert(p.log.length >= 1 && p.log.every((e) => /^[\w.]+\|[01]\|\d{13}$/.test(e)), JSON.stringify(p.log));
  const t0 = Date.now() - 5 * 864e5;
  await ann.call('POST', '/api/progress', { batch: 'batch-log1', events: [{ k: 'a', t: 'geo.nope', ok: true, at: t0 }, ...Array.from({ length: 5 }, () => ({ k: 'l', key: 'nope' }))] });
  assert.equal((await ann.call('GET', '/api/progress')).data.log.length, p.log.length, 'unknown topics stay out of the log');
});
await test('classes: create, preview, join', async () => {
  assert.equal((await ann.call('POST', '/api/classes', { action: 'create', name: 'Nope' })).status, 403);
  cls = (await tea.call('POST', '/api/classes', { action: 'create', name: 'Period 2', course: 'alg1' })).data.class;
  assert.match(cls.code, /^[A-Z2-9]{7}$/);
  assert.equal((await ann.call('POST', '/api/classes', { action: 'join', code: 'AAAAAAA', confirm: true })).status, 404);
  assert.equal((await ann.call('POST', '/api/classes', { action: 'join', code: cls.code })).data.preview.name, 'Period 2');
  assert.equal((await tea.call('GET', `/api/classes?id=${cls.id}`)).data.students.length, 0, 'preview must not join');
  assert.equal((await ann.call('POST', '/api/classes', { action: 'join', code: `${cls.code.slice(0, 3)}-${cls.code.slice(3).toLowerCase()}`, confirm: true })).status, 200);
  assert.equal((await tea.call('POST', '/api/classes', { action: 'join', code: cls.code, confirm: true })).status, 403);
});
await test('the teacher sees the student', async () => {
  const { students } = (await tea.call('GET', `/api/classes?id=${cls.id}`)).data;
  assert.equal(students.length, 1);
  assert.equal(students[0].attempts, 4); assert.equal(students[0].testAvg, 50); assert.deepEqual(students[0].mastered, { alg1: 1 }); assert.equal(students[0].week[2], 300);
  const d = (await tea.call('GET', `/api/classes?id=${cls.id}&student=ann`)).data;
  assert.equal(d.progress.tests[0].title, 'Unit 1');
});
await test('nobody else can', async () => {
  for (const who of [ann, bob, eve]) {
    assert.equal((await who.call('GET', `/api/classes?id=${cls.id}`)).status, 404);
    assert.equal((await who.call('GET', `/api/classes?id=${cls.id}&student=ann`)).status, 404);
    for (const action of ['update', 'newCode', 'remove', 'delete']) assert.ok((await who.call('POST', '/api/classes', { action, id: cls.id, name: 'x', student: 'ann' })).status >= 403);
  }
  assert.equal((await tea.call('GET', `/api/classes?id=${cls.id}&student=bob`)).status, 404, 'not in this class');
  assert.equal((await tea.call('GET', `/api/classes?id=${cls.id}&student=__proto__`)).status, 404);
});
await test('new code, closed class, leaving', async () => {
  const next = (await tea.call('POST', '/api/classes', { action: 'newCode', id: cls.id })).data.class;
  assert.equal((await bob.call('POST', '/api/classes', { action: 'join', code: cls.code, confirm: true })).status, 404);
  await tea.call('POST', '/api/classes', { action: 'update', id: cls.id, name: 'P2', course: 'alg1', closed: true });
  assert.equal((await bob.call('POST', '/api/classes', { action: 'join', code: next.code, confirm: true })).status, 403);
  await ann.call('POST', '/api/classes', { action: 'leave', id: cls.id });
  assert.equal((await tea.call('GET', `/api/classes?id=${cls.id}&student=ann`)).status, 404, 'access ends on leaving');
});
await test('decks belong to accounts and never leak their owner', async () => {
  const deck = { title: 'T', cards: [{ front: 'a', back: 'b' }, { front: 'c', back: 'd' }] };
  const { id, editKey } = (await ann.call('POST', '/api/decks', deck)).data;
  const seen = (await guest.call('GET', `/api/decks?id=${id}`)).data;
  assert.equal(seen.own, false); assert.equal(seen.deck.owner, undefined); assert.equal(seen.deck.keyHash, undefined);
  assert.equal((await bob.call('PUT', `/api/decks?id=${id}`, deck)).status, 403);
  assert.equal((await ann.call('PUT', `/api/decks?id=${id}`, deck)).status, 200);
  assert.equal((await guest.call('PUT', `/api/decks?id=${id}`, { ...deck, editKey })).status, 200);
  assert.equal((await ann.call('GET', '/api/decks?mine=1')).data.decks.length, 1);
});
await test('AI switch-off works', async () => { assert.equal((await ann.call('POST', '/api/ai', { task: 'solve', question: '1+1' })).status, 503); });
await test('sign out everywhere', async () => {
  const other = await new Person().join('bob');
  await bob.call('POST', '/api/auth', { action: 'logoutAll' });
  assert.equal((await other.call('GET', '/api/account')).status, 401);
});
await test('deleting an account removes everything', async () => {
  await tea.call('POST', '/api/classes', { action: 'update', id: cls.id, name: 'P2', closed: false });
  const { code } = (await tea.call('GET', `/api/classes?id=${cls.id}`)).data.class;
  await ann.call('POST', '/api/classes', { action: 'join', code, confirm: true });
  assert.equal((await ann.call('GET', '/api/account?export=1')).data.decks.length, 1);
  assert.equal((await ann.call('DELETE', '/api/account', { idToken: token('ann', { auth_time: now() - 900 }) })).status, 401);
  assert.equal((await ann.call('DELETE', '/api/account', { idToken: token('bob') })).status, 403);
  const quiet = console.error; console.error = () => {}; // no emulator to delete from
  assert.equal((await ann.call('DELETE', '/api/account', { idToken: token('ann') })).status, 200);
  console.error = quiet;
  assert.equal((await tea.call('GET', `/api/classes?id=${cls.id}`)).data.students.length, 0);
  await new Promise((r) => setTimeout(r, 120));
  const db = JSON.parse(fs.readFileSync(process.env.STORE_FILE, 'utf8'));
  assert.deepEqual(Object.keys(db.v).filter((k) => k.endsWith(':ann') && !/^(sv|rl)/.test(k)), []);
});
// ── Assignments ──────────────────────────────────────────────────────────
const { topicById, generate } = await import('../public/assets/js/topics/index.js');
const HOUR = 3600e3, realNow = Date.now;
const later = (ms) => { Date.now = () => realNow() + ms; };
const post = (who, body) => who.call('POST', '/api/assignments', body);
const see = (who, q) => who.call('GET', `/api/assignments${q}`);
const bank = (t, seed, d = 1) => ({ src: 'bank', t, seed, d, pts: 2 });
const QS = [bank('alg1.slope', 7), { src: 'own', kind: 'typed', q: 'Half of 9?', answer: '4.5', pts: 1, why: 'Divide by 2: SECRETWHY' }, { src: 'own', kind: 'choice', q: 'Pick', choices: ['no', 'SECRETCHOICE'], correct: 1, pts: 1 }, { src: 'own', kind: 'written', q: 'Explain', answer: 'SECRETSAMPLE', pts: 4 }];
const p0 = generate(topicById('alg1.slope'), 7, 1), rightPick = String(p0.choices.indexOf(p0.key));
const cal = await new Person().join('cal', 'student'), dee = await new Person().join('dee', 'student');
let room, hw;

await test('invitations by email', async () => {
  room = (await tea.call('POST', '/api/classes', { action: 'create', name: 'Room 9', course: 'alg1' })).data.class;
  const r = (await tea.call('POST', '/api/classes', { action: 'invite', id: room.id, emails: ['CAL@school.test', 'dee@school.test', 'not an email', 'new@school.test'] })).data;
  assert.deepEqual([r.added, r.skipped], [3, ['not an email']]);
  assert.equal((await tea.call('GET', `/api/classes?id=${room.id}`)).data.students.length, 0, 'an invitation shares nothing by itself');
  assert.equal((await eve.call('POST', '/api/classes', { action: 'invite', id: room.id, emails: ['a@b.co'] })).status, 404);
  assert.equal((await bob.join('bob')).jar.q_session !== undefined, true);
  assert.equal((await bob.call('POST', '/api/classes', { action: 'join', invite: room.id, confirm: true })).status, 404, 'only the invited person');
  const fake = await new Person().join('fake', 'student', { email: 'new@school.test', email_verified: false, firebase: { sign_in_provider: 'password' } });
  assert.deepEqual((await fake.call('GET', '/api/account')).data.invites, [{ hidden: true }]);
  assert.equal((await fake.call('POST', '/api/classes', { action: 'join', invite: room.id, confirm: true })).status, 404, 'unproven email');
  assert.equal((await cal.call('GET', '/api/account')).data.invites[0].name, 'Room 9');
  for (const s of [cal, dee]) assert.equal((await s.call('POST', '/api/classes', { action: 'join', invite: room.id, confirm: true })).status, 200);
  const v = (await tea.call('GET', `/api/classes?id=${room.id}`)).data;
  assert.equal(v.students.length, 2); assert.deepEqual(v.invited, ['new@school.test']);
});
await test('only the class teacher can assign', async () => {
  const body = { action: 'assign', classes: [room.id], title: 'HW', qs: QS };
  assert.equal((await post(cal, body)).status, 403); assert.equal((await post(eve, body)).status, 404); assert.equal((await post(guest, body)).status, 401);
  for (const [k, v] of Object.entries({ title: '', qs: [], due: 5 })) assert.equal((await post(tea, { ...body, [k]: v })).status, 400, k);
  assert.equal((await post(tea, { ...body, qs: [bank('alg1.nope', 1)] })).status, 400);
  assert.equal((await post(tea, { ...body, qs: [{ src: 'own', kind: 'choice', q: 'x', choices: ['a', 'b'], correct: 5 }] })).status, 400);
  hw = (await post(tea, { ...body, kind: 'homework', due: Date.now() + 2 * HOUR, late: true, penalty: 50, show: 'answers', when: 'release', noai: true })).data.ids[0];
  assert.ok(hw);
});
await test('students never receive the key before it is released', async () => {
  const clean = (r) => { const t = JSON.stringify(r.data); assert.equal(r.status, 200, r.data.error); assert.doesNotMatch(t, /SECRETWHY|SECRETSAMPLE|"key"|"steps"|"ans"|"correct"|"answer"|"seed"/); return r.data; };
  assert.equal((await cal.call('GET', '/api/account')).data.work[0].title, 'HW');
  assert.equal(clean(await see(cal, `?id=${hw}`)).open, undefined, 'questions wait for the start');
  assert.equal((await see(bob, `?id=${hw}`)).status, 404, 'not in the class');
  await post(cal, { action: 'start', id: hw }); await post(cal, { action: 'start', id: hw });
  const o = clean(await see(cal, `?id=${hw}`)).open;
  assert.equal(o.qs.length, 4); assert.equal(o.n, 0);
  process.env.AI_DAILY_LIMIT = '5'; assert.match((await cal.call('POST', '/api/ai', { task: 'x' })).data.error, /paused/); process.env.AI_DAILY_LIMIT = '0';
  await post(cal, { action: 'save', id: hw, n: 0, given: ['', '4.5'] });
  assert.equal((await see(cal, `?id=${hw}`)).data.open.given[1], '4.5', 'saved work comes back');
  await post(cal, { action: 'submit', id: hw, n: 0, given: [rightPick, '9/2', '1', 'because'], away: 3 });
  const d = clean(await see(cal, `?id=${hw}`));
  assert.equal(d.review, undefined); assert.equal(d.a.score, null); assert.equal(d.canStart, false);
  assert.equal((await cal.call('GET', '/api/account')).data.work[0].score, null);
  assert.equal((await cal.call('GET', '/api/account')).data.progress.topics['alg1.slope'], undefined, 'progress must not hint at hidden marks');
  assert.equal((await post(cal, { action: 'start', id: hw })).status, 403, 'one try');
  assert.equal((await post(cal, { action: 'save', id: hw, n: 0, given: [] })).status, 409);
});
await test('grading, comments, late work and release', async () => {
  let t = (await see(tea, `?id=${hw}`)).data, c = t.students.find((s) => s.uid === 'cal');
  assert.deepEqual(c.tries[0].marks, [2, 1, 1, null]); assert.equal(c.line.s, 'review'); assert.equal(c.tries[0].away, 3);
  assert.equal((await post(eve, { action: 'grade', id: hw, student: 'cal', comment: 'x' })).status, 404);
  assert.equal((await post(cal, { action: 'grade', id: hw, student: 'cal', points: { '0.3': 4 } })).status, 403);
  await post(tea, { action: 'grade', id: hw, student: 'cal', points: { '0.3': 3 }, comment: 'Nice' });
  later(3 * HOUR);
  await post(dee, { action: 'start', id: hw }); await post(dee, { action: 'submit', id: hw, n: 0, given: [rightPick, '4', '1', ''] });
  const g = (await see(tea, `?class=${room.id}`)).data.scores;
  assert.deepEqual([g.cal[hw].p, g.cal[hw].m, g.cal[hw].s], [7, 8, 'done']);
  assert.deepEqual([g.dee[hw].p, g.dee[hw].l], [1.5, true], 'half credit when late');
  await post(tea, { action: 'fix', id: hw, i: 1, answer: '4 | 4.5' });
  assert.equal((await see(tea, `?class=${room.id}`)).data.scores.dee[hw].p, 2, 'a corrected key regrades everyone');
  await post(tea, { action: 'grade', id: hw, student: 'dee', due: realNow() + 9 * HOUR });
  assert.equal((await see(tea, `?class=${room.id}`)).data.scores.dee[hw].p, 4, 'an extension removes the penalty');
  await post(tea, { action: 'release', id: hw });
  const d = (await see(cal, `?id=${hw}`)).data;
  assert.equal(d.a.score.p, 7); assert.equal(d.comment, 'Nice'); assert.equal(d.review.qs[0].answer, p0.a); assert.equal(d.review.qs[2].right, 1);
  later(0);
});
await test('time limits are kept by the server', async () => {
  const id = (await post(tea, { action: 'assign', classes: [room.id], title: 'Quiz', kind: 'quiz', limit: 10, show: 'score', when: 'submit', shuffle: true, qs: [bank('alg1.slope', 7), bank('alg1.integers', 3)] })).data.ids[0];
  await post(tea, { action: 'grade', id, student: 'dee', time: 2 });
  for (const s of [cal, dee]) await post(s, { action: 'start', id });
  const [a, b] = [(await see(cal, `?id=${id}`)).data.open, (await see(dee, `?id=${id}`)).data.open];
  assert.equal(a.deadline - a.start, 6e5); assert.equal(b.deadline - b.start, 12e5, 'extra time');
  await post(cal, { action: 'save', id, n: 0, given: [rightPick] });
  later(11 * 60e3);
  assert.equal((await post(cal, { action: 'save', id, n: 0, given: [rightPick, '0'] })).status, 409);
  const g = (await see(tea, `?class=${room.id}`)).data.scores;
  assert.deepEqual([g.cal[id].p, g.cal[id].s, g.dee[id].s], [2, 'done', 'open'], 'handed in with what was saved');
  later(0);
});
await test('retakes, own numbers and no answers between tries', async () => {
  const base = { action: 'assign', classes: [room.id], title: 'P', tries: 2, show: 'answers', when: 'submit' };
  const same = (await post(tea, { ...base, qs: [bank('alg1.slope', 7)] })).data.ids[0], own = (await post(tea, { ...base, vary: true, qs: [bank('alg1.slope', 7, 2)] })).data.ids[0];
  await post(cal, { action: 'start', id: same }); await post(cal, { action: 'submit', id: same, n: 0, given: ['nope'] });
  let r = (await see(cal, `?id=${same}`)).data;
  assert.equal(r.visible, 'marks'); assert.equal(r.review.qs[0].answer, undefined);
  await post(cal, { action: 'start', id: same }); await post(cal, { action: 'submit', id: same, n: 1, given: [rightPick] });
  r = (await see(cal, `?id=${same}`)).data;
  assert.equal(r.visible, 'answers'); assert.equal(r.a.score.p, 2, 'best try counts');
  assert.deepEqual((await cal.call('GET', '/api/account')).data.progress.topics['alg1.slope'], [2, 1, 0]);
  for (const s of [cal, dee]) await post(s, { action: 'start', id: own });
  assert.notEqual((await see(cal, `?id=${own}`)).data.open.qs[0].q, (await see(dee, `?id=${own}`)).data.open.qs[0].q);
});
await test('drafts, chosen students, open dates, excused, learn goals', async () => {
  const mk = async (x) => (await post(tea, { action: 'assign', classes: [room.id], title: 'X', qs: [bank('alg1.slope', 7)], ...x })).data.ids[0];
  const draft = await mk({ draft: true }), only = await mk({ only: ['dee'] }), soon = await mk({ opens: Date.now() + HOUR }), learn = await mk({ kind: 'learn', topics: ['alg1.slope'] });
  assert.equal((await see(cal, `?id=${draft}`)).status, 404); assert.equal((await see(cal, `?id=${only}`)).status, 404);
  assert.equal((await post(cal, { action: 'start', id: soon })).status, 403);
  await post(tea, { action: 'grade', id: soon, student: 'cal', excused: true });
  await cal.call('POST', '/api/progress', { batch: 'batch-0009', events: [{ k: 'l', key: 'alg1.slope:0' }, { k: 'l', key: 'alg1.slope:1' }] });
  const work = (await cal.call('GET', '/api/account')).data.work, by = (id) => work.find((w) => w.id === id);
  assert.equal(by(draft), undefined); assert.equal(by(only), undefined); assert.equal(by(soon).status, 'excused'); assert.deepEqual([by(learn).score.p, by(learn).score.m], [2, 4]);
  assert.ok(!JSON.stringify((await dee.call('GET', '/api/account')).data.work).includes('"only"'));
});
await test('worksheet pages', async () => {
  const jpg = `/9j/${'A'.repeat(400)}`;
  assert.equal((await post(tea, { action: 'page', data: 'PHN2Zz4=' })).status, 400); assert.equal((await post(cal, { action: 'page', data: jpg })).status, 403);
  const pid = (await post(tea, { action: 'page', data: jpg })).data.id, body = { action: 'assign', classes: [room.id], title: 'W', pages: [pid], qs: [{ src: 'own', kind: 'typed', q: 'Question 1', answer: '5' }] };
  const cls2 = (await eve.call('POST', '/api/classes', { action: 'create', name: 'E' })).data.class;
  assert.equal((await post(eve, { ...body, classes: [cls2.id] })).status, 400, "another teacher's page");
  const id = (await post(tea, body)).data.ids[0];
  assert.deepEqual((await see(cal, `?id=${id}`)).data.a.pages, [], 'not before the start');
  await post(cal, { action: 'start', id });
  assert.deepEqual((await see(cal, `?id=${id}`)).data.a.pages, [pid]);
  assert.equal((await see(cal, `?id=${id}&page=${pid}`)).data.data, jpg); assert.equal((await see(bob, `?id=${id}&page=${pid}`)).status, 404); assert.equal((await see(cal, `?id=${hw}&page=${pid}`)).status, 404);
  assert.equal((await post(tea, { ...body, id, title: 'W2', qs: [{ src: 'own', kind: 'typed', q: 'Changed', answer: '6' }] })).status, 200);
  assert.equal((await see(tea, `?id=${id}`)).data.a.qs[0].q, 'Question 1', 'questions are fixed once someone has started');
  await post(tea, { action: 'remove', id });
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(fs.readFileSync(process.env.STORE_FILE, 'utf8').includes(pid), false, 'deleted with the assignment');
});
await test('assigned work is erased with the account and the class', async () => {
  assert.equal((await cal.call('GET', '/api/account?export=1')).data.assignments.length, 4);
  const quiet = console.error; console.error = () => {};
  assert.equal((await cal.call('DELETE', '/api/account', { idToken: token('cal') })).status, 200);
  console.error = quiet;
  const db = async () => { await new Promise((r) => setTimeout(r, 120)); return JSON.parse(fs.readFileSync(process.env.STORE_FILE, 'utf8')).v; };
  let v = await db();
  assert.deepEqual(Object.entries(v).filter(([k, x]) => /^(subs|grades|scores|ans|did|testing)/.test(k) && /\bcal\b/.test(k + Object.keys(Object(x)))).map(([k]) => k), []);
  await tea.call('POST', '/api/classes', { action: 'delete', id: room.id });
  v = await db();
  assert.deepEqual(Object.keys(v).filter((k) => /^(asg|subs|grades|scores|wpage|pageuse|invited)/.test(k) && (typeof v[k] !== 'object' || Object.keys(v[k]).length)), []);
});
await test('live events: join, answer, group by mistake, and keep secrets', async () => {
  const L = (who, action, b = {}) => who.call('POST', '/api/live', { action, ...b }), hostp = await new Person().join('hosty', 'teacher'), other = await new Person().join('nosy', 'teacher'), kid = await new Person().join('livekid', 'student');
  const q = { q: 'Expand $(x+3)^2$', type: 'expr', answer: 'x^2+6x+9', secs: 30, bugs: [{ id: 'square', title: 'Squared each part', value: 'x^2+9', before: '(x+3)^2', after: 'x^2+9' }] };
  const room = (await hostp.call('POST', '/api/classes', { action: 'create', name: 'Live room' })).data.class;
  await kid.call('POST', '/api/classes', { action: 'join', code: room.code, confirm: true });
  assert.equal((await L(guest, 'create', { kind: 'map', qs: [q] })).status, 403); assert.equal((await L(kid, 'create', { kind: 'map', qs: [q] })).status, 403);
  assert.equal((await L(other, 'create', { kind: 'map', class: room.id, qs: [q] })).status, 404, "another teacher's class");
  assert.equal((await L(hostp, 'create', { kind: 'race', qs: [{ q: 'x', choices: ['a', 'b'], right: 7 }] })).status, 400);
  const bank = (await L(hostp, 'create', { kind: 'race', qs: [{ t: 'alg1.multi-step', seed: 5, d: 1 }, { q: '<img src=x>', bank: true, answer: '1' }] })).data;
  assert.equal(bank.qs[0].bank, true); assert.equal(bank.qs[1].bank, false, 'typed text is never trusted as markup');
  const g = (await L(hostp, 'create', { kind: 'map', title: 'Map', class: room.id, qs: [q, q] })).data, code = g.code;
  assert.match(code, /^[A-Z2-9]{6}$/); assert.equal((await L(kid, 'mine')).data.live[0].code, code); assert.equal((await L(other, 'mine')).data.live.length, 0);
  const a = (await L(guest, 'join', { code: code.toLowerCase(), name: 'Zed <b>' })).data, b = (await L(guest, 'join', { code, name: 'zed b' })).data, c = (await L(guest, 'join', { code, name: 'Cy' })).data;
  assert.equal(a.me.name, 'Zed b'); assert.equal(b.me.name, 'zed b 2'); assert.notEqual(a.me.team, b.me.team);
  assert.equal((await L(guest, 'join', { code: 'ZZZZZZ', name: 'x' })).status, 404);
  assert.equal((await L(guest, 'host', { code, do: 'next' })).status, 403); assert.equal((await L(other, 'host', { code, do: 'look' })).status, 403);
  const A = { code, pid: a.pid, key: a.key }, B = { code, pid: b.pid, key: b.key }, C = { code, pid: c.pid, key: c.key };
  assert.equal((await L(guest, 'answer', { ...A, n: 0, v: '1' })).status, 409, 'nothing is open yet');
  await L(hostp, 'host', { code, do: 'next' });
  const seen = await L(guest, 'look', A);
  assert.equal(seen.data.state, 'ask'); assert.doesNotMatch(JSON.stringify(seen.data), /6x|bugs|square/, 'no answer or hints while the question is open');
  assert.equal((await L(guest, 'answer', { ...A, key: 'nope', n: 0, v: 'x^2+9' })).status, 403);
  assert.equal((await L(guest, 'answer', { ...A, n: 0, v: '9 + x^2' })).status, 200); assert.equal((await L(guest, 'answer', { ...A, n: 0, v: 'x^2+6x+9' })).status, 409, 'one answer each');
  await L(guest, 'answer', { ...B, n: 0, v: '(x+3)(x+3)' }); await L(guest, 'answer', { ...C, n: 0, v: '12' });
  assert.equal((await L(hostp, 'host', { code, do: 'next' })).status, 409);
  const s = (await L(hostp, 'host', { code, do: 'show' })).data, of = (n) => s.answers.find((x) => x.name === n);
  assert.equal(of('Zed b').bug, 0); assert.equal(of('Zed b').ok, false); assert.equal(of('zed b 2').ok, true); assert.ok(of('zed b 2').pts >= 500); assert.equal(of('Cy').bug, -1); assert.doesNotMatch(JSON.stringify(s), /"key"|owner/);
  assert.equal((await L(guest, 'answer', { ...C, n: 0, v: '1' })).status, 409);
  assert.equal((await L(guest, 'look', A)).data.why, undefined, 'pictures wait for the teacher');
  await L(hostp, 'host', { code, do: 'send' });
  assert.deepEqual((await L(guest, 'look', A)).data.why, { before: '(x+3)^2', after: 'x^2+9' }); assert.equal((await L(guest, 'look', B)).data.why, undefined);
  await L(hostp, 'host', { code, do: 'next' }); await L(hostp, 'host', { code, do: 'show' });
  const end = (await L(hostp, 'host', { code, do: 'next' })).data;
  assert.equal(end.state, 'end'); assert.equal(end.mistakes[0].id, 'square'); assert.equal(end.rounds[0].ok, 1); assert.equal((await L(guest, 'look', B)).data.place, 1);
  assert.equal((await L(kid, 'mine')).data.live.length, 0); assert.equal((await L(guest, 'join', { code, name: 'late' })).status, 409);
  const p = (await L(hostp, 'create', { kind: 'tug', qs: [q] })).data; const w = (await L(hostp, 'host', { code: p.code, do: 'bots' })).data; assert.equal(w.players.filter((x) => x.bot).length, 12);
});
await test('rate limits trip', async () => {
  let last; for (let i = 0; i < 45; i++) last = await tea.call('POST', '/api/account', { action: 'profile', name: 'Tea' });
  assert.equal(last.status, 429);
});
server.close();
fs.rmSync(dir, { recursive: true, force: true });
console.log(process.exitCode ? 'API checks failed' : `${n} API checks passed`);
process.exit();
