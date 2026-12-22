// Geometry: topics added for the full-year course.
import { topicMaker, numQ, fracQ, choiceQ, tupleQ, fr, frp, num, poly, paren, reduce, gcd, sgn, mc, P, radical, radTex, radp } from '../kit.js';

const T = topicMaker('geo');
const piTex = (k) => (k === 1 ? '\\pi' : `${num(k)}\\pi`);
// Answer that is k·π, typed as "12pi" or "12*pi".
function piQ(r, { d, q, k, wrong = [], steps, hint = '' }) {
  return P({ d, q, a: piTex(k), ans: { type: 'num', value: k * Math.PI }, input: `${num(k, 6)}*pi`, steps, hint,
    choices: mc(r, piTex(k), wrong.filter((w) => w > 0 && Math.abs(w - k) > 1e-9).map(piTex), (j) => piTex(k + (j % 2 ? j : -j) * Math.max(1, Math.round(k / 10)))) });
}
const r2 = (x) => Math.round(x * 100) / 100;
const r1 = (x) => Math.round(x * 10) / 10;
const DEG = Math.PI / 180;
const deg = (x) => `${num(x)}^\\circ`;

export default [
  T('segment-add', 'Segment Addition',
    'If $B$ lies on $\\overline{AC}$, then $AB + BC = AC$. Write each piece as an expression, add them, set the sum equal to the whole, and solve.',
    (r, d) => {
      const x = r.i(2, 12), a = r.i(1, 5), b = r.i(-6, 8), c = r.i(1, 5), e = r.i(-6, 8);
      const AB = a * x + b, BC = c * x + e;
      if (AB <= 0 || BC <= 0) return null;
      if (d === 1) return numQ(r, { d, q: `$B$ is between $A$ and $C$. $AB = ${AB - 3 > 0 ? AB : AB + 4}$ and $AC = ${(AB - 3 > 0 ? AB : AB + 4) + BC}$. Find $BC$.`, v: BC, wrong: [BC + 2 * (AB - 3 > 0 ? AB : AB + 4), (AB - 3 > 0 ? AB : AB + 4), BC + 1], hint: 'Part + part = whole.',
        steps: ['$AB + BC = AC$.', `$BC = ${(AB - 3 > 0 ? AB : AB + 4) + BC} - ${AB - 3 > 0 ? AB : AB + 4} = ${BC}$.`] });
      const askSeg = d === 3;
      return numQ(r, { d, q: `$B$ is between $A$ and $C$. $AB = ${poly([a, b])}$, $BC = ${poly([c, e])}$, and $AC = ${AB + BC}$. Find ${askSeg ? '$AB$' : '$x$'}.`, v: askSeg ? AB : x, wrong: askSeg ? [BC, x, AB + 1] : [x + 1, (AB + BC) / (a + c), AB],
        hint: 'Set AB + BC equal to AC.', steps: [`$${poly([a, b])} + ${poly([c, e])} = ${AB + BC}$.`, `$${poly([a + c, b + e])} = ${AB + BC}$, so $x = ${x}$.`, ...(askSeg ? [`$AB = ${a}(${x}) ${sgn(b).trim()} = ${AB}$.`] : [])] });
    }, 'Setting the two parts equal to each other. They add up to the whole; they are not necessarily equal.'),

  T('angle-add', 'Angle Addition & Bisectors',
    'If $D$ is in the interior of $\\angle ABC$, then $m\\angle ABD + m\\angle DBC = m\\angle ABC$. A bisector splits an angle into two equal angles.',
    (r, d) => {
      const x = r.i(3, 15), a = r.i(1, 6), b = r.i(-10, 15);
      const half = a * x + b;
      if (half <= 0 || half >= 90) return null;
      if (d === 1) return numQ(r, { d, q: `$\\overrightarrow{BD}$ bisects $\\angle ABC$ and $m\\angle ABD = ${deg(half)}$. Find $m\\angle ABC$.`, v: 2 * half, wrong: [half, half / 2, 180 - half], hint: 'A bisector makes two equal halves.',
        steps: [`$m\\angle ABC = 2 \\cdot ${half} = ${2 * half}^\\circ$.`] });
      if (d === 2) {
        const c = a + r.nz(-3, 3) * (r.bool() ? 1 : 1), e = half - c * x;
        if (c <= 0 || c === a) return null;
        return numQ(r, { d, q: `$\\overrightarrow{BD}$ bisects $\\angle ABC$. $m\\angle ABD = (${poly([a, b])})^\\circ$ and $m\\angle DBC = (${poly([c, e])})^\\circ$. Find $x$.`, v: x, wrong: [x + 2, (b + e) / (a + c), half], hint: 'Set the two halves equal.',
          steps: [`$${poly([a, b])} = ${poly([c, e])}$.`, `$${a - c}x = ${e - b}$, so $x = ${x}$.`] });
      }
      const p = r.i(1, 4), q = r.i(-5, 20), other = p * x + q, total = half + other;
      if (other <= 0 || total >= 180) return null;
      return numQ(r, { d, q: `$D$ is in the interior of $\\angle ABC$. $m\\angle ABD = (${poly([a, b])})^\\circ$, $m\\angle DBC = (${poly([p, q])})^\\circ$, and $m\\angle ABC = ${deg(total)}$. Find $m\\angle ABD$.`, v: half, wrong: [other, x, total / 2], hint: 'Add the parts and set equal to the whole.',
        steps: [`$${poly([a + p, b + q])} = ${total}$, so $x = ${x}$.`, `$m\\angle ABD = ${a}(${x}) ${sgn(b).trim()} = ${half}^\\circ$.`] });
    }, 'Stopping at $x$ when the question asks for the angle measure.'),

  T('partition', 'Partitioning a Segment',
    'The point that is $\\frac{m}{m+n}$ of the way from $A(x_1, y_1)$ to $B(x_2, y_2)$ (ratio $m : n$) is $\\left(x_1 + \\frac{m}{m+n}(x_2 - x_1),\\ y_1 + \\frac{m}{m+n}(y_2 - y_1)\\right)$.',
    (r, d) => {
      const m = d === 1 ? 1 : r.i(1, 4), n = d === 1 ? 1 : r.i(1, 4), t = m + n;
      const x1 = r.i(-8, 8), y1 = r.i(-8, 8), x2 = x1 + t * r.nz(-3, 3), y2 = y1 + t * r.nz(-3, 3);
      const P0 = [x1 + (m * (x2 - x1)) / t, y1 + (m * (y2 - y1)) / t];
      return tupleQ(r, { d, q: d === 1 ? `Find the midpoint of $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$.` : `Find the point $P$ on $\\overline{AB}$ with $A(${x1}, ${y1})$, $B(${x2}, ${y2})$ such that $AP : PB = ${m} : ${n}$.`,
        v: P0, wrong: [[x1 + (n * (x2 - x1)) / t, y1 + (n * (y2 - y1)) / t], [x1 + (m * (x2 - x1)) / n, y1 + (m * (y2 - y1)) / n], [(x1 + x2) / 2, (y1 + y2) / 2]],
        hint: `Go ${m}/${t} of the way from A to B.`, steps: [`Fraction of the way: $\\frac{${m}}{${t}}$.`, `$x = ${x1} + \\frac{${m}}{${t}}(${x2 - x1}) = ${num(P0[0])}$, $y = ${y1} + \\frac{${m}}{${t}}(${y2 - y1}) = ${num(P0[1])}$.`] });
    }, 'Using $\\frac{m}{n}$ instead of $\\frac{m}{m+n}$. The fraction is part over whole.'),

  T('conditionals', 'Conditional Statements',
    'For "If $p$, then $q$": the converse is "If $q$, then $p$"; the inverse is "If not $p$, then not $q$"; the contrapositive is "If not $q$, then not $p$". A statement and its contrapositive are always both true or both false.',
    (r, d) => {
      const S = [['it is raining', 'the ground is wet', 'it is not raining', 'the ground is not wet'], ['a figure is a square', 'it is a rectangle', 'a figure is not a square', 'it is not a rectangle'],
        ['two angles are vertical', 'they are congruent', 'two angles are not vertical', 'they are not congruent'], ['$x = 3$', '$x^2 = 9$', '$x \\ne 3$', '$x^2 \\ne 9$'], ['a number is even', 'it is divisible by 2', 'a number is not even', 'it is not divisible by 2']];
      const [p, q, np, nq] = r.pick(S);
      const cap = (s) => s[0] === '$' ? s : s[0].toUpperCase() + s.slice(1);
      const forms = { converse: `If ${q}, then ${p}.`, inverse: `If ${np}, then ${nq}.`, contrapositive: `If ${nq}, then ${np}.`, original: `If ${p}, then ${q}.` };
      const ask = d === 1 ? 'converse' : d === 2 ? 'contrapositive' : 'inverse';
      const text = (s) => `\\text{${s.replace(/\$([^$]*)\$/g, '}$1\\text{')}}`;
      return choiceQ(r, { d, q: `Statement: "If ${p}, then ${q}." Which is its ${ask}?`, a: text(forms[ask]), wrong: Object.entries(forms).filter(([k]) => k !== ask).map(([, v]) => text(v)),
        hint: ask === 'converse' ? 'Swap the parts.' : ask === 'inverse' ? 'Negate both parts.' : 'Swap and negate.', steps: [`Hypothesis $p$: ${p}. Conclusion $q$: ${q}.`, `The ${ask} is "${cap(forms[ask])}"`] });
    }, 'Mixing up the inverse (negate) and the contrapositive (swap and negate).'),

  T('vert-algebra', 'Angle Relationships with Algebra',
    'Vertical angles are congruent. A linear pair is supplementary (sums to $180^\\circ$). Complementary angles sum to $90^\\circ$. Write the relationship as an equation and solve.',
    (r, d) => {
      const x = r.i(4, 25), a = r.i(1, 5), b = r.i(-10, 20);
      const A = a * x + b;
      const kind = d === 1 ? 'vert' : d === 2 ? 'lin' : 'comp';
      const target = kind === 'vert' ? A : kind === 'lin' ? 180 - A : 90 - A;
      if (A <= 0 || target <= 0) return null;
      const c = r.i(1, 6), e = target - c * x;
      if (kind === 'vert' && c === a) return null;
      const rel = kind === 'vert' ? 'are vertical angles' : kind === 'lin' ? 'form a linear pair' : 'are complementary';
      return numQ(r, { d, q: `Two angles ${rel}. One measures $(${poly([a, b])})^\\circ$ and the other $(${poly([c, e])})^\\circ$. Find $x$.`, v: x,
        wrong: [kind === 'vert' ? (180 - b - e) / (a + c) : (e - b) / (a - c || 1), x + 3, A], hint: kind === 'vert' ? 'Vertical angles are equal.' : `They add to ${kind === 'lin' ? 180 : 90}°.`,
        steps: [kind === 'vert' ? `$${poly([a, b])} = ${poly([c, e])}$.` : `$${poly([a, b])} + ${poly([c, e])} = ${kind === 'lin' ? 180 : 90}$.`, `$x = ${x}$.`] });
    }, 'Setting a linear pair equal instead of adding to $180^\\circ$.'),

  T('slope-lines', 'Lines in the Coordinate Plane',
    'Two non-vertical lines are parallel when their slopes are equal and perpendicular when their slopes multiply to $-1$. Otherwise they simply intersect.',
    (r, d) => {
      const p = r.nz(-5, 5), q = r.pick([1, 2, 3]), m1 = p / q;
      const kind = r.pick(['par', 'perp', 'neither']);
      const m2 = kind === 'par' ? m1 : kind === 'perp' ? -1 / m1 : m1 + r.pick([1, -1, 2]);
      if (kind === 'neither' && Math.abs(m1 * m2 + 1) < 1e-9) return null;
      const show = (m) => { const [n, dd] = reduce(Math.round(m * 6 * q), 6 * q); return fr(n, dd); };
      let q1, q2;
      if (d === 1) { q1 = `y = ${show(m1)}x ${sgn(r.i(-6, 6)).trim()}`; q2 = `y = ${show(m2)}x ${sgn(r.i(-6, 6) + 7).trim()}`; }
      else {
        // second line through two points
        const x0 = r.i(-4, 4) * q * (kind === 'perp' ? Math.abs(p) : 1), y0 = r.i(-5, 5), dx = q * (kind === 'perp' ? Math.abs(p) : 1);
        const y1 = y0 + m2 * dx;
        q1 = `y = ${show(m1)}x ${sgn(r.i(-6, 6)).trim()}`; q2 = `\\text{the line through } (${x0}, ${y0}) \\text{ and } (${x0 + dx}, ${num(y1)})`;
      }
      const ans = kind === 'par' ? '\\text{parallel}' : kind === 'perp' ? '\\text{perpendicular}' : '\\text{neither}';
      return choiceQ(r, { d, q: `Are $${q1}$ and $${q2}$ parallel, perpendicular, or neither?`, a: ans, wrong: ['\\text{parallel}', '\\text{perpendicular}', '\\text{neither}', '\\text{the same line}'].filter((w) => w !== ans),
        hint: 'Compare the slopes.', steps: [`Slopes: $${show(m1)}$ and $${show(m2)}$.`, kind === 'par' ? 'Equal slopes: parallel.' : kind === 'perp' ? 'Product is $-1$: perpendicular.' : 'Not equal and product is not $-1$: neither.'] });
    }, 'Calling lines perpendicular when the slopes are just opposites. They must be negative reciprocals.'),

  T('isosceles', 'Isosceles & Equilateral Triangles',
    'In an isosceles triangle the base angles (opposite the equal sides) are congruent. If the vertex angle is $v$, each base angle is $\\frac{180 - v}{2}$. An equilateral triangle has three $60^\\circ$ angles.',
    (r, d) => {
      const v = r.i(10, 80) * 2;
      if (d === 1) return numQ(r, { d, q: `An isosceles triangle has vertex angle $${deg(v)}$. Find a base angle.`, v: (180 - v) / 2, wrong: [180 - v, v / 2, 180 - 2 * v], hint: 'The two base angles are equal and share what is left of 180°.',
        steps: [`$180 - ${v} = ${180 - v}$.`, `Each base angle: $${(180 - v) / 2}^\\circ$.`] });
      const base = r.i(20, 80);
      if (d === 2) return numQ(r, { d, q: `An isosceles triangle has a base angle of $${deg(base)}$. Find the vertex angle.`, v: 180 - 2 * base, wrong: [180 - base, base, 90 - base], hint: 'Two base angles plus the vertex angle make 180°.',
        steps: [`$180 - 2(${base}) = ${180 - 2 * base}^\\circ$.`] });
      const x = r.i(2, 12), a = r.i(1, 5), b = r.i(-5, 10), c = a + r.i(1, 3), e = a * x + b - c * x;
      return numQ(r, { d, q: `In $\\triangle ABC$, $\\angle A \\cong \\angle C$. $AB = ${poly([a, b])}$ and $BC = ${poly([c, e])}$. Find $AB$.`, v: a * x + b, wrong: [x, a * x + b + 2, c * x], hint: 'Sides opposite congruent angles are congruent.',
        steps: [`$AB = BC$: $${poly([a, b])} = ${poly([c, e])}$, so $x = ${x}$.`, `$AB = ${a * x + b}$.`] });
    }, 'Assuming the given angle is the vertex angle. Check whether it is a base angle.'),

  T('congruence', 'Triangle Congruence',
    'Triangles are congruent by SSS, SAS, ASA, AAS, or (for right triangles) HL. SSA and AAA do not prove congruence. In SAS and ASA the angle or side must be included between the other two.',
    (r, d) => {
      const cases = [
        ['all three pairs of sides are congruent', 'SSS'], ['two sides and the included angle are congruent', 'SAS'], ['two angles and the included side are congruent', 'ASA'],
        ['two angles and a non-included side are congruent', 'AAS'], ['the hypotenuses and one pair of legs of two right triangles are congruent', 'HL'],
        ['two sides and a non-included angle are congruent', '\\text{not enough information}'], ['all three pairs of angles are congruent', '\\text{not enough information}']
      ];
      const pool = d === 1 ? cases.slice(0, 3) : d === 2 ? cases.slice(0, 5) : cases;
      const [desc, ans] = r.pick(pool);
      const opts = ['SSS', 'SAS', 'ASA', 'AAS', 'HL', '\\text{not enough information}'];
      return choiceQ(r, { d, q: `Two triangles have ${desc}. Which shows they are congruent?`, a: ans === '\\text{not enough information}' ? ans : `\\text{${ans}}`, wrong: r.shuffle(opts.filter((o) => o !== ans)).map((o) => (o.startsWith('\\') ? o : `\\text{${o}}`)),
        hint: 'Is the angle between the two sides?', steps: [ans.startsWith('\\text') ? 'SSA and AAA do not guarantee congruence.' : `This matches ${ans}.`] });
    }, 'Using SSA ("donkey theorem"). It does not prove congruence.'),

  T('cpctc', 'Congruent Parts (CPCTC)',
    'Once triangles are congruent, corresponding parts of congruent triangles are congruent (CPCTC). Match vertices in order: in $\\triangle ABC \\cong \\triangle DEF$, $A \\leftrightarrow D$, $\\overline{BC} \\leftrightarrow \\overline{EF}$, and so on.',
    (r, d) => {
      const x = r.i(2, 12), a = r.i(2, 6), b = r.i(-5, 10), c = r.i(1, a - 1 || 1), e = a * x + b - c * x;
      if (c === a) return null;
      const pairs = [['\\overline{AB}', '\\overline{DE}'], ['\\overline{BC}', '\\overline{EF}'], ['\\overline{AC}', '\\overline{DF}'], ['\\angle B', '\\angle E']];
      if (d === 1) {
        const [p, q] = r.pick(pairs);
        return choiceQ(r, { d, q: `$\\triangle ABC \\cong \\triangle DEF$. Which part corresponds to $${p}$?`, a: q, wrong: pairs.map(([, w]) => w).filter((w) => w !== q).concat(['\\overline{FD}', '\\angle D']),
          hint: 'Match letters in the same positions.', steps: [`Position by position: $A \\to D$, $B \\to E$, $C \\to F$.`, `So $${p} \\leftrightarrow ${q}$.`] });
      }
      const [p, q] = r.pick(pairs.slice(0, 3));
      const v = d === 2 ? x : a * x + b;
      return numQ(r, { d, q: `$\\triangle ABC \\cong \\triangle DEF$, $${p.replace('\\overline', '').replace(/[{}]/g, '')} = ${poly([a, b])}$ and $${q.replace('\\overline', '').replace(/[{}]/g, '')} = ${poly([c, e])}$. Find ${d === 2 ? '$x$' : `$${q.replace('\\overline', '').replace(/[{}]/g, '')}$`}.`, v, wrong: d === 2 ? [x + 1, a * x + b, (e + b) / (a + c)] : [x, v + a, c * x], hint: 'Corresponding sides are equal.',
        steps: [`$${poly([a, b])} = ${poly([c, e])}$.`, `$x = ${x}$.`, ...(d === 3 ? [`Length $= ${a * x + b}$.`] : [])] });
    }, 'Matching parts by position on the page instead of by the order of letters in the congruence statement.'),

  T('tri-ineq', 'Triangle Inequality',
    'Any two sides of a triangle add to more than the third. If two sides are $a$ and $b$, the third side $c$ satisfies $|a - b| < c < a + b$. The largest angle is opposite the longest side.',
    (r, d) => {
      const a = r.i(3, 15), b = r.i(3, 15);
      if (d === 1) {
        const ok = [r.i(3, 9), r.i(3, 9)];
        const c = r.i(Math.abs(ok[0] - ok[1]) + 1, ok[0] + ok[1] - 1);
        const bad = () => { const x = r.i(1, 8), y = r.i(1, 8); return [x, y, x + y + r.i(0, 4)]; };
        const show = (t) => `${t.join(', ')}`;
        return choiceQ(r, { d, q: 'Which side lengths can form a triangle?', a: show(r.shuffle([...ok, c])), wrong: [show(bad()), show(bad()), show(bad()), show(bad())],
          hint: 'The two shorter sides must add to more than the longest.', steps: [`$${[...ok, c].sort((x, y) => x - y).slice(0, 2).join(' + ')} > ${Math.max(...ok, c)}$ ✓.`, 'The other sets fail this test.'] });
      }
      if (d === 2) return numQ(r, { d, q: `Two sides of a triangle are $${a}$ and $${b}$. What is the largest possible whole-number length of the third side?`, v: a + b - 1, wrong: [a + b, Math.abs(a - b) + 1, Math.max(a, b)], hint: 'c < a + b.',
        steps: [`$c < ${a} + ${b} = ${a + b}$.`, `Largest whole number: $${a + b - 1}$.`] });
      return numQ(r, { d, q: `Two sides of a triangle are $${a}$ and $${b}$. How many whole-number lengths are possible for the third side?`, v: a + b - Math.abs(a - b) - 1, wrong: [a + b - Math.abs(a - b) + 1, a + b - 1, a + b - Math.abs(a - b)],
        hint: 'Count the integers strictly between |a − b| and a + b.', steps: [`$${Math.abs(a - b)} < c < ${a + b}$.`, `Whole numbers $${Math.abs(a - b) + 1}$ through $${a + b - 1}$: $${a + b - Math.abs(a - b) - 1}$ values.`] });
    }, 'Allowing $c = a + b$. That makes a flat line, not a triangle: use strict inequality.'),

  T('midsegment', 'Triangle Midsegments',
    'A midsegment joins the midpoints of two sides of a triangle. It is parallel to the third side and exactly half as long.',
    (r, d) => {
      const x = r.i(2, 10), a = r.i(1, 4), b = r.i(0, 8);
      if (d === 1) { const side = 2 * r.i(3, 20); return numQ(r, { d, q: `$\\overline{DE}$ is a midsegment of $\\triangle ABC$, parallel to $\\overline{BC}$, and $BC = ${side}$. Find $DE$.`, v: side / 2, wrong: [side * 2, side, side - 2], hint: 'Midsegment = half the third side.', steps: [`$DE = \\frac12(${side}) = ${side / 2}$.`] }); }
      const mid = a * x + b, c = r.i(1, 2 * a - 1 || 1), e = 2 * mid - c * x;
      if (2 * a === c) return null;
      return numQ(r, { d, q: `$\\overline{DE}$ is a midsegment parallel to $\\overline{BC}$. $DE = ${poly([a, b])}$ and $BC = ${poly([c, e])}$. Find ${d === 2 ? '$x$' : '$BC$'}.`, v: d === 2 ? x : 2 * mid, wrong: d === 2 ? [x + 1, (e - b) / (a - c) || x + 2, mid] : [mid, x, 2 * mid + 2], hint: 'BC = 2 · DE.',
        steps: [`$2(${poly([a, b])}) = ${poly([c, e])}$.`, `$${poly([2 * a - c, 2 * b - e])} = 0$, so $x = ${x}$.`, ...(d === 3 ? [`$BC = ${2 * mid}$.`] : [])] });
    }, 'Setting the midsegment equal to the third side. It is half as long.'),

  T('bisector-thm', 'Triangle Proportionality',
    'A line parallel to one side of a triangle divides the other two sides proportionally (side splitter): $\\frac{AD}{DB} = \\frac{AE}{EC}$. An angle bisector divides the opposite side in the ratio of the adjacent sides.',
    (r, d) => {
      const k = r.i(2, 5), AD = r.i(2, 9), DB = r.i(2, 9), AE = AD * k, EC = DB * k;
      if (d < 3) {
        return numQ(r, { d, q: `In $\\triangle ABC$, $\\overline{DE} \\parallel \\overline{BC}$ with $D$ on $\\overline{AB}$ and $E$ on $\\overline{AC}$. $AD = ${AD}$, $DB = ${DB}$, $AE = ${AE}$. Find $EC$.`, v: EC, wrong: [AD * AE / DB, AE - AD + DB, EC + k], hint: 'AD/DB = AE/EC.',
          steps: [`$\\frac{${AD}}{${DB}} = \\frac{${AE}}{EC}$.`, `$EC = \\frac{${DB} \\cdot ${AE}}{${AD}} = ${EC}$.`] });
      }
      const AB = r.i(4, 15), AC = r.i(4, 15), BC = r.i(Math.abs(AB - AC) + 1, AB + AC - 1);
      const BD = (BC * AB) / (AB + AC);
      return numQ(r, { d, q: `In $\\triangle ABC$, $\\overrightarrow{AD}$ bisects $\\angle A$ with $D$ on $\\overline{BC}$. $AB = ${AB}$, $AC = ${AC}$, $BC = ${BC}$. Find $BD$. (Round to the nearest hundredth if needed.)`, v: r2(BD), wrong: [r2(BC * AC / (AB + AC)), r2(BC / 2), r2(AB * BC / AC)], hint: 'BD/DC = AB/AC.',
        steps: [`$\\frac{BD}{DC} = \\frac{${AB}}{${AC}}$, so $BD = ${BC} \\cdot \\frac{${AB}}{${AB + AC}}$.`, `$BD \\approx ${num(r2(BD))}$.`] });
    }, 'Setting up $\\frac{AD}{AB} = \\frac{AE}{EC}$, which mixes a whole side with a part.'),

  T('centroid', 'Medians & the Centroid',
    'The three medians of a triangle meet at the centroid, which is $\\frac23$ of the way from each vertex to the opposite midpoint. Its coordinates are the averages of the vertices: $\\left(\\frac{x_1+x_2+x_3}{3}, \\frac{y_1+y_2+y_3}{3}\\right)$.',
    (r, d) => {
      if (d === 3) {
        const xs = [r.i(-8, 8), r.i(-8, 8)], ys = [r.i(-8, 8), r.i(-8, 8)];
        const gx = r.i(-5, 5), gy = r.i(-5, 5);
        xs.push(3 * gx - xs[0] - xs[1]); ys.push(3 * gy - ys[0] - ys[1]);
        return tupleQ(r, { d, q: `Find the centroid of the triangle with vertices $(${xs[0]}, ${ys[0]})$, $(${xs[1]}, ${ys[1]})$, $(${xs[2]}, ${ys[2]})$.`, v: [gx, gy], wrong: [[gy, gx], [(xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2], [3 * gx, 3 * gy]],
          hint: 'Average the x’s and the y’s.', steps: [`$x = \\frac{${xs.join(' + ')}}{3} = ${gx}$.`, `$y = \\frac{${ys.join(' + ')}}{3} = ${gy}$.`] });
      }
      const m = 3 * r.i(2, 12);
      const askWhole = d === 2;
      return numQ(r, { d, q: askWhole ? `$G$ is the centroid of $\\triangle ABC$ and $AG = ${(2 * m) / 3}$. Find the length of the median from $A$.` : `$G$ is the centroid of $\\triangle ABC$, and the median from $A$ has length $${m}$. Find $AG$.`,
        v: askWhole ? m : (2 * m) / 3, wrong: askWhole ? [(4 * m) / 3 / 2 * 2, m / 3, (2 * m) / 3] : [m / 3, m / 2, m], hint: 'AG is 2/3 of the median.',
        steps: askWhole ? [`$AG = \\frac23 \\cdot \\text{median}$.`, `Median $= \\frac32 \\cdot ${(2 * m) / 3} = ${m}$.`] : [`$AG = \\frac23 \\cdot ${m} = ${(2 * m) / 3}$.`] });
    }, 'Using $\\frac12$ instead of $\\frac23$. The centroid is not the midpoint of the median.'),

  T('rotations', 'Rotations',
    'About the origin: $90^\\circ$ counterclockwise sends $(x, y) \\to (-y, x)$; $180^\\circ$ sends $(x, y) \\to (-x, -y)$; $270^\\circ$ counterclockwise (or $90^\\circ$ clockwise) sends $(x, y) \\to (y, -x)$.',
    (r, d) => {
      const x = r.nz(-8, 8), y = r.nz(-8, 8);
      if (Math.abs(x) === Math.abs(y)) return null;
      const opts = d === 1 ? [180] : d === 2 ? [90, 180] : [90, 270];
      const a = r.pick(opts);
      const img = a === 90 ? [-y, x] : a === 180 ? [-x, -y] : [y, -x];
      const name = a === 270 ? '$90^\\circ$ clockwise' : `$${a}^\\circ$ counterclockwise`;
      return tupleQ(r, { d, q: `Rotate $(${x}, ${y})$ ${name} about the origin.`, v: img, wrong: [[y, -x], [-y, x], [-x, -y], [x, -y], [-x, y]].filter((w) => w[0] !== img[0] || w[1] !== img[1]),
        hint: a === 180 ? 'Negate both coordinates.' : 'Swap the coordinates, then fix the signs.', steps: [a === 90 ? '$(x, y) \\to (-y, x)$.' : a === 180 ? '$(x, y) \\to (-x, -y)$.' : '$(x, y) \\to (y, -x)$.', `$(${img[0]}, ${img[1]})$.`] });
    }, 'Mixing up clockwise and counterclockwise. Positive angles in math are counterclockwise.'),

  T('reflect', 'Reflections',
    'Across the $x$-axis: $(x, y) \\to (x, -y)$. Across the $y$-axis: $(x, y) \\to (-x, y)$. Across $y = x$: $(x, y) \\to (y, x)$. Across a vertical line $x = k$: $(x, y) \\to (2k - x, y)$.',
    (r, d) => {
      const x = r.nz(-8, 8), y = r.nz(-8, 8);
      if (Math.abs(x) === Math.abs(y)) return null;
      const k = r.nz(-4, 4);
      const L = d === 1 ? r.pick(['x', 'y']) : d === 2 ? r.pick(['yx', 'ynx']) : r.pick(['vk', 'hk']);
      const img = { x: [x, -y], y: [-x, y], yx: [y, x], ynx: [-y, -x], vk: [2 * k - x, y], hk: [x, 2 * k - y] }[L];
      const name = { x: 'the $x$-axis', y: 'the $y$-axis', yx: 'the line $y = x$', ynx: 'the line $y = -x$', vk: `the line $x = ${k}$`, hk: `the line $y = ${k}$` }[L];
      return tupleQ(r, { d, q: `Reflect $(${x}, ${y})$ across ${name}.`, v: img, wrong: [[x, -y], [-x, y], [y, x], [-y, -x], [-x, -y]].filter((w) => w[0] !== img[0] || w[1] !== img[1]),
        hint: 'The image is the same distance from the line on the other side.', steps: [`Rule for ${name}.`, `Image: $(${img[0]}, ${img[1]})$.`] });
    }, 'Reflecting across the $x$-axis by changing $x$. The $x$-axis flips the $y$-coordinate.'),

  T('dilations', 'Dilations',
    'A dilation centered at the origin with scale factor $k$ sends $(x, y) \\to (kx, ky)$. If $k > 1$ it enlarges; if $0 < k < 1$ it shrinks. Lengths multiply by $k$; angles stay the same.',
    (r, d) => {
      const k = d === 1 ? r.i(2, 4) : r.pick([0.5, 1.5, 2, 3, 0.25]);
      const x = r.nz(-8, 8) * 4, y = r.nz(-8, 8) * 4;
      if (d < 3) return tupleQ(r, { d, q: `Dilate $(${x}, ${y})$ by scale factor $${num(k)}$ centered at the origin.`, v: [k * x, k * y], wrong: [[x + k, y + k], [x / k, y / k], [k * x, y]],
        hint: 'Multiply both coordinates by k.', steps: [`$(${num(k)} \\cdot ${paren(x)}, ${num(k)} \\cdot ${paren(y)}) = (${num(k * x)}, ${num(k * y)})$.`] });
      const L = r.i(3, 15) * 4;
      return numQ(r, { d, q: `A segment of length $${L}$ is dilated with scale factor $${num(k)}$. How long is its image?`, v: k * L, wrong: [L + k, L / k, k * k * L], hint: 'Lengths multiply by k.', steps: [`$${num(k)} \\cdot ${L} = ${num(k * L)}$.`] });
    }, 'Adding the scale factor instead of multiplying.'),

  T('sim-proportion', 'Similar Figures & Scale',
    'Similar figures have proportional sides. Write a proportion matching corresponding sides, e.g. $\\frac{AB}{DE} = \\frac{BC}{EF}$, and solve. The scale factor is the ratio of corresponding lengths.',
    (r, d) => {
      const k = r.pick([2, 3, 4, 1.5, 2.5]), a = r.i(2, 12) * 2, b = r.i(2, 12) * 2;
      if (d === 1) return numQ(r, { d, q: `Two similar rectangles have widths $${a}$ and $${num(a * k)}$. The smaller is $${b}$ long. How long is the larger?`, v: b * k, wrong: [b + a * k - a, b / k, a * k], hint: 'Find the scale factor first.',
        steps: [`Scale factor $= \\frac{${num(a * k)}}{${a}} = ${num(k)}$.`, `Length $= ${b} \\cdot ${num(k)} = ${num(b * k)}$.`] });
      const h = r.i(4, 9), sh = r.i(2, 9) / 2, tree = r.i(6, 30) / 2 * 2;
      const treeH = (h * tree) / sh;
      if (!Number.isInteger(treeH * 4)) return null;
      return numQ(r, { d, q: `A $${h}$-foot pole casts a $${num(sh)}$-foot shadow. At the same time a tree casts a $${num(tree)}$-foot shadow. How tall is the tree?`, v: treeH, wrong: [(sh * tree) / h, tree + h - sh, h * tree], hint: 'Height / shadow is the same for both.',
        steps: [`$\\frac{${h}}{${num(sh)}} = \\frac{t}{${num(tree)}}$.`, `$t = ${num(treeH)}$ feet.`] });
    }, 'Matching non-corresponding sides in the proportion.'),

  T('sim-area', 'Area & Volume of Similar Figures',
    'If similar figures have scale factor $k$ (ratio of lengths), the ratio of their areas is $k^2$ and the ratio of their volumes is $k^3$.',
    (r, d) => {
      const a = r.i(1, 5), b = r.i(2, 6);
      if (a === b) return null;
      const A1 = r.i(2, 12) * a * a;
      if (d === 1) return fracQ(r, { d, q: `Two similar triangles have corresponding sides $${a}$ and $${b}$. What is the ratio of their areas (small : large) as a fraction?`, n: a * a, den: b * b, wrong: [[a, b], [a ** 3, b ** 3], [2 * a, 2 * b + 1]], hint: 'Square the scale factor.',
        steps: [`Scale factor $\\frac{${a}}{${b}}$.`, `Areas: $\\left(\\frac{${a}}{${b}}\\right)^2 = ${fr(a * a, b * b)}$.`] });
      if (d === 2) return numQ(r, { d, q: `Two similar polygons have sides in ratio $${a} : ${b}$. The smaller has area $${A1}$. Find the area of the larger.`, v: (A1 * b * b) / (a * a), wrong: [(A1 * b) / a, (A1 * b ** 3) / a ** 3, A1 + b - a], hint: 'Multiply by k².',
        steps: [`$k^2 = \\frac{${b * b}}{${a * a}}$.`, `$${A1} \\cdot ${fr(b * b, a * a)} = ${num((A1 * b * b) / (a * a))}$.`] });
      const V1 = r.i(1, 6) * a ** 3;
      return numQ(r, { d, q: `Two similar solids have heights $${a}$ and $${b}$. The smaller has volume $${V1}$. Find the volume of the larger.`, v: (V1 * b ** 3) / a ** 3, wrong: [(V1 * b * b) / (a * a), (V1 * b) / a, V1 * b ** 3], hint: 'Volumes scale by k³.',
        steps: [`$k^3 = \\frac{${b ** 3}}{${a ** 3}}$.`, `$${V1} \\cdot ${fr(b ** 3, a ** 3)} = ${num((V1 * b ** 3) / a ** 3)}$.`] });
    }, 'Using the scale factor itself for area. Areas scale by $k^2$.'),

  T('geomean', 'Geometric Mean in Right Triangles',
    'The altitude to the hypotenuse of a right triangle is the geometric mean of the two segments it creates: $h = \\sqrt{pq}$. Each leg is the geometric mean of the hypotenuse and the adjacent segment: $a = \\sqrt{c \\cdot p}$.',
    (r, d) => {
      const s = r.i(1, 6), p = s * s * r.pick([1, 4]), q = r.pick([1, 4, 9]) * r.pick([1, 4]);
      const hh = Math.sqrt(p * q);
      if (!Number.isInteger(hh)) return null;
      if (d < 3) return numQ(r, { d, q: `The altitude to the hypotenuse of a right triangle splits the hypotenuse into segments $${p}$ and $${q}$. Find the altitude.`, v: hh, wrong: [(p + q) / 2, p * q, Math.abs(p - q) || hh + 1], hint: 'h = √(pq).',
        steps: [`$h = \\sqrt{${p} \\cdot ${q}} = \\sqrt{${p * q}} = ${hh}$.`] });
      const c = p + q, leg = Math.sqrt(c * p);
      const [k, m] = radical(c * p);
      return P({ d, q: `The altitude to the hypotenuse splits it into segments $${p}$ and $${q}$. Find the leg adjacent to the segment of length $${p}$.`, a: radTex(k, m), ans: { type: 'num', value: leg }, input: radp(k, m),
        choices: mc(r, radTex(k, m), [radTex(...radical(c * q)), radTex(...radical(p * q)), String(c)], (j) => radTex(k + j, m)), hint: 'leg = √(hypotenuse · adjacent segment).',
        steps: [`Hypotenuse $= ${p} + ${q} = ${c}$.`, `Leg $= \\sqrt{${c} \\cdot ${p}} = ${radTex(k, m)}$.`] });
    }, 'Adding the segments instead of multiplying them under the root.'),

  T('converse-pyth', 'Classifying Triangles by Sides',
    'For a triangle with longest side $c$: if $a^2 + b^2 = c^2$ it is right; if $a^2 + b^2 > c^2$ it is acute; if $a^2 + b^2 < c^2$ it is obtuse.',
    (r, d) => {
      const trip = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]]);
      const kind = d === 1 ? 'right' : r.pick(['right', 'acute', 'obtuse']);
      let [a, b, c] = trip;
      if (kind === 'acute') c -= 1; if (kind === 'obtuse') c += 1;
      if (a + b <= c) return null;
      const s = a * a + b * b, t = c * c;
      const ans = `\\text{${kind}}`;
      return choiceQ(r, { d, q: `A triangle has sides $${a}$, $${b}$, and $${c}$. Is it acute, right, or obtuse?`, a: ans, wrong: ['\\text{acute}', '\\text{right}', '\\text{obtuse}', '\\text{not a triangle}'].filter((w) => w !== ans),
        hint: 'Compare a² + b² with c².', steps: [`$${a}^2 + ${b}^2 = ${s}$ and $${c}^2 = ${t}$.`, s === t ? 'Equal: right.' : s > t ? `$${s} > ${t}$: acute.` : `$${s} < ${t}$: obtuse.`] });
    }, 'Comparing with a side that is not the longest. $c$ must be the longest side.'),

  T('solve-right', 'Solving Right Triangles',
    'Use inverse trig to find an angle from two sides: $\\theta = \\tan^{-1}\\frac{\\text{opp}}{\\text{adj}}$, $\\sin^{-1}\\frac{\\text{opp}}{\\text{hyp}}$, or $\\cos^{-1}\\frac{\\text{adj}}{\\text{hyp}}$. Use trig ratios to find a side from an angle and a side.',
    (r, d) => {
      const opp = r.i(3, 20), adj = r.i(3, 20), hyp = Math.sqrt(opp * opp + adj * adj);
      if (d === 1) {
        const v = r1(Math.atan(opp / adj) / DEG);
        return numQ(r, { d, q: `In a right triangle the legs are $${opp}$ (opposite $\\theta$) and $${adj}$ (adjacent). Find $\\theta$ to the nearest tenth of a degree.`, v, wrong: [r1(90 - v), r1(Math.atan(adj / opp) / DEG + 3), r1((opp / adj) * 45)], hint: 'θ = tan⁻¹(opp/adj).',
          steps: [`$\\theta = \\tan^{-1}\\left(\\frac{${opp}}{${adj}}\\right) \\approx ${num(v)}^\\circ$.`] });
      }
      const ang = r.i(15, 75), side = r.i(5, 30);
      if (d === 2) {
        const v = r2(side * Math.tan(ang * DEG));
        return numQ(r, { d, q: `In right $\\triangle ABC$, $\\angle C = 90^\\circ$, $\\angle A = ${deg(ang)}$ and $AC = ${side}$. Find $BC$ to the nearest hundredth.`, v, wrong: [r2(side * Math.sin(ang * DEG)), r2(side / Math.tan(ang * DEG)), r2(side * Math.cos(ang * DEG))], hint: 'BC is opposite A; AC is adjacent.',
          steps: [`$\\tan ${ang}^\\circ = \\frac{BC}{${side}}$.`, `$BC = ${side}\\tan ${ang}^\\circ \\approx ${num(v)}$.`] });
      }
      const v = r2(side / Math.sin(ang * DEG));
      return numQ(r, { d, q: `In right $\\triangle ABC$, $\\angle C = 90^\\circ$, $\\angle A = ${deg(ang)}$ and $BC = ${side}$. Find the hypotenuse $AB$ to the nearest hundredth.`, v, wrong: [r2(side * Math.sin(ang * DEG)), r2(side / Math.cos(ang * DEG)), r2(side / Math.tan(ang * DEG))], hint: 'BC is opposite A: use sine.',
        steps: [`$\\sin ${ang}^\\circ = \\frac{${side}}{AB}$.`, `$AB = \\frac{${side}}{\\sin ${ang}^\\circ} \\approx ${num(v)}$.`] });
    }, 'Using degree values in radian mode on a calculator (or vice versa).'),

  T('elevation', 'Angles of Elevation & Depression',
    'An angle of elevation is measured up from the horizontal; an angle of depression is measured down from the horizontal. They form right triangles with the horizontal distance and the height, so use $\\tan\\theta = \\frac{\\text{height}}{\\text{distance}}$.',
    (r, d) => {
      const ang = r.i(10, 70), dist = r.i(20, 300);
      if (d < 3) {
        const v = r2(dist * Math.tan(ang * DEG));
        return numQ(r, { d, q: `From $${dist}$ m away, the angle of elevation to the top of a tower is $${deg(ang)}$. How tall is the tower? (Nearest hundredth of a meter.)`, v, wrong: [r2(dist * Math.sin(ang * DEG)), r2(dist / Math.tan(ang * DEG)), r2(dist * Math.cos(ang * DEG))], hint: 'tan θ = height / distance.',
          steps: [`$h = ${dist}\\tan ${ang}^\\circ \\approx ${num(v)}$ m.`] });
      }
      const h = r.i(20, 200), v = r2(h / Math.tan(ang * DEG));
      return numQ(r, { d, q: `From a $${h}$ m cliff, the angle of depression to a boat is $${deg(ang)}$. How far is the boat from the base of the cliff? (Nearest hundredth.)`, v, wrong: [r2(h * Math.tan(ang * DEG)), r2(h / Math.sin(ang * DEG)), r2(h * Math.cos(ang * DEG))], hint: 'The angle of depression equals the angle of elevation from the boat.',
        steps: [`$\\tan ${ang}^\\circ = \\frac{${h}}{x}$.`, `$x = \\frac{${h}}{\\tan ${ang}^\\circ} \\approx ${num(v)}$ m.`] });
    }, 'Putting the angle of depression at the bottom of the triangle. It is measured from the horizontal at the top.'),

  T('quads', 'Properties of Quadrilaterals',
    'Parallelogram: opposite sides and opposite angles are congruent, consecutive angles are supplementary, and the diagonals bisect each other. Rectangles have congruent diagonals; rhombi have perpendicular diagonals.',
    (r, d) => {
      const x = r.i(3, 20), a = r.i(1, 6), b = r.i(-10, 30);
      const A = a * x + b;
      if (A <= 10 || A >= 170) return null;
      if (d === 1) return numQ(r, { d, q: `In parallelogram $ABCD$, $m\\angle A = ${deg(A)}$. Find $m\\angle B$.`, v: 180 - A, wrong: [A, 360 - A, 90 - A > 0 ? 90 - A : A / 2], hint: 'Consecutive angles are supplementary.', steps: [`$m\\angle B = 180 - ${A} = ${180 - A}^\\circ$.`] });
      if (d === 2) {
        const c = r.i(1, 6), e = 180 - A - c * x;
        return numQ(r, { d, q: `In parallelogram $ABCD$, $m\\angle A = (${poly([a, b])})^\\circ$ and $m\\angle B = (${poly([c, e])})^\\circ$. Find $x$.`, v: x, wrong: [x + 2, (e - b) / (a - c || 1), A], hint: 'Consecutive angles add to 180°.',
          steps: [`$${poly([a, b])} + ${poly([c, e])} = 180$.`, `$${poly([a + c, b + e])} = 180$, so $x = ${x}$.`] });
      }
      const c = a + r.i(1, 3), e = a * x + b - c * x, half = a * x + b;
      return numQ(r, { d, q: `The diagonals of parallelogram $ABCD$ meet at $E$. $AE = ${poly([a, b])}$ and $EC = ${poly([c, e])}$. Find $AC$.`, v: 2 * half, wrong: [half, x, 2 * half + 2], hint: 'Diagonals bisect each other, so AE = EC.',
        steps: [`$${poly([a, b])} = ${poly([c, e])}$, so $x = ${x}$.`, `$AE = ${half}$, so $AC = ${2 * half}$.`] });
    }, 'Assuming opposite angles are supplementary. Consecutive angles are; opposite angles are equal.'),

  T('coord-area', 'Perimeter & Area on the Coordinate Plane',
    'Split a figure on the grid into rectangles and right triangles, or use the shoelace formula: $A = \\frac12|x_1y_2 + x_2y_3 + \\dots - (y_1x_2 + y_2x_3 + \\dots)|$. Find side lengths with the distance formula.',
    (r, d) => {
      if (d === 1) {
        const x1 = r.i(-6, 2), y1 = r.i(-6, 2), w = r.i(2, 9), h = r.i(2, 9);
        return numQ(r, { d, q: `A rectangle has vertices $(${x1}, ${y1})$, $(${x1 + w}, ${y1})$, $(${x1 + w}, ${y1 + h})$, $(${x1}, ${y1 + h})$. Find its area.`, v: w * h, wrong: [2 * (w + h), w + h, w * h / 2], hint: 'Width × height.', steps: [`Width $${w}$, height $${h}$.`, `Area $= ${w * h}$.`] });
      }
      const pts = [[r.i(-6, 0), r.i(-6, 0)], [r.i(1, 7), r.i(-6, 0)], [r.i(1, 7), r.i(1, 7)]];
      if (d === 3) pts.push([r.i(-6, 0), r.i(1, 7)]);
      let s = 0;
      for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, e] = pts[(i + 1) % pts.length]; s += a * e - b * c; }
      const A = Math.abs(s) / 2;
      if (A === 0) return null;
      return numQ(r, { d, q: `Find the area of the polygon with vertices ${pts.map(([a, b]) => `$(${a}, ${b})$`).join(', ')}.`, v: A, wrong: [Math.abs(s), A + 2, A / 2], hint: 'Use the shoelace formula or split into simple shapes.',
        steps: [`Shoelace sum: $${s}$.`, `$A = \\frac12|${s}| = ${num(A)}$.`] });
    }, 'Forgetting the $\\frac12$ (or the absolute value) in the shoelace formula.'),

  T('inscribed', 'Inscribed Angles',
    'An inscribed angle is half its intercepted arc: $m\\angle = \\frac12 m\\overset{\\frown}{AB}$. Inscribed angles that intercept the same arc are congruent, and an angle inscribed in a semicircle is $90^\\circ$. Opposite angles of an inscribed quadrilateral are supplementary.',
    (r, d) => {
      const arc = 2 * r.i(15, 85);
      if (d === 1) return numQ(r, { d, q: `An inscribed angle intercepts an arc of $${deg(arc)}$. Find the angle.`, v: arc / 2, wrong: [arc, 2 * arc, 180 - arc / 2], hint: 'Half the arc.', steps: [`$\\frac12 \\cdot ${arc} = ${arc / 2}^\\circ$.`] });
      if (d === 2) { const ang = r.i(20, 85); return numQ(r, { d, q: `An inscribed angle measures $${deg(ang)}$. Find the measure of its intercepted arc.`, v: 2 * ang, wrong: [ang, ang / 2, 180 - ang], hint: 'The arc is twice the angle.', steps: [`$2 \\cdot ${ang} = ${2 * ang}^\\circ$.`] }); }
      const A = r.i(50, 130);
      return numQ(r, { d, q: `Quadrilateral $ABCD$ is inscribed in a circle and $m\\angle A = ${deg(A)}$. Find $m\\angle C$.`, v: 180 - A, wrong: [A, 360 - A, A / 2], hint: 'Opposite angles of an inscribed quadrilateral are supplementary.', steps: [`$m\\angle C = 180 - ${A} = ${180 - A}^\\circ$.`] });
    }, 'Using the full arc measure. The inscribed angle is half the arc (a central angle equals the arc).'),

  T('chords', 'Chords, Secants & Tangents',
    'Intersecting chords: $ab = cd$ (products of the pieces). Two secants from an outside point: $(\\text{outside})(\\text{whole}) = (\\text{outside})(\\text{whole})$. A tangent meets a radius at $90^\\circ$, and tangent$^2$ = outside $\\times$ whole for a secant.',
    (r, d) => {
      if (d === 1) {
        const a = r.i(2, 9), b = r.i(2, 9), c = r.pick([1, 2, 3, 4, 6].filter((v) => (a * b) % v === 0));
        return numQ(r, { d, q: `Two chords intersect inside a circle. One is split into $${a}$ and $${b}$; the other into $${c}$ and $x$. Find $x$.`, v: (a * b) / c, wrong: [a + b - c, (a * c) / b, a * b * c], hint: 'Products of the pieces are equal.', steps: [`$${a} \\cdot ${b} = ${c}x$.`, `$x = ${num((a * b) / c)}$.`] });
      }
      if (d === 2) {
        const t = r.i(4, 12), divs = [];
        for (let k = 2; k < t; k++) if ((t * t) % k === 0) divs.push(k);
        if (!divs.length) return null;
        const out = r.pick(divs), whole = (t * t) / out, inside = whole - out, t2 = t * t;
        return numQ(r, { d, q: `From an external point, a tangent segment has length $x$ and a secant has an external part $${out}$ and internal part $${inside}$. Find $x$.`, v: t, wrong: [Math.sqrt(out * inside) % 1 ? out + 1 : Math.sqrt(out * inside), whole, t + 1], hint: 'tangent² = outside · whole.',
          steps: [`$x^2 = ${out}(${whole}) = ${t2}$.`, `$x = ${t}$.`] });
      }
      const rad = r.i(3, 12), t = r.i(4, 16), dist = Math.sqrt(rad * rad + t * t);
      const v = r2(dist);
      return numQ(r, { d, q: `A tangent from point $P$ touches a circle of radius $${rad}$ at $T$, and $PT = ${t}$. Find the distance from $P$ to the center (nearest hundredth).`, v, wrong: [r2(Math.abs(t - rad)), r2(t + rad), r2(Math.sqrt(Math.abs(t * t - rad * rad)))], hint: 'The radius is perpendicular to the tangent.',
        steps: [`Right angle at $T$: $PO^2 = ${rad}^2 + ${t}^2 = ${rad * rad + t * t}$.`, `$PO \\approx ${num(v)}$.`] });
    }, 'For secants, multiplying the outside piece by the inside piece. Use outside $\\times$ whole.'),

  T('circle-eq', 'Equations of Circles',
    'A circle with center $(h, k)$ and radius $r$ is $(x - h)^2 + (y - k)^2 = r^2$. To read the center, flip the signs inside the parentheses; the radius is the square root of the right side. Complete the square if the equation is expanded.',
    (r, d) => {
      const h = r.i(-8, 8), k = r.i(-8, 8), rad = r.i(1, 9);
      const eq = `(x ${sgn(-h).trim()})^2 + (y ${sgn(-k).trim()})^2 = ${rad * rad}`.replace('(x + 0)', 'x').replace('(y + 0)', 'y');
      if (d === 1) return numQ(r, { d, q: `Find the radius of $${eq}$.`, v: rad, wrong: [rad * rad, rad * 2, Math.abs(h) + Math.abs(k) || rad + 1], hint: 'r² is on the right side.', steps: [`$r^2 = ${rad * rad}$, so $r = ${rad}$.`] });
      if (d === 2) return tupleQ(r, { d, q: `Find the center of $${eq}$.`, v: [h, k], wrong: [[-h, -k], [k, h], [h, -k]], hint: 'Flip the signs inside the parentheses.', steps: [`Center $(${h}, ${k})$.`] });
      const D = -2 * h, E = -2 * k, F = h * h + k * k - rad * rad;
      return numQ(r, { d, q: `Find the radius of the circle $x^2 + y^2 ${sgn(D).trim()}x ${sgn(E).trim()}y ${sgn(F).trim()} = 0$.`.replace(/ \+ 0[xy]/g, '').replace(/ \+ 0 =/, ' ='), v: rad, wrong: [rad * rad, Math.abs(F) || rad + 2, rad + 1], hint: 'Complete the square in x and in y.',
        steps: [`Group: $(x^2 ${sgn(D).trim()}x) + (y^2 ${sgn(E).trim()}y) = ${-F}$.`, `Complete the squares: $(x ${sgn(-h).trim()})^2 + (y ${sgn(-k).trim()})^2 = ${-F} + ${h * h} + ${k * k} = ${rad * rad}$.`, `$r = ${rad}$.`] });
    }, 'Reading $(x - 3)^2$ as center $x = -3$. The center is $x = 3$.'),

  T('surface-area', 'Surface Area',
    'Surface area adds the areas of every face. Rectangular prism: $2(lw + lh + wh)$. Cylinder: $2\\pi r^2 + 2\\pi rh$. Cone: $\\pi r^2 + \\pi r\\ell$ ($\\ell$ = slant height). Sphere: $4\\pi r^2$.',
    (r, d) => {
      if (d === 1) { const l = r.i(2, 12), w = r.i(2, 12), h = r.i(2, 12); return numQ(r, { d, q: `Find the surface area of a rectangular prism $${l} \\times ${w} \\times ${h}$.`, v: 2 * (l * w + l * h + w * h), wrong: [l * w * h, l * w + l * h + w * h, 2 * l * w + l * h], hint: 'Three pairs of faces.',
        steps: [`$2(${l * w} + ${l * h} + ${w * h}) = ${2 * (l * w + l * h + w * h)}$.`] }); }
      const rad = r.i(1, 9), h = r.i(2, 15);
      if (d === 2) return piQ(r, { d, q: `Find the surface area of a cylinder with radius $${rad}$ and height $${h}$, in terms of $\\pi$.`, k: 2 * rad * rad + 2 * rad * h, wrong: [rad * rad * h, 2 * rad * h, rad * rad + 2 * rad * h], hint: 'Two circles plus the side.',
        steps: [`$2\\pi(${rad})^2 + 2\\pi(${rad})(${h}) = ${piTex(2 * rad * rad + 2 * rad * h)}$.`] });
      return piQ(r, { d, q: `Find the surface area of a sphere with radius $${rad}$, in terms of $\\pi$.`, k: 4 * rad * rad, wrong: [(4 / 3) * rad ** 3, 2 * rad * rad, rad * rad], hint: 'SA = 4πr².', steps: [`$4\\pi(${rad})^2 = ${piTex(4 * rad * rad)}$.`] });
    }, 'Confusing surface area (square units) with volume (cubic units).'),

  T('cone-sphere', 'Pyramids, Cones & Spheres',
    'Pyramids and cones hold one third of the matching prism or cylinder: $V = \\frac13 Bh$, so a cone is $\\frac13\\pi r^2 h$. A sphere is $V = \\frac43\\pi r^3$.',
    (r, d) => {
      const rad = r.i(1, 9) * 3 / 3, h = r.i(1, 6) * 3;
      if (d === 1) { const s = r.i(2, 10), H = r.i(1, 6) * 3; return numQ(r, { d, q: `Find the volume of a square pyramid with base side $${s}$ and height $${H}$.`, v: (s * s * H) / 3, wrong: [s * s * H, (s * s * H) / 2, s * H], hint: 'V = ⅓·base·height.', steps: [`$\\frac13 (${s * s})(${H}) = ${(s * s * H) / 3}$.`] }); }
      if (d === 2) return piQ(r, { d, q: `Find the volume of a cone with radius $${rad}$ and height $${h}$, in terms of $\\pi$.`, k: (rad * rad * h) / 3, wrong: [rad * rad * h, (rad * h) / 3, (2 * rad * rad * h) / 3], hint: 'V = ⅓πr²h.', steps: [`$\\frac13\\pi(${rad})^2(${h}) = ${piTex((rad * rad * h) / 3)}$.`] });
      const R = r.pick([3, 6, 9, 3, 6]);
      return piQ(r, { d, q: `Find the volume of a sphere with radius $${R}$, in terms of $\\pi$.`, k: (4 * R ** 3) / 3, wrong: [4 * R * R, R ** 3, (4 * R * R) / 3], hint: 'V = (4/3)πr³.', steps: [`$\\frac43\\pi(${R})^3 = ${piTex((4 * R ** 3) / 3)}$.`] });
    }, 'Forgetting the $\\frac13$ for cones and pyramids.')
];
