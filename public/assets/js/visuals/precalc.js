import { V, S, R, n, STD, GEO, bare, range, rad } from './engine.js';
import { sgn, fr, paren } from '../topics/kit.js';
import { deg, ell } from './geo.js';

const { sin, cos, tan, PI, sqrt, abs, log } = Math;
export const piTex = (d) => { const f = fr(d, 180); return d === 0 ? '0' : f === '1' ? '\\pi' : f === '-1' ? '-\\pi' : /^-?\d+$/.test(f) ? `${f}\\pi` : f.replace(/\{(\d+)\}\{/, (_, a) => `{${a === '1' ? '' : a}\\pi}{`); };
const TR = [-0.8, 6.9, -2.5, 2.5];
const UC = bare(-2.3, 2.3, -1.5, 1.5);
const uc = (g) => g.seg(-2.3, 0, 2.3, 0, 'm').seg(0, -1.5, 0, 1.5, 'm').circle(0, 0, 1, 'm');
const polarGrid = (g, r) => { range(1, r).forEach((k) => g.circle(0, 0, k, 'grid')); range(0, 150, 30).forEach((a) => g.seg(-r * 2 * cos(rad(a)), -r * 2 * sin(rad(a)), r * 2 * cos(rad(a)), r * 2 * sin(rad(a)), 'grid')); return g; };
export const polarV = (h) => bare(-h * 1.5333, h * 1.5333, -h, h);
export { polarGrid };
const dots = (g, f, a, b, cls = 'a') => { range(a, b).forEach((k) => g.pt(k, f(k), cls)); return g; };
const sides = (g, a, b, C, x0 = 1, y0 = 0.5) => { const P = [[x0, y0], [x0 + a, y0], [x0 + b * cos(rad(C)), y0 + b * sin(rad(C))]]; g.poly(P).ang(x0, y0, 1, 0, C, 'b', `${C}°`).txt(x0 + a / 2, y0, a, '', 0, 17).txt((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2, b, '', -12, -4); return P; };

export default {
  domain: V(STD, [S('a', -5, 4, -2, 1, 'root starts'), S('b', -5, 6, 2, 1, 'denominator zero')], (g, { a, b }) => {
    g.fn((x) => (x < a || x === b ? NaN : sqrt(x - a) / (x - b))).vline(b, 'b dash').seg(a, 0, 7.6, 0, 'c thick').pt(a, 0, 'c'); if (b >= a) g.hole(b, 0, 'b');
    return R`$f(x) = \dfrac{\sqrt{x ${sgn(-a)}}}{x ${sgn(-b)}}$: domain $x ${b === a ? '>' : '\\ge'} ${a}$${b > a ? R`, $x \ne ${b}$` : ''}`.replace(/ [+-] 0/g, '');
  }, 'Two rules knock out inputs. The square root needs its inside to be at least $0$, which cuts off one side. The denominator removes a <b>single point</b>.', 'Make the domain simply $x \\ge 1$, with nothing else removed.', (s) => s.a === 1 && s.b < 1),

  transformations: V(STD, [S('h', -4, 4, 2, 1, 'h'), S('k', -3, 3, 1, 1, 'k'), S('a', -2, 2, 1, 0.5, 'a'), S('b', 0.5, 3, 1, 0.5, 'b')], (g, { a, b, h, k }) => {
    const lo = h - 2 / b, hi = h + 2 / b; g.path([[-2, 0], [0, 0], [1, 2], [2, 0]], 'm dash').path([[-2, 0], [0, 0], [1, 2], [2, 0]].map(([x, y]) => [x / b + h, a * y + k])).pt(h, k, 'b').arrow(0, 0, h, k, 'b dash');
    return R`$y = ${n(a)}\,f(${b === 1 ? `x ${sgn(-h)}` : `${n(b)}(x ${sgn(-h)})`}) ${sgn(k)}$, now from $x = ${n(lo)}$ to $${n(hi)}$`;
  }, 'Numbers <b>outside</b> $f$ act on heights, as you would expect. Numbers <b>inside</b> act on $x$ and work backwards: $b = 2$ squeezes to half the width.', 'Flip the shape and squeeze it to half width.', (s) => s.a < 0 && s.b === 2),

  'even-odd': V([-4, 4, -5, 5], [S('p', 1, 5, 2, 1, 'power'), S('x', 0.5, 1.5, 1, 0.25, 'x')], (g, { p, x }) => {
    const f = (t) => 0.6 * t ** p; g.fn(f).pt(x, f(x), 'b', 'f(x)').pt(-x, f(-x), 'c', 'f(−x)', p % 2 ? 9 : -48); if (p % 2) g.seg(x, f(x), -x, f(-x), 'm dash'); else g.seg(x, f(x), -x, f(-x), 'm dash').vline(0, 'b dash');
    return p % 2 ? R`$f(-x) = -f(x)$: <b>odd</b>, unchanged by a half turn about the origin` : R`$f(-x) = f(x)$: <b>even</b>, a mirror image across the $y$-axis`;
  }, 'Compare opposite inputs. Same height means the graph is a mirror image. Opposite heights mean you can spin it half a turn and nothing changes.', 'Show an odd function.', (s) => s.p % 2 === 1),

  increasing: V([-4, 4, -5, 5], [S('x', -2.5, 2.5, -2, 0.25, 'x')], (g, { x }) => {
    const f = (t) => t ** 3 / 1.5 - 2 * t, m = 2 * x * x - 2; g.fn(f, 'c', -4, -1).fn(f, 'b', -1, 1).fn(f, 'c', 1, 4).seg(x - 0.7, f(x) - 0.7 * m, x + 0.7, f(x) + 0.7 * m, 'm').pt(x, f(x), 'a').pt(-1, f(-1), 'm', 'max').pt(1, f(1), 'm', 'min', 6, 18);
    return m > 0 ? 'Walking right, you go <b>uphill</b>: increasing' : m < 0 ? 'Walking right, you go <b>downhill</b>: decreasing' : 'Flat for an instant: a local maximum or minimum';
  }, 'Read a graph from left to right, like walking a trail. Uphill parts are green, downhill parts orange. The switches are the maximum and minimum.', 'Stand on the local minimum.', (s) => s.x === 1),

  'ap-rates': V([-0.5, 7.2, -1, 13], [S('c', -1, 1, 1, 0.5, 'bend'), S('i', 0, 5, 1, 1, 'interval')], (g, { c, i }) => {
    const f = (x) => (c >= 0 ? 0 : 12) * abs(c) + (c ? c * x * x * 0.333 : 0) + (1 - abs(c)) * 1.8 * x, d = (k) => f(k + 1) - f(k); g.fn(f, 'a', 0, 6); range(0, 5).forEach((k) => g.seg(k, f(k), k + 1, f(k), 'm').seg(k + 1, f(k), k + 1, f(k + 1), k === i ? 'b thick' : 'm')); g.pt(i, f(i)).pt(i + 1, f(i + 1));
    return R`Rate here: $${n(d(i))}$. All rates: $${range(0, 5).map((k) => n(d(k), 1)).join(', \\;')}$ ${c > 0 ? '(increasing: concave up)' : c < 0 ? '(decreasing: concave down)' : '(constant: linear)'}`;
  }, 'Take equal steps and compare the climbs. Climbs that keep growing bend the graph <b>up</b>. Climbs that shrink bend it <b>down</b>. Equal climbs make a line.', 'Make all the rates equal.', (s) => s.c === 0),

  multiplicity: V([-4, 4, -6, 6], [S('k', 1, 5, 1, 1, 'multiplicity')], (g, { k }) => {
    g.fn((x) => (x - 1) ** k * (x + 2.5) * 0.5).pt(1, 0, k % 2 ? 'b' : 'c').pt(-2.5, 0, 'm').circle(1, 0, 0.9, 'm dash');
    return R`Near $x = 1$ the graph looks like $a(x - 1)^{${k}}$: it ${k % 2 ? 'crosses' : 'touches and turns'}${k > 2 ? ', and flattens' : ''}`;
  }, 'Look inside the dashed circle. Close to a zero, only its own factor matters. Higher multiplicity presses the graph <b>flatter</b> against the axis.', 'Make a flat crossing.', (s) => s.k === 3 || s.k === 5),

  'synth-div': V(bare(0, 20, 0, 11), [S('t', 0, 4, 0, 1, 'step')], (g, { t }) => {
    const A = [2, -3, -11, 6], B = [0, 6, 9, -6], C = [2, 3, -2, 0]; g.txt(2, 9, '3', 'b').seg(3.4, 10, 3.4, 7.6, 'm').seg(3.4, 3.6, 19, 3.6, 'm'); A.forEach((v, i) => { const x = 5.5 + i * 3.8; g.txt(x, 9, v); if (i && t >= i) g.txt(x, 5.4, B[i], 'b'); if (t >= i) g.txt(x, 2, C[i], i === 3 ? 'c' : 'a'); if (i && t >= i) g.arrow(x - 3.3, 2.6, x - 0.7, 4.9, 'm dash'); });
    if (t === 4) g.rect(4, 0.9, 11, 2.2, 'a').rect(15.6, 0.9, 2.6, 2.2, 'c');
    return ['Bring down the leading $2$.', R`$3 \times 2 = 6$, then $-3 + 6 = 3$`, R`$3 \times 3 = 9$, then $-11 + 9 = -2$`, R`$3 \times (-2) = -6$, then $6 + (-6) = 0$`, R`Quotient $2x^2 + 3x - 2$, remainder $0$: $(x - 3)$ is a factor`][t];
  }, 'The rhythm is always the same: <b>multiply along the diagonal arrow, add down the column</b>. The last number is the remainder, the rest is the quotient.', 'Step through to the quotient.', (s) => s.t === 4),

  'poly-ineq': V([-5, 5, -9, 9], [S('x', -4.5, 4.5, -4, 0.5, 'test point')], (g, { x }) => {
    const f = (t) => (t + 3) * t * (t - 2); g.fn(f); [[-5, -3], [-3, 0], [0, 2], [2, 5]].forEach(([a, b], i) => g.seg(a, 0, b, 0, `${i % 2 ? 'c' : 'b'} thick`).txt((a + b) / 2, 0, i % 2 ? '+' : '−', i % 2 ? 'c' : 'b', 0, i % 2 ? 18 : -8)); g.pt(x, f(x), f(x) > 0 ? 'c' : 'b');
    return R`$f(${n(x)}) = ${n(f(x))}$: ${f(x) > 0 ? 'this whole interval is positive' : f(x) < 0 ? 'this whole interval is negative' : 'a zero, where the sign can change'}`;
  }, 'The sign can only change at a zero. So test <b>one point</b> in each interval and you know the sign of the entire interval.', 'Test the interval between $-3$ and $0$.', (s) => s.x > -3 && s.x < 0),

  binomial: V(bare(0, 20, 0, 13), [S('n', 0, 6, 3, 1, 'n'), S('k', 0, 6, 1, 1, 'k')], (g, { n: N, k }) => {
    const C = (a, b) => (b < 0 || b > a ? 0 : b === 0 ? 1 : (C(a - 1, b - 1) * a) / b); range(0, 6).forEach((r) => range(0, r).forEach((c) => g.tape(10 + (c - r / 2) * 2.6 - 1.2, 11 - r * 1.75, 2.4, 1.55, Math.round(C(r, c)), r === N ? (c === k ? 'solid b' : 'f a') : r === N - 1 && (c === k || c === k - 1) ? 'f c' : 'cell')));
    return k > N ? R`Row $${N}$ stops at $k = ${N}$.` : R`Term $k = ${k}$ of $(a + b)^{${N}}$: $\binom{${N}}{${k}}a^{${N - k}}b^{${k}} = ${Math.round(C(N, k))}a^{${N - k}}b^{${k}}$`;
  }, 'Each number is the sum of the <b>two above it</b> (green). Row $n$ lists the coefficients of $(a + b)^n$, while the powers of $a$ fall and $b$ rise.', 'Find the coefficient $10a^3b^2$.', (s) => s.n === 5 && s.k === 2),

  rational: V(STD, [S('p', 1, 3, 2, 1, 'degree on top'), S('a', 1, 3, 1, 1, 'top coefficient')], (g, { p, a }) => {
    const f = (x) => (abs(x) === 2 ? NaN : (a * x ** p) / (x * x - 4)); g.vline(-2, 'b dash').vline(2, 'b dash').fn(f); if (p === 1) g.hline(0, 'c dash'); if (p === 2) g.hline(a, 'c dash'); if (p === 3) g.line(a, 0, 'c dash');
    return R`$\dfrac{${a === 1 ? '' : a}x${p > 1 ? `^${p}` : ''}}{x^2 - 4}$: ${[R`top smaller, so $y = 0$`, R`equal degrees, so $y = ${a}$`, R`top bigger by one, so a slant asymptote $y = ${a === 1 ? '' : a}x$`][p - 1]}`;
  }, 'The orange walls come from zeros of the denominator. The green line comes from comparing degrees: <b>who wins</b> when $x$ is enormous?', 'Make the horizontal asymptote $y = 3$.', (s) => s.p === 2 && s.a === 3),

  holes: V(STD, [S('a', -3, 3, 1, 1, 'top zero'), S('b', -3, 3, -2, 1, 'bottom zero')], (g, { a, b }) => {
    const f = (x) => ((x - a) * (x + 1)) / (x - b) / 2; if (a === b) g.fn((x) => (x + 1) / 2).hole(a, (a + 1) / 2, 'b'); else if (b === -1) g.fn((x) => (x - a) / 2).hole(-1, (-1 - a) / 2, 'b'); else g.vline(b, 'b dash').fn((x) => (x === b ? NaN : f(x)));
    return R`$\dfrac{(x ${sgn(-a)})(x + 1)}{2(x ${sgn(-b)})}$: ${a === b || b === -1 ? R`the factor cancels, leaving a <b>hole</b> at $x = ${b}$` : R`nothing cancels, so $x = ${b}$ is a vertical asymptote`}`;
  }, 'Slide the bottom zero onto a top zero and watch the wall collapse into a <b>single missing point</b>. Cancelled factor: hole. Uncancelled: asymptote.', 'Create a hole at $x = 2$.', (s) => s.a === 2 && s.b === 2),

  slant: V([-10, 10, -7, 7], [S('x', 1, 9, 2, 0.5, 'x'), S('k', 1, 5, 3, 1, 'remainder')], (g, { x, k }) => {
    const f = (t) => (t ? t - 1 + k / t : NaN); g.vline(0, 'm').line(1, -1, 'c dash').fn(f).seg(x, x - 1, x, f(x), 'b thick').pt(x, f(x), 'b');
    return R`$\dfrac{x^2 - x + ${k}}{x} = \underbrace{x - 1}_{\text{line}} + \dfrac{${k}}{x}$, gap at $x = ${n(x)}$: $${n(k / x)}$`;
  }, 'Division splits the function into a line plus a leftover. As $x$ grows, the orange leftover <b>shrinks to nothing</b> and the curve hugs the line.', 'Make the gap smaller than $0.2$.', (s) => s.k / s.x < 0.2),

  'limits-intro': limitHole('Get within $0.1$ of $x = 2$.'),
  'one-sided': V(STD, [S('h', -3, 3, -3, 0.25, 'distance from 1'), S('j', 0, 4, 2, 1, 'jump')], (g, { h, j }) => {
    const L = (x) => 0.5 * x + 0.5, Rr = (x) => L(x) + j; g.fn(L, 'a', -7.7, 1).fn(Rr, 'b', 1, 7.7).hole(1, 1).pt(1, 1 + j, 'b'); const x = 1 + h; g.vline(1); if (h) g.pt(x, h < 0 ? L(x) : Rr(x), h < 0 ? 'a' : 'b').arrow(x, 0, 1 + 0.1 * Math.sign(h), 0, 'c');
    return R`From the left $\to 1$, from the right $\to ${1 + j}$. ${j ? 'Different, so the two-sided limit <b>does not exist</b>.' : 'Same, so the limit is $1$.'}`;
  }, 'Walk toward $x = 1$ from each side and see which height you are heading for. The full limit exists only when both sides <b>agree</b>.', 'Make the two-sided limit exist.', (s) => s.j === 0),

  'model-select': V([-0.5, 6.5, -1, 34], [S('m', 0, 2, 0, 1, 'data set')], (g, { m }) => {
    const F = [(x) => 3 + 5 * x, (x) => x * x + 1, (x) => 2 ** x][m], y = range(0, 5).map(F), d = y.slice(1).map((v, i) => v - y[i]); g.fn(F, 'm dash', 0, 5.2); y.forEach((v, i) => { g.pt(i, v); if (i < 5) g.seg(i, v, i + 1, v, 'm').seg(i + 1, v, i + 1, y[i + 1], 'b').txt(i + 1, (v + y[i + 1]) / 2, `+${d[i]}`, 'b', 8, 4, 'start'); });
    return [R`Differences $5, 5, 5, \dots$ constant: <b>linear</b>`, R`Differences $1, 3, 5, 7, 9$ go up by $2$: <b>quadratic</b>`, R`Outputs double, $1, 2, 4, 8, \dots$ constant ratio: <b>exponential</b>`][m];
  }, 'Look at the orange jumps, not just the shape. Constant jumps, jumps that grow steadily, or jumps that <b>multiply</b> each point to a different model.', 'Find the exponential data.', (s) => s.m === 2),

  'seq-recursive': V([0, 9, -2, 26], [S('r', 0.5, 2, 1, 0.5, 'multiply by'), S('d', -2, 5, 3, 1, 'then add')], (g, { r, d }) => {
    const a = [3]; range(1, 7).forEach(() => a.push(a[a.length - 1] * r + d)); a.forEach((v, i) => { g.pt(i + 1, v); if (i < 7) g.arrow(i + 1.08, v, i + 1.92, a[i + 1], 'b'); });
    return R`$a_1 = 3, \; a_n = ${r === 1 ? '' : n(r)}a_{n-1} ${sgn(d)}$: $\;${a.slice(0, 5).map((v) => n(v)).join(', \\;')}, \dots$`;
  }, 'Each arrow applies the same rule to the dot before it. You cannot jump ahead: to reach term $5$ you must <b>pass through</b> $2$, $3$ and $4$.', 'Make a sequence that stays at $3$ forever.', (s) => 3 * s.r + s.d === 3),

  'seq-models': V([-0.5, 7, -1, 20], [S('d', 0, 4, 2, 1, 'add d'), S('r', 0.5, 2, 1.5, 0.25, 'times r')], (g, { d, r }) => {
    g.line(d, 2, 'a dash').fn((x) => 2 * r ** x, 'b dash'); dots(g, (k) => 2 + d * k, 0, 6); dots(g, (k) => 2 * r ** k, 0, 6, 'b');
    return R`Arithmetic $2 + ${d}n$ is linear. Geometric $2(${n(r)})^n$ is exponential.`;
  }, 'Sequences are functions that only exist at whole numbers. Repeated adding lands on a <b>line</b>, repeated multiplying on an <b>exponential curve</b>.', 'Make both sequences constant.', (s) => s.d === 0 && s.r === 1),

  'inf-geo': V(bare(-0.5, 10.5, -1, 6.17), [S('N', 1, 10, 1, 1, 'terms'), S('r', 0.2, 0.8, 0.5, 0.1, 'ratio')], (g, { N, r }) => {
    const T = 1 / (1 - r), u = 9.5 / T; g.rect(0.5, 2, 9.5, 2, 'm dash'); let x = 0; range(0, N - 1).forEach((k) => { g.rect(0.5 + x * u, 2, r ** k * u, 2, k % 2 ? 'f b' : 'f a'); if (r ** k * u > 0.7) g.txt(0.5 + (x + r ** k / 2) * u, 3, n(r ** k)); x += r ** k; });
    return R`Sum so far $${n(x, 4)}$, limit $\dfrac{1}{1 - ${n(r)}} = ${n(T, 3)}$`;
  }, 'Each piece covers the same <b>fraction</b> of the space that is left. The total closes in on the end of the box without ever passing it.', 'With $r = 0.5$, get the sum above $1.99$.', (s) => s.r === 0.5 && s.N >= 8),

  'exp-model': V([-0.5, 12.5, -8, 108], [S('h', 1, 6, 3, 1, 'half-life'), S('t', 0, 12, 3, 1, 'time t')], (g, { h, t }) => {
    const f = (x) => 100 * 0.5 ** (x / h); g.fn(f, 'a', 0); range(1, Math.floor(12 / h)).forEach((k) => g.seg(k * h, 0, k * h, f(k * h), 'b dash').seg(0, f(k * h), k * h, f(k * h), 'b dash thin').pt(k * h, f(k * h), 'b')); g.pt(t, f(t), 'c');
    return R`$100\left(\frac12\right)^{${t}/${h}} = ${n(f(t))}$, after $${n(t / h)}$ half-lives`;
  }, 'Equal waits cut the amount in half every time: $100, 50, 25, \\dots$ The exponent $\\frac th$ simply <b>counts how many half-lives</b> have gone by.', 'Reach exactly $12.5$ left.', (s) => s.t === 3 * s.h),

  'log-domain': V([-5, 10.33, -5, 5], [S('h', -4, 5, 2, 1, 'shift h')], (g, { h }) => {
    g.area(() => 5, -5, h, 'f m flat', () => -5).vline(h, 'b dash').fn((x) => (x <= h ? NaN : log(x - h)), 'a', h + 0.002).pt(h + 1, 0, 'c');
    return R`$y = \ln(x ${sgn(-h)})$: need $x ${sgn(-h)} > 0$, so $x > ${h}$`.replace(/ [+-] 0/g, '');
  }, 'A log can only take <b>positive</b> inputs, so the grey side is forbidden. The curve dives along the edge without touching it. Shift the inside and the wall shifts too.', 'Make the domain $x > -3$.', (s) => s.h === -3),

  'exp-log-eq': V([-2, 7, -3, 27], [S('c', 1, 25, 10, 1, 'target c'), S('b', 1.5, 4, 3, 0.5, 'base b')], (g, { b, c }) => {
    const x = log(c) / log(b); g.fn((t) => b ** t).hline(c, 'b').seg(x, 0, x, c, 'c dash').pt(x, c, 'c', n(x));
    return R`$${n(b)}^x = ${c} \Rightarrow x = \dfrac{\ln ${c}}{\ln ${n(b)}} = ${n(x, 3)}$`;
  }, 'The unknown is stuck in the exponent. Taking logs brings it down where you can divide. On the graph, it is the $x$ where the curve reaches height $c$.', 'With base $3$, make $x$ exactly $2$.', (s) => s.b === 3 && s.c === 9),

  'log-model': V(bare(-0.6, 9, -1, 5.3), [S('p', 0, 8, 3, 1, 'power of 10')], (g, { p }) => {
    g.numline(0, 8, 3.4); range(0, 8).forEach((k) => g.txt(k, 4, `10${'⁰¹²³⁴⁵⁶⁷⁸'[k]}`, k === p ? 'b' : 'm', 0, -4)); g.pt(p, 3.4, 'b').seg(0, 0.6, 8, 0.6, 'm').rect(0, 0.3, 8 * 10 ** (p - 8), 0.6, 'solid b').txt(4, 1.3, 'the same value on an ordinary scale', 'm');
    return R`$\log(10^{${p}}) = ${p}$. Each step on a log scale is $\times 10$`;
  }, 'On an ordinary ruler, all but the largest value is squashed against zero. A log scale gives each <b>times ten</b> its own equal step, so everything is visible.', 'Find the value that is $1000$ times bigger than $10^3$.', (s) => s.p === 6),

  'semi-log': V((s) => (s.t < 0.5 ? [-0.5, 7, -10, 200] : [-0.5, 7, -0.2, 2.6]), [S('t', 0, 1, 0, 1, 'y-axis: normal / log'), S('b', 1.5, 2.5, 2, 0.25, 'base')], (g, { t, b }) => {
    const f = (x) => 2 * b ** x, L = (x) => Math.log10(f(x)), F = t ? L : f; g.fn(F, 'a dash', 0); dots(g, F, 0, 6);
    return t ? R`$\log y = \log 2 + x\log ${n(b)}$: a <b>line</b> with slope $\log ${n(b)} = ${n(Math.log10(b), 3)}$` : R`$y = 2(${n(b)})^x$ on ordinary axes`;
  }, 'Same data, different ruler. If points that curve on normal axes fall on a <b>straight line</b> on semi-log axes, the data is exponential.', 'Straighten the data.', (s) => s.t === 1),

  residuals: V([-0.5, 8, -1, 13], [S('m', 0, 2.5, 0.5, 0.25, 'slope'), S('b', 0, 5, 3, 0.5, 'intercept')], (g, { m, b }) => {
    const D = [[1, 3], [2, 5], [3, 5], [4, 8], [5, 8], [6, 11]]; g.line(m, b); let t = 0; D.forEach(([x, y]) => { const e = y - m * x - b; t += e * e; g.seg(x, m * x + b, x, y, e >= 0 ? 'c thick' : 'b thick').pt(x, y, 'm'); });
    return R`$\hat y = ${n(m)}x + ${n(b)}$, sum of squared residuals $= ${n(t)}$`;
  }, 'Each bar is a residual: actual minus predicted. Green points sit above the line, orange below. A good model has <b>short bars with no pattern</b>.', 'Get the sum of squares below $4$.', (s) => { let t = 0; [[1, 3], [2, 5], [3, 5], [4, 8], [5, 8], [6, 11]].forEach(([x, y]) => { t += (y - s.m * x - s.b) ** 2; }); return t < 4; }),

  radians: V(UC, [S('d', 0, 360, 60, 15, 'degrees')], (g, { d }) => {
    uc(g).param((t) => cos(t), (t) => sin(t), 0, rad(d), 'b thick').seg(0, 0, 1, 0).seg(0, 0, cos(rad(d)), sin(rad(d))); range(1, 6).forEach((k) => { if (k <= rad(d)) g.pt(cos(k), sin(k), 'c', k, 6, -4); });
    return R`$${d}^\circ = ${d} \cdot \dfrac{\pi}{180} = ${piTex(d)} \approx ${n(rad(d))}$ radians`;
  }, 'A radian is the angle whose arc is <b>as long as the radius</b>. Lay radii along the edge (green dots) and a half turn takes a little over three: $\\pi$.', 'Make $\\frac{3\\pi}{4}$.', (s) => s.d === 135),

  'arc-length': V(GEO, [S('t', 0.5, 6, 1.5, 0.5, 'θ (radians)'), S('r', 1, 4, 3, 0.5, 'radius')], (g, { t, r }) => {
    g.circle(0, 0, r, 'm').poly([[0, 0], ...range(0, 60).map((i) => [r * cos((t * i) / 60), r * sin((t * i) / 60)])]).param((u) => r * cos(u), (u) => r * sin(u), 0, t, 'b thick').txt(r / 2, 0, `r = ${n(r)}`, '', 0, 16).txt(r * cos(t / 2), r * sin(t / 2), `s = ${n(r * t)}`, 'b', 22 * cos(t / 2), -14 * sin(t / 2));
    return R`$s = r\theta = ${n(r)} \cdot ${n(t)} = ${n(r * t)}, \quad A = \frac12 r^2\theta = ${n((r * r * t) / 2)}$`;
  }, 'In radians, $\\theta$ literally means "how many radii fit along the arc", so the arc is just <b>radius times angle</b>. No $\\frac{\\theta}{360}$ needed.', 'Make an arc of length $12$.', (s) => s.r * s.t === 12),

  'ref-angle': V(UC, [S('d', 0, 720, 150, 15, 'angle °')], (g, { d }) => {
    const a = d % 360, q = Math.min(4, Math.floor(a / 90) + 1), ref = [a, 180 - a, a - 180, 360 - a][q - 1], x = cos(rad(a)), y = sin(rad(a)); uc(g).seg(0, 0, x, y).seg(x, y, x, 0, 'm dash'); const s = q === 1 || q === 4 ? 0 : 180; g.param((t) => (0.25 + 0.02 * t) * cos(t), (t) => (0.25 + 0.02 * t) * sin(t), 0, rad(d), 'm'); if (ref) g.ang(0, 0, 0.6, s, q === 1 ? a : q === 2 ? a : q === 3 ? a : 360 - ref - 360, 'b thick'); g.txt(x, y, `${d}°`, 'a', 22 * x, -14 * y);
    return R`$${d}^\circ$${d >= 360 ? R` is coterminal with $${a}^\circ$,` : ''} ${a % 90 ? `quadrant ${['I', 'II', 'III', 'IV'][q - 1]},` : 'on an axis,'} reference angle $${ref}^\circ$`;
  }, 'The reference angle (orange) is the sharp angle down to the <b>$x$-axis</b>, never the $y$-axis. Full extra turns change nothing.', 'Find an angle above $360^\\circ$ with reference angle $30^\\circ$.', (s) => s.d > 360 && [30, 150, 210, 330].includes(s.d % 360)),

  'unit-circle': V(UC, [S('d', 0, 360, 30, 15, 'θ °')], (g, { d }) => {
    const x = cos(rad(d)), y = sin(rad(d)); uc(g).seg(0, 0, x, y).seg(0, 0, x, 0, 'b thick').seg(x, 0, x, y, 'c thick').pt(x, y, 'a', `(${n(x)}, ${n(y)})`).ang(0, 0, 0.2, 0, d, 'm');
    return R`$\theta = ${piTex(d)}$: $\;\cos\theta = ${n(x, 3)}, \; \sin\theta = ${n(y, 3)}, \; \tan\theta = ${abs(x) < 1e-9 ? R`\text{undefined}` : n(y / x, 3)}$`;
  }, 'The radius is $1$, so cosine is simply <b>how far across</b> and sine is <b>how far up</b>. Signs come free: left is negative, down is negative.', 'Find where cosine is $-0.5$ and sine is positive.', (s) => s.d === 120),

  'trig-graphs': V(TR, [S('A', -2, 2, 1.5, 0.5, 'A'), S('B', 1, 4, 1, 1, 'B')], (g, { A, B }) => {
    const p = (2 * PI) / B; g.fn((x) => sin(x), 'm dash').fn((x) => A * sin(B * x)).hline(abs(A), 'b dash').hline(-abs(A), 'b dash').seg(0, -2.2, p, -2.2, 'c thick').txt(p / 2, -2.2, `period ${n(p)}`, 'c', 0, -7);
    return R`$y = ${n(A)}\sin(${B === 1 ? '' : B}x)$: amplitude $${n(abs(A))}$, period $\dfrac{2\pi}{${B}}$`;
  }, '$A$ sets how <b>tall</b> the wave is. $B$ counts how many full waves fit in $2\\pi$, so a bigger $B$ means a <b>shorter</b> period.', 'Fit exactly $3$ waves with amplitude $2$.', (s) => s.B === 3 && abs(s.A) === 2),

  'period-amp': V([-0.8, 6.9, -3.5, 4], [S('C', 0, 3, 1, 0.25, 'shift C'), S('B', 1, 3, 1, 1, 'B'), S('D', -1, 2, 1, 1, 'midline D')], (g, { B, C, D }) => {
    const f = (x) => 1.5 * sin(B * (x - C)) + D; g.fn((x) => 1.5 * sin(B * x) + D, 'm dash').fn(f).hline(D, 'b dash').arrow(0, D, C, D, 'c').pt(C, D, 'c');
    return R`$y = 1.5\sin(${B === 1 ? `x - ${n(C)}` : `${B}(x - ${n(C)})`}) ${sgn(D)}$: starts its wave at $x = ${n(C)}$, midline $y = ${D}$`;
  }, 'Follow the green dot, the start of one wave. $C$ slides it sideways, $D$ lifts the middle line. Factor out $B$ first, or you will read the shift wrong.', 'Start the wave at $x = 2$ with midline $y = 0$.', (s) => s.C === 2 && s.D === 0),

  'sinusoid-model': V([-11, 13, -1.5, 14.15], [S('t', 0, 12, 2, 0.5, 'time t')], (g, { t }) => {
    const a = -PI / 2 + (2 * PI * t) / 12, h = 6 + 5 * sin(a); g.param((u) => -5.5 + 5 * cos(u), (u) => 6 + 5 * sin(u), 0, 2 * PI, 'm').seg(-5.5, 6, -5.5 + 5 * cos(a), h, 'm').pt(-5.5 + 5 * cos(a), h, 'b').seg(-5.5 + 5 * cos(a), h, t, h, 'b dash').fn((x) => 6 + 5 * sin(-PI / 2 + (2 * PI * x) / 12), 'a', 0, 12).hline(6).pt(t, h, 'b');
    return R`$h = -5\cos\left(\frac{2\pi}{12}t\right) + 6$, at $t = ${n(t)}$: $${n(h, 1)}$ m`;
  }, 'A rider on a wheel draws a sine wave over time. The <b>middle</b> of the wheel is the midline, its <b>radius</b> is the amplitude, one lap is the period.', 'Put the rider at the very top.', (s) => s.t === 6),

  'tan-graphs': V([-4.8, 4.8, -5, 5], [S('x', -4.5, 4.5, 0.5, 0.25, 'x'), S('m', 0, 1, 0, 1, 'tan / sec')], (g, { x, m }) => {
    const f = m ? (t) => 1 / cos(t) : tan; [-1.5, -0.5, 0.5, 1.5].forEach((k) => g.vline(k * PI, 'b dash')); if (m) g.fn(cos, 'm dash'); g.fn((t) => (abs(cos(t)) < 0.01 ? NaN : f(t))).pt(x, f(x), 'c');
    return m ? R`$\sec x = \dfrac{1}{\cos x} = \dfrac{1}{${n(cos(x))}} = ${n(f(x))}$` : R`$\tan x = \dfrac{\sin x}{\cos x} = \dfrac{${n(sin(x))}}{${n(cos(x))}} = ${n(f(x))}$`;
  }, 'Wherever $\\cos x = 0$ you would be dividing by zero, so both graphs get a wall there. Tangent repeats every $\\pi$, secant every $2\\pi$.', 'Show secant and find its low point of $1$.', (s) => s.m === 1 && s.x === 0),

  'inverse-trig': V([-4.8, 4.8, -1.8, 1.8], [S('y', -1, 1, 0.5, 0.25, 'height y')], (g, { y }) => {
    const x = Math.asin(y); g.area(() => 1.8, -PI / 2, PI / 2, 'f c flat', () => -1.8).fn(sin, 'm').fn(sin, 'a', -PI / 2, PI / 2).hline(y, 'b dash').pt(x, y, 'b', n(x)); const o = PI - x; if (o < 4.8) g.hole(o, y, 'm'); g.hole(-PI - x, y, 'm');
    return R`$\sin^{-1}(${n(y)}) = ${[0, 0.5, 1].includes(abs(y)) ? piTex(Math.round(deg(x))) : n(x, 3)}$, the only answer in $\left[-\frac\pi2, \frac\pi2\right]$`;
  }, 'The line hits the wave many times (hollow dots), but an inverse must give <b>one</b> answer. So we agree to look only in the green strip.', 'Find $\\sin^{-1}(-1)$.', (s) => s.y === -1),

  identities: V(bare(-1.4, 4.2, -1.75, 1.9), [S('d', 0, 90, 30, 5, 'θ °')], (g, { d }) => {
    const c = cos(rad(d)), s = sin(rad(d)); g.circle(0, 0, 1, 'm').seg(0, 0, c, 0, 'b thick').seg(c, 0, c, s, 'c thick').seg(0, 0, c, s).txt(c / 2, 0, 'cos', 'b', 0, 16).txt(c, s / 2, 'sin', 'c', 17); g.rect(2, -1, 0.9, 2 * c * c, 'f b').rect(2, -1 + 2 * c * c, 0.9, 2 * s * s, 'f c').rect(2, -1, 0.9, 2, 'm').txt(2.9, -1 + c * c, `cos² = ${n(c * c)}`, 'b', 8, 4, 'start').txt(2.9, 1 - s * s, `sin² = ${n(s * s)}`, 'c', 8, 4, 'start');
    return R`$\sin^2 ${d}^\circ + \cos^2 ${d}^\circ = ${n(s * s)} + ${n(c * c)} = 1$`;
  }, 'Turn the angle and the two parts trade places, but the bar <b>stays full</b>. It is the Pythagorean theorem with hypotenuse $1$.', 'Split the bar exactly in half.', (s) => s.d === 45),

  'sum-diff': V(UC, [S('a', 0, 90, 30, 15, 'a °'), S('b', 0, 90, 45, 15, 'b °')], (g, { a, b }) => {
    const A = rad(a), B = rad(b), s = sin(A + B); uc(g).ang(0, 0, 0.35, 0, a, 'a').ang(0, 0, 0.5, a, a + b, 'b').seg(0, 0, cos(A), sin(A)).seg(0, 0, cos(A + B), s, 'b').seg(cos(A + B), 0, cos(A + B), s, 'c thick').txt(cos(A + B), s, 'a + b', 'b', 0, -10);
    return R`$\sin(${a + b}^\circ) = ${n(sin(A) * cos(B), 3)} + ${n(cos(A) * sin(B), 3)} = ${n(s, 3)}$, but $\sin a + \sin b = ${n(sin(A) + sin(B), 3)}$`;
  }, 'Stack the two angles and measure the green height. It is <b>not</b> $\\sin a + \\sin b$, which can even pass $1$. The formula scales each sine down first.', 'Find angles that add to $75^\\circ$.', (s) => s.a + s.b === 75 && s.a * s.b > 0 && !(s.a === 30 && s.b === 45)),

  'double-angle': V(TR, [S('x', 0, 6.25, 0.75, 0.25, 'θ')], (g, { x }) => {
    g.fn((t) => 2 * sin(t), 'm dash').fn((t) => sin(2 * t)).seg(x, 0, x, sin(2 * x), 'b').pt(x, sin(2 * x), 'b').pt(x, 2 * sin(x), 'm');
    return R`$\sin 2\theta = ${n(sin(2 * x), 3)} = 2\sin\theta\cos\theta$, while $2\sin\theta = ${n(2 * sin(x), 3)}$`;
  }, 'Doubling the <b>angle</b> squeezes the wave to twice as many cycles. Doubling the <b>sine</b> makes it twice as tall. Completely different graphs.', 'Move to where $\\sin 2\\theta$ and $2\\sin\\theta$ are both $0$.', (s) => s.x === 0),

  'trig-eq': V(TR, [S('k', -1, 1, 0.5, 0.25, 'k')], (g, { k }) => {
    const r = Math.asin(k), X = [...new Set([(r + 2 * PI) % (2 * PI), (PI - r + 2 * PI) % (2 * PI)].map((v) => +v.toFixed(6)))].sort((a, b) => a - b); g.fn(sin, 'a', 0, 2 * PI).hline(k, 'b'); X.forEach((x) => g.seg(x, 0, x, k, 'c dash').pt(x, k, 'c', n(x)));
    return R`$\sin x = ${n(k)}$ on $[0, 2\pi)$: $\;x \approx ${X.map((x) => n(x)).join(', \\;')}$`;
  }, 'The calculator gives one answer, but the line usually meets the wave <b>twice</b> each cycle. For sine, the partner of $x$ is $\\pi - x$.', 'Find a value of $k$ with only one solution.', (s) => abs(s.k) === 1),

  polar: V(polarV(5), [S('t', 0, 360, 60, 15, 'θ °'), S('r', -4, 4, 3, 1, 'r')], (g, { t, r }) => {
    const x = r * cos(rad(t)), y = r * sin(rad(t)); polarGrid(g, 5).seg(0, 0, 7 * cos(rad(t)), 7 * sin(rad(t)), 'm').seg(0, 0, x, y, 'a thick').ang(0, 0, 0.9, 0, t, 'b').pt(x, y, 'a', `(${r}, ${t}°)`);
    return R`$(${r}, ${piTex(t)}) \to (x, y) = (${n(x)}, ${n(y)})$${r < 0 ? ': negative $r$ steps backwards' : ''}`;
  }, 'Polar directions: face the angle $\\theta$, then walk $r$ steps. A negative $r$ means walking <b>backwards</b>, so one point has many names.', 'Reach the point straight below the origin using a negative $r$.', (s) => s.r < 0 && s.t === 90),

  'polar-convert': V(STD, [S('x', -5, 5, 3, 1, 'x'), S('y', -4, 4, 4, 1, 'y')], (g, { x, y }) => {
    const r = Math.hypot(x, y), t = (deg(Math.atan2(y, x)) + 360) % 360; g.seg(0, 0, x, 0, 'b').seg(x, 0, x, y, 'c').seg(0, 0, x, y, 'a thick').pt(x, y, 'a', `(${x}, ${y})`); if (r) g.ang(0, 0, 0.9, 0, t, 'm');
    return R`$r = \sqrt{${x * x} + ${y * y}} = ${n(r)}$, quadrant angle $\theta = ${n(t, 1)}^\circ$${x < 0 ? R` ($\tan^{-1}\frac yx$ alone points the wrong way)` : ''}`;
  }, 'It is one right triangle, described two ways. When $x$ is negative, the calculator’s $\\tan^{-1}$ gives the opposite direction, so <b>check the quadrant</b>.', 'Find a point with $r = 5$ in quadrant III.', (s) => s.x < 0 && s.y < 0 && s.x ** 2 + s.y ** 2 === 25),

  'polar-graphs': V(polarV(4.5), [S('t', 15, 360, 360, 15, 'draw up to θ °'), S('n', 1, 6, 3, 1, 'n')], (g, { t, n: k }) => {
    const r = (a) => 4 * cos(k * a); polarGrid(g, 4).param((a) => r(a) * cos(a), (a) => r(a) * sin(a), 0, rad(t), 'a', 400).pt(r(rad(t)) * cos(rad(t)), r(rad(t)) * sin(rad(t)), 'b');
    return R`$r = 4\cos(${k === 1 ? '' : k}\theta)$: ${k === 1 ? 'a circle' : `${k % 2 ? k : 2 * k} petals`}${k % 2 ? R` (finished by $\theta = 180^\circ$)` : ''}`;
  }, 'Watch the pen. For odd $n$ the second half retraces the first, leaving $n$ petals. For even $n$ the negative $r$ values draw <b>new</b> petals, giving $2n$.', 'Make a rose with $8$ petals.', (s) => s.n === 4),

  'polar-rates': V(polarV(4.5), [S('t', 0, 360, 45, 15, 'θ °')], (g, { t }) => {
    const r = (a) => 2 + 2 * sin(a), a = rad(t), d = 2 * cos(a), x = r(a) * cos(a), y = r(a) * sin(a); polarGrid(g, 4).param((u) => r(u) * cos(u), (u) => r(u) * sin(u), 0, 2 * PI, 'a').seg(0, 0, x, y, abs(d) < 1e-9 ? 'm' : d > 0 ? 'c thick' : 'b thick').pt(x, y, 'a');
    return R`$r = 2 + 2\sin\theta = ${n(r(a))}$, and $r$ is ${abs(d) < 1e-9 ? 'momentarily not changing' : d > 0 ? '<b>increasing</b>: moving away from the origin' : '<b>decreasing</b>: moving toward the origin'}`;
  }, 'Forget up and down. In polar, the question is whether the arm is getting <b>longer</b> (green) or <b>shorter</b> (orange) as the angle turns.', 'Find the point farthest from the origin.', (s) => s.t === 90),

  'complex-polar': V(polarV(6.5), [S('t', 0, 180, 40, 10, 'angle of w °'), S('r', 0.5, 3, 2, 0.5, 'length of w')], (g, { t, r }) => {
    const p = (R0, a) => [R0 * cos(rad(a)), R0 * sin(rad(a))]; polarGrid(g, 6).arrow(0, 0, ...p(2, 30), 'a').arrow(0, 0, ...p(r, t), 'b').arrow(0, 0, ...p(2 * r, 30 + t), 'c').txt(...p(2, 30), 'z', 'a', 10).txt(...p(r, t), 'w', 'b', 0, -8).txt(...p(2 * r, 30 + t), 'zw', 'c', 0, -8);
    return R`Lengths multiply: $2 \cdot ${n(r)} = ${n(2 * r)}$. Angles add: $30^\circ + ${t}^\circ = ${30 + t}^\circ$`;
  }, 'Multiplying by $w$ <b>spins and stretches</b>: it turns $z$ by the angle of $w$ and scales it by the length of $w$.', 'Turn $z$ to $120^\\circ$ without changing its length.', (s) => s.t === 90 && s.r === 1),

  parametric: V(STD, [S('t', -3, 3, -2, 0.25, 't')], (g, { t }) => {
    const x = (u) => u * u - 3, y = (u) => 1.4 * u; g.param(x, y, -3, 3, 'm dash').param(x, y, -3, t, 'a thick').seg(x(t), 0, x(t), y(t), 'c dash').seg(0, y(t), x(t), y(t), 'b dash').pt(x(t), y(t), 'a', `t = ${n(t)}`);
    return R`$x = t^2 - 3 = ${n(x(t))}, \quad y = 1.4t = ${n(y(t))}$`;
  }, 'Two separate rules share one clock. At each moment $t$, one tells you how far across, the other how far up. Together they <b>trace a path with a direction</b>.', 'Find the moment at the leftmost point.', (s) => s.t === 0),

  'parabola-focus': V([-7.667, 7.667, -3, 7], [S('x', -6, 6, 3, 0.5, 'point'), S('p', 0.5, 2.5, 1, 0.5, 'p')], (g, { x, p }) => {
    const y = (x * x) / (4 * p); g.fn((t) => (t * t) / (4 * p)).hline(-p, 'b').pt(0, p, 'c', 'focus').seg(0, p, x, y, 'c thick').seg(x, y, x, -p, 'b thick').pt(x, y);
    return R`To focus: $${n(Math.hypot(x, y - p))}$. To directrix: $${n(y + p)}$. $\;x^2 = ${n(4 * p)}y$`;
  }, 'Pick any point on the curve. The green distance to the focus always equals the orange distance to the directrix. That <b>is</b> what a parabola is.', 'Move the focus to $(0, 2)$.', (s) => s.p === 2),

  ellipse: V(STD, [S('t', 0, 360, 60, 15, 'move the pencil °'), S('b', 1, 4.5, 3, 0.5, 'b')], (g, { t, b }) => {
    const a = 5, c = sqrt(abs(a * a - b * b)), P = [a * cos(rad(t)), b * sin(rad(t))], d = Math.hypot(P[0] + c, P[1]), e = Math.hypot(P[0] - c, P[1]); ell(g, 0, 0, a, b, 'a'); g.seg(-c, 0, ...P, 'b thick').seg(c, 0, ...P, 'c thick').pt(-c, 0, 'm').pt(c, 0, 'm').pt(...P);
    return R`$\dfrac{x^2}{25} + \dfrac{y^2}{${n(b * b)}} = 1$: $\;${n(d)} + ${n(e)} = ${n(d + e)} = 2a$`;
  }, 'Pin a loop of string at the two foci and pull a pencil round. The two parts change, but the <b>total string</b> stays $2a$. Foci sit at $c^2 = a^2 - b^2$.', 'Put the foci at $\\pm 4$ with the pencil at the very top.', (s) => s.b === 3 && s.t === 90),

  hyperbola: V(STD, [S('a', 1, 4, 2, 0.5, 'a'), S('b', 1, 4, 1.5, 0.5, 'b')], (g, { a, b }) => {
    const c = Math.hypot(a, b); g.rect(-a, -b, 2 * a, 2 * b, 'm dash').line(b / a, 0, 'b dash').line(-b / a, 0, 'b dash'); [1, -1].forEach((s) => g.param((t) => s * a * Math.cosh(t), (t) => b * Math.sinh(t), -3, 3, 'a')); g.pt(a, 0).pt(-a, 0).pt(c, 0, 'c').pt(-c, 0, 'c');
    return R`$\dfrac{x^2}{${n(a * a)}} - \dfrac{y^2}{${n(b * b)}} = 1$: asymptotes $y = \pm${n(b / a)}x$, $\;c = ${n(c)}$`;
  }, 'Draw the $2a$ by $2b$ box first. Its <b>diagonals are the asymptotes</b>, and the branches start where the box touches the axis. The foci sit outside.', 'Make the asymptotes $y = \\pm x$.', (s) => s.a === s.b),

  conics: V(STD, [S('e', 0, 2, 0.5, 0.1, 'eccentricity e')], (g, { e }) => {
    const r = (t) => 2 / (1 + e * cos(t)); const run = []; range(0, 400).forEach((i) => { const t = -PI + (2 * PI * i) / 400, v = r(t); if (v > 0 && v < 30) run.push([v * cos(t), v * sin(t)]); }); g.path(run).pt(0, 0, 'b', 'focus'); if (e > 1.001) { const o = []; range(0, 400).forEach((i) => { const t = -PI + (2 * PI * i) / 400, v = r(t); if (v < 0 && v > -30) o.push([v * cos(t), v * sin(t), t]); }); [o.filter((p) => p[2] < 0), o.filter((p) => p[2] >= 0)].reverse().forEach((q) => g.path(q.map(([x, y]) => [x, y]))); }
    return `$e = ${n(e)}$: ${e === 0 ? 'a <b>circle</b>' : e < 0.999 ? 'an <b>ellipse</b>' : e < 1.001 ? 'a <b>parabola</b>' : 'a <b>hyperbola</b>'}`;
  }, 'All four conics are one family. Slide a single number and a circle stretches into an ellipse, breaks open into a parabola, then becomes a hyperbola.', 'Find the exact moment it becomes a parabola.', (s) => abs(s.e - 1) < 1e-6),

  vectors: V(STD, [S('a', -4, 4, 2, 1, 'v: across'), S('b', -3, 3, 3, 1, 'v: up')], (g, { a, b }) => {
    g.arrow(0, 0, 3, 1).arrow(3, 1, 3 + a, 1 + b, 'b').arrow(0, 0, 3 + a, 1 + b, 'c').seg(0, 0, a, b, 'm dash').seg(a, b, 3 + a, 1 + b, 'm dash').txt(1.5, 0.5, 'u', 'a', 0, 16).txt(3 + a / 2, 1 + b / 2, 'v', 'b', 12).txt((3 + a) / 2, (1 + b) / 2, 'u + v', 'c', -8, -10);
    return R`$\langle 3, 1\rangle + \langle ${a}, ${b}\rangle = \langle ${3 + a}, ${1 + b}\rangle, \quad |u + v| = ${n(Math.hypot(3 + a, 1 + b))}$`;
  }, 'Walk along $u$, then from there along $v$. The green arrow is the shortcut. Its length is <b>less</b> than the two walks added, unless they point the same way.', 'Choose $v$ so that you end up back at the start.', (s) => s.a === -3 && s.b === -1),

  'dot-product': V(GEO, [S('t', 0, 180, 50, 5, 'angle °')], (g, { t }) => {
    const x = 4 * cos(rad(t)), y = 4 * sin(rad(t)), o = -1.5; g.seg(-7, o, 7, o, 'm').arrow(0, o, 5, o).arrow(0, o, x, o + y, 'b').seg(x, o + y, x, o, 'm dash').seg(0, o - 0.25, x, o - 0.25, 'c thick').ang(0, o, 0.9, 0, t, 'm', `${t}°`).txt(5, o, 'u (length 5)', 'a', 0, 20).txt(x, o + y, 'v (length 4)', 'b', 0, -9);
    return R`$u \cdot v = 5 \cdot 4\cos ${t}^\circ = ${n(20 * cos(rad(t)))}$: ${t === 90 ? '<b>perpendicular</b>' : t < 90 ? 'pointing roughly the same way' : 'pointing roughly opposite ways'}`;
  }, 'The green shadow is how much of $v$ lies along $u$. The dot product is that shadow times the length of $u$: positive, <b>zero at a right angle</b>, then negative.', 'Make the dot product zero.', (s) => s.t === 90),

  'law-sines-cosines': V(bare(-4, 14.4, -1, 11), [S('C', 20, 150, 60, 10, 'angle C °'), S('b', 4, 9, 6, 1, 'b')], (g, { C, b }) => {
    const P = sides(g, 8, b, C), c = sqrt(64 + b * b - 16 * b * cos(rad(C))); g.txt((P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2, `c = ${n(c)}`, 'c', 26, -6).seg(...P[1], ...P[2], 'c thick');
    return R`$c^2 = 8^2 + ${b}^2 - \underbrace{2(8)(${b})\cos ${C}^\circ}_{${n(16 * b * cos(rad(C)), 1)}} = ${n(c * c, 1)}$`;
  }, 'Open the hinge at $C$ and side $c$ grows. At $90^\\circ$ the extra term is zero and it <b>is</b> the Pythagorean theorem. The cosine term corrects for other angles.', 'Make the correction term vanish.', (s) => s.C === 90),

  'tri-area': V(bare(-5, 13.4, -1, 11), [S('C', 10, 170, 50, 10, 'angle C °'), S('b', 4, 9, 7, 1, 'b')], (g, { C, b }) => {
    const P = sides(g, 8, b, C), h = b * sin(rad(C)); g.seg(P[2][0], P[2][1], P[2][0], 0.5, 'c dash').txt(P[2][0], 0.5 + h / 2, `h = ${n(h)}`, 'c', 8, 4, 'start');
    return R`$h = ${b}\sin ${C}^\circ = ${n(h)}$, area $= \frac12(8)(${b})\sin ${C}^\circ = ${n(4 * h)}$`;
  }, 'It is still half of base times height. The height is just hidden: it equals $b\\sin C$. That is why the angle must be the one <b>between</b> the two sides.', 'With $b = 9$, make the largest possible area.', (s) => s.b === 9 && s.C === 90),

  matrices: matV('Matrix columns say where the two unit arrows land. The square they span shows what the matrix does to <b>the whole plane</b>, and its area is the determinant.', 'Make the determinant $6$.', (s) => s.a * s.d - s.c === 6),
  determinant: matV('The determinant is the <b>area scale factor</b>. At $0$ the square is crushed flat, so the original cannot be recovered: no inverse. Negative means flipped over.', 'Find a matrix with no inverse, without using a zero.', (s) => s.a * s.d - s.c === 0 && s.a && s.d),

  'matrix-mult': V(bare(0, 20, 0, 12), [S('i', 0, 3, 0, 1, 'entry')], (g, { i: e }) => {
    const A = [[1, 2], [3, 4]], B = [[5, 0], [-1, 2]], i = Math.floor(e / 2), j = e % 2, M = (r, c) => A[r][0] * B[0][c] + A[r][1] * B[1][c]; g.grid2(A, 1, 8, 2, 2, (r) => (r === i ? 'f a' : '')).grid2(B, 7, 8, 2, 2, (r, c) => (c === j ? 'f b' : '')).grid2([0, 1].map((r) => [0, 1].map((c) => (r * 2 + c <= e ? M(r, c) : '?'))), 14, 8, 2.4, 2, (r, c) => (r === i && c === j ? 'f c' : '')).txt(6, 6, '×').txt(12.5, 6, '=').txt(3, 9.4, `row ${i + 1}`, 'a').txt(9, 9.4, `column ${j + 1}`, 'b');
    return R`$${A[i][0]} \cdot ${paren(B[0][j])} + ${A[i][1]} \cdot ${paren(B[1][j])} = ${M(i, j)}$`;
  }, 'To fill the green cell, slide the <b>row</b> across the <b>column</b>: multiply matching pairs and add. Its position tells you which row and which column.', 'Fill in the last entry.', (s) => s.i === 3),

  'matrix-transform': V(STD, [S('t', 0, 360, 45, 15, 'rotate °'), S('k', 0.5, 2, 1, 0.25, 'scale')], (g, { t, k }) => {
    const c = k * cos(rad(t)), s = k * sin(rad(t)), F = [[0, 0], [2, 0], [2, 0.7], [0.8, 0.7], [0.8, 3], [0, 3]]; g.poly(F, 'f m').poly(F.map(([x, y]) => [x * c - y * s, x * s + y * c])).arrow(0, 0, 2 * c, 2 * s, 'b').arrow(0, 0, -3 * s, 3 * c, 'c');
    return R`$\begin{bmatrix} ${n(c)} & ${n(-s)} \\ ${n(s)} & ${n(c)} \end{bmatrix}$, area $\times ${n(k * k)}$`;
  }, 'Follow the two arrows. Where they land gives the <b>columns</b> of the matrix. Every other point just rides along with them.', 'Rotate a quarter turn and double the size.', (s) => s.t === 90 && s.k === 2)
};

export function limitHole(goal) {
  return V([-1, 5, -1, 6.5], [S('h', -2, 2, -1.5, 0.05, 'distance from 2')], (g, { h }) => {
    const x = 2 + h; g.line(1, 1).vline(2).hole(2, 3); if (abs(h) > 1e-9) g.seg(x, 0, x, x + 1, 'b dash').seg(0, x + 1, x, x + 1, 'c dash').pt(x, x + 1, 'b').txt(0, x + 1, n(x + 1), 'c', 20, -6);
    return abs(h) < 1e-9 ? R`At $x = 2$ exactly: $\frac00$, no value. The limit is still $3$.` : R`$x = ${n(x)}: \;\dfrac{x^2 - x - 2}{x - 2} = ${n(x + 1)}$`;
  }, 'There is a hole at $x = 2$, so the function has no value there. But slide in from either side and the height is clearly <b>heading for $3$</b>. That is the limit.', goal, (s) => abs(s.h) <= 0.1 + 1e-9);
}
function matV(see, goal, ok) {
  return V(STD, [S('a', -3, 3, 2, 1, 'a'), S('b', -3, 3, 1, 1, 'b'), S('d', -3, 3, 1, 1, 'd')], (g, { a, b, d }) => {
    const D = a * d - b; g.poly([[0, 0], [1, 0], [1, 1], [0, 1]], 'f m').poly([[0, 0], [a, 1], [a + b, 1 + d], [b, d]], D < 0 ? 'f b' : 'f a').arrow(0, 0, a, 1, 'b').arrow(0, 0, b, d, 'c');
    return R`$\det\begin{bmatrix} ${a} & ${b} \\ 1 & ${d} \end{bmatrix} = ${a} \cdot ${paren(d)} - ${paren(b)} \cdot 1 = ${D}$`;
  }, see, goal, (s) => ok({ ...s, c: s.b }));
}
