/* MathAssist — Test content for tests/precalc/u1..u10.html and tests/calc/u1..u10.html
 *
 * Each unit spec: { id, title, course, seeds, builders: [20 functions] }
 * Builders are ordered easy (q0–q5), moderate (q6–q13), hard (q14–q19).
 * Each builder (r) returns { q, a, d } — the answer is computed independently
 * of the question text.
 *
 * Answer-text conventions (must match MA_FMT.normalizeAnswer):
 *   - values alone ("6"), no "x =" prefix
 *   - fractions "3/4"; roots "sqrt(2)"; π as "pi"; e as plain "e"
 *   - decimals trimmed to ≤3 places
 *
 * Run:  node scripts/gen-tests.js
 */
'use strict';

const P = 'precalc';
const C = 'calc';

/* ───────────────── formatting helpers ───────────────── */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
function sgn(n) { return n >= 0 ? '+' + n : String(n); }
function sgnSp(n) { return n >= 0 ? ' + ' + n : ' - ' + Math.abs(n); }
function frac(a, b) {
  if (b < 0) { a = -a; b = -b; }
  const g = gcd(a, b); a /= g; b /= g;
  return b === 1 ? String(a) : a + '/' + b;
}
function fracTex(a, b) {
  if (b < 0) { a = -a; b = -b; }
  const g = gcd(a, b); a /= g; b /= g;
  return b === 1 ? String(a) : '\\frac{' + a + '}{' + b + '}';
}
function polyTex(coefs) {
  const deg = coefs.length - 1; let out = '';
  coefs.forEach((c, i) => {
    const p = deg - i;
    if (c === 0) return;
    const piece = p === 0 ? String(Math.abs(c))
      : (Math.abs(c) === 1 ? '' : Math.abs(c)) + 'x' + (p === 1 ? '' : '^{' + p + '}');
    out += out === '' ? (c < 0 ? '-' : '') + piece : (c < 0 ? '-' : '+') + piece;
  });
  return out || '0';
}
function dec(v, p) {
  p = p == null ? 3 : p;
  let s = (Math.round(v * 10 ** p) / 10 ** p).toFixed(p);
  s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return s === '-0' ? '0' : s;
}
function intAnswer(v) { return String(v); }
const D = 'easy', M = 'moderate', H = 'hard';

/* Pick 10 well-separated deterministic seeds derived from a base. */
function pickSeeds(count, base) {
  const set = new Set([base]);
  let s = base, guard = 0;
  while (set.size < count && guard < 100000) {
    guard++;
    s = (s * 48271) % 2147483647;
    const cand = 1 + (Math.abs(s) % 100000);
    let ok = true;
    for (const have of set) if (Math.abs(have - cand) < 60) { ok = false; break; }
    if (ok) set.add(cand);
  }
  return Array.from(set);
}
const SEED_BASES = [97811, 30323, 50021, 62207, 71009, 82009, 91009, 11003, 24007, 47011];

/* ══════════════════════════ PRECALCULUS ══════════════════════════ */
const PRECALC_UNITS = [];
function addUnit(u) { PRECALC_UNITS.push(u); }

/* ─────────────── PRECALC U1 — Functions & Their Graphs ─────────────── */
addUnit({
  id: 1, title: 'Functions & Their Graphs', course: P, seeds: pickSeeds(10, SEED_BASES[0]),
  builders: [
    r => { const a = r.int(1, 4), b = r.int(-5, 5), c = r.int(-6, 6), x = r.int(-3, 3);
      return { q: `Let $f(x) = ${polyTex([a, b, c])}$. Evaluate $f(${x})$.`, a: intAnswer(a*x*x + b*x + c), d: D }; },
    r => { const c = r.int(2, 9);
      return { q: `State the domain of $f(x) = \\sqrt{x ${sgn(-c)}}$.`, a: `x >= ${c}`, d: D }; },
    r => { const c = r.nz(-5, 5);
      return { q: `State the domain of $f(x) = \\dfrac{1}{x ${sgn(-c)}}$.`, a: `x != ${c}`, d: D }; },
    r => { const a = r.nz(2, 5), b = r.int(-6, 6), c = r.nz(2, 4), d = r.int(-5, 5);
      const inter = a * d + b;
      return { q: `Let $f(x) = ${a}x ${sgn(b)}$ and $g(x) = ${c}x ${sgn(d)}$. Compute $(f \\circ g)(x)$ in slope-intercept form — enter it like "6x+2" (or just the constant if it has no $x$-term).`, a: dec(a * c) + 'x' + (inter < 0 ? '-' + dec(-inter) : inter > 0 ? '+' + dec(inter) : ''), d: D }; },
    r => { const h = r.nz(-4, 4), k = r.nz(-4, 4);
      return { q: `The graph of $y = (x ${sgn(-h)})^2 ${sgn(-k)}$ comes from $y = x^2$. How many units did it shift HORIZONTALLY (answer: the number, direction not needed)?`, a: intAnswer(Math.abs(h)), d: D }; },
    r => { const n = r.pick([2, 4, 6, 3, 5, 7]);
      return { q: `Is $f(x) = x^{${n}}$ even, odd, or neither?`, a: (n % 2 === 0 ? 'even' : 'odd'), d: D }; },
    r => { const a = r.nz(2, 4), b = r.int(-5, 5), c = r.nz(2, 4), d = r.int(-5, 5), x = r.int(-4, 4);
      return { q: `Let $f(x) = ${a}x ${sgn(b)}$ and $g(x) = ${c}x ${sgn(d)}$. Compute $(f \\circ g)(${x})$.`, a: intAnswer(a * (c * x + d) + b), d: M }; },
    r => { const kind = r.int(0, 1);
      return { q: kind === 0 ? `Is $f(x) = x^3 + x$ even, odd, or neither?` : `Is $f(x) = x^2 + 2x$ even, odd, or neither?`, a: kind === 0 ? 'odd' : 'neither', d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 9);
      return { q: `Find the slope of the inverse of $f(x) = ${a}x ${sgn(b)}$ (enter just the slope, as a decimal).`, a: dec(1 / a), d: M }; },
    r => { const a = r.nz(2, 5), b = r.nz(-9, 9), inv = r.int(1, a);   // f(x)= (x-b)/a → choose x so result is an integer
      const x = a * inv + b;
      return { q: `If $f(x) = ${a}x ${sgn(b)}$, find $f^{-1}(${x})$.`, a: intAnswer(inv), d: M }; },
    r => { const h = r.nz(-5, 5), k = r.nz(-6, 6);
      return { q: `The vertex of $y = 2(x ${sgn(-h)})^2 ${sgn(-k)}$ is $(h, k)$. Find $h + k$.`, a: intAnswer(h + k), d: M }; },
    r => { const b = r.int(2, 9);
      return { q: `If $f$ is an even function and $f(2) = ${b}$, what is $f(-2)$?`, a: intAnswer(b), d: M }; },
    r => { const a = r.nz(2, 5), b = r.int(-8, 8), c = r.nz(2, 5), d = r.int(-8, 8);
      return { q: `If $f(x) = ${a}x ${sgn(b)}$ and $g(x) = ${c}x ${sgn(d)}$, the composition $(g \\circ f)(x)$ is linear. What is its slope?`, a: dec(a * c), d: M }; },
    r => { const a = r.nz(2, 4), b = r.int(-6, 6), c = r.nz(2, 4), d = r.int(-6, 6), x = r.int(-4, 4);
      return { q: `Let $f(x) = ${a}x ${sgn(b)}$ and $g(x) = ${c}x ${sgn(d)}$. Compute $(g \\circ f)(${x})$.`, a: intAnswer(c * (a * x + b) + d), d: M }; },
    r => { const a = r.nz(2, 5), b = r.int(-6, 6), x = r.int(-4, 4);
      const inner = a * x + b;
      return { q: `Let $f(x) = ${a}x ${sgn(b)}$ and $g(x) = x^2$. Compute $(g \\circ f)(${x})$.`, a: intAnswer(inner * inner), d: H }; },
    r => { const a = r.nz(2, 5), b = r.int(-6, 6), x = r.int(-3, 3);
      const inner = a * x + b;
      return { q: `Let $f(x) = ${a}x ${sgn(b)}$ and $g(x) = x^3$. Compute $(g \\circ f)(${x})$.`, a: intAnswer(inner ** 3), d: H }; },
    r => { const b = r.int(2, 6), c = r.int(2, 6);
      return { q: `Let $f(x) = x^2$ and $g(x) = \\sqrt{x ${sgn(-c)}}$. The composition $g(f(x)) = \\sqrt{x^2 ${sgn(-c)}}$ requires $x^2 \\ge ${c}$. Its domain endpoint is $|x| = \\sqrt{${c}}$. Simplify $\\sqrt{${c}}$ — if it isn't a perfect square, enter it as sqrt(N).`, a: (Number.isInteger(Math.sqrt(c)) ? intAnswer(Math.sqrt(c)) : 'sqrt(' + c + ')'), d: H }; },
    r => { const a = r.nz(2, 4), b = r.nz(2, 6), c = r.int(1, 3);
      return { q: `Chain + slope: for $f(x) = ${a}x^2$ and $g(x) = x ${sgn(-b)}$, the composition $(f \\circ g)(x) = ${a}(x ${sgn(-b)})^2$ has tangent slope $2${a}(x ${sgn(-b)})$ at any $x$. Compute the slope at $x = ${c}$.`, a: intAnswer(2 * a * (c - b)), d: H }; },
    r => { const b = r.int(2, 9);
      return { q: `A function $f$ has $f(3) = ${b}$. If $f$ is invertible, what is $f^{-1}(${b})$?`, a: '3', d: H }; },
    r => { const k = r.nz(2, 9);
      return { q: `If $f(x) = kx$ and $f(f(1)) = ${k * k}$, what is $k$?`, a: intAnswer(k), d: H }; },
  ],
});

/* ─────────────── PRECALC U2 — Polynomial & Rational Functions ─────────────── */
addUnit({
  id: 2, title: 'Polynomial & Rational Functions', course: P, seeds: pickSeeds(10, SEED_BASES[1]),
  builders: [
    r => { const c = r.pick([1, 2, -2]), p = r.pick([3, 4, 5]);
      const up = (c > 0) || (p % 2 === 0);
      return { q: `As $x \\to +\\infty$, does $f(x) = ${c}x^{${p}}$ go up or down?`, a: up ? 'up' : 'down', d: D }; },
    r => { const p = r.pick([2, 3, 4, 5, 6]), s = r.pick([1, -1]);
      return { q: `What is the degree of $f(x) = ${s < 0 ? '-' : ''}x^{${p}} + 3x - 1$?`, a: intAnswer(p), d: D }; },
    r => { const a = r.nz(2, 6), b = r.nz(1, 9);
      return { q: `For $f(x) = x^2 ${sgn(-(a + b))}x + ${a * b}$, one zero is $x = ${a}$. What is the other?`, a: intAnswer(b), d: D }; },
    r => { const c = r.nz(-6, 6);
      return { q: `Synthetic division of $x^3 - ${c * c * c}$ by $x - ${c}$ leaves what remainder?`, a: '0', d: D }; },
    r => { const d = r.int(1, 5) * 2;
      return { q: `What is the horizontal asymptote of $f(x) = \\dfrac{${d}}{x^2 + 1}$? Answer like "y = 2".`, a: 'y = 0', d: D }; },
    r => { const a = r.nz(2, 6);
      return { q: `Find the POSITIVE vertical asymptote of $f(x) = \\dfrac{x^2 - 4}{x^2 - ${a * a}}$. Answer "x = N". (If the top and bottom share a factor, it becomes a hole instead — check!)`, a: a === 2 ? 'none' : 'x = ' + a, d: D }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6), c = r.nz(2, 6);
      return { q: `Let $p(x) = (x ${sgn(-a)})(x ${sgn(-b)})(x ${sgn(-c)}) - 1$. By the remainder theorem, what is the remainder when $p(x)$ is divided by $x ${sgn(-c)}$?`, a: intAnswer(-1), d: M }; },
    r => { const a = r.nz(2, 9), b = r.nz(2, 9), c = r.int(-4, 4);
      return { q: `What is the remainder when $x^2 ${sgn(-(a + b))}x ${sgn(a * b)}$ is divided by $x ${sgn(-c)}$?`, a: intAnswer(c * c - (a + b) * c + a * b), d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `A rational function has numerator $${a}x^3 + 2$ and denominator $${b}x + 1$. Its graph has an oblique (slant) asymptote. What is the slope of that asymptote (decimal)?`, a: dec(a / b), d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `Find the horizontal asymptote of $f(x) = \\dfrac{${a}x^2 + 1}{${b}x^2 - 5}$ — answer like "y = 2" or "y = 3/2".`, a: 'y = ' + dec(a / b), d: M }; },
    r => { const a = r.nz(2, 5);
      return { q: `How many holes does $f(x) = \\dfrac{(x ${sgn(-a)})(x + 3)}{x ${sgn(-a)}}$ have?`, a: '1', d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `$f(x) = \\dfrac{(x ${sgn(-a)})(x ${sgn(-b)})}{x ${sgn(-a)}}$ simplifies to a line with a hole. What is the $y$-value of the hole (i.e. the simplified line evaluated at $x = ${a}$)?`, a: intAnswer(a - b), d: M }; },
    r => { const s = r.nz(2, 9), p = r.nz(1, 8);
      return { q: `By Vieta's formulas, the sum of all three zeros of $x^3 - ${s}x^2 + ${p}x - 1$ is what?`, a: intAnswer(s), d: M }; },
    r => { const a = r.nz(2, 8), b = r.nz(2, 8);
      return { q: `Compute $\\lim_{x\\to\\infty} \\dfrac{x^3 - ${a}x}{${b * 7}x^3 + 1}$ as a reduced fraction (e.g. "1/24").`, a: frac(1, b * 7), d: H }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `Find the $y$-intercept of $f(x) = \\dfrac{${b}}{x^2 - ${a * a}}$ — enter just the value as a decimal (negative).`, a: dec(-b / (a * a)), d: H }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6), c = r.nz(2, 6);
      return { q: `How many vertical asymptotes does $f(x) = \\dfrac{(x ${sgn(-a)})(x ${sgn(-b)})}{x ${sgn(-c)}}$ have if all three numbers $a$, $b$, $c$ are distinct?`, a: '1', d: H }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `A cubic has zeros at $x = ${a}$ and $x = ${b}$ and also at $x = 0$. What fraction of the product $a \\cdot b \\cdot 0$ is the constant term? (Enter the constant term.)`, a: '0', d: H }; },
    r => { const p = r.nz(2, 5);
      return { q: `The remainder when $x^3 - ${p * p}x$ is divided by $x - ${p}$ is what? (Factor first!)`, a: '0', d: H }; },
    r => { const a = r.nz(2, 6);
      return { q: `As $x \\to \\infty$, does $f(x) = -${a}x^4 + 2x$ go up or down?`, a: 'down', d: H }; },
    r => { const b = r.nz(2, 9);
      return { q: `Compute $\\lim_{x\\to\\infty} \\dfrac{8x^3 - x^2}{${b}x^3 + 5}$ as a decimal.`, a: dec(8 / b), d: H }; },
  ],
});

