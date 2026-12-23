import { V, S, R, n, STD, GEO, bare, range, rad } from './engine.js';
import { fr, sgn, radTex, radical, paren } from '../topics/kit.js';

const cos = (d) => Math.cos(rad(d)), sin = (d) => Math.sin(rad(d));
export const deg = (x) => (x * 180) / Math.PI;
const ray = (g, x, y, a, len, cls = 'a') => g.arrow(x, y, x + len * cos(a), y + len * sin(a), cls);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const names = (g, pts, labels = 'ABCDEF') => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); pts.forEach((p, i) => { const d = dist(p, c) || 1; g.txt(p[0], p[1], labels[i], '', (13 * (p[0] - c[0])) / d, 4 - (13 * (p[1] - c[1])) / d); }); return g; };
const TRI = [[1, 1], [4, 1], [1, 3]];
const pair = ([x, y]) => `(${n(x)}, ${n(y)})`;
// A box drawn in perspective; l, w, hh in units, (x, y) is the front-bottom-left corner.
export const iso = (g, x, y, l, w, hh, cls = 'f a') => { const k = 0.45 * w; return g.rect(x, y, l, hh, cls).poly([[x, y + hh], [x + k, y + hh + k], [x + l + k, y + hh + k], [x + l, y + hh]], cls).poly([[x + l, y], [x + l + k, y + k], [x + l + k, y + hh + k], [x + l, y + hh]], cls); };
export const ell = (g, x, y, rx, ry, cls, a = 0, b = 360) => g.param((t) => x + rx * cos(t), (t) => y + ry * sin(t), a, b, cls, 60);

