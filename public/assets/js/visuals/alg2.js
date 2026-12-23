import { V, S, R, n, STD, GEO, bare, range, rad } from './engine.js';
import { poly, sgn, fr, lin, paren, radTex } from '../topics/kit.js';
import { iso } from './geo.js';

const cx = (a, b) => (b === 0 ? n(a) : a === 0 ? `${b === 1 ? '' : b === -1 ? '-' : n(b)}i` : `${n(a)} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : n(Math.abs(b))}i`);
export { cx };
const lab = (g) => g.txt(7.6, 0, 'real', 'm', -16, -7).txt(0, 5, 'imaginary', 'm', 36, 12);
export const inverseV = (f, inv, name) => V(STD, [S('x', -2, 2, 1, 0.25, 'point on f')], (g, { x }) => {
  const y = f(x); g.fn(f).fn(inv, 'b').line(1, 0, 'm dash').seg(x, y, y, x, 'c dash').pt(x, y, 'a', `(${n(x)}, ${n(y)})`).pt(y, x, 'b', `(${n(y)}, ${n(x)})`, 9, 16);
  return R`$f(${n(x)}) = ${n(y)}$ and $f^{-1}(${n(y)}) = ${n(x)}$ ${name || ''}`;
}, 'Swapping input and output swaps the coordinates, which <b>flips the graph over the line</b> $y = x$. The inverse undoes whatever $f$ did.', 'Find where a point and its mirror image swap onto an axis: use $x = 0$.', (s) => s.x === 0);

