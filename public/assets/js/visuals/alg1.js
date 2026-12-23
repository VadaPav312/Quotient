import { V, S, R, n, STD, bare, range } from './engine.js';
import { poly, sgn, lcm, fr, paren, lin } from '../topics/kit.js';

const NL = bare(-13, 13, -4, 5);
const ALG = bare(0, 20, 0, 13);
const Q1 = [-1, 14, -1, 10];
// Slope triangle between two points.
export const riseRun = (g, x1, y1, x2, y2) => g.seg(x1, y1, x2, y1, 'b').seg(x2, y1, x2, y2, 'c').txt((x1 + x2) / 2, y1, `run ${n(x2 - x1)}`, 'b', 0, 16).txt(x2, (y1 + y2) / 2, `rise ${n(y2 - y1)}`, 'c', 8, 4, 'start');
export const boxes = (g, x, y, k, w, cls, label) => { for (let i = 0; i < k; i++) g.tape(x + i * w, y, w * 0.9, 1.6, label, cls); return g; };

export default {
  integers: V(NL, [S('b', -8, 8, -5, 1, 'add'), S('a', -5, 5, 3, 1, 'start')], (g, { a, b }) => {
    g.numline(-12, 12, 0).hop(0, a, 0, 'a', n(a), 1).hop(a, a + b, 0, 'b', b > 0 ? `+${b}` : n(b), 2).pt(a + b, 0, 'c');
    return R`$${a} + ${paren(b)} = ${a + b}$`;
  }, 'Adding is a jump along the number line. A positive number jumps right, a negative number jumps left. The green dot is the answer.', 'Start at $5$ and land exactly on $-2$.', (s) => s.a === 5 && s.b === -7),

  fractions: V(bare(0, 12.6, 0, 9), [S('p', 2, 8, 2, 1, '1st denominator'), S('q', 2, 8, 3, 1, '2nd denominator')], (g, { p, q }) => {
    const L = lcm(p, q);
    [[p, 6.6, 'a'], [q, 4.4, 'b']].forEach(([d, y, c]) => { for (let i = 0; i < d; i++) g.rect(1.3 + (10 * i) / d, y, 10 / d, 1.5, i ? 'cell' : `f ${c}`); g.txt(0.6, y + 0.75, `1/${d}`, c); });
    for (let i = 0; i < L; i++) g.rect(1.3 + (10 * i) / L, 1.4, 10 / L, 1.5, i < L / p ? 'f a' : i < L / p + L / q ? 'f b' : 'cell');
    g.txt(6.3, 0.7, `cut into ${L} equal pieces`, 'm');
    return R`$\frac1{${p}} + \frac1{${q}} = \frac{${L / p}}{${L}} + \frac{${L / q}}{${L}} = ${fr(L / p + L / q, L)}$`;
  }, 'You can only count pieces that are the <b>same size</b>. The bottom bar cuts both fractions into matching pieces. That is all a common denominator is.', 'Find two different fractions that add to exactly $\\frac12$.', (s) => s.p !== s.q && Math.abs(1 / s.p + 1 / s.q - 0.5) < 1e-9),

  'order-ops': V(ALG, [S('a', 1, 6, 3), S('b', 1, 6, 4), S('c', 1, 5, 2)], (g, { a, b, c }) => {
    for (let i = 0; i < a; i++) g.pt(2, 2 + i * 1.6, 'b');
    for (let i = 0; i < b; i++) for (let j = 0; j < c; j++) g.pt(8 + i * 1.7, 2 + j * 1.6, 'a');
    g.txt(5, 5, '+', '').txt(2, 0.7, `${a}`, 'b').txt(8 + (b - 1) * 0.85, 0.7, `${b} × ${c}`, 'a').rect(7.1, 1.1, 1.7 * b + 0.1, 1.6 * c + 0.1, 'a dash');
    return R`$${a} + ${b} \times ${c} = ${a} + ${b * c} = ${a + b * c}$, not $${(a + b) * c}$`;
  }, 'Multiplication makes a block of equal rows. The block has to be counted <b>as one group</b> before the loose dots are added on.', 'Make a total of $26$.', (s) => s.a + s.b * s.c === 26),

  'like-terms': V(ALG, [S('a', 1, 4, 3, 1, 'rows'), S('b', 1, 6, 2, 1, 'ones in each row')], (g, { a, b }) => {
    for (let i = 0; i < a; i++) { g.tape(2, 1.5 + i * 2.4, 5, 1.8, 'x'); for (let j = 0; j < b; j++) g.tape(7.6 + j * 1.7, 1.5 + i * 2.4, 1.4, 1.8, '1', 'f b'); }
    return R`$${a}(x + ${b}) = ${lin(a, a * b)}$`;
  }, 'Every row contains an $x$ <b>and</b> some ones, so the multiplier hits both. Then like pieces are counted together: all the $x$ bars, all the ones.', 'Build $3x + 12$.', (s) => s.a === 3 && s.b === 4),

  evaluate: V([-6, 6, -10, 10], [S('x', -3, 3, 2, 0.5, 'x')], (g, { x }) => {
    g.fn((t) => t * t, 'a').fn((t) => -t * t, 'b').seg(x, 0, x, x * x, 'a dash').seg(x, 0, x, -x * x, 'b dash').pt(x, x * x, 'a', `(${n(x)})² = ${n(x * x)}`).pt(x, -x * x, 'b', `−(${n(x)})² = ${n(-x * x)}`, 9, 16);
    return R`$x = ${n(x)}:\quad x^2 = (${n(x)})^2 = ${n(x * x)}, \quad -x^2 = ${n(-x * x)}$`;
  }, 'Squaring a negative input still lands <b>above</b> the axis. The minus sign in $-x^2$ is applied after squaring, so that curve is flipped below.', 'Find the negative $x$ where $x^2 = 9$.', (s) => s.x === -3),

  'one-step': V(bare(0, 20, 0, 9), [S('b', 1, 9, 4, 1, 'known part'), S('c', 10, 18, 12, 1, 'total')], (g, { b, c }) => {
    g.tape(1, 5, c, 2, `total ${c}`, 'f c').tape(1, 2, c - b, 2, 'x').tape(1 + c - b, 2, b, 2, `${b}`, 'f b').seg(1 + c - b, 1.4, 1 + c - b, 7.6, 'm dash');
    return R`$x + ${b} = ${c} \;\Rightarrow\; x = ${c} - ${b} = ${c - b}$`;
  }, 'Both bars are the same length: that is what $=$ means. Remove the orange part from <b>both</b> bars and what is left is $x$.', 'Make $x = 10$.', (s) => s.c - s.b === 10),

  'two-step': V(bare(0, 18, 0, 9), [S('t', 0, 2, 0, 1, 'step')], (g, { t }) => {
    if (t < 2) { for (let i = 0; i < 3; i++) g.tape(1 + i * 4, 5, 4, 2, 'x'); g.tape(1, 2, t ? 12 : 14, 2, t ? '12' : '14', 'f c'); if (!t) g.tape(13, 5, 2, 2, '2', 'f b'); }
    else { g.tape(1, 5, 4, 2, 'x').tape(1, 2, 4, 2, '4', 'f c'); [1, 2].forEach((i) => g.rect(1 + i * 4, 5, 4, 2, 'm dash').rect(1 + i * 4, 2, 4, 2, 'm dash')); }
    return ['$3x + 2 = 14$: the two bars match', 'Take $2$ off both bars: $3x = 12$', 'Split both into $3$ equal parts: $x = 4$'][t];
  }, 'The extra $2$ is stuck on the end, so it comes off first. Only then can the bar be cut into equal $x$ pieces.', 'Step through until one $x$ is alone.', (s) => s.t === 2),

  'multi-step': V([-7.667, 7.667, -5, 9], [S('a', -2, 4, 3, 1, 'left slope'), S('b', -4, 6, -2, 1, 'left constant')], (g, { a, b }) => {
    g.line(a, b, 'a').line(1, 2, 'b');
    if (a === 1) return b === 2 ? 'The two sides are identical: every $x$ works.' : 'Parallel lines never meet: no solution.';
    const x = (2 - b) / (a - 1);
    g.vline(x, 'c dash').pt(x, x + 2, 'c', `x = ${n(x)}`);
    return R`$${lin(a, b)} = x + 2 \;\Rightarrow\; x = ${fr(2 - b, a - 1)}$`;
  }, 'Each side of the equation is a line. The solution is the $x$ where the two sides have the <b>same height</b>. Parallel sides never match.', 'Make an equation with no solution.', (s) => s.a === 1 && s.b !== 2),

  literal: V(bare(0, 15.33, 0, 10), [S('w', 2, 12, 4, 1, 'w')], (g, { w }) => {
    const l = 24 / w, k = 0.75;
    g.rect(1.5, 0.9, w, l * k, 'f a').txt(1.5 + w / 2, 0.9 + (l * k) / 2, 'A = 24').txt(1.5 + w / 2, 0.9, `w = ${w}`, 'b', 0, 16).txt(1.5 + w, 0.9 + (l * k) / 2, `l = ${n(l)}`, 'c', 8, 4, 'start');
    return R`$A = lw \;\Rightarrow\; l = \dfrac{A}{w} = \dfrac{24}{${w}} = ${n(l)}$`;
  }, 'The area stays at $24$. Choosing $w$ forces $l$. Rearranging to $l = A/w$ gives that length for <b>every</b> $w$ in one formula.', 'Find the width that makes $l = 3$.', (s) => s.w === 8),

  proportions: V(bare(0, 15.33, 0, 10), [S('k', 1, 4, 2, 0.5, 'scale')], (g, { k }) => {
    g.rect(1, 1, 3 * k, 2 * k, 'f b').rect(1, 1, 3, 2, 'f a').seg(1, 1, 14.5, 10, 'm dash').txt(1 + 1.5 * k, 1, n(3 * k), 'b', 0, 16).txt(1 + 3 * k, 1 + k, n(2 * k), 'b', 14).txt(2.5, 2, '3 by 2', 'a');
    return R`$\dfrac{3}{2} = \dfrac{${n(3 * k)}}{${n(2 * k)}}, \quad 3 \cdot ${n(2 * k)} = 2 \cdot ${n(3 * k)} = ${n(6 * k)}$`;
  }, 'Equal ratios keep the same shape, so the corner stays on the dashed line. That is why the cross products always match.', 'Scale up until the width is $12$.', (s) => s.k === 4),

  inequalities: V(NL, [S('m', -2, 2, 2, 0.5, 'multiply by')], (g, { m }) => {
    g.numline(-12, 12, 2.2).numline(-12, 12, -1.6).pt(2, 2.2, 'a', '2', -4, -12).pt(5, 2.2, 'b', '5', -4, -12).arrow(2, 2, 2 * m, -1.4, 'a dash').arrow(5, 2, 5 * m, -1.4, 'b dash').pt(2 * m, -1.6, 'a').pt(5 * m, -1.6, 'b');
    return m === 0 ? 'Multiplying by $0$ squashes both to $0$.' : R`$2 < 5 \;\to\; ${n(2 * m)} ${m > 0 ? '<' : '>'} ${n(5 * m)}$ ${m < 0 ? '(<b>flipped!</b>)' : ''}`;
  }, 'Watch the arrows. With a negative multiplier they <b>cross</b>: the numbers swap sides of zero, so the smaller one becomes the larger one.', 'Multiply by something that flips the inequality.', (s) => s.m < 0),

  compound: V(NL, [S('a', -8, 8, -3), S('b', -8, 8, 5), S('or', 0, 1, 0, 1, 'and / or')], (g, { a, b, or }) => {
    g.numline(-12, 12, 0);
    const ray = (x, d, y, c) => g.arrow(x, y, 12.5 * d, y, c).hole(x, y, c);
    ray(a, or ? -1 : 1, 2.4, 'a'); ray(b, or ? 1 : -1, 1.4, 'b');
    if (or) g.seg(-13, 0, Math.max(-13, a), 0, 'c thick').seg(b, 0, 13, 0, 'c thick'); else if (a < b) g.seg(a, 0, b, 0, 'c thick');
    if (or && b < a) g.seg(-13, 0, 13, 0, 'c thick');
    return or ? R`$x < ${a}$ <b>or</b> $x > ${b}$${b < a ? ': covers every number' : ''}` : a < b ? R`$${a} < x < ${b}$: where both rays overlap` : R`$x > ${a}$ <b>and</b> $x < ${b}$: no overlap, no solution`;
  }, '"And" keeps only the stretch covered by <b>both</b> rays. "Or" keeps anything covered by <b>at least one</b>.', 'With "and" ($0$), make an inequality with no solution.', (s) => !s.or && s.a >= s.b),

  'abs-ineq': V(NL, [S('b', 1, 6, 4, 1, 'distance'), S('a', -5, 5, 2, 1, 'center'), S('far', 0, 1, 0, 1, 'within / beyond')], (g, { a, b, far }) => {
    g.numline(-12, 12, 0).pt(a, 0, 'b', `${a}`, -4, -12).hop(a, a + b, 0, 'b', `${b}`).hop(a, a - b, 0, 'b', `${b}`);
    if (far) g.seg(-13, 0, a - b, 0, 'a thick').seg(a + b, 0, 13, 0, 'a thick'); else g.seg(a - b, 0, a + b, 0, 'a thick');
    g.hole(a - b, 0).hole(a + b, 0);
    return far ? R`$|x ${sgn(-a).trim()}| > ${b} \Rightarrow x < ${a - b}$ or $x > ${a + b}$` : R`$|x ${sgn(-a).trim()}| < ${b} \Rightarrow ${a - b} < x < ${a + b}$`;
  }, 'Read $|x - a|$ as "distance from $a$". Less than $b$ means stay close, between the two ends. Greater than means get far away on either side.', 'Make the solution $-1 < x < 5$.', (s) => !s.far && s.a === 2 && s.b === 3),

  'ineq-word': V([-1, 11, -10, 90], [S('t', 0, 9, 3, 1, 'tickets')], (g, { t }) => {
    g.bars(range(0, 9).map((k) => 12 + 7 * k), (i) => (i === t ? (12 + 7 * i <= 60 ? 'f c' : 'f b') : 'cell'), 0.7, 0).hline(60, 'b').txt(10, 60, 'limit $60', 'b', 0, -7);
    return R`$12 + 7(${t}) = ${12 + 7 * t} ${12 + 7 * t <= 60 ? '\\le' : '>'} 60$ ${12 + 7 * t <= 60 ? 'fits the budget' : 'is too much'}`;
  }, 'A &#36;12 fee plus &#36;7 per ticket, spending <b>at most</b> &#36;60. "At most" means the bar may touch the line but not pass it.', 'Find the greatest number of tickets that fits.', (s) => s.t === 6),

  relations: V(STD, [S('x', -4, 5, 2, 0.5, 'x'), S('w', 0, 1, 0, 1, 'curve')], (g, { x, w }) => {
    g.vline(x, 'b dash');
    if (!w) { const f = (t) => 0.4 * t * t - 3; g.fn(f).pt(x, f(x), 'b'); return `The line hits the curve <b>once</b>: one output, so this is a function.`; }
    g.param((t) => t * t - 2, (t) => t, -4, 4);
    if (x > -2) g.pt(x, Math.sqrt(x + 2), 'b').pt(x, -Math.sqrt(x + 2), 'b'); else if (x === -2) g.pt(-2, 0, 'b');
    return x > -2 ? 'The line hits the curve <b>twice</b>: two outputs for one input. Not a function.' : x === -2 ? 'One hit here, but other inputs have two.' : 'No hit here, but other inputs have two.';
  }, 'Slide the vertical line. Each hit is an output for that input. A function never lets a vertical line hit <b>more than once</b>.', 'Switch curves and find an input with two outputs.', (s) => s.w === 1 && s.x > -2),

  functions: V(STD, [S('x', -3, 3, 1, 0.5, 'input x')], (g, { x }) => {
    const f = (t) => t * t - 3, y = f(x);
    g.fn(f).arrow(x, 0, x, y, 'b').arrow(x, y, 0, y, 'c').pt(x, y, 'a').txt(x, 0, `in ${n(x)}`, 'b', 0, y > 0 ? 16 : -8).txt(0, y, `out ${n(y)}`, 'c', x > 0 ? -34 : 34, -6);
    return R`$f(x) = x^2 - 3, \quad f(${n(x)}) = ${n(y)}$`;
  }, 'Go in along the $x$-axis, travel to the curve, come out on the $y$-axis. $f(x)$ is the name of that <b>output</b>, not a multiplication.', 'Find a positive input whose output is $1$.', (s) => s.x === 2),

  'domain-range': V(STD, [S('h', -5, 4, -2, 1, 'start x'), S('k', -4, 3, 1, 1, 'start y')], (g, { h, k }) => {
    g.fn((x) => (x < h ? NaN : k + Math.sqrt(x - h)), 'a', h).seg(h, 0, 7.6, 0, 'b thick').seg(0, k, 0, 5, 'c thick').seg(h, 0, h, k, 'b dash').seg(0, k, h, k, 'c dash').pt(h, k);
    return R`Domain $x \ge ${h}$, range $y \ge ${k}$`;
  }, 'Flatten the curve onto the $x$-axis and you get its shadow, the <b>domain</b> (orange). Flatten it onto the $y$-axis for the <b>range</b> (green).', 'Make the domain $x \\ge 1$ and the range $y \\ge -2$.', (s) => s.h === 1 && s.k === -2),

  'rate-change': V([-1, 7, -1, 10], [S('b', 1, 6, 5, 0.5, 'b'), S('a', 0, 5, 1, 0.5, 'a')], (g, { a, b }) => {
    const f = (x) => x * x / 4 + 0.5; g.fn(f);
    if (a === b) { g.pt(a, f(a)); return 'Choose two different points.'; }
    const m = (f(b) - f(a)) / (b - a); g.thru(a, f(a), m, 'm dash'); riseRun(g, a, f(a), b, f(b)); g.pt(a, f(a)).pt(b, f(b));
    return R`$\dfrac{f(${n(b)}) - f(${n(a)})}{${n(b)} - ${n(a)}} = \dfrac{${n(f(b) - f(a))}}{${n(b - a)}} = ${n(m)}$`;
  }, 'The average rate ignores the bends in between. It is just the slope of the straight dashed line joining the two points.', 'Make the average rate exactly $2$.', (s) => s.a !== s.b && s.a + s.b === 8),

  'arith-seq': V([-0.5, 9, -4, 26], [S('d', -1, 4, 3, 1, 'd'), S('a', 1, 6, 2, 1, 'first term')], (g, { a, d }) => {
    g.line(d, a - d, 'm dash');
    for (let k = 1; k <= 8; k++) { if (k < 8) g.seg(k, a + (k - 1) * d, k + 1, a + (k - 1) * d, 'b thin').seg(k + 1, a + (k - 1) * d, k + 1, a + k * d, 'b'); g.pt(k, a + (k - 1) * d); }
    return R`$a_n = ${a} + (n - 1)(${d}), \quad a_8 = ${a} + 7(${d}) = ${a + 7 * d}$`;
  }, 'Each step climbs by the same $d$, so the dots line up. Getting to term $8$ takes only <b>$7$ steps</b>, which is why it is $n - 1$.', 'Make $a_8 = 17$.', (s) => s.a + 7 * s.d === 17),

  slope: V(STD, [S('y', -4, 4, 3, 1, 'y₂'), S('x', -1, 6, 3, 1, 'x₂')], (g, { x, y }) => {
    const m = (y + 2) / (x + 3); g.thru(-3, -2, m); riseRun(g, -3, -2, x, y); g.pt(-3, -2, 'a', '(−3, −2)', -20, 20).pt(x, y, 'a', `(${x}, ${y})`);
    return R`$m = \dfrac{${y} - (-2)}{${x} - (-3)} = \dfrac{${y + 2}}{${x + 3}} = ${fr(y + 2, x + 3)}$`;
  }, 'Slope compares the green climb with the orange walk. More climb for the same walk is steeper. Going down makes the rise, and the slope, negative.', 'Make a line with slope $\\frac12$.', (s) => (s.y + 2) * 2 === s.x + 3),

  intercepts: V([-2, 13.33, -1, 9], [S('A', 1, 6, 2), S('B', 2, 6, 3)], (g, { A, B }) => {
    g.line(-A / B, 12 / B).pt(12 / A, 0, 'b', `(${n(12 / A)}, 0)`).pt(0, 12 / B, 'c', `(0, ${n(12 / B)})`);
    return R`$${A === 1 ? '' : A}x + ${B}y = 12$: $\;y = 0 \Rightarrow x = ${fr(12, A)}$, $\;x = 0 \Rightarrow y = ${fr(12, B)}$`;
  }, 'On the $x$-axis the height is $0$, so the $y$ term vanishes. On the $y$-axis, the $x$ term vanishes. Two points are enough to draw the line.', 'Make the line hit $(4, 0)$ and $(0, 6)$.', (s) => s.A === 3 && s.B === 2),

  'line-eq': V(STD, [S('m', -3, 3, 1, 0.5, 'm'), S('b', -4, 4, 1, 1, 'b')], (g, { m, b }) => {
    g.line(m, b); riseRun(g, 0, b, 1, b + m); g.pt(0, b, 'b', `b = ${b}`, -50);
    return R`$y = ${lin(m, b)}$`;
  }, 'Moving $b$ slides the whole line up or down without tilting it. Moving $m$ tilts it around the point where it crosses the $y$-axis.', 'Build $y = -2x + 3$.', (s) => s.m === -2 && s.b === 3),

  'point-slope': V(STD, [S('m', -3, 3, 1, 0.5, 'm'), S('p', -4, 4, 2, 1, 'x₁'), S('q', -3, 3, 1, 1, 'y₁')], (g, { m, p, q }) => {
    g.thru(p, q, m).pt(p, q, 'b', `(${p}, ${q})`).pt(0, q - m * p, 'c');
    return R`$y ${sgn(-q).trim()} = ${n(m)}(x ${sgn(-p).trim()}) \;\Rightarrow\; y = ${lin(m, q - m * p)}$`;
  }, 'The orange point is a pin. Changing $m$ swings the line around it, so one point and one slope decide the whole line.', 'Keep the pin at $(2, 1)$ and send the line through the origin.', (s) => s.p === 2 && s.q === 1 && s.m === 0.5),

  'parallel-perp': V(STD, [S('m', -3, 3, 1, 0.5, 'slope')], (g, { m }) => {
    g.line(m, 1).line(m, -2.5, 'c');
    if (m === 0) { g.vline(0, 'b'); return 'Slope $0$ is horizontal, so its perpendicular is vertical (undefined slope).'; }
    g.line(-1 / m, 1, 'b').pt(0, 1);
    return R`Parallel: $${n(m)}$. Perpendicular: $-\dfrac{1}{${n(m)}} = ${n(-1 / m)}$`;
  }, 'The green line copies the tilt. The orange line is a quarter turn away: rise and run swap, and one of them changes sign.', 'Make the perpendicular slope $-\\frac12$.', (s) => s.m === 2),

  'direct-var': V([-1, 14.33, -1, 9], [S('k', 1, 8, 4, 1, 'k'), S('x', 1, 8, 2, 1, 'x')], (g, { k, x }) => {
    g.fn((t) => (k * t) / 4, 'a').fn((t) => (t > 0.05 ? k / t : NaN), 'b').pt(x, (k * x) / 4, 'a').pt(x, k / x, 'b').vline(x);
    return R`Direct $y = \frac{${k}}{4}x$ gives $${n(k * x / 4)}$. Inverse $y = \frac{${k}}{x}$ gives $${n(k / x)}$`;
  }, 'As $x$ grows, the direct line climbs through the origin while the inverse curve falls toward the axis. Double $x$: one doubles, the other halves.', 'Make both graphs give $y = 4$ at the same $x$.', (s) => s.k * s.x / 4 === 4 && s.k / s.x === 4),

  'lin-model': V([-0.7, 9, -8, 100], [S('r', 0, 10, 5, 1, 'rate per month'), S('b', 0, 40, 20, 5, 'start')], (g, { r, b }) => {
    for (let x = 0; x <= 8; x++) g.rect(x - 0.3, 0, 0.6, b, 'f b').rect(x - 0.3, b, 0.6, r * x, 'f a');
    g.line(r, b);
    return R`$\text{total} = ${b} + ${r}t, \quad$ after $8$ months: $${b + 8 * r}$`;
  }, 'The orange part is there from day one: the starting value. The coloured part grows by the same amount each month: the rate.', 'Reach exactly $100$ after $8$ months.', (s) => s.b + 8 * s.r === 100),

  center: V(bare(-1.5, 21.5, -4, 6), [S('x', 5, 20, 7, 1, 'largest value')], (g, { x }) => {
    const d = [2, 3, 5, 5, x], mean = (15 + x) / 5; g.numline(0, 21, 0, 1);
    d.forEach((v, i) => g.pt(v, 0.6 + (i === 3 || (i === 4 && x === 5) ? (i - 2) * 0.8 : 0), 'a'));
    g.arrow(mean, -3, mean, -1.6, 'b').txt(mean, -3.4, `mean ${n(mean)}`, 'b').arrow(5, 4.2, 5, 2.9, 'c').txt(5, 4.6, 'median 5', 'c');
    return R`$\text{mean} = \dfrac{2 + 3 + 5 + 5 + ${x}}{5} = ${n(mean)}, \quad \text{median} = 5$`;
  }, 'The mean is a <b>balance point</b>, so one far-away value drags it along. The median is the middle dot, and it does not move.', 'Pull the mean up to $7$ without changing the median.', (s) => s.x === 20),

  spread: V(bare(-1.5, 21.5, -3, 6), [S('x', 11, 20, 12, 1, 'maximum')], (g, { x }) => {
    g.numline(0, 21, 0); [2, 4, 5, 7, 8, 10, x].forEach((v) => g.pt(v, 0.6));
    g.rect(4, 2, 6, 1.8, 'f a').seg(7, 2, 7, 3.8, 'a').seg(2, 2.9, 4, 2.9, 'm').seg(10, 2.9, x, 2.9, 'm').txt(4, 4.4, 'Q₁').txt(10, 4.4, 'Q₃').txt(7, 4.4, 'median');
    return R`$\text{range} = ${x} - 2 = ${x - 2}, \quad \text{IQR} = 10 - 4 = 6$`;
  }, 'The box holds the middle half of the data. Stretching the maximum changes the <b>range</b> but leaves the <b>IQR</b> alone.', 'Make the range three times the IQR.', (s) => s.x === 20),

  systems: V(STD, [S('m', -3, 3, 1, 1, 'slope'), S('b', -4, 4, -1, 1, 'intercept')], (g, { m, b }) => {
    g.line(m, b).line(-1, 3, 'b');
    if (m === -1) return b === 3 ? 'Same line: infinitely many solutions.' : 'Parallel lines: no solution.';
    const x = (3 - b) / (m + 1); g.pt(x, 3 - x, 'c', `(${n(x)}, ${n(3 - x)})`);
    return R`$y = ${lin(m, b)}$ and $y = -x + 3$ meet at $(${n(x)}, ${n(3 - x)})$`;
  }, 'Every point on a line solves that one equation. Only the <b>crossing point</b> solves both. Parallel lines never share a point.', 'Make the lines cross at $(1, 2)$.', (s) => s.m !== -1 && s.m + s.b === 2),

  elimination: V(STD, [S('k', -3, 3, 0, 0.5, 'k')], (g, { k }) => {
    g.fn((x) => 4 - x, 'm dash').fn((x) => (x - 1) / 2, 'm dash');
    const A = 1 + k, B = 1 - 2 * k, C = 4 + k; // (x + y = 4) + k(x - 2y = 1)
    if (Math.abs(B) < 1e-9) g.vline(C / A, 'a'); else g.line(-A / B, C / B);
    g.pt(3, 1, 'c', '(3, 1)');
    return R`$(x + y = 4) + ${n(k)}(x - 2y = 1)$: $\;${lin(A, 0)}${B ? sgnTerm(B) : ''} = ${n(C)}$`;
  }, 'Add any multiple of one equation to the other and the line swings, but always <b>through the same solution</b>. Elimination picks the multiple that wipes out a variable.', 'Find a $k$ that eliminates $y$ (a vertical line).', (s) => s.k === 0.5),

  'sys-word': V([-1, 14.33, -1, 13], [S('x', 0, 10, 2, 1, 'adult tickets')], (g, { x }) => {
    const y = 10 - x, cost = 8 * x + 5 * y;
    g.fn((t) => 10 - t, 'a').fn((t) => (65 - 8 * t) / 5, 'b').pt(x, y, cost === 65 ? 'c' : 'a', `${x} adult, ${y} child`);
    return R`$x + y = 10$ holds. Money: $8(${x}) + 5(${y}) = ${cost}$ ${cost === 65 ? '✓' : R`(need $65$)`}`;
  }, '10 tickets sold, &#36;8 adult and &#36;5 child, &#36;65 in total. The first line is "how many", the second is "how much". Slide along the first until the money works too.', 'Find the mix that earns exactly &#36;65.', (s) => s.x === 5),

  'sys-ineq': V(STD, [S('x', -5, 6, -2, 1, 'x'), S('y', -4, 4, 2, 1, 'y')], (g, { x, y }) => {
    g.area((t) => t - 1, -7.667, 7.667, 'f a flat', () => 12).area((t) => 3 - t, -7.667, 7.667, 'f b flat', () => -12).line(1, -1).line(-1, 3, 'b');
    const p = y >= x - 1, q = y <= 3 - x; g.pt(x, y, p && q ? 'c' : 'm', p && q ? 'works' : 'fails');
    return R`$y \ge x - 1$ ${p ? '✓' : '✗'} $\quad y \le -x + 3$ ${q ? '✓' : '✗'}`;
  }, 'Each inequality shades half the plane. A point must sit in the region where <b>both shadings overlap</b>.', 'Find a working point with $x = 1$.', (s) => s.x === 1 && s.y >= 0 && s.y <= 2),

  exponents: V(bare(0, 20, 0, 9), [S('a', 1, 5, 3, 1, 'a'), S('b', 1, 5, 2, 1, 'b')], (g, { a, b }) => {
    boxes(g, 1, 5.5, a, 1.8, 'f a', 'x'); boxes(g, 1 + a * 1.8, 5.5, b, 1.8, 'f b', 'x'); boxes(g, 1, 2, a + b, 1.8, 'f c', 'x');
    return R`$x^{${a}} \cdot x^{${b}} = x^{${a} + ${b}} = x^{${a + b}}$`;
  }, 'An exponent just <b>counts copies</b> of $x$. Put two rows of copies side by side and the counts add. Nothing gets multiplied.', 'Make $x^7$ with $a = 4$.', (s) => s.a === 4 && s.b === 3),

  'neg-exp': V([-4.8, 4.8, -1, 9], [S('n', -3, 3, 2, 1, 'n')], (g, { n: k }) => {
    range(-3, 3).forEach((i) => g.rect(i - 0.35, 0, 0.7, 2 ** i, i === k ? 'solid a' : 'f a')); g.txt(k, 2 ** k, n(2 ** k, 3), 'a', 0, -8);
    return R`$2^{${k}} = ${k < 0 ? R`\dfrac{1}{2^{${-k}}} = \dfrac{1}{${2 ** -k}}` : 2 ** k}$`;
  }, 'Each step left halves the bar. Keep halving past $2^0 = 1$ and you get $\\frac12, \\frac14, \\frac18$. The bars shrink but never go negative.', 'Find the exponent that gives $\\frac18$.', (s) => s.n === -3),

  'sci-note': V(bare(0, 20, 0, 9), [S('n', -4, 5, 2, 1, 'exponent')], (g, { n: k }) => {
    const v = 3.2 * 10 ** k, str = k < 0 ? v.toFixed(1 - k) : String(Math.round(v * 10) / 10), digits = [...str], w = 1.4, x0 = 10 - (digits.length * w) / 2;
    digits.forEach((c, i) => (c === '.' ? g.pt(x0 + (i + 0.5) * w, 3.7, 'b') : g.tape(x0 + i * w, 3.4, w * 0.92, 2.4, c, c === '3' || c === '2' ? 'f a' : 'cell')));
    g.txt(10, 7.4, `${Math.abs(k)} place${Math.abs(k) === 1 ? '' : 's'} ${k < 0 ? 'left' : 'right'}`, 'b');
    return R`$3.2 \times 10^{${k}} = ${str}$`;
  }, 'The digits $3$ and $2$ never change. The exponent only says how many places the point moves: right for big numbers, left for tiny ones.', 'Make $0.0032$.', (s) => s.n === -3),

  'exp-func': V([-5, 6, -1, 10], [S('b', 0.4, 2.4, 1.5, 0.1, 'factor b'), S('a', 1, 5, 2, 1, 'start a')], (g, { a, b }) => {
    g.fn((x) => a * b ** x); range(0, 4).forEach((x) => g.pt(x, a * b ** x, x ? 'a' : 'b'));
    return R`$f(x) = ${a} \cdot ${n(b)}^x$: ${b > 1 ? `grows ${n((b - 1) * 100)}% per step` : b < 1 ? `shrinks ${n((1 - b) * 100)}% per step` : 'stays constant'}`;
  }, 'The curve starts at height $a$ and is <b>multiplied</b> by $b$ each step. Above $1$ it takes off, below $1$ it fades toward zero.', 'Make something that starts at $5$ and shrinks 50% per step.', (s) => s.a === 5 && Math.abs(s.b - 0.5) < 1e-9),

  'poly-add': V(bare(0, 20, 0, 13), [S('a', 0, 4, 2, 1, 'x² added'), S('b', 0, 4, 1, 1, 'x added'), S('c', 0, 4, 3, 1, 'ones added')], (g, { a, b, c }) => {
    [[a, 1, 'x²', 2], [b, 3, 'x', 8.5], [c, 2, '1', 15]].forEach(([add, base, l, x]) => { for (let i = 0; i < base + add; i++) g.tape(x, 0.6 + i * 1.6, 3, 1.4, l, i < base ? 'f a' : 'f b'); });
    return R`$(x^2 + 3x + 2) + (${poly([a, b, c])}) = ${poly([1 + a, 3 + b, 2 + c])}$`;
  }, 'Pieces only stack on their own kind: $x^2$ with $x^2$, $x$ with $x$, ones with ones. The exponents never change, just the counts.', 'Reach $3x^2 + 3x + 6$.', (s) => s.a === 2 && s.b === 0 && s.c === 4),

  'poly-mult': V(bare(-1, 17, -1, 11), [S('a', 1, 5, 2, 1, 'a'), S('b', 1, 5, 3, 1, 'b')], (g, { a, b }) => {
    const x = 5; g.tape(1, 0, x, x, 'x²').tape(1 + x, 0, b, x, b === 1 ? 'x' : `${b}x`, 'f b').tape(1, x, x, a, a === 1 ? 'x' : `${a}x`, 'f b').tape(1 + x, x, b, a, `${a * b}`, 'f c').txt(1 + x / 2, 0, 'x', '', 0, 15).txt(1 + x + b / 2, 0, `${b}`, '', 0, 15).txt(1, x / 2, 'x', '', -12).txt(1, x + a / 2, `${a}`, '', -12);
    return R`$(x + ${a})(x + ${b}) = x^2 + ${a + b}x + ${a * b}$`;
  }, 'Multiplying is finding the area of the big rectangle. Four pieces means four products. The two orange strips are both $x$ terms, so they combine.', 'Build $x^2 + 7x + 12$.', (s) => s.a * s.b === 12 && s.a + s.b === 7),

  'special-prod': V(bare(-1, 14.33, -1, 9), [S('b', 1, 4, 2, 0.5, 'b')], (g, { b }) => {
    const a = 4.5; g.tape(2, 0, a, a, 'a²').tape(2 + a, 0, b, a, 'ab', 'f b').tape(2, a, a, b, 'ab', 'f b').tape(2 + a, a, b, b, 'b²', 'f c').txt(2 + a / 2, 0, 'a', '', 0, 15).txt(2 + a + b / 2, 0, 'b', '', 0, 15);
    return R`$(a + b)^2 = a^2 + \underbrace{ab + ab}_{2ab} + b^2$, with $b = ${n(b)}$`;
  }, 'A square with side $a + b$ is <b>more</b> than $a^2$ plus $b^2$. The two orange rectangles are the $2ab$ that people forget.', 'Grow $b$ until its square is $16$.', (s) => s.b === 4),

  gcf: V(bare(-1, 32, -2, 12), [S('g', 1, 9, 2, 1, 'height')], (g, { g: k }) => {
    const ok1 = 12 % k === 0, ok2 = 18 % k === 0, w1 = 12 / k, w2 = 18 / k, h = Math.min(k, 9);
    g.rect(0.5, 0, w1, h, ok1 ? 'f a' : 'm dash').rect(0.5 + w1, 0, w2, h, ok2 ? 'f b' : 'm dash').txt(0.5 + w1 / 2, 0, `${n(w1)}x`, 'a', 0, 16).txt(0.5 + w1 + w2 / 2, 0, n(w2), 'b', 0, 16).txt(0.5, h / 2, `${k}`, '', -9);
    return ok1 && ok2 ? R`$12x + 18 = ${k}(${lin(w1, w2)})$${k === 6 ? ', fully factored' : ', but a bigger factor still fits'}` : R`$${k}$ does not divide both $12$ and $18$`;
  }, 'Two areas, $12x$ and $18$, sit side by side with a <b>shared height</b>. The tallest height that gives whole-number widths is the GCF.', 'Find the greatest common factor.', (s) => s.g === 6),

  factoring: V(bare(-1, 17, -1, 11), [S('p', 1, 6, 1, 1, 'p'), S('q', 1, 6, 5, 1, 'q')], (g, { p, q }) => {
    const x = 4; g.tape(1, 0, x, x, 'x²').tape(1 + x, 0, q, x, q === 1 ? 'x' : `${q}x`, 'f b').tape(1, x, x, p, p === 1 ? 'x' : `${p}x`, 'f b').tape(1 + x, x, q, p, `${p * q}`, p * q === 12 ? 'f c' : 'f m');
    return R`Target $x^2 + 8x + 12$. Now: sum $${p + q}$ ${p + q === 8 ? '✓' : ''}, product $${p * q}$ ${p * q === 12 ? '✓' : ''}`;
  }, 'Factoring is the area model backwards. The corner needs $p \\cdot q = 12$ while the two strips need $p + q = 8$. Both have to be true at once.', 'Find $p$ and $q$ for $x^2 + 8x + 12$.', (s) => s.p * s.q === 12 && s.p + s.q === 8),

  'vertex-aos': V(STD, [S('b', -6, 6, 2, 1, 'b'), S('a', -2, 2, 1, 0.5, 'a')], (g, { a, b }) => {
    if (!a) { g.line(b, -1); return 'With $a = 0$ this is a line: no vertex.'; }
    const f = (x) => a * x * x + b * x - 1, v = -b / (2 * a); g.fn(f).vline(v, 'b dash').pt(v, f(v), 'b', `(${n(v)}, ${n(f(v))})`);
    return R`$x = -\dfrac{b}{2a} = -\dfrac{${b}}{2(${n(a)})} = ${n(v)}$`;
  }, 'The parabola is a mirror image across the dashed line, and its turning point sits right on it. Changing $b$ slides that line sideways.', 'With $a = 1$, put the axis of symmetry at $x = 2$.', (s) => s.a === 1 && s.b === -4),

  'sqrt-solve': V([-5, 5, -3, 11], [S('k', -2, 10, 4, 1, 'k')], (g, { k }) => {
    g.fn((x) => x * x).hline(k, 'b'); if (k < 0) return R`$x^2 = ${k}$: the line misses the curve, so no real solution`;
    const r = Math.sqrt(k); [r, -r].forEach((x) => g.seg(x, 0, x, k, 'c dash').pt(x, k, 'c')); g.txt(r, 0, n(r), 'c', 0, 16).txt(-r, 0, n(-r), 'c', 0, 16);
    return k ? R`$x^2 = ${k} \Rightarrow x = \pm\sqrt{${k}} \approx \pm ${n(r)}$` : '$x^2 = 0$ has one solution, $x = 0$';
  }, 'A horizontal line cuts the parabola on <b>both sides</b>. That is where the $\\pm$ comes from: two inputs have the same square.', 'Find a $k$ with no real solutions.', (s) => s.k < 0),

  'solve-quad': V([-7.667, 7.667, -8, 8], [S('p', -5, 5, -2, 1, 'p'), S('q', -5, 5, 3, 1, 'q')], (g, { p, q }) => {
    g.fn((x) => (x - p) * (x - q)).fn((x) => x - p, 'b dash').fn((x) => x - q, 'c dash').pt(p, 0, 'b').pt(q, 0, 'c');
    return R`$(x ${sgn(-p).trim()})(x ${sgn(-q).trim()}) = 0 \Rightarrow x = ${p}$${p === q ? ' (twice)' : R` or $x = ${q}$`}`;
  }, 'The dashed lines are the two factors. Wherever <b>either</b> one hits zero, the whole product is zero, so the parabola crosses there.', 'Make solutions $x = -4$ and $x = 1$.', (s) => Math.min(s.p, s.q) === -4 && Math.max(s.p, s.q) === 1),

  'quad-formula': V([-7.667, 7.667, -9, 7], [S('c', -8, 5, -3, 1, 'c'), S('b', -6, 6, -2, 1, 'b')], (g, { b, c }) => {
    const v = -b / 2, D = b * b - 4 * c, r = Math.sqrt(Math.max(D, 0)) / 2; g.fn((x) => x * x + b * x + c).vline(v, 'b dash');
    if (D < 0) return R`$b^2 - 4ac = ${D}$, so there are no real solutions`;
    g.arrow(v, 0, v + r, 0, 'c').arrow(v, 0, v - r, 0, 'c').pt(v + r, 0, 'c').pt(v - r, 0, 'c');
    return R`$x = \underbrace{${n(v)}}_{-b/2a} \pm \underbrace{${n(r)}}_{\sqrt{b^2 - 4ac}/2a}$ gives $${n(v - r)}$ and $${n(v + r)}$`;
  }, 'Read the formula as directions: start at the axis of symmetry, then step the <b>same distance</b> left and right to reach the two solutions.', 'With $b = -2$, make the solutions $-2$ and $4$.', (s) => s.b === -2 && s.c === -8),

  discriminant: V([-6, 6, -6, 9], [S('c', -4, 7, 1, 1, 'c')], (g, { c }) => {
    const D = 16 - 4 * c; g.fn((x) => x * x - 4 * x + c);
    if (D >= 0) { const r = Math.sqrt(D) / 2; g.pt(2 + r, 0, 'c').pt(2 - r, 0, 'c'); }
    return R`$D = (-4)^2 - 4(1)(${c}) = ${D}$: ${D > 0 ? 'two' : D ? 'no' : 'one'} real solution${D === 0 ? '' : 's'}`;
  }, 'Raising $c$ lifts the parabola off the axis. Two crossings become one touch, then none. The sign of $D$ tells you which case you are in.', 'Make the parabola just touch the axis.', (s) => s.c === 4)
};
function sgnTerm(B) { return `${B < 0 ? ' - ' : ' + '}${Math.abs(B) === 1 ? '' : n(Math.abs(B))}y`; }
