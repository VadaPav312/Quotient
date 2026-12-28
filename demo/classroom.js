// A pretend class for the teacher scenes, made through the app's own API.
// Only works on the npm run demo server, where sign-in accepts test tokens.
import { COURSES, generate } from '../public/assets/js/topics/index.js';

const STUDENTS = [['Maya Chen', 0.95], ['Jordan Ellis', 0.55], ['Priya Nair', 0.9], ['Leo Martins', 0.7], ['Ava Thompson', 1], ['Sam Okafor', 0.4], ['Nora Haddad', 0.8], ['Eli Park', 0.85]];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

export async function makeClass(base) {
  const take = Date.now().toString(36);
  const call = async (cookie, url, body) => {
    const r = await fetch(base + url, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), cookie }, body: body && JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(`${url} ${body?.action || ''}: ${d.error}`);
    return { d, set: r.headers.getSetCookie().map((c) => c.split(';')[0]) };
  };
  const person = async (name, role) => {
    const id = `${name.toLowerCase().replace(/[^a-z]+/g, '-')}-${take}`, now = Math.floor(Date.now() / 1000);
    const idToken = `${b64({ alg: 'none' })}.${b64({ iss: 'https://securetoken.google.com/demo-quotient', aud: 'demo-quotient', sub: id, auth_time: now, iat: now, exp: now + 3600, email: `${id}@school.test`, email_verified: true, name, firebase: { sign_in_provider: 'google.com' } })}.`;
    const a = await call('', '/api/auth', { action: 'login', idToken, remember: true });
    const b = await call(a.set.join('; '), '/api/account', { action: 'setup', role, name, agree: true });
    const jar = new Map([...a.set, ...b.set].map((c) => [c.slice(0, c.indexOf('=')), c]));
    return [...jar.values()].join('; ');
  };
  const teacher = await person('Ms. Rivera', 'teacher');
  const c = (await call(teacher, '/api/classes', { action: 'create', name: 'Period 3, Algebra 1', course: 'alg1' })).d.class;
  const kids = [];
  for (const [name, skill] of STUDENTS) {
    const cookie = await person(name, 'student');
    await call(cookie, '/api/classes', { action: 'join', code: c.code, confirm: true });
    kids.push({ cookie, skill });
  }
  const units = COURSES.find((x) => x.id === 'alg1').units;
  // Four weeks of made-up practice, so the forecast has something to read. Each
  // student is weaker in one unit than in the others.
  for (const [s, kid] of kids.entries()) {
    const weak = [1, 2, 0, 2, 1, 2, 1, 2][s], events = [];
    for (let day = 27; day >= 1; day--) for (let i = 0; i < 4; i++) {
      const r = (k) => { const x = Math.sin(s * 91.7 + day * 13.3 + i * 47.1 + k * 7.9) * 43758.5; return x - Math.floor(x); };
      const u = Math.floor(r(1) * 3), t = units[u].topics[Math.floor(r(2) * Math.min(4, units[u].topics.length - 1))].id;
      events.push({ k: 'a', t, ok: r(3) < (u === weak ? kid.skill * 0.45 : Math.min(0.97, kid.skill + 0.1)), at: Date.now() - day * 864e5 + i * 6e4 });
    }
    await call(kid.cookie, '/api/progress', { batch: `demo-${take}-${s}`, day: new Date().toISOString().slice(0, 10), events, secs: 1500 });
  }
  let review = '';
  for (const [k, [title, kind, unit]] of [['Integers homework', 'homework', 0], ['Equations practice', 'practice', 1], ['Unit 2 quiz', 'quiz', 1]].entries()) {
    // The same short questions on every take, so a retake looks the same.
    const qs = units[unit].topics.slice(0, 4).map((t) => { let seed = 1; while (generate(t, seed, 1).q.length > 60 && seed < 60) seed++; return { src: 'bank', t: t.id, seed, d: 1 }; });
    const id = (await call(teacher, '/api/assignments', { action: 'assign', classes: [c.id], title, kind, show: 'answers', when: 'submit', due: Date.now() + (k + 1) * 864e5, qs })).d.ids[0];
    const key = (await call(teacher, `/api/assignments?id=${id}`)).d.a.qs;
    for (const [s, kid] of kids.entries()) {
      if (k === 1 && s === 5) continue; // one student hasn't done it
      await call(kid.cookie, '/api/assignments', { action: 'start', id });
      const given = key.map((q, i) => { const right = q.p.choices.indexOf(q.p.key), ok = ((s * 37 + i * 53 + k * 29) % 100) / 100 < kid.skill - (i === 3 ? 0.35 : 0); return String(ok ? right : (right + 1) % q.p.choices.length); });
      await call(kid.cookie, '/api/assignments', { action: 'submit', id, n: 0, away: 0, given });
    }
    review = id;
  }
  return { teacher, student: kids[0].cookie, class: c.id, review };
}
