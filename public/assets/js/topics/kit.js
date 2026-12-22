// Toolkit for topic generators: seeded RNG, LaTeX formatting, and helpers
// that turn a correct answer + likely mistakes into multiple-choice options.

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const i = (lo, hi) => Math.floor(f() * (hi - lo + 1)) + lo;
  const r = {
    f, i,
    nz: (lo, hi) => { let v = 0; while (v === 0) v = i(lo, hi); return v; },
    pick: (arr) => arr[Math.floor(f() * arr.length)],
    sign: () => (f() < 0.5 ? -1 : 1),
    bool: (p = 0.5) => f() < p,
    shuffle: (arr) => { const a2 = [...arr]; for (let k = a2.length - 1; k > 0; k--) { const j = Math.floor(f() * (k + 1)); [a2[k], a2[j]] = [a2[j], a2[k]]; } return a2; },
    except: (lo, hi, bad) => { let v; do v = i(lo, hi); while (bad.includes(v)); return v; }
  };
  return r;
}

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

// Number → display string (ints exact, else up to 4 decimals trimmed).
export function num(x, dp = 4) {
  if (Number.isInteger(x)) return String(x);
  const s = x.toFixed(dp).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
}

// Simplified fraction as LaTeX. fr(6, -8) → "-\frac{3}{4}"
export function fr(n, d = 1) {
  if (d === 0) return '\\text{undefined}';
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d); n /= g; d /= g;
  if (d === 1) return String(n);
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}
// Plain form for typing: "-3/4"
export function frp(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d); n /= g; d /= g;
  return d === 1 ? String(n) : `${n}/${d}`;
}
export const reduce = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; };

// " + 5" / " - 5" for appending a constant after a term.
export const sgn = (n) => (n < 0 ? ` - ${Math.abs(n)}` : ` + ${n}`);
// Signed term: term(-1, 'x', true) → "-x"; term(3, 'x') → " + 3x"
export function term(c, v = '', first = false) {
  if (c === 0) return '';
  const abs = Math.abs(c);
  const body = v === '' ? String(abs) : (abs === 1 ? v : `${abs}${v}`);
  if (first) return (c < 0 ? '-' : '') + body;
  return c < 0 ? ` - ${body}` : ` + ${body}`;
}
// Polynomial from coefficients, highest degree first.
export function poly(coefs, v = 'x') {
  const deg = coefs.length - 1;
  let out = '';
  coefs.forEach((c, k) => {
    const p = deg - k;
    if (c === 0) return;
    const vv = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    out += term(c, vv, out === '');
  });
  return out || '0';
}
// Same, typed form ("3*x^2 - 2*x + 1") for math.js.
export function polyp(coefs, v = 'x') {
  const deg = coefs.length - 1;
  const parts = [];
  coefs.forEach((c, k) => {
    const p = deg - k;
    if (c === 0) return;
    const vv = p === 0 ? '' : p === 1 ? v : `${v}^${p}`;
    parts.push(`${c < 0 ? '-' : '+'}${p === 0 ? Math.abs(c) : (Math.abs(c) === 1 ? '' : Math.abs(c) + '*')}${vv}`);
  });
  if (!parts.length) return '0';
  return parts.join(' ').replace(/^\+/, '').trim();
}
export const lin = (a, b, v = 'x') => poly([a, b], v);
export const paren = (n) => (n < 0 ? `(${n})` : String(n));

// sqrt(n) = k*sqrt(m) with m square-free.
export function radical(n) {
  let k = 1, m = n;
  for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; k *= f; }
  return [k, m];
}
export function radTex(k, m) {
  if (m === 1) return String(k);
  if (k === 0) return '0';
  return `${k === 1 ? '' : k === -1 ? '-' : k}\\sqrt{${m}}`;
}
export function radp(k, m) { return m === 1 ? String(k) : `${k === 1 ? '' : k + '*'}sqrt(${m})`; }

