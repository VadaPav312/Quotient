import { V, S, R, n, STD, bare, range } from './engine.js';
import { limitHole } from './precalc.js';

const { sin, cos, exp, log, sqrt, abs, PI, atan } = Math;
export const simp = (f, a, b, N = 200) => { let s = f(a) + f(b); const h = (b - a) / N; for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
export const d1 = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
// Tangent segment of fixed screen length at x.
export const tang = (g, f, x, cls = 'b', m = d1(f, x), len = 95) => { const u = len / Math.hypot(g.kx, m * g.ky); return g.seg(x - u, f(x) - u * m, x + u, f(x) + u * m, cls); };
// Riemann rectangles; at = 0 left, 1 right, 0.5 midpoint. Returns the sum.
export const riem = (g, f, a, b, N, at, cls = 'f b') => { const w = (b - a) / N; let s = 0; for (let i = 0; i < N; i++) { const y = f(a + (i + at) * w); s += y * w; g.rect(a + i * w, 0, w, y, cls); } return s; };
export const slopes = (g, F, xs, ys, len = 16) => { for (const x of xs) for (const y of ys) { const m = F(x, y); if (!Number.isFinite(m)) continue; const u = len / 2 / Math.hypot(g.kx, m * g.ky); g.seg(x - u, y - u * m, x + u, y + u * m, 'm'); } return g; };
// f on top, f' underneath as the slope read off f.
const slopeTrace = (view, f, df, x0, lo, hi, step, texF, texD, see, goal, ok) => V(view, [S('x', lo, hi, x0, step, 'x')], (g, { x }) => {
  g.fn(f).fn(df, 'c dash'); tang(g, f, x, 'b', df(x)); g.pt(x, f(x)).pt(x, df(x), 'c').seg(x, f(x), x, df(x), 'm dash');
  return R`Slope of $${texF}$ at $x = ${n(x)}$ is $${n(df(x))}$, the height of $${texD}$`;
}, see, goal, ok);
const cubic = (x) => x ** 3 / 3 - x * x - 3 * x + 3, dc = (x) => x * x - 2 * x - 3; // crit at -1, 3

export default {
  limits: limitHole('Get within $0.1$ of $x = 2$.'),

  'limit-laws': V([-1, 5, -2, 9], [S('h', -2, 2, -1.5, 0.1, 'distance from 2')], (g, { h }) => {
    const f = (x) => 1 + x, p = (x) => 3 - x / 2, x = 2 + h; g.fn(f).fn(p, 'b').fn((t) => f(t) + p(t), 'c').vline(2).pt(x, f(x)).pt(x, p(x), 'b').pt(x, f(x) + p(x), 'c');
    return R`$f \to 3, \; g \to 2$. Now $f + g = ${n(f(x) + p(x))} \to 5$ and $fg = ${n(f(x) * p(x))} \to 6$`;
  }, 'As $x \\to 2$, $f$ heads for $3$ and $g$ for $2$. So their sum has no choice but to head for $5$, and their product for $6$. That is all the limit laws say.', 'Bring $x$ exactly to $2$.', (s) => abs(s.h) < 1e-9),

  squeeze: V([-1.6, 1.6, -1.3, 1.3], [S('x', -1.5, 1.5, 1, 0.02, 'x')], (g, { x }) => {
    const f = (t) => (abs(t) < 1e-6 ? 0 : t * t * sin(1 / t)); g.fn((t) => t * t, 'b').fn((t) => -t * t, 'c'); g.path(range(-800, 800).map((i) => [i / 500, f(i / 500)])); g.pt(x, f(x)).seg(x, -x * x, x, x * x, 'm');
    return R`$${n(-x * x, 3)} \le x^2\sin\frac1x \le ${n(x * x, 3)}$`;
  }, 'The middle curve wiggles infinitely often near $0$, but it is <b>trapped</b>. As both walls close to $0$, it has nowhere else to go.', 'Close the gap to less than $0.02$ wide.', (s) => 2 * s.x * s.x < 0.02),

  'limits-inf': V((s) => [-s.w * 0.1, s.w, -1, 6], [S('w', 5, 100, 5, 5, 'zoom out to x ='), S('a', 1, 5, 3, 1, 'top coefficient')], (g, { w, a }) => {
    const f = (x) => (a * x * x + 4 * x) / (x * x + 2); g.hline(a, 'b dash').fn(f).pt(w, f(w), 'c');
    return R`$\dfrac{${a}x^2 + 4x}{x^2 + 2}$ at $x = ${w}$ is $${n(f(w), 3)} \to ${a}$`;
  }, 'Zoom out. The small terms $4x$ and $2$ stop mattering next to $x^2$, and the curve flattens onto the <b>ratio of leading coefficients</b>.', 'Zoom out all the way to $x = 100$.', (s) => s.w === 100),

  continuity: V(STD, [S('k', -4, 4, -2, 0.5, 'k')], (g, { k }) => {
    g.fn((x) => x * x / 2 - 1, 'a', -7.7, 2).fn((x) => -x / 2 + 2 + k, 'b', 2, 7.7).pt(2, 1, 'a'); if (k) g.hole(2, 1 + k, 'b');
    return R`Left piece ends at $1$. Right piece starts at $${n(1 + k)}$ ${k ? '(a gap)' : '(<b>continuous</b>)'}`;
  }, 'Continuous means you can draw it without lifting the pen. Slide the right piece until the ends <b>meet</b>. Solving for $k$ is doing exactly this.', 'Close the gap.', (s) => s.k === 0),

  'disc-types': V(STD, [S('t', 0, 3, 0, 1, 'type')], (g, { t }) => {
    if (t === 0) g.fn((x) => x * x / 4 - 1); if (t === 1) g.fn((x) => x * x / 4 - 1).hole(2, 0).pt(2, 2.5, 'b'); if (t === 2) g.fn((x) => x / 2 - 2, 'a', -7.7, 2).fn((x) => x / 2 + 1, 'a', 2, 7.7).pt(2, -1).hole(2, 2); if (t === 3) g.vline(2, 'b dash').fn((x) => (x === 2 ? NaN : 1 / (x - 2)));
    return ['Continuous at $x = 2$: limit and value agree.', '<b>Removable</b>: the limit is $0$, but the point was put somewhere else.', '<b>Jump</b>: the left limit is $-1$, the right limit is $2$.', '<b>Infinite</b>: the function blows up along $x = 2$.'][t];
  }, 'Ask what happens as you walk into $x = 2$. A single misplaced dot can be fixed. A cliff or a wall cannot.', 'Find the one that could be repaired by moving a single point.', (s) => s.t === 1),

  ivt: V([-0.5, 6, -4, 6], [S('N', -3, 5, 1, 0.5, 'target N')], (g, { N }) => {
    const f = (x) => -3 + 8 * ((x - 0.5) / 5) + 1.6 * sin((x - 0.5) * PI * 0.8), X = []; for (let x = 0.5; x < 5.5; x += 0.005) if ((f(x) - N) * (f(x + 0.005) - N) <= 0 && (!X.length || x - X[X.length - 1] > 0.02)) X.push(x); g.fn(f, 'a', 0.5, 5.5).hline(N, 'b').pt(0.5, f(0.5), 'm', 'f(a) = −3', 4, 16).pt(5.5, f(5.5), 'm', 'f(b) = 5', -56); X.forEach((x) => g.seg(x, 0, x, N, 'c dash').pt(x, N, 'c'));
    return R`$f(c) = ${n(N)}$ at ${X.length} place${X.length === 1 ? '' : 's'}: $c \approx ${X.map((x) => n(x)).join(', \\;') || '\\text{endpoint}'}$`;
  }, 'To get from height $-3$ to height $5$ without lifting the pen, you must <b>pass through every height</b> in between, at least once.', 'Find a height that is hit three times.', (s) => { const f = (x) => -3 + 8 * ((x - 0.5) / 5) + 1.6 * sin((x - 0.5) * PI * 0.8); let c = 0; for (let x = 0.5; x < 5.5; x += 0.0013) if ((f(x) - s.N) * (f(x + 0.0013) - s.N) < 0) c++; return c >= 3; }),

  'deriv-def': secant('Slide the second point toward the first. The secant line swings until it becomes the <b>tangent</b>. The derivative is the slope it settles on.', 'Shrink $h$ to $0.1$ or less.', (s) => abs(s.h) <= 0.1 && s.h !== 0),
  'avg-inst': secant('The secant slope is an average over the whole stretch. The dashed tangent is the rate at one instant. As the stretch shrinks, average <b>becomes</b> instantaneous.', 'Make the average rate exactly $1.75$.', (s) => abs(1 + s.h / 4 - 1.75) < 1e-6),

  'power-rule': V([-3, 3, -5, 7], [S('x', -2, 2, 1, 0.25, 'x'), S('n', 1, 4, 2, 1, 'power n')], (g, { x, n: k }) => {
    const f = (t) => t ** k, df = (t) => k * t ** (k - 1); g.fn(f).fn(df, 'c dash'); tang(g, f, x, 'b', df(x)); g.pt(x, f(x)).pt(x, df(x), 'c');
    return R`$\frac{d}{dx}x^{${k}} = ${k === 1 ? '1' : `${k}x${k > 2 ? `^{${k - 1}}` : ''}`}$, slope at $${n(x)}$: $${n(df(x))}$`;
  }, 'The orange line’s slope is plotted as the green height. As you slide, the green dots trace a <b>new function</b>, one power lower. That is the derivative.', 'Find where $x^3$ has slope $3$, on the left side.', (s) => s.n === 3 && s.x === -1),

  'product-quotient': V(bare(-1, 14.33, -1.3, 8.7), [S('h', 0, 1.5, 1, 0.1, 'change'), S('u', 3, 8, 6, 1, 'u'), S('v', 3, 5, 4, 1, 'v')], (g, { h, u, v }) => {
    const p = h * 1.2, q = h * 0.8; g.tape(1, 0, u, v, 'uv'); if (h) g.tape(1 + u, 0, p, v, 'v·du', 'f b').tape(1, v, u, q, 'u·dv', 'f c').rect(1 + u, v, p, q, 'solid m').txt(1 + u / 2, 0, 'u', '', 0, 16).txt(1, v / 2, 'v', '', -10);
    return R`Growth $= ${n(p * v)} + ${n(u * q)}$, tiny corner $${n(p * q)}$. So $(uv)' = u'v + uv'$`;
  }, 'Let both sides of a rectangle grow. The area gains <b>two strips</b>, one for each side growing. The corner is so small it vanishes in the limit.', 'Shrink the change until the corner is under $0.1$ but not zero.', (s) => s.h > 0 && s.h * s.h * 0.96 < 0.1),

  transcendental: V([-1, 7, -2.5, 3], [S('x', 0, 6.5, 0.5, 0.25, 'x'), S('m', 0, 2, 0, 1, 'sin / eˣ / ln')], (g, { x, m }) => {
    const f = [sin, (t) => exp(t - 3), (t) => (t > 0 ? log(t) : NaN)][m], df = [cos, (t) => exp(t - 3), (t) => (t > 0 ? 1 / t : NaN)][m], X = m === 2 ? Math.max(x, 0.25) : x; g.fn(f).fn(df, 'c dash'); tang(g, f, X, 'b', df(X)); g.pt(X, f(X)).pt(X, df(X), 'c');
    return [R`$(\sin x)' = \cos x = ${n(cos(X))}$`, R`Shifted $e^x$: slope $${n(df(X))}$ = height $${n(f(X))}$, always`, R`$(\ln x)' = \dfrac1x = ${n(1 / X)}$`][m];
  }, 'Read the slope at each point and plot it. The slopes of sine draw <b>cosine</b>. For $e^x$ they redraw the same curve: its slope equals its height.', 'See the function that is its own derivative.', (s) => s.m === 1),

  tangent: V([-4, 5, -4, 7], [S('a', -2, 3, 1, 0.5, 'a')], (g, { a }) => {
    const f = (x) => x * x / 2 - 1, y = f(a); g.fn(f).thru(a, y, a, 'b').pt(a, y, 'a', `(${n(a)}, ${n(y)})`);
    return R`$y ${sgnn(-y)} = ${n(a)}(x ${sgnn(-a)})$`;
  }, 'Two ingredients: the <b>point</b> $(a, f(a))$ comes from the function, the <b>slope</b> $f\'(a)$ comes from the derivative. Then use point-slope form.', 'Find the horizontal tangent.', (s) => s.a === 0),

  differentiability: V([-3, 3, -1.2, 2.7], [S('z', 1, 20, 1, 1, 'zoom'), S('m', 0, 2, 0, 1, 'smooth / corner / vertical')], (g, { z, m }) => {
    const F = [(x) => x * x / 2 + x / 2, abs, (x) => Math.cbrt(x)][m]; g.fn((x) => F(x / z) * z).pt(0, 0, 'b');
    return [R`Zoomed $${z}\times$: it flattens into a line, so $f'(0)$ exists`, R`Zoomed $${z}\times$: still a corner. Slopes $-1$ and $1$ disagree`, R`Zoomed $${z}\times$: it stands up vertical, slope $\to \infty$`][m];
  }, 'Differentiable means that when you zoom in, the graph <b>looks like a straight line</b>. A corner stays a corner forever. A vertical tangent has no slope.', 'Zoom in $20\\times$ on the corner.', (s) => s.m === 1 && s.z === 20),

  'chain-rule': V(bare(-11, 11, -1, 11), [S('x', -2, 3, 1, 0.5, 'x'), S('h', 0.25, 1, 1, 0.25, 'nudge')], (g, { x, h }) => {
    const u = (t) => 2 * t, y = (t) => (t * t) / 4; [9, 5, 1].forEach((k) => g.numline(-10, 10, k, 2)); const a = u(x), b = u(x + h), c = y(a), d = y(b); g.seg(x, 9, x + h, 9, 'a thick').seg(a, 5, b, 5, 'b thick').seg(c, 1, d, 1, 'c thick').arrow(x, 8.8, a, 5.2, 'm').arrow(x + h, 8.8, b, 5.2, 'm').arrow(a, 4.8, c, 1.2, 'm').arrow(b, 4.8, d, 1.2, 'm').txt(-10, 10, 'x', 'a').txt(-10, 6, 'u = 2x', 'b', 10).txt(-10, 2, 'y = u²/4', 'c', 16);
    return R`$\underbrace{2}_{du/dx} \times \underbrace{${n(a / 2)}}_{dy/du} = ${n(a)} = \dfrac{dy}{dx}$. This nudge stretched by $${n((d - c) / h)}$`;
  }, 'A nudge in $x$ is stretched once by the inside, then stretched <b>again</b> by the outside. Two stretches in a row multiply. That is the chain rule.', 'Find the $x$ where the total rate is $4$.', (s) => s.x === 2),

  implicit: V(STD, [S('t', 0, 345, 45, 15, 'move around °')], (g, { t }) => {
    const x = 4 * cos((t * PI) / 180), y = 4 * sin((t * PI) / 180); g.circle(0, 0, 4).seg(0, 0, x, y, 'm dash'); const L = 3; g.seg(x + (y / 4) * L, y - (x / 4) * L, x - (y / 4) * L, y + (x / 4) * L, 'b').pt(x, y);
    return R`$x^2 + y^2 = 16 \Rightarrow \dfrac{dy}{dx} = -\dfrac xy = ${abs(y) < 1e-9 ? '\\text{undefined}' : n(-x / y)}$`;
  }, 'The circle is not one function, but it still has a tangent at each point. The slope depends on <b>both</b> $x$ and $y$, so the answer keeps both letters.', 'Find a point where the slope is $1$.', (s) => s.t === 135 || s.t === 315),

  'inverse-deriv': V([-1, 8.2, -1, 5], [S('b', 0.5, 2, 1, 0.25, 'b')], (g, { b }) => {
    const f = (x) => x ** 3 / 2 + 0.5, a = f(b), m = 1.5 * b * b, inv = (x) => Math.cbrt(2 * x - 1); g.fn(f, 'a', 0).fn(inv, 'b', 0.5).line(1, 0, 'm dash'); tang(g, f, b, 'c', m); tang(g, inv, a, 'c', 1 / m); g.pt(b, a, 'a').pt(a, b, 'b');
    return R`$f'(${n(b)}) = ${n(m)}, \quad (f^{-1})'(${n(a)}) = \dfrac{1}{${n(m)}} = ${n(1 / m)}$`;
  }, 'Reflecting over $y = x$ swaps rise and run, so the slope turns into its <b>reciprocal</b>. Just be sure to use matching points, $b$ on $f$ and $a$ on $f^{-1}$.', 'Find a point where $f$ has slope $6$.', (s) => s.b === 2),

  'inv-trig-deriv': slopeTrace([-5, 5, -1.9, 1.9], atan, (x) => 1 / (1 + x * x), 1, -4, 4, 0.5, '\\tan^{-1}x', '\\frac{1}{1+x^2}', 'Arctangent is steepest at $0$ and flattens toward $\\pm\\frac\\pi2$. Its slope makes the green bump $\\frac{1}{1 + x^2}$: a trig inverse with a purely <b>algebraic</b> derivative.', 'Find the steepest point.', (s) => s.x === 0),

  'higher-order': V([-4, 5, -7, 7], [S('x', -2, 4, -1.5, 0.25, 'x')], (g, { x }) => {
    const f = (t) => cubic(t) / 1.6; g.fn(f).fn((t) => dc(t) / 1.6, 'b dash').fn((t) => (2 * t - 2) / 1.6, 'c dash'); tang(g, f, x, 'm', dc(x) / 1.6); g.pt(x, f(x)).pt(x, dc(x) / 1.6, 'b').pt(x, (2 * x - 2) / 1.6, 'c');
    return R`$f'$ (orange) $= ${n(dc(x) / 1.6)}$, $\;f''$ (green) $= ${n((2 * x - 2) / 1.6)}$: ${x < 1 ? 'slope is falling' : x > 1 ? 'slope is rising' : 'slope is at its lowest'}`;
  }, 'Height, slope, and <b>how the slope is changing</b>: three layers. Each derivative of a polynomial is one degree lower, cubic to parabola to line.', 'Find where $f\'\' = 0$.', (s) => s.x === 1),

  motion: V([-0.5, 5.5, -7, 9], [S('t', 0, 5, 0.5, 0.25, 'time t')], (g, { t }) => {
    const s = (u) => (2 * u ** 3) / 3 - 5 * u * u + 8 * u + 2, v = (u) => 2 * u * u - 10 * u + 8, a = (u) => 4 * u - 10; g.fn(s, 'a', 0, 5).fn(v, 'b dash', 0, 5).seg(0, -6, 5.4, -6, 'm').pt(0.2 + ((s(t) + 7) / 14) * 5, -6, 'c').pt(t, s(t)).pt(t, v(t), 'b');
    const V0 = v(t), A = a(t); return R`$v = ${n(V0)}, \; a = ${n(A)}$: ${abs(V0) < 1e-9 ? '<b>at rest</b>, about to turn' : `moving ${V0 > 0 ? 'right' : 'left'}, ${V0 * A > 0 ? 'speeding up' : A ? 'slowing down' : 'steady for an instant'}`}`;
  }, 'The green dot is the actual moving object. It turns around when $v = 0$. It speeds up when $v$ and $a$ have the <b>same sign</b>, not just when $a > 0$.', 'Find a moment when it is at rest.', (s) => s.t === 1 || s.t === 4),

  'rates-context': V([-0.5, 8.5, -8, 105], [S('t', 0, 8, 2, 0.5, 'hours')], (g, { t }) => {
    const f = (x) => 98 - x * x * 1.3, m = -2.6 * t; g.fn(f, 'a', 0, 8); tang(g, f, t, 'b', m); g.pt(t, f(t), 'a').seg(t, f(t), t + 1, f(t), 'm').seg(t + 1, f(t), t + 1, f(t) + m, 'c thick');
    return R`$W(${n(t)}) = ${n(f(t))}$ litres, $W'(${n(t)}) = ${n(m)}$ litres <b>per hour</b>: over the next hour, about $${n(-m)}$ litres drain out`;
  }, 'The height tells you how much water is in the tank. The slope tells you <b>how fast it is leaving</b> right now. Different questions, different units.', 'Find when the tank drains at $13$ litres per hour.', (s) => s.t === 5),

  'related-rates': V(bare(-1, 14.33, -1, 9), [S('x', 0, 7.5, 2, 0.5, 'foot from wall')], (g, { x }) => {
    const y = sqrt(64 - x * x); g.seg(1, -0.05, 14, -0.05, 'm').seg(1, 0, 1, 8.8, 'm').seg(1 + x, 0, 1, y, 'a thick').arrow(1 + x, 0.3, 2.6 + x, 0.3, 'b'); const v = -x / y; g.arrow(1.3, y, 1.3, Math.max(0, y + v * 1.6), 'c').txt(1 + x, 0, `x = ${n(x)}`, 'b', 0, 16).txt(1, y / 2, `y = ${n(y)}`, 'c', 8, 4, 'start');
    return R`$x^2 + y^2 = 64, \; \dfrac{dx}{dt} = 1$: $\;\dfrac{dy}{dt} = -\dfrac xy = ${n(v)}$`;
  }, 'The foot slides out at a steady speed, but the top falls slowly at first, then <b>faster and faster</b>. The equation linking $x$ and $y$ links their speeds too.', 'Find when the top falls faster than the foot slides.', (s) => s.x / sqrt(64 - s.x * s.x) > 1),

  linearization: V([-0.5, 9, -0.5, 3.8], [S('x', 0, 9, 7, 0.5, 'estimate at x')], (g, { x }) => {
    const L = (t) => 2 + (t - 4) / 4; g.fn((t) => (t < 0 ? NaN : sqrt(t)), 'a', 0).fn(L, 'b').seg(x, sqrt(x), x, L(x), 'c thick').pt(4, 2, 'm').pt(x, L(x), 'b');
    return R`$\sqrt{${n(x)}} \approx 2 + \frac14(${n(x)} - 4) = ${n(L(x), 3)}$, true $${n(sqrt(x), 3)}$, error $${n(L(x) - sqrt(x), 3)}$`;
  }, 'Up close, a curve is almost its tangent line. So use the easy line to estimate the hard curve. The green error stays tiny <b>near</b> $x = 4$ and grows away from it.', 'Estimate $\\sqrt{4.5}$.', (s) => s.x === 4.5),

  mvt: V([-0.5, 6, -1, 8], [S('c', 0.5, 5, 1, 0.25, 'c')], (g, { c }) => {
    const f = (x) => x * x / 4 + 0.5, M = 1.375, A = 0.5, B = 5; g.fn(f, 'a', A, B).seg(A, f(A), B, f(B), 'm dash').pt(A, f(A), 'm').pt(B, f(B), 'm'); tang(g, f, c, abs(c / 2 - M) < 1e-9 ? 'c' : 'b', c / 2, 120); g.pt(c, f(c));
    return R`Average slope $${n(M, 3)}$, slope at $c = ${n(c)}$: $${n(c / 2, 3)}$ ${abs(c / 2 - M) < 1e-9 ? '✓ parallel' : ''}`;
  }, 'If a trip averaged $60$ mph, at some instant the speedometer read exactly $60$. On a graph: somewhere the tangent is <b>parallel</b> to the dashed secant.', 'Find the $c$ the theorem promises.', (s) => s.c === 2.75),

  evt: V([-3, 5.5, -7, 6], [S('b', 0, 5, 2, 0.5, 'right end b')], (g, { b }) => {
    const f = (x) => cubic(x) / 1.4, C = [-2, b, ...[-1, 3].filter((c) => c < b)], hi = C.reduce((p, q) => (f(q) > f(p) ? q : p)), lo = C.reduce((p, q) => (f(q) < f(p) ? q : p)); g.fn(f, 'm dash').fn(f, 'a', -2, b); C.forEach((c) => g.pt(c, f(c), c === hi ? 'c' : c === lo ? 'b' : 'm')); g.txt(hi, f(hi), 'max', 'c', 0, -10).txt(lo, f(lo), 'min', 'b', 0, 18);
    return R`Candidates: $${C.sort((p, q) => p - q).map((c) => `f(${n(c)}) = ${n(f(c))}`).join(', \\;')}$`;
  }, 'The highest and lowest points can only be at the <b>ends</b> or where the slope is zero. So list those candidates, compare heights, done.', 'Place $b$ so that the minimum is at a critical point.', (s) => s.b > 3),

  extrema: V([-4, 5.5, -7, 6], [S('x', -3, 5, 0, 0.5, 'x')], (g, { x }) => {
    const f = (t) => cubic(t) / 1.4, m = dc(x) / 1.4; g.fn(f); tang(g, f, x, m ? 'b' : 'c', m); g.pt(x, f(x)); return R`$f'(${n(x)}) = ${n(m)}$ ${m ? '' : `: a critical point, a local ${x < 1 ? 'maximum' : 'minimum'}`}`;
  }, 'At the top of a hill or the bottom of a valley the tangent lies <b>flat</b>. So solving $f\'(x) = 0$ hunts down the hills and valleys.', 'Find the local minimum.', (s) => s.x === 3),

  'inc-dec': V([-4, 5.5, -7, 6], [S('x', -3, 5, -2, 0.5, 'x')], (g, { x }) => {
    const f = (t) => cubic(t) / 1.4, m = dc(x) / 1.4; g.area((t) => dc(t) / 2.4, -4, -1, 'f c flat').area((t) => dc(t) / 2.4, -1, 3, 'f b flat').area((t) => dc(t) / 2.4, 3, 5.5, 'f c flat').fn((t) => dc(t) / 2.4, 'm dash').fn(f).pt(x, f(x)).pt(x, dc(x) / 2.4, m > 0 ? 'c' : m < 0 ? 'b' : 'm');
    return R`$f' ${m > 0 ? '> 0' : m < 0 ? '< 0' : '= 0'}$: $f$ is ${m > 0 ? '<b>increasing</b>' : m < 0 ? '<b>decreasing</b>' : 'flat, and the sign of $f\'$ changes here'}`;
  }, 'Compare the curve with the shaded graph of $f\'$ (dashed). Green shading above the axis: $f$ climbs. Orange below: $f$ falls. Sign change: max or min.', 'Find the point where $f\'$ goes from $+$ to $-$.', (s) => s.x === -1),

  concavity: V([-4, 5.5, -7, 6], [S('x', -3, 5, -2, 0.5, 'x')], (g, { x }) => {
    const f = (t) => cubic(t) / 1.4; g.fn(f, 'b', -4, 1).fn(f, 'c', 1, 5.5); tang(g, f, x, 'm', dc(x) / 1.4); g.pt(1, f(1), 'm', 'inflection').pt(x, f(x));
    return R`$f''(${n(x)}) = ${n((2 * x - 2) / 1.4)}$: ${x < 1 ? 'concave down, tangent sits <b>above</b> the curve' : x > 1 ? 'concave up, tangent sits <b>below</b> the curve' : 'inflection point, tangent <b>crosses</b> the curve'}`;
  }, 'Orange bends like a frown, green like a cup. Slide the tangent: it turns clockwise, then counterclockwise. The switch is the <b>inflection point</b>.', 'Put the tangent on the inflection point.', (s) => s.x === 1),

  optimization: V([-1, 11, -3, 30], [S('w', 0.5, 9.5, 2, 0.5, 'width')], (g, { w }) => {
    const A = w * (10 - w); g.fn((x) => x * (10 - x), 'a', 0, 10).pt(w, A, 'b', n(A)).seg(w, 0, w, A, 'b dash'); const k = 0.26, cxx = 5, cy = 3; g.rect(cxx - (w * k) / 2, cy, w * k, (10 - w) * k * (g.kx / g.ky), 'f c');
    if (w !== 5) tang(g, (x) => x * (10 - x), w, 'm', 10 - 2 * w); return R`Fence $20$: $\;A = ${n(w)}(10 - ${n(w)}) = ${n(A)}, \quad A' = 10 - 2w = ${n(10 - 2 * w)}$`;
  }, 'Same fence, many shapes. Long and thin wastes area. The best shape sits at the <b>top of the curve</b>, where the slope of the area function is zero.', 'Find the largest area.', (s) => s.w === 5),

  riemann: V([-0.4, 5, -0.8, 7], [S('n', 1, 40, 4, 1, 'rectangles'), S('p', 0, 1, 0, 0.5, 'left / mid / right')], (g, { n: N, p }) => {
    const f = (x) => x * x / 4 + 1, s = riem(g, f, 0, 4, N, p); g.fn(f); const T = 4 + 64 / 12;
    return R`Sum $= ${n(s, 3)}$, exact area $= ${n(T, 3)}$, error $${n(s - T, 3)}$`;
  }, 'Rectangles are easy to measure, curves are not. Use more and thinner ones and the gaps <b>disappear</b>. The limit of that process is the integral.', 'With left rectangles, get the error under $0.3$ in size.', (s) => { const f = (x) => x * x / 4 + 1, w = 4 / s.n; let t = 0; for (let i = 0; i < s.n; i++) t += f((i + s.p) * w) * w; return s.p === 0 && abs(t - 4 - 64 / 12) < 0.3; }),

  trapezoid: V([-0.4, 5, -0.8, 7], [S('n', 1, 8, 2, 1, 'pieces')], (g, { n: N }) => {
    const f = (x) => 6 - (x - 3) ** 2 / 2, w = 4 / N; let s = 0; range(0, N - 1).forEach((i) => { const a = i * w; s += ((f(a) + f(a + w)) / 2) * w; g.poly([[a, 0], [a + w, 0], [a + w, f(a + w)], [a, f(a)]], 'f b'); }); g.fn(f); range(0, N).forEach((i) => g.pt(i * w, f(i * w), 'b')); const T = 24 - (1 + 27) / 6;
    return R`Trapezoids $${n(s, 3)}$, exact $${n(T, 3)}$: an ${s < T - 1e-9 ? 'underestimate' : 'overestimate'}`;
  }, 'Slanted tops hug the curve far better than flat ones. On a curve that bends <b>down</b>, the straight tops cut underneath, so the total is a little low.', 'Get within $0.1$ of the exact area.', (s) => 64 / (12 * s.n * s.n) < 0.1),

  ftc: V([-0.5, 6.5, -2, 6.5], [S('x', 0, 6, 2, 0.25, 'x')], (g, { x }) => {
    const f = (t) => 1.5 + sin(t), F = (t) => 1.5 * t - cos(t) + 1; g.area(f, 0, Math.max(x, 0.001)).fn(f, 'a', 0).fn((t) => F(t) / 1.8, 'c dash', 0).seg(x, 0, x, f(x), 'b thick').pt(x, f(x), 'b').pt(x, F(x) / 1.8, 'c');
    return R`Area so far $A(${n(x)}) = ${n(F(x))}$. It is growing at rate $A'(x) = f(x) = ${n(f(x))}$`;
  }, 'Sweep the edge to the right. The new sliver has height $f(x)$, so the area grows <b>at exactly the rate $f(x)$</b>. That is the whole theorem. (Green: area, scaled down.)', 'Go to $x = 6$ and watch the area grow slower when $f$ is low.', (s) => s.x === 6),

  antiderivatives: V([-4, 4, -5, 7], [S('C', -4, 4, 1, 1, 'C'), S('x', -2, 2, 1, 0.5, 'x')], (g, { C, x }) => {
    const F = (t) => t * t / 1.5; range(-4, 4, 2).forEach((c) => g.fn((t) => F(t) + c, 'm dash thin')); g.fn((t) => F(t) + C); range(-4, 4, 2).concat(C).forEach((c) => tang(g, (t) => F(t) + c, x, 'b', (2 * x) / 1.5, 34));
    return R`$\int \frac43 x\,dx = \frac23x^2 + C$, with $C = ${C}$. Slope at $x = ${n(x)}$: $${n((4 * x) / 3)}$ on every curve`;
  }, 'All these curves have the <b>same slopes</b>, so they share a derivative. Going backwards you cannot tell which one you came from. That is what $+ C$ admits.', 'Choose the curve through $(0, -3)$.', (s) => s.C === -3),

  definite: signed('Area above the axis counts as positive, below as <b>negative</b>. The integral is the net total, so the two can cancel.', 'Find a $b$ where the areas cancel to $0$.', (s) => s.b === 4 && s.a === 0),
  'def-props': V([-0.5, 7, -2, 5], [S('b', 0, 6, 2, 0.5, 'split point'), S('k', 1, 2, 1, 0.5, 'multiply by k')], (g, { b, k }) => {
    const f = (x) => k * (2 - 0.05 * (x - 3) ** 2 + 0.6 * sin(x)), I = (p, q) => simp(f, p, q); if (b > 0) g.area(f, 0, b); if (b < 6) g.area(f, b, 6, 'f b flat'); g.fn(f).vline(b);
    return R`$\int_0^{${n(b)}} + \int_{${n(b)}}^6 = ${n(I(0, b))} + ${n(I(b, 6))} = ${n(I(0, 6))}$${k > 1 ? R` ($${n(k)}$ times as tall)` : ''}`;
  }, 'Move the cut anywhere: the two pieces always add to the <b>same total</b>. Stretch the graph by $k$ and every area stretches by $k$ as well.', 'Double the total area.', (s) => s.k === 2),

  'u-sub': V(bare(-0.5, 10, -1.2, 5.65), [S('b', 0.5, 2, 1.5, 0.25, 'upper limit')], (g, { b }) => {
    const f = (x) => 2 * x * cos(x * x) * 0.45, p = (u) => cos(u) * 0.9, ox = 5.2; g.area((x) => 2.2 + f(x), 0, b, 'f a flat', () => 2.2).fn((x) => (x < 0 || x > 2.2 ? NaN : 2.2 + f(x))).seg(0, 2.2, 2.3, 2.2, 'm').txt(1.1, 5, 'in x', 'a').poly([[ox, 2.2], ...range(0, 60).map((i) => { const u = (b * b * i) / 60; return [ox + u, 2.2 + p(u) / 2]; }), [ox + b * b, 2.2]], 'f b flat').param((u) => ox + u, (u) => 2.2 + p(u) / 2, 0, 4.6, 'b').seg(ox, 2.2, ox + 4.6, 2.2, 'm').txt(ox + 2.2, 5, 'in u = x²', 'b').arrow(3, 3.4, 4.6, 3.4, 'm').txt(b, 2.2, n(b), 'a', 0, 74).txt(ox + b * b, 2.2, n(b * b), 'b', 0, 74);
    return R`$\int_0^{${n(b)}} 2x\cos(x^2)\,dx = \int_0^{${n(b * b)}} \cos u\,du = \sin(${n(b * b)}) = ${n(sin(b * b), 3)}$`;
  }, 'Changing variable relabels the axis: it gets stretched, so the shape changes but the <b>area does not</b>. The limits must be relabelled too, from $b$ to $b^2$.', 'Make the new upper limit $u = 4$.', (s) => s.b === 2),

  'slope-field': V([-4, 4, -3, 3], [S('y', -2, 2, 0.5, 0.25, 'start y(0)'), S('m', 0, 1, 0, 1, 'y′ = x / y′ = y')], (g, { y, m }) => {
    const F = m ? (a, b) => b : (a) => a; slopes(g, F, range(-3.5, 3.5, 0.5), range(-2.5, 2.5, 0.5)); g.fn(m ? (x) => y * exp(x) : (x) => x * x / 2 + y).pt(0, y, 'b');
    return m ? R`$\frac{dy}{dx} = y$: every row has one slope. Through $(0, ${n(y)})$: $y = ${n(y)}e^x$` : R`$\frac{dy}{dx} = x$: every column has one slope. Through $(0, ${n(y)})$: $y = \frac{x^2}{2} ${sgnn(y)}$`;
  }, 'Each dash says "if you are here, go this way". Drop in at a starting point and <b>follow the current</b>. The path you trace is the solution.', 'With $y\' = y$, find the solution that never changes.', (s) => s.m === 1 && s.y === 0),

  separable: V([-6.133, 6.133, -4, 4], [S('r', 0.5, 3.5, 2, 0.5, 'starting height')], (g, { r }) => {
    slopes(g, (x, y) => (abs(y) < 0.01 ? NaN : -x / y), range(-5.75, 5.75, 0.5), range(-3.75, 3.75, 0.5)); g.param((t) => r * cos(t), (t) => r * sin(t), 0, 2 * PI).pt(0, r, 'b');
    return R`$\dfrac{dy}{dx} = -\dfrac xy \Rightarrow y\,dy = -x\,dx \Rightarrow x^2 + y^2 = ${n(r * r)}$`;
  }, 'Gather the $y$’s on one side and the $x$’s on the other, then integrate each. The constant picks <b>which curve</b>: here, which circle you are riding on.', 'Find the solution $x^2 + y^2 = 9$.', (s) => s.r === 3),

  'exp-growth-de': V([-0.5, 8, -1, 12], [S('t', 0, 7, 2, 0.5, 't'), S('k', -0.5, 0.5, 0.3, 0.1, 'k')], (g, { t, k }) => {
    const f = (x) => (k < 0 ? 10 : 2) * exp(k * x), y = f(t); g.fn(f, 'a', 0); tang(g, f, t, 'b', k * y); g.seg(t, 0, t, y, 'c thick').pt(t, y);
    return R`Amount $y = ${n(y)}$, rate $\dfrac{dy}{dt} = ${n(k)} \cdot ${n(y)} = ${n(k * y)}$`;
  }, 'The taller the green bar, the steeper the orange tangent. "Rate proportional to amount" is what makes growth <b>feed on itself</b>, or decay slow down.', 'Make something that decays.', (s) => s.k < -1e-9),

  'avg-value': V([-0.5, 6.5, -1, 6], [S('h', 0, 5, 1, 0.25, 'level')], (g, { h }) => {
    const f = (x) => 3 + 2 * sin(x) , B = 2 * PI, up = simp((x) => Math.max(f(x) - h, 0), 0, B, 400), dn = simp((x) => Math.max(h - f(x), 0), 0, B, 400); g.area((x) => Math.max(f(x), h), 0, B, 'f c flat', () => h).area((x) => Math.min(f(x), h), 0, B, 'f b flat', () => h).fn(f, 'a', 0, B).seg(0, h, B, h, 'm');
    return R`Above the level: $${n(up)}$. Gaps below it: $${n(dn)}$ ${abs(up - dn) < 0.01 ? '✓ balanced: this is the average' : ''}`;
  }, 'Imagine the curve is sand. Level it off: the green bumps fill the orange dips <b>exactly</b>. The level where that happens is the average value.', 'Find the average value.', (s) => s.h === 3),

  accumulation: signed('If the curve is a <b>rate</b>, like water flowing in, the area is the total amount gained. Below the axis the water flows out, so the total drops.', 'Find the $b$ that gives the greatest net change from $0$.', (s) => s.a === 0 && s.b === 2),

  'area-between': V([-0.5, 5, -1, 6.5], [S('n', 1, 30, 5, 1, 'strips'), S('b', 1, 4, 4, 1, 'right end')], (g, { n: N, b }) => {
    const f = (x) => 5 - (x - 2) ** 2 / 2, q = (x) => 1 + x / 2, w = b / N; let s = 0; range(0, N - 1).forEach((i) => { const x = (i + 0.5) * w; s += (f(x) - q(x)) * w; g.rect(i * w, q(x), w, f(x) - q(x), 'f b'); }); g.fn(f).fn(q, 'c');
    return R`$\int_0^{${b}} [\text{top} - \text{bottom}]\,dx = ${n(simp((x) => f(x) - q(x), 0, b), 3)}$, strips give $${n(s, 3)}$`;
  }, 'Fill the region with thin vertical strips. Each strip is as tall as <b>top minus bottom</b>, no matter where the axis is. Integrating adds them all up.', 'Use at least $25$ strips.', (s) => s.n >= 25),

  'volume-disc': solid((g, f, a, x) => { const y = f(x), r = 0.28 * y; g.param((t) => x + r * cos(t), (t) => y * sin(t), 0, 2 * PI, 'f b'); g.seg(x, 0, x, y, 'c thick'); return R`Disc at $x = ${n(x)}$: radius $${n(y)}$, area $\pi r^2 = ${n(PI * y * y)}$. Volume so far $${n(simp((t) => PI * f(t) ** 2, 0, Math.max(x, 1e-6)))}$`; }, 'Spin the curve around the axis and slice it like bread. Every slice is a <b>disc</b> whose radius is the height of the curve. Add up $\\pi r^2$ times thickness.', true),
  'volume-cross': solid((g, f, a, x) => { const y = f(x), k = 0.32; g.poly([[x, 0], [x + y * k, y * k], [x + y * k, y * k + y], [x, y]], 'f b'); return R`Square at $x = ${n(x)}$: side $${n(y)}$, area $${n(y * y)}$. Volume so far $${n(simp((t) => f(t) ** 2, 0, Math.max(x, 1e-6)))}$`; }, 'Stand a square on every slice of the base. The curve gives the <b>side length</b>, and squaring it gives the area $A(x)$. Integrating stacks the slices.', false)
};

function sgnn(x) { return `${x < 0 ? '-' : '+'} ${n(abs(x))}`; }
export { sgnn };
function secant(see, goal, ok) {
  return V([-1, 5.5, -1, 9], [S('h', -2, 4, 2, 0.1, 'h')], (g, { h }) => {
    const f = (x) => x * x / 4 + x / 2 + 0.5, a = 1, b = a + h, m = abs(h) < 1e-9 ? 1 : (f(b) - f(a)) / h; g.fn(f).thru(a, f(a), 1, 'c dash'); if (abs(h) > 1e-9) g.thru(a, f(a), m, 'b').seg(a, f(a), b, f(a), 'm').seg(b, f(a), b, f(b), 'm').pt(b, f(b), 'b'); g.pt(a, f(a));
    return abs(h) < 1e-9 ? R`$h = 0$ gives $\frac00$. The slopes approach $1$, the tangent slope.` : R`$\dfrac{f(1 + h) - f(1)}{h} = ${n(m, 3)}$, tangent slope $1$`;
  }, see, goal, ok);
}
function signed(see, goal, ok) {
  return V([-0.5, 5.5, -5, 5], [S('b', 0, 5, 3, 0.5, 'b'), S('a', 0, 2, 0, 0.5, 'a')], (g, { a, b }) => {
    const f = (x) => 4 - 2 * x, lo = Math.min(a, b), hi = Math.max(a, b); if (hi > lo) { if (lo < 2) g.area(f, lo, Math.min(hi, 2), 'f c flat'); if (hi > 2) g.area(f, Math.max(lo, 2), hi, 'f b flat'); } g.fn(f).vline(a).vline(b); const F = (x) => 4 * x - x * x;
    return R`$\int_{${n(a)}}^{${n(b)}} (4 - 2x)\,dx = ${n(F(b))} - ${n(F(a))} = ${n(F(b) - F(a))}$`;
  }, see, goal, ok);
}
function solid(slice, see, round) {
  return V([-0.8, 5.8, round ? -3.2 : -1, 3.6], [S('x', 0, 5, 2, 0.25, 'slice at x')], (g, { x }) => {
    const f = (t) => sqrt(Math.max(t, 0)) * 1.1; g.fn(f, 'a', 0, 5); if (round) g.fn((t) => -f(t), 'a dash', 0, 5).area(f, 0, 5, 'f a flat', (t) => -f(t)); else g.area(f, 0, 5);
    return slice(g, f, 0, x);
  }, see, 'Slide the slice all the way to $x = 5$ to collect the full volume.', (s) => s.x === 5);
}
