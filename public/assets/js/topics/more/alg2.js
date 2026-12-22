// Algebra 2: topics added for the full-year course.
import { topicMaker, numQ, fracQ, choiceQ, exprQ, tupleQ, setQ, fr, frp, num, poly, polyp, paren, reduce, gcd, sgn, mc, mcNum, P, radical, radTex, radp } from '../kit.js';

const T = topicMaker('alg2');
const cx = (a, b) => { // a + bi as TeX
  if (b === 0) return String(a);
  const bi = b === 1 ? 'i' : b === -1 ? '-i' : `${b}i`;
  if (a === 0) return bi;
  return `${a} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}i`;
};
const cxIn = (a, b) => (b === 0 ? String(a) : `${a}${b < 0 ? '-' : '+'}${Math.abs(b)}i`);
function complexQ(r, { d, q, a, b, wrong, steps, hint }) {
  return P({ d, q, a: cx(a, b), ans: { type: 'complex', value: cxIn(a, b) }, input: cxIn(a, b), steps, hint,
    choices: mc(r, cx(a, b), wrong.map(([x, y]) => cx(x, y)), (j) => cx(a + j, b - j)) });
}
const r2 = (x) => Math.round(x * 100) / 100;
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const P_ = (n, k) => fact(n) / fact(n - k);
const C_ = (n, k) => fact(n) / (fact(k) * fact(n - k));