/* ─────────────── PRECALC U3 — Trigonometric Functions ─────────────── */
addUnit({
  id: 3, title: 'Trigonometric Functions', course: P, seeds: pickSeeds(10, SEED_BASES[2]),
  builders: [
    r => { const k = r.pick([['pi/6', '1/2'], ['pi/4', 'sqrt(2)/2'], ['pi/3', 'sqrt(3)/2']]);
      return { q: `Evaluate $\\sin\\left(${k[0]}\\right)$.`, a: k[1], d: D }; },
    r => { const k = r.pick([['pi/6', 'sqrt(3)/2'], ['pi/4', 'sqrt(2)/2'], ['pi/3', '1/2']]);
      return { q: `Evaluate $\\cos\\left(${k[0]}\\right)$.`, a: k[1], d: D }; },
    r => { return { q: `Evaluate $\\tan\\left(\\frac{\\pi}{4}\\right)$.`, a: '1', d: D }; },
    r => { const deg = r.pick([30, 45, 60, 90]);
      const map = { 30: 'pi/6', 45: 'pi/4', 60: 'pi/3', 90: 'pi/2' };
      return { q: `Convert $${deg}^\\circ$ to radians — answer like "pi/3".`, a: map[deg], d: D }; },
    r => { const a = r.int(2, 6);
      return { q: `What is the amplitude of $y = ${a}\\sin(x)$?`, a: intAnswer(a), d: D }; },
    r => { const b = r.pick([2, 3, 4, 6, 1]);
      const per = b === 1 ? '2pi' : (2 % b === 0 ? 'pi' : '2pi/' + b);
      return { q: `What is the period of $y = \\sin(${b}x)$? Answer like "2pi/3" (reduced).`, a: per, d: D }; },
    r => { const qd = r.pick([1, 2, 3, 4]);
      const pos = { 1: 'both', 2: 'sin', 3: 'tan', 4: 'cos' }[qd];
      return { q: `In Quadrant ${qd}, which is positive — $\\sin$, $\\cos$, or $\\tan$? Answer "sin", "cos", "tan", or "both" (if two of them).`, a: pos, d: M }; },
    r => { const c = r.int(3, 12), d = r.int(1, c - 1);
      const rad = c * c - d * d; const s = Math.sqrt(rad);
      const val = Number.isInteger(s) ? frac(s, c) : dec(s / c);
      return { q: `If $\\cos\\theta = ${fracTex(d, c)}$ with $\\theta$ in Quadrant I, find $\\sin\\theta$.`, a: val, d: M }; },
    r => { const b = r.int(2, 6);
      return { q: `A sine wave $y = A\\sin(Bx)$ has period $\\dfrac{2\\pi}{${b}}$. What is $B$?`, a: intAnswer(b), d: M }; },
    r => { return { q: `On $[0, 2\\pi)$, how many solutions does $\\cos x = 0$ have?`, a: '2', d: M }; },
    r => { const b = r.int(3, 12), a = r.int(1, b - 1);
      const rad = b * b - a * a, s = Math.sqrt(rad);
      const val = Number.isInteger(s) ? frac(s, b) : dec(s / b);
      return { q: `If $\\sin\\theta = ${fracTex(a, b)}$ with $\\theta$ in Quadrant I, compute $\\cos\\theta$ (decimal to 3 places if irrational).`, a: val, d: M }; },
    r => { const b = r.pick([2, 3, 4, 6]);
      return { q: `What is the period of $y = \\cos(${b}x)$? Answer like "pi" or "2pi/3" (reduced).`, a: b === 1 ? '2pi' : (2 % b === 0 ? 'pi' : '2pi/' + b), d: M }; },
    r => { return { q: `Evaluate $\\tan\\left(\\frac{\\pi}{6}\\right)$ — answer "sqrt(3)/3" style or 1.`, a: 'sqrt(3)/3', d: M }; },
    r => { const s = r.int(31, 149);
      const ref = s < 90 ? s : s === 90 ? 90 : s <= 180 ? 180 - s : 0;
      return { q: `What is the reference angle (in degrees, number only) of $${s < 90 ? s : s}^\\circ$ if $${s}^\\circ$ lies in Quadrant II (i.e. $90 < ${s} < 180$)?`, a: intAnswer(ref), d: M }; },
    r => { const deg = r.pick([210, 225, 240, 300, 315, 330]);
      const map = { 210: '7pi/6', 225: '5pi/4', 240: '4pi/3', 300: '5pi/3', 315: '7pi/4', 330: '11pi/6' };
      return { q: `Convert $${deg}^\\circ$ to radians — answer like "7pi/6".`, a: map[deg], d: H }; },
    r => { const c = r.int(5, 13), d = r.int(3, c - 1);
      const rad = c * c - d * d, s = Math.sqrt(rad);
      const val = Number.isInteger(s) ? '-' + frac(s, c) : '-' + dec(s / c);
      return { q: `If $\\sin\\theta = ${fracTex(d, c)}$ with $\\theta$ in Quadrant II, find $\\cos\\theta$ (negative).`, a: val, d: H }; },
    r => { const k = r.nz(1, 5);
      return { q: `The graph of $y = 3\\sin(x) ${sgn(-k)}$ has midline $y = ?$ — answer like "y = 2" or "y = -2".`, a: 'y = ' + (k > 0 ? '-' + k : k < 0 ? intAnswer(-k) : ''), d: H }; },
    r => { const b = r.pick([2, 3, 4]);
      return { q: `What is the period of $y = \\tan(${b}x)$, as a decimal to 3 places (e.g. 1.047)?`, a: dec(Math.PI / b), d: H }; },
    r => { return { q: `On $[0, 2\\pi)$, solve $\\cos x = -\\frac{1}{2}$. The two solutions are $\\frac{2\\pi}{3}$ and $\\frac{4\\pi}{3}$. Enter their SUM in pi-notation (e.g. "2pi").`, a: '2pi', d: H }; },
    r => { const k = r.pick([['pi/3', dec(Math.sqrt(3)/2 - 0.5)], ['pi/6', dec(0.5 - Math.sqrt(3)/2)], ['pi/4', '0'], ['pi/2', '-1']]);
      return { q: `Compute $\\cos\\theta - \\sin\\theta$ for $\\theta = ${k[0]}$ (decimal, 3 places — may be negative or "0").`, a: k[1], d: H }; },
  ],
});

/* ─────────────── PRECALC U4 — Trigonometric Identities & Equations ─────────────── */
addUnit({
  id: 4, title: 'Trigonometric Identities & Equations', course: P, seeds: pickSeeds(10, SEED_BASES[3]),
  builders: [
    r => { return { q: `Simplify $\\sin^2\\theta + \\cos^2\\theta$.`, a: '1', d: D }; },
    r => { return { q: `$\\tan\\theta$ equals which ratio of two trig functions? Answer like "sin/cos".`, a: 'sin/cos', d: D }; },
    r => { return { q: `$\\sec^2\\theta - 1 = ?$ — answer like "tan^2(theta)".`, a: 'tan^2(theta)', d: D }; },
    r => { return { q: `Using $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$: if $\\sin\\theta = 3/5$ and $\\cos\\theta = 4/5$, evaluate $\\sin(2\\theta)$ (a fraction).`, a: frac(24, 25), d: D }; },
    r => { return { q: `$\\cos(2\\theta)$ equals $1 - 2\\sin^2\\theta$. What is the equivalent form with $\\cos^2\\theta$? Answer like "2cos^2(theta)-1".`, a: '2cos^2(theta)-1', d: D }; },
    r => { return { q: `On $[0, 2\\pi)$, how many solutions does $\\sin x = 0$ have?`, a: '2', d: D }; },
    r => { return { q: `Simplify $\\cos\\theta\\tan\\theta$ to a single trig function — e.g. "sin(theta)".`, a: 'sin(theta)', d: M }; },
    r => { return { q: `Compute $\\cos(15^\\circ)$ exactly as $\\cos(45^\\circ - 30^\\circ) = \\dfrac{\\sqrt6+\\sqrt2}{4}$. Enter the decimal to 3 places.`, a: dec((Math.sqrt(6) + Math.sqrt(2)) / 4), d: M }; },
    r => { return { q: `Compute $\\sin(75^\\circ) = \\sin(45^\\circ+30^\\circ)$ — its exact value is the same as $\\cos 15^\\circ$. Enter the decimal to 3 places.`, a: dec((Math.sqrt(6) + Math.sqrt(2)) / 4), d: M }; },
    r => { const a = r.int(1, 9), b = r.int(1, 9) ;
      return { q: `Use identity: $\\sin A\\cos B - \\cos A\\sin B = \\sin(A-B)$. Compute $\\sin(A - B)$ numerically (3 decimals) when $A = ${a * 10}^\\circ$ and $B = ${b * 10}^\\circ$.`, a: dec(Math.sin(a * 10 * Math.PI / 180 - b * 10 * Math.PI / 180)), d: M }; },
    r => { return { q: `How many solutions does $2\\cos x - 1 = 0$ have on $[0, 2\\pi)$?`, a: '2', d: M }; },
    r => { return { q: `How many solutions does $\\tan x = 1$ have on $[0, 2\\pi)$?`, a: '2', d: M }; },
    r => { return { q: `If $\\sin\\theta = 0.5$ and $\\theta$ is in Quadrant II, $\\theta = ?$ on $[0, \\pi]$ — answer like "5pi/6".`, a: '5pi/6', d: M }; },
    r => { return { q: `Simplify $\\dfrac{1 - \\cos^2\\theta}{\\sin\\theta}$ — e.g. "sin(theta)".`, a: 'sin(theta)', d: M }; },
    r => { return { q: `Compute $\\cos(60^\\circ)$ via the double-angle identity $1 - 2\\sin^2(30^\\circ)$ — enter as decimal or fraction.`, a: '1/2', d: M }; },
    r => { return { q: `$\\csc^2\\theta - \\cot^2\\theta = ?$`, a: '1', d: H }; },
    r => { return { q: `How many solutions does $\\sin^2 x = 1$ have on $[0, 2\\pi)$?`, a: '2', d: H }; },
    r => { return { q: `How many solutions does $\\cos(2x) = 0$ have on $[0, 2\\pi)$?`, a: '4', d: H }; },
    r => { return { q: `If $\\tan\\theta = 3/4$ (Quadrant I), use double-angle: $\\sin\\theta = 3/5$, $\\cos\\theta = 4/5$. What is $\\sin(2\\theta)$? (fraction, e.g. 1/2)`, a: frac(24, 25), d: H }; },
    r => { return { q: `How many solutions does $\\cos^2 x = \\frac{1}{2}$ have on $[0, 2\\pi)$?`, a: '4', d: H }; },
  ],
});

/* ─────────────── PRECALC U5 — Exponential & Logarithmic Functions ─────────────── */
addUnit({
  id: 5, title: 'Exponential & Logarithmic Functions', course: P, seeds: pickSeeds(10, SEED_BASES[4]),
  builders: [
    r => { const b = r.pick([2, 3, 5, 10]), x = r.int(2, 4);
      return { q: `Evaluate $\\log_{${b}} ${b ** x}$.`, a: intAnswer(x), d: D }; },
    r => { const b = r.pick([2, 3]), x = r.int(2, 5);
      return { q: `Solve $${b}^x = ${b ** x}$.`, a: intAnswer(x), d: D }; },
    r => { const x = r.int(1, 6);
      return { q: `Evaluate $\\ln(e^{${x}})$.`, a: intAnswer(x), d: D }; },
    r => { const a = r.int(2, 9), b = r.int(20, 90);
      return { q: `Condense: $\\log ${a} + \\log ${b} = \\log N$. What is $N$?`, a: intAnswer(a * b), d: D }; },
    r => { const pair = r.pick([[16, 4], [18, 6], [12, 2]]);
      return { q: `Evaluate $\\log_2 ${pair[0]} - \\log_2 ${pair[1]}$.`, a: intAnswer(Math.log2(pair[0]) - Math.log2(pair[1])), d: D }; },
    r => { const p = r.int(1, 3);
      return { q: `Evaluate $\\log_{10}(${Math.pow(10, p)})$.`, a: intAnswer(p), d: D }; },
    r => { const p0 = 100 * r.int(1, 5), rate = r.pick([2, 3, 4, 5]), t = r.int(2, 3);
      return { q: `$\\$${p0}$ invested at $${rate}\\%$ annual interest, compounded annually for $${t}$ years. Final amount to 2 decimals.`, a: dec(p0 * Math.pow(1 + rate / 100, t), 2), d: M }; },
    r => { const b = r.pick([2, 3, 4]), n = r.int(2, 3), p = r.int(1, 2);
      return { q: `Evaluate $\\log_{${b}}(${b ** p * n})$. Answer as a decimal or fraction.`, a: dec(p + Math.log(n) / Math.log(b)), d: M }; },
    r => { const b = r.pick([2, 4]), c = r.int(2, 4);
      return { q: `Solve $\\log_{${b}}(x) + \\log_{${b}}(${b * c}) = 2$.`, a: frac(b * b, b * c), d: M }; },
    r => { return { q: `Evaluate $\\log_5(1/25)$.`, a: '-2', d: M }; },
    r => { const e = r.int(1, 4);
      return { q: `Solve $2^{x+1} = ${2 ** (e + 1)}$. Answer: $x = ?$ (integer).`, a: intAnswer(e), d: M }; },
    r => { const p = r.int(2, 3), q = r.int(1, 2);
      return { q: `If $\\log a = ${p}$ and $\\log b = ${q}$, what is $\\log(ab)$?`, a: intAnswer(p + q), d: M }; },
    r => { return { q: `Change of base: evaluate $\\log_3(20)$ to 3 decimals.`, a: dec(Math.log(20) / Math.log(3)), d: M }; },
    r => { const t = r.int(2, 4), rate = r.pick([3, 4, 5]);
      return { q: `A population of 1000 grows at $${rate}\\%$ per year, compounded annually. Population after $${t}$ years (nearest whole number)?`, a: intAnswer(Math.round(1000 * Math.pow(1 + rate / 100, t))), d: M }; },
    r => { return { q: `Solve $e^{2x} = 1$.`, a: '0', d: H }; },
    r => { const c = r.nz(1, 3);
      return { q: `Solve $\\ln x = ${c}$ for $x$ (decimal, 3 places).`, a: dec(Math.exp(c)), d: H }; },
    r => { const half = r.int(1, 3);
      const grams = [0, 20, 5, 1.25];
      return { q: `A substance has half-life $${half * 10}$ years. Starting with 80g, how much remains after $${half * 20}$ years? (decimal ok)`, a: dec(80 / Math.pow(2, half)), d: H }; },
    r => { const rate = r.pick([10, 20, 25]);
      return { q: `A car worth $\\$20000$ depreciates $${rate}\\%$ per year. Value after 2 years (2 decimals)?`, a: dec(20000 * Math.pow(1 - rate / 100, 2), 2), d: H }; },
    r => { return { q: `Condense $2\\log 3 - \\log 3$ into one log: $\\log(N)$. What is $N$?`, a: '3', d: H }; },
    r => { const p = r.int(1, 2);
      return { q: `Solve $\\log_2(x^2) = ${2 * p + 2}$ for $x > 0$.`, a: intAnswer(2 ** (p + 1)), d: H }; },
  ],
});