export default {
  'segment-add': V(bare(-1, 17, -4, 5), [S('a', 1, 8, 5, 1, 'AB'), S('b', 1, 7, 3, 1, 'BC')], (g, { a, b }) => {
    g.seg(0, 0, a, 0, 'a thick').seg(a, 0, a + b, 0, 'b thick').pt(0, 0, 'a').pt(a, 0, 'm').pt(a + b, 0, 'b').txt(0, 0, 'A', '', 0, 24).txt(a, 0, 'B', '', 0, 24).txt(a + b, 0, 'C', '', 0, 24).txt(a / 2, 0, a, 'a', 0, -9).txt(a + b / 2, 0, b, 'b', 0, -9).seg(0, 2.4, a + b, 2.4, 'c').txt((a + b) / 2, 2.4, `AC = ${a + b}`, 'c', 0, -8);
    return R`$AB + BC = ${a} + ${b} = ${a + b} = AC$`;
  }, 'The two parts laid end to end cover the whole segment, with no gap and no overlap. Every segment addition problem is this one picture.', 'Make $AC = 12$ with $B$ exactly in the middle.', (s) => s.a === 6 && s.b === 6),

  'angle-add': V(GEO, [S('d', 10, 110, 35, 5, 'angle ABD')], (g, { d }) => {
    const x = -2, y = -3; ray(g, x, y, 0, 7.5); ray(g, x, y, 120, 6.5); ray(g, x, y, d, 7, 'b');
    g.ang(x, y, 1.6, 0, d, 'a', `${d}°`).ang(x, y, 2.4, d, 120, 'c', `${120 - d}°`).txt(x, y, 'B', '', -12, 10).txt(x + 7 * cos(d), y + 7 * sin(d), 'D', 'b', 12);
    return R`$${d}^\circ + ${120 - d}^\circ = 120^\circ$${d === 60 ? ': equal parts, so $\\overrightarrow{BD}$ is a bisector' : ''}`;
  }, 'The inner ray splits the big angle into two pieces that always add back to the whole. When the pieces are equal, that ray is the <b>bisector</b>.', 'Turn the ray into the angle bisector.', (s) => s.d === 60),

  distance: V(STD, [S('x', -5, 6, 4, 1, 'x₂'), S('y', -4, 4, 2, 1, 'y₂')], (g, { x, y }) => {
    const dx = x + 2, dy = y + 2, q = dx * dx + dy * dy; g.seg(-2, -2, x, -2, 'b').seg(x, -2, x, y, 'c').seg(-2, -2, x, y, 'a thick').pt(-2, -2, 'm').pt(x, y, 'a', `(${x}, ${y})`).txt((x - 2) / 2, -2, Math.abs(dx), 'b', 0, 16).txt(x, (y - 2) / 2, Math.abs(dy), 'c', 12);
    return R`$d = \sqrt{${paren(dx)}^2 + ${paren(dy)}^2} = \sqrt{${q}} = ${n(Math.sqrt(q))}$`;
  }, 'Draw the horizontal and vertical legs and a right triangle appears. The distance is its hypotenuse, so the formula <b>is</b> the Pythagorean theorem.', 'Make the distance exactly $5$ with both legs showing.', (s) => (s.x + 2) ** 2 + (s.y + 2) ** 2 === 25 && s.x !== -2 && s.y !== -2),

  midpoint: V(STD, [S('x', -6, 6, 5, 1, 'x₂'), S('y', -4, 4, 3, 1, 'y₂')], (g, { x, y }) => {
    const mx = (x - 3) / 2, my = (y - 1) / 2; g.seg(-3, -1, x, y).seg(mx, my, mx, 0, 'b dash').seg(mx, my, 0, my, 'c dash').pt(-3, -1, 'a').pt(x, y, 'a', `(${x}, ${y})`).pt(mx, my, 'b', `M`).txt(-3, -1, '(−3, −1)', '', 0, 20);
    return R`$M = \left(\dfrac{-3 + ${paren(x)}}{2}, \dfrac{-1 + ${paren(y)}}{2}\right) = ${pair([mx, my])}$`;
  }, 'The midpoint is halfway across <b>and</b> halfway up. Average the $x$’s on their own, then average the $y$’s on their own.', 'Put the midpoint at the origin.', (s) => s.x === 3 && s.y === 1),

  partition: V(STD, [S('m', 1, 5, 1, 1, 'm'), S('k', 1, 5, 1, 1, 'n')], (g, { m, k }) => {
    const t = m / (m + k), P = (u) => [-5 + 10 * u, -3 + 5 * u]; g.seg(...P(0), ...P(t), 'a thick').seg(...P(t), ...P(1), 'b thick'); range(0, m + k).forEach((i) => g.pt(...P(i / (m + k)), 'm'));
    g.pt(...P(0), 'a', 'A', -18).pt(...P(1), 'b', 'B').pt(...P(t), 'c', 'P', 0, -12);
    return R`Ratio $${m}:${k}$ means $\dfrac{${m}}{${m + k}}$ of the way: $P = ${pair(P(t))}$`;
  }, 'A ratio $m:n$ cuts the segment into $m + n$ equal steps. $P$ sits after the first $m$ of them, so the fraction is $\\frac{m}{m+n}$, not $\\frac mn$.', 'Place $P$ three quarters of the way to $B$.', (s) => s.m === 3 * s.k),

  conditionals: V(GEO, [S('z', 0, 2, 0, 1, 'move the point')], (g, { z }) => {
    g.circle(0, 0, 4, 'f b').circle(-0.8, -0.6, 2, 'f a').txt(-0.8, 0.6, 'p: square', 'a').txt(0, 3, 'q: rectangle', 'b').pt(...[[-0.8, -1], [2.4, 1], [5.6, 2]][z], 'c');
    return ['$p$ true, $q$ true: a square <b>is</b> a rectangle. The statement holds.', '$q$ true, $p$ false: a rectangle that is not a square. The <b>converse</b> fails.', 'Not $q$, so not $p$: outside the big circle is outside the small one. The <b>contrapositive</b> holds.'][z];
  }, '"If square, then rectangle" puts one circle inside the other. Being inside the small circle forces you into the big one, but not the other way round.', 'Find a point that breaks the converse.', (s) => s.z === 1),

  'angle-pairs': V(GEO, [S('t', 15, 165, 50, 5, 'angle')], (g, { t }) => {
    g.seg(-7, 0, 7, 0).seg(-6 * cos(t), -6 * sin(t), 6 * cos(t), 6 * sin(t), 'b').ang(0, 0, 1.3, 0, t, 'a', `${t}°`).ang(0, 0, 1.3, 180, 180 + t, 'a', `${t}°`).ang(0, 0, 1.8, t, 180, 'c', `${180 - t}°`).ang(0, 0, 1.8, 180 + t, 360, 'c', `${180 - t}°`);
    return R`Vertical: $${t}^\circ = ${t}^\circ$. Linear pair: $${t}^\circ + ${180 - t}^\circ = 180^\circ$`;
  }, 'Two crossing lines make only <b>two different sizes</b> of angle. Opposite angles match. Neighbours share a straight line, so they add to $180^\\circ$.', 'Make all four angles equal.', (s) => s.t === 90),

  'vert-algebra': V(GEO, [S('x', 14, 40, 25, 1, 'x')], (g, { x }) => {
    const a = 3 * x + 10, b = 5 * x - 30; g.seg(-7, 0, 7, 0, 'm').seg(0, 0, 5.5 * cos(a), 5.5 * sin(a), 'a').seg(0, 0, -5.5 * cos(b), -5.5 * sin(b), 'b').ang(0, 0, 1.4, 0, a, 'a', `${a}°`).ang(0, 0, 1.4, 180, 180 + b, 'b', `${b}°`);
    return R`$3x + 10 = ${a}, \quad 5x - 30 = ${b}$ ${a === b ? '✓ one straight line' : '(the line is broken)'}`;
  }, 'Vertical angles must be equal for the crossing line to be <b>straight</b>. With the wrong $x$ the line bends. Solving $3x + 10 = 5x - 30$ straightens it.', 'Find the $x$ that makes a straight line.', (s) => s.x === 20),

  parallel: V(GEO, [S('t', 30, 150, 60, 5, 'angle')], (g, { t }) => {
    const c = 2 / Math.tan(rad(t)); g.seg(-7, 2, 7, 2, 'm').seg(-7, -2, 7, -2, 'm').seg(-2.2 * c, -4.4, 2.2 * c, 4.4, 'b');
    [[c, 2], [-c, -2]].forEach(([x, y]) => g.ang(x, y, 0.9, 0, t, 'a', `${t}°`).ang(x, y, 0.9, 180, 180 + t, 'a', `${t}°`).ang(x, y, 1.1, t, 180, 'c', `${180 - t}°`).ang(x, y, 1.1, 180 + t, 360, 'c', `${180 - t}°`));
    return R`Corresponding and alternate angles: $${t}^\circ = ${t}^\circ$. Same side: $${t}^\circ + ${180 - t}^\circ = 180^\circ$`;
  }, 'The lower crossing is a <b>copy</b> of the upper one, slid along the transversal. So eight angles come in just two sizes.', 'Make all eight angles equal.', (s) => s.t === 90),

  'slope-lines': V(STD, [S('r', -4, 4, 1, 1, 'rise'), S('u', 1, 4, 2, 1, 'run')], (g, { r, u }) => {
    g.seg(-2 * u, -2 * r, 2 * u, 2 * r).poly([[0, 0], [u, 0], [u, r]], 'f a').seg(2 * r, -2 * u, -2 * r, 2 * u, 'b').poly([[0, 0], [0, u], [-r, u]], 'f b').right(0, 0, 0, 0);
    return r ? R`$m = ${fr(r, u)}, \quad m_\perp = ${fr(-u, r)}, \quad m \cdot m_\perp = -1$` : 'Horizontal and vertical: perpendicular, but the vertical slope is undefined.';
  }, 'Rotate the slope triangle a quarter turn. The old run becomes the new rise, the old rise becomes the new run, and the direction flips sign.', 'Make the two lines slope $1$ and $-1$.', (s) => Math.abs(s.r) === s.u),

  'triangle-angles': V(GEO, [S('A', 20, 100, 50, 5, 'angle A'), S('B', 20, 75, 60, 5, 'angle B')], (g, { A, B }) => {
    const C = 180 - A - B, b = (9 * sin(B)) / sin(C), k = Math.min(1, 6.5 / (b * sin(A))), w = 9 * k, x = -w / 2, y = -3.5, P = [[x, y], [x + w, y], [x + b * k * cos(A), y + b * k * sin(A)]];
    g.poly(P).ang(x, y, 0.9, 0, A, 'a', `${A}°`).ang(x + w, y, 0.9, 180 - B, 180, 'b', `${B}°`).txt(P[2][0], P[2][1], `${C}°`, 'c', 0, -8).seg(x + w, y, x + w + 2.5, y, 'm dash').ang(x + w, y, 1.3, 0, 180 - B, 'm', `${180 - B}°`);
    return R`$${A}^\circ + ${B}^\circ + ${C}^\circ = 180^\circ$, exterior angle $= ${A} + ${C} = ${180 - B}^\circ$`;
  }, 'Open one angle and another has to close: there are only $180^\\circ$ to share. The exterior angle picks up exactly what the other two corners hold.', 'Make all three angles equal.', (s) => s.A === 60 && s.B === 60),

  isosceles: V(GEO, [S('t', 20, 140, 40, 10, 'top angle')], (g, { t }) => {
    const L = 7, x = L * sin(t / 2), y = L * cos(t / 2), y0 = -y / 2, b = (180 - t) / 2; g.poly([[-x, y0], [x, y0], [0, y0 + y]]).seg(0, y0, 0, y0 + y, 'm dash').ang(-x, y0, 1, 0, b, 'b', `${b}°`).ang(x, y0, 1, 180 - b, 180, 'b', `${b}°`).txt(0, y0 + y, `${t}°`, 'c', 0, -8).txt(-x / 2, y0 + y / 2, '7', '', -12).txt(x / 2, y0 + y / 2, '7', '', 12);
    return R`Base angles: $\dfrac{180^\circ - ${t}^\circ}{2} = ${b}^\circ$ each`;
  }, 'Fold along the dashed line and the two halves match. Equal sides force equal <b>base angles</b>, the ones across from those sides.', 'Make the triangle equilateral.', (s) => s.t === 60),

  congruence: V(GEO, [S('a', 2.6, 7, 4, 0.2, 'side across from A')], (g, { a }) => {
    const b = 5.2, A = 30, x = -5, y = -2, C = [x + b * cos(A), y + b * sin(A)], hgt = b * sin(A), k = Math.sqrt(Math.max(0, a * a - hgt * hgt));
    g.seg(x, y, 6.5, y, 'm').seg(x, y, ...C).circle(...C, a, 'm dash').ang(x, y, 1.3, 0, A, 'b', '30°').pt(...C, 'm', 'C');
    const B = [C[0] - k, C[0] + k].filter((v) => v > x + 0.05); B.forEach((v, i) => g.seg(...C, v, y, i ? 'c' : 'b').pt(v, y, i ? 'c' : 'b'));
    return a < 2.61 ? 'One right triangle.' : B.length === 2 ? 'Same two sides and same angle, but <b>two different triangles</b>: SSA is not a proof.' : 'Only one triangle fits this time.';
  }, 'Fix angle $A$, side $AC$ and the swinging side. The swinging side can reach the base in two places, so SSA does not lock a triangle. SAS, SSS, ASA and AAS do.', 'Find a length that leaves only one triangle, bigger than $5$.', (s) => s.a > 5.2),

  cpctc: V(GEO, [S('t', 0, 1, 0, 0.05, 'move')], (g, { t }) => {
    const T = [[-6, -2], [-2, -2], [-4.8, 1.5]], a = 180 * (1 - t), c = [-4.2 + 8 * (1 - t), -0.8 + 1.2 * Math.sin(Math.PI * t)];
    g.poly(T); names(g, T, 'ABC'); const U = T.map(([x, y]) => { const u = x + 4.2, v = y + 0.8; return [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)]; }); g.poly(U, 'f b'); if (t < 0.9) names(g, U, 'DEF');
    return t === 1 ? R`$\triangle ABC \cong \triangle DEF$: every side and angle lands on its partner` : R`$A \leftrightarrow D, \; B \leftrightarrow E, \; C \leftrightarrow F$`;
  }, 'Congruent means one triangle can be moved exactly onto the other. Once it lands, <b>every</b> matching side and angle is equal, even ones you never measured.', 'Move $\\triangle DEF$ onto $\\triangle ABC$.', (s) => s.t === 1),

  'tri-ineq': V(bare(-1, 14.33, -3, 7), [S('c', 1, 13, 7, 1, 'third side')], (g, { c }) => {
    const a = 6, b = 4; g.seg(0, 0, c, 0, 'a thick').txt(c / 2, 0, c, 'a', 0, 18); const x = (a * a + c * c - b * b) / (2 * c), h2 = a * a - x * x;
    if (h2 > 1e-9) { const y = Math.sqrt(h2); g.seg(0, 0, x, y, 'b thick').seg(c, 0, x, y, 'c thick').circle(0, 0, a, 'm dash').circle(c, 0, b, 'm dash'); return R`$${c}$ works: $${a} - ${b} < ${c} < ${a} + ${b}$`; }
    g.seg(0, 0.4, 6, 0.4, 'b thick').seg(c, 0.8, c - 4, 0.8, 'c thick');
    return c >= 10 ? R`$6 + 4 ${c === 10 ? '=' : '<'} ${c}$: the short sides ${c === 10 ? 'lie flat' : 'cannot reach'}` : R`$4 + ${c} ${c === 2 ? '=' : '<'} 6$: it cannot close`;
  }, 'Sides of $6$ and $4$ swing on hinges. If the third side is too long they never meet, and if it is too short they overshoot.', 'Find a third side that is too long.', (s) => s.c >= 10),

  midsegment: V(GEO, [S('x', -6, 6, -1, 0.5, 'move the top')], (g, { x }) => {
    const A = [-5, -3], B = [5, -3], C = [x, 3.8], M = mid(A, C), N = mid(B, C); g.poly([A, B, C]).seg(...M, ...N, 'b thick').pt(...M, 'b').pt(...N, 'b').txt(0, -3, '10', '', 0, 17).txt((M[0] + N[0]) / 2, M[1], '5', 'b', 0, -8).txt((A[0] + M[0]) / 2, (A[1] + M[1]) / 2, '|', 'm').txt((C[0] + M[0]) / 2, (C[1] + M[1]) / 2, '|', 'm');
    return R`Midsegment $= \frac12 \cdot 10 = 5$, and it stays parallel to the base`;
  }, 'Drag the top anywhere. The orange segment slides, but it never tilts and never changes length: always <b>half the base</b>.', 'Put the top directly over the left corner.', (s) => s.x === -5),

  'bisector-thm': V(GEO, [S('t', 0.1, 0.9, 0.5, 0.05, 'slide the line')], (g, { t }) => {
    const A = [-1, 4], B = [-5, -3.5], C = [5, -3.5], P = (Q) => [A[0] + (Q[0] - A[0]) * t, A[1] + (Q[1] - A[1]) * t], M = P(B), N = P(C), ab = 10, ac = 12;
    g.poly([A, B, C]).seg(...M, ...N, 'b thick').txt(...mid(A, M), n(ab * t), 'a', -16).txt(...mid(M, B), n(ab * (1 - t)), 'c', -16).txt(...mid(A, N), n(ac * t), 'a', 16).txt(...mid(N, C), n(ac * (1 - t)), 'c', 16);
    return R`$\dfrac{${n(ab * t)}}{${n(ab * (1 - t))}} = \dfrac{${n(ac * t)}}{${n(ac * (1 - t))}} = ${n(t / (1 - t))}$`;
  }, 'A line parallel to the base cuts both sides at the same fraction of the way down, so the top-to-bottom ratios on the left and right always agree.', 'Make the top part of each side $4$ times the bottom part.', (s) => Math.abs(s.t - 0.8) < 1e-9),

  centroid: V(GEO, [S('x', -6, 6, -2, 0.5, 'move the top')], (g, { x }) => {
    const T = [[-5, -3], [5, -3], [x, 4.2]], G0 = [T[0][0] + T[1][0] + T[2][0], T[0][1] + T[1][1] + T[2][1]].map((v) => v / 3); g.poly(T);
    [0, 1, 2].forEach((i) => { const M = mid(T[(i + 1) % 3], T[(i + 2) % 3]); g.seg(...T[i], ...G0, 'b').seg(...G0, ...M, 'c').pt(...M, 'm'); }); g.pt(...G0, 'b');
    const L = dist(T[2], [0, -3]);
    return R`Median from the top: $${n(L)} = \underbrace{${n((2 * L) / 3)}}_{2/3} + \underbrace{${n(L / 3)}}_{1/3}$`;
  }, 'All three medians pass through one balance point. On each one, the orange part from the corner is <b>twice</b> as long as the green part.', 'Make the triangle symmetric.', (s) => s.x === 0),

  transform: V(STD, [S('a', -6, 3, 2, 1, 'right a'), S('b', -4, 1, 1, 1, 'up b')], (g, { a, b }) => {
    const U = TRI.map(([x, y]) => [x + a, y + b]); g.poly(TRI, 'f m').poly(U); TRI.forEach((p, i) => g.arrow(...p, ...U[i], 'b dash thin')); names(g, U);
    return R`$(x, y) \to (x ${sgn(a)}, y ${sgn(b)})$, so $A(1, 1) \to A'${pair(U[0])}$`;
  }, 'In a translation every corner takes the <b>same trip</b>. The arrows are identical, so size, shape and tilt cannot change.', 'Send $A$ to $(-3, -2)$.', (s) => s.a === -4 && s.b === -3),

  rotations: V(STD, [S('t', 0, 360, 45, 15, 'angle °')], (g, { t }) => {
    const rot = ([x, y]) => [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)], U = TRI.map(rot); g.poly(TRI, 'f m').poly(U).circle(0, 0, dist(TRI[1], [0, 0]), 'm dash thin').seg(0, 0, ...TRI[1], 'm').seg(0, 0, ...U[1], 'b').pt(...U[1], 'b', pair(U[1])); if (t) g.ang(0, 0, 0.8, 0 + deg(Math.atan2(1, 4)), t + deg(Math.atan2(1, 4)), 'b');
    return R`$(4, 1) \to ${pair(U[1])}$${{ 90: ' : rule $(x, y) \\to (-y, x)$', 180: ' : rule $(x, y) \\to (-x, -y)$', 270: ' : rule $(x, y) \\to (y, -x)$' }[t] || ''}`;
  }, 'Every corner rides its own circle around the origin and turns through the same angle. At quarter turns the coordinates simply swap and change signs.', 'Rotate $180^\\circ$.', (s) => s.t === 180),

  reflect: V(STD, [S('m', 0, 2, 0, 1, 'mirror')], (g, { m }) => {
    const F = [([x, y]) => [x, -y], ([x, y]) => [-x, y], ([x, y]) => [y, x]][m], U = TRI.map(F); g.poly(TRI, 'f m').poly(U); [() => g.hline(0, 'b'), () => g.vline(0, 'b'), () => g.line(1, 0, 'b')][m](); TRI.forEach((p, i) => g.seg(...p, ...U[i], 'b dash thin')); g.pt(4, 1, 'm').pt(...U[1], 'a', pair(U[1]));
    return [R`Across the $x$-axis: $(x, y) \to (x, -y)$`, R`Across the $y$-axis: $(x, y) \to (-x, y)$`, R`Across $y = x$: $(x, y) \to (y, x)$`][m];
  }, 'The orange line is a mirror. Each corner and its image are the same distance from it, on opposite sides, joined by a perpendicular.', 'Use the mirror that swaps $x$ and $y$.', (s) => s.m === 2),

  dilations: V([-1, 13.57, -1, 8.5], [S('k', 0.5, 2.5, 2, 0.25, 'k')], (g, { k }) => {
    const U = TRI.map(([x, y]) => [x * k, y * k]); TRI.forEach(([x, y]) => g.seg(0, 0, x * 9, y * 9, 'm dash thin')); g.poly(U).poly(TRI, 'f b').pt(...U[1], 'a', pair(U[1]));
    return R`$(4, 1) \to ${pair(U[1])}$, sides $\times ${n(k)}$, area $\times ${n(k * k)}$`;
  }, 'Each corner slides along a ray from the origin to $k$ times its distance. The shape keeps its angles, only its size changes.', 'Shrink the triangle to half size.', (s) => s.k === 0.5),

  similar: V(bare(-1, 14.33, -1, 9), [S('k', 1, 2.5, 1.5, 0.25, 'scale k')], (g, { k }) => {
    g.poly([[0, 0], [3, 0], [0, 2.4]], 'f b').poly([[4.6, 0], [4.6 + 3 * k, 0], [4.6, 2.4 * k]]).txt(1.5, 0, '3', 'b', 0, 16).txt(0, 1.2, '4', 'b', -10).txt(4.6 + 1.5 * k, 0, n(3 * k), 'a', 0, 16).txt(4.6, 1.2 * k, n(4 * k), 'a', -14).txt(1.7, 1.4, '5', 'b', 8, -4).txt(4.6 + 1.5 * k, 1.2 * k, n(5 * k), 'a', 14, -6);
    return R`$\dfrac{${n(3 * k)}}{3} = \dfrac{${n(4 * k)}}{4} = \dfrac{${n(5 * k)}}{5} = ${n(k)}$`;
  }, 'Same angles, different size. Divide any side by its partner and you always get the same number, the scale factor.', 'Make the longest side $10$.', (s) => s.k === 2),

  'sim-proportion': V(bare(-1, 19, -1, 12), [S('d', 6, 18, 12, 1, 'tree’s shadow')], (g, { d }) => {
    const H0 = (2 * d) / 3; g.seg(-1, 0, 19, 0, 'm').seg(0, 0, 0, H0 * 0.9, 'c thick').seg(0, H0 * 0.9, d, 0, 'm dash').seg(d - 3, 0, d - 3, 1.8, 'b thick').txt(0, H0 * 0.9, `tree ${n(H0)}`, 'c', 8, -6, 'start').txt(d - 3, 1.8, '2 m', 'b', 0, -7).txt(d - 1.5, 0, '3', 'b', 0, 16).txt(d / 2 - 1, 0, `shadow ${d}`, '', 0, 16);
    return R`$\dfrac{h}{${d}} = \dfrac{2}{3} \;\Rightarrow\; h = \dfrac{2 \cdot ${d}}{3} = ${n(H0)}$`;
  }, 'The sun hits both at the same angle, so the small triangle at the tip is a scaled copy of the big one. Known person, unknown tree: one proportion.', 'Find the shadow of a $10$ m tree.', (s) => s.d === 15),

  'sim-area': V(bare(-1, 10.5, -1, 6.5), [S('k', 1, 5, 2, 1, 'k')], (g, { k }) => {
    range(0, k - 1).forEach((i) => range(0, k - 1).forEach((j) => g.rect(3 + i, j, 1, 1, i || j ? 'f a' : 'f b'))); g.rect(0.5, 0, 1, 1, 'f b').txt(1, 0, '1', 'b', 0, 16).txt(3 + k / 2, 0, k, 'a', 0, 16);
    return R`Length $\times ${k}$, area $\times ${k}^2 = ${k * k}$, volume $\times ${k}^3 = ${k ** 3}$`;
  }, 'Double the side and the square is twice as wide <b>and</b> twice as tall, so four copies fit. Area grows with $k^2$, volume with $k^3$.', 'Find the scale factor that makes the area $16$ times bigger.', (s) => s.k === 4),

  geomean: V(bare(-1, 14.33, -1.5, 8.5), [S('p', 1, 9, 2, 1, 'p')], (g, { p }) => {
    const q = 13 - p, H0 = Math.sqrt(p * q); g.param((t) => 6.5 + 6.5 * cos(t), (t) => 6.5 * sin(t), 0, 180, 'm dash').poly([[0, 0], [13, 0], [p, H0]]).seg(p, 0, p, H0, 'b thick').right(p, 0).txt(p / 2, 0, `p = ${p}`, 'a', 0, 17).txt(p + q / 2, 0, `q = ${q}`, 'c', 0, 17).txt(p, H0 / 2, `h = ${n(H0)}`, 'b', 8, 4, 'start');
    return R`$h = \sqrt{pq} = \sqrt{${p} \cdot ${q}} = ${n(H0)}$`;
  }, 'The altitude splits the right triangle into two smaller ones with the same shape. Matching them gives $\\frac{p}{h} = \\frac{h}{q}$, so $h^2 = pq$.', 'Make the altitude exactly $6$.', (s) => s.p === 4 || s.p === 9),

  pythagorean: V((s) => { const t = s.a + s.b; return bare(-s.b - (t * 1.9 * 1.533 - t) / 2 + s.b * 0.5, -s.b - (t * 1.9 * 1.533 - t) / 2 + s.b * 0.5 + t * 1.9 * 1.533, -s.a - t * 0.1, -s.a - t * 0.1 + t * 1.9); }, [S('a', 1, 8, 3, 1, 'a'), S('b', 1, 12, 4, 1, 'b')], (g, { a, b }) => {
    g.rect(0, -a, a, a, 'f a').rect(-b, 0, b, b, 'f b').poly([[a, 0], [0, b], [b, b + a], [a + b, a]], 'f c').poly([[0, 0], [a, 0], [0, b]], 'f m').txt(a / 2, -a / 2, `${a}² = ${a * a}`, 'a').txt(-b / 2, b / 2, `${b}² = ${b * b}`, 'b').txt((a + b) / 2, (a + b) / 2, a * a + b * b, 'c');
    const [k, m] = radical(a * a + b * b); return R`$${a}^2 + ${b}^2 = ${a * a + b * b} \;\Rightarrow\; c = ${radTex(k, m)}${m > 1 ? ` \\approx ${n(Math.sqrt(a * a + b * b))}` : ''}$`;
  }, 'Build a square on each side. The two smaller squares together have <b>exactly</b> the area of the big one. That is what $a^2 + b^2 = c^2$ says.', 'Find another whole-number triangle, like $5$-$12$-$13$.', (s) => (s.a !== 3 || s.b !== 4) && Number.isInteger(Math.hypot(s.a, s.b))),

  'converse-pyth': V(bare(-4, 14.4, -2, 10), [S('c', 3, 13, 8, 1, 'longest side')], (g, { c }) => {
    const a = 6, b = 8, C = deg(Math.acos((a * a + b * b - c * c) / (2 * a * b))); g.poly([[0, 0], [b, 0], [a * cos(C), a * sin(C)]]).ang(0, 0, 1.2, 0, C, C > 90.01 ? 'b' : C < 89.99 ? 'a' : 'c').txt(4, 0, '8', '', 0, 17).txt((a / 2) * cos(C), (a / 2) * sin(C), '6', '', -12, -2).txt((b + a * cos(C)) / 2, (a * sin(C)) / 2, c, 'b', 14, -4); if (Math.abs(C - 90) < 0.01) g.right(0, 0);
    if (c < 8) return R`$8$ is the longest side here: $6^2 + ${c}^2 = ${36 + c * c} ${36 + c * c > 64 ? '>' : '<'} 64$`;
    return R`$6^2 + 8^2 = 100 ${c < 10 ? '>' : c > 10 ? '<' : '='} ${c}^2 = ${c * c}$: ${c < 10 ? 'acute' : c > 10 ? 'obtuse' : '<b>right</b>'}`;
  }, 'Stretch the longest side and the angle across from it opens. At $c = 10$ it is exactly square. Shorter is acute, longer is obtuse.', 'Make a right triangle.', (s) => s.c === 10),

  'special-right': V(bare(-1, 14.33, -1.5, 8.5), [S('x', 1, 4, 3, 0.5, 'short leg x'), S('m', 0, 1, 0, 1, '45-45 / 30-60')], (g, { x, m }) => {
    if (!m) { g.poly([[3, 0], [3 + 1.7 * x, 0], [3, 1.7 * x]]).right(3, 0).txt(3 + 0.85 * x, 0, n(x), 'a', 0, 17).txt(3, 0.85 * x, n(x), 'a', -14).txt(3 + 0.85 * x, 0.85 * x, `${n(x)}√2`, 'b', 24, -6).rect(3, 0, 1.7 * x, 1.7 * x, 'm dash'); return R`$45$-$45$-$90$: $\;x, \; x, \; x\sqrt2 = ${n(x * Math.SQRT2)}$. Half of a square.`; }
    const u = 1.15 * x; g.poly([[6, 0], [6 + u, 0], [6, u * Math.sqrt(3)]]).poly([[6, 0], [6 - u, 0], [6, u * Math.sqrt(3)]], 'm dash').right(6, 0).txt(6 + u / 2, 0, n(x), 'a', 0, 17).txt(6, u * 0.8, `${n(x)}√3`, 'c', -22).txt(6 + u / 2, u * 0.87, n(2 * x), 'b', 16, -4);
    return R`$30$-$60$-$90$: $\;x, \; x\sqrt3, \; 2x = ${n(2 * x)}$. Half of an equilateral triangle.`;
  }, 'These ratios are not magic. Cut a square along its diagonal, or an equilateral triangle down the middle, and the special triangles fall out.', 'Make a $30$-$60$-$90$ with hypotenuse $8$.', (s) => s.m === 1 && s.x === 4),

  'trig-ratios': V(bare(-1, 14.33, -1.5, 8.5), [S('t', 10, 75, 35, 5, 'angle θ')], (g, { t }) => {
    const L = 8, x = L * cos(t), y = L * sin(t); g.seg(1, 0, 1 + x, 0, 'b thick').seg(1 + x, 0, 1 + x, y, 'c thick').seg(1, 0, 1 + x, y, 'a thick').ang(1, 0, 1.2, 0, t, 'm', 'θ').right(1 + x, 0, -1).txt(1 + x / 2, 0, `adj ${n(10 * cos(t), 1)}`, 'b', 0, 17).txt(1 + x, y / 2, `opp ${n(10 * sin(t), 1)}`, 'c', 8, 4, 'start').txt(1 + x / 2, y / 2, 'hyp 10', 'a', -20, -8);
    return R`$\sin ${t}^\circ = ${n(sin(t))}, \; \cos ${t}^\circ = ${n(cos(t))}, \; \tan ${t}^\circ = ${n(Math.tan(rad(t)))}$`;
  }, 'As $\\theta$ opens, the opposite side grows and the adjacent side shrinks. Sine and cosine say what <b>fraction of the hypotenuse</b> each one is.', 'Find the angle where $\\sin\\theta = 0.5$.', (s) => s.t === 30),

  'solve-right': V(bare(-1, 14.33, -1.5, 8.5), [S('o', 1, 8, 3, 1, 'opposite'), S('a', 2, 11, 8, 1, 'adjacent')], (g, { o, a }) => {
    const t = deg(Math.atan2(o, a)); g.poly([[1, 0], [1 + a, 0], [1 + a, o]]).right(1 + a, 0, -1).ang(1, 0, 1.3, 0, t, 'b', `${n(t, 1)}°`).txt(1 + a / 2, 0, a, '', 0, 17).txt(1 + a, o / 2, o, '', 12);
    return R`$\theta = \tan^{-1}\dfrac{${o}}{${a}} = ${n(t, 1)}^\circ$, other angle $${n(90 - t, 1)}^\circ$, hyp $${n(Math.hypot(o, a))}$`;
  }, 'Two sides fix the shape, so they fix the angle. $\\tan^{-1}$ just asks: which angle has this steepness?', 'Make a $45^\\circ$ angle.', (s) => s.o === s.a),

  elevation: V(bare(-1, 17, -1.5, 10.2), [S('t', 5, 50, 30, 5, 'angle'), S('d', 4, 14, 10, 1, 'distance')], (g, { t, d }) => {
    const y = d * Math.tan(rad(t)); g.seg(-1, 0, 17, 0, 'm').seg(0, 0, d, y, 'a').seg(d, 0, d, y, 'c thick').seg(d, y, Math.max(0, d - 6), y, 'm dash').ang(0, 0, 1.6, 0, t, 'b', `${t}°`).ang(d, y, 1.6, 180, 180 + t, 'b', `${t}°`).txt(d / 2, 0, `${d} m`, '', 0, 17).txt(d, y / 2, `${n(y, 1)} m`, 'c', 8, 4, 'start');
    return R`$h = ${d}\tan ${t}^\circ = ${n(y, 1)}$ m`;
  }, 'Looking up from the ground and looking down from the top use the <b>same angle</b>: the two horizontals are parallel. Always measure from a horizontal.', 'Get a height equal to the distance.', (s) => s.t === 45),

  polygons: V(GEO, [S('n', 3, 12, 5, 1, 'sides n')], (g, { n: k }) => {
    const P = range(0, k - 1).map((i) => [4.1 * Math.sin((2 * Math.PI * i) / k), 4.1 * Math.cos((2 * Math.PI * i) / k)]); g.poly(P); for (let i = 2; i < k - 1; i++) g.seg(...P[0], ...P[i], 'b dash');
    range(1, k - 2).forEach((i) => g.txt((P[0][0] + P[i][0] + P[i + 1][0]) / 3, (P[0][1] + P[i][1] + P[i + 1][1]) / 3, i, 'b'));
    return R`$(${k} - 2) \cdot 180^\circ = ${(k - 2) * 180}^\circ$, each angle $${n(((k - 2) * 180) / k, 1)}^\circ$, exterior $${n(360 / k, 1)}^\circ$`;
  }, 'Cut the polygon into triangles from one corner. There are always <b>two fewer triangles than sides</b>, and each brings $180^\\circ$.', 'Find the polygon whose angles add to $1080^\\circ$.', (s) => s.n === 8),

  quads: V(GEO, [S('t', 30, 90, 60, 10, 'angle'), S('w', 3, 7, 7, 1, 'width')], (g, { t, w }) => {
    const h = 4.4, A = [-w / 2 - (h * cos(t)) / 2, (-h * sin(t)) / 2], B = [A[0] + w, A[1]], D = [A[0] + h * cos(t), A[1] + h * sin(t)], C = [D[0] + w, D[1]]; g.poly([A, B, C, D]).seg(...A, ...C, 'b dash').seg(...B, ...D, 'c dash').pt(0, 0, 'm').ang(...A, 0.8, 0, t, 'a', `${t}°`).ang(...C, 0.8, 180, 180 + t, 'a', `${t}°`); names(g, [A, B, C, D]);
    return R`Diagonals: $${n(dist(A, C), 1)}$ and $${n(dist(B, D), 1)}$, always bisecting each other${t === 90 ? '. Right angles make them <b>equal</b>: a rectangle' : ''}`;
  }, 'Tilt the parallelogram. Opposite angles stay equal and the diagonals keep cutting each other in half. Only a rectangle has equal diagonals.', 'Turn it into a rectangle.', (s) => s.t === 90),

  area: V(bare(-1, 14.33, -1.5, 8.5), [S('k', 0, 5, 2, 0.5, 'slant'), S('h', 2, 7, 4, 1, 'height'), S('b', 3, 8, 6, 1, 'base')], (g, { k, h, b }) => {
    g.poly([[0.5, 0], [0.5 + b, 0], [0.5 + b + k, h], [0.5 + k, h]]).poly([[0.5, 0], [0.5 + b, 0], [0.5 + b + k, h]], 'f b').seg(0.5 + k, 0, 0.5 + k, h, 'c dash').right(0.5 + k, 0).txt(0.5 + b / 2, 0, `b = ${b}`, '', 0, 17).txt(0.5 + k, h / 2, `h = ${h}`, 'c', 8, 4, 'start');
    return R`Parallelogram $bh = ${b * h}$, triangle (orange) $\frac12 bh = ${(b * h) / 2}$`;
  }, 'Slanting the shape does not change its area: it is the same stack of rows, pushed sideways. Only base and <b>perpendicular</b> height matter.', 'Make the triangle’s area $14$.', (s) => s.b * s.h === 28),

  'coord-area': V([-1, 13, -1, 8.13], [S('x', 0, 12, 4, 1, 'x'), S('y', 2, 7, 6, 1, 'y')], (g, { x, y }) => {
    const T = [[1, 1], [9, 1], [x, y]]; g.poly(T).seg(x, 1, x, y, 'b dash'); T.forEach((p) => g.pt(...p, 'a', pair(p)));
    const P = 8 + dist(T[1], T[2]) + dist(T[2], T[0]);
    return R`Base $8$, height $${y - 1}$: area $\frac12(8)(${y - 1}) = ${4 * (y - 1)}$, perimeter $${n(P)}$`;
  }, 'On a grid, a flat base makes the height easy to count: go straight up. Slide the top sideways and the area holds while the perimeter changes.', 'Make the area $20$ with the smallest perimeter.', (s) => s.y === 6 && s.x === 5),

  circles: V(bare(-2, 19.47, -4, 10), [S('t', 0, 1, 0.5, 0.05, 'roll'), S('r', 1, 2.5, 2, 0.5, 'radius')], (g, { t, r }) => {
    const c = 2 * Math.PI * r * t; g.seg(-2, 0, 19.4, 0, 'm').circle(c, r, r, 'f a').seg(0, 0, c, 0, 'b thick').pt(c - r * Math.sin(2 * Math.PI * t), r - r * Math.cos(2 * Math.PI * t), 'b'); range(0, 2).forEach((i) => g.seg(2 * r * i, -1.6, 2 * r * (i + 1), -1.6, 'c').txt(2 * r * (i + 0.5), -1.6, 'd', 'c', 0, 15)); range(0, 3).forEach((i) => g.seg(2 * r * i, -1.9, 2 * r * i, -1.3, 'c'));
    return R`$C = 2\pi(${n(r)}) = ${n(2 * Math.PI * r)}, \quad A = \pi(${n(r)})^2 = ${n(Math.PI * r * r)}$`;
  }, 'Roll the circle one full turn and it lays its edge flat. The orange track is a bit more than <b>three diameters</b>: that ratio is $\\pi$.', 'Roll one complete turn.', (s) => s.t === 1),

  arcs: V(GEO, [S('t', 15, 360, 90, 15, 'angle °'), S('r', 2, 4, 4, 1, 'radius')], (g, { t, r }) => {
    g.circle(0, 0, r, 'm').poly([[0, 0], ...range(0, 60).map((i) => [r * cos((t * i) / 60), r * sin((t * i) / 60)])], 'f a').param((u) => r * cos(u), (u) => r * sin(u), 0, t, 'b thick').txt((r / 2) * cos(t / 2), (r / 2) * sin(t / 2), `${t}°`);
    return R`$\frac{${t}}{360} = ${fr(t, 360)}$ of the circle: arc $= ${n((t / 180) * Math.PI * r)}$, sector area $= ${n((t / 360) * Math.PI * r * r)}$`;
  }, 'A sector is a slice of pizza. Find what <b>fraction</b> of the full turn it is, then take that fraction of the circumference or of the area.', 'Cut a slice that is exactly one third.', (s) => s.t === 120),

  inscribed: V(GEO, [S('p', 120, 330, 200, 5, 'move the vertex')], (g, { p }) => {
    const r = 4.2, A = [r * cos(-10), r * sin(-10)], B = [r * cos(90), r * sin(90)], P = [r * cos(p), r * sin(p)]; g.circle(0, 0, r, 'm').param((u) => r * cos(u), (u) => r * sin(u), -10, 90, 'b thick').seg(...P, ...A).seg(...P, ...B).seg(0, 0, ...A, 'c dash').seg(0, 0, ...B, 'c dash').pt(...P).txt(0, 0, '100°', 'c', 24, -12).txt(...P, '50°', 'a', P[0] < 0 ? -22 : 22, P[1] < 0 ? 14 : -6).txt(r * cos(40), r * sin(40), '100°', 'b', 22, -8);
    return R`Inscribed angle $= \frac12 \cdot 100^\circ = 50^\circ$, wherever the vertex sits`;
  }, 'Slide the vertex around the circle. As long as it looks at the <b>same arc</b>, the angle never changes, and it is always half of the arc.', 'Move the vertex straight across from the top, to $270^\\circ$.', (s) => s.p === 270),

  chords: V(GEO, [S('t', 0, 170, 60, 10, 'turn a chord')], (g, { t }) => {
    const r = 4.4, P = [1.8, 0.6], hit = (a) => { const b = P[0] * cos(a) + P[1] * sin(a), c = P[0] ** 2 + P[1] ** 2 - r * r, q = Math.sqrt(b * b - c); return [-b + q, -b - q]; };
    g.circle(0, 0, r, 'm'); const out = [[t, 'a'], [100, 'b']].map(([a, c]) => { const [u, v] = hit(a); g.seg(P[0] + u * cos(a), P[1] + u * sin(a), P[0] + v * cos(a), P[1] + v * sin(a), c); return [Math.abs(u), Math.abs(v)]; }); g.pt(...P, 'c', 'P');
    return R`$${n(out[0][0])} \cdot ${n(out[0][1])} = ${n(out[0][0] * out[0][1], 1)}, \quad ${n(out[1][0])} \cdot ${n(out[1][1])} = ${n(out[1][0] * out[1][1], 1)}$`;
  }, 'Spin a chord through $P$. One piece gets longer as the other gets shorter, and their <b>product never changes</b>.', 'Lay the turning chord on top of the orange one.', (s) => s.t === 100),

  'circle-eq': V(STD, [S('h', -4, 4, 2, 1, 'h'), S('k', -3, 3, 1, 1, 'k'), S('r', 1, 4, 3, 1, 'r')], (g, { h, k, r }) => {
    g.circle(h, k, r, 'f a').seg(h, k, h + r * cos(40), k + r * sin(40), 'b').pt(h, k, 'b', `(${h}, ${k})`, 6, 18);
    return R`$${h ? `(x ${sgn(-h)})` : 'x'}^2 + ${k ? `(y ${sgn(-k)})` : 'y'}^2 = ${r * r}$`;
  }, 'Every point on the circle is the same distance $r$ from the center. The equation is the distance formula, squared. Notice the signs flip.', 'Build $(x + 3)^2 + (y - 2)^2 = 4$.', (s) => s.h === -3 && s.k === 2 && s.r === 2),

  'surface-area': V(bare(-1, 17, -1, 10.74), [S('h', 1, 4, 2, 1, 'height'), S('l', 2, 5, 4, 1, 'length'), S('w', 1, 3, 2, 1, 'width')], (g, { l, w, h }) => {
    const x = h + 0.5, y = h + 0.3; g.tape(x, y, l, w, l * w).tape(x, y - h, l, h, l * h, 'f b').tape(x, y + w, l, h, l * h, 'f b').tape(x - h, y, h, w, w * h, 'f c').tape(x + l, y, h, w, w * h, 'f c').tape(x, y + w + h, l, w, l * w);
    return R`$2(${l * w}) + 2(${l * h}) + 2(${w * h}) = ${2 * (l * w + l * h + w * h)}$`;
  }, 'Unfold the box and it lies flat as six rectangles. They come in three matching pairs, one pair per colour. Add all six.', 'Make a cube.', (s) => s.l === s.w && s.w === s.h),

  volume: V(bare(-1, 11, -0.6, 7.23), [S('h', 1, 5, 3, 1, 'layers'), S('l', 2, 6, 4, 1, 'length'), S('w', 1, 3, 3, 1, 'width')], (g, { l, w, h }) => {
    for (let k = 0; k < h; k++) for (let j = w - 1; j >= 0; j--) for (let i = 0; i < l; i++) if (j === 0 || k === h - 1 || i === l - 1) iso(g, 1 + i + j * 0.45, k + j * 0.45, 1, 1, 1, k === 0 ? 'cube b' : 'cube a');
    return R`$V = Bh = \underbrace{${l} \cdot ${w}}_{\text{one layer}} \cdot ${h} = ${l * w * h}$`;
  }, 'The orange layer has $B$ cubes. Stacking $h$ layers multiplies them. The same idea works for any prism or cylinder: base area times height.', 'Build a box with volume $30$.', (s) => s.l * s.w * s.h === 30),

  'cone-sphere': V(bare(0, 15.33, -1, 9), [S('t', 0, 3, 1, 1, 'cones poured')], (g, { t }) => {
    const r = 2.2, h = 6; ell(g, 3.5, 7, r, 0.5, 'a'); g.poly([[3.5 - r, 7], [3.5, 7 - h], [3.5 + r, 7]], t < 3 ? 'f a' : 'a'); const y = 0.7, f = (h * t) / 3; if (t) g.rect(11 - r, y, 2 * r, f, 'f b flat'); ell(g, 11, y, r, 0.5, 'm'); ell(g, 11, y + h, r, 0.5, 'm'); if (t) ell(g, 11, y + f, r, 0.5, 'f b'); g.seg(11 - r, y, 11 - r, y + h, 'm').seg(11 + r, y, 11 + r, y + h, 'm').arrow(6.3, 5, 8.2, 5, 'b');
    return R`$${t}$ cone${t === 1 ? '' : 's'} $= \frac{${t}}{3}$ of the cylinder. $V_{\text{cone}} = \frac13\pi r^2 h$`;
  }, 'Same circle, same height. It takes exactly <b>three</b> cones of water to fill the cylinder. A sphere fills two thirds of the cylinder that just holds it.', 'Fill the cylinder.', (s) => s.t === 3)
};