export default [
  T('piecewise', 'Piecewise Functions',
    'A piecewise function uses different rules on different parts of its domain. To evaluate $f(c)$, find the piece whose condition $c$ satisfies (watch $<$ versus $\\le$ at the break point) and use only that rule.',
    (r, d) => {
      const b = r.i(-3, 3), m1 = r.nz(-4, 4), c1 = r.i(-6, 6), m2 = r.nz(-3, 3), c2 = r.i(-6, 6);
      const quad = d === 3;
      const left = quad ? (x) => x * x + c1 : (x) => m1 * x + c1, right = (x) => m2 * x + c2;
      const leftTex = quad ? `x^2 ${sgn(c1).trim()}` : poly([m1, c1]);
      const x = d === 1 ? b + r.pick([-3, -2, 2, 3]) : b;
      const v = x < b ? left(x) : right(x);
      return numQ(r, { d, q: `$f(x) = \\begin{cases} ${leftTex}, & x < ${b} \\\\ ${poly([m2, c2])}, & x \\ge ${b} \\end{cases}$. Find $f(${x})$.`, v, wrong: [x < b ? right(x) : left(x), v + 1, -v], hint: `Which condition does x = ${x} satisfy?`,
        steps: [`$${x} ${x < b ? '<' : '\\ge'} ${b}$, so use $${x < b ? leftTex : poly([m2, c2])}$.`, `$f(${x}) = ${v}$.`] });
    }, 'Using the wrong piece at the break point. Check whether the endpoint uses $<$ or $\\le$.'),

  T('sys3', 'Systems of Three Equations',
    'Eliminate one variable from two different pairs of equations to get a $2 \\times 2$ system, solve it, then substitute back to find the third variable.',
    (r, d) => {
      const x = r.i(-5, 5), y = r.i(-5, 5), z = r.i(-5, 5);
      const rows = [[1, 1, 1], [1, -1, r.nz(-2, 2)], [r.nz(-3, 3), r.nz(-2, 2), -1]];
      if (d > 1) rows[0] = [r.nz(1, 3), 1, r.nz(-2, 2)];
      const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      if (det(rows) === 0) return null;
      const eq = (c) => { const rhs = c[0] * x + c[1] * y + c[2] * z; let s = ''; [['x', c[0]], ['y', c[1]], ['z', c[2]]].forEach(([v, k]) => { if (!k) return; s += s ? ` ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}` : `${k === -1 ? '-' : k === 1 ? '' : k}${v}`; }); return `${s} = ${rhs}`; };
      const ask = d === 3 ? 'z' : 'x', v = ask === 'z' ? z : x;
      return numQ(r, { d, q: `Solve $\\begin{cases} ${rows.map(eq).join(' \\\\ ')} \\end{cases}$ and give $${ask}$.`, v, wrong: [ask === 'z' ? x : y, -v, v + 2], hint: 'Eliminate the same variable twice.',
        steps: ['Use two pairs of equations to eliminate one variable.', 'Solve the resulting 2×2 system.', `Solution: $(x, y, z) = (${x}, ${y}, ${z})$, so $${ask} = ${v}$.`] });
    }, 'Eliminating different variables from each pair. Remove the same one twice.'),

  T('quad-ineq', 'Quadratic Inequalities',
    'Solve $ax^2 + bx + c > 0$ by finding the roots, then testing intervals. For $a > 0$, the parabola is above the axis outside the roots and below between them.',
    (r, d) => {
      const p = r.i(-7, 5), q = p + r.i(1, 8), a = d === 3 ? -1 : 1;
      const co = [a, -a * (p + q), a * p * q];
      const gt = r.bool();
      const outside = (a > 0) === gt;
      const ans = outside ? `x < ${p} \\text{ or } x > ${q}` : `${p} < x < ${q}`;
      const wrong = [outside ? `${p} < x < ${q}` : `x < ${p} \\text{ or } x > ${q}`, `${-q} < x < ${-p}`, `x < ${-q} \\text{ or } x > ${-p}`, `x > ${q}`, `x < ${p}`, `${p - 1} < x < ${q + 1}`];
      return choiceQ(r, { d, q: `Solve $${poly(co)} ${gt ? '>' : '<'} 0$.`, a: ans, wrong: wrong.filter((w) => w !== ans), hint: 'Find the roots, then test a point in each interval.',
        steps: [`Roots: $x = ${p}$ and $x = ${q}$.`, `The parabola opens ${a > 0 ? 'up' : 'down'}, so it is ${gt ? 'positive' : 'negative'} ${outside ? 'outside' : 'between'} the roots.`, `$${ans}$.`] });
    }, 'Assuming the answer is always between the roots. It depends on the sign and the direction.'),

  T('complex-div', 'Dividing Complex Numbers',
    'To divide by $c + di$, multiply top and bottom by the conjugate $c - di$. The denominator becomes the real number $c^2 + d^2$.',
    (r, d) => {
      const qa = r.i(-6, 6), qb = r.nz(-6, 6), c = r.nz(-4, 4), e = d === 1 ? 0 : r.nz(-4, 4);
      if (d === 1) { const den = r.nz(1, 4); return complexQ(r, { d, q: `Simplify $\\dfrac{${cx(qa * den, qb * den)}}{${den}i}$.`, a: qb, b: -qa, wrong: [[qa, qb], [-qb, qa], [qb, qa]], hint: 'Multiply top and bottom by i (or −i).', steps: [`Multiply by $\\frac{-i}{-i}$: denominator $${den}$.`, `$= ${cx(qb, -qa)}$.`] }); }
      // (qa + qb i)(c + e i) = numerator
      const na = qa * c - qb * e, nb = qa * e + qb * c;
      return complexQ(r, { d, q: `Simplify $\\dfrac{${cx(na, nb)}}{${cx(c, e)}}$.`, a: qa, b: qb, wrong: [[qb, qa], [qa, -qb], [na / (c || 1) | 0, nb]], hint: 'Multiply by the conjugate of the denominator.',
        steps: [`Multiply by $\\frac{${cx(c, -e)}}{${cx(c, -e)}}$.`, `Denominator: $${c * c} + ${e * e} = ${c * c + e * e}$.`, `Result: $${cx(qa, qb)}$.`] });
    }, 'Multiplying only the denominator by the conjugate. Multiply the top too.'),

  T('complex-roots', 'Complex Solutions of Quadratics',
    'When $b^2 - 4ac < 0$, the quadratic formula gives complex solutions $x = \\frac{-b \\pm i\\sqrt{4ac - b^2}}{2a}$. They come in conjugate pairs $p \\pm qi$.',
    (r, d) => {
      const p = r.i(-6, 6), q = r.i(1, 7);
      if (d === 1) { const q2 = q + 1, k = q2 * q2; return choiceQ(r, { d, q: `Solve $x^2 + ${k} = 0$.`, a: `x = \\pm ${q2}i`, wrong: [`x = \\pm ${q2}`, `x = ${q2}i`, `x = \\pm ${k}i`, `x = -${q2}`], hint: 'x² = −k gives x = ±√k · i.', steps: [`$x^2 = -${k}$.`, `$x = \\pm\\sqrt{-${k}} = \\pm ${q2}i$.`] }); }
      const co = [1, -2 * p, p * p + q * q];
      const ans = p === 0 ? `x = \\pm ${q === 1 ? '' : q}i` : `x = ${p} \\pm ${q === 1 ? '' : q}i`;
      return choiceQ(r, { d, q: `Solve $${poly(co)} = 0$.`, a: ans, wrong: [`x = ${-p} \\pm ${q === 1 ? '' : q}i`, `x = ${p} \\pm ${q}`, `x = ${p} \\pm ${2 * q}i`, `x = ${p + q}, ${p - q}`].filter((w) => w !== ans), hint: 'Complete the square or use the formula.',
        steps: [`$D = ${co[1] * co[1]} - 4(${co[2]}) = ${co[1] * co[1] - 4 * co[2]} < 0$.`, `$x = \\frac{${2 * p} \\pm \\sqrt{${co[1] * co[1] - 4 * co[2]}}}{2} = ${p} \\pm ${q}i$.`] });
    }, 'Writing $\\sqrt{-16} = -4$. It is $4i$.'),

  T('powers-i', 'Powers of i',
    '$i^1 = i$, $i^2 = -1$, $i^3 = -i$, $i^4 = 1$, and the pattern repeats every 4. To find $i^n$, divide $n$ by 4 and use the remainder.',
    (r, d) => {
      const n = d === 1 ? r.i(5, 12) : r.i(13, 999);
      const vals = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      if (d < 3) {
        const [a, b] = vals[n % 4];
        return complexQ(r, { d, q: `Simplify $i^{${n}}$.`, a, b, wrong: vals.filter((v, k) => k !== n % 4), hint: 'Use the remainder when dividing by 4.',
          steps: [`$${n} = 4 \\cdot ${Math.floor(n / 4)} + ${n % 4}$.`, `$i^{${n}} = i^{${n % 4}} = ${cx(a, b)}$.`] });
      }
      const m = n + r.i(1, 3), [a1, b1] = vals[n % 4], [a2, b2] = vals[m % 4];
      return complexQ(r, { d, q: `Simplify $i^{${n}} + i^{${m}}$.`, a: a1 + a2, b: b1 + b2, wrong: [[a1 - a2, b1 - b2], [a1, b1], [a2 + 1, b2]], hint: 'Reduce each power separately.',
        steps: [`$i^{${n}} = ${cx(a1, b1)}$, $i^{${m}} = ${cx(a2, b2)}$.`, `Sum: $${cx(a1 + a2, b1 + b2)}$.`] });
    }, 'Reducing the exponent by subtracting 4 once. Use the remainder after dividing by 4.'),

  T('end-behavior', 'End Behavior of Polynomials',
    'End behavior depends only on the leading term $ax^n$. Even $n$: both ends go the same way (up if $a > 0$). Odd $n$: ends go opposite ways (rises to the right if $a > 0$).',
    (r, d) => {
      const n = r.i(2, 7), a = r.nz(-5, 5);
      const co = [a, ...Array.from({ length: n }, () => r.i(-6, 6))];
      const fmt = (left, right) => `x \\to -\\infty,\\ f \\to ${left}\\infty;\\quad x \\to \\infty,\\ f \\to ${right}\\infty`;
      const rightUp = a > 0, leftUp = n % 2 === 0 ? rightUp : !rightUp;
      const ans = fmt(leftUp ? '' : '-', rightUp ? '' : '-');
      const all = [fmt('', ''), fmt('-', '-'), fmt('-', ''), fmt('', '-')];
      const shown = d === 3 ? `${a}x^{${n - 1}}(x ${sgn(r.nz(-5, 5)).trim()})` : poly(co);
      return choiceQ(r, { d, q: `Describe the end behavior of $f(x) = ${shown}$.`, a: ans, wrong: all.filter((w) => w !== ans), hint: 'Look at the degree and the sign of the leading coefficient.',
        steps: [`Leading term: $${a}x^{${n}}$.`, `Degree ${n} is ${n % 2 ? 'odd' : 'even'}; leading coefficient is ${a > 0 ? 'positive' : 'negative'}.`] });
    }, 'Letting a large middle term decide the end behavior. Only the leading term matters.'),

  T('poly-zeros', 'Zeros & Multiplicity',
    'In factored form $f(x) = a(x - r_1)^{m_1}(x - r_2)^{m_2}\\cdots$, each $r_k$ is a zero with multiplicity $m_k$. Odd multiplicity: the graph crosses the axis. Even multiplicity: it touches and turns around.',
    (r, d) => {
      const roots = r.shuffle([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]).slice(0, 3), mult = [1, 2, 3].map(() => r.i(1, 3));
      const f = roots.map((z, i) => `(x ${sgn(-z).trim()})${mult[i] > 1 ? `^{${mult[i]}}` : ''}`).join('');
      if (d === 1) return setQ(r, { d, q: `Find the zeros of $f(x) = ${f}$.`, v: roots, wrong: [roots.map((z) => -z), roots.slice(0, 2), [...roots, 0]], hint: 'Set each factor equal to zero.', steps: [`Each factor $(x - r)$ gives zero $r$: $${roots.join(', ')}$.`] });
      if (d === 2) { const k = r.i(0, 2); return numQ(r, { d, q: `What is the multiplicity of the zero $x = ${roots[k]}$ in $f(x) = ${f}$?`, v: mult[k], wrong: [mult[k] + 1, roots[k], 3 - mult[k] || 4], hint: 'Read the exponent on that factor.', steps: [`The factor $(x ${sgn(-roots[k]).trim()})$ has exponent $${mult[k]}$.`] }); }
      return numQ(r, { d, q: `What is the degree of $f(x) = ${f}$?`, v: mult.reduce((a, b) => a + b, 0), wrong: [3, Math.max(...mult), mult.reduce((a, b) => a * b, 1)].filter((w) => w !== mult.reduce((a, b) => a + b, 0)), hint: 'Add the multiplicities.', steps: [`$${mult.join(' + ')} = ${mult.reduce((a, b) => a + b, 0)}$.`] });
    }, 'Reading $(x + 3)$ as a zero at $x = 3$. It is $x = -3$.'),

  T('rem-thm', 'Remainder & Factor Theorems',
    'Remainder Theorem: dividing $f(x)$ by $(x - c)$ leaves remainder $f(c)$. Factor Theorem: $(x - c)$ is a factor exactly when $f(c) = 0$.',
    (r, d) => {
      const co = [r.nz(-3, 3), r.i(-6, 6), r.i(-6, 6), r.i(-9, 9)], c = r.nz(-3, 3);
      const f = (x) => co.reduce((s, k) => s * x + k, 0);
      if (d < 3) return numQ(r, { d, q: `Find the remainder when $${poly(co)}$ is divided by $x ${sgn(-c).trim()}$.`, v: f(c), wrong: [f(-c), co[3], f(c) + c], hint: 'Evaluate f(c).', steps: [`$f(${c}) = ${f(c)}$.`, `Remainder $= ${f(c)}$.`] });
      const base = [1, r.i(-5, 5), r.i(-6, 6)], kc = r.nz(-6, 6);
      // f(x) = x^3 + b x^2 + e x + k, choose k so f(c) = 0
      const k = -(c ** 3 + base[1] * c * c + base[2] * c);
      return numQ(r, { d, q: `Find $k$ so that $x ${sgn(-c).trim()}$ is a factor of $${poly([1, base[1], base[2], 0]).replace(/ \+ 0$/, '')} + k$.`,
        v: k, wrong: [-k, k + kc, c ** 3], hint: 'Set f(c) = 0.', steps: [`$f(${c}) = ${c ** 3 + base[1] * c * c + base[2] * c} + k = 0$.`, `$k = ${k}$.`] });
    }, 'Evaluating at $-c$. Division by $x - 3$ means plug in $x = 3$.'),

  T('rational-root', 'Rational Root Theorem',
    'Any rational root $\\frac pq$ of a polynomial with integer coefficients has $p$ dividing the constant term and $q$ dividing the leading coefficient. Test candidates with substitution or synthetic division.',
    (r, d) => {
      const roots = [r.nz(-4, 4), r.nz(-4, 4), r.nz(-5, 5)];
      const lead = d === 3 ? r.pick([2, 3]) : 1;
      // lead (x - r1)(x - r2)(x - r3)
      const [a, b, c] = roots;
      const co = [lead, -lead * (a + b + c), lead * (a * b + a * c + b * c), -lead * a * b * c];
      if (co[3] === 0) return null;
      const cands = [];
      for (let k = 1; k <= Math.abs(co[3]); k++) if (co[3] % k === 0) cands.push(k, -k);
      const nonRoots = cands.filter((x) => !roots.includes(x));
      if (nonRoots.length < 3) return null;
      const f = (x) => co.reduce((s, k) => s * x + k, 0);
      const pick = roots[0];
      return choiceQ(r, { d, q: `Which of these is a root of $${poly(co)}$?`, a: `x = ${pick}`, wrong: r.shuffle(nonRoots).slice(0, 3).map((x) => `x = ${x}`), hint: 'Test candidates p/q by substitution.',
        steps: [`Candidates divide $${co[3]}$${lead > 1 ? ` (over divisors of $${lead}$)` : ''}.`, `$f(${pick}) = ${f(pick)}$ ✓.`] });
    }, 'Testing numbers that are not factors of the constant term. Start with the theorem’s list.'),

  T('sum-cubes', 'Sum & Difference of Cubes',
    '$a^3 + b^3 = (a + b)(a^2 - ab + b^2)$ and $a^3 - b^3 = (a - b)(a^2 + ab + b^2)$. Remember SOAP for the signs: Same, Opposite, Always Positive.',
    (r, d) => {
      const k = d === 1 ? 1 : r.pick([1, 2, 3]), b = r.i(1, 5), plus = r.bool();
      const A = k === 1 ? 'x' : `${k}x`;
      const expr = `${k ** 3 === 1 ? '' : k ** 3}x^3 ${plus ? '+' : '-'} ${b ** 3}`;
      const s = plus ? '+' : '-', o = plus ? '-' : '+';
      const ans = `(${A} ${s} ${b})(${k * k === 1 ? '' : k * k}x^2 ${o} ${k * b === 1 ? '' : k * b}x + ${b * b})`;
      const wrong = [`(${A} ${o} ${b})(${k * k === 1 ? '' : k * k}x^2 ${s} ${k * b === 1 ? '' : k * b}x + ${b * b})`, `(${A} ${s} ${b})(${k * k === 1 ? '' : k * k}x^2 ${s} ${k * b === 1 ? '' : k * b}x + ${b * b})`, `(${A} ${s} ${b})^3`, `(${A} ${s} ${b})(${k * k === 1 ? '' : k * k}x^2 + ${b * b})`];
      return choiceQ(r, { d, q: `Factor $${expr}$.`, a: ans, wrong, hint: 'SOAP: Same, Opposite, Always Positive.', steps: [`$a = ${A}$, $b = ${b}$.`, `$a^3 ${s} b^3 = (a ${s} b)(a^2 ${o} ab + b^2)$.`, `$${ans}$.`] });
    }, 'Using $(a + b)^3$. A sum of cubes factors into a binomial times a trinomial.'),

  T('poly-solve', 'Solving Polynomial Equations',
    'Move everything to one side, factor completely (GCF first, then grouping or patterns), and set each factor to zero. A degree-$n$ polynomial has at most $n$ real solutions.',
    (r, d) => {
      if (d === 1) { const a = r.nz(-6, 6), b = r.nz(-6, 6); if (a === b) return null; return setQ(r, { d, q: `Solve $x^3 ${sgn(-(a + b)).trim()}x^2 ${sgn(a * b).trim()}x = 0$.`.replace(/ \+ 0x(\^2)?/g, ''), v: [0, a, b], wrong: [[a, b], [0, -a, -b], [0, a + b]], hint: 'Factor out x first.', steps: [`$x(x^2 ${sgn(-(a + b)).trim()}x ${sgn(a * b).trim()}) = 0$.`, `$x(x ${sgn(-a).trim()})(x ${sgn(-b).trim()}) = 0$.`, `$x = 0, ${a}, ${b}$.`] }); }
      if (d === 2) { const a = r.nz(-5, 5), b = r.i(1, 6); return setQ(r, { d, q: `Solve $x^3 ${sgn(-a).trim()}x^2 - ${b * b}x ${sgn(a * b * b).trim()} = 0$.`, v: [a, b, -b], wrong: [[a, b], [-a, b, -b], [a, b * b]], hint: 'Factor by grouping.', steps: [`$x^2(x ${sgn(-a).trim()}) - ${b * b}(x ${sgn(-a).trim()}) = 0$.`, `$(x ${sgn(-a).trim()})(x - ${b})(x + ${b}) = 0$.`, `$x = ${a}, \\pm ${b}$.`] }); }
      const p = r.i(1, 4), q = r.i(1, 4);
      if (p === q) return null;
      return setQ(r, { d, q: `Find the real solutions of $x^4 - ${p * p + q * q}x^2 + ${p * p * q * q} = 0$.`, v: [p, -p, q, -q], wrong: [[p, q], [p * p, q * q], [p, -p]], hint: 'Let u = x². It is a quadratic in u.',
        steps: [`$(x^2 - ${p * p})(x^2 - ${q * q}) = 0$.`, `$x = \\pm ${p}, \\pm ${q}$.`] });
    }, 'Dividing both sides by $x$ and losing the solution $x = 0$.'),

  T('simplify-rad', 'Simplifying Radicals',
    'Pull perfect-square factors out of a square root: $\\sqrt{ab} = \\sqrt a \\sqrt b$, so $\\sqrt{72} = \\sqrt{36}\\sqrt2 = 6\\sqrt2$. For cube roots pull out perfect cubes. Rationalize by multiplying by $\\frac{\\sqrt n}{\\sqrt n}$.',
    (r, d) => {
      if (d < 3) {
        const k = r.i(2, d === 1 ? 6 : 12), m = r.pick([2, 3, 5, 6, 7, 10, 11]), n = k * k * m;
        return P({ d, q: `Simplify $\\sqrt{${n}}$.`, a: radTex(k, m), ans: { type: 'num', value: k * Math.sqrt(m) }, input: radp(k, m), hint: 'Find the largest perfect square factor.',
          choices: mc(r, radTex(k, m), [radTex(m, k), radTex(k * k, m), radTex(k, m * 2)], (j) => radTex(k + j, m)), steps: [`$${n} = ${k * k} \\cdot ${m}$.`, `$\\sqrt{${n}} = ${radTex(k, m)}$.`] });
      }
      const a = r.i(1, 9), m = r.pick([2, 3, 5, 6, 7]);
      // a / sqrt(m) = a sqrt(m) / m
      const [p, q] = reduce(a, m);
      const tex = q === 1 ? radTex(p, m) : `\\dfrac{${radTex(p, m)}}{${q}}`;
      return P({ d, q: `Rationalize: $\\dfrac{${a}}{\\sqrt{${m}}}$.`, a: tex, ans: { type: 'num', value: a / Math.sqrt(m) }, input: `${p}*sqrt(${m})/${q}`, hint: 'Multiply by √m/√m.',
        choices: mc(r, tex, [`\\dfrac{${radTex(a, m)}}{${m * m}}`, `\\dfrac{${a}}{${m}}`, radTex(a, m)], (j) => `\\dfrac{${radTex(p + j, m)}}{${q}}`), steps: [`$\\dfrac{${a}}{\\sqrt{${m}}} \\cdot \\dfrac{\\sqrt{${m}}}{\\sqrt{${m}}} = \\dfrac{${radTex(a, m)}}{${m}}$.`, `Simplify: $${tex}$.`] });
    }, 'Pulling out a factor that is not a perfect square.'),

  T('rad-ops', 'Operations with Radicals',
    'Add or subtract only like radicals (same index and radicand), after simplifying: $2\\sqrt3 + 5\\sqrt3 = 7\\sqrt3$. Multiply with $\\sqrt a \\cdot \\sqrt b = \\sqrt{ab}$, then simplify.',
    (r, d) => {
      const m = r.pick([2, 3, 5, 6, 7]), a = r.i(1, 5), b = r.i(1, 5), c = r.nz(-5, 5);
      if (d === 1) { const k = a * b + c; return P({ d, q: `Simplify $${a}\\sqrt{${b * b * m}} ${sgn(c).trim()}\\sqrt{${m}}$.`, a: radTex(k, m), ans: { type: 'num', value: k * Math.sqrt(m) }, input: radp(k, m), hint: 'Simplify the first radical, then combine.',
        choices: mc(r, radTex(k, m), [radTex(a + c, m), radTex(a * b * b + c, m), radTex(k, 2 * m)], (j) => radTex(k + j, m)), steps: [`$\\sqrt{${b * b * m}} = ${radTex(b, m)}$.`, `$${radTex(a * b, m)} ${sgn(c).trim()}\\sqrt{${m}} = ${radTex(k, m)}$.`] }); }
      if (d === 2) { const p = r.i(2, 6), q = r.pick([2, 3, 5]); const [k, mm] = radical(p * q * p); return P({ d, q: `Simplify $\\sqrt{${p * q}} \\cdot \\sqrt{${p}}$.`, a: radTex(k, mm), ans: { type: 'num', value: Math.sqrt(p * q * p) }, input: radp(k, mm), hint: 'Multiply under one root, then simplify.',
        choices: mc(r, radTex(k, mm), [`\\sqrt{${p * q + p}}`, radTex(p * q, p), radTex(q, p)], (j) => radTex(k + j, mm)), steps: [`$\\sqrt{${p * q * p}}$.`, `$= ${radTex(k, mm)}$.`] }); }
      const s = r.i(1, 6), t = r.pick([2, 3, 5, 7]);
      // (s + √t)(s − √t) = s² − t
      return numQ(r, { d, q: `Simplify $(${s} + \\sqrt{${t}})(${s} - \\sqrt{${t}})$.`, v: s * s - t, wrong: [s * s + t, s * s - t * t, (s - t) ** 2], hint: 'Difference of squares.', steps: [`$${s}^2 - (\\sqrt{${t}})^2 = ${s * s} - ${t} = ${s * s - t}$.`] });
    }, 'Adding unlike radicals: $\\sqrt2 + \\sqrt3 \\ne \\sqrt5$.'),

  T('func-ops', 'Operations on Functions',
    '$(f + g)(x) = f(x) + g(x)$, $(f - g)(x) = f(x) - g(x)$, $(fg)(x) = f(x)\\,g(x)$, and $\\left(\\frac fg\\right)(x) = \\frac{f(x)}{g(x)}$ where $g(x) \\ne 0$. Evaluate each function first, then combine.',
    (r, d) => {
      const f = [r.nz(-4, 4), r.i(-6, 6)], g = [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6)], x = r.i(-4, 4);
      const F = f[0] * x + f[1], G = g[0] * x * x + g[1] * x + g[2];
      const op = d === 1 ? r.pick(['+', '-']) : d === 2 ? '\\cdot' : '/';
      if (op === '/' && (G === 0 || F % G !== 0)) return null;
      const v = op === '+' ? F + G : op === '-' ? F - G : op === '\\cdot' ? F * G : F / G;
      const name = op === '+' ? '(f + g)' : op === '-' ? '(f - g)' : op === '\\cdot' ? '(fg)' : '\\left(\\frac{f}{g}\\right)';
      return numQ(r, { d, q: `$f(x) = ${poly(f)}$ and $g(x) = ${poly(g)}$. Find $${name}(${x})$.`, v, wrong: [op === '-' ? G - F : F - G, F + G + 1, op === '/' ? G / (F || 1) : F * G + 1], hint: 'Evaluate each function, then combine.',
        steps: [`$f(${x}) = ${F}$, $g(${x}) = ${G}$.`, `$${name}(${x}) = ${num(v)}$.`] });
    }, 'Composing instead of multiplying: $(fg)(x)$ is $f(x) \\cdot g(x)$, not $f(g(x))$.'),

  T('transform-parent', 'Transformations of Parent Functions',
    '$g(x) = a\\,f(x - h) + k$ shifts $f$ right $h$ and up $k$, stretches it vertically by $|a|$, and reflects it over the $x$-axis if $a < 0$. The vertex of $a|x - h| + k$ is $(h, k)$.',
    (r, d) => {
      const h = r.i(-6, 6), k = r.i(-6, 6), a = d === 1 ? 1 : r.pick([-3, -2, -1, 2, 3]);
      const kind = r.pick(['abs', 'sq', 'sqrt']);
      const inner = `x ${sgn(-h).trim()}`.replace('x + 0', 'x');
      const body = kind === 'abs' ? `|${inner}|` : kind === 'sq' ? `(${inner})^2` : `\\sqrt{${inner}}`;
      const g = `${a === 1 ? '' : a === -1 ? '-' : a}${body} ${sgn(k).trim()}`.replace(' + 0', '');
      if (d < 3) return tupleQ(r, { d, q: `What point does the ${kind === 'sqrt' ? 'starting point' : 'vertex'} of $y = ${kind === 'abs' ? '|x|' : kind === 'sq' ? 'x^2' : '\\sqrt x'}$ move to in $y = ${g}$?`, v: [h, k], wrong: [[-h, k], [h, -k], [k, h]], hint: 'Inside shifts go opposite; outside shifts go as written.',
        steps: [`$x ${sgn(-h).trim()}$ shifts ${h >= 0 ? 'right' : 'left'} $${Math.abs(h)}$; $${sgn(k).trim()}$ shifts ${k >= 0 ? 'up' : 'down'} $${Math.abs(k)}$.`, `New point: $(${h}, ${k})$.`] });
      const ans = `\\text{${a < 0 ? 'reflect over the x-axis, ' : ''}stretch by ${Math.abs(a)}, ${h >= 0 ? 'right' : 'left'} ${Math.abs(h)}, ${k >= 0 ? 'up' : 'down'} ${Math.abs(k)}}`;
      const alt = (rf, H, K) => `\\text{${rf ? 'reflect over the x-axis, ' : ''}stretch by ${Math.abs(a)}, ${H >= 0 ? 'right' : 'left'} ${Math.abs(H)}, ${K >= 0 ? 'up' : 'down'} ${Math.abs(K)}}`;
      return choiceQ(r, { d, q: `Describe how $y = ${g}$ transforms $y = ${kind === 'abs' ? '|x|' : kind === 'sq' ? 'x^2' : '\\sqrt x'}$.`, a: ans, wrong: [alt(a < 0, -h || 1, k), alt(a > 0, h, k), alt(a < 0, h, -k || 1), alt(a < 0, -h || 2, -k || 2)].filter((w) => w !== ans),
        hint: 'a stretches/reflects; h and k shift.', steps: [`$a = ${a}$: ${a < 0 ? 'reflect and ' : ''}stretch by $${Math.abs(a)}$.`, `Shift ${h >= 0 ? 'right' : 'left'} $${Math.abs(h)}$, ${k >= 0 ? 'up' : 'down'} $${Math.abs(k)}$.`] });
    }, 'Shifting the wrong way: $f(x - 3)$ moves the graph right, not left.'),

  T('compound', 'Compound & Continuous Interest',
    'Compounded $n$ times a year: $A = P\\left(1 + \\frac rn\\right)^{nt}$. Compounded continuously: $A = Pe^{rt}$. Use $r$ as a decimal.',
    (r, d) => {
      const P0 = r.i(5, 50) * 100, rate = r.pick([2, 3, 4, 5, 6, 8]), t = r.i(2, 15);
      if (d === 3) { const v = r2(P0 * Math.exp((rate / 100) * t)); return numQ(r, { d, q: `$\\$$`.replace('$\\$$', '') + `${P0} dollars is invested at $${rate}\\%$ compounded continuously. What is it worth after $${t}$ years? (Nearest cent.)`, v, wrong: [r2(P0 * (1 + rate / 100) ** t), r2(P0 * (1 + (rate / 100) * t)), r2(P0 * Math.exp(rate * t / 1000))], hint: 'A = Pe^{rt}.', steps: [`$A = ${P0}e^{${rate / 100} \\cdot ${t}}$.`, `$A \\approx ${num(v, 2)}$.`] }); }
      const n = d === 1 ? 1 : r.pick([2, 4, 12]);
      const v = r2(P0 * (1 + rate / 100 / n) ** (n * t));
      return numQ(r, { d, q: `${P0} dollars is invested at $${rate}\\%$ compounded ${n === 1 ? 'annually' : n === 2 ? 'semiannually' : n === 4 ? 'quarterly' : 'monthly'}. What is it worth after $${t}$ years? (Nearest cent.)`, v, wrong: [r2(P0 * (1 + rate / 100) ** (t * n)), r2(P0 * (1 + (rate / 100) * t)), r2(P0 * (1 + rate / 100 / n) ** t)], hint: 'A = P(1 + r/n)^{nt}.',
        steps: [`$A = ${P0}\\left(1 + \\frac{${rate / 100}}{${n}}\\right)^{${n * t}}$.`, `$A \\approx ${num(v, 2)}$.`] });
    }, 'Using the percent as a whole number: $5\\%$ is $r = 0.05$.'),

  T('e-base', 'The Natural Base e',
    '$e \\approx 2.71828$. The natural log $\\ln x$ is $\\log_e x$, so $\\ln e^a = a$ and $e^{\\ln a} = a$. Solve $e^{kx} = c$ by taking $\\ln$ of both sides: $x = \\frac{\\ln c}{k}$.',
    (r, d) => {
      if (d === 1) { const a = r.i(-6, 9); const which = r.bool(); return numQ(r, { d, q: which ? `Evaluate $\\ln e^{${a}}$.` : `Evaluate $e^{\\ln ${Math.abs(a) + 1}}$.`, v: which ? a : Math.abs(a) + 1, wrong: which ? [Math.E * a, -a, a + 1] : [Math.log(Math.abs(a) + 1), Math.abs(a) + 2, 1], hint: 'ln and e^x undo each other.', steps: [which ? `$\\ln e^{${a}} = ${a}$.` : `$e^{\\ln ${Math.abs(a) + 1}} = ${Math.abs(a) + 1}$.`] }); }
      const k = r.pick([1, 2, 3, 0.5]), c = r.pick([2, 5, 10, 20, 50, 100]);
      const v = r2(Math.log(c) / k);
      if (d === 2) return numQ(r, { d, q: `Solve $e^{${num(k)}x} = ${c}$. (Nearest hundredth.)`, v, wrong: [r2(Math.log10(c) / k), r2(c / k / Math.E), r2(Math.log(c) * k)], hint: 'Take ln of both sides.', steps: [`$${num(k)}x = \\ln ${c}$.`, `$x = \\frac{\\ln ${c}}{${num(k)}} \\approx ${num(v)}$.`] });
      const m = r.i(2, 5), b = r.i(1, 9);
      const v2 = r2(Math.log((c + b) / m));
      return numQ(r, { d, q: `Solve $${m}e^{x} - ${b} = ${c}$. (Nearest hundredth.)`, v: v2, wrong: [r2(Math.log(c / m)), r2(Math.log(c + b) / m), r2(Math.log((c - b) / m))].filter(Number.isFinite), hint: 'Isolate e^x first.', steps: [`$e^x = \\frac{${c + b}}{${m}}$.`, `$x = \\ln\\frac{${c + b}}{${m}} \\approx ${num(v2)}$.`] });
    }, 'Taking $\\ln$ before isolating the exponential term.'),

  T('change-base', 'Change of Base',
    '$\\log_b a = \\dfrac{\\log a}{\\log b} = \\dfrac{\\ln a}{\\ln b}$. Use it to evaluate any log on a calculator, or to rewrite logs in a common base.',
    (r, d) => {
      const b = r.pick([2, 3, 5, 7]), a = r.pick([10, 20, 30, 50, 100, 7, 12]);
      if (a === b) return null;
      if (d === 1) { const p = r.i(2, 5), q = r.i(2, 4); return numQ(r, { d, q: `Evaluate $\\log_{${p ** q}} ${p}$.`, v: 1 / q, fmt: (x) => num(x, 4), wrong: [q, p, 1 / p], hint: 'Write both as powers of the same base.', steps: [`$${p ** q} = ${p}^{${q}}$.`, `$\\log_{${p}^{${q}}} ${p} = \\frac{1}{${q}}$.`] }); }
      const v = r2(Math.log(a) / Math.log(b));
      if (d === 2) return numQ(r, { d, q: `Use change of base to evaluate $\\log_{${b}} ${a}$ to the nearest hundredth.`, v, wrong: [r2(Math.log(b) / Math.log(a)), r2(Math.log10(a / b)), r2(a / b)], hint: 'log a / log b.', steps: [`$\\log_{${b}} ${a} = \\frac{\\ln ${a}}{\\ln ${b}} \\approx ${num(v)}$.`] });
      const c = r.pick([2, 3]), n = r.i(2, 5);
      return numQ(r, { d, q: `Simplify $\\log_{${c}} ${c ** n * 1} \\cdot \\log_{${c ** n}} ${c}$.`.replace(' * 1', ''), v: 1, wrong: [n, n * n, 1 / n], hint: 'log_a b · log_b a = 1.', steps: [`$\\log_{${c}} ${c ** n} = ${n}$ and $\\log_{${c ** n}} ${c} = \\frac1{${n}}$.`, 'Product $= 1$.'] });
    }, 'Dividing in the wrong order: $\\log_b a = \\frac{\\log a}{\\log b}$, with the base on the bottom.'),

  T('log-eq', 'Logarithmic Equations',
    'Rewrite $\\log_b x = c$ in exponential form $x = b^c$. If several logs appear, combine them into one log first using the log properties. Always check that solutions keep every log argument positive.',
    (r, d) => {
      const b = r.pick([2, 3, 4, 5]), c = r.i(1, 4);
      if (d === 1) return numQ(r, { d, q: `Solve $\\log_{${b}} x = ${c}$.`, v: b ** c, wrong: [c ** b, b * c, b ** (c - 1)], hint: 'Rewrite as x = b^c.', steps: [`$x = ${b}^{${c}} = ${b ** c}$.`] });
      if (d === 2) { const a = r.i(1, 9), m = r.i(1, 4); const x = (b ** c - a) / m; if (!Number.isInteger(x)) return null; return numQ(r, { d, q: `Solve $\\log_{${b}}(${m === 1 ? '' : m}x + ${a}) = ${c}$.`, v: x, wrong: [(b ** c + a) / m, b ** c - a, c * b - a], hint: 'Exponential form, then solve the linear equation.', steps: [`$${m === 1 ? '' : m}x + ${a} = ${b ** c}$.`, `$x = ${x}$.`] }); }
      // log_b x + log_b (x + k) = c  →  x(x + k) = b^c
      const x = r.i(1, 8), k = r.i(1, 6), N = x * (x + k);
      const bb = [2, 3, 4, 5, 6, 10].find((v) => Math.round(Math.log(N) / Math.log(v)) ** 1 && v ** Math.round(Math.log(N) / Math.log(v)) === N);
      if (!bb) return null;
      const cc = Math.round(Math.log(N) / Math.log(bb));
      return numQ(r, { d, q: `Solve $\\log_{${bb}} x + \\log_{${bb}}(x + ${k}) = ${cc}$.`, v: x, wrong: [-(x + k), x + k, N], hint: 'Combine into one log; reject negative solutions.', steps: [`$\\log_{${bb}}[x(x + ${k})] = ${cc}$, so $x^2 + ${k}x = ${N}$.`, `$(x - ${x})(x + ${x + k}) = 0$.`, `$x = ${x}$ (reject $${-(x + k)}$).`] });
    }, 'Keeping a solution that makes a log argument negative.'),

  T('rat-simplify', 'Simplifying Rational Expressions',
    'Factor the numerator and denominator completely, then cancel common factors (never individual terms). State excluded values: anything that makes an original denominator zero.',
    (r, d) => {
      const a = r.nz(-6, 6), b = r.nz(-6, 6), c = r.nz(-6, 6);
      if (a === b || a === c || b === c) return null;
      const num_ = poly([1, -(a + b), a * b]), den = poly([1, -(a + c), a * c]);
      const ans = `\\dfrac{x ${sgn(-b).trim()}}{x ${sgn(-c).trim()}}`;
      if (d === 3) return choiceQ(r, { d, q: `What values are excluded from the domain of $\\dfrac{${num_}}{${den}}$?`, a: `x = ${Math.min(a, c)}, ${Math.max(a, c)}`, wrong: [`x = ${c}`, `x = ${Math.min(a, b)}, ${Math.max(a, b)}`, `x = ${-a}, ${-c}`, `x = ${a}`].filter((w) => w !== `x = ${Math.min(a, c)}, ${Math.max(a, c)}`), hint: 'Both factors of the original denominator.',
        steps: [`Denominator $(x ${sgn(-a).trim()})(x ${sgn(-c).trim()})$.`, `Excluded: $x = ${a}$ and $x = ${c}$ (even though one cancels).`] });
      return choiceQ(r, { d, q: `Simplify $\\dfrac{${num_}}{${den}}$.`, a: ans, wrong: [`\\dfrac{x ${sgn(-a).trim()}}{x ${sgn(-c).trim()}}`, `\\dfrac{x ${sgn(-b).trim()}}{x ${sgn(-a).trim()}}`, `\\dfrac{${-(a + b)}}{${-(a + c)}}`, `\\dfrac{x ${sgn(b).trim()}}{x ${sgn(c).trim()}}`], hint: 'Factor both, then cancel the common factor.',
        steps: [`$\\dfrac{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}{(x ${sgn(-a).trim()})(x ${sgn(-c).trim()})}$.`, `Cancel $(x ${sgn(-a).trim()})$: $${ans}$.`] });
    }, 'Cancelling terms like the $x^2$ in $\\frac{x^2 + 3}{x^2 + 5}$. Only common factors cancel.'),

  T('rat-ops', 'Adding & Multiplying Rational Expressions',
    'Multiply: factor everything, multiply across, cancel. Divide: multiply by the reciprocal. Add or subtract: rewrite over the least common denominator, then combine the numerators.',
    (r, d) => {
      const a = r.nz(-6, 6), b = r.nz(-6, 6);
      if (a === b) return null;
      if (d === 1) { const p = r.nz(1, 6), q = r.nz(1, 6); const ans = `\\dfrac{${p + q}}{x ${sgn(-a).trim()}}`; return choiceQ(r, { d, q: `Simplify $\\dfrac{${p}}{x ${sgn(-a).trim()}} + \\dfrac{${q}}{x ${sgn(-a).trim()}}$.`, a: ans, wrong: [`\\dfrac{${p + q}}{2x ${sgn(-2 * a).trim()}}`, `\\dfrac{${p * q}}{x ${sgn(-a).trim()}}`, `\\dfrac{${p + q}}{(x ${sgn(-a).trim()})^2}`, `\\dfrac{${p + q + 1}}{x ${sgn(-a).trim()}}`], hint: 'Same denominator: add the numerators.', steps: [`Common denominator: add tops: $${ans}$.`] }); }
      if (d === 2) {
        const ans = `\\dfrac{${b - a}}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}`;
        return choiceQ(r, { d, q: `Simplify $\\dfrac{1}{x ${sgn(-b).trim()}} - \\dfrac{1}{x ${sgn(-a).trim()}}$.`.replace(/x \+ 0/g, 'x'), a: ans, wrong: [`\\dfrac{${a - b}}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}`, `\\dfrac{0}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}`, `\\dfrac{1}{${b - a}}`, `\\dfrac{2x ${sgn(-a - b).trim()}}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}`], hint: 'Common denominator (x − a)(x − b).',
          steps: [`$\\dfrac{(x ${sgn(-a).trim()}) - (x ${sgn(-b).trim()})}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}$.`, `Numerator: $${b - a}$.`] });
      }
      const c = r.nz(-6, 6);
      if (c === a || c === b) return null;
      const ans = `\\dfrac{x ${sgn(-b).trim()}}{x ${sgn(-c).trim()}}`;
      return choiceQ(r, { d, q: `Simplify $\\dfrac{x ${sgn(-a).trim()}}{x ${sgn(-c).trim()}} \\cdot \\dfrac{${poly([1, -(a + b), a * b]).replace('x^{2}', 'x^2')}}{${poly([1, -2 * a, a * a])}}$.`, a: ans, wrong: [`\\dfrac{x ${sgn(-a).trim()}}{x ${sgn(-c).trim()}}`, `\\dfrac{x ${sgn(-b).trim()}}{x ${sgn(-a).trim()}}`, `\\dfrac{(x ${sgn(-b).trim()})^2}{x ${sgn(-c).trim()}}`, `x ${sgn(-b).trim()}`], hint: 'Factor every polynomial, then cancel.',
        steps: [`$\\dfrac{x ${sgn(-a).trim()}}{x ${sgn(-c).trim()}} \\cdot \\dfrac{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}{(x ${sgn(-a).trim()})^2}$.`, `Cancel $(x ${sgn(-a).trim()})^2$: $${ans}$.`] });
    }, 'Adding denominators: $\\frac1x + \\frac1y \\ne \\frac{2}{x + y}$.'),

  T('rat-eq', 'Rational Equations',
    'Multiply both sides by the least common denominator to clear fractions, solve the resulting equation, then check: reject any solution that makes an original denominator zero (an extraneous solution).',
    (r, d) => {
      if (d === 1) { const x = r.i(-6, 8), a = r.nz(-5, 5); if (x + a === 0) return null; const k = r.nz(-4, 4), N = k * (x + a); return numQ(r, { d, q: `Solve $\\dfrac{${N}}{x ${sgn(a).trim()}} = ${k}$.`, v: x, wrong: [N / k + a, N - a, -x], hint: 'Multiply both sides by the denominator.', steps: [`$${N} = ${k}(x ${sgn(a).trim()})$.`, `$x = ${x}$.`] }); }
      const x = r.i(1, 8), a = r.i(1, 6);
      if (d === 2) { // 1/x + 1/a = (x+a)/(a x)... pick: a/x + 1 = b  →  x = a/(b-1)
        const b = r.i(2, 6), A = x * (b - 1);
        return numQ(r, { d, q: `Solve $\\dfrac{${A}}{x} + 1 = ${b}$.`, v: x, wrong: [A / b, A * (b - 1), x + 1], hint: 'Multiply through by x.', steps: [`$${A} + x = ${b}x$.`, `$${A} = ${b - 1}x$, so $x = ${x}$.`] });
      }
      // x/(x−a) − a/(x−a) ... produce extraneous: (x^2)/(x - a) = (a^2)/(x - a)  → x = -a (x = a extraneous)
      return numQ(r, { d, q: `Solve $\\dfrac{x^2}{x - ${a}} = \\dfrac{${a * a}}{x - ${a}}$.`, v: -a, wrong: [a, a * a, 0], hint: 'Solve, then check for zero denominators.', steps: [`$x^2 = ${a * a}$, so $x = \\pm ${a}$.`, `$x = ${a}$ makes the denominator zero: reject it.`, `$x = ${-a}$.`] });
    }, 'Forgetting to check for extraneous solutions.'),

  T('asymptotes', 'Asymptotes of Rational Functions',
    'Vertical asymptotes are where the simplified denominator is zero. Horizontal: if the degree of the top is less, $y = 0$; if equal, $y = \\frac{\\text{leading coefficients}}{}$; if the top is higher, there is none (maybe a slant asymptote).',
    (r, d) => {
      const a = r.nz(-6, 6), p = r.nz(-5, 5), q = r.nz(-5, 5), b = r.i(-6, 6);
      if (d === 1) return numQ(r, { d, q: `Find the vertical asymptote of $f(x) = \\dfrac{${poly([p, b])}}{x ${sgn(-a).trim()}}$. Give $x = ?$`, v: a, wrong: [-a, -b / p, p], hint: 'Denominator = 0.', steps: [`$x ${sgn(-a).trim()} = 0$ when $x = ${a}$.`] });
      if (d === 2) return fracQ(r, { d, q: `Find the horizontal asymptote of $f(x) = \\dfrac{${poly([p, b, r.i(-5, 5)])}}{${poly([q, r.i(-5, 5), r.nz(-5, 5)])}}$. Give $y = ?$`, n: p, den: q, wrong: [[q, p], [0, 1], [b, q]], hint: 'Equal degrees: ratio of leading coefficients.', steps: [`Both degree 2: $y = \\frac{${p}}{${q}}$.`] });
      return numQ(r, { d, q: `Find the horizontal asymptote of $f(x) = \\dfrac{${poly([p, b])}}{${poly([q, r.i(-5, 5), r.nz(-5, 5)])}}$. Give $y = ?$`, v: 0, wrong: [p / q, q / p, 1], hint: 'Top degree smaller.', steps: ['Degree 1 over degree 2: $y = 0$.'] });
    }, 'Using a factor that cancels as a vertical asymptote. It is a hole instead.'),

  T('arith-series', 'Arithmetic Series',
    'The sum of the first $n$ terms of an arithmetic sequence is $S_n = \\frac n2(a_1 + a_n) = \\frac n2\\bigl(2a_1 + (n - 1)d\\bigr)$: the number of terms times the average of the first and last.',
    (r, d) => {
      const a1 = r.i(-10, 15), k = r.nz(-5, 7), n = r.i(8, 40), an = a1 + (n - 1) * k, S = (n * (a1 + an)) / 2;
      if (d === 1) return numQ(r, { d, q: `Find the sum of the first $${n}$ terms: $${a1}, ${a1 + k}, ${a1 + 2 * k}, \\dots$`, v: S, wrong: [n * (a1 + an), (n * (a1 + an - k)) / 2, an], hint: 'S = n/2 (a₁ + aₙ).', steps: [`$a_{${n}} = ${an}$.`, `$S = \\frac{${n}}{2}(${a1} + ${paren(an)}) = ${S}$.`] });
      if (d === 2) return numQ(r, { d, q: `Find $1 + 2 + 3 + \\dots + ${n * 3}$.`, v: (3 * n * (3 * n + 1)) / 2, wrong: [3 * n * (3 * n + 1), (3 * n * (3 * n - 1)) / 2, 3 * n * 3 * n / 2], hint: 'n(n + 1)/2.', steps: [`$\\frac{${3 * n}(${3 * n + 1})}{2} = ${(3 * n * (3 * n + 1)) / 2}$.`] });
      return numQ(r, { d, q: `An arithmetic series has $a_1 = ${a1}$, $a_n = ${an}$, and sum $${S}$. How many terms are there?`, v: n, wrong: [n - 1, (an - a1) / k, n + 1], hint: 'Solve S = n/2 (a₁ + aₙ) for n.', steps: [`$${S} = \\frac n2(${a1 + an})$.`, `$n = \\frac{2 \\cdot ${S}}{${a1 + an}} = ${n}$.`] }) ;
    }, 'Using $n \\cdot (a_1 + a_n)$ and forgetting to halve.'),

  T('sigma', 'Sigma Notation',
    '$\\displaystyle\\sum_{k=m}^{n} f(k)$ means add $f(k)$ for each integer $k$ from $m$ to $n$. There are $n - m + 1$ terms. Linear terms give an arithmetic series; $ar^k$ gives a geometric one.',
    (r, d) => {
      const m = r.i(1, 3), n = m + r.i(3, d === 1 ? 4 : 12), a = r.nz(-4, 5), b = r.i(-6, 6);
      if (d < 3) { let s = 0; for (let k = m; k <= n; k++) s += a * k + b; return numQ(r, { d, q: `Evaluate $\\displaystyle\\sum_{k=${m}}^{${n}} (${poly([a, b], 'k')})$.`, v: s, wrong: [s - (a * n + b), s + (a * (n + 1) + b), (n - m) * (a * (m + n) / 2 + b)], hint: `There are ${n - m + 1} terms.`,
        steps: [`First term $${a * m + b}$, last term $${a * n + b}$, $${n - m + 1}$ terms.`, `Sum $= \\frac{${n - m + 1}}{2}(${a * m + b} + ${paren(a * n + b)}) = ${s}$.`] }); }
      const r0 = r.pick([2, 3]), c = r.i(1, 5), N = r.i(3, 7);
      let s = 0; for (let k = 0; k < N; k++) s += c * r0 ** k;
      return numQ(r, { d, q: `Evaluate $\\displaystyle\\sum_{k=0}^{${N - 1}} ${c === 1 ? '' : c}(${r0})^k$.`, v: s, wrong: [s + c * r0 ** N, s - c, c * r0 ** N], hint: 'Geometric: a(1 − rⁿ)/(1 − r).', steps: [`$a = ${c}$, $r = ${r0}$, $${N}$ terms.`, `$S = \\frac{${c}(${r0}^{${N}} - 1)}{${r0} - 1} = ${s}$.`] });
    }, 'Miscounting terms: from $k = 2$ to $k = 10$ there are $9$ terms, not $8$.'),

  T('perm-comb', 'Permutations & Combinations',
    'Order matters: permutations $_nP_r = \\frac{n!}{(n - r)!}$. Order does not matter: combinations $_nC_r = \\frac{n!}{r!(n - r)!}$. Ask: would rearranging the chosen items make a different outcome?',
    (r, d) => {
      const n = r.i(5, 12), k = r.i(2, Math.min(5, n - 1));
      const perm = d === 1 ? true : d === 2 ? false : r.bool();
      const ctx = perm ? `In how many ways can a president, vice president${k > 2 ? ', and other officers' : ''} (${k} distinct roles) be chosen from $${n}$ people?` : `How many ways can a committee of $${k}$ be chosen from $${n}$ people?`;
      const v = perm ? P_(n, k) : C_(n, k);
      return numQ(r, { d, q: ctx, v, wrong: [perm ? C_(n, k) : P_(n, k), n ** k, n * k], hint: perm ? 'Different roles: order matters.' : 'A committee has no order.',
        steps: [perm ? `$_{${n}}P_{${k}} = \\frac{${n}!}{${n - k}!} = ${v}$.` : `$_{${n}}C_{${k}} = \\frac{${n}!}{${k}!\\,${n - k}!} = ${v}$.`] });
    }, 'Using permutations when order does not matter, which overcounts.'),

  T('prob-rules', 'Probability Rules',
    'Addition rule: $P(A \\text{ or } B) = P(A) + P(B) - P(A \\text{ and } B)$. Independent events: $P(A \\text{ and } B) = P(A)\\,P(B)$. Complement: $P(\\text{not } A) = 1 - P(A)$.',
    (r, d) => {
      if (d === 1) { const n = r.pick([6, 8, 10, 12]), k = r.i(1, n - 1); return fracQ(r, { d, q: `A fair spinner has $${n}$ equal sections numbered $1$–$${n}$. What is the probability of NOT landing on a number $\\le ${k}$?`, n: n - k, den: n, wrong: [[k, n], [n - k, k], [1, n]], hint: 'Complement: 1 − P(A).', steps: [`$P(\\le ${k}) = \\frac{${k}}{${n}}$.`, `$1 - \\frac{${k}}{${n}} = ${fr(n - k, n)}$.`] }); }
      if (d === 2) { const a = r.i(1, 5), b = r.i(1, 5); return fracQ(r, { d, q: `A fair die is rolled and a fair coin is flipped. What is $P(\\text{roll} \\le ${a} \\text{ and heads})$?`, n: a, den: 12, wrong: [[a + 1, 12], [a, 6], [a + 6, 12]], hint: 'Independent: multiply.', steps: [`$\\frac{${a}}{6} \\cdot \\frac12 = ${fr(a, 12)}$.`] }); }
      const total = 52, hearts = 13, faces = 12, both = 3;
      const pick = r.pick([['a heart or a face card', hearts + faces - both], ['a face card or a king', faces], ['a red card or an ace', 26 + 4 - 2]]);
      return fracQ(r, { d, q: `One card is drawn from a standard 52-card deck. Find $P(\\text{${pick[0]}})$.`, n: pick[1], den: total, wrong: [[pick[1] + 3, total], [pick[1] + 2, total], [pick[1] - 1, total]], hint: 'Add, then subtract the overlap.', steps: ['$P(A) + P(B) - P(A \\text{ and } B)$.', `$= \\frac{${pick[1]}}{52} = ${fr(pick[1], 52)}$.`] });
    }, 'Adding probabilities without subtracting the overlap.'),

  T('cond-prob', 'Conditional Probability',
    '$P(A \\mid B) = \\dfrac{P(A \\text{ and } B)}{P(B)}$: the probability of $A$ once you know $B$ happened. In a two-way table, restrict to the $B$ row or column and divide.',
    (r, d) => {
      const a = r.i(5, 40), b = r.i(5, 40), c = r.i(5, 40), e = r.i(5, 40);
      const table = `\\begin{array}{c|cc} & \\text{Yes} & \\text{No} \\\\ \\hline \\text{Juniors} & ${a} & ${b} \\\\ \\text{Seniors} & ${c} & ${e} \\end{array}`;
      if (d === 1) return fracQ(r, { d, q: `Survey: "Do you play a sport?" $${table}$ What is $P(\\text{Yes} \\mid \\text{Junior})$?`, n: a, den: a + b, wrong: [[a, a + c], [a, a + b + c + e], [b, a + b]], hint: 'Only look at the Juniors row.', steps: [`Juniors: $${a + b}$.`, `$P = \\frac{${a}}{${a + b}} = ${fr(a, a + b)}$.`] });
      if (d === 2) return fracQ(r, { d, q: `Survey: "Do you play a sport?" $${table}$ What is $P(\\text{Senior} \\mid \\text{No})$?`, n: e, den: b + e, wrong: [[e, c + e], [e, a + b + c + e], [b, b + e]], hint: 'Only look at the No column.', steps: [`"No" total: $${b + e}$.`, `$P = \\frac{${e}}{${b + e}} = ${fr(e, b + e)}$.`] });
      const pA = r.pick([0.2, 0.3, 0.4, 0.5, 0.6]), pBA = r.pick([0.25, 0.5, 0.75]);
      return numQ(r, { d, q: `$P(A) = ${pA}$ and $P(B \\mid A) = ${pBA}$. Find $P(A \\text{ and } B)$.`, v: Math.round(pA * pBA * 1000) / 1000, wrong: [pA + pBA, Math.round((pBA / pA) * 1000) / 1000, pA], hint: 'P(A and B) = P(A) · P(B | A).', steps: [`$${pA} \\cdot ${pBA} = ${num(pA * pBA)}$.`] });
    }, 'Dividing by the grand total instead of the condition’s total.'),

  T('normal', 'Normal Distributions',
    'In a normal distribution about $68\\%$ of data lie within $1$ standard deviation of the mean, $95\\%$ within $2$, and $99.7\\%$ within $3$. A $z$-score $z = \\frac{x - \\mu}{\\sigma}$ counts standard deviations from the mean.',
    (r, d) => {
      const mu = r.i(40, 120), sd = r.i(3, 15), k = r.i(1, 3);
      if (d === 1) return numQ(r, { d, q: `Scores are normal with mean $${mu}$ and standard deviation $${sd}$. Find the $z$-score of $${mu + k * sd}$.`, v: k, wrong: [-k, k * sd, (mu + k * sd) / sd], hint: 'z = (x − μ)/σ.', steps: [`$z = \\frac{${mu + k * sd} - ${mu}}{${sd}} = ${k}$.`] });
      const pct = { 1: 68, 2: 95, 3: 99.7 }[k];
      if (d === 2) return numQ(r, { d, q: `Data are normal with mean $${mu}$ and standard deviation $${sd}$. About what percent of the data lie between $${mu - k * sd}$ and $${mu + k * sd}$?`, v: pct, wrong: [68, 95, 99.7, 50].filter((w) => w !== pct), hint: 'Empirical rule.', steps: [`That is within $${k}$ standard deviation${k > 1 ? 's' : ''}: about $${pct}\\%$.`] });
      return numQ(r, { d, q: `Data are normal with mean $${mu}$ and standard deviation $${sd}$. About what percent of the data are above $${mu + sd}$?`, v: 16, wrong: [32, 34, 68], hint: '68% are within 1 SD; split the rest.', steps: ['$100 - 68 = 32\\%$ are outside 1 SD.', 'Half of that is above: $16\\%$.'] });
    }, 'Using $68\\%$ for one side. Within one SD on both sides is $68\\%$; one side alone is $34\\%$.')
];
