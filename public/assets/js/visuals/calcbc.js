import { V, S, R, n, STD, bare, range, rad } from './engine.js';
import { simp, tang, slopes } from './calcab.js';
import { polarV, polarGrid } from './precalc.js';

const { sin, cos, tan, exp, log, sqrt, abs, PI } = Math;
const fact = (k) => (k < 2 ? 1 : k * fact(k - 1));
const sum = (f, a, b) => { let s = 0; for (let k = a; k <= b; k++) s += f(k); return s; };
// Partial sums as dots, with an optional limit line. Returns the last sum.
const partials = (g, f, N, limit, from = 1) => { let s = 0; if (limit != null) g.hline(limit, 'b dash'); for (let k = from; k <= N; k++) { s += f(k); g.pt(k, s, k === N ? 'c' : 'a'); } return s; };
// Terms as bars (orange) and partial sums as dots.
const seriesV = (view, f, max, start0, limit, tex, see, goal, ok, note) => V(view, [S('N', 1, max, start0, 1, 'terms N')], (g, { N }) => {
  for (let k = 1; k <= N; k++) g.rect(k - 0.35, 0, 0.7, f(k), 'f b');
  const s = partials(g, f, N, limit);
  return R`$${tex}$: $\;S_{${N}} = ${n(s, 4)}$, last term $${n(f(N), 4)}$${note ? `. ${note}` : ''}`;
}, see, goal, ok);
const petals = (r, a, b) => [[0, 0], ...range(0, 80).map((i) => { const t = a + ((b - a) * i) / 80; return [r(t) * cos(t), r(t) * sin(t)]; })];
// Taylor polynomials of a function at 0.
const taylorV = (view, f, coef, ptex, see, goal, ok) => V(view, [S('N', 0, 9, 1, 1, 'degree N'), S('x', -3, 3, 2, 0.25, 'x')], (g, { N, x }) => {
  const P = (t) => sum((k) => coef(k) * t ** k, 0, N); g.fn(f, 'm').fn(P, 'a').seg(x, P(x), x, f(x), 'c thick').pt(x, P(x), 'a').pt(x, f(x), 'm').pt(0, f(0), 'b');
  return R`$P_{${N}}(${n(x)}) = ${n(P(x), 4)}$, $\;${ptex} = ${n(f(x), 4)}$, error $${n(abs(P(x) - f(x)), 4)}$`;
}, see, goal, ok);
const cSin = (k) => (k % 2 ? (-1) ** ((k - 1) / 2) / fact(k) : 0), cCos = (k) => (k % 2 ? 0 : (-1) ** (k / 2) / fact(k)), cExp = (k) => 1 / fact(k);
const powerV = (see, goal, ok) => V([-2.5, 2.5, -2, 7], [S('N', 1, 25, 4, 1, 'terms'), S('x', -1.5, 1.5, 0.5, 0.1, 'x')], (g, { N, x }) => {
  const P = (t) => sum((k) => t ** k, 0, N - 1); g.area(() => 7, -1, 1, 'f c flat', () => -2).vline(-1, 'b dash').vline(1, 'b dash').fn((t) => (t < 1 ? 1 / (1 - t) : NaN), 'm').fn(P).pt(x, P(x), abs(x) < 1 - 1e-9 ? 'c' : 'b');
  return R`$\sum x^k$ at $x = ${n(x)}$, $${N}$ terms: $${n(P(x), 3)}$ ${abs(x) < 1 - 1e-9 ? R`$\to ${n(1 / (1 - x), 3)}$` : 'does not settle'}`;
}, see, goal, ok);