/* ─────────────── PRECALC U6 — Systems & Matrices ─────────────── */
addUnit({
  id: 6, title: 'Systems & Matrices', course: P, seeds: pickSeeds(10, SEED_BASES[5]),
  builders: [
    r => { const x = r.nz(-5, 5), y = r.nz(-5, 5), b = y - x;
      return { q: `Solve the system $y = x ${sgn(b)}$, $x + y = ${x + y}$. What is $x \\cdot y$?`, a: intAnswer(x * y), d: D }; },
    r => { const a = r.nz(2, 8), b = r.nz(2, 8);
      return { q: `Compute the determinant $\\begin{vmatrix} ${a} & 0 \\\\ 0 & ${b} \\\\ \\end{vmatrix}$.`, a: intAnswer(a * b), d: D }; },
    r => { const a = r.nz(2, 8), b = r.nz(2, 8), cS = r.nz(1, 7), dS = r.nz(1, 7);
      return { q: `Compute $\\begin{vmatrix} ${a} & ${cS} \\\\ ${b} & ${dS} \\\\ \\end{vmatrix}$ (i.e. $ad - bc$ where rows are $[a, c]$ and $[b, d]$).`, a: intAnswer(a * dS - b * cS), d: D }; },
    r => { const p = r.int(2, 9), q = r.int(2, 9);
      return { q: `Solve by elimination: $x + y = ${p}$, $x - y = ${q}$. What is $x$?`, a: intAnswer((p + q) / 2), d: D }; },
    r => { return { q: `A linear system whose coefficient determinant is $0$ (parallel or identical lines) is singular. Describe the solution set with the phrase: "no unique solution".`, a: 'no unique solution', d: D }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6), c = r.nz(2, 6), d = r.nz(2, 6);
      return { q: `Multiply $\\begin{bmatrix} ${a} & ${b} \\\\ \\end{bmatrix} \\begin{bmatrix} ${c} \\\\ ${d} \\\\ \\end{bmatrix}$. Enter the single entry as a number.`, a: intAnswer(a * c + b * d), d: D }; },
    r => { const x = r.int(2, 8), y = r.int(2, 9), m1 = r.nz(1, 3), m2 = r.nz(1, 3) * (m1 === 1 ? 2 : 1);
      const b1 = y - m1 * x, b2 = y - m2 * x;
      return { q: `Solve the system $y = ${m1}x ${sgn(b1)}$ and $y = ${m2}x ${sgn(b2)}$. What is $x$?`, a: intAnswer(x), d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6), c = r.nz(2, 6), d = r.nz(2, 6);
      return { q: `Compute $\\begin{vmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\\\ \\end{vmatrix}$ — enter the determinant as a number (may be negative).`, a: intAnswer(a * d - b * c), d: M }; },
    r => { const x = r.nz(-5, 5), y = r.nz(-5, 5);
      const A = r.nz(1, 5), B = y - A * x, C2 = A + r.nz(1, 3), Dv = y - C2 * x;
      return { q: `Solve the system $y = ${A}x ${sgn(B)}$ and $y = ${C2}x ${sgn(Dv)}$. What is $y$?`, a: intAnswer(y), d: M }; },
    r => { const a = r.nz(2, 9), b = r.nz(2, 9);
      return { q: `Matrix multiplication $\\begin{bmatrix} ${a} & ${b} \\\\ \\end{bmatrix} \\begin{bmatrix} 1 \\\\ 1 \\\\ \\end{bmatrix}$ equals a $1\\times1$ matrix with entry $=?$`, a: intAnswer(a + b), d: M }; },
    r => { const x = r.nz(-6, 6), y = r.nz(-6, 6);
      return { q: `Use Cramer's rule: a system has coefficient determinant $\\Delta = 2$ and, replacing the $x$-column with the constants gives determinant $\\Delta_x = ${2 * x}$. What is $x$?`, a: intAnswer(x), d: M }; },
    r => { const x = r.int(2, 7), y = r.int(2, 8);
      return { q: `Three equations in three unknowns with a unique solution have how many solutions? (Enter the count.)`, a: '1', d: M }; },
    r => { const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 6), d = r.int(2, 6);
      const det = a * d - b * c;
      return { q: `A $2\\times2$ matrix $\\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\\\ \\end{bmatrix}$ is invertible only when its determinant is nonzero. What is its determinant?`, a: intAnswer(det), d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `A system has two equations that are rearrangements of the SAME line: $y = ${a}x ${sgnSp(b - a)}$ and $y ${sgnSp(-(b - a))} = ${a}x$. How many solutions does it have? Answer with one word: "one", "none", or "infinite".`, a: 'infinite', d: M }; },
    r => { const p = r.nz(1, 9), q = r.nz(1, 9);
      return { q: `Cramer's rule: $x = \\dfrac{\\Delta_x}{\\Delta}$. If $\\Delta_x = ${p * q}$ and $\\Delta = ${p}$, what is $x$?`, a: intAnswer(q), d: M }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6), c = r.nz(2, 6);
      return { q: `Matrix product $\\begin{bmatrix} 1 & 2 \\\\ 3 & ${c} \\\\ \\end{bmatrix} \\begin{bmatrix} ${a} \\\\ ${b} \\\\ \\end{bmatrix}$ — what is the SECOND entry?`, a: intAnswer(3 * a + c * b), d: H }; },
    r => { const a = r.nz(2, 9), b = r.nz(2, 9);
      return { q: `The matrix $\\begin{bmatrix} ${a} & ${b} \\\\ ${b} & ${a} \\\\ \\end{bmatrix}$ is singular exactly when $a^2 = b^2$. One such value is $b = ${a}$; give the OTHER value (negative).`, a: intAnswer(-a), d: H }; },
    r => { const x = r.int(-6, 6), y = r.int(-6, 6), m = r.nz(2, 4);
      return { q: `Two lines $y = ${m}x$ and $y = ${m}x ${sgnSp(y - m * x)}$ are parallel. At $x = ${x}$, the first line gives $y = ${m * x}$. Following that pattern, the SECOND line gives a different $y$ at $x = ${x}$ — compute $x + y$ for that point.`, a: intAnswer(x + y), d: H }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6), c = r.nz(2, 6), d = r.nz(2, 6);
      return { q: `Compute $\\dfrac{\\begin{vmatrix} 7 & 1 \\\\ 3 & ${d} \\\\ \\end{vmatrix}}{\\begin{vmatrix} ${a} & 1 \\\\ ${c} & ${d} \\\\ \\end{vmatrix}}$ — a decimal or fraction (3 places).`, a: dec((7 * d - 3) / (a * d - c)), d: H }; },
    r => { const a = r.nz(2, 6), b = r.nz(2, 6);
      return { q: `An inconsistent system corresponds to a singular coefficient matrix. For the matrix $\\begin{bmatrix} ${a} & ${b} \\\\ ${2 * a} & ${2 * b} \\\\ \\end{bmatrix}$, compute the determinant.`, a: '0', d: H }; },
  ],
});

/* ─────────────── PRECALC U7 — Sequences, Series & Probability ─────────────── */
addUnit({
  id: 7, title: 'Sequences, Series & Probability', course: P, seeds: pickSeeds(10, SEED_BASES[6]),
  builders: [
    r => { const a1 = r.int(2, 6), d = r.int(2, 6), n = r.int(5, 10);
      return { q: `The arithmetic sequence $${a1}, ${a1 + d}, ${a1 + 2 * d}, \\ldots$ — what is its common difference?`, a: intAnswer(d), d: D }; },
    r => { const a1 = r.int(2, 5), d = r.int(2, 5), n = r.int(5, 10);
      return { q: `Arithmetic sequence with $a_1 = ${a1}$, $d = ${d}$. Find $a_{${n}}$.`, a: intAnswer(a1 + (n - 1) * d), d: D }; },
    r => { const a1 = r.int(2, 5), rr = r.int(2, 3), n = r.int(4, 6);
      return { q: `Geometric sequence with $a_1 = ${a1}$, $r = ${rr}$. Find $a_{${n}}$.`, a: intAnswer(a1 * Math.pow(rr, n - 1)), d: D }; },
    r => { const n = r.int(10, 20);
      return { q: `Compute $1 + 2 + \\cdots + ${n}$ (arithmetic series).`, a: intAnswer(n * (n + 1) / 2), d: D }; },
    r => { const n = r.pick([5, 6, 7]);
      return { q: `Compute $\\binom{${6}}{${n === 6 ? 2 : 2}}$ — ${6} choose ${2}.`, a: '15', d: D }; },
    r => { return { q: `What is the probability of rolling a $3$ on a fair 6-sided die? (fraction)`, a: '1/6', d: D }; },
    r => { const a1 = r.int(1, 4), d = r.int(2, 6), n = r.int(6, 12);
      const an = a1 + (n - 1) * d;
      return { q: `Arithmetic series with $a_1 = ${a1}$, $a_{${n}} = ${an}$, and $${n}$ terms. Compute $S_{${n}} = \\frac{n(a_1 + a_n)}{2}$.`, a: intAnswer(n * (a1 + an) / 2), d: M }; },
    r => { const a1 = r.int(1, 4), rr = r.int(2, 3), n = r.int(4, 6);
      return { q: `Geometric series with $a_1 = ${a1}$, $r = ${rr}$. Compute $S_{${n}} = \\frac{a_1(1 - r^n)}{1 - r}$.`, a: intAnswer(a1 * (1 - Math.pow(rr, n)) / (1 - rr)), d: M }; },
    r => { const n = r.nz(5, 8), rr = r.pick([5, 6, 7]);
      return { q: `How many ways can you arrange $${n}$ distinct books on a shelf? (Permutation: $n!$ — enter the value.)`, a: intAnswer(factorial(n)), d: M }; },
    r => { return { q: `Infinite geometric series with $a_1 = 4$ and $r = 1/2$. What does it converge to?`, a: '8', d: M }; },
    r => { return { q: `Two fair coins are flipped. What is the probability of exactly one head? (fraction)`, a: '1/2', d: M }; },
    r => { const n = r.int(6, 9), k = 2;
      return { q: `Compute $\\binom{${n}}{${k}}$ (${n} choose ${k}).`, a: intAnswer(n * (n - 1) / 2), d: M }; },
    r => { return { q: `Binomial probability: exactly $2$ heads in $3$ fair flips $= \\binom32(1/2)^3$. Fraction (e.g. 3/8)?`, a: '3/8', d: M }; },
    r => { const a1 = r.int(2, 5), d = r.int(2, 6), n = r.int(10, 15);
      return { q: `The sum of the first $${n}$ odd numbers is $${n}^2$. Check it: what is $1 + 3 + 5 + \\cdots$ (first $${n}$ odds)?`, a: intAnswer(n * n), d: M }; },
    r => { const a1 = r.int(2, 6), rr = r.int(2, 3), n = r.int(6, 9);
      const an = a1 * Math.pow(rr, n - 1);
      return { q: `A geometric sequence has $a_1 = ${a1}$ and $a_{${n}} = ${an}$. What is $r$?`, a: intAnswer(rr), d: H }; },
    r => { const n = r.int(8, 12), k = r.int(3, 5);
      return { q: `Compute $\\binom{${n}}{${k}}$ — a whole number.`, a: intAnswer(comb(n, k)), d: H }; },
    r => { return { q: `A bag has 3 red and 5 blue marbles. Drawing one at random: probability of RED? (fraction)`, a: '3/8', d: H }; },
    r => { return { q: `Two dice are rolled. Probability the sum is $7$? (fraction, e.g. 1/6)`, a: '1/6', d: H }; },
    r => { const a1 = r.int(3, 9), rr = r.pick([2, 3]);
      return { q: `An infinite geometric series with first term $a_1 = ${a1}$ and ratio $r = \\frac{1}{2}$ converges to what? (Sum $= \\dfrac{a_1}{1-r}$ — enter as a whole number or decimal.)`, a: dec(a1 / 0.5), d: H }; },
    r => { const n = r.int(5, 8), k = r.int(2, 3);
      const num = comb(n, k) * (k === 2 ? 1 : 1), denom = Math.pow(2, n);
      const c = comb(n, k);
      const exact = frac(c, denom);
      return { q: `Binomial probability: exactly $${k}$ heads in $${n}$ flips of a fair coin — answer as an exact fraction (e.g. "3/8") or its 4-place decimal. Exact: $\\binom{${n}}{${k}}/2^{${n}}$.`, a: exact, d: H }; },
  ],
});

function factorial(n) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }
function comb(n, k) { return factorial(n) / (factorial(k) * factorial(n - k)); }