export default {
  piecewise: V(STD, [S('x', -6, 6, -3, 0.5, 'x')], (g, { x }) => {
    const p = (t) => t + 3, q = (t) => 0.5 * (t - 2) ** 2 - 2; g.area(() => 5, -7.667, 0, 'f a flat', () => -5).fn(p, 'a', -7.667, 0).fn(q, 'b', 0, 7.667).hole(0, 3).pt(0, 0, 'b'); const L = x < 0, y = L ? p(x) : q(x); g.vline(x).pt(x, y, L ? 'a' : 'b', n(y));
    return R`$${n(x)} ${L ? '< 0' : '\\ge 0'}$, so use the ${L ? R`first rule: $x + 3 = ${n(y)}$` : R`second rule: $\frac12(x - 2)^2 - 2 = ${n(y)}$`}`;
  }, 'The $x$-axis is split into zones, and each zone has its own rule. Check the <b>zone first</b>, then use only that rule. The hollow dot is not included.', 'Find the output exactly at the boundary, $x = 0$.', (s) => s.x === 0),

  'abs-eq': V(STD, [S('k', -3, 4, 2, 1, 'k'), S('a', -3, 3, 1, 1, 'a')], (g, { k, a }) => {
    g.fn((x) => Math.abs(x - a)).hline(k, 'b'); if (k >= 0) g.pt(a - k, k, 'c').pt(a + k, k, 'c').seg(a, 0, a - k, 0, 'c thick').seg(a, 0, a + k, 0, 'c thick');
    return k < 0 ? R`$|x ${sgn(-a)}| = ${k}$: a distance is never negative, so no solution` : R`$|x ${sgn(-a)}| = ${k} \Rightarrow x = ${a - k}$ ${k ? R`or $x = ${a + k}$` : ''}`;
  }, 'The V shows distance from $a$. A horizontal line at height $k$ hits it on <b>both sides</b>, once at $0$, and never below the axis.', 'Make an equation with no solution.', (s) => s.k < 0),

  sys3: V(bare(0, 20, 0, 13), [S('t', 0, 3, 0, 1, 'step')], (g, { t }) => {
    const M = [[['1', '1', '1', '6'], ['2', '−1', '1', '3'], ['1', '2', '−1', '2']], [['1', '1', '1', '6'], ['0', '−3', '−1', '−9'], ['0', '1', '−2', '−4']], [['1', '1', '1', '6'], ['0', '1', '−2', '−4'], ['0', '0', '−7', '−21']], [['1', '0', '0', '1'], ['0', '1', '0', '2'], ['0', '0', '1', '3']]][t];
    ['x', 'y', 'z', '='].forEach((c, j) => g.txt(4 + j * 4, 11.4, c, j === 3 ? 'c' : 'm')); g.grid2(M, 2, 10.6, 4, 3, (i, j) => (j === 3 ? 'f c' : M[i][j] === '0' ? '' : t && i >= t ? 'f b' : 'f a'));
    return ['Three equations, three unknowns.', 'Subtract multiples of row 1: $x$ is gone from rows 2 and 3.', 'Combine those two: $-7z = -21$, so $z = 3$.', 'Substitute back up: $x = 1,\\; y = 2,\\; z = 3$.'][t];
  }, 'Each row is an equation. Every step clears a <b>corner of zeros</b>, until the last row has a single unknown. Then you climb back up.', 'Step through to the solution.', (s) => s.t === 3),

  'vertex-form': V(bare(-1, 14.33, -1.5, 8.5), [S('t', 0, 1, 0, 0.1, 'rearrange'), S('b', 2, 8, 6, 1, 'b')], (g, { t, b }) => {
    const x = 3.6, w = b * 0.45, k = w / 2; g.tape(1, 0, x, x, 'x²').rect(1 + x, 0, k, x, 'f b'); const X = 1 + x + k + t * (-x - k), Y = t * x; if (t < 0.5) g.rect(X, Y, k, x, 'f b'); else g.rect(1, x, x, k, 'f b'); if (t === 1) g.tape(1 + x, x, k, k, n((b * b) / 4), 'f c');
    return t < 1 ? R`$x^2 + ${b}x$: cut the strip in half and move one half to the top` : R`$x^2 + ${b}x + ${fr(b * b, 4)} = \left(x + ${fr(b, 2)}\right)^2$`;
  }, 'Splitting $bx$ into two equal strips almost makes a square. The <b>missing corner</b> is $\\frac b2$ by $\\frac b2$, which is exactly the amount you add.', 'Complete the square for $x^2 + 8x$.', (s) => s.t === 1 && s.b === 8),

  'quad-ineq': V([-7.667, 7.667, -8, 8], [S('p', -5, 5, -2, 1, 'root'), S('q', -5, 5, 3, 1, 'root'), S('up', 0, 1, 0, 1, '< 0 / > 0')], (g, { p, q, up }) => {
    const a = Math.min(p, q), b = Math.max(p, q), f = (x) => (x - a) * (x - b); g.fn(f); if (up) g.seg(-7.667, 0, a, 0, 'c thick').seg(b, 0, 7.667, 0, 'c thick'); else g.seg(a, 0, b, 0, 'c thick'); g.hole(a, 0, 'c').hole(b, 0, 'c');
    return up ? R`$(x ${sgn(-a)})(x ${sgn(-b)}) > 0$: $x < ${a}$ or $x > ${b}$` : a === b ? 'Never below the axis: no solution' : R`$(x ${sgn(-a)})(x ${sgn(-b)}) < 0$: $${a} < x < ${b}$`;
  }, 'Solving "$< 0$" means asking where the curve is <b>below</b> the axis. For an upward parabola that is between the roots. "$> 0$" is outside them.', 'Make the solution $-4 < x < 1$.', (s) => !s.up && Math.min(s.p, s.q) === -4 && Math.max(s.p, s.q) === 1),

  complex: V(STD, [S('a', -4, 4, 1, 1, 'real part'), S('b', -3, 3, 2, 1, 'imaginary part')], (g, { a, b }) => {
    lab(g).arrow(0, 0, a, b).arrow(a, b, a + 2, b + 1, 'b').arrow(0, 0, a + 2, b + 1, 'c').pt(-b, a, 'm', `i·z`).txt(a, b, cx(a, b), 'a', 0, -10);
    return R`$(${cx(a, b)}) + (2 + i) = ${cx(a + 2, b + 1)}, \quad i(${cx(a, b)}) = ${cx(-b, a)}$`;
  }, 'A complex number is a point: real part across, imaginary part up. Adding puts arrows tip to tail. Multiplying by $i$ is a <b>quarter turn</b>.', 'Make the sum equal $0$.', (s) => s.a === -2 && s.b === -1),

  'complex-div': V(STD, [S('d', -4, 4, 2, 1, 'd'), S('c', -4, 4, 3, 1, 'c')], (g, { c, d }) => {
    const q = c * c + d * d; lab(g).circle(0, 0, Math.sqrt(q), 'm dash').arrow(0, 0, c, d).arrow(0, 0, c, -d, 'b').seg(c, d, c, -d, 'm dash').txt(c, d, cx(c, d), 'a', 0, d < 0 ? 18 : -10).txt(c, -d, d ? 'conjugate' : '', 'b', 0, d < 0 ? -10 : 18);
    return R`$(${cx(c, d)})(${cx(c, -d)}) = ${c}^2 + ${d}^2 = ${q}$`.replace(/= (-\d+)\^2 \+/, '= ($1)^2 +').replace(/\+ (-\d+)\^2/, '+ ($1)^2');
  }, 'The conjugate is the mirror image across the real axis. Their product has no $i$ left: it is the <b>length squared</b>, a plain real number you can divide by.', 'Find $c$ and $d$, both nonzero, whose product is $25$.', (s) => s.c && s.d && s.c * s.c + s.d * s.d === 25),

  'complex-roots': V(STD, [S('c', -3, 5, 0, 0.5, 'c')], (g, { c }) => {
    const D = 4 - 4 * c; g.fn((x) => x * x - 2 * x + c, 'm'); lab(g); if (D >= 0) { const r = Math.sqrt(D) / 2; g.pt(1 + r, 0, 'a').pt(1 - r, 0, 'a'); return R`$x^2 - 2x ${sgn(c).replace(/[\d.]+/, n(Math.abs(c)))} = 0$: real roots $${n(1 - r)}$ and $${n(1 + r)}$`; }
    const r = Math.sqrt(-D) / 2; g.vline(1, 'b dash').pt(1, r, 'b', `1 + ${n(r)}i`).pt(1, -r, 'b', `1 − ${n(r)}i`);
    return R`$D = ${n(D)} < 0$: roots $1 \pm ${n(r)}i$`;
  }, 'Lift the parabola off the axis and the roots do not disappear. They meet, then split <b>up and down</b> into the imaginary direction, as a conjugate pair.', 'Make the roots $1 \\pm 2i$.', (s) => s.c === 5),

  'powers-i': V(GEO, [S('n', 0, 12, 1, 1, 'n')], (g, { n: k }) => {
    g.seg(-5, 0, 5, 0, 'm').seg(0, -4.6, 0, 4.6, 'm').circle(0, 0, 3, 'm dash'); [['1', 3, 0], ['i', 0, 3], ['−1', -3, 0], ['−i', 0, -3]].forEach(([l, x, y], i) => g.pt(x, y, i === k % 4 ? 'b' : 'm', l)); g.arrow(0, 0, 3 * Math.cos((k * Math.PI) / 2), 3 * Math.sin((k * Math.PI) / 2), 'b');
    return R`$${k} = 4 \cdot ${Math.floor(k / 4)} + ${k % 4}$, so $i^{${k}} = i^{${k % 4}} = ${['1', 'i', '-1', '-i'][k % 4]}$`;
  }, 'Each extra $i$ turns the arrow a quarter of the way round. After four turns you are home, so only the <b>remainder</b> after dividing by $4$ matters.', 'Find a power above $8$ that equals $-i$.', (s) => s.n === 11),

  'end-behavior': V(STD, [S('n', 1, 6, 3, 1, 'degree'), S('a', -1, 1, 1, 2, 'leading sign')], (g, { n: k, a }) => {
    g.fn((x) => a * ((x / 2) ** k) - a * (k > 2 ? 1.5 * (x / 2) ** (k - 2) : 0)); const L = a * (k % 2 ? -1 : 1);
    g.txt(6, a * 3.8, a > 0 ? '↑' : '↓', 'b').txt(-6, L * 3.8, L > 0 ? '↑' : '↓', 'b');
    return R`Degree $${k}$ (${k % 2 ? 'odd: ends go opposite ways' : 'even: ends match'}), right end goes ${a > 0 ? 'up' : 'down'}`;
  }, 'Whatever wiggles happen in the middle, the ends obey only the leading term. Even degree: both ends the same. Odd degree: opposite ends.', 'Make both ends point down.', (s) => s.a < 0 && s.n % 2 === 0),

  'poly-zeros': V([-5, 5, -8, 8], [S('m', 1, 4, 1, 1, 'multiplicity at −2'), S('k', 1, 3, 2, 1, 'multiplicity at 1')], (g, { m, k }) => {
    g.fn((x) => ((x + 2) ** m * (x - 1) ** k) / 1.6 ** (m + k - 2)).pt(-2, 0, m % 2 ? 'b' : 'c').pt(1, 0, k % 2 ? 'b' : 'c').txt(-2, 0, m % 2 ? 'crosses' : 'bounces', m % 2 ? 'b' : 'c', 0, 28).txt(1, 0, k % 2 ? 'crosses' : 'bounces', k % 2 ? 'b' : 'c', 0, -14);
    return R`$f(x) = a(x + 2)^{${m}}(x - 1)^{${k}}$, degree $${m + k}$`;
  }, 'A factor with an odd power changes sign, so the graph <b>crosses</b>. An even power never changes sign, so the graph touches and <b>bounces</b> back.', 'Make the graph bounce at both zeros.', (s) => s.m % 2 === 0 && s.k % 2 === 0),

  remainder: V([-4, 5, -12, 12], [S('c', -3, 4, 2, 1, 'c')], (g, { c }) => {
    const f = (x) => x ** 3 - 2 * x * x - 5 * x + 6, q = [1, c - 2, (c - 2) * c - 5]; g.fn(f).seg(c, 0, c, f(c), 'b thick').pt(c, f(c), 'b', f(c));
    return R`$\dfrac{x^3 - 2x^2 - 5x + 6}{x ${c ? sgn(-c) : ''}} = ${poly(q)}$, remainder $${f(c)}$`;
  }, 'Divide by $(x - c)$ and the remainder is simply the <b>height of the graph</b> at $x = c$. Zero height means it divides evenly.', 'Find a $c$ that leaves remainder $0$.', (s) => [1, 3, -2].includes(s.c)),

  'rem-thm': V([-5, 5, -14, 14], [S('c', -4, 4, 1, 1, 'c')], (g, { c }) => {
    const f = (x) => x ** 3 + x * x - 9 * x - 9; g.fn(f).seg(c, 0, c, f(c), 'b thick').pt(c, f(c), f(c) ? 'b' : 'c', f(c));
    return R`$f(${c}) = ${f(c)}$, so $(x ${c ? sgn(-c) : ''})$ is ${f(c) ? 'not a factor' : '<b>a factor</b>'}`;
  }, 'No long division needed: plug in $c$. If the graph is on the axis there, $(x - c)$ is a factor. If not, the height is the remainder.', 'Find a positive $c$ that gives a factor.', (s) => s.c === 3),

  'rational-root': V([-5, 5, -14, 14], [S('i', 0, 7, 5, 1, 'candidate')], (g, { i }) => {
    const C = [[-4, 1], [-2, 1], [-1, 1], [-1, 2], [1, 2], [1, 1], [2, 1], [4, 1]], f = (x) => 2 * x ** 3 - x * x - 8 * x + 4; g.fn(f); C.forEach(([p, q], j) => g.pt(p / q, 0, j === i ? 'b' : 'm')); const x = C[i][0] / C[i][1], y = f(x); g.seg(x, 0, x, y, 'b').pt(x, y, y ? 'b' : 'c');
    return R`$2x^3 - x^2 - 8x + 4$ at $x = ${fr(...C[i])}$ is $${n(y)}$${y ? '' : ': a root!'}`;
  }, 'The theorem turns infinitely many guesses into this short list: factors of $4$ over factors of $2$. Test the dots. The graph hits the axis at some of them.', 'Find the root that is not a whole number.', (s) => s.i === 4),

  'sum-cubes': V(bare(-1, 14.33, -1, 9), [S('b', 1, 4, 2, 1, 'b')], (g, { b }) => {
    const a = 5; iso(g, 2, 0.3, a, a, a, 'cube a'); iso(g, 2 + a - b, 0.3 + a - b, b, b, b, 'cube b'); g.txt(2 + a / 2, 0.3, 'a = 5', '', 0, 15).txt(2 + a - b / 2, 0.3 + a - b / 2, `b³`, 'b');
    return R`$5^3 - ${b}^3 = (5 - ${b})(25 + ${5 * b} + ${b * b}) = ${5 - b} \cdot ${25 + 5 * b + b * b} = ${125 - b ** 3}$`;
  }, 'Cut the orange cube out of the big one. What is left slices into three slabs, all $(a - b)$ thick, with faces $a^2$, $ab$ and $b^2$. That is the factoring.', 'Make the leftover volume $98$.', (s) => s.b === 3),

  'poly-solve': V([-5, 5, -10, 10], [S('p', -4, 4, 2, 1, 'p')], (g, { p }) => {
    g.fn((x) => x * (x - p) * (x + 3)); [...new Set([0, p, -3])].forEach((x) => g.pt(x, 0, 'c', n(x)));
    return R`$x^3 ${sgn(3 - p).replace(/\d+/, (d) => (d === '1' ? '' : d))}x^2 ${sgn(-3 * p)}x = x(x ${sgn(-p)})(x + 3) = 0$`.replace(/ [+-] 0x(\^2)?/g, '').replace('(x + 0)', 'x').replace('(x - 0)', 'x');
  }, 'Each factor owns one crossing point. Pull out the common $x$ first: it gives the solution $x = 0$, the one people lose by dividing.', 'Make $x = 0$ a double root.', (s) => s.p === 0),

  'rational-exp': V([-1, 10, -1, 7], [S('m', 1, 5, 1, 1, 'power m'), S('k', 1, 4, 2, 1, 'root n')], (g, { m, k }) => {
    const f = (x) => (x < 0 ? NaN : x ** (m / k)); g.fn((x) => x, 'm dash').fn(f).pt(4, f(4), 'b', n(f(4))).vline(4);
    return R`$4^{${m}/${k}} = \left(\sqrt[${k}]{4}\right)^{${m}} = ${n(f(4))}$`.replace('\\sqrt[1]{4}', '4').replace('\\sqrt[2]', '\\sqrt');
  }, 'The bottom number takes a root, which bends the curve down. The top number raises a power, which bends it up. Equal numbers cancel to a straight line.', 'Make $4^{m/n} = 8$.', (s) => s.m === 3 && s.k === 2),

  'simplify-rad': V(bare(-0.5, 9.5, -1, 5.5), [S('k', 1, 6, 1, 1, 'pieces')], (g, { k }) => {
    const L = Math.sqrt(72), ok = 72 % (k * k) === 0; g.seg(0, 4, L, 4, 'a thick').txt(L / 2, 4, '√72', 'a', 0, -9); range(0, k - 1).forEach((i) => g.tape((i * L) / k, 1.2, (L / k) * 0.97, 1.1, ok ? `√${72 / (k * k)}` : '?', ok ? 'f c' : 'f b'));
    return ok ? R`$\sqrt{72} = \sqrt{${k * k} \cdot ${72 / (k * k)}} = ${radTex(k, 72 / (k * k))}$${k === 6 ? ', fully simplified' : k > 1 ? ', but it can go further' : ''}` : R`$${k * k}$ is not a factor of $72$, so the pieces are not a neat root`;
  }, 'The length $\\sqrt{72}$ never changes. Cutting it into $k$ equal pieces works when $k^2$ divides $72$. The biggest such $k$ is the simplest form.', 'Simplify all the way.', (s) => s.k === 6),

  'rad-ops': V(bare(-0.5, 20, -1, 8), [S('a', 1, 5, 2, 1, '√3 pieces'), S('b', 1, 4, 3, 1, 'more √3'), S('c', 0, 3, 1, 1, '√2 pieces')], (g, { a, b, c }) => {
    const u = Math.sqrt(3), v = Math.SQRT2; range(0, a - 1).forEach((i) => g.tape(i * u, 5, u * 0.94, 1.5, '√3')); range(0, b - 1).forEach((i) => g.tape((a + i) * u, 5, u * 0.94, 1.5, '√3', 'f b')); range(0, c - 1).forEach((i) => g.tape(i * v, 1.6, v * 0.94, 1.5, '√2', 'f c'));
    return R`$${radTex(a, 3)} + ${radTex(b, 3)}${c ? ` + ${radTex(c, 2)}` : ''} = ${radTex(a + b, 3)}${c ? ` + ${radTex(c, 2)}` : ''}$`;
  }, 'Pieces of length $\\sqrt3$ can be counted together, like $x$’s. The $\\sqrt2$ pieces are a <b>different length</b>, so they stay separate.', 'Make exactly $8\\sqrt3$.', (s) => s.a + s.b === 8 && s.c === 0),

  'radical-eq': V(STD, [S('c', 0, 6, 2, 1, 'c')], (g, { c }) => {
    g.fn((x) => (x < -c ? NaN : Math.sqrt(x + c)), 'a', -c).fn((x) => (x < -c ? NaN : -Math.sqrt(x + c)), 'm dash', -c).line(1, 0, 'b'); const r = Math.sqrt(1 + 4 * c), p = (1 + r) / 2, q = (1 - r) / 2; g.pt(p, p, 'c', n(p)); g.pt(q, q, c ? 'm' : 'c', c ? 'extraneous' : '0', 9, 18);
    return R`$\sqrt{x${c ? ` + ${c}` : ''}} = x \Rightarrow x^2 - x${c ? ` - ${c}` : ''} = 0$: $x = ${n(p)}$ works${c ? R`, $x = ${n(q)}$ does not` : R`, and so does $x = 0$`}`;
  }, 'Squaring both sides also lets in the <b>dashed lower half</b>, $-\\sqrt{x + c}$. Its crossing is a solution of the squared equation only. That is why you check.', 'Find the $c$ whose real solution is $x = 3$.', (s) => s.c === 6),

  'func-ops': V([-5, 5, -4, 9], [S('x', -3, 3, 1, 0.5, 'x')], (g, { x }) => {
    const f = (t) => 0.5 * t * t, p = (t) => t + 1; g.fn(f).fn(p, 'b').fn((t) => f(t) + p(t), 'c').seg(x, 0, x, f(x), 'a thick').seg(x, f(x), x, f(x) + p(x), 'b thick').pt(x, f(x) + p(x), 'c');
    return R`$f + g = ${n(f(x))} + ${paren(n(p(x)))} = ${n(f(x) + p(x))}, \quad fg = ${n(f(x) * p(x))}$`.replace(/\(([\d.]+)\)/, '$1');
  }, 'At each $x$, stack the height of $g$ on top of the height of $f$. Adding functions is just adding <b>heights</b>, one input at a time.', 'Find where $f$ and $f + g$ have the same height.', (s) => s.x === -1),

  composition: V(bare(-11, 11, -1, 11), [S('x', -4, 4, 2, 1, 'x')], (g, { x }) => {
    const u = x + 1, y = u * 2; [9, 5, 1].forEach((h0) => g.numline(-10, 10, h0, 2)); g.arrow(x, 8.9, u, 5.2, 'a').arrow(u, 4.9, y, 1.2, 'b').pt(x, 9, 'a', `x = ${x}`).pt(u, 5, 'a', `g(x) = ${u}`).pt(y, 1, 'b', `f(g(x)) = ${y}`);
    return R`$g(x) = x + 1, \; f(x) = 2x$: $\; f(g(${x})) = f(${u}) = ${y}$, but $g(f(${x})) = ${2 * x + 1}$`;
  }, 'Two machines in a row. The output of the <b>inside</b> function $g$ is carried straight into $f$. Reverse the machines and you usually land somewhere else.', 'Find the $x$ that composes to $0$.', (s) => s.x === -1),

  inverse: inverseV((x) => 2 * x + 1, (x) => (x - 1) / 2),

  'transform-parent': V(STD, [S('h', -4, 4, 1, 1, 'h'), S('k', -4, 4, 1, 1, 'k'), S('a', -2, 2, 1, 0.5, 'a')], (g, { a, h, k }) => {
    g.fn((x) => x * x, 'm dash').fn((x) => a * (x - h) ** 2 + k).arrow(0, 0, h, k, 'b').pt(h, k, 'b');
    return R`$g(x) = ${a === 1 ? '' : a === -1 ? '-' : n(a)}(x ${sgn(-h)})^2 ${sgn(k)}$`;
  }, 'The dashed parent never moves. $h$ and $k$ carry its turning point along the arrow, $a$ stretches it, and a negative $a$ turns it upside down.', 'Move the vertex to $(-3, 2)$ and flip it.', (s) => s.h === -3 && s.k === 2 && s.a < 0),

  'exp-growth': V([-0.7, 10.7, -30, 420], [S('r', -40, 40, 15, 5, 'rate %'), S('P', 50, 200, 100, 50, 'start')], (g, { r, P }) => {
    g.bars(range(0, 10).map((t) => P * (1 + r / 100) ** t), (i) => (i ? 'f a' : 'f b'), 0.7, 0).fn((t) => P * (1 + r / 100) ** t, 'a', 0, 10.5); const A = P * (1 + r / 100) ** 5;
    return R`$A = ${P}(${n(1 + r / 100)})^t, \quad$ after $5$ years: $${n(A, 1)}$`;
  }, 'Each bar is the previous one times the same factor. Growth steps get <b>bigger and bigger</b>, decay steps get smaller, because the percent acts on what is there now.', 'Start at $200$ and lose $30\\%$ a year.', (s) => s.P === 200 && s.r === -30),

  compound: V([-0.5, 10.5, 60, 290], [S('n', 1, 12, 1, 1, 'times per year'), S('r', 5, 10, 10, 1, 'rate %')], (g, { n: k, r }) => {
    const i = r / 100; range(0, 10 * k - 1).forEach((j) => { const y = 100 * (1 + i / k) ** j, z = 100 * (1 + i / k) ** (j + 1); g.seg(j / k, y, (j + 1) / k, y, 'a').seg((j + 1) / k, y, (j + 1) / k, z, 'a'); }); g.fn((t) => 100 * Math.exp(i * t), 'b dash', 0);
    return R`$100\left(1 + \frac{${n(i)}}{${k}}\right)^{${10 * k}} = ${n(100 * (1 + i / k) ** (10 * k))}$, continuous: $${n(100 * Math.exp(10 * i))}$`;
  }, 'Each step is an interest payment. Pay more often and the steps get smaller and climb closer to the smooth dashed curve $Pe^{rt}$, but never past it.', 'Compound monthly.', (s) => s.n === 12),

  'e-base': V([-2, 32, -0.3, 3.4], [S('n', 1, 30, 2, 1, 'n')], (g, { n: k }) => {
    const f = (m) => (1 + 1 / m) ** m; g.hline(Math.E, 'b').txt(30, Math.E, 'e', 'b', 0, -8); range(1, k).forEach((m) => g.pt(m, f(m), m === k ? 'a' : 'm'));
    return R`$\left(1 + \frac{1}{${k}}\right)^{${k}} = ${f(k).toFixed(4)} \;\to\; e \approx 2.7183$`;
  }, 'Split 100% growth into more and more tiny pieces. The result grows, but it <b>levels off</b> at a ceiling. That ceiling is the number $e$.', 'Go to $n = 30$ and see how close you get.', (s) => s.n === 30),

  'log-eval': V([-2, 34, -2.5, 6.5], [S('y', -1, 5, 2, 1, 'exponent')], (g, { y }) => {
    const x = 2 ** y; g.fn((t) => (t <= 0 ? NaN : Math.log2(t)), 'a', 0.05).seg(x, 0, x, y, 'b dash').seg(0, y, x, y, 'c dash').pt(x, y, 'b', `(${n(x)}, ${y})`);
    return R`$2^{${y}} = ${x < 1 ? R`\frac12` : x} \iff \log_2 ${x < 1 ? R`\frac12` : x} = ${y}$`;
  }, 'A logarithm answers "<b>what exponent?</b>" Each time $x$ doubles, the log goes up by just one step. That is why the curve flattens.', 'Find $\\log_2 32$.', (s) => s.y === 5),

  'log-props': V(bare(-0.3, 6.3, -1, 5), [S('a', 1, 8, 2, 1, 'M'), S('b', 1, 8, 3, 1, 'N')], (g, { a, b }) => {
    const l = Math.log2; g.seg(0, 0, 6.1, 0, 'm'); [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64].forEach((v) => g.seg(l(v), -0.1, l(v), 0.1, 'm').txt(l(v), 0, v, 'tk', 0, 19)); if (a > 1) g.tape(0, 1.2, l(a), 1, `log ${a}`); if (b > 1) g.tape(l(a), 1.2, l(b), 1, `log ${b}`, 'f b'); if (a * b > 1) g.tape(0, 2.9, l(a * b), 1, `log ${a * b}`, 'f c').seg(l(a * b), 0, l(a * b), 2.9, 'c dash');
    return R`$\log ${a} + \log ${b} = \log(${a} \cdot ${b}) = \log ${a * b}$`;
  }, 'This ruler is spaced by logs, so equal <b>lengths</b> mean equal multiplying. Laying two lengths end to end multiplies the numbers. That is how slide rules worked.', 'Show that $\\log 6 + \\log 4 = \\log 24$.', (s) => (s.a === 6 && s.b === 4) || (s.a === 4 && s.b === 6)),

  'change-base': V([-1, 17, -2, 6], [S('b', 2, 10, 2, 1, 'base b')], (g, { b }) => {
    const L = (t) => (t <= 0 ? NaN : Math.log(t)); g.fn(L, 'm dash', 0.05).fn((t) => L(t) / Math.log(b), 'a', 0.05).vline(8).pt(8, Math.log(8), 'm', 'ln 8').pt(8, Math.log(8) / Math.log(b), 'a', '', 0, 0);
    return R`$\log_{${b}} 8 = \dfrac{\ln 8}{\ln ${b}} = \dfrac{${n(Math.log(8))}}{${n(Math.log(b))}} = ${n(Math.log(8) / Math.log(b))}$`;
  }, 'Every log curve is the <b>same curve</b>, just scaled. Dividing $\\ln x$ by the constant $\\ln b$ gives the log in base $b$.', 'Find the base where $\\log_b 8 = 1$.', (s) => s.b === 8),

  'exp-eq': V([-3, 6, -2, 18], [S('k', 1, 17, 8, 1, 'k')], (g, { k }) => {
    const x = Math.log2(k); g.fn((t) => 2 ** t).hline(k, 'b').seg(x, 0, x, k, 'c dash').pt(x, k, 'c', n(x));
    return R`$2^x = ${k} \Rightarrow x = \log_2 ${k} = ${Number.isInteger(x) ? x : R`\frac{\ln ${k}}{\ln 2} \approx ${n(x)}`}$`;
  }, 'Go across at height $k$ until you hit the curve, then drop down. If $k$ is a power of $2$ you land on a whole number. Otherwise you need a log.', 'Find a $k$ that gives $x = 4$.', (s) => s.k === 16),

  'log-eq': V([-2, 18, -2, 6], [S('c', -1, 4, 2, 0.5, 'c')], (g, { c }) => {
    const x = 2 ** c; g.fn((t) => (t <= 0 ? NaN : Math.log2(t)), 'a', 0.02).hline(c, 'b').seg(x, 0, x, c, 'c dash').pt(x, c, 'c', n(x)).vline(0, 'm');
    return R`$\log_2 x = ${n(c)} \Rightarrow x = 2^{${n(c)}} = ${n(x)}$`;
  }, 'Find the height $c$ on the curve and read down. Undoing a log means raising the base to that height. The curve never touches $x \\le 0$, so such answers get thrown out.', 'Make the solution $x = 8$.', (s) => s.c === 3),

  'rat-simplify': V(STD, [S('a', -3, 3, 2, 1, 'a'), S('x', -5, 5, 0, 0.5, 'x')], (g, { a, x }) => {
    g.line(1, a).hole(a, 2 * a); if (x === a) g.vline(a, 'b dash'); else g.pt(x, x + a, 'b');
    return R`$\dfrac{x^2 - ${a * a}}{x ${sgn(-a)}}$ at $x = ${n(x)}$ gives ${x === a ? R`$\frac00$, undefined` : R`$${n(x + a)}$, the same as $x ${sgn(a)}$`}`;
  }, 'Cancelling the common factor gives a simple line, but the original is still <b>undefined at one point</b>. The hole remembers what was cancelled.', 'Land the point on the hole.', (s) => s.x === s.a),

  'rat-ops': V(bare(0, 13, -0.5, 8), [S('p', 2, 6, 3, 1, 'x'), S('t', 0, 1, 0, 1, 'common denominator')], (g, { p, t }) => {
    const q = p + 1, L = p * q; [[p, 4.8, 'a', q], [q, 1.4, 'b', p]].forEach(([d, y, c, m]) => { range(0, d - 1).forEach((i) => g.rect(1.5 + (10 * i) / d, y, 10 / d, 1.8, i ? 'cell' : `f ${c}`)); if (t) range(1, L - 1).forEach((i) => g.seg(1.5 + (10 * i) / L, y, 1.5 + (10 * i) / L, y + 1.8, 'm thin')); g.txt(6.5, y + 1.8, t ? `${m} of ${L} pieces` : `1 of ${d} pieces`, c, 0, -7); });
    return t ? R`$\dfrac1x + \dfrac1{x + 1} = \dfrac{(x + 1) + x}{x(x + 1)}$, here $\dfrac{${q} + ${p}}{${L}} = \dfrac{${2 * p + 1}}{${L}}$` : R`$\dfrac1x + \dfrac{1}{x + 1}$ with $x = ${p}$: $\dfrac1{${p}} + \dfrac1{${q}}$, unequal pieces`;
  }, 'Algebraic fractions behave exactly like number fractions. Cut both bars into $x(x + 1)$ matching pieces and then the tops can be added.', 'With $x = 4$, cut into the common denominator.', (s) => s.p === 4 && s.t === 1),

  'rat-eq': V([-9, 9, -6, 6], [S('k', 1, 12, 6, 1, 'k')], (g, { k }) => {
    g.fn((x) => (x ? k / x : NaN)).line(1, 1, 'b').vline(0, 'm'); const r = Math.sqrt(1 + 4 * k), a = (-1 + r) / 2, b = (-1 - r) / 2; g.pt(a, a + 1, 'c', n(a)).pt(b, b + 1, 'c', n(b), 9, 18);
    return R`$\dfrac{${k}}{x} = x + 1 \Rightarrow x^2 + x - ${k} = 0 \Rightarrow x = ${n(b)}, \; ${n(a)}$`;
  }, 'Multiplying by $x$ clears the fraction and leaves a quadratic, so expect up to two crossings. $x = 0$ can never be an answer: the curve does not exist there.', 'Find the $k$ with solutions $3$ and $-4$.', (s) => s.k === 12),

  asymptotes: V(STD, [S('h', -4, 4, 2, 1, 'vertical'), S('a', -3, 3, 1, 1, 'horizontal')], (g, { h, a }) => {
    g.vline(h, 'b dash').hline(a, 'c dash').fn((x) => (x === h ? NaN : a + 2 / (x - h)));
    return R`$f(x) = \dfrac{${lin(a, 2 - a * h)}}{x ${sgn(-h)}}$: vertical $x = ${h}$, horizontal $y = ${a}$`;
  }, 'Near the orange line the denominator is almost $0$, so the graph shoots off. Far to either side it settles onto the green line, the ratio of leading coefficients.', 'Make asymptotes $x = -1$ and $y = 3$.', (s) => s.h === -1 && s.a === 3),

  arithmetic: V([0, 11, -2, 34], [S('d', 1, 3, 2, 1, 'd'), S('N', 2, 10, 6, 1, 'n')], (g, { d, N }) => {
    range(1, 10).forEach((k) => { g.rect(k - 0.35, 0, 0.7, 3, k <= N ? 'f b' : 'cell'); range(1, k - 1).forEach((j) => g.rect(k - 0.35, 3 + (j - 1) * d, 0.7, d, k <= N ? 'f a' : 'cell')); }); g.txt(N, 3 + (N - 1) * d, 3 + (N - 1) * d, 'a', 0, -7);
    return R`$a_{${N}} = 3 + (${N} - 1)(${d}) = ${3 + (N - 1) * d}$`;
  }, 'Every term is the orange first term plus some blocks of size $d$. Term $n$ has $n - 1$ blocks, because the first term has none.', 'Make a term equal to $21$.', (s) => 3 + (s.N - 1) * s.d === 21),

  'arith-series': V([-0.5, 12, -1, 24], [S('N', 2, 10, 5, 1, 'n'), S('t', 0, 1, 0, 1, 'add a flipped copy')], (g, { N, t }) => {
    range(1, N).forEach((k) => { g.rect(k - 0.5, 0, 1, 2 * k, 'f a'); if (t) g.rect(k - 0.5, 2 * k, 1, 2 * (N + 1 - k), 'f b'); });
    return t ? R`Rectangle: $${N} \times ${2 * N + 2}$. Half of it: $S = \frac{${N}}{2}(2 + ${2 * N}) = ${N * (N + 1)}$` : R`$2 + 4 + \dots + ${2 * N} = \;?$`;
  }, 'Turn a copy of the staircase upside down and it fits on top perfectly. Now it is a <b>rectangle</b>: $n$ wide and first $+$ last tall. The sum is half.', 'Use the flipped copy to add the first $10$ terms.', (s) => s.t === 1 && s.N === 10),

  geometric: V([-0.5, 9, -1, 17], [S('r', 0.2, 2, 0.5, 0.1, 'ratio r'), S('a', 1, 10, 8, 1, 'a₁')], (g, { r, a }) => {
    g.bars(range(0, 7).map((k) => a * r ** k), (i) => (i ? 'f a' : 'f b')); const s = Math.abs(r - 1) < 1e-9 ? 8 * a : (a * (1 - r ** 8)) / (1 - r);
    return R`$a_n = ${a}(${n(r)})^{n-1}, \quad S_8 = ${n(s)}$${r < 1 - 1e-9 ? R`, $\; S_\infty = ${n(a / (1 - r))}$` : ''}`;
  }, 'Multiply by $r$ to get the next bar. Below $1$ the bars melt away so fast that even infinitely many have a <b>finite total</b>. Above $1$ they explode.', 'With $a_1 = 8$, get an infinite sum of $10$.', (s) => s.a === 8 && Math.abs(s.r - 0.2) < 1e-9),

  sigma: V([0, 8, -3, 55], [S('b', 1, 7, 4, 1, 'top n'), S('a', 1, 7, 1, 1, 'bottom m')], (g, { a, b }) => {
    g.bars(range(1, 7).map((k) => k * k), (i) => (i + 1 >= a && i + 1 <= b ? 'f a' : 'cell')); range(1, 7).forEach((k) => g.txt(k, k * k, k * k, k >= a && k <= b ? 'a' : 'm', 0, -6));
    if (a > b) return 'The bottom index is above the top one, so there is nothing to add.'; const T = range(a, b).map((k) => k * k);
    return R`$\displaystyle\sum_{k=${a}}^{${b}} k^2 = ${T.join(' + ')} = ${T.reduce((x, y) => x + y, 0)}$`;
  }, 'Sigma is just instructions: start at the bottom number, stop at the top one, and add a bar for every whole number in between, <b>both ends included</b>.', 'Make a sum equal to $50$.', (s) => { let t = 0; for (let k = s.a; k <= s.b; k++) t += k * k; return t === 50; }),

  counting: V(bare(0, 14, 0, 10), [S('a', 1, 4, 3, 1, 'shirts'), S('b', 1, 4, 2, 1, 'trousers')], (g, { a, b }) => {
    let k = 0; range(1, a).forEach((i) => { const y = 10 - (10 * (i - 0.5)) / a; g.seg(1, 5, 5.5, y).pt(5.5, y, 'a'); range(1, b).forEach((j) => { const z = 10 - (10 * (++k - 0.5)) / (a * b); g.seg(5.5, y, 11, z, 'b').pt(11, z, 'b'); if (a * b <= 12) g.txt(11, z, `S${i} T${j}`, '', 10, 4, 'start'); }); });
    return R`$${a} \times ${b} = ${a * b}$ outfits`;
  }, 'Every path from left to right is one outfit. Each shirt branches into <b>all</b> the trousers, so the choices multiply instead of adding.', 'Make exactly $12$ outfits.', (s) => s.a * s.b === 12),

  'perm-comb': V(bare(-1.2, 13, -1, 8.27), [S('n', 2, 6, 4, 1, 'people'), S('c', 0, 1, 0, 1, 'order matters / not')], (g, { n: k, c }) => {
    const L = 'ABCDEF'; range(0, k - 1).forEach((i) => range(0, k - 1).forEach((j) => { const on = i !== j && (!c || i < j); g.tape(2 + j * 1.25, 6.4 - i * 1.25, 1.2, 1.2, i === j ? '×' : L[i] + L[j], on ? (i < j ? 'f a' : 'f b') : 'cell'); }));
    return c ? R`AB and BA are the same pair: $_{${k}}C_2 = \dfrac{${k} \cdot ${k - 1}}{2} = ${(k * (k - 1)) / 2}$` : R`AB and BA both count: $_{${k}}P_2 = ${k} \cdot ${k - 1} = ${k * (k - 1)}$`;
  }, 'The grid lists every way to pick $2$. The orange half repeats the coloured half <b>in the other order</b>. Combinations throw the repeats away.', 'Show the number of handshakes among $6$ people.', (s) => s.n === 6 && s.c === 1),

  'prob-rules': V(GEO, [S('o', 0, 25, 10, 5, 'in both')], (g, { o }) => {
    const d = 5.2 - o * 0.13; g.circle(-d / 2, 0, 2.7, 'f a').circle(d / 2, 0, 2.7, 'f b').txt(-d / 2 - 1, 0, 50 - o, 'a').txt(d / 2 + 1, 0, 30 - o, 'b').txt(-d / 2 - 1.6, 3, 'A: 50', 'a').txt(d / 2 + 1.6, 3, 'B: 30', 'b'); if (o) g.txt(0, 0, o, 'c');
    return R`$P(A \text{ or } B) = \dfrac{50 + 30 - ${o}}{100} = ${n((80 - o) / 100)}$${o ? '' : ' (mutually exclusive)'}`;
  }, 'Adding $50$ and $30$ counts everyone in the overlap <b>twice</b>. Subtract the overlap once to fix it. No overlap means nothing to subtract.', 'Make $A$ and $B$ mutually exclusive.', (s) => s.o === 0),

  'cond-prob': V(bare(-1, 16.5, -1, 10.4), [S('k', 0, 4, 2, 1, 'A inside B'), S('t', 0, 1, 0, 1, 'told B happened')], (g, { k, t }) => {
    range(0, 9).forEach((i) => range(0, 9).forEach((j) => { const B = i < 4, A = j < (B ? k * 2 : 3); if (t && !B) return; g.rect(2 + i, 9 - j, 0.88, 0.88, B && A ? 'solid c' : A ? 'f a' : B ? 'f b' : 'cell'); }));
    return t ? R`$P(A \mid B) = \dfrac{${k * 8}}{40} = ${n(k * 0.2)}$: only the $40$ in $B$ are left` : R`$P(A \text{ and } B) = \dfrac{${k * 8}}{100} = ${n(k * 0.08)}$ out of everyone`;
  }, 'Being told that $B$ happened <b>throws away</b> everything outside $B$. The green squares are the same, but now they are compared with a smaller total.', 'Make $P(A \\mid B) = 0.8$ and show it.', (s) => s.k === 4 && s.t === 1),

  normal: V([-4, 4, -0.05, 0.46], [S('z', 0.5, 3, 1, 0.5, 'std. deviations')], (g, { z }) => {
    const f = (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI), p = { 0.5: 38.3, 1: 68, 1.5: 86.6, 2: 95, 2.5: 98.8, 3: 99.7 }[z]; g.area(f, -z, z).fn(f).seg(z, 0, z, f(z), 'b').seg(-z, 0, -z, f(z), 'b').txt(0, 0.15, `${p}%`, 'a');
    return R`Within $${n(z)}\sigma$ of the mean: about $${p}\%$. In each tail: about $${n((100 - p) / 2)}\%$`;
  }, 'Most of the area sits near the middle. One step out covers $68\\%$, two steps $95\\%$, three $99.7\\%$. What is left splits evenly between the two tails.', 'Cover $95\\%$ of the data.', (s) => s.z === 2)
};
