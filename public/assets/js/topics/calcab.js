import { P, mc, mcNum, mcSet, fr, frp, num, poly, polyp, term, sgn, lin, paren, reduce, gcd } from './kit.js';

const T = (id, title, summary, gen) => ({ id: `calcab.${id}`, title, summary, gen });
// derivative of coefficient list (highest first)
const deriv = (co) => co.slice(0, -1).map((c, i) => c * (co.length - 1 - i));
const evalPoly = (co, x) => co.reduce((acc, c) => acc * x + c, 0);
const coefX = (c, v = 'x') => (c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`);
const coefXp = (c, v = 'x') => (c === 1 ? v : c === -1 ? `-${v}` : `${c}*${v}`);

export default {
  id: 'calcab', name: 'Calculus AB', short: 'Calc AB', color: 'var(--c-calcab)',
  blurb: 'Limits, derivatives and their applications, and integrals through u-substitution.',
  units: [
    { title: 'Limits & Continuity', topics: [
      T('limits', 'Evaluating Limits',
        'Try direct substitution first. If you get $\\frac00$, factor and cancel, rationalize with a conjugate, or use $\\lim_{x\\to0}\\frac{\\sin x}{x} = 1$.',
        (r, d) => {
          if (d === 1) {
            const a = r.nz(-6, 6), b = r.nz(-6, 6), v = a + b;
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to ${a}} \\dfrac{${poly([1, b - a, -a * b])}}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [a - b, b, 0]), hint: 'Factor the numerator; one factor cancels.',
              steps: [`Substitution gives $\\frac00$.`, `Factor: $\\dfrac{(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})(x ${b < 0 ? '-' : '+'} ${Math.abs(b)})}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}}$.`, `Cancel and substitute: $${a} + ${paren(b)} = ${v}$.`] });
          }
          if (d === 2) {
            const k = r.i(2, 9), m = r.i(1, 6);
            const [n, dd] = reduce(k, m);
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to 0} \\dfrac{\\sin(${k}x)}{${m === 1 ? '' : m}x}$.`, a: fr(n, dd), ans: { type: 'num', value: k / m }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), ['0', fr(m, k), '1'], (j) => fr(n + j, dd)), hint: 'Rewrite to use sin(u)/u → 1.',
              steps: [`$\\dfrac{\\sin(${k}x)}{${m === 1 ? '' : m}x} = \\dfrac{${k}}{${m}} \\cdot \\dfrac{\\sin(${k}x)}{${k}x}$.`, `As $x\\to0$, $\\dfrac{\\sin(${k}x)}{${k}x} \\to 1$.`, `Limit $= ${fr(n, dd)}$.`] });
          }
          const a = r.pick([1, 4, 9, 16]), s = Math.sqrt(a), c = r.i(1, 5);
          // lim x->a (x - a)/(sqrt(x) - s) = 2s ; scaled by c
          return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to ${a}} \\dfrac{${c === 1 ? '' : c}(x - ${a})}{\\sqrt{x} - ${s}}$.`, a: `${2 * s * c}`, ans: { type: 'num', value: 2 * s * c },
            choices: mcNum(r, 2 * s * c, [s * c, 0, c / (2 * s)]), hint: 'Multiply by the conjugate √x + ' + s + '.',
            steps: [`Multiply top and bottom by $\\sqrt x + ${s}$.`, `Bottom: $x - ${a}$, which cancels: $${c === 1 ? '' : c}(\\sqrt x + ${s})$.`, `Substitute: $${c === 1 ? '' : c}(${s} + ${s}) = ${2 * s * c}$.`] });
        }),
      T('limits-inf', 'Limits at Infinity',
        'For rational functions as $x\\to\\pm\\infty$, compare degrees: top smaller → $0$; equal → ratio of leading coefficients; top bigger → $\\pm\\infty$ (no finite limit).',
        (r, d) => {
          const m = r.nz(-9, 9), n = r.nz(-9, 9);
          const kind = d === 1 ? 'eq' : d === 2 ? r.pick(['lt', 'eq']) : r.pick(['gt', 'lt', 'eq', 'root']);
          if (kind === 'root') {
            const a = r.pick([4, 9, 16, 25]), b = r.i(1, 9), c = r.nz(-5, 5);
            const s = Math.sqrt(a);
            const [vn, vd] = reduce(s, b);
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to\\infty} \\dfrac{\\sqrt{${a}x^2 ${sgn(c).trim()}}}{${b}x ${sgn(r.nz(-5, 5)).trim()}}$.`, a: fr(vn, vd), ans: { type: 'num', value: s / b }, input: frp(vn, vd),
              choices: mc(r, fr(vn, vd), [fr(a, b), '0', '\\infty'], (j) => fr(vn + j * vd, vd)), hint: '√(ax²) behaves like √a · x for large x.',
              steps: [`For large $x$, $\\sqrt{${a}x^2 ${sgn(c).trim()}} \\approx ${s}x$.`, `Ratio of leading terms: $\\dfrac{${s}x}{${b}x} = ${fr(vn, vd)}$.`] });
          }
          const top = kind === 'lt' ? poly([m, r.i(-5, 5)]) : kind === 'eq' ? poly([m, r.i(-5, 5), r.i(-9, 9)]) : poly([m, 0, r.i(-5, 5), 1]);
          const bottom = poly([n, r.i(-5, 5), r.nz(-9, 9)]);
          const [hn, hd] = reduce(m, n);
          if (kind === 'gt') {
            const sgnv = m / n > 0 ? '\\infty' : '-\\infty';
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to\\infty} \\dfrac{${top}}{${bottom}}$.`, a: sgnv, ans: { type: 'choice' },
              choices: mc(r, sgnv, [sgnv === '\\infty' ? '-\\infty' : '\\infty', '0', fr(hn, hd)]), hint: 'Top degree is bigger.',
              steps: [`Degree $3$ over degree $2$: the function grows without bound.`, `Sign of $\\frac{${m}x^3}{${n}x^2} = \\frac{${m}}{${n}}x$ for large $x$ gives $${sgnv}$.`] });
          }
          const v = kind === 'lt' ? 0 : hn / hd, t = kind === 'lt' ? '0' : fr(hn, hd);
          return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to\\infty} \\dfrac{${top}}{${bottom}}$.`, a: t, ans: { type: 'num', value: v }, input: kind === 'lt' ? '0' : frp(hn, hd),
            choices: mc(r, t, ['0', fr(hn, hd), fr(n, m), '\\infty'], (j) => fr(hn + j, hd)), hint: 'Compare degrees.',
            steps: kind === 'lt' ? ['The denominator has the higher degree, so the fraction goes to $0$.'] : [`Equal degrees: divide leading coefficients.`, `$\\dfrac{${m}}{${n}} = ${t}$.`] });
        }),
      T('continuity', 'Continuity',
        '$f$ is continuous at $c$ when $f(c)$ exists and $\\lim_{x\\to c} f(x) = f(c)$. For a piecewise function, make the left and right pieces meet at the break point.',
        (r, d) => {
          const c = r.nz(-4, 4), a = r.nz(-4, 4), b = r.i(-6, 6);
          if (d < 3) {
            const left = d === 1 ? [a, b] : [r.nz(-2, 2), a, b];
            const L = evalPoly(left, c);
            const m = r.nz(-4, 4);
            // right piece: m x + k  → k = L - m c
            const k = L - m * c;
            return P({ d, q: `Find $k$ so that $f(x) = \\begin{cases} ${poly(left)}, & x < ${c} \\\\ ${coefX(m)} + k, & x \\ge ${c} \\end{cases}$ is continuous.`, a: `k = ${k}`, ans: { type: 'num', value: k },
              choices: mcNum(r, k, [L + m * c, L, -k]), hint: 'Make both pieces equal at x = ' + c + '.',
              steps: [`Left piece at $x = ${c}$: $${L}$.`, `Right piece at $x = ${c}$: $${m * c} + k$.`, `Set equal: $${m * c} + k = ${L}$, so $k = ${k}$.`] });
          }
          // k x^2 on left, 2x + k on right?  kc^2 = m c + b0  → k = (m c + b0)/c^2 choose ints
          const m = r.nz(-4, 4), kk = r.nz(-4, 4);
          const b0 = kk * c * c - m * c;
          return P({ d, q: `Find $k$ so that $g(x) = \\begin{cases} kx^2, & x \\le ${c} \\\\ ${coefX(m)}${sgn(b0)}, & x > ${c} \\end{cases}$ is continuous.`, a: `k = ${kk}`, ans: { type: 'num', value: kk },
            choices: mcNum(r, kk, [-kk, (m * c + b0) / c, kk + 1].filter(Number.isInteger)), hint: 'Both pieces must give the same value at x = ' + c + '.',
            steps: [`Left: $k(${c})^2 = ${c * c}k$.`, `Right: $${m}(${c})${sgn(b0)} = ${m * c + b0}$.`, `$${c * c}k = ${m * c + b0}$, so $k = ${kk}$.`] });
        })
    ] },
    { title: 'Derivative Rules', topics: [
      T('power-rule', 'Power Rule',
        '$\\frac{d}{dx}x^n = nx^{n-1}$ for any real $n$. Constants vanish; constant multiples and sums pass through. Rewrite roots and fractions as powers first: $\\sqrt x = x^{1/2}$, $\\frac1{x^2} = x^{-2}$.',
        (r, d) => {
          if (d < 3) {
            const deg = d === 1 ? 2 : r.i(3, 5);
            const co = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? r.nz(-6, 6) : r.i(-9, 9)));
            const dc = deriv(co), t = poly(dc);
            return P({ d, q: `Find $f'(x)$ if $f(x) = ${poly(co)}$.`, a: `f'(x) = ${t}`, ans: { type: 'expr', value: polyp(dc) }, input: polyp(dc),
              choices: mc(r, `f'(x) = ${t}`, [`f'(x) = ${poly(co.slice(0, -1))}`, `f'(x) = ${poly(dc.map((c, i) => (i === 0 ? c / (deg) : c)))}`, `f'(x) = ${poly([...dc.slice(0, -1), dc[dc.length - 1] + co[co.length - 1]])}`], (j) => `f'(x) = ${poly([dc[0] + j, ...dc.slice(1)])}`),
              hint: 'Bring the exponent down, then subtract 1 from it.',
              steps: co.slice(0, -1).map((c, i) => `$\\frac{d}{dx}\\left(${poly([c, ...Array(co.length - 1 - i).fill(0)])}\\right) = ${poly([dc[i], ...Array(co.length - 2 - i).fill(0)])}$`).concat([`The constant $${co[co.length - 1]}$ has derivative $0$. Result: $f'(x) = ${t}$.`]) });
          }
          const a = r.nz(-6, 6) * 2, b = r.nz(-5, 5);
          // f = a sqrt(x) + b / x  -> f' = a/(2 sqrt x) - b/x^2
          const t = `${fr(a, 2) === '1' ? '' : fr(a, 2)}x^{-1/2}${b > 0 ? ' - ' : ' + '}${Math.abs(b)}x^{-2}`;
          const tex = `f'(x) = \\dfrac{${a / 2}}{\\sqrt{x}} ${b > 0 ? '-' : '+'} \\dfrac{${Math.abs(b)}}{x^2}`;
          return P({ d, q: `Find $f'(x)$ if $f(x) = ${a}\\sqrt{x} ${b < 0 ? '-' : '+'} \\dfrac{${Math.abs(b)}}{x}$.`, a: tex, ans: { type: 'expr', value: `${a / 2}/sqrt(x) - (${b})/x^2` }, input: `${a / 2}/sqrt(x) - (${b})/x^2`,
            choices: mc(r, tex, [`f'(x) = \\dfrac{${a}}{\\sqrt{x}} ${b > 0 ? '-' : '+'} \\dfrac{${Math.abs(b)}}{x^2}`, `f'(x) = \\dfrac{${a / 2}}{\\sqrt{x}} ${b > 0 ? '+' : '-'} \\dfrac{${Math.abs(b)}}{x^2}`, `f'(x) = ${a / 2}\\sqrt{x} ${b > 0 ? '-' : '+'} \\dfrac{${Math.abs(b)}}{x}`]),
            hint: 'Rewrite as powers: √x = x^(1/2), 1/x = x^(−1).',
            steps: [`Rewrite: $f(x) = ${a}x^{1/2} ${b < 0 ? '-' : '+'} ${Math.abs(b)}x^{-1}$.`, `Differentiate: $${a}\\cdot\\tfrac12 x^{-1/2} ${b < 0 ? '+' : '-'} ${Math.abs(b)}x^{-2}$.`, `$${tex}$.`] });
        }),
      T('product-quotient', 'Product & Quotient Rules',
        'Product: $(uv)\' = u\'v + uv\'$. Quotient: $\\left(\\frac uv\\right)\' = \\frac{u\'v - uv\'}{v^2}$ ("low d-high minus high d-low, over low squared").',
        (r, d) => {
          const a = r.nz(-5, 5), b = r.nz(-6, 6), c = r.nz(-4, 4), e = r.nz(-6, 6);
          if (d === 1) {
            // (ax + b)(cx + e) evaluate derivative at point
            const x0 = r.i(-3, 3), v = a * (c * x0 + e) + c * (a * x0 + b);
            return P({ d, q: `Let $f(x) = (${lin(a, b)})(${lin(c, e)})$. Use the product rule to find $f'(${x0})$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [a * c, a * (c * x0 + e) - c * (a * x0 + b), (a * x0 + b) * (c * x0 + e)]), hint: "u'v + uv'",
              steps: [`$u = ${lin(a, b)}$, $u' = ${a}$; $v = ${lin(c, e)}$, $v' = ${c}$.`, `$f'(x) = ${a}(${lin(c, e)}) + ${paren(c)}(${lin(a, b)})$.`, `$f'(${x0}) = ${a}(${c * x0 + e}) + ${paren(c)}(${a * x0 + b}) = ${v}$.`] });
          }
          if (d === 2) {
            const n = r.i(2, 4), k = r.nz(-5, 5);
            const fn = r.pick(['e^x', '\\sin x', '\\ln x']);
            const fd = { 'e^x': 'e^x', '\\sin x': '\\cos x', '\\ln x': '\\frac{1}{x}' }[fn];
            const fp = { 'e^x': 'exp(x)', '\\sin x': 'sin(x)', '\\ln x': 'log(x)' }[fn];
            const fdp = { 'e^x': 'exp(x)', '\\sin x': 'cos(x)', '\\ln x': '1/x' }[fn];
            const tex = `${n * k}x^{${n - 1}}${fn} + ${coefX(k, `x^{${n}}`)}${fd === '\\frac{1}{x}' ? '\\cdot\\frac{1}{x}' : fd}`;
            const val = `${n * k}*x^${n - 1}*${fp} + ${k}*x^${n}*${fdp}`;
            return P({ d, q: `Differentiate $f(x) = ${coefX(k, `x^{${n}}`)}${fn}$.`, a: `f'(x) = ${tex}`, ans: { type: 'expr', value: val }, input: val,
              choices: mc(r, `f'(x) = ${tex}`, [`f'(x) = ${n * k}x^{${n - 1}}${fd === '\\frac{1}{x}' ? '\\cdot\\frac{1}{x}' : fd}`, `f'(x) = ${n * k}x^{${n - 1}}${fn} - ${coefX(k, `x^{${n}}`)}${fd === '\\frac{1}{x}' ? '\\cdot\\frac{1}{x}' : fd}`, `f'(x) = ${coefX(k, `x^{${n}}`)}${fd === '\\frac{1}{x}' ? '\\cdot\\frac{1}{x}' : fd}`]),
              hint: 'Product rule: derivative of the first times the second, plus the first times the derivative of the second.',
              steps: [`$u = ${coefX(k, `x^{${n}}`)}$, $u' = ${n * k}x^{${n - 1}}$; $v = ${fn}$, $v' = ${fd}$.`, `$f'(x) = ${tex}$.`] });
          }
          // quotient (ax + b)/(cx + e)  -> (a e - b c)/(cx+e)^2
          if (a * e - b * c === 0) return null;
          const num0 = a * e - b * c;
          const tex = `\\dfrac{${num0}}{(${lin(c, e)})^2}`;
          return P({ d, q: `Differentiate $f(x) = \\dfrac{${lin(a, b)}}{${lin(c, e)}}$.`, a: `f'(x) = ${tex}`, ans: { type: 'expr', value: `(${num0})/(${c}*x + ${e})^2` }, input: `${num0}/(${c}x + ${e})^2`,
            choices: mc(r, `f'(x) = ${tex}`, [`f'(x) = \\dfrac{${-num0}}{(${lin(c, e)})^2}`, `f'(x) = ${fr(a, c)}`, `f'(x) = \\dfrac{${a * e + b * c}}{(${lin(c, e)})^2}`], (j) => `f'(x) = \\dfrac{${num0 + j}}{(${lin(c, e)})^2}`),
            hint: 'Low d-high minus high d-low, over low squared.',
            steps: [`$f'(x) = \\dfrac{${a}(${lin(c, e)}) - (${lin(a, b)})(${c})}{(${lin(c, e)})^2}$.`, `Numerator: $${poly([a * c, a * e])} - (${poly([a * c, b * c])}) = ${num0}$.`, `$f'(x) = ${tex}$.`] });
        }),
      T('chain-rule', 'Chain Rule',
        '$\\frac{d}{dx}f(g(x)) = f\'(g(x))\\cdot g\'(x)$: derivative of the outside (inside left alone) times the derivative of the inside.',
        (r, d) => {
          const a = r.nz(-5, 5), b = r.nz(-6, 6);
          if (d === 1) {
            const n = r.i(2, 6);
            const tex = `${n * a}(${lin(a, b)})^{${n - 1}}`;
            const val = `${n * a}*(${a}*x + ${b})^${n - 1}`;
            return P({ d, q: `Differentiate $f(x) = (${lin(a, b)})^{${n}}$.`, a: `f'(x) = ${tex}`, ans: { type: 'expr', value: val }, input: val,
              choices: mc(r, `f'(x) = ${tex}`, [`f'(x) = ${n}(${lin(a, b)})^{${n - 1}}`, `f'(x) = ${n * a}(${lin(a, b)})^{${n}}`, `f'(x) = ${a}(${lin(a, b)})^{${n - 1}}`], (j) => `f'(x) = ${n * a + j}(${lin(a, b)})^{${n - 1}}`),
              hint: 'Power rule on the outside, then multiply by the derivative of the inside.',
              steps: [`Outside: $u^{${n}} \\to ${n}u^{${n - 1}}$. Inside: $u = ${lin(a, b)}$, $u' = ${a}$.`, `$f'(x) = ${n}(${lin(a, b)})^{${n - 1}} \\cdot ${paren(a)} = ${tex}$.`] });
          }
          if (d === 2) {
            const k = r.nz(-5, 5), fn = r.pick(['sin', 'cos', 'exp']);
            const inner = `${coefX(k, 'x^2')}`;
            const innerP = `${k}*x^2`;
            const dk = 2 * k;
            const spec = { sin: ['\\sin', '\\cos', 1, 'cos'], cos: ['\\cos', '\\sin', -1, 'sin'], exp: ['e', 'e', 1, 'exp'] }[fn];
            const wrap = (f) => (f === 'e' ? `e^{${inner}}` : `${f}(${inner})`);
            const [f0, od, sg, odp] = spec;
            const correct = `${coefX(sg * dk)}${wrap(od)}`;
            const val = `${sg * dk}*x*${odp}(${innerP})`;
            return P({ d, q: `Differentiate $f(x) = ${wrap(f0)}$.`, a: `f'(x) = ${correct}`, ans: { type: 'expr', value: val }, input: val,
              choices: mc(r, `f'(x) = ${correct}`, [`f'(x) = ${sg < 0 ? '-' : ''}${wrap(od)}`, `f'(x) = ${coefX(-sg * dk)}${wrap(od)}`, `f'(x) = ${sg * dk}${wrap(od)}`, `f'(x) = ${coefX(sg * k)}${wrap(od)}`]),
hint: 'Differentiate the outer function, keep the inside, multiply by the inside\'s derivative.',
              steps: [`Inside: $u = ${inner}$, $u' = ${coefX(dk)}$.`, `Outside: the derivative of $${f0 === 'e' ? 'e^u' : f0 + ' u'}$ is $${sg < 0 ? '-' : ''}${od === 'e' ? 'e^u' : od + ' u'}$.`, `Multiply: $f'(x) = ${correct}$.`] });
          }
          const n = r.i(2, 4), c = r.nz(-4, 4);
          // sqrt(ax^n + c)
          const tex = `\\dfrac{${n * a}x^{${n - 1}}}{2\\sqrt{${coefX(a, `x^{${n}}`)}${sgn(c)}}}`;
          const val = `${n * a}*x^${n - 1}/(2*sqrt(${a}*x^${n} + ${c}))`;
          return P({ d, q: `Differentiate $f(x) = \\sqrt{${coefX(a, `x^{${n}}`)}${sgn(c)}}$.`, a: `f'(x) = ${tex}`, ans: { type: 'expr', value: val }, input: val,
            choices: mc(r, `f'(x) = ${tex}`, [`f'(x) = \\dfrac{1}{2\\sqrt{${coefX(a, `x^{${n}}`)}${sgn(c)}}}`, `f'(x) = \\dfrac{${n * a}x^{${n - 1}}}{\\sqrt{${coefX(a, `x^{${n}}`)}${sgn(c)}}}`, `f'(x) = \\tfrac12\\sqrt{${n * a}x^{${n - 1}}}`]),
            hint: 'Write as (inside)^(1/2).',
            steps: [`$f(x) = (${coefX(a, `x^{${n}}`)}${sgn(c)})^{1/2}$.`, `$f'(x) = \\tfrac12(${coefX(a, `x^{${n}}`)}${sgn(c)})^{-1/2}\\cdot ${n * a}x^{${n - 1}}$.`, `$= ${tex}$.`] });
        })
    ] },
    { title: 'More Derivatives', topics: [
      T('transcendental', 'Trig, Exp & Log Derivatives',
        '$(\\sin x)\' = \\cos x$, $(\\cos x)\' = -\\sin x$, $(\\tan x)\' = \\sec^2 x$, $(e^x)\' = e^x$, $(a^x)\' = a^x\\ln a$, $(\\ln x)\' = \\frac1x$.',
        (r, d) => {
          if (d === 1) {
            const items = [
              ['\\sin x', '\\cos x', 'cos(x)', ['-\\cos x', '-\\sin x', '\\sec^2 x']],
              ['\\cos x', '-\\sin x', '-sin(x)', ['\\sin x', '\\cos x', '-\\cos x']],
              ['\\tan x', '\\sec^2 x', 'sec(x)^2', ['\\sec x\\tan x', '\\cot x', '-\\csc^2 x']],
              ['e^x', 'e^x', 'exp(x)', ['xe^{x-1}', '\\ln x', 'e']],
              ['\\ln x', '\\frac{1}{x}', '1/x', ['\\frac{1}{x^2}', 'e^x', 'x\\ln x']]
            ];
            const k = r.nz(-6, 6);
            const [f, fd, fdp, wr] = r.pick(items);
            const t = `${coefX(k, '')}${fd}`.replace(/^(-?)1?\\frac/, '$1\\frac').replace(/^--/, '');
            const neg = (s) => (s.startsWith('-') ? s.slice(1) : `-${s}`);
            const scale = (s) => (k === 1 ? s : k === -1 ? neg(s) : `${k}${s}`);
            const shown = scale(fd), wrongs = wr.map(scale);
            return P({ d, q: `Differentiate $f(x) = ${scale(f)}$.`, a: `f'(x) = ${shown}`, ans: { type: 'expr', value: `${k}*${fdp}` }, input: `${k}*${fdp}`,
              choices: mc(r, `f'(x) = ${shown}`, wrongs.map((w) => `f'(x) = ${w}`)), hint: 'Use the basic derivative table.',
              steps: [`$\\frac{d}{dx}${f} = ${fd}$.`, `Multiply by the constant $${k}$: $${shown}$.`] });
          }
          if (d === 2) {
            const a = r.pick([2, 3, 5, 10]), k = r.i(2, 5);
            const tex = `${k}\\cdot ${a}^{${k}x}\\ln ${a}`;
            return P({ d, q: `Differentiate $f(x) = ${a}^{${k}x}$.`, a: `f'(x) = ${tex}`, ans: { type: 'expr', value: `${k}*${a}^(${k}*x)*log(${a})` }, input: `${k}*${a}^(${k}x)*ln(${a})`,
              choices: mc(r, `f'(x) = ${tex}`, [`f'(x) = ${k}x\\cdot ${a}^{${k}x - 1}`, `f'(x) = ${a}^{${k}x}\\ln ${a}`, `f'(x) = ${k}\\cdot ${a}^{${k}x}`]),
              hint: '(aᵘ)′ = aᵘ ln a · u′',
              steps: [`$\\frac{d}{dx}a^u = a^u \\ln a \\cdot u'$ with $u = ${k}x$.`, `$f'(x) = ${a}^{${k}x}\\ln ${a} \\cdot ${k}$.`] });
          }
          const a = r.i(2, 6), b = r.nz(-5, 5);
          const tex = `\\dfrac{${2 * a}x}{${coefX(a, 'x^2')}${sgn(b)}}`;
          if (a * 1 + b <= 0) return null;
          return P({ d, q: `Differentiate $f(x) = \\ln(${coefX(a, 'x^2')}${sgn(b)})$.`, a: `f'(x) = ${tex}`, ans: { type: 'expr', value: `${2 * a}*x/(${a}*x^2 + ${b})` }, input: `${2 * a}x/(${a}x^2 + ${b})`,
            choices: mc(r, `f'(x) = ${tex}`, [`f'(x) = \\dfrac{1}{${coefX(a, 'x^2')}${sgn(b)}}`, `f'(x) = \\dfrac{${2 * a}x}{${coefX(a, 'x^2')}}`, `f'(x) = ${2 * a}x\\ln(${coefX(a, 'x^2')}${sgn(b)})`]),
            hint: "(ln u)′ = u′/u",
            steps: [`$u = ${coefX(a, 'x^2')}${sgn(b)}$, $u' = ${2 * a}x$.`, `$f'(x) = \\dfrac{u'}{u} = ${tex}$.`] });
        }),
      T('tangent', 'Tangent Lines',
        'The tangent line at $x = a$ has slope $f\'(a)$ and passes through $(a, f(a))$: $y - f(a) = f\'(a)(x - a)$.',
        (r, d) => {
          const co = d === 1 ? [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6)] : [r.nz(-2, 2), r.i(-3, 3), r.i(-5, 5), r.i(-6, 6)];
          const a = r.i(-3, 3), fa = evalPoly(co, a), m = evalPoly(deriv(co), a), b = fa - m * a;
          if (d === 3) {
            // where is tangent horizontal? quadratic derivative roots: use quadratic f
            const p = r.nz(-4, 4), k = r.nz(-3, 3), c0 = r.i(-6, 6);
            // f = k x^2 - 2kp x + c0 → f' = 2k(x - p) → horizontal at x = p
            const f = [k, -2 * k * p, c0];
            const yv = evalPoly(f, p);
            return P({ d, q: `At what point is the tangent line to $f(x) = ${poly(f)}$ horizontal?`, a: `(${p}, ${yv})`, ans: { type: 'tuple', value: [p, yv] },
              choices: mc(r, `(${p}, ${yv})`, [`(${-p}, ${evalPoly(f, -p)})`, `(0, ${c0})`, `(${p}, 0)`], (j) => `(${p + j}, ${evalPoly(f, p + j)})`), hint: 'Horizontal tangent: f′(x) = 0.',
              steps: [`$f'(x) = ${poly(deriv(f))}$.`, `$f'(x) = 0 \\Rightarrow x = ${p}$.`, `$f(${p}) = ${yv}$, so the point is $(${p}, ${yv})$.`] });
          }
          const t = `y = ${lin(m, b)}`;
          return P({ d, q: `Find the equation of the tangent line to $f(x) = ${poly(co)}$ at $x = ${a}$.`, a: t, ans: { type: 'expr', value: polyp([m, b]) }, input: `y = ${polyp([m, b])}`,
            choices: mc(r, t, [`y = ${lin(m, fa)}`, `y = ${lin(fa, b)}`, `y = ${lin(m, fa + m * a)}`], (j) => `y = ${lin(m + j, b)}`),
            hint: 'Find the point and the slope f′(a).',
            steps: [`Point: $f(${a}) = ${fa}$.`, `$f'(x) = ${poly(deriv(co))}$, so the slope is $f'(${a}) = ${m}$.`, `$y - ${paren(fa)} = ${m}(x - ${paren(a)})$, which gives $${t}$.`] });
        }),
      T('implicit', 'Implicit Differentiation',
        'Differentiate both sides with respect to $x$, treating $y$ as a function of $x$: every $y$ term picks up a factor $\\frac{dy}{dx}$. Then solve for $\\frac{dy}{dx}$.',
        (r, d) => {
          if (d === 1) {
            // x^2 + y^2 = R^2 at (a,b): dy/dx = -x/y
            const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]);
            const x0 = a * r.sign(), y0 = b * r.sign();
            const [n, dd] = reduce(-x0, y0);
            return P({ d, q: `Find $\\frac{dy}{dx}$ for $x^2 + y^2 = ${c * c}$ at the point $(${x0}, ${y0})$.`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(x0, y0), fr(-y0, x0), fr(y0, x0)], (j) => fr(n + j, dd)), hint: '2x + 2y·y′ = 0',
              steps: [`$2x + 2y\\frac{dy}{dx} = 0$.`, `$\\frac{dy}{dx} = -\\frac{x}{y}$.`, `At $(${x0}, ${y0})$: $\\frac{dy}{dx} = -\\frac{${x0}}{${paren(y0)}} = ${fr(n, dd)}$.`] });
          }
          // x^2 + k x y + y^2 = C at point (x0, y0): dy/dx = -(2x + k y)/(k x + 2y)
          const k = r.nz(-3, 3), x0 = r.nz(-3, 3), y0 = r.nz(-3, 3);
          const C = x0 * x0 + k * x0 * y0 + (d === 3 ? y0 ** 3 : y0 * y0);
          const top = -(2 * x0 + k * y0), bot = k * x0 + (d === 3 ? 3 * y0 * y0 : 2 * y0);
          if (bot === 0) return null;
          const [n, dd] = reduce(top, bot);
          const ypow = d === 3 ? 'y^3' : 'y^2';
          return P({ d, q: `Find $\\frac{dy}{dx}$ at $(${x0}, ${y0})$ for the curve $x^2 ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}xy + ${ypow} = ${C}$.`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
            choices: mc(r, fr(n, dd), [fr(-top, bot), fr(bot, top), fr(-(2 * x0), bot)], (j) => fr(n + j, dd)), hint: 'Use the product rule on the xy term.',
            steps: [`Differentiate: $2x ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}\\left(y + x\\frac{dy}{dx}\\right) + ${d === 3 ? '3y^2' : '2y'}\\frac{dy}{dx} = 0$.`, `$\\frac{dy}{dx}\\left(${coefX(k)} + ${d === 3 ? '3y^2' : '2y'}\\right) = -(2x ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}y)$.`, `At $(${x0}, ${y0})$: $\\frac{dy}{dx} = \\dfrac{${top}}{${bot}} = ${fr(n, dd)}$.`] });
        })
    ] },
    { title: 'Applications of Derivatives', topics: [
      T('related-rates', 'Related Rates',
        'Write an equation linking the quantities, differentiate both sides with respect to time $t$, then substitute the known values <b>after</b> differentiating.',
        (r, d) => {
          if (d === 1) {
            const rate = r.i(2, 9), rad = r.i(2, 12);
            const v = 2 * rad * rate;
            return P({ d, q: `The radius of a circle grows at $${rate}$ cm/s. How fast is the area growing when $r = ${rad}$ cm? Answer in terms of $\\pi$.`, a: `${v}\\pi`, ans: { type: 'num', value: v * Math.PI }, input: `${v}pi`,
              choices: mc(r, `${v}\\pi`, [`${rad * rad * rate}\\pi`, `${2 * rate}\\pi`, `${rad * rate}\\pi`], (j) => `${v + j}\\pi`), hint: 'A = πr², so dA/dt = 2πr · dr/dt.',
              steps: [`$A = \\pi r^2$.`, `$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$.`, `$= 2\\pi(${rad})(${rate}) = ${v}\\pi$ cm²/s.`] });
          }
          if (d === 2) {
            const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]), rate = r.i(1, 5);
            // ladder: x^2 + y^2 = c^2, x = a, dx/dt = rate → dy/dt = -x/y * rate
            const [n, dd] = reduce(-a * rate, b);
            return P({ d, q: `A $${c}$ ft ladder leans against a wall. Its base slides away at $${rate}$ ft/s. How fast is the top sliding down the wall (give $\\frac{dy}{dt}$) when the base is $${a}$ ft from the wall?`, a: `${fr(n, dd)}`, ans: { type: 'num', value: n / dd }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(a * rate, b), fr(-b * rate, a), fr(-rate, 1)], (j) => fr(n + j, dd)), hint: 'x² + y² = L²; differentiate with respect to t.',
              steps: [`$x^2 + y^2 = ${c * c}$. When $x = ${a}$, $y = ${b}$.`, `$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$.`, `$\\frac{dy}{dt} = -\\frac{x}{y}\\frac{dx}{dt} = -\\frac{${a}}{${b}}(${rate}) = ${fr(n, dd)}$ ft/s.`] });
          }
          const rate = r.i(2, 9), rad = r.i(2, 6);
          // sphere: dV/dt = 4 pi r^2 dr/dt → dr/dt = rate / (4 pi r^2)
          const [n, dd] = reduce(rate, 4 * rad * rad);
          return P({ d, q: `Air is pumped into a sphere at $${rate}$ cm³/s. How fast is the radius increasing when $r = ${rad}$ cm?`, a: `\\frac{${n}}{${dd}\\pi}`, ans: { type: 'num', value: n / (dd * Math.PI) }, input: `${n}/(${dd}pi)`,
            choices: mc(r, `\\frac{${n}}{${dd}\\pi}`, [`\\frac{${rate}}{${4 * rad * rad * rad}\\pi}`, `\\frac{${dd}}{${n}\\pi}`, `${4 * rad * rad * rate}\\pi`], (j) => `\\frac{${n}}{${dd + j}\\pi}`), hint: 'V = (4/3)πr³',
            steps: [`$\\frac{dV}{dt} = 4\\pi r^2\\frac{dr}{dt}$.`, `$${rate} = 4\\pi(${rad})^2\\frac{dr}{dt}$.`, `$\\frac{dr}{dt} = \\frac{${rate}}{${4 * rad * rad}\\pi} = \\frac{${n}}{${dd}\\pi}$ cm/s.`] });
        }),
      T('extrema', 'Critical Points & Extrema',
        'Critical points: where $f\'(x) = 0$ or is undefined. For absolute extrema on $[a, b]$, compare $f$ at the critical points and the endpoints (the <b>closed interval method</b>).',
        (r, d) => {
          // f' = k (x - p)(x - q) -> f = k(x^3/3 - (p+q)x^2/2 + pq x) + c ; choose k = 3 * 2 = 6 so ints
          const p = r.i(-4, 2), q = p + r.i(1, 5), k = r.pick([1, -1]) * 6;
          const f = [k / 3, (-k * (p + q)) / 2, k * p * q, r.i(-5, 5)];
          if (d === 1) {
            const fmt = (vs) => (vs.length === 1 ? `x = ${vs[0]}` : `x = ${Math.min(...vs)} \\text{ and } x = ${Math.max(...vs)}`);
            const M = mcSet(r, [p, q], [[-p, -q], [p + q], [p, -q], [-p, q]], fmt, (j) => [p + j, q + j]);
            const t = M.a;
            return P({ d, q: `Find the critical points of $f(x) = ${poly(f)}$.`, a: t, ans: { type: 'set', value: [p, q] }, input: `${p}, ${q}`,
              choices: M.choices, hint: "Solve f′(x) = 0.",
              steps: [`$f'(x) = ${poly(deriv(f))} = ${k}(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})(x ${q < 0 ? '+' : '-'} ${Math.abs(q)})$.`.replace('(x - 0)', 'x').replace('(x + 0)', 'x'), `Critical points: $x = ${p}$ and $x = ${q}$.`] });
          }
          if (d === 2) {
            const isMax = k < 0 ? p : q; // k>0: f' changes - to + at q → min at q, max at p
            const ask = r.pick(['maximum', 'minimum']);
            const x = ask === 'maximum' ? (k > 0 ? p : q) : (k > 0 ? q : p);
            void isMax;
            return P({ d, q: `At what $x$ does $f(x) = ${poly(f)}$ have a local ${ask}?`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [x === p ? q : p, -x, p + q]), hint: "Check where f′ changes sign.",
              steps: [`$f'(x) = ${k}(x - ${paren(p)})(x - ${paren(q)})$, zero at $x = ${p}, ${q}$.`, `Sign of $f'$: ${k > 0 ? '+, −, +' : '−, +, −'} across the intervals.`, `$f'$ changes from ${ask === 'maximum' ? '+ to −' : '− to +'} at $x = ${x}$: local ${ask}.`] });
          }
          const a0 = p - r.i(1, 2), b0 = q + r.i(0, 2);
          const pts = [a0, p, q, b0].map((x) => [x, evalPoly(f, x)]);
          const best = pts.reduce((m0, pt) => (pt[1] > m0[1] ? pt : m0));
          return P({ d, q: `Find the absolute maximum value of $f(x) = ${poly(f)}$ on $[${a0}, ${b0}]$.`, a: `${best[1]}`, ans: { type: 'num', value: best[1] },
            choices: mcNum(r, best[1], pts.map((pt) => pt[1]).filter((v) => v !== best[1]).concat([best[1] + 3])), hint: 'Compare f at critical points and endpoints.',
            steps: [`Critical points: $x = ${p}, ${q}$ (both in the interval).`, `Values: ${pts.map(([x, y]) => `$f(${x}) = ${y}$`).join(', ')}.`, `Largest: $${best[1]}$.`] });
        }),
      T('concavity', 'Concavity & Inflection Points',
        '$f\'\' > 0$: concave up (cup). $f\'\' < 0$: concave down. An <b>inflection point</b> is where $f\'\'$ changes sign. Second derivative test: $f\'(c) = 0$ and $f\'\'(c) > 0$ → local min.',
        (r, d) => {
          const a = r.nz(-3, 3), p = r.nz(-4, 4);
          // f = a x^3 - 3 a p x^2 + c x + e → f'' = 6a x - 6ap = 6a(x - p)
          const c = r.i(-9, 9), e = r.i(-9, 9);
          const f = [a, -3 * a * p, c, e];
          if (d === 1) {
            const x0 = r.i(-4, 4), v = 6 * a * x0 - 6 * a * p;
            return P({ d, q: `Find $f''(${x0})$ for $f(x) = ${poly(f)}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [evalPoly(deriv(f), x0), 3 * a * x0 * x0, -v]), hint: 'Differentiate twice.',
              steps: [`$f'(x) = ${poly(deriv(f))}$.`, `$f''(x) = ${poly(deriv(deriv(f)))}$.`, `$f''(${x0}) = ${v}$.`] });
          }
          if (d === 2) {
            return P({ d, q: `Find the $x$-coordinate of the inflection point of $f(x) = ${poly(f)}$.`, a: `x = ${p}`, ans: { type: 'num', value: p },
              choices: mcNum(r, p, [-p, 3 * p, 0]), hint: "Solve f″(x) = 0 and check the sign change.",
              steps: [`$f''(x) = ${poly(deriv(deriv(f)))}$.`, `$f''(x) = 0$ at $x = ${p}$, and $f''$ changes sign there.`] });
          }
          const t = a > 0 ? `(${p}, \\infty)` : `(-\\infty, ${p})`;
          return P({ d, q: `On what interval is $f(x) = ${poly(f)}$ concave up?`, a: t, ans: { type: 'choice' },
            choices: mc(r, t, [a > 0 ? `(-\\infty, ${p})` : `(${p}, \\infty)`, `(${-p}, \\infty)`, `(-\\infty, \\infty)`]), hint: 'Where is f″ positive?',
            steps: [`$f''(x) = ${6 * a}(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})$.`, `$f'' > 0$ when ${a > 0 ? `$x > ${p}$` : `$x < ${p}$`}.`] });
        })
    ] },
    { title: 'Integration', topics: [
      T('antiderivatives', 'Indefinite Integrals',
        '$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$ ($n \\ne -1$), $\\int \\frac1x\\,dx = \\ln|x| + C$, $\\int e^x dx = e^x + C$, $\\int \\cos x\\,dx = \\sin x + C$, $\\int \\sin x\\,dx = -\\cos x + C$.',
        (r, d) => {
          if (d < 3) {
            const deg = d === 1 ? 1 : r.i(2, 3);
            const co = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? r.nz(-4, 4) : r.i(-6, 6)) * (deg + 1 - i));
            const anti = [...co.map((c, i) => c / (deg + 1 - i)), 0];
            const t = `${poly(anti)} + C`;
            return P({ d, q: `Find $\\displaystyle\\int \\left(${poly(co)}\\right) dx$.`, a: t, ans: { type: 'expr', value: polyp(anti), constant: true }, input: `${polyp(anti)} + C`,
              choices: mc(r, t, [`${poly(deriv(co))} + C`, `${poly([...co, 0])} + C`, `${poly(anti.map((c, i) => (i === 0 ? c * 2 : c)))} + C`], (j) => `${poly(anti.map((c, i) => (i === 0 ? c + j : c)))} + C`),
              hint: 'Raise each power by 1 and divide by the new power.',
              steps: co.map((c, i) => `$\\int ${poly([c, ...Array(deg - i).fill(0)])}\\,dx = ${poly([anti[i], ...Array(deg + 1 - i).fill(0)])}$`).filter((s) => !s.includes('\\int 0')).concat(['Add the constant of integration $C$.']) });
          }
          const a = r.nz(-5, 5), b = r.nz(-5, 5), c = r.i(2, 6);
          const t = `${coefX(a, '\\sin x').replace(/x$/, 'x')} ${b > 0 ? '+' : '-'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}e^x + ${c}\\ln|x| + C`.replace(/^1\\/, '\\').replace(/^-1\\/, '-\\');
          const val = `${a}*sin(x) + ${b}*exp(x) + ${c}*log(abs(x))`;
          return P({ d, q: `Find $\\displaystyle\\int \\left(${coefX(a, '\\cos x')} ${b > 0 ? '+' : '-'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}e^x + \\dfrac{${c}}{x}\\right) dx$.`.replace('(1\\cos', '(\\cos').replace('(-1\\cos', '(-\\cos'), a: t, ans: { type: 'expr', value: val, constant: true }, input: `${val} + C`,
            choices: mc(r, t, [t.replace('\\sin', '-\\sin').replace('--', ''), t.replace('\\ln|x|', 'x^{-2}'), t.replace(`${c}\\ln`, `\\tfrac{${c}}{2}\\ln`)]),
            hint: 'Integrate term by term using the basic table.',
            steps: [`$\\int ${coefX(a, '\\cos x')}\\,dx = ${coefX(a, '\\sin x')}$.`.replace(/1\\(cos|sin)/g, '\\$1'), `$\\int ${b}e^x\\,dx = ${b}e^x$.`, `$\\int \\frac{${c}}{x}\\,dx = ${c}\\ln|x|$.`, 'Add $C$.'] });
        }),
      T('definite', 'Definite Integrals',
        'The Fundamental Theorem of Calculus: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ where $F\' = f$. It gives the signed area between the curve and the $x$-axis.',
        (r, d) => {
          const deg = d === 1 ? 1 : 2;
          const co = deg === 1 ? [r.nz(-4, 4) * 2, r.i(-6, 6)] : [r.nz(-3, 3) * 3, r.i(-4, 4) * 2, r.i(-6, 6)];
          const anti = [...co.map((c, i) => c / (co.length - i)), 0];
          const a = r.i(-2, 2), b = a + r.i(1, 4);
          const v = evalPoly(anti, b) - evalPoly(anti, a);
          if (d === 3) {
            // average value
            const avg = v / (b - a);
            const [n, dd] = reduce(Math.round(v * 6), (b - a) * 6);
            return P({ d, q: `Find the average value of $f(x) = ${poly(co)}$ on $[${a}, ${b}]$.`, a: fr(n, dd), ans: { type: 'num', value: avg }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(Math.round(v * 6), 6), fr(evalPoly(co, b) - evalPoly(co, a), b - a), fr(evalPoly(co, (a + b) / 2) * 2, 2)], (j) => fr(n + j, dd)),
              hint: 'Average value = (1/(b − a)) ∫ f dx.',
              steps: [`$\\int_{${a}}^{${b}} f(x)\\,dx = \\left[${poly(anti)}\\right]_{${a}}^{${b}} = ${num(v)}$.`, `Divide by $b - a = ${b - a}$: $${fr(n, dd)}$.`] });
          }
          return P({ d, q: `Evaluate $\\displaystyle\\int_{${a}}^{${b}} \\left(${poly(co)}\\right) dx$.`, a: num(v), ans: { type: 'num', value: v },
            choices: mcNum(r, v, [evalPoly(anti, a) - evalPoly(anti, b), evalPoly(co, b) - evalPoly(co, a), evalPoly(anti, b)]), hint: 'Find an antiderivative F, then compute F(b) − F(a).',
            steps: [`$F(x) = ${poly(anti)}$.`, `$F(${b}) = ${num(evalPoly(anti, b))}$, $F(${a}) = ${num(evalPoly(anti, a))}$.`, `$F(${b}) - F(${a}) = ${num(v)}$.`] });
        }),
      T('u-sub', 'u-Substitution',
        'Spot an inside function whose derivative is (up to a constant) also present. Let $u$ be the inside, write $du = u\'(x)\\,dx$, rewrite the integral in $u$, integrate, then substitute back.',
        (r, d) => {
          const a = r.nz(-4, 4), b = r.nz(-6, 6);
          if (d === 1) {
            const n = r.i(2, 6);
            // ∫ a (ax + b)^n dx = (ax+b)^(n+1)/(n+1)
            const t = `\\frac{(${lin(a, b)})^{${n + 1}}}{${n + 1}} + C`;
            return P({ d, q: `Find $\\displaystyle\\int ${a}(${lin(a, b)})^{${n}}\\,dx$.`, a: t, ans: { type: 'expr', value: `(${a}*x + ${b})^${n + 1}/${n + 1}`, constant: true }, input: `(${a}x + ${b})^${n + 1}/${n + 1} + C`,
              choices: mc(r, t, [`\\frac{${a}(${lin(a, b)})^{${n + 1}}}{${n + 1}} + C`, `${n * a}(${lin(a, b)})^{${n - 1}} + C`, `\\frac{(${lin(a, b)})^{${n + 1}}}{${(n + 1) * a}} + C`], (j) => `\\frac{(${lin(a, b)})^{${n + 1 + j}}}{${n + 1 + j}} + C`),
              hint: `Let u = ${lin(a, b)}.`,
              steps: [`$u = ${lin(a, b)}$, $du = ${a}\\,dx$.`, `$\\int u^{${n}}\\,du = \\frac{u^{${n + 1}}}{${n + 1}} + C$.`, `Back-substitute: $${t}$.`] });
          }
          if (d === 2) {
            const k = r.i(2, 5), fn = r.pick(['cos', 'exp']);
            // ∫ x cos(k x^2) dx = sin(k x^2)/(2k); ∫ x e^{k x^2} = e^{k x^2}/(2k)
            const tex = fn === 'cos' ? `\\frac{1}{${2 * k}}\\sin(${k}x^2) + C` : `\\frac{1}{${2 * k}}e^{${k}x^2} + C`;
            const val = fn === 'cos' ? `sin(${k}*x^2)/${2 * k}` : `exp(${k}*x^2)/${2 * k}`;
            return P({ d, q: `Find $\\displaystyle\\int x${fn === 'cos' ? `\\cos(${k}x^2)` : `e^{${k}x^2}`}\\,dx$.`, a: tex, ans: { type: 'expr', value: val, constant: true }, input: `${val} + C`,
              choices: mc(r, tex, [fn === 'cos' ? `${2 * k}\\sin(${k}x^2) + C` : `${2 * k}e^{${k}x^2} + C`, fn === 'cos' ? `\\frac{x^2}{2}\\sin(${k}x^2) + C` : `\\frac{x^2}{2}e^{${k}x^2} + C`, fn === 'cos' ? `-\\frac{1}{${2 * k}}\\sin(${k}x^2) + C` : `\\frac{1}{${k}}e^{${k}x^2} + C`]),
              hint: `Let u = ${k}x², so du = ${2 * k}x dx.`,
              steps: [`$u = ${k}x^2$, $du = ${2 * k}x\\,dx$, so $x\\,dx = \\frac{du}{${2 * k}}$.`, `$\\frac{1}{${2 * k}}\\int ${fn === 'cos' ? '\\cos u' : 'e^u'}\\,du = \\frac{1}{${2 * k}}${fn === 'cos' ? '\\sin u' : 'e^u'} + C$.`, `$= ${tex}$.`] });
          }
          // definite: ∫_0^1 2x(x^2 + c)^n dx = [(x^2+c)^(n+1)/(n+1)]_0^1
          const c = r.i(0, 3), n = r.i(1, 3);
          const v = ((1 + c) ** (n + 1) - c ** (n + 1)) / (n + 1);
          const [vn, vd] = reduce((1 + c) ** (n + 1) - c ** (n + 1), n + 1);
          return P({ d, q: `Evaluate $\\displaystyle\\int_0^1 2x(x^2 ${c ? `+ ${c}` : ''})^{${n}}\\,dx$.`.replace('(x^2 )', '(x^2)'), a: fr(vn, vd), ans: { type: 'num', value: v }, input: frp(vn, vd),
            choices: mc(r, fr(vn, vd), [fr((1 + c) ** (n + 1), n + 1), fr((1 + c) ** n - c ** n, 1), fr(2 * ((1 + c) ** (n + 1) - c ** (n + 1)), n + 1)], (j) => fr(vn + j, vd)),
            hint: 'Let u = x² + c and change the limits.',
            steps: [`$u = x^2 + ${c}$, $du = 2x\\,dx$. Limits: $x = 0 \\to u = ${c}$; $x = 1 \\to u = ${1 + c}$.`, `$\\int_{${c}}^{${1 + c}} u^{${n}}\\,du = \\left[\\frac{u^{${n + 1}}}{${n + 1}}\\right]_{${c}}^{${1 + c}}$.`, `$= \\frac{${(1 + c) ** (n + 1)} - ${c ** (n + 1)}}{${n + 1}} = ${fr(vn, vd)}$.`] });
        })
    ] }
  ]
};