/* ─────────────── PRECALC U8 — Conic Sections ─────────────── */
addUnit({
  id: 8, title: 'Conic Sections', course: P, seeds: pickSeeds(10, SEED_BASES[7]),
  builders: [
    r => { const h = r.nz(-6, 6), k = r.nz(-5, 5), rad = r.int(2, 10);
      return { q: `The circle $(x ${sgn(-h)})^2 + (y ${sgn(-k)})^2 = ${rad * rad}$ has center $(h, k)$ and radius $r$. Find $h$.`, a: intAnswer(h), d: D }; },
    r => { const rad = r.int(2, 12);
      return { q: `The circle $x^2 + y^2 = ${rad * rad}$ has radius ?`, a: intAnswer(rad), d: D }; },
    r => { const a = r.pick([16, 25, 36, 49, 64]);
      return { q: `The circle $x^2 + y^2 = ${a}$ has radius — enter the integer.`, a: intAnswer(Math.sqrt(a)), d: D }; },
    r => { const a = r.pick([9, 16, 25]), b = r.pick([4, 9, 16]);
      return { q: `The ellipse $\\frac{x^2}{${a}} + \\frac{y^2}{${b}} = 1$ has $c^2 = a^2 - b^2 = ${a} - ${b}$. Find $c$ (integer, or "sqrt(N)").`, a: Number.isInteger(Math.sqrt(a - b)) ? intAnswer(Math.sqrt(a - b)) : 'sqrt(' + (a - b) + ')', d: D }; },
    r => { const g = r.nz(2, 8), k = r.nz(-6, 6), a = r.int(1, 4);
      return { q: `The parabola $y = ${a === 1 ? '' : a}(x ${sgn(-g)})^2 ${sgn(-k)}$ opens which way: "up", "down", "left", or "right"?`, a: 'up', d: D }; },
    r => { const h = r.nz(-6, 6), k = r.nz(-5, 5);
      return { q: `The ellipse $\\frac{(x ${sgn(-h)})^2}{25} + \\frac{(y ${sgn(-k)})^2}{9} = 1$ is centered at $(h, k)$. Find $h + k$.`, a: intAnswer(h + k), d: D }; },
    r => { const a = r.pick([4, 9, 16]), b = r.pick([4, 9, 16]);
      return { q: `The hyperbola $\\frac{x^2}{${a}} - \\frac{y^2}{${b}} = 1$ has asymptotes $y = \\pm \\frac{b}{a}x$ where $b = \\sqrt{${b}}$, $a = \\sqrt{${a}}$. Enter the POSITIVE slope as a decimal.`, a: dec(Math.sqrt(b) / Math.sqrt(a)), d: M }; },
    r => { const g = r.nz(-8, 8), k = r.nz(-6, 6), a = r.int(1, 5);
      return { q: `The vertex of $y = ${a === 1 ? '' : a}(x ${sgn(-g)})^2 ${sgn(-k)}$ is $(h, k)$. What is $h \\cdot k$?`, a: intAnswer(g * k), d: M }; },
    r => { const g = r.nz(-8, 8), r2 = r.int(1, 12);
      return { q: `The circle $x^2 ${sgn(-2 * g)}x + y^2 = ${g * g + r2}$ has center $(h, 0)$ where $h = ?$ (complete the square).`, a: intAnswer(g), d: M }; },
    r => { const a = r.pick([9, 16, 25]), b = r.pick([4, 9]);
      return { q: `The ellipse $\\frac{x^2}{${a}} + \\frac{y^2}{${b}} = 1$ has foci on the $x$-axis with $c^2 = a^2 - b^2$, so $c = ?$ (integer or sqrt-form).`, a: Number.isInteger(Math.sqrt(a - b)) ? intAnswer(Math.sqrt(a - b)) : 'sqrt(' + (a - b) + ')', d: M }; },
    r => { const g = r.nz(-6, 6), k = r.nz(-6, 6), rad = r.int(2, 8);
      return { q: `A circle has center $(${g}, ${k})$ and radius $${rad}$. What is the constant on the right-hand side of its equation (i.e. $r^2$)?`, a: intAnswer(rad * rad), d: M }; },
    r => { const g = r.nz(-5, 5), k = r.nz(-5, 5), a = r.pick([4, 9, 16]), b = r.pick([4, 9, 16]);
      return { q: `For $\\frac{(x ${sgn(-g)})^2}{${a}} - \\frac{(y ${sgn(-k)})^2}{${b}} = 1$, compute $c = \\sqrt{a^2 + b^2} = \\sqrt{${a} + ${b}}$ — an integer or sqrt form.`, a: Number.isInteger(Math.sqrt(a + b)) ? intAnswer(Math.sqrt(a + b)) : 'sqrt(' + (a + b) + ')', d: M }; },
    r => { const g = r.nz(-8, 8), k = r.nz(-6, 6);
      return { q: `The parabola $x = ${r.pick(['1', '2'])}(y ${sgn(-k)})^2 ${sgn(-g)}$ opens which direction: "left" or "right"?`, a: 'right', d: M }; },
    r => { const a = r.int(2, 9), b = r.int(2, 9);
      return { q: `A conic has equation $Ax^2 + Cy^2 + Dx + Ey + F = 0$ with $A = ${a}$, $C = ${b}$, same sign, unequal values. What conic is it? Answer: "ellipse", "hyperbola", "parabola", or "circle" (if $A = C$).`, a: 'ellipse', d: M }; },
    r => { const g = r.nz(-8, 8), k = r.nz(-6, 6), a = r.int(2, 9);
      return { q: `The parabola $y = (x ${sgn(-g)})^2 ${sgn(-k)}$ has axis of symmetry $x = ?$ (just the number).`, a: intAnswer(g), d: H }; },
    r => { const g = r.nz(-6, 6), rad = r.int(2, 9);
      return { q: `Complete the square: $x^2 + y^2 ${sgn(-2 * g)}x = ${rad * rad - g * g}$. This is $(x ${sgn(-g)})^2 + y^2 = ${rad * rad}$. Radius? (integer)`, a: intAnswer(rad), d: H }; },
    r => { const a = r.pick([25, 36]), b = r.pick([9, 16]);
      const c2 = a - b;
      return { q: `The ellipse $\\frac{x^2}{${a}} + \\frac{y^2}{${b}} = 1$ — foci at $(\\pm c, 0)$ where $c = \\sqrt{${c2}}$. Sum of the foci's x-coordinates? (i.e. $c + (-c)$)`, a: '0', d: H }; },
    r => { const a = r.pick([4, 9]), b = r.pick([4, 9]);
      return { q: `Hyperbola $\\frac{x^2}{${a}} - \\frac{y^2}{${b}} = 1$: asymptote slope magnitude $b/a = \\frac{\\sqrt{${b}}}{\\sqrt{${a}}}$. Enter as a reduced fraction like "3/2" (or integer).`, a: (Math.sqrt(b) / Math.sqrt(a) % 1 === 0) ? intAnswer(Math.sqrt(b) / Math.sqrt(a)) : frac(Math.sqrt(b), Math.sqrt(a)), d: H }; },
    r => { const g = r.nz(-5, 5), k = r.nz(-5, 5), a = r.int(2, 9);
      return { q: `Vertex of $y = ${a}(x ${sgn(-g)})^2 + ${k}$ is $(h, k_2)$. $k_2 = ?$`, a: intAnswer(k), d: H }; },
    r => { const a = r.pick([16, 25, 36]), b = r.pick([4, 9, 16]);
      return { q: `Hyperbola $\\frac{x^2}{${a}} - \\frac{y^2}{${b}} = 1$: compute $c = \\sqrt{a^2 + b^2} = \\sqrt{${a} + ${b}}$ — integer or "sqrt(N)".`, a: Number.isInteger(Math.sqrt(a + b)) ? intAnswer(Math.sqrt(a + b)) : 'sqrt(' + (a + b) + ')', d: H }; },
  ],
});

/* ─────────────── PRECALC U9 — Vectors & Polar Coordinates ─────────────── */
addUnit({
  id: 9, title: 'Vectors & Polar Coordinates', course: P, seeds: pickSeeds(10, SEED_BASES[8]),
  builders: [
    r => { const a = r.int(2, 9), b = r.int(2, 9);
      const m = Math.sqrt(a * a + b * b);
      return { q: `Magnitude of the vector $\\langle ${a}, ${b} \\rangle$ (decimal if not integer).`, a: Number.isInteger(m) ? intAnswer(m) : dec(m), d: D }; },
    r => { const a = r.int(1, 8), b = r.int(1, 8);
      return { q: `Add the vectors $\\langle ${a}, ${b} \\rangle$ and $\\langle 3, -1 \\rangle$. Enter the SUM of the components (e.g. "a-b").`, a: intAnswer(a + 3), d: D }; },
    r => { const a = r.int(2, 7), b = r.int(2, 7);
      return { q: `Compute the dot product $\\langle ${a}, ${b} \\rangle \\cdot \\langle ${a}, -${b} \\rangle$.`, a: '0', d: D }; },
    r => { const x = r.int(1, 6), y = r.int(1, 6);
      const rr = Math.sqrt(x * x + y * y);
      return { q: `Convert the point $(${x}, ${y})$ to polar: compute $r = \\sqrt{x^2+y^2}$ (integer or decimal).`, a: Number.isInteger(rr) ? intAnswer(rr) : dec(rr), d: D }; },
    r => { const rr = r.pick([1, 2, 3, 4]);
      return { q: `The polar point $(r, \\theta) = (${rr}, \\frac{\\pi}{2})$ has Cartesian form $(x, y)$. What is $y$?`, a: intAnswer(rr), d: D }; },
    r => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), d = r.int(2, 9);
      return { q: `Compute the dot product $\\langle ${a}, ${b} \\rangle \\cdot \\langle ${c}, ${d} \\rangle$.`, a: intAnswer(a * c + b * d), d: D }; },
    r => { const a = r.int(1, 8), b = r.int(1, 8);
      const angle = Math.atan2(b, a) * 180 / Math.PI;
      return { q: `The direction angle of $\\langle ${a}, ${b} \\rangle$ is $\\tan^{-1}(b/a)$. Compute it in degrees, to 1 decimal place.`, a: dec(angle, 1), d: M }; },
    r => { const k = r.int(2, 5), a = r.int(1, 6), b = r.int(1, 6);
      return { q: `Scale the vector $\\langle ${a}, ${b} \\rangle$ by $${k}$. What is the new $x$-component (times 1) plus the new $y$-component (times 1) — i.e. entry sum $k\\cdot a + k \\cdot b$?`, a: intAnswer(k * (a + b)), d: M }; },
    r => { const x = r.pick([[[3, 3], 'pi/4'], [[1, Math.sqrt(3)], 'pi/3'], [[Math.sqrt(2), Math.sqrt(2)], 'pi/4']]);
      return { q: `The point $(0, ${r.pick([1, 2, 3])})$ in polar is $(r, \\theta)$ with $\\theta = ?$ Answer like "pi/3".`, a: 'pi/2', d: M }; },
    r => { const rr = r.pick([2, 4, 6]), th = r.pick(['pi/6', 'pi/4', 'pi/3']);
      const c = { 'pi/6': Math.sqrt(3) / 2, 'pi/4': Math.sqrt(2) / 2, 'pi/3': 0.5 }[th];
      return { q: `Convert polar $(r, \\theta) = (${rr}, ${th})$ to Cartesian: what is $x = r\\cos\\theta$? (decimal 3 places or exact fraction "sqrt(3)/2" styles — for grading enter a decimal).`, a: dec(rr * c), d: M }; },
    r => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), d = r.int(2, 9);
      const dot = a * c + b * d;
      return { q: `Vectors $\\mathbf u = \\langle ${a}, ${b} \\rangle$ and $\\mathbf v = \\langle ${c}, ${d} \\rangle$ — are they perpendicular? Compute $\\mathbf u \\cdot \\mathbf v$: if it is 0 they are. Enter the dot product (number).`, a: intAnswer(dot), d: M }; },
    r => { const u = r.int(3, 9), v = r.int(3, 9);
      return { q: `Compute $|\\langle ${u}, ${v} \\rangle|^2$ (the squared magnitude — integer).`, a: intAnswer(u * u + v * v), d: M }; },
    r => { const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 6), d = r.int(2, 6);
      const cosT = (a * c + b * d) / (Math.sqrt(a * a + b * b) * Math.sqrt(c * c + d * d));
      return { q: `The angle between $\\langle ${a}, ${b} \\rangle$ and $\\langle ${c}, ${d} \\rangle$ satisfies $\\cos\\theta = \\frac{u\\cdot v}{|u||v|}$. Compute $\\cos\\theta$ to 3 decimals.`, a: dec(cosT), d: M }; },
    r => { const rr = r.pick([2, 4]), th = r.pick(['pi/3', 'pi/6']);
      const s = { 'pi/3': Math.sqrt(3) / 2, 'pi/6': 0.5 }[th];
      return { q: `Convert polar $(${rr}, ${th})$ to Cartesian $y$-coordinate: $y = r\\sin\\theta$ (decimal 3 places).`, a: dec(rr * s), d: H }; },
    r => { const x = r.int(3, 9), y = r.int(3, 9);
      const rr = Math.sqrt(x * x + y * y);
      return { q: `Polar conversion: the point $(${x}, ${y})$ has $r = \\sqrt{${x * x + y * y}}$. Simplify $r$ — integer, or "sqrt(N)" with the smallest $N$.`, a: isPerfectSquareTimes(x * x + y * y) ? intAnswer(Math.sqrt(x * x + y * y)) : 'sqrt(' + x * x + y * y + ')', d: H }; },
    r => { const k = r.int(2, 4), a = r.int(2, 6), b = r.int(2, 6);
      return { q: `Vector $\\mathbf v = \\langle ${a}, ${b} \\rangle$ scaled by $${k}$: the magnitude scales by the same factor. New magnitude (integer or decimal)?`, a: Number.isInteger(k * Math.sqrt(a * a + b * b)) ? intAnswer(k * Math.sqrt(a * a + b * b)) : dec(k * Math.sqrt(a * a + b * b)), d: H }; },
    r => { const a = r.int(2, 8), b = r.int(2, 8), th = Math.atan2(b, a);
      return { q: `Convert to polar: the point $(${a}, ${b})$ has $\\theta = \\tan^{-1}(b/a)$. What is $\\theta$ IN RADIANS to 3 decimals?`, a: dec(th), d: H }; },
    r => { const u = r.int(2, 6), v = r.int(2, 6), w = r.int(2, 6), z = r.int(2, 6);
      return { q: `Vector subtraction: $\\langle ${u}, ${v} \\rangle - \\langle ${w}, ${z} \\rangle$. What is the $x$-component of the result?`, a: intAnswer(u - w), d: H }; },
    r => { const a = r.int(2, 6), b = r.int(2, 6);
      const dot = a * a + b * b;
      return { q: `A vector dotted with itself equals its magnitude squared. Compute $\\langle ${a}, ${b} \\rangle \\cdot \\langle ${a}, ${b} \\rangle$.`, a: intAnswer(dot), d: H }; },
    r => { const rr = r.int(2, 6), th = r.pick(['pi/4', 'pi/3']);
      const c = { 'pi/4': Math.sqrt(2) / 2, 'pi/3': 0.5 }[th]; const s = { 'pi/4': Math.sqrt(2) / 2, 'pi/3': Math.sqrt(3) / 2 }[th];
      return { q: `Polar-to-Cartesian: for $(r,\\theta) = (${rr}, ${th})$, compute $x + y = r\\cos\\theta + r\\sin\\theta$ (3 decimals).`, a: dec(rr * (c + s)), d: H }; },
  ],
});

function isPerfectSquareTimes(n) { const s = Math.round(Math.sqrt(n)); return s * s === n; }

/* ─────────────── PRECALC U10 — Limits, Complex Numbers & Sequences Preview ─────────────── */
addUnit({
  id: 10, title: 'Limits, Complex Numbers & Sequences Preview', course: P, seeds: pickSeeds(10, SEED_BASES[9]),
  builders: [
    r => { const a = r.nz(-4, 4), b = r.int(-9, 9), c = r.int(1, 5);
      return { q: `Evaluate $\\lim_{x\\to ${c}} (${a}x ${sgn(b)})$.`, a: intAnswer(a * c + b), d: D }; },
    r => { const c = r.nz(1, 5);
      return { q: `Evaluate $\\lim_{x\\to ${c}} \\dfrac{x^2 - ${c * c}}{x - ${c}}$. (Factor and cancel.)`, a: intAnswer(2 * c), d: D }; },
    r => { const a = r.int(2, 8), b = r.int(2, 8);
      return { q: `Simplify the complex number $(${a} + ${b}i) - (${a} - ${b}i)$. Enter the imaginary part (the real part is 0 — e.g. "2i" or "-3i" or "0").`, a: intAnswer(2 * b) + 'i', d: D }; },
    r => { const k = r.int(2, 9);
      return { q: `Compute $\\sqrt{-${k * k}}$ — answer like "3i" or "-2i".`, a: intAnswer(k) + 'i', d: D }; },
    r => { return { q: `Compute $i^2$.`, a: '-1', d: D }; },
    r => { const a = r.int(1, 5), b = r.int(1, 5);
      return { q: `Compute $(1 + ${a}i)^2$ — it equals $${1 - a * a} ${sgnSp(2 * a)}i$ in $a + bi$ form. What is the REAL part?`, a: intAnswer(1 - a * a), d: D }; },
    r => { const a = r.nz(-5, 5), b = r.int(-9, 9), c = r.int(1, 5);
      return { q: `Evaluate $\\lim_{x\\to ${c}} x^2$.`, a: intAnswer(c * c), d: M }; },
    r => { const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 6), dd = r.int(2, 6);
      return { q: `Multiply complex numbers: $(${a} + ${b}i)(${c} + ${dd}i)$. Enter the imaginary COEFFICIENT as a single number (the $b$ in $a + bi$ — may be negative).`, a: intAnswer(a * dd + b * c), d: M }; },
    r => { const k = r.pick([5, 7, 9, 11]);
      return { q: `Given that $(1+i)^2 = 2i$, compute $(1+i)^4 = (2i)(2i)$.`, a: '-4', d: M }; },
    r => { const c = r.nz(1, 5), d = r.int(2, 9);
      return { q: `Evaluate $\\lim_{x\\to ${c}} \\dfrac{x^2 - ${c * c}}{x^2 - ${c}x}$. (Cancel first!)`, a: dec((2 * c) / c), d: M }; },
    r => { return { q: `Does $\\lim_{x\\to 0} \\frac{|x|}{x}$ exist? Answer "yes" or "DNE".`, a: 'DNE', d: M }; },
    r => { const a = r.int(2, 7), b = r.int(2, 7);
      return { q: `Simplify $\\sqrt{-${a * a}} \\cdot \\sqrt{-${b * b}}$ — CAREFUL: this is $(${a}i)(${b}i) = ${a * b}i^2$. Answer: a real number.`, a: intAnswer(-a * b), d: M }; },
    r => { const p = r.int(2, 4), q = r.int(2, 4);
      return { q: `One-sided limits: for $f(x) = \\begin{cases} ${p}x & x < 0 \\\\ ${q}x + 1 & x \\ge 0 \\\\ \\end{cases}$, is $f$ continuous at $0$? Compute both one-sided values: if they differ, the limit DNE. Answer "continuous" or "DNE".`, a: 'DNE', d: M }; },
    r => { const n = r.int(3, 8);
      return { q: `Compute $i^{${4 * n}}$.`, a: '1', d: M }; },
    r => { return { q: `Evaluate $\\lim_{x\\to \\infty} \\dfrac{3x^2 - 1}{x^2 + 5}$.`, a: '3', d: H }; },
    r => { const a = r.int(2, 5), b = r.int(2, 5);
      return { q: `Complex conjugate: the conjugate of $${a} + ${b}i$ is $${a} - ${b}i$. Multiply them: $(${a} + ${b}i)(${a} - ${b}i) = a^2 + b^2$. Enter that integer.`, a: intAnswer(a * a + b * b), d: H }; },
    r => { const c = r.int(2, 4);
      return { q: `Evaluate $\\lim_{x\\to ${c}} \\dfrac{x^3 - ${c ** 3}}{x - ${c}}$ — factor $x^3 - c^3 = (x-c)(x^2 + cx + c^2)$, then cancel and substitute.`, a: intAnswer(3 * c * c), d: H }; },
    r => { const a = r.int(3, 9), b = r.int(2, 5), c = r.int(1, 4), dd = r.int(1, 5);
      return { q: `Subtract complex numbers: $(${a} + ${b}i) - (${c} + ${dd}i)$. Enter the real part (number, may be negative).`, a: intAnswer(a - c), d: H }; },
    r => { const n = r.int(1, 3);
      return { q: `Compute $i^{${4 * n + 3}}$.`, a: '-i', d: H }; },
    r => { return { q: `Arithmetic sequence preview: $3, 7, 11, \\ldots$ has $d = 4$. What is $a_{10}$?`, a: '39', d: H }; },
  ],
});


