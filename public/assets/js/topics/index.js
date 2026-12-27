// Topic registry. Each course file defines its core topics; more/<course>.js
// adds the rest of the full-year course, and syllabus.js sets the unit order.
// Every topic has a seeded generator, so the practice bank, the course and
// tests all draw from the same verified problems.
import { rng, hashStr } from './kit.js';
import alg1 from './alg1.js';
import geo from './geo.js';
import alg2 from './alg2.js';
import precalc from './precalc.js';
import calcab from './calcab.js';
import calcbc from './calcbc.js';
import stats from './stats.js';
import { SYLLABUS } from './syllabus.js';
import { TIPS } from './tips.js';
import alg1More from './more/alg1.js';
import geoMore from './more/geo.js';
import alg2More from './more/alg2.js';
import precalcMore from './more/precalc.js';
import calcabMore from './more/calcab.js';
import calcbcMore from './more/calcbc.js';
import statsMore from './more/stats.js';

export const COURSES = [alg1, geo, alg2, precalc, calcab, calcbc, stats];
const MORE = { alg1: alg1More, geo: geoMore, alg2: alg2More, precalc: precalcMore, calcab: calcabMore, calcbc: calcbcMore, stats: statsMore };

// Rebuild each course's units from the syllabus.
for (const c of COURSES) {
  const plan = SYLLABUS[c.id];
  if (!plan) continue;
  const pool = new Map([...c.units.flatMap((u) => u.topics), ...(MORE[c.id] || [])].map((t) => [t.id.split('.')[1], t]));
  const used = new Set();
  c.units = plan.map(([title, ids]) => ({ title, topics: ids.map((id) => {
    const t = pool.get(id);
    if (!t) throw new Error(`Syllabus: unknown topic ${c.id}.${id}`);
    if (used.has(id)) throw new Error(`Syllabus: ${c.id}.${id} listed twice`);
    used.add(id);
    if (!t.tip && TIPS[t.id]) t.tip = TIPS[t.id];
    return t;
  }) }));
  const missing = [...pool.keys()].filter((id) => !used.has(id));
  if (missing.length) throw new Error(`Syllabus: ${c.id} topics not placed: ${missing.join(', ')}`);
}
export const TOPICS = [];
COURSES.forEach((c) => c.units.forEach((u, ui) => u.topics.forEach((t, ti) => {
  t.course = c; t.unit = ui; t.index = TOPICS.filter((x) => x.course === c).length;
  TOPICS.push(t);
})));

export const courseById = (id) => COURSES.find((c) => c.id === id);
export const topicById = (id) => TOPICS.find((t) => t.id === id);
export const topicsOf = (courseId) => TOPICS.filter((t) => t.course.id === courseId);

// Cleans up TeX that templates produce with arbitrary signed coefficients:
// "+ -3" → "- 3", "- -3" → "+ 3", "1x" → "x", "-1x" → "-x", "x^{1}" → "x",
// "(x - 0)" → "x".
export function tidy(s) {
  if (typeof s !== 'string') return s;
  return s
    .replace(/\(([a-z]) [+-] 0\)/g, '$1')
    .replace(/\+ -(?=[\d\\a-z(])/g, '- ')
    .replace(/- -(?=[\d\\a-z(])/g, '+ ')
    .replace(/(^|[^\d.\w}])1([a-z])(?![a-z])/g, '$1$2')
    .replace(/\^\{1\}/g, '');
}

// Generate one problem. Degenerate draws (gen returns null, or tidying makes two
// choices identical) retry with a new seed.
export function generate(topic, seed, d) {
  for (let k = 0; k < 500; k++) {
    const p = topic.gen(rng(hashStr(topic.id) ^ Math.imul(seed + k * 104729, 2654435761)), d);
    if (!p) continue;
    const choices = p.choices.map(tidy);
    const key = tidy(p.key);
    if (new Set(choices).size !== choices.length) continue;
    return { ...p, q: tidy(p.q), a: tidy(p.a), key, choices, steps: p.steps.map(tidy), hint: tidy(p.hint), topic: topic.id, seed, d };
  }
  throw new Error(`Generator failed: ${topic.id}`);
}

// The fixed prebuilt bank: 14 problems per topic (5 easy, 5 medium, 4 hard).
export const BANK_SIZE = 14;
export function bank(topic) {
  const out = [];
  for (let k = 0; k < BANK_SIZE; k++) out.push(generate(topic, 1000 + k, k < 5 ? 1 : k < 10 ? 2 : 3));
  return out;
}

// Fresh random problem (not in the bank).
export const fresh = (topic, d) => generate(topic, (Math.random() * 1e9) | 0, d);