export default {
  lhopital: V([-3, 3, -3, 3], [S('z', 1, 20, 1, 1, 'zoom')], (g, { z }) => {
    const f = (x) => 2 * sin(x) + 0.6 * x * x, q = (x) => exp(x) - 1; g.fn((x) => f(x / z) * z).fn((x) => q(x / z) * z, 'b').pt(0, 0, 'c'); const x = 1 / z;
    return R`$\dfrac{f}{g}$ near $0$: $\dfrac{${n(f(x), 4)}}{${n(q(x), 4)}} = ${n(f(x) / q(x), 3)} \;\to\; \dfrac{f'(0)}{g'(0)} = \dfrac21$`;
  }, 'Both curves pass through $0$, so $\\frac00$ says nothing. Zoom in and each turns into a straight line. The ratio of heights becomes the <b>ratio of slopes</b>.', 'Zoom in until both look straight ($20\\times$).', (s) => s.z === 20),

  indeterminate: V([-0.5, 10.5, -0.5, 3], [S('x', 0.5, 10, 3, 0.5, 'x'), S('m', 0, 1, 0, 1, 'x·e⁻ˣ / (1+1/x)ˣ')], (g, { x, m }) => {
    if (!m) { const f = (t) => t * exp(-t); g.fn((t) => t, 'b dash', 0).fn((t) => exp(-t), 'c dash', 0).fn((t) => 4 * f(t), 'a', 0).pt(x, 4 * f(x)); return R`$${n(x)} \cdot e^{-${n(x)}} = ${n(f(x), 4)} \to 0$ (curve drawn $4\times$ taller)`; }
    const f = (t) => (1 + 1 / t) ** t; g.hline(Math.E, 'b dash').fn(f, 'a', 0.05).pt(x, f(x)); return R`$\left(1 + \frac{1}{${n(x)}}\right)^{${n(x)}} = ${n(f(x), 3)} \to e$`;
  }, 'Two parts pull in opposite directions: one grows, one shrinks. The form alone cannot say who wins. You have to <b>rewrite it</b> and see.', 'Look at the $1^\\infty$ form, and notice it does not go to $1$.', (s) => s.m === 1),

  'growth-rates': V((s) => [-s.w * 0.04, s.w, -(2 ** s.w) * 0.04, 2 ** s.w], [S('w', 2, 14, 4, 1, 'zoom out to x =')], (g, { w }) => {
    g.fn((x) => 2 ** x, 'a', 0).fn((x) => x * x, 'b', 0).fn((x) => (x > 0 ? log(x) : NaN), 'c', 0.01).txt(w * 0.72, 2 ** (w * 0.72), '2ˣ', 'a', -16, -4).txt(w * 0.95, (w * 0.95) ** 2, 'x²', 'b', 0, -8).txt(w * 0.5, log(w * 0.5), 'ln x', 'c', 0, -6);
    return R`At $x = ${w}$: $\ln x = ${n(log(w))}, \; x^2 = ${w * w}, \; 2^x = ${2 ** w}$`;
  }, 'Up close they look similar. Zoom out and the exponential leaves everything else <b>flat on the floor</b>. In a limit, the faster one decides the answer.', 'Zoom out to $x = 14$.', (s) => s.w === 14),

  'log-diff': V([-0.3, 3, -1, 8], [S('x', 0.25, 2.25, 1, 0.25, 'x')], (g, { x }) => {
    const f = (t) => (t <= 0 ? NaN : t ** t), m = f(x) * (log(x) + 1); g.fn(f, 'a', 0.001).fn((t) => (t > 0 ? t * log(t) : NaN), 'c dash', 0.001); tang(g, f, x, 'b', m); g.pt(x, f(x)).pt(x, x * log(x), 'c');
    return R`$y = x^x, \;\ln y = x\ln x$. Slope $= x^x(\ln x + 1) = ${n(m, 3)}$`;
  }, 'Neither the power rule nor the exponential rule fits $x^x$, since both parts move. Taking $\\ln$ turns the power into a <b>product</b> (green), which you can differentiate.', 'Slide to $x = 2$ and read the slope.', (s) => s.x === 2),

  parts: V(bare(-1.2, 10, -1.2, 6.1), [S('b', 1, 3, 2, 0.25, 'b')], (g, { b }) => {
    const v = (u) => 0.5 * u * u, B = v(b); g.area(v, 0, b).poly([...range(0, 40).map((i) => [(b * i) / 40, v((b * i) / 40)]), [0, B]], 'f b').rect(0, 0, b, B, 'c').seg(-0.5, 0, 9, 0, 'm').seg(0, -0.5, 0, 5.8, 'm').fn((t) => (t < 0 || t > 3.2 ? NaN : v(t))).txt(b * 0.7, v(b) * 0.2, '∫ v du', 'a').txt(b * 0.32, B * 0.72, '∫ u dv', 'b').txt(b, B, `u·v = ${n(b * B)}`, 'c', 10, 4, 'start').txt(b, 0, 'u', '', 0, 16).txt(0, B, 'v', '', -10);
    const A = b ** 3 / 6; return R`$\int u\,dv = uv - \int v\,du = ${n(b * B)} - ${n(A)} = ${n(b * B - A)}$`;
  }, 'The rectangle has area $uv$. The curve cuts it in two: one piece is $\\int v\\,du$, the other $\\int u\\,dv$. Know one and you get the other by <b>subtracting</b>.', 'Stretch the rectangle to $b = 3$.', (s) => s.b === 3),

  tabular: V(bare(0, 20, 0, 13), [S('t', 0, 4, 0, 1, 'step')], (g, { t }) => {
    const D = ['x²', '2x', '2', '0'], I = ['eˣ', 'eˣ', 'eˣ', 'eˣ']; g.txt(4, 12, 'differentiate', 'a').txt(15, 12, 'integrate', 'b'); D.forEach((d, i) => { const y = 9.6 - i * 2.8; if (t >= i || i === 0) g.tape(2, y - 0.9, 4, 1.8, d); if (t >= i || i === 0) g.tape(13, y - 0.9, 4, 1.8, I[i], 'f b'); if (i < 3 && t > i) g.arrow(6.2, y, 12.8, y - 2.6, 'c').txt(9.5, y - 1.3, i % 2 ? '−' : '+', 'c', 0, -8); });
    return ['$\\int x^2e^x\\,dx$: put $x^2$ on the left, it dies after a few derivatives.', '$+x^2e^x$', '$+x^2e^x - 2xe^x$', '$+x^2e^x - 2xe^x + 2e^x$', '$\\int x^2e^x\\,dx = e^x(x^2 - 2x + 2) + C$'][t];
  }, 'Each green diagonal is one round of integration by parts. Multiply along it, <b>alternate the signs</b>, and stop when the left column reaches $0$.', 'Build the full answer.', (s) => s.t === 4),

  'trig-integrals': V([-0.6, 6.8, -1.4, 1.4], [S('b', 0, 6.25, 3, 0.25, 'b'), S('p', 1, 4, 2, 1, 'power of sine')], (g, { b, p }) => {
    const f = (x) => sin(x) ** p; if (b) g.area(f, 0, b); g.fn(f, 'a', 0, 2 * PI); if (p === 2) g.hline(0.5, 'b dash').fn((x) => 0.5 - cos(2 * x) / 2, 'b dash');
    return R`$\int_0^{${n(b)}} \sin${p > 1 ? `^{${p}}` : ''} x\,dx = ${n(simp(f, 0, Math.max(b, 1e-9)), 3)}$. ${p % 2 ? 'Odd power: save one $\\sin x$ for $du$' : p === 2 ? R`$\sin^2 x = \frac12 - \frac12\cos 2x$, a wave about $\frac12$` : 'Even power: use the half-angle identity twice'}`;
  }, 'Odd powers dip below the axis and cancel over a full cycle. Even powers never go negative. $\\sin^2 x$ is just an ordinary wave <b>lifted to $\\frac12$</b>.', 'Show $\\sin^2 x$ up to $b = 6.25$. The area is about half the width.', (s) => s.p === 2 && s.b === 6.25),

  'trig-sub': V(bare(-1, 14.33, -1.5, 8.5), [S('t', 5, 80, 35, 5, 'θ °'), S('m', 0, 1, 0, 1, '√(a²−x²) / √(a²+x²)')], (g, { t, m }) => {
    const c = cos(rad(t)), s = sin(rad(t)); let w, h; if (!m) { w = 7.5 * c; h = 7.5 * s; } else { const k = Math.min(6, 7 / tan(rad(t))); w = k; h = k * tan(rad(t)); }
    g.poly([[1, 0], [1 + w, 0], [1 + w, h]]).right(1 + w, 0, -1).ang(1, 0, 1.1, 0, t, 'm', 'θ').txt(1 + w, h / 2, 'x', 'c', 12).txt(1 + w / 2, 0, m ? 'a' : '√(a² − x²)', 'b', 0, 17).txt(1 + w / 2, h / 2, m ? '√(a² + x²)' : 'a', 'a', m ? -40 : -14, -6);
    return m ? R`$x = a\tan\theta \Rightarrow \sqrt{a^2 + x^2} = a\sec\theta = ${n(1 / c, 3)}a$` : R`$x = a\sin\theta \Rightarrow \sqrt{a^2 - x^2} = a\cos\theta = ${n(c, 3)}a$`;
  }, 'A square root like this is the <b>missing side of a right triangle</b>. Name an angle, and the root turns into a single trig function. The triangle also converts your answer back.', 'Show the triangle for $\\sqrt{a^2 + x^2}$.', (s) => s.m === 1),

  'partial-fractions': V([-5, 5, -6, 6], [S('x', -4.5, 4.5, 3, 0.5, 'x')], (g, { x }) => {
    const p = (t) => 2 / (t - 1), q = (t) => 1 / (t + 2), f = (t) => p(t) + q(t); g.vline(1).vline(-2).fn(p, 'b dash').fn(q, 'c dash').fn(f); if (x === 1 || x === -2) return 'Undefined here: this is one of the two asymptotes.'; g.pt(x, p(x), 'b').pt(x, q(x), 'c').pt(x, f(x));
    return R`$\dfrac{3x + 3}{(x - 1)(x + 2)} = \dfrac{2}{x - 1} + \dfrac{1}{x + 2}$: $\;${n(f(x), 3)} = ${n(p(x), 3)} + ${n(q(x), 3)}$`.replace(/\+ (-[\d.]+)\$$/, '+ ($1)$');
  }, 'One complicated curve is really <b>two simple ones added</b>, each responsible for one asymptote. The simple ones integrate straight to logs.', 'Find where the orange and green pieces cancel, giving $0$.', (s) => s.x === -1),

  technique: V(bare(0, 20, 0, 13), [S('i', 0, 4, 0, 1, 'example')], (g, { i }) => {
    const T = [['basic form?', '∫ x³ dx'], ['inside with its derivative?', '∫ 2x·cos(x²) dx'], ['product of two types?', '∫ x·eˣ dx'], ['factorable denominator?', '∫ 1/(x²−1) dx'], ['√ of a² ± x²?', '∫ √(4−x²) dx']], N = ['power rule', 'u-substitution', 'by parts', 'partial fractions', 'trig substitution'];
    T.forEach(([q], k) => { const y = 10.6 - k * 2.5; g.tape(1, y, 9.5, 1.9, q, k === i ? 'f a' : k < i ? 'f m' : 'cell'); if (k < 4) g.arrow(5.7, y, 5.7, y - 0.55, 'm'); if (k <= i) g.txt(11, y + 0.95, k === i ? `yes → ${N[k]}` : 'no', k === i ? 'c' : 'm', 0, 4, 'start'); });
    return ['$\\int x^3\\,dx = \\frac{x^4}{4} + C$', '$\\int 2x\\cos(x^2)\\,dx = \\sin(x^2) + C$', '$\\int xe^x\\,dx = xe^x - e^x + C$', '$\\int \\frac{dx}{x^2 - 1} = \\frac12\\ln\\left|\\frac{x - 1}{x + 1}\\right| + C$', '$\\int \\sqrt{4 - x^2}\\,dx$: let $x = 2\\sin\\theta$'][i];
  }, 'Walk down the list and <b>stop at the first yes</b>. Starting with the simplest question saves you from doing a hard method on an easy integral.', 'Find the example that needs integration by parts.', (s) => s.i === 2),

  improper: tailV('The region goes on forever, but it thins out. If it thins <b>fast enough</b>, the total area settles on a finite number. Slide $b$ out and watch.', 'With $p = 2$, collect more than $0.95$ of area.', (s) => s.p === 2 && s.b >= 21),
  'improper-compare': tailV('Compare powers. $\\frac1x$ looks almost the same as $\\frac{1}{x^2}$, yet its area never stops growing. The border is exactly <b>$p = 1$</b>.', 'Find the largest $p$ whose area is infinite.', (s) => s.p === 1),

  'arc-length': V([-0.5, 7, -1, 4], [S('n', 1, 20, 2, 1, 'segments')], (g, { n: N }) => {
    const f = (x) => 1.5 + 1.4 * sin(1.3 * x), B = 6; g.fn(f, 'a', 0, B); let L = 0; range(0, N - 1).forEach((i) => { const a = (i * B) / N, b = ((i + 1) * B) / N; L += Math.hypot(b - a, f(b) - f(a)); g.seg(a, f(a), b, f(b), 'b'); if (N < 6) g.seg(a, f(a), b, f(a), 'm dash').seg(b, f(a), b, f(b), 'm dash'); }); range(0, N).forEach((i) => g.pt((i * B) / N, f((i * B) / N), 'b'));
    return R`Straight pieces: $${n(L, 3)}$. True length: $${n(simp((x) => sqrt(1 + (1.82 * cos(1.3 * x)) ** 2), 0, B), 3)}$`;
  }, 'Each orange piece is the hypotenuse of a tiny triangle, $\\sqrt{dx^2 + dy^2}$. Factor out $dx$ and you get $\\sqrt{1 + (y\')^2}\\,dx$. More pieces, better fit.', 'Use all $20$ segments.', (s) => s.n === 20),

  shells: V(bare(-4.2, 11.13, -2, 8), [S('x', 0.25, 3, 1.5, 0.25, 'shell at x')], (g, { x }) => {
    const f = (t) => 5 - t * t / 2 + 0.2 * t, y = f(x), e = 0.28, ring = (h, c) => g.param((t) => x * cos(t), (t) => h + e * x * sin(t), 0, 2 * PI, c); g.area(f, 0, 3, 'f a flat').param((t) => -t, f, 0, 3, 'm dash').fn((t) => (t < 0 || t > 3 ? NaN : f(t))).seg(0, -1.5, 0, 7, 'm').seg(-x, 0, -x, y, 'b').seg(x, 0, x, y, 'b thick'); ring(0, 'b'); ring(y, 'f b'); const W0 = 0.55 * 2 * PI * x; g.rect(4.4, 0.6, W0 * 0.95, y * 0.8, 'f b').txt(4.4 + W0 * 0.47, 0.6, `2πx = ${n(2 * PI * x)}`, 'b', 0, 17).txt(4.4, 0.6 + y * 0.4, n(y), 'b', -14);
    return R`Unrolled: $2\pi(${n(x)}) \times ${n(y)} \times dx$. Volume out to here: $${n(simp((t) => 2 * PI * t * f(t), 0, x))}$`;
  }, 'Spin a thin strip around the $y$-axis and it makes a tin can with no lids. Cut it and <b>unroll it flat</b>: a sheet $2\\pi x$ wide and $f(x)$ tall.', 'Take the outermost shell, at $x = 3$.', (s) => s.x === 3),

  euler: V([-0.3, 3.2, -0.5, 12], [S('n', 1, 24, 3, 1, 'steps')], (g, { n: N }) => {
    const h = 2.4 / N; g.fn((x) => exp(x), 'm', 0, 2.5); let x = 0, y = 1; g.pt(0, 1, 'b'); for (let i = 0; i < N; i++) { const z = y + h * y; g.seg(x, y, x + h, z, 'b'); x += h; y = z; g.pt(x, y, 'b'); } g.seg(x, y, x, exp(2.4), 'c thick');
    return R`$y' = y$, step $h = ${n(h, 3)}$: estimate $${n(y, 3)}$, true $e^{2.4} = ${n(exp(2.4), 3)}$`;
  }, 'Read the slope, walk straight for one step, read again. Each step drifts a bit off the true curve (grey). <b>Smaller steps</b> correct the course more often.', 'Get the estimate above $9.8$.', (s) => (1 + 2.4 / s.n) ** s.n > 9.8),

  cooling: V([-1, 21, -8, 108], [S('t', 0, 20, 4, 1, 'minutes'), S('R', 0, 40, 20, 10, 'room °')], (g, { t, R: r }) => {
    const f = (x) => r + (95 - r) * exp(-0.15 * x), m = -0.15 * (f(t) - r); g.hline(r, 'b dash').fn(f, 'a', 0); tang(g, f, t, 'b', m); g.seg(t, r, t, f(t), 'c thick').pt(t, f(t));
    return R`$T = ${n(f(t), 1)}^\circ$, gap $${n(f(t) - r, 1)}^\circ$, cooling at $${n(-m, 1)}^\circ$ per minute`;
  }, 'The green gap to room temperature drives everything. Big gap, fast cooling. As the gap closes, the curve <b>levels off at the room</b>, not at zero.', 'Wait until the gap is under $5^\\circ$.', (s) => (95 - s.R) * exp(-0.15 * s.t) < 5),

  logistic: V([-0.5, 12, -8, 112], [S('t', 0, 11, 2, 0.5, 't'), S('p', 5, 95, 5, 5, 'start P₀')], (g, { t, p }) => {
    const f = (x) => 100 / (1 + ((100 - p) / p) * exp(-0.8 * x)), y = f(t), m = 0.8 * y * (1 - y / 100); slopes(g, (x, z) => 0.8 * z * (1 - z / 100), range(0.5, 11.5, 1), range(10, 90, 20), 14); g.hline(100, 'b dash').hline(50, 'c dash').fn(f, 'a', 0); tang(g, f, t, 'b', m); g.pt(t, y);
    return R`$P = ${n(y, 1)}$, growth rate $${n(m, 1)}$ ${abs(y - 50) < 5 ? '(near its maximum)' : y < 50 ? '(still speeding up)' : '(slowing down)'}`;
  }, 'Growth starts like an exponential, then crowding kicks in. It is fastest at <b>half the capacity</b> (green line) and fades out at the ceiling.', 'Start at exactly the population that grows fastest.', (s) => s.p === 50),

  parametric: paramV((x, y, dx, dy) => R`$\dfrac{dy}{dx} = \dfrac{dy/dt}{dx/dt} = \dfrac{${n(dy)}}{${n(dx)}} = ${abs(dx) < 1e-9 ? '\\text{undefined}' : n(dy / dx)}$`, 'The two thin arrows are the speeds across and up. The tangent is their combination, so its slope is <b>up-speed over across-speed</b>. The $dt$’s cancel.', 'Find the vertical tangent.', (s) => s.t === 0),
  'param-second': paramV((x, y, dx, dy, t) => R`$\dfrac{dy}{dx} = \dfrac{t^2 - 1}{t}, \quad \dfrac{d^2y}{dx^2} = \dfrac{1 + 1/t^2}{t}${t ? ` = ${n((1 + 1 / (t * t)) / t)}` : ''}$: ${t > 0 ? 'concave up' : t < 0 ? 'concave down' : 'undefined at $t = 0$'}`, 'The second derivative asks how the <b>slope changes with $x$</b>, not with $t$. So you differentiate the slope and divide by $dx/dt$ once more.', 'Find a concave up point with a flat tangent.', (s) => s.t === 1),
  'param-speed': paramV((x, y, dx, dy, t) => R`Speed $= \sqrt{${n(dx)}^2 + ${n(dy)}^2} = ${n(Math.hypot(dx, dy))}$. Distance from $t = -2$: $${n(simp((u) => Math.hypot(u, u * u - 1), -2, Math.max(t, -1.9999)))}$`.replace(/(\{|\+ )(-[\d.]+)\^2/g, '$1($2)^2'), 'Across-speed and up-speed are the legs of a right triangle. The <b>true speed is the hypotenuse</b>. Add up speed times time and you get the distance along the path.', 'Find a moment when the speed is exactly $1$.', (s) => abs(Math.hypot(s.t, s.t * s.t - 1) - 1) < 1e-6),

  'vector-motion': V(STD, [S('t', 0, 6.25, 1, 0.25, 'time t')], (g, { t }) => {
    const x = 5 * cos(t), y = 3 * sin(t), vx = -5 * sin(t), vy = 3 * cos(t); g.param((u) => 5 * cos(u), (u) => 3 * sin(u), 0, 2 * PI, 'm').arrow(0, 0, x, y, 'm').arrow(x, y, x + vx * 0.6, y + vy * 0.6, 'b').arrow(x, y, x - x * 0.5, y - y * 0.5, 'c').pt(x, y);
    return R`$\vec v = \langle ${n(vx)}, ${n(vy)}\rangle$ (orange), $\vec a = \langle ${n(-x)}, ${n(-y)}\rangle$ (green), speed $${n(Math.hypot(vx, vy))}$`;
  }, 'Velocity always points <b>along the path</b>, the way the object is heading. Acceleration points to the inside of the turn, pulling the path into a curve.', 'Find a moment when the speed is greater than $4.99$.', (s) => Math.hypot(5 * sin(s.t), 3 * cos(s.t)) > 4.99),

  'polar-deriv': V(polarV(4.5), [S('t', 0, 360, 30, 10, 'θ °')], (g, { t }) => {
    const r = (a) => 2 + 2 * sin(a), a = rad(t), dr = 2 * cos(a), x = r(a) * cos(a), y = r(a) * sin(a), dx = dr * cos(a) - r(a) * sin(a), dy = dr * sin(a) + r(a) * cos(a), L = Math.hypot(dx, dy) || 1; polarGrid(g, 4).param((u) => r(u) * cos(u), (u) => r(u) * sin(u), 0, 2 * PI, 'a', 300).seg(0, 0, x, y, 'm dash'); if (r(a) > 0.01) g.seg(x - (2.4 * dx) / L, y - (2.4 * dy) / L, x + (2.4 * dx) / L, y + (2.4 * dy) / L, 'b'); g.pt(x, y);
    return R`$r = ${n(r(a))}, \; \dfrac{dy}{dx} = \dfrac{${n(dy)}}{${n(dx)}}${r(a) < 0.01 ? '$ (a cusp)' : ` = ${abs(dx) < 1e-9 ? '\\text{undefined}' : n(dy / dx)}$`}`;
  }, '$r\'$ tells you whether the arm is getting longer, <b>not</b> the slope of the curve. To get the slope, turn it into $x$ and $y$ first, then divide.', 'Find the horizontal tangent at the top.', (s) => s.t === 90),

  'polar-area': V(polarV(4.5), [S('b', 0, 360, 90, 15, 'sweep to θ °'), S('n', 4, 24, 12, 4, 'wedges')], (g, { b, n: N }) => {
    const r = (a) => 2 + 1.8 * sin(a), B = rad(b), w = B / N; let s = 0; polarGrid(g, 4); range(0, N - 1).forEach((i) => { const m = (i + 0.5) * w; s += 0.5 * r(m) ** 2 * w; g.poly(petals(() => r(m), i * w, (i + 1) * w).filter((_, k) => k === 0 || k % 8 === 1), 'f b'); }); g.param((u) => r(u) * cos(u), (u) => r(u) * sin(u), 0, 2 * PI, 'a');
    return R`Wedges: $${n(s, 3)}$. Exact $\frac12\int_0^{${b}^\circ} r^2\,d\theta = ${n(b ? simp((u) => 0.5 * r(u) ** 2, 0, B) : 0, 3)}$`;
  }, 'Polar regions are cut into <b>pizza slices</b>, not rectangles. A thin slice has area $\\frac12r^2\\,d\\theta$, which is where the $\\frac12$ and the square come from.', 'Sweep out the whole region.', (s) => s.b === 360),

  'polar-between': V(polarV(4.5), [S('a', 0, 180, 30, 15, 'from θ °'), S('b', 0, 180, 150, 15, 'to θ °')], (g, { a, b }) => {
    const o = (t) => 4 * sin(t), A = rad(a), B = rad(b); polarGrid(g, 4); if (b > a) g.poly([...petals(o, A, B).slice(1), ...petals(() => 2, B, A).slice(1)], 'f b'); g.param((u) => o(u) * cos(u), (u) => o(u) * sin(u), 0, PI, 'a').circle(0, 0, 2, 'c').seg(0, 0, 4 * cos(A), 4 * sin(A), 'm dash').seg(0, 0, 4 * cos(B), 4 * sin(B), 'm dash');
    return R`$\frac12\int \left[(4\sin\theta)^2 - 2^2\right]d\theta = ${n(b > a ? simp((t) => 0.5 * (o(t) ** 2 - 4), A, B) : 0, 3)}$ ${a === 30 && b === 150 ? '✓ outside the circle, inside the curve' : a < 30 || b > 150 ? '(includes places where the circle is outside: subtracted)' : ''}`;
  }, 'The curves cross where $4\\sin\\theta = 2$, at $30^\\circ$ and $150^\\circ$. Between those angles take big wedge minus small wedge. Use $R^2 - r^2$, <b>not</b> $(R - r)^2$.', 'Take only the right half of the region, up to $90^\\circ$.', (s) => s.a === 30 && s.b === 90),

  sequences: V([-0.5, 21, -2.3, 2.6], [S('N', 1, 20, 5, 1, 'n'), S('m', 0, 2, 0, 1, 'sequence')], (g, { N, m }) => {
    const f = [(k) => (2 * k) / (k + 3), (k) => (-1) ** k * 1.5, (k) => 2 * (-0.8) ** k][m]; if (m !== 1) g.hline([2, 0, 0][m], 'b dash'); range(1, N).forEach((k) => g.pt(k, f(k), k === N ? 'c' : 'a'));
    return [R`$a_n = \dfrac{2n}{n + 3}$, $a_{${N}} = ${n(f(N), 3)} \to 2$: converges`, R`$a_n = 1.5(-1)^n$ jumps forever: diverges, though it stays bounded`, R`$a_n = 2(-0.8)^n$, $a_{${N}} = ${n(f(N), 3)} \to 0$: converges`][m];
  }, 'Convergence is about where the dots <b>end up</b>. They may climb, or bounce from side to side, as long as they close in on one height.', 'Find the bounded sequence that never settles.', (s) => s.m === 1),

  'nth-term': V([-0.5, 21, -1, 12], [S('N', 1, 20, 6, 1, 'terms N'), S('m', 0, 1, 0, 1, 'n/(n+2) or 1/n²')], (g, { N, m }) => {
    const f = m ? (k) => 1 / (k * k) : (k) => k / (k + 2) * 0.8; range(1, N).forEach((k) => g.rect(k - 0.35, 0, 0.7, f(k), 'f b')); const s = partials(g, f, N, m ? PI * PI / 6 : null);
    return m ? R`Terms $\to 0$, sums level off at $${n(s, 3)}$. (The test alone would not prove it.)` : R`Terms $\to 0.8$, not $0$. The sum is already $${n(s)}$ and keeps climbing: <b>diverges</b>`;
  }, 'If the bars never shrink to nothing, you keep adding real amounts forever, so the total cannot settle. Shrinking bars are <b>necessary, but not enough</b>.', 'Switch to a series whose terms do go to $0$.', (s) => s.m === 1),

  'geo-series': V([-0.5, 16, -4, 11], [S('r', -1.2, 1.2, 0.6, 0.1, 'ratio r'), S('N', 1, 15, 8, 1, 'terms')], (g, { r, N }) => {
    const L = abs(r) < 1 - 1e-9 ? 2 / (1 - r) : null; const s = partials(g, (k) => 2 * r ** (k - 1), N, L);
    return R`$\sum 2(${n(r)})^n$: $S = ${n(s, 3)}$, ${L == null ? '<b>diverges</b>, since $|r| \\ge 1$' : R`limit $\dfrac{2}{1 - ${r < 0 ? `(${n(r)})` : n(r)}} = ${n(L, 3)}$`}`;
  }, 'Each term is $r$ times the last. If $|r| < 1$ the steps shrink and the dots flatten onto $\\frac{a}{1 - r}$. Negative $r$ <b>zigzags</b> into it.', 'Make a series that adds up to $4$.', (s) => abs(s.r - 0.5) < 1e-9),

  telescoping: V(bare(-0.5, 13, -1, 7.8), [S('N', 1, 8, 3, 1, 'terms N')], (g, { N }) => {
    range(1, N).forEach((k) => { const y = 7 - k * 0.85, u = 12; g.rect(0, y, u / k, 0.65, k === 1 ? 'f a' : 'f m').rect(0, y, u / (k + 1), 0.65, k === N ? 'solid b' : 'f m').txt(u / k, y + 0.32, `1/${k} − 1/${k + 1}`, k === 1 ? 'a' : 'm', k === 1 ? -46 : 40); });
    return R`$\left(1 - \frac12\right) + \dots + \left(\frac1{${N}} - \frac1{${N + 1}}\right) = 1 - \dfrac{1}{${N + 1}} = ${n(1 - 1 / (N + 1), 3)}$`;
  }, 'What one bracket takes away, the next one gives back. Everything in the middle cancels, and only the <b>very first and very last</b> pieces survive.', 'Add all $8$ terms.', (s) => s.N === 8),

  'p-series': V([0, 12.5, -0.15, 1.35], [S('p', 0.5, 3, 1, 0.25, 'p'), S('N', 2, 11, 8, 1, 'terms')], (g, { p, N }) => {
    const f = (x) => 1 / x ** p; range(1, N).forEach((k) => g.rect(k, 0, 1, f(k), 'f b')); g.area(f, 1, N + 1, 'f a flat').fn(f, 'a', 0.5); return R`$\sum \dfrac{1}{n^{${n(p)}}}$: rectangles $${n(sum(f, 1, N), 3)}$ > area $${n(simp(f, 1, N + 1), 3)}$. ${p > 1 ? 'Area is finite forever: <b>converges</b>' : 'Area grows without limit: <b>diverges</b>'}`;
  }, 'The rectangles are the series, the shaded region is an integral. They grow together, so they share the same fate. The border is $p = 1$.', 'Make the series converge.', (s) => s.p > 1),

  comparison: V([-0.5, 13, -0.15, 1.9], [S('N', 1, 12, 6, 1, 'terms N')], (g, { N }) => {
    const a = (k) => 1 / (k * k + 2), b = (k) => 1 / (k * k); range(1, N).forEach((k) => g.rect(k - 0.4, 0, 0.8, b(k), 'f b').rect(k - 0.4, 0, 0.8, a(k), 'f a')); g.hline(PI * PI / 6, 'b dash'); let s = 0, t = 0; range(1, N).forEach((k) => { s += a(k); t += b(k); g.pt(k, s).pt(k, t, 'b'); });
    return R`$\sum\dfrac{1}{n^2 + 2} = ${n(s, 3)}$ stays under $\sum\dfrac{1}{n^2} = ${n(t, 3)} \le 1.645$`;
  }, 'Every coloured bar fits <b>inside</b> an orange one. The orange total is finite, so the smaller total has a ceiling and must converge as well.', 'Add all $12$ terms and check it stays below.', (s) => s.N === 12),

  'ratio-test': V([-0.5, 13, -0.3, 2.5], [S('x', 0.5, 3, 1.5, 0.25, 'x'), S('m', 0, 1, 0, 1, 'xⁿ/n! or n(x/2)ⁿ')], (g, { x, m }) => {
    const f = m ? (k) => (k * (x / 2) ** k) / 2 : (k) => x ** k / fact(k), q = (k) => f(k + 1) / f(k), L = m ? x / 2 : 0; g.hline(1, 'b dash').txt(12, 1, 'ratio = 1', 'b', 0, -7); range(1, 11).forEach((k) => { g.rect(k - 0.35, 0, 0.7, f(k), 'f m'); g.pt(k, q(k), 'a'); });
    return R`Ratios $\to L = ${n(L)}$: ${L < 1 ? '<b>converges</b>' : L > 1 ? '<b>diverges</b>' : 'the test says nothing'}`;
  }, 'The dots show each term divided by the one before. If they settle <b>below $1$</b>, the series eventually shrinks like a geometric one, so it converges.', 'Find a case where the test is inconclusive.', (s) => s.m === 1 && s.x === 2),

  'alt-series': V([-0.5, 17, -0.3, 1.25], [S('N', 1, 16, 4, 1, 'terms N')], (g, { N }) => {
    const f = (k) => (-1) ** (k + 1) / k; let s = 0, p = 0; g.hline(log(2), 'b dash'); range(1, N).forEach((k) => { p = s; s += f(k); if (k > 1) g.seg(k - 1, p, k, s, 'm'); g.pt(k, s, k % 2 ? 'a' : 'c'); }); g.seg(N, s, N, s + f(N + 1), 'b thick');
    return R`$S_{${N}} = ${n(s, 4)}$, limit $\ln 2 = ${n(log(2), 4)}$. Error $${n(abs(s - log(2)), 4)} \le b_{${N + 1}} = ${n(1 / (N + 1), 4)}$`;
  }, 'The sums hop over the answer again and again, each hop smaller than the last. The answer is <b>always between two dots</b>, so the error is less than the next hop.', 'Get the error bound below $0.07$.', (s) => 1 / (s.N + 1) < 0.07),

  'abs-cond': V([-0.5, 21, -0.4, 4], [S('N', 1, 20, 8, 1, 'terms N'), S('p', 1, 2, 1, 1, 'power of n')], (g, { N, p }) => {
    let a = 0, b = 0; range(1, N).forEach((k) => { a += (-1) ** (k + 1) / k ** p; b += 1 / k ** p; g.pt(k, a).pt(k, b, 'b'); });
    return p === 1 ? R`$\sum\frac{(-1)^{n+1}}{n}$ settles, but $\sum\frac1n = ${n(b)}$ keeps climbing: <b>conditional</b>` : R`Both settle, $\sum\frac{1}{n^2} = ${n(b, 3)}$: <b>absolute</b>`;
  }, 'Orange adds the sizes only, with no cancelling. If even <b>that</b> converges, the series is absolutely convergent. If it needs the minus signs, it is conditional.', 'Show an absolutely convergent series.', (s) => s.p === 2),

  convergence: V([-0.5, 16, -0.5, 5.5], [S('m', 0, 4, 0, 1, 'series'), S('N', 1, 15, 10, 1, 'terms')], (g, { m, N }) => {
    const F = [(k) => k / (k + 1) * 0.6, (k) => 1 / k, (k) => 1 / k ** 2, (k) => 2 ** k / fact(k), (k) => (-1) ** (k + 1) / k][m], s = partials(g, F, N, [null, null, PI * PI / 6, null, log(2)][m]); range(1, N).forEach((k) => g.rect(k - 0.3, 0, 0.6, F(k), 'f b'));
    return [R`Terms do not go to $0$: <b>nth-term test</b>, diverges`, R`$\sum\frac1n$: <b>p-series</b> with $p = 1$, diverges (slowly!)`, R`$\sum\frac1{n^2}$: <b>p-series</b> with $p = 2$, converges`, R`$\sum\frac{2^n}{n!}$: factorial means <b>ratio test</b>, converges`, R`$\sum\frac{(-1)^{n+1}}{n}$: <b>alternating series test</b>, converges`][m] + `. $S_{${N}} = ${n(s, 3)}$`;
  }, 'Look at the <b>form of the terms</b> to choose a test: not shrinking, a plain power, a factorial or exponential, alternating signs. The dots show the verdict.', 'Find the one where you would use the ratio test.', (s) => s.m === 3),

  radius: powerV('Inside the green band, more terms bring the polynomial closer to the true curve (grey). Outside, more terms make it <b>worse</b>. Half the width of the band is $R$.', 'Try a point outside the band.', (s) => abs(s.x) > 1 + 1e-9),
  interval: powerV('The band is $|x| < 1$. The two <b>edges</b> are special: the ratio test gives $1$ there and says nothing, so each must be checked by hand. Here both fail.', 'Test the endpoint $x = -1$, and watch the sum flip as you change the number of terms.', (s) => abs(s.x + 1) < 1e-9),

  'series-ops': V([-2.6, 2.6, -0.6, 2.2], [S('N', 0, 8, 1, 1, 'terms after 1'), S('m', 0, 1, 0, 1, 'e^(−x²) / 1/(1+x²)')], (g, { N, m }) => {
    const f = m ? (x) => 1 / (1 + x * x) : (x) => exp(-x * x), P = (x) => sum((k) => ((-1) ** k * x ** (2 * k)) / (m ? 1 : fact(k)), 0, N); g.fn(f, 'm').fn(P); if (m) g.vline(-1, 'b dash').vline(1, 'b dash');
    return m ? R`Put $-x^2$ into $\frac{1}{1 - u}$: $\;1 - x^2 + x^4 - \cdots$ (only for $|x| < 1$)` : R`Put $-x^2$ into $e^u$: $\;1 - x^2 + \frac{x^4}{2!} - \cdots$ (works for every $x$)`;
  }, 'No derivatives needed. Take a series you know and <b>swap in</b> a new inside. The new polynomial hugs the new curve just as the old one did.', 'Build $e^{-x^2}$ with $8$ terms.', (s) => s.m === 0 && s.N === 8),

  taylor: taylorV([-5, 5, -3, 3], cos, cCos, '\\cos x', 'At the orange point the polynomial copies the height, then the slope, then the bend. Each new degree matches <b>one more derivative</b>, so it hugs the curve further out.', 'Reach an error below $0.01$ at $x = 2$.', (s) => s.x === 2 && s.N >= 8),
  maclaurin: taylorV([-7, 7, -3, 3], sin, cSin, '\\sin x', 'Sine is odd, so only odd powers appear: moving to an even degree changes <b>nothing</b>. The signs alternate, and the factorials pull the terms down.', 'Match the curve to degree $9$.', (s) => s.N === 9),
  'taylor-approx': taylorV([-3, 3, -1, 9], exp, cExp, 'e^{x}', 'Plug a number near the center into the polynomial and you get an estimate using only $+$ and $\\times$. Close to $0$, a few terms are plenty. <b>Farther out you need more</b>.', 'Estimate $e^{0.5}$ with an error below $0.001$.', (s) => s.x === 0.5 && s.N >= 4),
  'known-sums': V([-0.5, 11, -0.5, 8.5], [S('N', 1, 10, 3, 1, 'terms'), S('x', 0.5, 2, 1, 0.5, 'x')], (g, { N, x }) => {
    const s = partials(g, (k) => x ** (k - 1) / fact(k - 1), N, exp(x)); return R`$\sum_{n=0}^{\infty}\dfrac{${n(x)}^n}{n!} = e^{${n(x)}} = ${n(exp(x), 4)}$, so far $${n(s, 4)}$`;
  }, 'A sum of plain numbers can be a famous function <b>in disguise</b>. Spot $\\frac{x^n}{n!}$ and you know the total at once: it is $e^x$ at that $x$.', 'Make a series whose sum is $e^2$.', (s) => s.x === 2),
  lagrange: V([-2.6, 2.6, -0.6, 8], [S('N', 0, 6, 1, 1, 'degree n'), S('x', 0.25, 2, 1.5, 0.25, 'x')], (g, { N, x }) => {
    const P = (t) => sum((k) => t ** k / fact(k), 0, N), B = (t) => (exp(2) * abs(t) ** (N + 1)) / fact(N + 1); g.area((t) => Math.min(P(t) + B(t), 60), 0, 2, 'f b flat', (t) => Math.max(P(t) - B(t), -60)).fn(exp, 'm').fn(P).pt(x, exp(x), 'c').pt(x, P(x));
    return R`Error $${n(exp(x) - P(x), 4)} \le \dfrac{e^2}{${N + 1}!}(${n(x)})^{${N + 1}} = ${n(B(x), 4)}$`;
  }, 'The orange band is a <b>guarantee</b>: the true curve cannot leave it. You find it without knowing the true value. The factorial makes it collapse as $n$ grows.', 'At $x = 1$, get the guaranteed error below $0.1$.', (s) => s.x === 1 && exp(2) / fact(s.N + 1) < 0.1)
};

function tailV(see, goal, ok) {
  return V([-0.5, 31, -0.12, 1.2], [S('b', 2, 30, 4, 1, 'go out to b'), S('p', 0.5, 3, 2, 0.5, 'p')], (g, { b, p }) => {
    const f = (x) => 1 / x ** p, A = p === 1 ? log(b) : (b ** (1 - p) - 1) / (1 - p); g.area(f, 1, b).fn(f, 'm', 0.6).vline(b);
    return R`$\int_1^{${b}} \dfrac{dx}{x^{${n(p)}}} = ${n(A, 3)}$ ${p > 1 ? R`$\to ${n(1 / (p - 1), 3)}$: <b>converges</b>` : R`$\to \infty$: <b>diverges</b>`}`;
  }, see, goal, ok);
}
function paramV(read, see, goal, ok) {
  return V([-1.5, 4, -1.8, 1.8], [S('t', -2, 2, -1.5, 0.25, 't')], (g, { t }) => {
    const x = (u) => u * u / 2, y = (u) => u ** 3 / 3 - u, dx = t, dy = t * t - 1; g.param(x, y, -2.4, 2.4, 'm').param(x, y, -2, Math.max(t, -1.999), 'a thick'); const k = 0.5; g.arrow(x(t), y(t), x(t) + dx * k, y(t), 'c').arrow(x(t) + dx * k, y(t), x(t) + dx * k, y(t) + dy * k, 'm').arrow(x(t), y(t), x(t) + dx * k, y(t) + dy * k, 'b thick').pt(x(t), y(t));
    return read(x(t), y(t), dx, dy, t);
  }, see, goal, ok);
}