/* ══════════════════════════ CALCULUS ══════════════════════════ */
const CALC_UNITS = [];
function addC(u) { CALC_UNITS.push(u); }

/* ─────────────── CALC U1 — Limits & Continuity ─────────────── */
addC({
  id: 1, title: 'Limits & Continuity', course: C, seeds: pickSeeds(10, SEED_BASES[0] + 500),
  builders: [
    r => { const a = r.nz(-4, 4), b = r.int(-9, 9), c = r.int(1, 5);
      return { q: `Evaluate $\\lim_{x\\to ${c}} (${a}x ${sgn(b)})$.`, a: intAnswer(a * c + b), d: D }; },
    r => { const c = r.nz(1, 5);
      return { q: `Evaluate $\\lim_{x\\to ${c}} \\dfrac{x^2 - ${c * c}}{x - ${c}}$.`, a: intAnswer(2 * c), d: D }; },
    r => { return { q: `Evaluate $\\lim_{x\\to 0} \\dfrac{\\sin x}{x}$.`, a: '1', d: D }; },
    r => { return { q: `Evaluate $\\lim_{x\\to 0} \\dfrac{1 - \\cos x}{x}$.`, a: '0', d: D }; },
    r => { return { q: `Evaluate $\\lim_{x\\to \\infty} \\dfrac{2x^3 + x}{4x^3}$ as a decimal.`, a: dec(0.5), d: D }; },
    r => { const c = r.nz(1, 4);
      return { q: `Is $f(x) = x^2$ continuous at $x = ${c}$? Answer "yes" or "no".`, a: 'yes', d: D }; },
    r => { const a = r.int(2, 6), b = r.int(-8, 8), c = r.int(1, 4);
      return { q: `Evaluate $\\lim_{x\\to ${c}} \\left(\\dfrac{x^2}{${a}} ${sgnSp(b)}\\right)$.`, a: dec(c * c / a + b), d: M }; },
    r => { return { q: `Does $\\lim_{x\\to 0} \\frac{|x|}{x}$ exist? Answer "yes" or "DNE".`, a: 'DNE', d: M }; },
    r => { const k = r.int(2, 6);
      return { q: `By the squeeze theorem, $\\lim_{x\\to 0} x^2 \\sin(1/x) = ?$`, a: '0', d: M }; },
    r => { const a = r.int(2, 5);
      return { q: `A function has a removable discontinuity (hole) at $x = ${a}$. The one-sided limits there both equal $4$. For $f$ to be continuous, $f(${a})$ would need to equal what?`, a: '4', d: M }; },
    r => { const c = r.int(2, 4);
      return { q: `Evaluate $\\lim_{x\\to ${c}} \\dfrac{x^3 - ${c ** 3}}{x - ${c}}$ (factor $x^3 - c^3$ first).`, a: intAnswer(3 * c * c), d: M }; },
    r => { return { q: `Evaluate $\\lim_{x\\to \\infty} \\dfrac{5x^2 + 3x}{2x^3 - 1}$.`, a: '0', d: M }; },
    r => { const a = r.nz(2, 5), b = r.nz(2, 5);
      return { q: `Evaluate $\\lim_{x\\to \\infty} \\dfrac{${a}x^2 + x}{${b}x^2 - 7}$ as a decimal.`, a: dec(a / b), d: M }; },
    r => { return { q: `Evaluate $\\lim_{x\\to 4} \\dfrac{\\sqrt{x} - 2}{x - 4}$ (rationalize — the answer is a fraction).`, a: '1/4', d: M }; },
    r => { const c = r.nz(1, 5);
      return { q: `Use the IVT: $f(x) = x^2 - ${c * c}$ changes sign between $x = 0$ and $x = ${c + 1}$. A root lies at $x = ?$ (integer).`, a: intAnswer(c), d: H }; },
    r => { return { q: `Evaluate $\\lim_{x\\to 0} \\dfrac{\\tan x}{x}$.`, a: '1', d: H }; },
    r => { const k = r.nz(1, 4);
      return { q: `For what value of $k$ is $f(x) = \\begin{cases} kx + 2 & x < 1 \\\\ 3x & x \\ge 1 \\\\ \\end{cases}$ continuous at $x = 1$?`, a: '1', d: H }; },
    r => { return { q: `Evaluate $\\lim_{x\\to \\infty} \\left(\\sqrt{x^2 + x} - x\\right)$ (rationalize — decimal).`, a: dec(0.5), d: H }; },
    r => { const a = r.int(2, 4);
      return { q: `Evaluate $\\lim_{x\\to 0} \\dfrac{\\sin(${a}x)}{x}$.`, a: intAnswer(a), d: H }; },
    r => { return { q: `A jump discontinuity: $f(x) = \\lfloor x \\rfloor$ at $x = 2$. $\\lim_{x\\to 2^-} f(x) = ?$`, a: '1', d: H }; },
  ],
});

/* ─────────────── CALC U2 — Derivatives: Definition & Basic Rules ─────────────── */
addC({
  id: 2, title: 'Derivatives: Definition & Basic Rules', course: C, seeds: pickSeeds(10, SEED_BASES[1] + 500),
  builders: [
    r => { const n = r.int(2, 8);
      return { q: `Differentiate $f(x) = x^{${n}}$ — answer like "${n}x^${n - 1}" or "${n - 1}x^${n - 1}" style: enter the correct coefficient and power, e.g. "3x^2".`, a: intAnswer(n) + 'x^' + (n - 1), d: D }; },
    r => { return { q: `What is the derivative of a constant, e.g. $\\frac{d}{dx}(7)$?`, a: '0', d: D }; },
    r => { const a = r.nz(-6, 6), n = r.int(2, 5);
      return { q: `Differentiate $f(x) = ${a}x^{${n}}$ — answer like "12x^3" (coefficient and power).`, a: intAnswer(a * n) + 'x^' + (n - 1), d: D }; },
    r => { const a = r.nz(2, 6), b = r.int(-9, 9);
      return { q: `Differentiate $f(x) = ${a}x ${sgn(b)}$ — answer like "4x+1" or just the number, no spaces.`, a: dec(a) + '', d: D }; },
    r => { const a = r.pick([1, -1, 2, -2, 3]), b = r.int(-9, 9), c = r.int(-9, 9);
      return { q: `Differentiate $f(x) = ${a === 1 ? '' : a === -1 ? '-' : a + ''}x^2 ${sgn(b)}x ${sgn(c)}$ — enter the FULL derivative like "2x+3" (or just "2x").`, a: (2 * a === 1 ? '' : 2 * a === -1 ? '-' : dec(2 * a)) + 'x' + (b > 0 ? '+' : '-') + dec(Math.abs(b)), d: D }; },
    r => { const b = r.int(2, 9);
      return { q: `Slope of the tangent line to $y = x^2$ at $x = ${b}$?`, a: intAnswer(2 * b), d: D }; },
    r => { const a = r.nz(2, 5), n = r.int(2, 4), x = r.int(1, 3);
      return { q: `If $f(x) = ${a}x^{${n}}$, what is $f'(${x})$?`, a: intAnswer(a * n * Math.pow(x, n - 1)), d: M }; },
    r => { const a = r.nz(-4, 4) || 2, b = r.int(-8, 8), x = r.int(-4, 4);
      return { q: `Let $f(x) = ${a}x^2 ${sgn(b)}$. Compute $f'(${x})$.`, a: intAnswer(2 * a * x), d: M }; },
    r => { return { q: `Differentiate the product $x^2 \\cdot \\sin x$ — answer like "2x*sin(x)+x^2*cos(x)" (no spaces). Format: use only "*", "+", "-", "^" and function names sin(x), cos(x).`, a: '2x*sin(x)+x^2*cos(x)', d: M }; },
    r => { return { q: `Quotient rule: differentiate $\\dfrac{x}{x+1}$ — enter the simplified numerator result: answer is $\\dfrac{1}{(x+1)^2}$. Type it as "1/(x+1)^2".`, a: '1/(x+1)^2', d: M }; },
    r => { const a = r.nz(2, 5), b = r.int(-8, 8);
      return { q: `Differentiate $f(x) = ${a}x^3 ${sgn(b)}$ — like "9x^2-4".`, a: dec(3 * a) + 'x^2' + (b === 0 ? '' : (b < 0 ? '-' : '+') + dec(Math.abs(b))), d: M }; },
    r => { const n = r.int(2, 4), c = r.int(2, 3);
      return { q: `If $f(x) = x^{${n}}$, compute the slope of the tangent at $x = ${c}$.`, a: intAnswer(n * Math.pow(c, n - 1)), d: M }; },
    r => { const a = r.nz(2, 4), b = r.nz(2, 4), x = r.int(1, 4);
      return { q: `Product rule computation: $f(x) = ${a}x \\cdot ${b}x$. Its derivative at $x = ${x}$ is what? (Simplify $f = ${a * b}x^2$ first.)`, a: intAnswer(2 * a * b * x), d: M }; },
    r => { const n = r.int(2, 5);
      return { q: `Use the definition: $f(x) = x^{${n}}$, then $\\lim_{h\\to0} \\frac{(x+h)^{${n}} - x^{${n}}}{h}$ at $x = 1$ equals what? (i.e. $f'(1)$)`, a: intAnswer(n), d: H }; },
    r => { const a = r.nz(2, 4), b = r.nz(2, 4), x = r.int(1, 3);
      return { q: `Quotient rule computation: $f(x) = \\dfrac{${a}x}{x}$ = ${a}$, constant! So $f'(x) = 0$. Verify with quotient rule: $f'(${x}) = ?$`, a: '0', d: H }; },
    r => { const b = r.int(2, 6), c = r.int(1, 5);
      return { q: `Tangent line: $y = x^2$ at $x = ${c}$ has tangent slope $m = ${2 * c}$ and passes through $(${c}, ${c * c})$. What is the tangent line's $y$-INTERCEPT (i.e. $b$ in $y = mx+b$)?`, a: intAnswer(c * c - 2 * c * c), d: H }; },
    r => { const a = r.nz(2, 6), n = r.int(3, 5), c = r.int(1, 2);
      return { q: `Differentiate $f(x) = ${a}x^{${n}} - x$ and evaluate at $x = ${c}$ — enter as a decimal if negative.`, a: intAnswer(a * n * Math.pow(c, n - 1) - 1), d: H }; },
    r => { const n = r.int(3, 6);
      return { q: `Power rule with negative exponent: $\\frac{d}{dx}\\, x^{-${n}} = ?$ — answer like "-3x^{-4}" → format: "-N x^{-N}" — enter like "-3x^-4" (no spaces).`, a: dec(-n) + 'x^-' + (n + 1), d: H }; },
    r => { const a = r.nz(2, 5), b = r.nz(2, 5), c = r.nz(2, 5);
      return { q: `Product rule: $f(x) = (${a}x)(${b}x^2) = ${a * b}x^3$, so $f'(x) = ${3 * a * b}x^2$. What is $f'(1)$?`, a: intAnswer(3 * a * b), d: H }; },
    r => { const x = r.int(-4, 4), b = r.int(-9, 9);
      return { q: `If $f(x) = x^2 + ${b}$, the SECOND derivative $f''(x)$ at ANY $x$ is what?`, a: '2', d: H }; },
  ],
});