// (p ± q√m)/d simplified, as LaTeX. Used for quadratic formula answers.
export function pmRadical(p, q, m, d) {
  if (d < 0) { p = -p; d = -d; }
  const g = gcd(gcd(p, q), d);
  p /= g; q /= g; d /= g;
  const r = radTex(q, m);
  const top = p === 0 ? `\\pm ${r}` : `${p} \\pm ${r}`;
  return d === 1 ? top : `\\frac{${top}}{${d}}`;
}

// Multiple choice: correct answer + distractor strings (TeX). Removes
// duplicates/blanks; fills with `extra()` until there are 4 options.
export function mc(r, correct, distractors, extra) {
  const seen = new Set([correct]);
  const out = [correct];
  for (const d of distractors) {
    if (d == null || d === '' || seen.has(d) || out.length >= 4) continue;
    seen.add(d); out.push(d);
  }
  let guard = 0;
  while (out.length < 4 && extra && guard++ < 60) {
    const d = extra(guard);
    if (d != null && !seen.has(d)) { seen.add(d); out.push(d); }
  }
  return r.shuffle(out);
}
// Numeric MC: distractor values are formatted with fmt and padded with ±k offsets.
export function mcNum(r, value, wrongValues, fmt = num) {
  return mc(r, fmt(value), wrongValues.filter((w) => Number.isFinite(w) && Math.abs(w - value) > 0.005 * Math.max(1, Math.abs(value))).map(fmt),
    (k) => fmt(value + r.pick([-1, 1]) * (Math.ceil(k / 2) + (Number.isInteger(value) ? 0 : 0.5))));
}

// Set-valued MC ("x = 2 or x = -3"): distractors that are the same set in a
// different order are dropped. fmt(values[]) → TeX.
export function mcSet(r, correct, wrongs, fmt, extra) {
  const key = (arr) => [...arr].map((v) => Math.round(v * 1e6) / 1e6).sort((a, b) => a - b).join('|');
  const seen = new Set([key(correct)]);
  const out = [fmt(correct)];
  const add = (w) => { if (!w || out.length >= 4 || w.some((v) => !Number.isFinite(v))) return; const k = key(w); if (seen.has(k)) return; seen.add(k); out.push(fmt(w)); };
  wrongs.forEach(add);
  for (let g = 1; out.length < 4 && extra && g < 60; g++) add(extra(g));
  return { a: out[0], choices: r.shuffle(out) };
}
// Format x as a multiple of π using denominators 1,2,3,4,6.
export function piMultiple(v) {
  const t = v / Math.PI;
  for (const d of [1, 2, 3, 4, 6, 12]) { const n = Math.round(t * d); if (Math.abs(n / d - t) < 1e-9) return radTexPi(n, d); }
  return num(v);
}

// Builds a problem. `input` is the canonical typed answer (used by tests);
// when omitted it's derived from `ans`.
export function P({ q, a, ans, choices, steps = [], hint = '', d = 1, input, figure }) {
  if (!ans) ans = { type: 'choice' };
  if (input == null) {
    if (ans.type === 'num' || ans.type === 'expr') input = typeof ans.value === 'number' ? num(ans.value, 6) : String(ans.value);
    else if (ans.type === 'set') input = (Array.isArray(ans.value) ? ans.value.map((v) => (typeof v === 'number' ? num(v, 6) : v)) : [ans.value]).join(', ');
    else if (ans.type === 'tuple') input = `(${ans.value.join(', ')})`;
    else if (ans.type === 'complex' || ans.type === 'text') input = String(ans.value);
  }
  // key = the choice string that is correct (choices may omit an "x = " prefix).
  const key = choices && (choices.includes(a) ? a : choices.find((c) => c === String(a).replace(/^\s*[a-z]\s*(?:=|\\approx)\s*/i, '')));
  return { q, a, ans, choices, key, steps, hint, d, input, figure };
}

