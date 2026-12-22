import { P, mc, mcNum, mcSet, fr, frp, num, poly, polyp, term, sgn, lin, paren, reduce, radical, radTex, radp, gcd } from './kit.js';

const T = (id, title, summary, gen) => ({ id: `alg2.${id}`, title, summary, gen });
const cx = (a, b) => { // complex a + bi as TeX
  if (b === 0) return String(a);
  const bi = Math.abs(b) === 1 ? 'i' : `${Math.abs(b)}i`;
  if (a === 0) return (b < 0 ? '-' : '') + bi;
  return `${a} ${b < 0 ? '-' : '+'} ${bi}`;
};
const cxp = (a, b) => cx(a, b).replace(/(\d)i/g, '$1*i').replace(/\s/g, '');
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const nCr = (n, k) => fact(n) / (fact(k) * fact(n - k));
const nPr = (n, k) => fact(n) / fact(n - k);

export default {
  id: 'alg2', name: 'Algebra 2', short: 'Alg 2', color: 'var(--c-alg2)',
  blurb: 'Complex numbers, polynomials, radicals, functions, exponentials, logs, sequences and probability.',
  units: [
    { title: 'Equations & Complex Numbers', topics: [
      T('abs-eq', 'Absolute Value Equations',
        'Isolate the absolute value first. Then $|A| = k$ (with $k > 0$) splits into $A = k$ or $A = -k$. If $k < 0$ there is no solution.',
        (r, d) => {
          const a = d === 1 ? 1 : r.i(1, 4), b = r.nz(-9, 9), k = r.i(1, 12);
          let q, pre = [];
          let lhs = `|${lin(a, b)}|`, rhs = k;
          if (d === 3) { const m = r.i(2, 4), c = r.nz(-9, 9); q = `${m}|${lin(a, b)}|${sgn(c)} = ${m * k + c}`; pre = [`Subtract $${c}$ and divide by $${m}$: $|${lin(a, b)}| = ${k}$.`]; }
          else q = `${lhs} = ${rhs}`;
          const x1 = (k - b) / a, x2 = (-k - b) / a;
          const f = (n) => fr(n, a);
          const fmt = (vs) => (vs.length === 1 ? `x = ${f(Math.round(vs[0] * a))} \\text{ only}` : `x = ${f(Math.round(vs[0] * a))} \\text{ or } x = ${f(Math.round(vs[1] * a))}`);
          const M = mcSet(r, [x1, x2], [[x1], [(k + b) / a, (-k + b) / a], [x2], [-x1, -x2]], fmt, (j) => [x1 + j, x2 - j]);
          return P({ d, q: `Solve: $${q}$.`, a: M.a, ans: { type: 'set', value: [x1, x2] }, input: `${frp(k - b, a)}, ${frp(-k - b, a)}`,
            choices: M.choices,
            hint: 'Split into two equations: inside = k and inside = −k.',
            steps: [...pre, `Case 1: $${lin(a, b)} = ${k}$ gives $x = ${f(k - b)}$.`, `Case 2: $${lin(a, b)} = ${-k}$ gives $x = ${f(-k - b)}$.`] });
        }),
      T('complex', 'Complex Numbers',
        '$i = \\sqrt{-1}$ and $i^2 = -1$. Add by combining real and imaginary parts. Multiply like binomials, then replace $i^2$ with $-1$. Powers of $i$ cycle: $i, -1, -i, 1$.',
        (r, d) => {
          if (d === 1) {
            const a = r.i(-9, 9), b = r.nz(-9, 9), c = r.i(-9, 9), e = r.nz(-9, 9), sub = r.bool();
            const A = sub ? a - c : a + c, B = sub ? b - e : b + e;
            return P({ d, q: `Simplify $(${cx(a, b)}) ${sub ? '-' : '+'} (${cx(c, e)})$.`, a: cx(A, B), ans: { type: 'complex', value: cxp(A, B) },
              choices: mc(r, cx(A, B), [cx(sub ? a + c : a - c, B), cx(A, sub ? b + e : b - e), cx(A + B, 0)], (j) => cx(A + j, B)),
              hint: 'Combine real parts with real parts and imaginary with imaginary.',
              steps: [`Real: $${a} ${sub ? '-' : '+'} ${paren(c)} = ${A}$.`, `Imaginary: $${b} ${sub ? '-' : '+'} ${paren(e)} = ${B}$.`, `Result: $${cx(A, B)}$.`] });
          }
          if (d === 2) {
            const a = r.nz(-6, 6), b = r.nz(-6, 6), c = r.nz(-6, 6), e = r.nz(-6, 6);
            const A = a * c - b * e, B = a * e + b * c;
            return P({ d, q: `Multiply $(${cx(a, b)})(${cx(c, e)})$.`, a: cx(A, B), ans: { type: 'complex', value: cxp(A, B) },
              choices: mc(r, cx(A, B), [cx(a * c + b * e, B), cx(a * c, b * e), cx(A, a * e - b * c)], (j) => cx(A, B + j)),
              hint: 'FOIL, then i² = −1.',
              steps: [`FOIL: $${a * c} ${a * e < 0 ? '-' : '+'} ${Math.abs(a * e)}i ${b * c < 0 ? '-' : '+'} ${Math.abs(b * c)}i ${b * e < 0 ? '-' : '+'} ${Math.abs(b * e)}i^2$.`, `$i^2 = -1$: $${a * c} ${-b * e < 0 ? '-' : '+'} ${Math.abs(b * e)} + (${a * e + b * c})i$.`, `Result: $${cx(A, B)}$.`] });
          }
          const n = r.i(10, 99), res = [[1, 0], [0, 1], [-1, 0], [0, -1]][n % 4];
          const t = cx(...res);
          return P({ d, q: `Simplify $i^{${n}}$.`, a: t, ans: { type: 'complex', value: cxp(...res) },
            choices: mc(r, t, ['1', '-1', 'i', '-i']), hint: 'Divide the exponent by 4 and use the remainder.',
            steps: [`$${n} \\div 4$ has remainder $${n % 4}$.`, `$i^{${n}} = i^{${n % 4}} = ${t}$.`] });
        }),
      T('vertex-form', 'Completing the Square',
        'To rewrite $x^2 + bx + c$, add and subtract $(\\frac b2)^2$: $x^2+bx+c = (x+\\frac b2)^2 + c - \\frac{b^2}{4}$. In vertex form $a(x-h)^2+k$ the vertex is $(h, k)$.',
        (r, d) => {
          const a = d === 3 ? r.pick([2, 3, -1, -2]) : 1, h = r.nz(-7, 7), k = r.i(-12, 12);
          const B = -2 * a * h, C = a * h * h + k;
          const form = `${a === 1 ? '' : a === -1 ? '-' : a}(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2${sgn(k)}`;
          if (d === 1) {
            return P({ d, q: `Find the vertex of $y = ${form}$.`, a: `(${h}, ${k})`, ans: { type: 'tuple', value: [h, k] },
              choices: mc(r, `(${h}, ${k})`, [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`], (j) => `(${h + j}, ${k})`),
              hint: 'In y = a(x − h)² + k, the vertex is (h, k). Watch the sign of h.',
              steps: [`Match $a(x - h)^2 + k$: $h = ${h}$, $k = ${k}$.`, `Vertex: $(${h}, ${k})$.`] });
          }
          return P({ d, q: `Find the vertex of $y = ${poly([a, B, C])}$ by completing the square.`, a: `(${h}, ${k})`, ans: { type: 'tuple', value: [h, k] },
            choices: mc(r, `(${h}, ${k})`, [`(${-h}, ${k})`, `(${h}, ${C})`, `(${-h}, ${-k})`], (j) => `(${h}, ${k + j})`),
            hint: a === 1 ? `Half of $${B}$ is $${B / 2}$; square it.` : `Factor $${a}$ out of the $x$ terms first.`,
            steps: a === 1
              ? [`Half of $${B}$ is $${-h}$; its square is $${h * h}$.`, `$y = (x^2 ${B < 0 ? '-' : '+'} ${Math.abs(B)}x + ${h * h})${sgn(C)} - ${h * h}$.`, `$y = ${form}$.`, `Vertex: $(${h}, ${k})$.`]
              : [`Factor: $y = ${a}(x^2 ${-2 * h < 0 ? '-' : '+'} ${Math.abs(2 * h)}x)${sgn(C)}$.`, `Complete the square inside: add $${h * h}$, which adds $${a * h * h}$ overall, so subtract it: $y = ${a}(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2${sgn(C)} - ${paren(a * h * h)}$.`, `$y = ${form}$, vertex $(${h}, ${k})$.`] });
        })
    ] },
    { title: 'Polynomials & Radicals', topics: [
      T('remainder', 'Polynomial Division',
        'Divide by $(x - c)$ with <b>synthetic division</b>. The <b>Remainder Theorem</b>: the remainder equals $f(c)$. If $f(c) = 0$, then $(x-c)$ is a factor.',
        (r, d) => {
          const c = r.nz(-4, 4);
          if (d < 3) {
            const co = d === 1 ? [1, r.i(-6, 6), r.i(-9, 9)] : [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6), r.i(-9, 9)];
            const val = co.reduce((acc, k) => acc * c + k, 0);
            return P({ d, q: `Find the remainder when $${poly(co)}$ is divided by $(x ${c < 0 ? '+' : '-'} ${Math.abs(c)})$.`, a: `${val}`, ans: { type: 'num', value: val },
              choices: mcNum(r, val, [co.reduce((acc, k) => acc * -c + k, 0), val + co[co.length - 1], co.reduce((s, k) => s + k, 0)]),
              hint: `By the Remainder Theorem, evaluate $f(${c})$.`,
              steps: [`Remainder $= f(${c})$.`, `$f(${c}) = ${co.map((k, i) => { const pw = co.length - 1 - i; if (k === 0) return ''; const body = pw === 0 ? String(Math.abs(k)) : `${Math.abs(k) === 1 ? '' : Math.abs(k)}(${c})${pw > 1 ? `^{${pw}}` : ''}`; return `${k < 0 ? ' - ' : ' + '}${body}`; }).join('').replace(/^ \+ /, '').replace(/^ - /, '-')}$.`, `$= ${val}$.`] });
          }
          // quotient of a cubic with known factor
          const p = r.nz(-5, 5), q = r.nz(-5, 5);
          // (x - c)(x^2 + p x + q)
          const co = [1, p - c, q - c * p, -c * q];
          const quot = poly([1, p, q]);
          return P({ d, q: `Divide: $\\dfrac{${poly(co)}}{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}}$.`, a: quot, ans: { type: 'expr', value: polyp([1, p, q]) }, input: polyp([1, p, q]),
            choices: mc(r, quot, [poly([1, -p, q]), poly([1, p - c, q]), poly([1, p, -q])], (j) => poly([1, p + j, q])),
            hint: 'Use synthetic division with c = ' + c + '.',
            steps: [`Synthetic division by $${c}$ on coefficients $${co.join(',\\ ')}$.`, `Bring down $1$; multiply and add: $${p - c} + ${paren(c)} = ${p}$; $${q - c * p} + ${paren(c * p)} = ${q}$; $${-c * q} + ${paren(c * q)} = 0$.`, `Quotient $${quot}$, remainder $0$.`] });
        }),
      T('rational-exp', 'Rational Exponents & Radicals',
        '$a^{m/n} = (\\sqrt[n]{a})^m$. Simplify radicals by pulling out perfect-square factors: $\\sqrt{72} = \\sqrt{36\\cdot2} = 6\\sqrt2$. $a^{-n} = \\frac1{a^n}$.',
        (r, d) => {
          if (d === 1) {
            const n = r.i(12, 200);
            const [k, m] = radical(n);
            if (k === 1 || m === 1) return null;
            const t = radTex(k, m);
            return P({ d, q: `Simplify $\\sqrt{${n}}$.`, a: t, ans: { type: 'num', value: Math.sqrt(n) }, input: radp(k, m),
              choices: mc(r, t, [radTex(m, k), radTex(k * k, m), radTex(k + 1, m)], (j) => radTex(k, m + j)), hint: 'Find the largest perfect square that divides ' + n + '.',
              steps: [`$${n} = ${k * k} \\cdot ${m}$.`, `$\\sqrt{${n}} = \\sqrt{${k * k}}\\sqrt{${m}} = ${t}$.`] });
          }
          const base = r.pick([2, 3, 4, 5]), nn = r.pick([2, 3]), mm = r.pick([2, 3, 4].filter((x) => gcd(x, nn) === 1)), neg = d === 3 && r.bool();
          const A = base ** nn, val = base ** mm;
          const [vn, vd] = neg ? [1, val] : [val, 1];
          const t = fr(vn, vd);
          return P({ d, q: `Evaluate $${A}^{${neg ? '-' : ''}${mm}/${nn}}$.`, a: t, ans: { type: 'num', value: vn / vd }, input: frp(vn, vd),
            choices: mc(r, t, [fr(neg ? -val : val * 1 + base, 1), fr(Math.round(A * mm / nn), 1), neg ? fr(val, 1) : fr(1, val)], (j) => fr(vn + j, vd)),
            hint: 'Take the root first (denominator), then the power (numerator).',
            steps: [`$\\sqrt[${nn}]{${A}} = ${base}$.`, `$${base}^{${mm}} = ${val}$.`, ...(neg ? [`Negative exponent → reciprocal: $${t}$.`] : [])] });
        }),
      T('radical-eq', 'Radical Equations',
        'Isolate the radical, then square both sides (cube for cube roots). Squaring can create <b>extraneous</b> solutions, so always check answers in the original equation.',
        (r, d) => {
          if (d < 3) {
            const a = r.i(1, 5), x = r.i(-5, 12), c = r.i(1, 7), b = c * c - a * x;
            const k = d === 2 ? r.nz(-6, 6) : 0;
            const q = k ? `\\sqrt{${lin(a, b)}}${sgn(k)} = ${c + k}` : `\\sqrt{${lin(a, b)}} = ${c}`;
            return P({ d, q: `Solve: $${q}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [(c - b) / a, (c * c + b) / a, x + 2].filter(Number.isInteger)),
              hint: 'Isolate the square root, then square both sides.',
              steps: [...(k ? [`Subtract $${k}$: $\\sqrt{${lin(a, b)}} = ${c}$.`] : []), `Square: $${lin(a, b)} = ${c * c}$.`, `$${a}x = ${c * c - b}$, so $x = ${x}$.`, `Check: $\\sqrt{${a * x + b}} = ${c}$. ✓`] });
          }
          // sqrt(x + a) = x - b : quadratic with one extraneous root
          const s = r.i(1, 6), b = r.i(-3, 4); // valid root x = s + b where sqrt = s
          const xg = s + b, a = s * s - xg; // sqrt(x + a) = x - b
          // squared: x + a = x^2 - 2bx + b^2 -> x^2 - (2b+1)x + b^2 - a = 0
          const B = -(2 * b + 1), C = b * b - a, disc = B * B - 4 * C;
          const other = -B - xg; // sum of roots = -B
          if (other === xg || other - b >= 0) return null;
          return P({ d, q: `Solve: $\\sqrt{${lin(1, a)}} = ${lin(1, -b)}$.`, a: `x = ${xg}`, ans: { type: 'set', value: [xg] }, input: String(xg),
            choices: mc(r, `x = ${xg}`, [`x = ${other}`, `x = ${xg} \\text{ or } x = ${other}`, `\\text{no solution}`]),
            hint: 'Square both sides, solve the quadratic, then check both answers.',
            steps: [`Square: $${lin(1, a)} = ${poly([1, -2 * b, b * b])}$.`, `$${poly([1, B, C])} = 0$, so $x = ${xg}$ or $x = ${other}$.`, `Check $x = ${other}$: right side $${other - b} < 0$, but a square root can't be negative. Extraneous.`, `Only $x = ${xg}$ works.`] });
        })
    ] },
    { title: 'Functions', topics: [
      T('composition', 'Function Composition',
        '$(f\\circ g)(x) = f(g(x))$: evaluate the <b>inside</b> function first, then feed the result into the outside function. Order matters.',
        (r, d) => {
          const a = r.nz(-5, 5), b = r.i(-6, 6), c = r.nz(-3, 3), e = r.i(-5, 5);
          const f = (x) => a * x + b, g = (x) => c * x * x + e;
          const fT = lin(a, b), gT = poly([c, 0, e]);
          if (d < 3) {
            const k = r.nz(-4, 4), inner = d === 1 ? f(k) : g(k), v = d === 1 ? g(f(k)) : f(g(k));
            const outer = d === 1 ? 'g(f' : 'f(g';
            return P({ d, q: `Let $f(x) = ${fT}$ and $g(x) = ${gT}$. Find $${outer}(${k}))$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [d === 1 ? f(g(k)) : g(f(k)), inner, f(k) * g(k)]),
              hint: 'Work from the inside out.',
              steps: d === 1 ? [`Inside: $f(${k}) = ${inner}$.`, `Outside: $g(${inner}) = ${v}$.`] : [`Inside: $g(${k}) = ${inner}$.`, `Outside: $f(${inner}) = ${v}$.`] });
          }
          // f(g(x)) symbolically: a(cx^2 + e) + b
          const A = a * c, C = a * e + b;
          const t = poly([A, 0, C]);
          return P({ d, q: `Let $f(x) = ${fT}$ and $g(x) = ${gT}$. Find $f(g(x))$.`, a: t, ans: { type: 'expr', value: polyp([A, 0, C]) }, input: polyp([A, 0, C]),
            choices: mc(r, t, [poly([c * a * a, 2 * a * b * c, c * b * b + e]), poly([A, 0, a * e]), poly([A, a, C])], (j) => poly([A, 0, C + j])),
            hint: 'Replace x in f with the whole expression for g(x).',
            steps: [`$f(g(x)) = ${a}(${gT})${sgn(b)}$.`, `Distribute: $${poly([A, 0, a * e])}${sgn(b)} = ${t}$.`] });
        }),
      T('inverse', 'Inverse Functions',
        'To find $f^{-1}$: write $y = f(x)$, <b>swap $x$ and $y$</b>, then solve for $y$. The graphs of $f$ and $f^{-1}$ are reflections over $y = x$, and $f(f^{-1}(x)) = x$.',
        (r, d) => {
          const a = r.nz(-6, 6), b = r.nz(-9, 9);
          if (d === 1) {
            const k = r.i(-8, 8), v = a * k + b;
            return P({ d, q: `If $f(x) = ${lin(a, b)}$, find $f^{-1}(${v})$.`, a: `${k}`, ans: { type: 'num', value: k },
              choices: mcNum(r, k, [a * v + b, (v + b) / a, -k].filter(Number.isInteger)), hint: 'f⁻¹(v) is the input that makes f equal v.',
              steps: [`Solve $${lin(a, b)} = ${v}$.`, `$${a}x = ${v - b}$, so $x = ${k}$.`] });
          }
          if (d === 2) {
            const t = a === 1 ? `x ${b < 0 ? '+' : '-'} ${Math.abs(b)}` : `\\frac{x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${a}}`;
            const tex = `f^{-1}(x) = ${t}`;
            return P({ d, q: `Find the inverse of $f(x) = ${lin(a, b)}$.`, a: tex, ans: { type: 'expr', value: `(x - (${b}))/(${a})` }, input: `(x - (${b}))/${a}`,
              choices: mc(r, tex, [`f^{-1}(x) = \\frac{x ${b < 0 ? '-' : '+'} ${Math.abs(b)}}{${a}}`, `f^{-1}(x) = ${lin(a, -b)}`, `f^{-1}(x) = \\frac{1}{${lin(a, b)}}`], (j) => `f^{-1}(x) = \\frac{x ${b + j < 0 ? '+' : '-'} ${Math.abs(b + j)}}{${a + j}}`),
              hint: 'Swap x and y, then solve for y.',
              steps: [`$y = ${lin(a, b)}$. Swap: $x = ${lin(a, b, 'y')}$.`, `$${a}y = x ${b < 0 ? '+' : '-'} ${Math.abs(b)}$.`, `$y = ${t}$.`] });
          }
          const c = r.nz(-6, 6);
          const t = `f^{-1}(x) = \\sqrt[3]{${a === 1 ? 'x' : `\\frac{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}}{${a}}`}}`.replace('\\sqrt[3]{x}', `\\sqrt[3]{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}}`);
          return P({ d, q: `Find the inverse of $f(x) = ${a === 1 ? '' : a === -1 ? '-' : a}x^3${sgn(c)}$.`, a: t, ans: { type: 'expr', value: `cbrt((x - (${c}))/(${a}))` }, input: `cbrt((x - (${c}))/${a})`,
            choices: mc(r, t, [`f^{-1}(x) = \\sqrt[3]{${a === 1 ? `x ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : `\\frac{x ${c < 0 ? '-' : '+'} ${Math.abs(c)}}{${a}}`}}`, `f^{-1}(x) = \\frac{1}{${a === 1 ? '' : a}x^3${sgn(c)}}`, `f^{-1}(x) = \\sqrt[3]{x}${sgn(-c)}`]),
            hint: 'Swap, isolate y³, then take the cube root.',
            steps: [`Swap: $x = ${a === 1 ? '' : a === -1 ? '-' : a}y^3${sgn(c)}$.`, `$y^3 = \\dfrac{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}}{${a}}$.`, `$y = \\sqrt[3]{\\dfrac{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}}{${a}}}$.`] });
        }),
      T('exp-growth', 'Exponential Growth & Decay',
        'Growth/decay at rate $r$: $A = P(1 \\pm r)^t$. Compounded $n$ times a year: $A = P\\left(1 + \\frac rn\\right)^{nt}$. Continuously: $A = Pe^{rt}$. Half-life: $A = P\\left(\\frac12\\right)^{t/h}$.',
        (r, d) => {
          const money = (v) => Math.round(v * 100) / 100;
          if (d === 1) {
            const P0 = r.pick([500, 1000, 1200, 2000, 5000]), rate = r.pick([2, 3, 4, 5, 6, 8]), t = r.i(2, 10), grow = r.bool();
            const v = money(P0 * (1 + (grow ? 1 : -1) * rate / 100) ** t);
            return P({ d, q: `A ${grow ? 'population' : 'car value'} starts at $${P0}$ and ${grow ? 'grows' : 'decreases'} by $${rate}\\%$ per year. Find the value after $${t}$ years, to the nearest hundredth.`, a: num(v, 2), ans: { type: 'num', value: v, atol: 0.0051 }, input: num(v, 2),
              choices: mcNum(r, v, [money(P0 * (1 + (grow ? 1 : -1) * rate / 100 * t)), money(P0 * (1 + (grow ? -1 : 1) * rate / 100) ** t), money(P0 * (rate / 100) ** 1 * t + P0)], (x) => num(x, 2)),
              hint: `Multiply by $${grow ? 1 + rate / 100 : 1 - rate / 100}$ each year.`,
              steps: [`Growth factor: $1 ${grow ? '+' : '-'} ${rate / 100} = ${num(1 + (grow ? 1 : -1) * rate / 100)}$.`, `$A = ${P0}(${num(1 + (grow ? 1 : -1) * rate / 100)})^{${t}} \\approx ${num(v, 2)}$.`] });
          }
          if (d === 2) {
            const P0 = r.pick([1000, 2500, 4000]), rate = r.pick([3, 4, 5, 6]), n = r.pick([4, 12]), t = r.i(3, 10);
            const v = money(P0 * (1 + rate / 100 / n) ** (n * t));
            return P({ d, q: `&#36;${P0} is invested at $${rate}\\%$ interest compounded ${n === 4 ? 'quarterly' : 'monthly'}. Find the balance after $${t}$ years, to the nearest cent.`, a: num(v, 2), ans: { type: 'num', value: v, atol: 0.0051 }, input: num(v, 2),
              choices: mcNum(r, v, [money(P0 * (1 + rate / 100) ** t), money(P0 * Math.exp(rate / 100 * t)), money(P0 * (1 + rate / 100 * t))], (x) => num(x, 2)),
              hint: 'A = P(1 + r/n)^(nt)',
              steps: [`$A = ${P0}\\left(1 + \\frac{${rate / 100}}{${n}}\\right)^{${n}\\cdot${t}}$.`, `$A \\approx ${num(v, 2)}$ dollars.`] });
          }
          const P0 = r.pick([80, 120, 200, 400, 640]), h = r.pick([3, 5, 8, 10, 12]), m = r.i(2, 4), t = h * m, v = P0 / 2 ** m;
          return P({ d, q: `A substance has a half-life of $${h}$ days. Starting with $${P0}$ grams, how much remains after $${t}$ days?`, a: `${num(v)}\\text{ g}`, ans: { type: 'num', value: v }, input: num(v),
            choices: mcNum(r, v, [P0 / (2 * m), P0 - P0 / 2 * m > 0 ? P0 - P0 / 2 * m : P0 / 3, P0 / 2 ** (m + 1)], (x) => `${num(x)}\\text{ g}`),
            hint: 'How many half-lives pass?',
            steps: [`Number of half-lives: $${t} \\div ${h} = ${m}$.`, `$${P0}\\left(\\tfrac12\\right)^{${m}} = ${num(v)}$ g.`] });
        })
    ] },
    { title: 'Logarithms', topics: [
      T('log-eval', 'Evaluating Logarithms',
        '$\\log_b x = y$ means $b^y = x$. So $\\log_2 8 = 3$ because $2^3 = 8$. $\\log x$ means base 10; $\\ln x$ means base $e$. $\\log_b 1 = 0$ and $\\log_b b = 1$.',
        (r, d) => {
          const b = r.pick([2, 3, 4, 5, 10]);
          let e = r.i(d === 1 ? 1 : -3, d === 1 ? 4 : 5);
          if (b === 10 && e > 3) e = 3;
          const arg = e >= 0 ? `${b ** e}` : `\\frac{1}{${b ** -e}}`;
          let q = `\\log_{${b}} ${arg}`;
          if (d === 3) {
            const bb = r.pick([4, 8, 9, 27]), root = { 4: 2, 8: 2, 9: 3, 27: 3 }[bb], pw = Math.round(Math.log(bb) / Math.log(root));
            const k = r.i(1, 5), [n, dd] = reduce(k, pw);
            return P({ d, q: `Evaluate $\\log_{${bb}} ${root ** k}$.`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(pw, k), String(k), fr(k * pw, 1)], (j) => fr(n + j, dd)), hint: `Write both as powers of $${root}$.`,
              steps: [`$${bb} = ${root}^{${pw}}$ and $${root ** k} = ${root}^{${k}}$.`, `$(${root}^{${pw}})^y = ${root}^{${k}}$ means $${pw}y = ${k}$.`, `$y = ${fr(n, dd)}$.`] });
          }
          return P({ d, q: `Evaluate $${q}$.`, a: `${e}`, ans: { type: 'num', value: e },
            choices: mcNum(r, e, [-e, b ** Math.abs(e) / b, e + 1]), hint: `${b} to what power gives ${e >= 0 ? b ** e : `1/${b ** -e}`}?`,
            steps: [`Ask: $${b}^{y} = ${arg}$.`, `$${b}^{${e}} = ${arg}$, so the answer is $${e}$.`] });
        }),
      T('log-props', 'Log Properties',
        'Product: $\\log_b(MN) = \\log_b M + \\log_b N$. Quotient: $\\log_b\\frac MN = \\log_b M - \\log_b N$. Power: $\\log_b M^k = k\\log_b M$. Change of base: $\\log_b x = \\frac{\\ln x}{\\ln b}$.',
        (r, d) => {
          const b = r.pick([2, 3, 5]);
          if (d === 1) {
            const p = r.i(1, 4), q = r.i(1, 4), op = r.bool();
            const M = b ** (op ? p : p + q), N = b ** q, v = op ? p + q : p;
            return P({ d, q: `Evaluate $\\log_{${b}} ${M} ${op ? '+' : '-'} \\log_{${b}} ${N}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [op ? p * q : p + 2 * q, op ? M + N : M / N, v + 1]),
              hint: op ? 'A sum of logs is the log of a product.' : 'A difference of logs is the log of a quotient.',
              steps: [op ? `$\\log_{${b}}(${M} \\cdot ${N}) = \\log_{${b}} ${M * N}$.` : `$\\log_{${b}}\\dfrac{${M}}{${N}} = \\log_{${b}} ${M / N}$.`, `$= ${v}$.`] });
          }
          if (d === 2) {
            const k = r.i(2, 4), correct = `${k}\\log x + \\log y - \\log z`;
            return P({ d, q: `Expand: $\\log\\left(\\dfrac{x^{${k}} y}{z}\\right)$.`, a: correct, ans: { type: 'choice' },
              choices: mc(r, correct, [`${k}\\log x \\cdot \\log y - \\log z`, `\\log x^{${k}} + \\log y + \\log z`, `${k}(\\log x + \\log y) - \\log z`]),
              hint: 'Product → sum, quotient → difference, exponent → coefficient.',
              steps: [`Quotient rule: $\\log(x^{${k}}y) - \\log z$.`, `Product rule: $\\log x^{${k}} + \\log y - \\log z$.`, `Power rule: $${correct}$.`] });
          }
          const x = r.pick([5, 7, 10, 12, 20, 30, 50]), base = r.pick([2, 3, 6]);
          const v = Math.round(Math.log(x) / Math.log(base) * 1000) / 1000;
          return P({ d, q: `Use change of base to evaluate $\\log_{${base}} ${x}$ to three decimal places.`, a: num(v, 3), ans: { type: 'num', value: v, atol: 0.00051 }, input: num(v, 3),
            choices: mcNum(r, v, [Math.round(Math.log(base) / Math.log(x) * 1000) / 1000, Math.round(Math.log10(x) * 1000) / 1000, Math.round(x / base * 1000) / 1000], (y) => num(y, 3)),
            hint: 'log_b x = ln x / ln b', steps: [`$\\log_{${base}} ${x} = \\dfrac{\\ln ${x}}{\\ln ${base}}$.`, `$\\approx ${num(v, 3)}$.`] });
        }),
      T('exp-eq', 'Exponential Equations',
        'If you can write both sides with the same base, set the exponents equal. Otherwise take a log of both sides and use the power rule to bring the exponent down.',
        (r, d) => {
          const b = r.pick([2, 3, 5]);
          if (d === 1) {
            const x = r.i(1, 5), e = x;
            return P({ d, q: `Solve: $${b}^{x} = ${b ** e}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [b ** e / b, x + 1, b * x]), hint: `Write $${b ** e}$ as a power of $${b}$.`, steps: [`$${b ** e} = ${b}^{${e}}$, so $x = ${x}$.`] });
          }
          if (d === 2) {
            const big = r.pick([[2, 4], [2, 8], [3, 9], [2, 16], [3, 27], [5, 25]]);
            const [s, B] = big, pw = Math.round(Math.log(B) / Math.log(s));
            const x = r.i(-3, 6), a = r.nz(-3, 3);
            // s^(x + a) = B^(something): s^(x+a) = s^(pw*k) -> choose k so x integer: x = pw*k - a
            const k = r.i(1, 3), X = pw * k - a;
            return P({ d, q: `Solve: $${s}^{x ${a < 0 ? '-' : '+'} ${Math.abs(a)}} = ${B}^{${k}}$.`, a: `x = ${X}`, ans: { type: 'num', value: X },
              choices: mcNum(r, X, [k - a, pw * k + a, X + pw]), hint: `Rewrite $${B}$ as a power of $${s}$.`,
              steps: [`$${B} = ${s}^{${pw}}$, so $${B}^{${k}} = ${s}^{${pw * k}}$.`, `Set exponents equal: $x ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${pw * k}$.`, `$x = ${X}$.`] });
          }
          const c = r.pick([5, 7, 10, 12, 20, 50]), k = r.pick([1, 2, 3]), m = r.pick([2, 3, 4]);
          const x = Math.round(Math.log(c / m) / (k * Math.log(b)) * 1000) / 1000;
          return P({ d, q: `Solve $${m}\\cdot ${b}^{${k === 1 ? '' : k}x} = ${c}$. Round to three decimal places.`, a: `x \\approx ${num(x, 3)}`, ans: { type: 'num', value: x, atol: 0.00051 }, input: num(x, 3),
            choices: mcNum(r, x, [Math.round(Math.log(c) / (k * Math.log(b)) * 1000) / 1000, Math.round((c / m) / (k * b) * 1000) / 1000, Math.round(Math.log(c / m) / Math.log(b) * 1000) / 1000], (y) => num(y, 3)),
            hint: 'Divide first, then take ln of both sides.',
            steps: [`Divide by $${m}$: $${b}^{${k === 1 ? '' : k}x} = ${num(c / m)}$.`, `Take ln: $${k === 1 ? '' : k}x\\ln ${b} = \\ln ${num(c / m)}$.`, `$x = \\dfrac{\\ln ${num(c / m)}}{${k === 1 ? '' : k}\\ln ${b}} \\approx ${num(x, 3)}$.`] });
        })
    ] },
    { title: 'Sequences & Probability', topics: [
      T('arithmetic', 'Arithmetic Sequences',
        'Each term adds the common difference $d$: $a_n = a_1 + (n-1)d$. The sum of the first $n$ terms is $S_n = \\frac n2(a_1 + a_n)$.',
        (r, d) => {
          const a1 = r.i(-10, 15), dd = r.nz(-6, 8), n = r.i(8, 40), an = a1 + (n - 1) * dd;
          const seq = [0, 1, 2, 3].map((k) => a1 + k * dd).join(', ');
          if (d === 1) return P({ d, q: `Find the $${n}$th term of the sequence $${seq}, \\ldots$`, a: `${an}`, ans: { type: 'num', value: an },
            choices: mcNum(r, an, [a1 + n * dd, n * dd, an - dd + 1]), hint: 'aₙ = a₁ + (n − 1)d',
            steps: [`$a_1 = ${a1}$, $d = ${dd}$.`, `$a_{${n}} = ${a1} + (${n} - 1)(${dd}) = ${an}$.`] });
          if (d === 2) {
            const S = (n * (a1 + an)) / 2;
            return P({ d, q: `Find the sum of the first $${n}$ terms of $${seq}, \\ldots$`, a: `${S}`, ans: { type: 'num', value: S },
              choices: mcNum(r, S, [n * (a1 + an), (n * (a1 + an + dd)) / 2, n * a1 + dd]), hint: 'Find the last term, then average first and last, times n.',
              steps: [`$a_{${n}} = ${a1} + ${n - 1}(${dd}) = ${an}$.`, `$S_{${n}} = \\tfrac{${n}}{2}(${a1} + ${paren(an)}) = ${S}$.`] });
          }
          const p = r.i(3, 6), q = p + r.i(3, 8), ap = a1 + (p - 1) * dd, aq = a1 + (q - 1) * dd;
          return P({ d, q: `In an arithmetic sequence, $a_{${p}} = ${ap}$ and $a_{${q}} = ${aq}$. Find $a_1$.`, a: `${a1}`, ans: { type: 'num', value: a1 },
            choices: mcNum(r, a1, [ap - p * dd, dd, a1 + dd]), hint: 'Find d from the two terms first.',
            steps: [`$d = \\dfrac{${aq} - ${paren(ap)}}{${q} - ${p}} = ${dd}$.`, `$a_1 = a_{${p}} - ${p - 1}d = ${ap} - ${paren((p - 1) * dd)} = ${a1}$.`] });
        }),
      T('geometric', 'Geometric Sequences & Series',
        'Each term multiplies by the ratio $r$: $a_n = a_1 r^{n-1}$. Finite sum: $S_n = a_1\\frac{1 - r^n}{1 - r}$. Infinite sum (only if $|r| < 1$): $S = \\frac{a_1}{1 - r}$.',
        (r, d) => {
          const a1 = r.nz(-5, 6), ratio = r.pick([2, 3, -2, -3]), n = r.i(4, 8);
          const seq = [0, 1, 2, 3].map((k) => a1 * ratio ** k).join(', ');
          if (d === 1) { const an = a1 * ratio ** (n - 1); return P({ d, q: `Find the $${n}$th term of $${seq}, \\ldots$`, a: `${an}`, ans: { type: 'num', value: an },
            choices: mcNum(r, an, [a1 * ratio ** n, a1 * ratio * (n - 1), -an]), hint: 'aₙ = a₁ rⁿ⁻¹',
            steps: [`$a_1 = ${a1}$, $r = ${ratio}$.`, `$a_{${n}} = ${a1}(${ratio})^{${n - 1}} = ${an}$.`] }); }
          if (d === 2) { const S = (a1 * (1 - ratio ** n)) / (1 - ratio); return P({ d, q: `Find the sum of the first $${n}$ terms of $${seq}, \\ldots$`, a: `${S}`, ans: { type: 'num', value: S },
            choices: mcNum(r, S, [a1 * ratio ** (n - 1), (a1 * (1 - ratio ** (n + 1))) / (1 - ratio), (a1 * (1 - ratio ** n)) / (1 + ratio)].filter(Number.isInteger)), hint: 'Sₙ = a₁(1 − rⁿ)/(1 − r)',
            steps: [`$S_{${n}} = ${a1}\\cdot\\dfrac{1 - (${ratio})^{${n}}}{1 - ${paren(ratio)}}$.`, `$= ${a1}\\cdot\\dfrac{${1 - ratio ** n}}{${1 - ratio}} = ${S}$.`] }); }
          const A = r.pick([4, 6, 8, 9, 10, 12, 18, 24]), [rn, rd] = r.pick([[1, 2], [1, 3], [2, 3], [-1, 2], [1, 4], [3, 4], [-1, 3]]);
          const [sn, sd] = reduce(A * rd, rd - rn);
          return P({ d, q: `Find the sum of the infinite geometric series with $a_1 = ${A}$ and $r = ${fr(rn, rd)}$.`, a: fr(sn, sd), ans: { type: 'num', value: sn / sd }, input: frp(sn, sd),
            choices: mc(r, fr(sn, sd), [fr(A * rd, rd + rn), fr(A * rn, rd), fr(A * (rd - rn), rd)], (j) => fr(sn + j * sd, sd)), hint: '|r| < 1, so S = a₁/(1 − r).',
            steps: [`$|r| < 1$, so the series converges.`, `$S = \\dfrac{${A}}{1 - ${rn < 0 ? `\\left(${fr(rn, rd)}\\right)` : fr(rn, rd)}} = \\dfrac{${A}}{${fr(rd - rn, rd)}} = ${fr(sn, sd)}$.`] });
        }),
      T('counting', 'Counting & Probability',
        '<b>Permutations</b> (order matters): $_nP_r = \\frac{n!}{(n-r)!}$. <b>Combinations</b> (order doesn\'t): $_nC_r = \\frac{n!}{r!(n-r)!}$. Probability = favorable ÷ total outcomes.',
        (r, d) => {
          if (d === 1) {
            const red = r.i(2, 9), blue = r.i(2, 9), green = r.i(1, 6), tot = red + blue + green;
            const pick = r.pick([['red', red], ['blue', blue], ['green', green]]);
            return P({ d, q: `A bag has $${red}$ red, $${blue}$ blue and $${green}$ green marbles. One is drawn at random. What is the probability it is ${pick[0]}?`, a: fr(pick[1], tot), ans: { type: 'num', value: pick[1] / tot }, input: frp(pick[1], tot),
              choices: mc(r, fr(pick[1], tot), [fr(pick[1], tot - pick[1]), fr(tot - pick[1], tot), fr(1, 3)], (j) => fr(pick[1] + j, tot)), hint: 'Favorable over total.',
              steps: [`Total: $${red} + ${blue} + ${green} = ${tot}$.`, `$P = \\dfrac{${pick[1]}}{${tot}}${fr(pick[1], tot) !== `\\frac{${pick[1]}}{${tot}}` ? ` = ${fr(pick[1], tot)}` : ''}$.`] });
          }
          if (d === 2) {
            const n = r.i(6, 12), k = r.i(2, 4), order = r.bool();
            const v = order ? nPr(n, k) : nCr(n, k);
            const ctx = order ? `In how many ways can a 1st, 2nd${k > 2 ? ', 3rd' : ''}${k > 3 ? ' and 4th' : ''} place be awarded among $${n}$ runners?` : `How many ways can a committee of $${k}$ be chosen from $${n}$ people?`;
            return P({ d, q: ctx, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [order ? nCr(n, k) : nPr(n, k), n ** k, n * k]), hint: order ? 'Order matters: permutation.' : 'Order does not matter: combination.',
              steps: order ? [`Order matters, so use $_{${n}}P_{${k}} = \\dfrac{${n}!}{${n - k}!}$.`, `$= ${Array.from({ length: k }, (_, i) => n - i).join(' \\cdot ')} = ${v}$.`]
                : [`Order doesn't matter: $_{${n}}C_{${k}} = \\dfrac{${n}!}{${k}!\\,${n - k}!}$.`, `$= \\dfrac{${Array.from({ length: k }, (_, i) => n - i).join(' \\cdot ')}}{${k}!} = ${v}$.`] });
          }
          const red = r.i(3, 7), blue = r.i(3, 7), tot = red + blue;
          const [n, dd] = reduce(red * (red - 1), tot * (tot - 1));
          return P({ d, q: `A box has $${red}$ red and $${blue}$ blue cards. Two are drawn without replacement. What is the probability both are red?`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
            choices: mc(r, fr(n, dd), [fr(red * red, tot * tot), fr(red * (red - 1), tot * tot), fr(2 * red, tot)], (j) => fr(n + j, dd)), hint: 'Multiply: the second draw has one fewer card.',
            steps: [`First red: $\\dfrac{${red}}{${tot}}$. Second red: $\\dfrac{${red - 1}}{${tot - 1}}$.`, `$P = \\dfrac{${red}}{${tot}} \\cdot \\dfrac{${red - 1}}{${tot - 1}} = ${fr(n, dd)}$.`] });
        })
    ] }
  ]
};