/* ─────────────── CALC U3 — Derivatives: Composite & Special Functions ─────────────── */
addC({
  id: 3, title: 'Derivatives: Composite & Special Functions', course: C, seeds: pickSeeds(10, SEED_BASES[2] + 500),
  builders: [
    r => { const k = r.nz(-5, 5) || 2;
      return { q: `Differentiate $f(x) = \\sin(${k}x)$ — answer like "5cos(5x)" (no spaces).`, a: intAnswer(k) + 'cos(' + intAnswer(k) + 'x)', d: D }; },
    r => { const k = r.nz(1, 5);
      return { q: `Differentiate $e^{${k}x}$ — answer like "3e^(3x)" (no spaces).`, a: intAnswer(k) + 'e^(' + intAnswer(k) + 'x)', d: D }; },
    r => { const k = r.nz(2, 6);
      return { q: `Differentiate $\\cos(${k}x)$ — answer like "-4sin(4x)" (no spaces).`, a: '-' + intAnswer(k) + 'sin(' + intAnswer(k) + 'x)', d: D }; },
    r => { const k = r.nz(2, 5);
      return { q: `Differentiate $\\ln(${k}x)$ — simplify first! Answer like "1/x" or "2/x".`, a: '1/x', d: D }; },
    r => { const n = r.int(2, 4), k = r.nz(1, 4);
      return { q: `Chain rule: differentiate $(${k}x)^{${n}}$ — answer like "12(3x)^3" style (no spaces).`, a: dec(n * Math.pow(k, n)) + '(' + k + 'x)^' + (n - 1), d: D }; },
    r => { const k = r.nz(1, 4);
      return { q: `Differentiate $f(x) = e^{${k}x}$. Now EVALUATE $f'(0)$.`, a: intAnswer(k), d: M }; },
    r => { const x = r.int(1, 3), k = r.int(1, 3);
      return { q: `Evaluate the derivative of $\\sin(${k}x)$ at $x = \\frac{\\pi}{${2 * k}}$ (where $${k}x = \\pi/2$). Enter the exact value (like "-1" or "0" or "3" — here it's $${k}\\cos(\\pi/2) = 0$).`, a: '0', d: M }; },
    r => { const k = r.nz(2, 5), x = r.int(1, 2);
      return { q: `Evaluate the derivative of $e^{${k}x}$ at $x = 1$ (decimal, 2 places).`, a: dec(k * Math.exp(k), 2), d: M }; },
    r => { const a = r.nz(2, 6);
      return { q: `Implicit differentiation of $x^2 + y^2 = 25$: differentiating gives $2x + 2yy' = 0$, so $y' = -\\dfrac{x}{y}$. At the point $(3, 4)$ on the circle, what is $y'$ as a fraction (e.g. "-3/4")?`, a: '-3/4', d: M }; },
    r => { const k = r.int(2, 4), x = r.int(1, 3);
      return { q: `Evaluate the derivative of $\\ln(${k}x)$ at $x = ${x}$ as a fraction like "1/3".`, a: frac(1, x), d: M }; },
    r => { const n = r.int(2, 3), k = r.nz(1, 3), x = r.int(1, 2);
      return { q: `Chain rule computation: $f(x) = (${k}x + 1)^{${n}}$. Compute $f'(0)$ — i.e. ${n}\\cdot(${k}\\cdot0+1)^{${n - 1}} \\cdot ${k}$.`, a: intAnswer(n * k), d: M }; },
    r => { const k = r.nz(2, 6);
      return { q: `Differentiate $f(x) = \\tan(${k}x)$ — answer like "4sec^2(4x)" (no spaces).`, a: intAnswer(k) + 'sec^2(' + intAnswer(k) + 'x)', d: M }; },
    r => { return { q: `Differentiate $\\ln(x^2 + 1)$ — answer like "2x/(x^2+1)", no spaces.`, a: '2x/(x^2+1)', d: M }; },
    r => { const k = r.nz(2, 5), x = r.int(1, 2);
      return { q: `Evaluate the derivative of $\\ln(x^2)$ at $x = ${x}$ — simplify to $2/x$ first. Fraction or decimal.`, a: dec(2 / x), d: M }; },
    r => { const n = r.int(2, 4), k = r.nz(2, 4), x = r.int(1, 2);      return { q: `Chain rule twice: $f(x) = \\sin((${k}x)^{${n}})$. Its derivative has the form $f'(x) = \\cos((${k}x)^{${n}})\\cdot C$ for some positive integer constant $C$. Enter $C$.`, a: intAnswer(n * Math.pow(k, n)), d: H }; },
    r => { const k = r.nz(2, 4);
      return { q: `Implicit: for $x^2 + xy = ${k}$, differentiate: $2x + y + xy' = 0$, so $y' = -\\frac{2x+y}{x}$. At $(1, y)$ with $1 + y = ${k}$, so $y = ${k - 1}$. Compute $y'$ at $x=1$ (decimal or fraction).`, a: dec(-(2 + (k - 1))), d: H }; },
    r => { const k = r.nz(2, 5);
      return { q: `Product rule: $f(x) = x^2 e^{x}$ gives $f'(x) = 2x e^x + x^2 e^x$. Compute $f'(1)$ (decimal, 3 places).`, a: dec(2 * Math.E + Math.E, 3), d: H }; },
    r => { const k = r.int(1, 4);
      return { q: `Second derivative: $f(x) = \\sin(${k}x)$ has $f''(x) = -${k * k}\\sin(${k}x)$. So $f''(0) = 0$. Then what is $f'(0)$? $$ — it is $${k}\\cos(0)$`, a: intAnswer(k), d: H }; },
    r => { const x = r.int(1, 3), k = r.int(2, 4);
      return { q: `Evaluate the derivative of $\\ln(${k}x + 1)$ at $x = ${x}$ (decimal 3 places or fraction).`, a: dec(k / (k * x + 1)), d: H }; },
    r => { const n = r.int(2, 3);
      return { q: `Chain: $f(x) = \\sqrt{${n}x + 1} = (${n}x+1)^{1/2}$. Compute $f'(0)$ as a fraction (e.g. "3/2" or "1/2").`, a: frac(n, 2), d: H }; },
  ],
});

/* ─────────────── CALC U4 — Applications of Derivatives ─────────────── */
addC({
  id: 4, title: 'Applications of Derivatives', course: C, seeds: pickSeeds(10, SEED_BASES[3] + 500),
  builders: [
    r => { const h = r.nz(1, 6);
      return { q: `Critical numbers: $f(x) = (x ${sgn(-h)})^2$. Its ONLY critical number is $x = ?$`, a: intAnswer(h), d: D }; },
    r => { const a = r.nz(1, 4), b = r.nz(1, 4);      return { q: `A rectangle has width $${a}$ and height $${b}$. Its area is $A = ab$. If the width grows at $2$/s while the height is fixed, what is $\\frac{dA}{dt}$ (a number)?`, a: intAnswer(2 * b), d: D }; },
    r => { return { q: `L'Hôpital: evaluate $\\lim_{x\\to 0} \\dfrac{\\sin x}{x}$ using derivatives of top and bottom.`, a: '1', d: D }; },
    r => { const h = r.nz(1, 6), k = r.nz(1, 6);
      return { q: `The vertex (minimum) of $y = (x ${sgn(-h)})^2 ${sgn(-k)}$ is at $x = h$. Enter $h$.`, a: intAnswer(h), d: D }; },
    r => { const c = r.nz(1, 5), b = r.nz(1, 6);
      return { q: `Optimization: of all rectangles with perimeter $${4 * (c + b)}$, the square of side $${c + b}$ has max area. Compute that max area.`, a: intAnswer((c + b) ** 2), d: M }; },
    r => { const a = r.nz(2, 5);      return { q: `First-derivative test: $f(x) = x^3 - ${3 * a}x$ has critical numbers $x = \\pm${a}$. At $x = ${a}$ there is a local minimum. What is $f(${a})$?`, a: intAnswer(a ** 3 - 3 * a * a), d: M }; },
    r => { const n = r.int(2, 6);
      return { q: `A cube's volume is $V = s^3$. If $s = 2$ and $\\frac{ds}{dt} = 3$, then $\\frac{dV}{dt} = 3s^2 \\cdot \\frac{ds}{dt}$. Compute it.`, a: intAnswer(3 * 4 * 3), d: M }; },
    r => { const c = r.nz(1, 5);
      return { q: `Inflection point: $f(x) = x^3$ changes concavity at $x = 0$. Now $f(x) = (x ${sgn(-c)})^3$: inflection at $x = ?$`, a: intAnswer(c), d: M }; },
    r => { return { q: `Evaluate $\\lim_{x\\to 0} \\dfrac{1 - \\cos x}{x}$ via L'Hôpital (differentiate top and bottom).`, a: '0', d: M }; },
    r => { const c = r.nz(1, 4);
      return { q: `Related rates: a ladder against a wall satisfies $x^2 + y^2 = 25$. At the moment $x = 3$, $y = 4$, the base slides with $\\frac{dx}{dt} = 2$. Compute $\\frac{dy}{dt} = -\\frac{x\\,dx/dt}{y}$ (decimal).`, a: dec(-1.5), d: M }; },
    r => { const a = r.int(2, 6);
      return { q: `A particle has position $s(t) = t^2$; velocity $v = 2t$. At $t = ${a}$, what is $v$?`, a: intAnswer(2 * a), d: M }; },
    r => { const a = r.nz(1, 4), b = r.nz(1, 4);
      return { q: `Circumference-based: a circle's radius grows at 1 cm/s. $C = 2\\pi r$, so $\\frac{dC}{dt} = 2\\pi \\frac{dr}{dt}$. Ignoring $\\pi$ (enter the coefficient only): the rate is $2$. If instead $r$ grows at 3 cm/s, the coefficient is what?`, a: '6', d: M }; },
    r => { const c = r.nz(1, 5);
      return { q: `Second-derivative test: $f(x) = x^2$ has $f'' = 2$ everywhere, so every critical point is a min. For $f(x) = (x ${sgn(-c)})^2$, $f''$ is what (a number)?`, a: '2', d: M }; },
    r => { const n = r.int(2, 4);
      return { q: `Acceleration: $s(t) = t^{${n}}$ gives $a(t) = n(n-1)t^{n-2} = ${n}\\cdot${n - 1}t^{${n - 2}}$. At $t = 1$, $a = ?$`, a: intAnswer(n * (n - 1)), d: H }; },
    r => { return { q: `The line tangent to $y = x^2$ at $(3, 9)$ is $y = 6x + b$. Find $b$.`, a: '-9', d: H }; },
    r => { const p = r.nz(1, 5);
      return { q: `An open-top box from a $${10}\\times${10}$ sheet with corner squares of side $s$ has $V(s) = s(10-2s)^2$. At $s = 1$, $V = ?$`, a: intAnswer(64), d: H }; },
    r => { const a = r.nz(1, 4);      return { q: `Mean value theorem: $f(x) = x^2$ on $[0, ${2 * a}]$ has average slope $\\frac{f(b)-f(a)}{b-a} = ${2 * a}$. Find the $c$ in $[0, ${2 * a}]$ where $f'(c) = ${2 * a}$.`, a: intAnswer(a), d: H }; },
    r => { const r0 = r.int(2, 6), dr = r.nz(1, 3);
      return { q: `Related rates: air is pumped into a spherical balloon, so the radius grows at ${dr} cm/s. When $r = ${r0}$, use $\\frac{dV}{dt} = 4\\pi r^2 \\cdot \\frac{dr}{dt}$. Dropping the $\\pi$ factor, the coefficient is what?`, a: intAnswer(4 * r0 * r0 * dr), d: M }; },
    r => { const h = r.nz(1, 3);
      return { q: `Maximize $A(x) = x(10 - x)$ style: for $A(x) = x(${h * 2} - x)$ on $[0, ${h * 2}]$, find the maximum value of $A$.`, a: intAnswer(h * h), d: H }; },
    r => { return { q: `Curve sketching: $f(x) = x^3 - 3x$ has local max at $x = -1$ and local min at $x = 1$. What is $f(-1)$? ($(-1)^3 - 3(-1) = 2$)`, a: '2', d: H }; },
  ],
});

/* ─────────────── CALC U5 — Integrals ─────────────── */
addC({
  id: 5, title: 'Integrals', course: C, seeds: pickSeeds(10, SEED_BASES[4] + 500),
  builders: [
    r => { const a = r.nz(-6, 6), n = r.int(1, 4);
      const up = n + 1, coef = frac(a, up);
      return { q: `Integrate $\\int ${a === 1 ? '' : a === -1 ? '-' : a}x^{${n}}\\,dx$ — answer like "${coef}x^${up}+C" (no spaces; omit the 1 coefficient: "x^2+C").`, a: (coef === '1' ? '' : coef) + 'x^' + up + '+C', d: D }; },
    r => { return { q: `Integrate $\\int 5\\,dx$ — answer like "5x+C".`, a: '5x+C', d: D }; },
    r => { const a = r.nz(1, 6), b = r.int(1, 3);
      const ans = a * b;
      return { q: `Evaluate $\\int_0^{${b}} ${a}\\,dx$.`, a: intAnswer(ans), d: D }; },
    r => { const a = r.nz(1, 5), n = r.int(1, 3), b = r.int(1, 2);
      const up = n + 1;
      const val = a * Math.pow(b, up) / up;
      return { q: `Evaluate $\\int_0^{${b}} ${a}x^{${n}}\\,dx$ (decimal or fraction).`, a: dec(val), d: D }; },
    r => { const a = r.nz(1, 8);
      return { q: `What is $\\int ${a}\\,dx$ evaluated from $0$ to $0$? (Any definite integral from $a$ to $a$ is 0.)`, a: '0', d: D }; },
    r => { const k = r.nz(-5, 5);
      return { q: `If $F'(x) = ${k}$, then $F(x)$ is linear with slope $${k}$. What is $F(x)$'s derivative? (i.e. differentiate the antiderivative.)`, a: intAnswer(k), d: D }; },
    r => { return { q: `Compute $\\frac{d}{dx}\\int_0^x \\cos t\\,dt$ (Fundamental Theorem).`, a: 'cos(x)', d: M }; },
    r => { const a = r.nz(2, 6), b = r.int(1, 3);
      return { q: `Evaluate $\\int_0^{${b}} ${a}x\\,dx$.`, a: dec(a * b * b / 2), d: M }; },
    r => { const a = r.nz(2, 5), b = r.int(1, 3);
      return { q: `u-substitution: $\\int ${a}x\\cdot e^{x^2}$ — set $u = x^2$: $\\frac{${a}}{2}\\int e^u du = \\frac{${a}}{2}e^{x^2} + C$. Evaluate $\\left.\\frac{${a}}{2}e^{x^2}\\right|_0^{1}$ minus meaning at $x=1$ minus at $x=0$: compute to 3 decimals.`, a: dec(a / 2 * (Math.E - 1), 3), d: M }; },
    r => { const a = r.nz(1, 4);
      return { q: `Definite integral as area: $\\int_0^{\\pi} \\sin x\\,dx = 2$ always. What is $\\int_0^{\\pi} ${a}\\sin x\\,dx$?`, a: intAnswer(2 * a), d: M }; },
    r => { const n = r.int(1, 4), b = r.int(1, 3);
      return { q: `Average value: for $f(x) = x^{${n}}$ on $[0, ${b}]$, the average is $\\frac{1}{b}\\int_0^b x^n dx = \\frac{b^n}{n+1}$. Compute it (decimal).`, a: dec(Math.pow(b, n) / (n + 1)), d: M }; },
    r => { const a = r.nz(2, 5), c = r.nz(1, 4);
      return { q: `Antiderivative with initial condition: $F'(x) = ${a}x$, $F(0) = ${c}$. Then $F(x) = \\frac{${a}}{2}x^2 + C$ with $C = ?$`, a: intAnswer(c), d: M }; },
    r => { return { q: `Integrate $\\int \\frac{1}{x}\\,dx$ for $x > 0$ — answer like "ln(x)+C".`, a: 'ln(x)+C', d: M }; },
    r => { const a = r.nz(2, 6), b = r.int(2, 4);
      return { q: `Evaluate $\\int_1^{${b}} ${a}\\,dx$ — subtract: $${a}(${b} - 1)$.`, a: intAnswer(a * (b - 1)), d: M }; },
    r => { const n = r.int(2, 3), b = r.int(2, 3);
      return { q: `FTC part 1: $\\frac{d}{dx}\\int_0^x t^{${n}}\\,dt = ?$ — answer like "x^2" for $n=1$; here enter the general power form like "x^${n}".`, a: 'x^' + n, d: M }; },
    r => { const a = r.nz(2, 5), b = r.int(1, 2);
      const up = 2, val = a * Math.pow(b, up) / up - a * 0;
      return { q: `Evaluate $\\int_0^{${b}} ${a}x\\,dx$ (decimal).`, a: dec(val), d: H }; },
    r => { const k = r.nz(2, 6);
      return { q: `FTC: $\\int_${k}^{${k}} \\sqrt{x}\\,dx = ?$ (same bounds!)`, a: '0', d: H }; },
    r => { const a = r.nz(2, 4), b = r.int(1, 2);
      return { q: `Evaluate $\\int_0^{${b}} ${a}x^2\\,dx$ (decimal or fraction).`, a: dec(a * b ** 3 / 3), d: H }; },
    r => { return { q: `Net signed area: $\\int_{-1}^{1} x\\,dx = ?$ (odd function symmetry!)`, a: '0', d: H }; },
    r => { const c = r.nz(2, 4);
      return { q: `u-substitution: $\\int_0^{${c}} 2x\\sqrt{x^2+1}\\,dx$ becomes $\\int_1^{${c * c + 1}} \\sqrt{u}\\,du = \\frac{2}{3}u^{3/2}\\Big|_1^{${c * c + 1}}$ with $u = x^2 + 1$. Compute its value (3 decimals).`, a: dec(2 / 3 * (Math.pow(c * c + 1, 1.5) - 1), 3), d: H }; },
  ],
});