// Pretty angle in radians: rad(1, 6) → "\frac{\pi}{6}", rad(5,6) → "\frac{5\pi}{6}"
export function radTexPi(n, d) {
  [n, d] = reduce(n, d);
  if (n === 0) return '0';
  const top = `${n === 1 ? '' : n === -1 ? '-' : n}\\pi`;
  return d === 1 ? top : (n < 0 ? `-\\frac{${top.slice(1)}}{${d}}` : `\\frac{${top}}{${d}}`);
}
export function radpPi(n, d) { [n, d] = reduce(n, d); return n === 0 ? '0' : `${n}*pi/${d}`; }

// ── Helpers for the full-year topic files ──────────────────────────────
// topicMaker('alg1')('id', 'Title', 'Summary', gen, 'Common mistake')
export const topicMaker = (prefix) => (id, title, summary, gen, tip = '') => ({ id: `${prefix}.${id}`, title, summary, gen, tip });

// Numeric answer with numeric distractors.
export function numQ(r, { d, q, v, wrong = [], steps, hint = '', fmt = num, input }) {
  return P({ d, q, a: fmt(v), ans: { type: 'num', value: v }, choices: mcNum(r, v, wrong, fmt), steps, hint, input });
}
// Fraction answer n/den (simplified) with fraction distractors [[n, d], ...].
export function fracQ(r, { d, q, n, den, wrong = [], steps, hint = '', prefix = '' }) {
  const [a, b] = reduce(n, den);
  const correct = fr(a, b);
  const wrongs = wrong.map(([x, y]) => (y === 0 ? null : fr(x, y))).filter((w) => w !== correct);
  return P({ d, q, a: prefix + correct, ans: { type: 'num', value: a / b }, input: frp(a, b), steps, hint,
    choices: mc(r, correct, wrongs, (j) => fr(a + (j % 2 ? j : -j), b)) });
}
// Multiple choice only (answers that aren't sensible to type).
export function choiceQ(r, { d, q, a, wrong = [], steps, hint = '', extra }) {
  return P({ d, q, a, ans: { type: 'choice' }, choices: mc(r, a, wrong, extra), steps, hint });
}
// Polynomial (or any expression) answer, checked by evaluation.
export function exprQ(r, { d, q, a, typed, wrong = [], steps, hint = '', vars, constant, extra }) {
  return P({ d, q, a, ans: { type: 'expr', value: typed, ...(vars ? { vars } : {}), ...(constant ? { constant } : {}) }, input: typed, choices: mc(r, a, wrong, extra), steps, hint });
}
// Ordered pair answer.
export const pt = (x, y) => `(${x}, ${y})`;
export function tupleQ(r, { d, q, v, wrong = [], steps, hint = '', fmt = num }) {
  const s = (t) => `(${t.map((x) => fmt(x)).join(', ')})`;
  const correct = s(v);
  return P({ d, q, a: correct, ans: { type: 'tuple', value: v }, input: `(${v.map((x) => num(x, 6)).join(', ')})`, steps, hint,
    choices: mc(r, correct, wrong.map(s), (j) => s(v.map((x, i) => x + (i === j % v.length ? (j % 3) + 1 : 0)))) });
}
// Set answer ("x = 2 or x = -3").
export function setQ(r, { d, q, wrong = [], steps, hint = "", fmt = num, v: vals }) {
  const show = (arr) => arr.length ? [...arr].sort((a, b) => a - b).map((x) => fmt(x)).join(',\\ ') : '\\text{no solution}';
  const { a, choices } = mcSet(r, vals, wrong, show, (g) => vals.map((x, i) => x + (i === 0 ? g : -g)));
  return P({ d, q, a, ans: { type: 'set', value: vals }, input: vals.map((x) => num(x, 6)).join(', '), choices, steps, hint });
}
export const sq = (n) => n * n;
export const pm = (n) => (n < 0 ? `- ${Math.abs(n)}` : `+ ${n}`); // " + 3" / " - 3" without leading space
