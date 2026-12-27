// Helpers for the AP Statistics generators: summary numbers, the normal curve,
// rounding-aware answers and sentence answers.
import { P, mc, num } from './kit.js';

export const rd = (x, dp = 2) => { const k = 10 ** dp, v = Math.round((x + Math.sign(x) * 1e-9) * k) / k; return v === 0 ? 0 : v; };
export const sum = (a) => a.reduce((s, x) => s + x, 0);
export const mean = (a) => sum(a) / a.length;
export const asc = (a) => [...a].sort((x, y) => x - y);
export const med = (a) => { const s = asc(a), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// Quartiles as medians of the halves, leaving out the middle value.
export const quart = (a) => { const s = asc(a), m = s.length >> 1; return [med(s.slice(0, m)), med(s), med(s.slice(s.length % 2 ? m + 1 : m))]; };
export const sdev = (a) => Math.sqrt(sum(a.map((x) => (x - mean(a)) ** 2)) / (a.length - 1));

// Area to the left of z under the standard normal curve.
export function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}
export const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };
export const binom = (n, k, p) => choose(n, k) * p ** k * (1 - p) ** (n - k);

// A sentence as an answer choice. Plain words, optionally with $math$.
export const say = (s) => `\\text{${s}}`;

// Numeric answer rounded to dp places; accepts answers off by one in the last place.
export function nq(r, { d, q, v, dp = 2, wrong = [], steps, hint = '', lo = -Infinity, hi = Infinity }) {
  v = rd(v, dp);
  const unit = 10 ** -dp, f = (x) => num(x, dp);
  const ok = (w) => Number.isFinite(w) && w >= lo && w <= hi && Math.abs(w - v) > 1.6 * unit;
  const step = dp ? Math.max(3 * unit, Math.abs(v) * 0.13) : Math.max(1, Math.round(Math.abs(v) * 0.1));
  return P({ d, q, a: f(v), ans: { type: 'num', value: v, ...(dp ? { atol: 1.01 * unit } : {}) }, steps, hint,
    choices: mc(r, f(v), wrong.map((w) => rd(w, dp)).filter(ok).map(f), (k) => { const w = rd(v + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step, dp); return ok(w) ? f(w) : null; }) });
}
// Sentence answer: one right, at least three wrong.
export function tq(r, { d, q, a, wrong, steps, hint = '' }) {
  return P({ d, q, a: say(a), ans: { type: 'choice' }, choices: mc(r, say(a), r.shuffle(wrong).map(say)), steps, hint });
}
// Pick a scenario whose answer is one of a fixed list. items: [[scenario, answer, why], ...]
export function sortQ(r, { d, ask, cats, items, hint }) {
  const [s, a, why] = r.pick(items);
  return tq(r, { d, q: `${s} ${ask}`, a, wrong: cats.filter((c) => c !== a), steps: [why, `So the answer is <b>${a}</b>.`], hint });
}

// Settings for word problems.
export const PROPS = [
  ['students at a large high school', 'own a pet', 'own a pet'], ['adults in a city', 'exercise every day', 'exercise daily'], ['voters in a state', 'support a new law', 'support the law'],
  ['customers of an online store', 'leave a review', 'leave reviews'], ['teens in a county', 'have a part-time job', 'have a job'], ['commuters in a city', 'take the bus', 'take the bus'],
  ['households in a region', 'recycle every week', 'recycle'], ['drivers in a state', 'own an electric car', 'drive electric']
];
export const MEANS = [
  ['the nightly sleep of students at a large school', 'hours', [6, 9], [1, 2]], ['the battery life of a phone model', 'hours', [14, 24], [2, 4]], ['the commute time of workers in a city', 'minutes', [22, 48], [6, 14]],
  ['the weight of apples from an orchard', 'grams', [140, 210], [12, 30]], ['the wait time at a clinic', 'minutes', [15, 40], [5, 12]], ['the length of songs on a music service', 'seconds', [180, 240], [25, 45]],
  ['the height of plants in a greenhouse', 'centimeters', [30, 70], [5, 12]], ['the daily screen time of teens in a county', 'minutes', [200, 380], [40, 80]]
];
export const Z95 = 1.96, ZS = { 90: 1.645, 95: 1.96, 99: 2.576 };
export const two = (rows) => `$$\\begin{array}{l|${'c'.repeat(rows[0].length - 1)}} ${rows.map((row, i) => row.map((c, j) => (typeof c === 'string' ? `\\text{${c}}` : c)).join(' & ') + (i ? '' : ' \\\\ \\hline')).join(' \\\\ ').replace('\\hline \\\\', '\\hline')} \\end{array}$$`;

// ── t and chi-square curves ─────────────────────────────────────────────
export function lgamma(x) {
  let s = 1.000000000190015;
  [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953].forEach((c, i) => { s += c / (x + 1 + i); });
  const t = x + 5.5;
  return (x + 0.5) * Math.log(t) - t + Math.log((2.5066282746310005 * s) / x);
}
export const tpdf = (t, df) => Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2)) / Math.sqrt(df * Math.PI) * (1 + (t * t) / df) ** (-(df + 1) / 2);
// Area to the right of t (t ≥ 0) under the t curve, by Simpson's rule.
export function tTail(t, df) {
  if (t < 0) return 1 - tTail(-t, df);
  const N = 200, w = t / N;
  let s = tpdf(0, df) + tpdf(t, df);
  for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * tpdf(i * w, df);
  return Math.max(0, 0.5 - (s * w) / 3);
}
export function tStar(conf, df) {
  let lo = 0, hi = 80; const tail = (1 - conf / 100) / 2;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tTail(m, df) > tail) lo = m; else hi = m; }
  return rd((lo + hi) / 2, 3);
}
export const chiPdf = (x, k) => (x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.LN2 - lgamma(k / 2)));
// Area to the right of x under the chi-square curve with k degrees of freedom.
export function chiTail(x, k) {
  let term = 2 / k, s = term;
  for (let i = 1; i < 300; i++) { term *= x / (k + 2 * i); s += term; if (term < 1e-12) break; }
  return Math.max(0, 1 - Math.exp((k / 2) * Math.log(x / 2) - x / 2 - lgamma(k / 2)) * s);
}
// Interval answer, center ± m, with other plausible margins as wrong choices.
export function ivl(r, { d, q, c, m, dp = 3, wrong = [], steps, hint }) {
  const f = (k, mid = c) => `(${num(rd(mid - k, dp), dp)},\\ ${num(rd(mid + k, dp), dp)})`;
  return P({ d, q, a: f(m), ans: { type: 'choice' }, steps, hint, choices: mc(r, f(m), wrong.filter((w) => w > 0 && Math.abs(w - m) > 2 * 10 ** -dp).map((w) => f(w)), (k) => f(m * (1 + 0.35 * k))) });
}
export const pText = (p) => (p < 0.0001 ? 'less than $0.0001$' : `about $${rd(p, 4)}$`);
export const reject = (p, a) => p <= a;