/* ─────────────── CALC U6 — Differential Equations & Growth Models ─────────────── */
addC({
  id: 6, title: 'Differential Equations & Growth Models', course: C, seeds: pickSeeds(10, SEED_BASES[5] + 500),
  builders: [
    r => { const k = r.nz(1, 4);
      return { q: `The differential equation $y' = ${k}$ says $y$ grows linearly. The general solution is $y = ${k}x + C$. If $y(0) = 5$, what is $C$?`, a: '5', d: D }; },
    r => { const k = r.nz(1, 3);
      return { q: `Solve $y' = ky$: $y = Ce^{kx}$. If $y(0) = ${2 * k}$, then $C = ?$`, a: intAnswer(2 * k), d: D }; },
    r => { return { q: `Exponential growth: $y = 5e^{0.5x}$ has initial value (at $x=0$) of what?`, a: '5', d: D }; },
    r => { const P0 = r.pick([100, 200, 500]);
      return { q: `A population grows exponentially: $P(t) = P_0 e^{rt}$ with $P_0 = ${P0}$. At $t = 0$, what is $P$?`, a: intAnswer(P0), d: D }; },
    r => { return { q: `Half-life: with $r = -\\ln 2 / T$, if $T = 10$ years then $r \\approx -0.0693$. The DECAY RATE magnitude to 4 decimal places (e.g. 0.0693) is what?`, a: '0.0693', d: D }; },
    r => { const k = r.nz(1, 3), y0 = r.int(2, 9);
      return { q: `Separable: $\\frac{dy}{dx} = ky$ with $y(0) = ${y0}$. The solution is $y = Ce^{kx}$, so $C = y(0) = ${y0}$. What is $y(1)$ (decimal 3 places, i.e. $${y0}e^{${k}}$)?`, a: dec(y0 * Math.exp(k)), d: M }; },
    r => { const t = r.int(1, 3), r10 = r.pick([5, 10, 20]), A0 = 100 * r.int(1, 4);
      return { q: `Continuous compounding: $A = Pe^{rt}$ with $P = ${A0}$, $r = ${r10 / 100}$, $t = ${t}$. Compute $A$ to 2 decimals.`, a: dec(A0 * Math.exp(r10 / 100 * t), 2), d: M }; },
    r => { const y0 = r.int(10, 100), k = r.nz(1, 3);
      return { q: `An exponential model $y = ${y0}e^{${k}x}$ grows by a factor of $e^{${k}}$ each unit of $x$. Compute that factor (decimal, 3 places).`, a: dec(Math.exp(k)), d: M }; },
    r => { const k = r.nz(1, 4), c = r.nz(1, 5);
      return { q: `Solve the IVP $y' = ${k}x$, $y(0) = ${c}$: integrate to $y = \\frac{${k * c > k ? '' : ''}${''}}{2}x^2 + C$ with $C = ${c}$. Then $y(1) = \\frac{${k}}{2} + ${c}$. Enter it (decimal).`, a: dec(k / 2 + c), d: M }; },
    r => { const T = r.pick([5, 10, 20]), A0 = r.pick([40, 80, 160]);
      const t = 2 * T;
      return { q: `A sample of $${A0}$g decays with half-life $${T}$ years. After $${t}$ years (two half-lives), how many grams remain?`, a: dec(A0 / 4), d: M }; },
    r => { const k = r.nz(1, 3);
      return { q: `The differential equation $\\frac{dP}{dt} = kP$ describes exponential growth. If $k = ${k}$ and $P(0) = 10$, then $P(t) = 10e^{${k}t}$. What is $P'(0)$? ($= k\\cdot10$)`, a: intAnswer(10 * k), d: M }; },
    r => { return { q: `The general solution of $y'' = 0$ is $y = mx + b$. How many constants (integrate twice)?`, a: '2', d: M }; },
    r => { const k = r.nz(1, 4), y0 = r.int(2, 8);
      return { q: `Doubling: a quantity starts at $${y0}$ and doubles every unit of time. What is its value after $3$ units (three doublings)?`, a: intAnswer(y0 * 8), d: M }; },
    r => { const k = r.nz(1, 3), x0 = r.int(1, 3), y0 = r.int(1, 9);
      return { q: `Separable equation $\\frac{dy}{dx} = \\frac{x}{y}$ gives $y\\,dy = x\\,dx$, so $\\frac{y^2}{2} = \\frac{x^2}{2} + C$. With $y(${x0}) = ${y0}$: $C = \\frac{${y0 * y0} - ${x0 * x0}}{2}$. Enter $C$ (decimal or fraction).`, a: dec((y0 * y0 - x0 * x0) / 2), d: H }; },
    r => { const k = r.nz(1, 3), y0 = r.int(5, 20);
      return { q: `Logistic-ish (just exponential here): $y = y_0 e^{kt}$ with $y_0 = ${y0}$, $k = ${k}$. The value doubles at $t = \\frac{\\ln 2}{k}$ (decimal 3 places).`, a: dec(Math.LN2 / k), d: H }; },
    r => { return { q: `The solution to $y' = y$ with $y(0) = 1$ is $y = e^x$. What is $y(1)$ to 3 decimals?`, a: dec(Math.E), d: H }; },
    r => { const k = r.nz(1, 5), A0 = r.int(1, 9) * 10;
      return { q: `Decay model: $A(t) = ${A0}e^{-${k}t}$. At $t = 0$, what is $A$?`, a: intAnswer(A0), d: H }; },
    r => { const k = r.nz(1, 4);
      return { q: `A tank drains so that $\\frac{dV}{dt} = -k\\sqrt{V}$ — hard analytic form; skip: with $k = ${k}$, at $V = 4$ the instantaneous rate is $-${k}\\sqrt{4}$. Compute it.`, a: intAnswer(-2 * k), d: H }; },
    r => { const y0 = r.int(1, 9), k = r.nz(1, 3), t = r.int(2, 3);
      return { q: `Bacterial growth: $N = N_0\\cdot2^{t}$ per hour. If $N_0 = ${y0}$ and $t = ${t}$ hours, $N = ?$ (integer)`, a: intAnswer(y0 * Math.pow(2, t)), d: H }; },
    r => { const k = r.nz(1, 3), c = r.nz(1, 4);
      return { q: `Integrate $y' = e^{${k}x}$: $y = \\frac{1}{${k}}e^{${k}x} + C$. If $C = \\frac{1}{${k}}$, what is $y(0) = \\frac{2}{${k}}$? (decimal, 3 places)`, a: dec(2 / k), d: H }; },
  ],
});

/* ─────────────── CALC U7 — Applications of Integration ─────────────── */
addC({
  id: 7, title: 'Applications of Integration', course: C, seeds: pickSeeds(10, SEED_BASES[6] + 500),
  builders: [
    r => { const a = r.int(1, 4);
      return { q: `Area between $y = x$ and the $x$-axis on $[0, ${a}]$ is $\\dfrac{${a * a}}{2}$ (a triangle!). Compute it (decimal).`, a: dec(a * a / 2), d: D }; },
    r => { const R0 = r.int(1, 4);
      return { q: `Area of a circle of radius $${R0}$ is $\\pi R^2$. Ignoring $\\pi$ (enter the COEFFICIENT of $\\pi$), what is it?`, a: intAnswer(R0 * R0), d: D }; },
    r => { const b = r.int(2, 5);
      return { q: `Area under $y = 2x$ on $[0, ${b}]$: the triangle doubles, so area $= b^2$. Compute (integer).`, a: intAnswer(b * b), d: D }; },
    r => { const h = r.int(2, 6);
      return { q: `Average value of $f(x) = x$ on $[0, ${h}]$ is $\\frac{h}{2} = ?$ (decimal or fraction)`, a: dec(h / 2), d: D }; },
    r => { const a = r.int(1, 4);
      return { q: `Area between $y = x^2$ and the $x$-axis on $[0, ${a}]$ is $\\dfrac{a^3}{3} = \\dfrac{${a ** 3}}{3}$. Enter as decimal.`, a: dec(a ** 3 / 3), d: D }; },
    r => { const h = r.int(2, 5);
      return { q: `Area under $y = \\sqrt{x}$ on $[0, ${h * h}]$: $\\int_0^{${h * h}} x^{1/2}dx = \\dfrac{2}{3}(${h * h})^{3/2} = \\dfrac{${2 * h ** 3}}{3}$. Enter as decimal.`, a: dec(2 * h ** 3 / 3), d: M }; },
    r => { const a = r.int(2, 6);
      return { q: `A square-based pyramid with base area 9 and height $${a}$ has $V = \\frac{1}{3}(9)(${a})$. Compute.`, a: intAnswer(3 * a), d: M }; },
    r => { const R = r.int(1, 5);
      return { q: `Disk method: rotating $y = \\sqrt{x}$ about the $x$-axis on $[0, ${R * R}]$ gives $V = \\pi\\int_0^{${R * R}} x\\,dx = \\pi\\cdot\\dfrac{(${R * R})^2}{2}$. Coefficient of $\\pi$ (decimal).`, a: dec(R ** 4 / 2), d: M }; },
    r => { const b = r.int(1, 3);
      return { q: `Area between $y = x^2$ and $y = ${b}x$ on $[0, ${b}]$ (they cross at $x = ${b}$): area $= \\int_0^{${b}}(${b}x - x^2)dx = \\dfrac{${b ** 3}}{6}$. Compute (decimal).`, a: dec(b ** 3 / 6), d: M }; },
    r => { const T = r.int(1, 3);
      return { q: `Accumulation: water flows in at a constant $${T}$ gallons/min. After 10 minutes, how many gallons total?`, a: intAnswer(10 * T), d: M }; },
    r => { const a = r.int(2, 6);
      return { q: `Average value of $f(x) = x^2$ on $[0, ${a}]$ is $\\dfrac{a^2}{3} = \\dfrac{${a * a}}{3}$. Enter as decimal.`, a: dec(a * a / 3), d: M }; },
    r => { return { q: `Disk method on $[0, 4]$ for $y = \\sqrt{x}$: each disk has area $\\pi x$, so $V = \\pi\\int_0^4 x\\,dx$. What is the coefficient of $\\pi$ in $V$?`, a: '8', d: M }; },
    r => { return { q: `The arc length of a QUARTER of the unit circle is $\\frac{\\pi}{2}$. Enter "pi/2" or the decimal (3 places).`, a: 'pi/2', d: M }; },
    r => { return { q: `What is $\\int_0^1 (x - x^2)\\,dx$ as a fraction? (These curves cross at 0 and 1.)`, a: '1/6', d: M }; },
    r => { const a = r.int(2, 5);
      return { q: `Area between $y = ${a}x$ and $y = x$ on $[0, 1]$: $\\int_0^1 (${a - 1})x\\,dx = \\dfrac{${a - 1}}{2}$. Enter as decimal.`, a: dec((a - 1) / 2), d: H }; },
    r => { const R = r.int(2, 5);
      return { q: `Shell method: rotating $y = x$ about the $y$-axis on $[0, ${R}]$: $V = 2\\pi\\int_0^{${R}} x^2 dx = 2\\pi\\cdot\\dfrac{${R ** 3}}{3}$. Coefficient of $\\pi$ (decimal).`, a: dec(2 * R ** 3 / 3), d: H }; },
    r => { const a = r.int(2, 4);
      return { q: `The horizontal line $y = ${a}$ rotated about the $x$-axis on $[0, 1]$ makes a cylinder: $V = \\pi\\cdot${a * a}\\cdot1$. Coefficient of $\\pi$?`, a: intAnswer(a * a), d: H }; },
    r => { const b = r.int(2, 4);
      return { q: `Area between $y = ${b}$ and $y = x^2$ (they meet where $x^2 = ${b}$): area $= \\dfrac{4\\cdot${b}\\sqrt{${b}}}{3}$. Enter to 3 decimals.`, a: dec(4 * b * Math.sqrt(b) / 3), d: H }; },
    r => { return { q: `Symmetry shortcut: $\\int_{-2}^{2} x^3\\,dx = ?$ (odd function!)`, a: '0', d: H }; },
    r => { const k = r.int(2, 5), c = r.int(1, 3);
      return { q: `Accumulation: $F(x) = \\int_0^x ${k}t\\,dt = \\dfrac{${k}x^2}{2}$. At $x = ${c}$, $F = ?$ (decimal).`, a: dec(k * c * c / 2), d: H }; },
  ],
});

/* ─────────────── CALC U8 — Sequences & Series (BC) ─────────────── */
addC({
  id: 8, title: 'Sequences & Series (BC)', course: C, seeds: pickSeeds(10, SEED_BASES[7] + 500),
  builders: [
    r => { const a = r.int(1, 5), rr = r.pick([0.5, 1 / 3]);
      return { q: `Geometric series with $a = ${a}$ and $r = ${dec(rr)}$. It converges to $\\dfrac{a}{1-r}$. Compute the sum (decimal, 3 places).`, a: dec(a / (1 - rr)), d: D }; },
    r => { return { q: `Does $\\sum \\frac{1}{n}$ (the harmonic series) converge or diverge?`, a: 'diverges', d: D }; },
    r => { return { q: `What is the radius of convergence of $\\sum \\frac{x^n}{n!}$? (answer: a word)`, a: 'infty', d: D }; },
    r => { return { q: `The 2nd-degree Taylor polynomial of $e^x$ at 0 is $T_2(x) = 1 + x + \\frac{x^2}{2}$. Evaluate $T_2(1)$ (decimal).`, a: '2.5', d: D }; },
    r => { return { q: `For $r = 0.9$, does $\\sum (0.9)^n$ converge or diverge?`, a: 'converges', d: D }; },
    r => { return { q: `The power series $\\sum x^n$ represents $\\frac{1}{1-x}$. What is its radius of convergence?`, a: '1', d: D }; },
    r => { return { q: `Using $\\ln(1+x) \\approx x - \\frac{x^2}{2}$ with $x = 0.1$, estimate $\\ln(1.1)$ (decimal, 3 places).`, a: dec(0.095), d: M }; },
    r => { return { q: `p-series $\\sum \\frac{1}{n^p}$ converges for $p > 1$. Does $p = 1.5$ converge or diverge?`, a: 'converges', d: M }; },
    r => { const a = r.int(2, 5), rr = r.pick([0.5, 0.25]);
      return { q: `A geometric series starts at $a_1 = ${a}$ with ratio $r = ${dec(rr)}$. Sum $= \\dfrac{${a}}{1 - ${dec(rr)}}$ (decimal, 3 places).`, a: dec(a / (1 - rr)), d: M }; },
    r => { return { q: `Does the alternating series $\\sum (-1)^n\\frac{1}{n}$ converge or diverge? (Alternating series test.)`, a: 'converges', d: M }; },
    r => { return { q: `Maclaurin series of $\\cos x$: $1 - \\frac{x^2}{2} + \\cdots$. Evaluate the 2nd-degree approximation at $x = 0.5$ (decimal, 4 places).`, a: dec(0.875), d: M }; },
    r => { return { q: `Ratio test on $\\sum \\frac{x^n}{n!}$ gives limit 0 for every $x$. What is the radius of convergence? (a word)`, a: 'infty', d: M }; },
    r => { return { q: `The telescoping series $\\sum_{n=1}^{\\infty}\\left(\\frac{1}{n} - \\frac{1}{n+1}\\right)$ equals what?`, a: '1', d: M }; },
    r => { return { q: `Term test: if $\\sum a_n$ converges, what must $\\lim_{n\\to\\infty} a_n$ equal?`, a: '0', d: M }; },
    r => { return { q: `Approximating $\\sqrt{e}$ with $T_2(x) = 1 + x + \\frac{x^2}{2}$ at $x = 0.5$: the true value of $\\sqrt{e}$ is what (3 decimals)?`, a: dec(Math.sqrt(Math.E), 3), d: H }; },
    r => { return { q: `The power series for $e^{-x}$ comes from substituting $-x$. Its radius of convergence is what? (a word)`, a: 'infty', d: H }; },
    r => { const k = r.int(2, 8);
      return { q: `A geometric series with first term 1 and ratio $\\frac{1}{${k}}$ converges to $\\dfrac{${k}}{${k - 1}}$. Enter as a decimal (3 places).`, a: dec(k / (k - 1)), d: H }; },
    r => { return { q: `The interval of convergence of $\\sum \\frac{(x-2)^n}{n}$ is $[1, 3)$. What is its LEFT endpoint?`, a: '1', d: H }; },
    r => { const n = r.int(2, 5);
      return { q: `Partial sums: $S_n = \\sum_{k=1}^{n} k = \\dfrac{n(n+1)}{2}$. At $n = ${n}$, $S_{${n}} = ?$`, a: intAnswer(n * (n + 1) / 2), d: H }; },
    r => { return { q: `Does $\\sum \\frac{1}{n^2}$ converge or diverge? (p-series, $p = 2$.)`, a: 'converges', d: H }; },
  ],
});

/* ─────────────── CALC U9 — Polar & Parametric Curve Calculus ─────────────── */
addC({
  id: 9, title: 'Polar & Parametric Curve Calculus', course: C, seeds: pickSeeds(10, SEED_BASES[8] + 500),
  builders: [
    r => { const p = r.int(1, 3);
      return { q: `Parametric slope: $x = t$, $y = t^{${p + 1}}$. Then $\\dfrac{dy}{dx} = {${p + 1}}t^{${p}}$. At $t = 1$, the slope is what?`, a: intAnswer(p + 1), d: D }; },
    r => { return { q: `Polar area: the area inside $r = 1$ (unit circle) is $\\pi$. What is the area inside $r = 2$? (like "4pi" or "3/4pi")`, a: '4pi', d: D }; },
    r => { const k = r.int(2, 5), t0 = r.int(1, 3);
      return { q: `Parametric: $x = ${k}t$, $y = t^2$. Slope $= \\dfrac{2t}{${k}}$. At $t = ${t0}$, compute the slope (decimal).`, a: dec(2 * t0 / k), d: D }; },
    r => { const rr = r.int(2, 5);
      return { q: `The polar circle $r = ${rr}$ becomes $x^2 + y^2 = ?$ in Cartesian (enter the number).`, a: intAnswer(rr * rr), d: D }; },
    r => { return { q: `Second derivative (parametric): $x = t^2$, $y = t^3$ gives $\\dfrac{dy}{dx} = \\dfrac{3t}{2}$ and $\\dfrac{d^2y}{dx^2} = \\dfrac{3}{4t}$. At $t = 2$, compute it (decimal).`, a: dec(3 / 8), d: M }; },
    r => { return { q: `Polar area: for $r = \\theta$ on $[0, \\pi]$, $A = \\dfrac{1}{2}\\int_0^{\\pi} \\theta^2 d\\theta = \\dfrac{\\pi^3}{6}$. Enter as a decimal (3 places; $\\pi^3 \\approx 31.006$).`, a: dec(Math.pow(Math.PI, 3) / 6, 3), d: M }; },
    r => { const k = r.int(1, 5);
      return { q: `Parametric speed: $x' = ${k}$, $y' = 2t$; at $t = 1$, speed $= \\sqrt{${k * k} + 4}$ (3 decimals or "sqrt(N)").`, a: isPerfectSquareTimes(k * k + 4) ? intAnswer(Math.sqrt(k * k + 4)) : 'sqrt(' + (k * k + 4) + ')', d: M }; },
    r => { const k = r.int(1, 3);
      return { q: `Parametric derivative: $x = e^t$, $y = e^{${2 * k}t}$ gives $\\dfrac{dy}{dx} = ${2 * k}e^{${2 * k - 1}t}$. At $t = 0$, the slope is what?`, a: intAnswer(2 * k), d: M }; },
    r => { const rr = r.int(1, 4);
      return { q: `The polar curve $r = ${rr}\\cos\\theta$ traces a circle of radius $\\frac{${rr}}{2}$. Its area is $\\dfrac{\\pi${rr * rr}}{4}$. Coefficient of $\\pi$ (decimal).`, a: dec(rr * rr / 4), d: M }; },
    r => { const k = r.int(1, 3), m = r.nz(1, 3) * (r.int(1, 2) === 1 ? 1 : -1);
      const s2 = k * k + m * m;
      return { q: `Parametric velocity: $x' = ${k}$, $y' = ${m}$ (constants). Speed $= \\sqrt{${s2}}$ — enter as "sqrt(N)" reduced, or the integer if perfect.`, a: isPerfectSquareTimes(s2) ? intAnswer(Math.sqrt(s2)) : 'sqrt(' + s2 + ')', d: M }; },
    r => { return { q: `The slope of the polar circle $r = 1$ at $\\theta = \\frac{\\pi}{4}$ is $-\\cot\\theta$. Compute it (decimal or fraction).`, a: '-1', d: M }; },
    r => { const k = r.int(1, 5), T = r.int(1, 3);      return { q: `Arc length (parametric line): $x = t$, $y = ${k}t$ for $0 \\le t \\le ${T}$. Enter the length (3 decimals).`, a: dec(T * Math.sqrt(1 + k * k), 3), d: H }; },
    r => { const k = r.int(1, 5);
      return { q: `The polar curve $r = ${k}\\sec\\theta$ is the vertical line $x = ?$ (integer)`, a: intAnswer(k), d: H }; },
    r => { const k = r.int(1, 5), T = r.int(1, 3);
      return { q: `Parametric line $x = ${k}t$, $y = t$ on $[0, ${T}]$: length $= ${T}\\sqrt{${k * k} + 1}$. Enter as "sqrt(N)" reduced or integer (times the $${T}$ factor folded in: e.g. "$2sqrt(5)$" → use "2sqrt(5)" style or the decimal).`, a: isPerfectSquareTimes(k * k + 1) ? intAnswer(T * Math.sqrt(k * k + 1)) : (T === 1 ? 'sqrt(' + (k * k + 1) + ')' : intAnswer(T) + 'sqrt(' + (k * k + 1) + ')'), d: H }; },
    r => { const k = r.int(1, 4);
      return { q: `The polar rose $r = \\sin(${k}\\theta)$ has how many petals? (${k % 2 === 1 ? 'odd k → k petals' : 'even k → 2k petals'})`, a: intAnswer(k % 2 === 1 ? k : 2 * k), d: H }; },
    r => { const k = r.int(1, 3);
      return { q: `Parametric acceleration: $x = t^2$, $y = t^3$. At $t = ${k}$, acceleration is the vector $(2, 6t) = (2, ${6 * k})$. Its magnitude (3 decimals).`, a: dec(Math.sqrt(4 + 36 * k * k), 3), d: H }; },
    r => { return { q: `The polar curves $r = 1$ and $r = 1 + \\cos\\theta$ intersect where $\\cos\\theta = 0$. One intersection is the Cartesian point $(0, 1)$. What is its $y$-coordinate?`, a: '1', d: H }; },
    r => { const k = r.int(2, 4);
      return { q: `The parametric curve $x = \\cos(${k}t)$, $y = \\sin(${k}t)$ traces a circle. How many full loops does it make on $t \\in [0, 2\\pi)$?`, a: intAnswer(k), d: H }; },
    r => { const k = r.int(1, 4);
      return { q: `Polar annulus: area between $r = ${k + 1}$ and $r = ${k}$ is $\\pi\\left((${k + 1})^2 - ${k * k}\\right) = \\pi\\cdot${2 * k + 1}$. Coefficient of $\\pi$ (integer)?`, a: intAnswer(2 * k + 1), d: H }; },
    r => { const t1 = r.int(1, 3);
      return { q: `Integrating velocity: $v_x = 2t$, $v_y = 3t^2$, starting at the origin, gives position $x = t^2$, $y = t^3$. At $t = ${t1}$, what is $y$?`, a: intAnswer(t1 ** 3), d: H }; },
  ],
});

/* ─────────────── CALC U10 — Advanced Integration ─────────────── */
addC({
  id: 10, title: 'Advanced Integration', course: C, seeds: pickSeeds(10, SEED_BASES[9] + 500),
  builders: [
    r => { const n = r.int(1, 4);
      return { q: `By parts: $\\int x e^{${n}x}dx = \\dfrac{x}{${n}}e^{${n}x} - \\dfrac{1}{${n * n}}e^{${n}x} + C$. With $C$ chosen so $F(0) = 0$, $F(1) = \\dfrac{e^{${n}}}{${n}}$. Enter to 3 decimals.`, a: dec(Math.exp(n) / n, 3), d: D }; },
    r => { const a = r.int(2, 5);
      return { q: `Partial fractions: $\\dfrac{1}{x^2 - ${a * a}} = \\dfrac{A}{x-${a}} + \\dfrac{B}{x+${a}}$ with $A = \\dfrac{1}{${2 * a}}$, $B = -\\dfrac{1}{${2 * a}}$. What is $A + B$?`, a: '0', d: D }; },
    r => { return { q: `Improper integral: $\\int_1^\\infty \\dfrac{dx}{x^2}$ converges to what?`, a: '1', d: D }; },
    r => { return { q: `Does $\\int_1^\\infty \\dfrac{dx}{x}$ converge or diverge?`, a: 'diverges', d: D }; },
    r => { const n = r.int(2, 5);
      return { q: `By parts: $\\int \\ln x\\,dx = x\\ln x - x + C$. Compute $\\int_1^{${n}} \\ln x\\,dx = ${n}\\ln ${n} - ${n} + 1$ (3 decimals).`, a: dec(n * Math.log(n) - n + 1, 3), d: D }; },
    r => { return { q: `Trig substitution: $\\int \\dfrac{dx}{1 + x^2} = \\arctan x + C$. Evaluate $\\arctan(1)$ — enter "pi/4" or the decimal (3 places).`, a: 'pi/4', d: D }; },
    r => { const a = r.int(2, 4);
      return { q: `By-parts definite: $\\int_0^{${a}} x e^x dx = ${a}e^{${a}} - e^{${a}} + 1$. Compute (3 decimals).`, a: dec((a - 1) * Math.exp(a) + 1, 3), d: M }; },
    r => { return { q: `The improper integral $\\int_0^1 \\dfrac{dx}{\\sqrt{x}}$ converges. Its value?`, a: '2', d: M }; },
    r => { return { q: `Does $\\int_1^\\infty \\dfrac{dx}{x^{1.5}}$ converge or diverge? ($p = 1.5$.)`, a: 'converges', d: M }; },
    r => { const b = r.int(3, 5);
      return { q: `Partial fractions check: compute $\\dfrac12\\ln\\left(\\dfrac{(${b}-1)\\cdot 3}{${b}+1}\\right)$ (3 decimals).`, a: dec(0.5 * Math.log(3 * (b - 1) / (b + 1)), 3), d: M }; },
    r => { return { q: `Repeated by parts: $\\int x^2 e^x dx = (x^2 - 2x + 2)e^x + C$. With $C$ so that $F(0) = 0$, $F(1) = e - 2$ (3 decimals).`, a: dec(Math.E - 2, 3), d: M }; },
    r => { return { q: `The integrand of $\\int_{-1}^{1} \\dfrac{dx}{x^2}$ blows up at $x = 0$. Does the integral converge or diverge?`, a: 'diverges', d: M }; },
    r => { const a = r.int(2, 6);
      return { q: `Completing the square: $\\int \\dfrac{dx}{x^2 + 4a^2} = \\dfrac{1}{2a}\\arctan\\dfrac{x}{2a} + C$, with $a = ${a}$. What is $\\dfrac{1}{${2 * a}}$ as a decimal (3 places)?`, a: dec(1 / (2 * a), 3), d: M }; },
    r => { return { q: `By parts with trig: $\\int_0^{\\pi/2} x\\cos x\\,dx = \\dfrac{\\pi}{2} - 1$. Compute (3 decimals).`, a: dec(Math.PI / 2 - 1, 3), d: M }; },
    r => { return { q: `Does $\\int_2^\\infty \\dfrac{dx}{x \\ln x}$ converge or diverge? (Sub $u = \\ln x$.)`, a: 'diverges', d: M }; },
    r => { return { q: `By parts twice: $\\int e^x\\sin x\,dx = \\dfrac{e^x(\\sin x - \\cos x)}{2} + C$. Compute $\\int_0^{\\pi} e^x\\sin x\,dx = \\dfrac{e^{\\pi} + 1}{2}$ (3 decimals).`, a: dec((Math.pow(Math.E, Math.PI) + 1) / 2, 3), d: H }; },
    r => { return { q: `Improper comparison: $\\int_1^\\infty \\dfrac{dx}{x^2+1} = \\dfrac{\\pi}{4}$ (3 decimals).`, a: dec(Math.PI / 4, 3), d: H }; },
    r => { const n = r.int(2, 5);
      return { q: `Gamma function check: $\\int_0^\\infty x^{${n}} e^{-x} dx = ${n}!$ — compute it.`, a: intAnswer(factorial(n)), d: H }; },
    r => { return { q: `The improper integral $\\int_{-\\infty}^{\\infty} \\dfrac{dx}{1+x^2} = \\pi$. Enter "pi" or the decimal (3 places).`, a: 'pi', d: H }; },
    r => { return { q: `By parts with ln: $\\int_1^{e^2} \\ln x\,dx = [x\\ln x - x]_1^{e^2} = (2e^2 - e^2) - (0 - 1)$. Compute the final value (3 decimals).`, a: dec(Math.E ** 2 + 1, 3), d: H }; },
  ],
});

module.exports.PRECALC_UNITS = PRECALC_UNITS;
module.exports.CALC_UNITS = CALC_UNITS;
module.exports.ALL_UNITS = PRECALC_UNITS.concat(CALC_UNITS);
