// Calculus AB: topics added so the course follows all eight AP units.
import { topicMaker, numQ, fracQ, choiceQ, tupleQ, fr, frp, num, poly, polyp, paren, reduce, gcd, sgn, mc, P } from '../kit.js';

const T = topicMaker('calcab');
const ev = (co, x) => co.reduce((s, c) => s * x + c, 0);
const der = (co) => co.slice(0, -1).map((c, i) => c * (co.length - 1 - i));
const anti = (co) => [...co.map((c, i) => c / (co.length - i)), 0]; // antiderivative coefficients, C = 0
const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;
const piFrac = (k) => reduce(Math.round(k * 120), 120);
const piTex = (k) => (k === 1 ? '\\pi' : `${fr(...piFrac(k))}\\pi`);
function piQ(r, { d, q, k, wrong = [], steps, hint = '' }) {
  return P({ d, q, a: piTex(k), ans: { type: 'num', value: k * Math.PI }, input: `${frp(...piFrac(k))}*pi`, steps, hint,
    choices: mc(r, piTex(k), wrong.filter((w) => w > 0 && Math.abs(w - k) > 1e-9).map(piTex), (j) => piTex(k + j)) });
}

export default [
  T('limit-laws', 'Limit Laws',
    'If $\\lim f = L$ and $\\lim g = M$, then limits pass through sums, differences, constant multiples, products and quotients ($M \\ne 0$): $\\lim(af + bg) = aL + bM$, $\\lim fg = LM$, $\\lim \\frac fg = \\frac LM$.',
    (r, d) => {
      const L = r.nz(-6, 6), M = r.nz(-6, 6), a = r.nz(-4, 4), b = r.nz(-4, 4);
      const pre = `Given $\\lim_{x\\to 2} f(x) = ${L}$ and $\\lim_{x\\to 2} g(x) = ${M}$, find`;
      if (d === 1) return numQ(r, { d, q: `${pre} $\\lim_{x\\to 2}[${a}f(x) ${b < 0 ? '-' : '+'} ${Math.abs(b)}g(x)]$.`, v: a * L + b * M, wrong: [a * M + b * L, a * L - b * M, L + M], hint: 'Limits distribute over sums and constants.', steps: [`$${a}(${L}) ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${M}) = ${a * L + b * M}$.`] });
      if (d === 2) return numQ(r, { d, q: `${pre} $\\lim_{x\\to 2}[f(x)g(x) + x^2]$.`, v: L * M + 4, wrong: [L * M, L + M + 4, L * M + 2], hint: 'Product law, then plug in x.', steps: [`$${L} \\cdot ${paren(M)} + 2^2 = ${L * M + 4}$.`] });
      return fracQ(r, { d, q: `${pre} $\\lim_{x\\to 2}\\dfrac{f(x) ${sgn(a).trim()}}{[g(x)]^2}$.`, n: L + a, den: M * M, wrong: [[L + a, M], [L, M * M], [L + a, 2 * M]], hint: 'Quotient and power laws.', steps: [`$\\dfrac{${L} ${sgn(a).trim()}}{${paren(M)}^2} = ${fr(L + a, M * M)}$.`] });
    }, 'Applying the quotient law when the denominator’s limit is $0$.'),

  T('squeeze', 'Special Trig Limits & the Squeeze Theorem',
    '$\\lim_{x\\to0}\\frac{\\sin x}{x} = 1$ and $\\lim_{x\\to0}\\frac{1 - \\cos x}{x} = 0$. Squeeze Theorem: if $g(x) \\le f(x) \\le h(x)$ near $c$ and $\\lim g = \\lim h = L$, then $\\lim f = L$.',
    (r, d) => {
      const a = r.i(2, 9), b = r.i(2, 9);
      if (d === 1) return fracQ(r, { d, q: `Evaluate $\\displaystyle\\lim_{x\\to0} \\dfrac{\\sin(${a}x)}{\\sin(${b}x)}$.`, n: a, den: b, wrong: [[b, a], [1, 1], [a * b, 1]], hint: 'Multiply and divide to create sin(u)/u forms.', steps: [`$\\dfrac{\\sin ${a}x}{${a}x} \\cdot \\dfrac{${b}x}{\\sin ${b}x} \\cdot \\dfrac{${a}}{${b}}$.`, `$\\to ${fr(a, b)}$.`] });
      if (d === 2) return fracQ(r, { d, q: `Evaluate $\\displaystyle\\lim_{x\\to0} \\dfrac{\\tan(${a}x)}{${b}x}$.`, n: a, den: b, wrong: [[b, a], [0, 1], [a, 1]], hint: 'tan u = sin u / cos u.', steps: [`$\\dfrac{\\sin ${a}x}{${a}x} \\cdot \\dfrac{${a}}{${b}\\cos ${a}x} \\to \\frac{${a}}{${b}}$.`] });
      const which = r.pick([['x^2\\sin\\left(\\frac1x\\right)', '0', 'Since $-x^2 \\le x^2\\sin(1/x) \\le x^2$ and both bounds $\\to 0$.'], ['x\\cos\\left(\\frac{1}{x}\\right)', '0', 'Since $-|x| \\le x\\cos(1/x) \\le |x|$ and both bounds $\\to 0$.'], ['\\dfrac{1 - \\cos x}{x}', '0', 'A standard limit: $\\frac{1 - \\cos x}{x} \\to 0$.']]);
      return choiceQ(r, { d, q: `Evaluate $\\displaystyle\\lim_{x\\to0} ${which[0]}$.`, a: which[1], wrong: ['1', '\\text{does not exist}', '\\infty', '-1'], hint: 'Bound the oscillating part.', steps: [which[2]] });
    }, 'Saying $\\lim \\sin(1/x)$-type expressions don’t exist even when multiplied by something going to $0$.'),

  T('disc-types', 'Types of Discontinuities',
    'Removable: the limit exists but doesn\'t equal $f(c)$ (a hole). Jump: the one-sided limits exist but differ. Infinite: the function blows up near $c$ (a vertical asymptote).',
    (r, d) => {
      const a = r.nz(-5, 5), b = r.nz(-5, 5);
      if (a === b) return null;
      const cases = [
        [`\\dfrac{x^2 - ${a * a}}{x ${sgn(-a).trim()}}`, `x = ${a}`, 'removable', 'The factor cancels, leaving a hole.'],
        [`\\dfrac{1}{x ${sgn(-a).trim()}}`, `x = ${a}`, 'infinite', 'The denominator goes to 0 while the top does not.'],
        [`\\dfrac{|x ${sgn(-a).trim()}|}{x ${sgn(-a).trim()}}`, `x = ${a}`, 'jump', 'The left limit is $-1$ and the right limit is $1$.'],
        [`\\dfrac{x ${sgn(-b).trim()}}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}`, `x = ${b}`, 'removable', `$(x ${sgn(-b).trim()})$ cancels.`],
        [`\\dfrac{x ${sgn(-b).trim()}}{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}`, `x = ${a}`, 'infinite', `$(x ${sgn(-a).trim()})$ stays in the denominator.`]
      ];
      const [f, at, kind, why] = r.pick(d === 1 ? cases.slice(0, 3) : cases);
      const ans = `\\text{${kind}}`;
      return choiceQ(r, { d, q: `What type of discontinuity does $f(x) = ${f}$ have at $${at}$?`, a: ans, wrong: ['\\text{removable}', '\\text{jump}', '\\text{infinite}', '\\text{none (continuous)}'].filter((w) => w !== ans), hint: 'Simplify, then check the one-sided limits.', steps: [why, `So it is ${kind}.`] });
    }, 'Calling every zero denominator an asymptote. If the factor cancels, it is a hole.'),

  T('ivt', 'Intermediate Value Theorem',
    'If $f$ is continuous on $[a, b]$ and $N$ is between $f(a)$ and $f(b)$, then $f(c) = N$ for some $c$ in $(a, b)$. Most often: a sign change of a continuous function guarantees a zero.',
    (r, d) => {
      const co = [1, r.i(-4, 4), r.i(-6, 6), r.i(-6, 6)];
      const f = (x) => ev(co, x);
      const ints = [];
      for (let a = -4; a < 4; a++) ints.push([a, a + 1]);
      const yes = ints.filter(([a, b]) => f(a) * f(b) < 0), no = ints.filter(([a, b]) => f(a) * f(b) > 0);
      if (!yes.length || no.length < 3) return null;
      const g = r.pick(yes), show = ([a, b]) => `[${a}, ${b}]`;
      return choiceQ(r, { d, q: `On which interval does the IVT guarantee a zero of $f(x) = ${poly(co)}$?`, a: show(g), wrong: r.shuffle(no).slice(0, 3).map(show), hint: 'Look for a sign change.',
        steps: [`$f(${g[0]}) = ${f(g[0])}$ and $f(${g[1]}) = ${f(g[1])}$ have opposite signs.`, '$f$ is a polynomial, so it is continuous: a zero lies between.'] });
    }, 'Using the IVT on a function that isn’t continuous on the interval.'),

  T('deriv-def', 'The Definition of the Derivative',
    '$f\'(a) = \\displaystyle\\lim_{h\\to0}\\frac{f(a + h) - f(a)}{h}$, the limit of slopes of secant lines. Recognize this limit form: it is just a derivative evaluated at a point.',
    (r, d) => {
      const a = r.i(-3, 4), c = r.nz(-4, 4), b = r.i(-6, 6);
      if (d === 1) { const v = 2 * c * a + b; return numQ(r, { d, q: `Use the definition to find $f'(${a})$ for $f(x) = ${poly([c, b, r.i(-5, 5)])}$.`, v, wrong: [c * a * a + b * a, 2 * c * a, v + c], hint: 'Expand f(a + h) − f(a), divide by h, let h → 0.', steps: [`$\\frac{f(${a} + h) - f(${a})}{h} = ${2 * c * a + b} + ${c}h$.`, `As $h \\to 0$: $${v}$.`] }); }
      const forms = [
        [`\\lim_{h\\to0}\\dfrac{(${a} + h)^3 - ${a ** 3}}{h}`, 3 * a * a, `f(x) = x^3$ at $x = ${a}$`],
        [`\\lim_{h\\to0}\\dfrac{\\sin(\\frac{\\pi}{3} + h) - \\sin\\frac{\\pi}{3}}{h}`, 0.5, 'f(x) = \\sin x$ at $x = \\frac\\pi3'],
        [`\\lim_{h\\to0}\\dfrac{e^{${a} + h} - e^{${a}}}{h}`, Math.exp(a), `f(x) = e^x$ at $x = ${a}`],
        [`\\lim_{h\\to0}\\dfrac{\\sqrt{${(a + 3) ** 2} + h} - ${a + 3}}{h}`, 1 / (2 * (a + 3)), `f(x) = \\sqrt x$ at $x = ${(a + 3) ** 2}`]
      ];
      const [L, v, what] = r.pick(d === 2 ? forms.slice(0, 2) : forms.slice(2));
      if (!Number.isFinite(v) || a + 3 <= 0) return null;
      return numQ(r, { d, q: `Evaluate $\\displaystyle ${L}$. (Round to 3 decimals if needed.)`, v: r3(v), wrong: [0, r3(v * 2), r3(v + 1)], hint: 'Recognize it as a derivative.', steps: [`This is $f'(a)$ for $${what}$.`, `Value: $${num(r3(v))}$.`] });
    }, 'Plugging $h = 0$ directly and getting $\\frac00$. Simplify first.'),

  T('avg-inst', 'Average vs Instantaneous Rate of Change',
    'Average rate on $[a, b]$: $\\frac{f(b) - f(a)}{b - a}$ (secant slope). Instantaneous rate at $x = a$: $f\'(a)$ (tangent slope).',
    (r, d) => {
      const co = [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6)], a = r.i(-3, 2), b = a + r.i(1, 4);
      if (d === 1) return numQ(r, { d, q: `Find the average rate of change of $f(x) = ${poly(co)}$ on $[${a}, ${b}]$.`, v: (ev(co, b) - ev(co, a)) / (b - a), wrong: [ev(der(co), a), ev(co, b) - ev(co, a), ev(der(co), b)], hint: 'Secant slope.', steps: [`$\\frac{f(${b}) - f(${a})}{${b - a}} = \\frac{${ev(co, b)} - ${paren(ev(co, a))}}{${b - a}} = ${num((ev(co, b) - ev(co, a)) / (b - a))}$.`] });
      if (d === 2) return numQ(r, { d, q: `Find the instantaneous rate of change of $f(x) = ${poly(co)}$ at $x = ${b}$.`, v: ev(der(co), b), wrong: [(ev(co, b) - ev(co, a)) / (b - a), ev(co, b), ev(der(co), a)], hint: 'Derivative at the point.', steps: [`$f'(x) = ${poly(der(co))}$.`, `$f'(${b}) = ${ev(der(co), b)}$.`] });
      // where is f' equal to the average rate (quadratic: midpoint)
      return numQ(r, { d, q: `For $f(x) = ${poly(co)}$, at what $x$ in $(${a}, ${b})$ does the instantaneous rate equal the average rate on $[${a}, ${b}]$?`, v: (a + b) / 2, wrong: [a, b, (b - a) / 2], hint: 'Set f′(x) equal to the secant slope.', steps: [`Secant slope $= ${num((ev(co, b) - ev(co, a)) / (b - a))}$.`, `$${poly(der(co))} = ${num((ev(co, b) - ev(co, a)) / (b - a))}$ gives $x = ${num((a + b) / 2)}$.`] });
    }, 'Mixing up the two: "at" a point means the derivative; "over" an interval means the average.'),

  T('differentiability', 'Differentiability',
    'A function is differentiable at $c$ when $f\'(c)$ exists. It fails at corners ($|x|$), cusps ($x^{2/3}$), vertical tangents ($\\sqrt[3]x$), and discontinuities. Differentiable implies continuous, but not the other way around.',
    (r, d) => {
      const c = r.nz(-4, 4);
      const items = [
        [`|x ${sgn(-c).trim()}|`, `x = ${c}`, '\\text{continuous, not differentiable (corner)}'],
        [`(x ${sgn(-c).trim()})^{2/3}`, `x = ${c}`, '\\text{continuous, not differentiable (cusp)}'],
        [`\\sqrt[3]{x ${sgn(-c).trim()}}`, `x = ${c}`, '\\text{continuous, not differentiable (vertical tangent)}'],
        [`(x ${sgn(-c).trim()})^2`, `x = ${c}`, '\\text{differentiable}'],
        [`\\dfrac{1}{x ${sgn(-c).trim()}}`, `x = ${c}`, '\\text{not continuous}']
      ];
      const [f, at, ans] = r.pick(d === 1 ? [items[0], items[3], items[4]] : items);
      return choiceQ(r, { d, q: `Describe $f(x) = ${f}$ at $${at}$.`, a: ans, wrong: items.map((x) => x[2]).filter((w) => w !== ans), hint: 'Is it continuous? Is there a single tangent slope?', steps: [`At $${at}$: ${ans.replace('\\text{', '').replace('}', '')}.`] });
    }, 'Assuming continuous means differentiable. Corners and cusps are continuous but not differentiable.'),

  T('inverse-deriv', 'Derivatives of Inverse Functions',
    'If $g = f^{-1}$ and $f(b) = a$, then $g\'(a) = \\dfrac{1}{f\'(b)}$. The slopes of a function and its inverse at matching points are reciprocals.',
    (r, d) => {
      const co = d === 1 ? [r.nz(1, 5), r.i(-6, 6)] : [1, 0, r.i(1, 5), r.i(-6, 6)];
      const b = r.i(-2, 3), a = ev(co, b), fp = ev(der(co), b);
      if (fp === 0) return null;
      return fracQ(r, { d, q: `$f(x) = ${poly(co)}$ and $g = f^{-1}$. Find $g'(${a})$.`, n: 1, den: fp, wrong: [[fp, 1], [-1, fp], [1, ev(der(co), a) || fp + 1]], hint: `First find b with f(b) = ${a}.`,
        steps: [`$f(${b}) = ${a}$, so $g(${a}) = ${b}$.`, `$f'(${b}) = ${fp}$.`, `$g'(${a}) = ${fr(1, fp)}$.`] });
    }, 'Evaluating $f\'$ at $a$ instead of at $b = g(a)$.'),

  T('inv-trig-deriv', 'Derivatives of Inverse Trig Functions',
    '$\\frac{d}{dx}\\sin^{-1}x = \\frac{1}{\\sqrt{1 - x^2}}$, $\\frac{d}{dx}\\tan^{-1}x = \\frac{1}{1 + x^2}$, $\\frac{d}{dx}\\cos^{-1}x = -\\frac{1}{\\sqrt{1 - x^2}}$. With an inside function $u$, multiply by $u\'$ (chain rule).',
    (r, d) => {
      const k = r.i(1, 4), x0 = r.pick([0, 1, 2, 3]);
      if (d === 1) return fracQ(r, { d, q: `Find $\\dfrac{d}{dx}\\tan^{-1}x$ at $x = ${x0}$.`, n: 1, den: 1 + x0 * x0, wrong: [[1, 1 - x0 * x0 || 2], [x0, 1 + x0 * x0], [-1, 1 + x0 * x0]], hint: '1/(1 + x²).', steps: [`$\\frac{1}{1 + ${x0 * x0}} = ${fr(1, 1 + x0 * x0)}$.`] });
      if (d === 2) return fracQ(r, { d, q: `Find $\\dfrac{d}{dx}\\tan^{-1}(${k}x)$ at $x = 1$.`, n: k, den: 1 + k * k, wrong: [[1, 1 + k * k], [k, 1 + k], [2 * k, 1 + k * k]], hint: 'Chain rule: multiply by u′.', steps: [`$\\frac{${k}}{1 + (${k}x)^2}$ at $x = 1$: $${fr(k, 1 + k * k)}$.`] });
      const [p, q] = r.pick([[1, 2], [3, 5], [4, 5], [5, 13], [12, 13]]);
      // d/dx arcsin x at x = p/q = 1/sqrt(1 - p²/q²) = q / sqrt(q² - p²)
      const s = Math.sqrt(q * q - p * p);
      if (!Number.isInteger(s)) return P({ d, q: `Find $\\dfrac{d}{dx}\\sin^{-1}x$ at $x = \\frac12$.`, a: '\\dfrac{2}{\\sqrt3}', ans: { type: 'num', value: 2 / Math.sqrt(3) }, input: '2/sqrt(3)', hint: '1/√(1 − x²).', steps: ['$\\frac{1}{\\sqrt{1 - \\frac14}} = \\frac{2}{\\sqrt3}$.'],
        choices: mc(r, '\\dfrac{2}{\\sqrt3}', ['\\dfrac{\\sqrt3}{2}', '\\dfrac{4}{3}', '-\\dfrac{2}{\\sqrt3}']) });
      return fracQ(r, { d, q: `Find $\\dfrac{d}{dx}\\sin^{-1}x$ at $x = ${fr(p, q)}$.`, n: q, den: s, wrong: [[s, q], [q * q, s * s], [-q, s]], hint: '1/√(1 − x²).', steps: [`$\\sqrt{1 - ${fr(p * p, q * q)}} = ${fr(s, q)}$.`, `Derivative $= ${fr(q, s)}$.`] });
    }, 'Forgetting the chain-rule factor for $\\tan^{-1}(kx)$.'),

  T('higher-order', 'Higher-Order Derivatives',
    'The second derivative $f\'\'$ is the derivative of $f\'$; it measures how the slope changes (concavity, or acceleration in motion). Keep differentiating for $f\'\'\'$ and beyond.',
    (r, d) => {
      const co = [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6), r.i(-6, 6), r.i(-6, 6)], x = r.i(-2, 2);
      if (d === 1) { const c3 = co.slice(1); return numQ(r, { d, q: `Find $f''(${x})$ for $f(x) = ${poly(c3)}$.`, v: ev(der(der(c3)), x), wrong: [ev(der(c3), x), ev(c3, x), ev(der(der(c3)), x) + 2], hint: 'Differentiate twice.', steps: [`$f'(x) = ${poly(der(c3))}$, $f''(x) = ${poly(der(der(c3)))}$.`, `$f''(${x}) = ${ev(der(der(c3)), x)}$.`] }); }
      if (d === 2) return numQ(r, { d, q: `Find $f'''(${x})$ for $f(x) = ${poly(co)}$.`, v: ev(der(der(der(co))), x), wrong: [ev(der(der(co)), x), ev(der(der(der(co))), 0) + 1, 24 * co[0]], hint: 'Differentiate three times.', steps: [`$f'''(x) = ${poly(der(der(der(co))))}$.`, `$f'''(${x}) = ${ev(der(der(der(co))), x)}$.`] });
      const k = r.i(2, 4), n = r.i(2, 4);
      return numQ(r, { d, q: `Find the ${n === 2 ? 'second' : n === 3 ? 'third' : 'fourth'} derivative of $f(x) = e^{${k}x}$ at $x = 0$.`, v: k ** n, wrong: [k * n, k ** (n - 1), n ** k], hint: 'Each derivative multiplies by k.', steps: [`$f^{(${n})}(x) = ${k}^{${n}}e^{${k}x}$.`, `At $0$: $${k ** n}$.`] });
    }, 'Stopping after one derivative.'),

  T('motion', 'Motion: Position, Velocity & Acceleration',
    'Velocity $v(t) = s\'(t)$ and acceleration $a(t) = v\'(t) = s\'\'(t)$. Speed is $|v(t)|$. A particle is at rest when $v = 0$, and it speeds up when $v$ and $a$ have the same sign.',
    (r, d) => {
      const t1 = r.i(1, 5), t2 = t1 + r.i(1, 4), k = r.pick([1, 2]);
      // v(t) = 3k(t − t1)(t − t2) → s(t) = k t³ − (3k/2)(t1+t2) t² + 3k t1 t2 t
      const vco = [3 * k, -3 * k * (t1 + t2), 3 * k * t1 * t2];
      const sco = [k, (-3 * k * (t1 + t2)) / 2, 3 * k * t1 * t2, 0];
      if (!Number.isInteger(sco[1])) return null;
      const t = r.i(0, 6);
      if (d === 1) return numQ(r, { d, q: `A particle's position is $s(t) = ${poly(sco, 't')}$. Find its velocity at $t = ${t}$.`, v: ev(vco, t), wrong: [ev(sco, t), ev(der(vco), t), -ev(vco, t)], hint: 'v = s′.', steps: [`$v(t) = ${poly(vco, 't')}$.`, `$v(${t}) = ${ev(vco, t)}$.`] });
      if (d === 2) return numQ(r, { d, q: `$s(t) = ${poly(sco, 't')}$. Find the acceleration at $t = ${t}$.`, v: ev(der(vco), t), wrong: [ev(vco, t), ev(sco, t), ev(der(vco), 0)], hint: 'a = s″.', steps: [`$a(t) = ${poly(der(vco), 't')}$.`, `$a(${t}) = ${ev(der(vco), t)}$.`] });
      return numQ(r, { d, q: `$s(t) = ${poly(sco, 't')}$ for $t > 0$. At what time does the particle change direction for the first time?`, v: t1, wrong: [t2, (t1 + t2) / 2, 0].filter((w) => w !== t1), hint: 'Find where v = 0 and changes sign.', steps: [`$v(t) = ${3 * k}(t - ${t1})(t - ${t2})$.`, `$v$ changes sign at $t = ${t1}$ first.`] });
    }, 'Calling a particle at rest when $a = 0$. At rest means $v = 0$.'),

  T('rates-context', 'Rates of Change in Context',
    'A derivative\'s units are (output units) per (input unit). $f\'(a) = k$ means: near $a$, increasing the input by 1 changes the output by about $k$. Use it to estimate small changes: $\\Delta f \\approx f\'(a)\\Delta x$.',
    (r, d) => {
      const rate = r.i(2, 40), dx = r.pick([0.5, 2, 3, 5]), base = r.i(50, 500);
      if (d === 1) { const ans = '\\text{gallons per minute}'; return choiceQ(r, { d, q: `$V(t)$ is the volume of water in a tank (gallons) after $t$ minutes. What are the units of $V'(t)$?`, a: ans, wrong: ['\\text{gallons}', '\\text{minutes per gallon}', '\\text{gallons per minute}^2', '\\text{minutes}'], hint: 'Output units per input unit.', steps: ['$V\'$ is a rate: gallons per minute.'] }); }
      if (d === 2) return numQ(r, { d, q: `$P(t)$ is a town's population $t$ years after 2020. $P(4) = ${base * 100}$ and $P'(4) = ${rate * 10}$. Estimate $P(${4 + dx})$.`, v: base * 100 + rate * 10 * dx, wrong: [base * 100 + rate * 10, rate * 10 * dx, base * 100 - rate * 10 * dx], hint: 'P(4 + Δt) ≈ P(4) + P′(4)Δt.', steps: [`$${base * 100} + ${rate * 10}(${num(dx)}) = ${num(base * 100 + rate * 10 * dx)}$.`] });
      return numQ(r, { d, q: `The cost of producing $x$ items is $C(x) = ${r.i(1, 5) * 100} + ${rate}x + 0.${r.i(1, 9)}x^2$ dollars. Using $C'(x)$, estimate the cost of the $${r.pick([10, 20, 50])}$-th item by the marginal cost at that $x$... Find $C'(0)$.`.replace(/ by the marginal cost at that \$x\$\.\.\. Find \$C'\(0\)\$\./, '. Find the marginal cost $C\'(0)$.'), v: rate, wrong: [rate * 2, rate + 1, 0], hint: 'Differentiate and plug in 0.', steps: [`$C'(x) = ${rate} + \\dots x$.`, `$C'(0) = ${rate}$.`] });
    }, 'Reading $f\'(a)$ as the value of $f$. It is how fast $f$ changes.'),

  T('linearization', 'Linear Approximation',
    'Near $x = a$, a differentiable function is close to its tangent line: $L(x) = f(a) + f\'(a)(x - a)$. Use $L$ to estimate values like $\\sqrt{4.1}$ or $(2.01)^3$.',
    (r, d) => {
      if (d < 3) {
        const s = r.i(2, 10), dx = r.pick([0.1, 0.2, -0.1, 0.3, -0.2]), a = s * s;
        const v = r3(s + dx / (2 * s));
        return numQ(r, { d, q: `Use a linear approximation to estimate $\\sqrt{${num(a + dx)}}$ (3 decimals).`, v, wrong: [r3(s + dx), r3(s + dx / s), r3(Math.sqrt(a + dx) + 0.01)], hint: 'f(x) = √x at a = ' + a + '.', steps: [`$f(${a}) = ${s}$, $f'(${a}) = \\frac{1}{${2 * s}}$.`, `$L = ${s} + \\frac{1}{${2 * s}}(${num(dx)}) \\approx ${num(v)}$.`] });
      }
      const a = r.i(1, 4), dx = r.pick([0.01, 0.02, -0.01, 0.05]);
      const v = r3(a ** 3 + 3 * a * a * dx);
      return numQ(r, { d, q: `Use the tangent line at $x = ${a}$ to estimate $(${num(a + dx)})^3$ (3 decimals).`, v, wrong: [r3(a ** 3 + 3 * a * dx), r3((a + dx) ** 3 + 0.01), r3(a ** 3 + dx)], hint: 'L(x) = f(a) + f′(a)(x − a).', steps: [`$f(${a}) = ${a ** 3}$, $f'(${a}) = ${3 * a * a}$.`, `$L = ${a ** 3} + ${3 * a * a}(${num(dx)}) = ${num(v)}$.`] });
    }, 'Using the wrong base point. Pick $a$ where $f(a)$ is easy to compute.'),

  T('mvt', 'Mean Value Theorem',
    'If $f$ is continuous on $[a, b]$ and differentiable on $(a, b)$, some $c$ in $(a, b)$ has $f\'(c) = \\frac{f(b) - f(a)}{b - a}$: the tangent slope matches the secant slope.',
    (r, d) => {
      if (d < 3) {
        const co = [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6)], a = r.i(-3, 2), b = a + 2 * r.i(1, 3);
        return numQ(r, { d, q: `Find the value of $c$ guaranteed by the MVT for $f(x) = ${poly(co)}$ on $[${a}, ${b}]$.`, v: (a + b) / 2, wrong: [a, b, (b - a) / 2], hint: 'Set f′(c) equal to the secant slope.', steps: [`Secant slope: $${(ev(co, b) - ev(co, a)) / (b - a)}$.`, `$${poly(der(co))} = ${(ev(co, b) - ev(co, a)) / (b - a)}$ at $c = ${(a + b) / 2}$.`] });
      }
      const b = r.pick([1, 4, 9]) * 1, B = b === 1 ? 4 : b * 4;
      // f = x³ on [0, b]: f'(c) = b² → c = b/√3
      const s = r.i(1, 3), v = r3(s / Math.sqrt(3));
      return numQ(r, { d, q: `Find $c$ guaranteed by the MVT for $f(x) = x^3$ on $[0, ${s}]$ (3 decimals).`, v, wrong: [r3(s / 2), r3(s / 3), r3(Math.sqrt(s))], hint: '3c² = secant slope.', steps: [`Secant slope $= \\frac{${s ** 3}}{${s}} = ${s * s}$.`, `$3c^2 = ${s * s}$, $c = \\frac{${s}}{\\sqrt3} \\approx ${num(v)}$.`] });
    }, 'Forgetting to check that $c$ lies inside the interval.'),

  T('evt', 'Absolute Extrema on a Closed Interval',
    'Extreme Value Theorem: a continuous function on $[a, b]$ has an absolute max and min. Candidates test: evaluate $f$ at every critical point inside $(a, b)$ and at both endpoints; the biggest and smallest values win.',
    (r, d) => {
      const p = r.i(-3, 0), q = p + r.i(1, 4);
      // f' = 3(x − p)(x − q) → f = x³ − 1.5(p+q)x² + 3pq x
      const co = [2, -3 * (p + q), 6 * p * q, r.i(-5, 5)];
      const a = p - r.i(1, 2), b = q + r.i(1, 2);
      const cands = [a, p, q, b].map((x) => [x, ev(co, x)]);
      const mx = Math.max(...cands.map((c) => c[1])), mn = Math.min(...cands.map((c) => c[1]));
      const askMax = d !== 2;
      const v = askMax ? mx : mn;
      return numQ(r, { d, q: `Find the absolute ${askMax ? 'maximum' : 'minimum'} value of $f(x) = ${poly(co)}$ on $[${a}, ${b}]$.`, v, wrong: [askMax ? mn : mx, ev(co, askMax ? p : q) === v ? ev(co, askMax ? q : p) : ev(co, askMax ? p : q), v + 1], hint: 'Check critical points and endpoints.',
        steps: [`$f'(x) = 6(x ${sgn(-p).trim()})(x ${sgn(-q).trim()})$: critical points $${p}, ${q}$.`, `Values: ${cands.map(([x, y]) => `$f(${x}) = ${y}$`).join(', ')}.`, `Absolute ${askMax ? 'max' : 'min'}: $${v}$.`] });
    }, 'Forgetting the endpoints when listing candidates.'),

  T('inc-dec', 'Increasing/Decreasing & the First Derivative Test',
    '$f$ increases where $f\' > 0$ and decreases where $f\' < 0$. At a critical point, if $f\'$ changes from $+$ to $-$ it is a local max; from $-$ to $+$, a local min; no sign change, neither.',
    (r, d) => {
      const p = r.i(-4, 2), q = p + r.i(1, 5), k = r.pick([1, -1]);
      const fp = `${k < 0 ? '-' : ''}(x ${sgn(-p).trim()})(x ${sgn(-q).trim()})`;
      if (d === 1) {
        const ans = k > 0 ? `(${p}, ${q})` : `(-\\infty, ${p}) \\cup (${q}, \\infty)`;
        return choiceQ(r, { d, q: `If $f'(x) = ${fp}$, on what interval(s) is $f$ decreasing?`, a: ans, wrong: [k > 0 ? `(-\\infty, ${p}) \\cup (${q}, \\infty)` : `(${p}, ${q})`, `(${-q}, ${-p})`, `(${q}, \\infty)`, `(-\\infty, ${p})`].filter((w) => w !== ans), hint: 'Sign chart of f′.', steps: [`Zeros of $f'$: $${p}, ${q}$.`, `$f' < 0$ on $${ans}$.`] });
      }
      const maxAt = k > 0 ? p : q, minAt = k > 0 ? q : p, askMax = d === 2;
      return numQ(r, { d, q: `If $f'(x) = ${fp}$, at what $x$ does $f$ have a local ${askMax ? 'maximum' : 'minimum'}?`, v: askMax ? maxAt : minAt, wrong: [askMax ? minAt : maxAt, (p + q) / 2, -(askMax ? maxAt : minAt) || 7], hint: 'Max where f′ goes + to −.', steps: [`$f'$ changes from ${askMax ? '$+$ to $-$' : '$-$ to $+$'} at $x = ${askMax ? maxAt : minAt}$.`] });
    }, 'Reading extrema off the sign of $f$ instead of the sign change of $f\'$.'),

  T('optimization', 'Optimization',
    'Write the quantity to maximize or minimize as a function of one variable (use the constraint to eliminate others), find its critical points, and check that the one you choose really is a max or min on the allowed domain.',
    (r, d) => {
      if (d === 1) { const P0 = 4 * r.i(5, 50); return numQ(r, { d, q: `A rectangle has perimeter $${P0}$. What is the largest possible area?`, v: (P0 / 4) ** 2, wrong: [(P0 / 2) ** 2, P0 * P0 / 8, (P0 / 4) ** 2 / 2], hint: 'A square maximizes area.', steps: [`$A = x(${P0 / 2} - x)$, $A' = ${P0 / 2} - 2x = 0$ at $x = ${P0 / 4}$.`, `$A = ${(P0 / 4) ** 2}$.`] }); }
      if (d === 2) { const L = 2 * r.i(10, 100); return numQ(r, { d, q: `A farmer has $${L}$ m of fence to enclose a rectangle along a river (no fence needed on the river side). What is the maximum area?`, v: (L * L) / 8, wrong: [(L / 4) ** 2, (L * L) / 4, (L / 3) ** 2], hint: 'A = x(L − 2x).', steps: [`$A = x(${L} - 2x)$; $A' = ${L} - 4x = 0$ at $x = ${L / 4}$.`, `$A = ${L / 4} \\cdot ${L / 2} = ${(L * L) / 8}$.`] }); }
      const s = r.pick([12, 18, 24, 30, 36]);
      // open box from s×s sheet, cut squares of side x: V = x(s − 2x)², max at x = s/6
      const x = s / 6, V = x * (s - 2 * x) ** 2;
      return numQ(r, { d, q: `Squares are cut from the corners of a $${s} \\times ${s}$ sheet to fold an open box. What side length of the cut squares maximizes the volume?`, v: x, wrong: [s / 4, s / 3, s / 2], hint: 'V = x(s − 2x)².', steps: [`$V = x(${s} - 2x)^2$.`, `$V' = (${s} - 2x)(${s} - 6x) = 0$, so $x = ${x}$ (the other root gives $V = 0$).`, `Max volume $${V}$.`] });
    }, 'Optimizing a function of two variables without using the constraint to eliminate one.'),

  T('riemann', 'Riemann Sums',
    'Approximate $\\int_a^b f(x)\\,dx$ with $n$ rectangles of width $\\Delta x = \\frac{b - a}{n}$: left sums use left endpoints, right sums use right endpoints, midpoint sums use midpoints.',
    (r, d) => {
      const co = [r.i(1, 2), r.i(-2, 3), r.i(1, 5)], a = r.i(0, 2), n = r.pick([2, 4]), dx = r.pick([1, 2]) / (n === 4 ? 2 : 1);
      const b = a + n * dx;
      const kind = d === 1 ? 'left' : d === 2 ? 'right' : 'midpoint';
      let s = 0; for (let i = 0; i < n; i++) { const x = a + i * dx + (kind === 'left' ? 0 : kind === 'right' ? dx : dx / 2); s += ev(co, x) * dx; }
      let other = 0; for (let i = 0; i < n; i++) other += ev(co, a + i * dx + (kind === 'left' ? dx : 0)) * dx;
      return numQ(r, { d, q: `Approximate $\\displaystyle\\int_{${a}}^{${num(b)}} (${poly(co)})\\,dx$ with a ${kind} Riemann sum using $${n}$ equal subintervals.`, v: s, wrong: [other, s / dx, s + ev(co, b) * dx], hint: `Δx = ${num(dx)}.`,
        steps: [`$\\Delta x = ${num(dx)}$; ${kind} points: $${Array.from({ length: n }, (_, i) => num(a + i * dx + (kind === 'left' ? 0 : kind === 'right' ? dx : dx / 2))).join(', ')}$.`, `Sum $= ${num(dx)}[${Array.from({ length: n }, (_, i) => num(ev(co, a + i * dx + (kind === 'left' ? 0 : kind === 'right' ? dx : dx / 2)))).join(' + ')}] = ${num(s)}$.`] });
    }, 'Using $n + 1$ points. Left and right sums each use exactly $n$ heights.'),

  T('trapezoid', 'Trapezoidal Sums & Tables',
    'Trapezoidal rule: $\\int_a^b f\\,dx \\approx \\frac{\\Delta x}{2}[f(x_0) + 2f(x_1) + \\dots + 2f(x_{n-1}) + f(x_n)]$. With a table of unequal widths, add up each trapezoid $\\frac{f(x_i) + f(x_{i+1})}{2}\\Delta x_i$.',
    (r, d) => {
      const xs = d === 3 ? [0, 1, 3, 4, 7] : [0, 2, 4, 6, 8], ys = xs.map(() => r.i(1, 20));
      let s = 0; for (let i = 0; i < 4; i++) s += ((ys[i] + ys[i + 1]) / 2) * (xs[i + 1] - xs[i]);
      let left = 0; for (let i = 0; i < 4; i++) left += ys[i] * (xs[i + 1] - xs[i]);
      const table = `\\begin{array}{c|ccccc} x & ${xs.join(' & ')} \\\\ \\hline f(x) & ${ys.join(' & ')} \\end{array}`;
      return numQ(r, { d, q: `Use a trapezoidal sum with the subintervals in the table to approximate $\\displaystyle\\int_{0}^{${xs[4]}} f(x)\\,dx$. $${table}$`, v: s, wrong: [left, s * 2, ys.reduce((a, b) => a + b, 0)], hint: 'Average neighboring heights times width.',
        steps: [`Trapezoids: ${xs.slice(0, 4).map((x, i) => `$\\frac{${ys[i]} + ${ys[i + 1]}}{2} \\cdot ${xs[i + 1] - x}$`).join(' + ')}.`, `Total $= ${num(s)}$.`] });
    }, 'Doubling the endpoint values. Only interior values get the factor 2.'),

  T('ftc', 'The Fundamental Theorem of Calculus',
    'FTC 1: $\\frac{d}{dx}\\int_a^x f(t)\\,dt = f(x)$, and with a variable upper limit $u(x)$, $\\frac{d}{dx}\\int_a^{u(x)} f(t)\\,dt = f(u(x))\\,u\'(x)$. FTC 2: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ for any antiderivative $F$.',
    (r, d) => {
      const co = [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6)], x = r.i(-3, 3);
      if (d === 1) return numQ(r, { d, q: `Let $g(x) = \\displaystyle\\int_{1}^{x} (${poly(co, 't')})\\,dt$. Find $g'(${x})$.`, v: ev(co, x), wrong: [ev(der(co), x), ev(anti(co), x) - ev(anti(co), 1), ev(co, 1)], hint: 'FTC 1: g′(x) = f(x).', steps: [`$g'(x) = ${poly(co)}$.`, `$g'(${x}) = ${ev(co, x)}$.`] });
      if (d === 2) { const v = ev(co, x * x) * 2 * x; return numQ(r, { d, q: `Let $g(x) = \\displaystyle\\int_{0}^{x^2} (${poly(co, 't')})\\,dt$. Find $g'(${x})$.`, v, wrong: [ev(co, x * x), ev(co, x) * 2 * x, ev(co, x)], hint: 'Chain rule: f(x²) · 2x.', steps: [`$g'(x) = f(x^2) \\cdot 2x$.`, `$g'(${x}) = ${ev(co, x * x)} \\cdot ${2 * x} = ${v}$.`] }); }
      const Fv = r.i(-9, 9), a = r.i(0, 2), b = a + r.i(1, 4), I = r.i(-15, 15);
      return numQ(r, { d, q: `$f$ is differentiable, $f(${a}) = ${Fv}$, and $\\displaystyle\\int_{${a}}^{${b}} f'(x)\\,dx = ${I}$. Find $f(${b})$.`, v: Fv + I, wrong: [I, Fv - I, I - Fv], hint: 'FTC 2: ∫f′ = f(b) − f(a).', steps: [`$f(${b}) - f(${a}) = ${I}$.`, `$f(${b}) = ${Fv} + ${paren(I)} = ${Fv + I}$.`] });
    }, 'Forgetting the chain-rule factor $u\'(x)$ when the upper limit is a function of $x$.'),

  T('def-props', 'Properties of Definite Integrals',
    '$\\int_a^b [kf + g] = k\\int_a^b f + \\int_a^b g$, $\\int_a^b f + \\int_b^c f = \\int_a^c f$, $\\int_b^a f = -\\int_a^b f$, and $\\int_a^a f = 0$.',
    (r, d) => {
      const A = r.i(-12, 12), B = r.i(-12, 12), k = r.nz(-4, 4), m = r.nz(-3, 3);
      if (d === 1) return numQ(r, { d, q: `$\\int_0^5 f(x)\\,dx = ${A}$ and $\\int_0^5 g(x)\\,dx = ${B}$. Find $\\int_0^5 [${k}f(x) ${sgn(m).trim()}g(x)]\\,dx$.`.replace(' 1g', ' g'), v: k * A + m * B, wrong: [k * A + B, A + m * B, k * m * A * B], hint: 'Linearity.', steps: [`$${k}(${A}) ${sgn(m).trim()}(${B}) = ${k * A + m * B}$.`] });
      if (d === 2) return numQ(r, { d, q: `$\\int_1^{4} f(x)\\,dx = ${A}$ and $\\int_1^{9} f(x)\\,dx = ${B}$. Find $\\int_4^{9} f(x)\\,dx$.`, v: B - A, wrong: [A + B, A - B, B], hint: 'Split the interval.', steps: [`$\\int_1^9 = \\int_1^4 + \\int_4^9$.`, `$\\int_4^9 = ${B} - ${paren(A)} = ${B - A}$.`] });
      return numQ(r, { d, q: `$\\int_2^{6} f(x)\\,dx = ${A}$. Find $\\int_6^{2} [${k}f(x) + ${Math.abs(m)}]\\,dx$.`, v: -(k * A + Math.abs(m) * 4), wrong: [k * A + Math.abs(m) * 4, -k * A + Math.abs(m) * 4, -k * A], hint: 'Reversing limits flips the sign; ∫ c dx = c · length.', steps: [`$\\int_2^6 [${k}f + ${Math.abs(m)}] = ${k * A} + ${Math.abs(m) * 4} = ${k * A + Math.abs(m) * 4}$.`, `Reversed: $${-(k * A + Math.abs(m) * 4)}$.`] });
    }, 'Forgetting that the constant $\\int_a^b c\\,dx$ equals $c(b - a)$, not $c$.'),

  T('slope-field', 'Slope Fields',
    'A slope field draws a short segment of slope $\\frac{dy}{dx}$ at each point $(x, y)$. To read it, plug the point into the differential equation. Solution curves follow the segments.',
    (r, d) => {
      const a = r.nz(-3, 3), b = r.nz(-3, 3), x = r.i(-3, 3), y = r.i(-3, 3);
      const forms = [[`${a === 1 ? '' : a === -1 ? '-' : a}x ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y`, a * x + b * y], [`x^2 ${sgn(-b).trim()}y`.replace(/ ([+-]) 1y/, ' $1 y'), x * x - b * y], [`${a === 1 ? '' : a === -1 ? '-' : a}xy`, a * x * y]];
      const [eq, v] = forms[d - 1];
      if (d === 3) {
        const zero = `\\text{the axes } x = 0 \\text{ and } y = 0`;
        if (r.bool()) return choiceQ(r, { d, q: `For $\\dfrac{dy}{dx} = ${eq}$, where are the slope-field segments horizontal?`, a: zero, wrong: ['\\text{the line } y = x', '\\text{nowhere}', '\\text{the line } y = -x', '\\text{everywhere}'], hint: 'Where dy/dx = 0.', steps: [`$${eq} = 0$ when $x = 0$ or $y = 0$.`] });
      }
      return numQ(r, { d, q: `For $\\dfrac{dy}{dx} = ${eq}$, what is the slope of the segment at $(${x}, ${y})$?`, v, wrong: [d === 1 ? a * y + b * x : v + 1, -v || 2, x + y === v ? x - y : x + y], hint: 'Plug in the point.', steps: [`$\\frac{dy}{dx}\\Big|_{(${x}, ${y})} = ${v}$.`] });
    }, 'Using only $x$ when the slope depends on both $x$ and $y$.'),

  T('separable', 'Separable Differential Equations',
    'For $\\frac{dy}{dx} = g(x)h(y)$, separate: $\\frac{dy}{h(y)} = g(x)\\,dx$, integrate both sides, add $+C$, and use the initial condition to find $C$ before solving for $y$.',
    (r, d) => {
      if (d === 1) { const k = r.nz(-3, 3), y0 = r.i(-5, 5), x = r.i(1, 3); return numQ(r, { d, q: `Solve $\\dfrac{dy}{dx} = ${2 * k}x$ with $y(0) = ${y0}$. Find $y(${x})$.`, v: k * x * x + y0, wrong: [2 * k * x + y0, k * x * x, 2 * k * x * x + y0], hint: 'Integrate both sides.', steps: [`$y = ${k}x^2 + C$, $C = ${y0}$.`, `$y(${x}) = ${k * x * x + y0}$.`] }); }
      if (d === 2) { const y0 = r.i(1, 6), x = r.i(1, 3); // dy/dx = x/y → y² = x² + y0²
        const v = r3(Math.sqrt(x * x + y0 * y0)); return numQ(r, { d, q: `Solve $\\dfrac{dy}{dx} = \\dfrac{x}{y}$ with $y(0) = ${y0}$. Find $y(${x})$ (3 decimals).`, v, wrong: [r3(x + y0), r3(Math.sqrt(x * x / 2 + y0)), r3(x * x + y0 * y0)], hint: 'y dy = x dx.', steps: ['$\\frac{y^2}{2} = \\frac{x^2}{2} + C$.', `$y^2 = x^2 + ${y0 * y0}$; $y(${x}) = \\sqrt{${x * x + y0 * y0}} \\approx ${num(v)}$.`] }); }
      const k = r.pick([1, 2, 0.5]), y0 = r.i(1, 5), x = r.pick([1, 2]);
      const v = r3(y0 * Math.exp(k * x * x / 2));
      return numQ(r, { d, q: `Solve $\\dfrac{dy}{dx} = ${num(k)}xy$ with $y(0) = ${y0}$. Find $y(${x})$ (3 decimals).`, v, wrong: [r3(y0 * Math.exp(k * x)), r3(y0 + (k * x * x) / 2), r3(y0 * Math.exp(k * x * x))], hint: 'dy/y = kx dx.', steps: [`$\\ln|y| = \\frac{${num(k)}}{2}x^2 + C$.`, `$y = ${y0}e^{${num(k / 2)}x^2}$; $y(${x}) \\approx ${num(v)}$.`] });
    }, 'Adding $+C$ after solving for $y$ instead of right after integrating.'),

  T('exp-growth-de', 'Exponential Growth & Decay Models',
    '$\\frac{dy}{dt} = ky$ means the rate is proportional to the amount, and its solution is $y = y_0e^{kt}$. $k > 0$ is growth, $k < 0$ decay. Find $k$ from a second data point using logs.',
    (r, d) => {
      const y0 = r.i(1, 9) * 100, k = r.pick([0.02, 0.05, 0.1, -0.03, -0.08]), t = r.i(2, 10);
      if (d === 1) return numQ(r, { d, q: `$\\dfrac{dy}{dt} = ${k}y$ and $y(0) = ${y0}$. Find $y(${t})$ (nearest hundredth).`, v: r2(y0 * Math.exp(k * t)), wrong: [r2(y0 * (1 + k) ** t), r2(y0 + k * t), r2(y0 * Math.exp(k))], hint: 'y = y₀e^{kt}.', steps: [`$y = ${y0}e^{${k}t}$.`, `$y(${t}) \\approx ${num(r2(y0 * Math.exp(k * t)))}$.`] });
      const y1 = r.pick([2, 3, 0.5]) * y0, t1 = r.i(2, 8);
      const kk = r3(Math.log(y1 / y0) / t1);
      if (d === 2) return numQ(r, { d, q: `A quantity satisfies $\\frac{dy}{dt} = ky$ with $y(0) = ${y0}$ and $y(${t1}) = ${num(y1)}$. Find $k$ (3 decimals).`, v: kk, wrong: [r3((y1 / y0) / t1), r3(Math.log10(y1 / y0) / t1), r3(Math.log(y1 - y0) / t1)], hint: 'k = ln(y₁/y₀)/t.', steps: [`$${num(y1)} = ${y0}e^{${t1}k}$.`, `$k = \\frac{\\ln ${num(y1 / y0)}}{${t1}} \\approx ${num(kk)}$.`] });
      return numQ(r, { d, q: `$\\frac{dP}{dt} = ${Math.abs(k)}P$. How long does it take $P$ to double? (Nearest hundredth.)`, v: r2(Math.log(2) / Math.abs(k)), wrong: [r2(2 / Math.abs(k)), r2(Math.log(2) * Math.abs(k)), r2(1 / Math.abs(k))], hint: 'Doubling time = ln 2 / k.', steps: [`$2 = e^{${Math.abs(k)}t}$, so $t = \\frac{\\ln 2}{${Math.abs(k)}} \\approx ${num(r2(Math.log(2) / Math.abs(k)))}$.`] });
    }, 'Using $y_0(1 + k)^t$ for a continuous model.'),

  T('avg-value', 'Average Value of a Function',
    'The average value of $f$ on $[a, b]$ is $\\dfrac{1}{b - a}\\displaystyle\\int_a^b f(x)\\,dx$: the height of the rectangle with the same area.',
    (r, d) => {
      const co = d === 1 ? [r.nz(-3, 3) * 2, r.i(-5, 5)] : [r.nz(-2, 2) * 3, r.i(-4, 4) * 2, r.i(-5, 5)];
      const a = r.i(-2, 1), b = a + r.i(1, 4);
      const I = ev(anti(co), b) - ev(anti(co), a);
      return numQ(r, { d, q: `Find the average value of $f(x) = ${poly(co)}$ on $[${a}, ${b}]$.`, v: r3(I / (b - a)), wrong: [r3(I), r3((ev(co, a) + ev(co, b)) / 2 + 0.5), r3(I / (b + a || 1))].filter((w, i, arr) => arr.indexOf(w) === i), hint: 'Integrate, then divide by the length.',
        steps: [`$\\int_{${a}}^{${b}} f\\,dx = ${num(r3(I))}$.`, `Average $= \\frac{${num(r3(I))}}{${b - a}} = ${num(r3(I / (b - a)))}$.`] });
    }, 'Averaging the endpoint values instead of integrating.'),

  T('accumulation', 'Accumulation & Net Change',
    'If $r(t)$ is a rate, then $\\int_a^b r(t)\\,dt$ is the net change from $t = a$ to $t = b$. Amount at time $b$ = starting amount $+ \\int_a^b r(t)\\,dt$. Total distance uses $\\int |v(t)|\\,dt$; displacement uses $\\int v(t)\\,dt$.',
    (r, d) => {
      const start = r.i(10, 200), co = [r.nz(1, 3) * 3, r.i(0, 6) * 2, r.i(1, 9)], T0 = r.i(1, 4);
      const I = ev(anti(co), T0);
      if (d < 3) return numQ(r, { d, q: `Water flows into a tank at $r(t) = ${poly(co, 't')}$ liters per minute. The tank starts with $${start}$ L. How much water is in it after $${T0}$ minutes?`, v: start + I, wrong: [I, start + ev(co, T0), start + ev(co, T0) * T0], hint: 'Start + ∫ rate.', steps: [`$\\int_0^{${T0}} r(t)\\,dt = ${num(I)}$.`, `$${start} + ${num(I)} = ${num(start + I)}$ L.`] });
      const p = r.i(1, 3), q = p + r.i(1, 3);
      // v = (t − p)(t − q) on [0, q + 1]; total distance
      const vco = [1, -(p + q), p * q], F = anti(vco), Tm = q + 1;
      const seg = (a, b) => Math.abs(ev(F, b) - ev(F, a));
      const dist = r3(seg(0, p) + seg(p, q) + seg(q, Tm)), disp = r3(ev(F, Tm) - ev(F, 0));
      return numQ(r, { d, q: `A particle moves with $v(t) = ${poly(vco, 't')}$. Find the total distance traveled from $t = 0$ to $t = ${Tm}$ (3 decimals).`, v: dist, wrong: [disp, r3(seg(0, Tm)), r3(dist + 1)].filter((w, i, a) => a.indexOf(w) === i && w !== dist), hint: 'Split where v changes sign; add absolute values.',
        steps: [`$v = 0$ at $t = ${p}, ${q}$.`, `Distance $= \\left|\\int_0^{${p}} v\\right| + \\left|\\int_{${p}}^{${q}} v\\right| + \\left|\\int_{${q}}^{${Tm}} v\\right| = ${num(dist)}$.`] });
    }, 'Forgetting the starting amount, or using displacement when total distance is asked.'),

  T('area-between', 'Area Between Curves',
    'Area between $y = f(x)$ (top) and $y = g(x)$ (bottom) from $a$ to $b$ is $\\int_a^b [f(x) - g(x)]\\,dx$. Find the intersection points to get the limits, and make sure you subtract bottom from top.',
    (r, d) => {
      const p = r.i(-3, 1), q = p + r.i(1, 4);
      // top: line, bottom: parabola; f − g = −(x − p)(x − q) ≥ 0 on [p, q]; area = (q − p)³/6
      const area = (q - p) ** 3 / 6;
      const k = r.i(-3, 3);
      const g = [1, k, r.i(-4, 4)], diff = [-1, p + q, -p * q], f = g.map((c, i) => c + diff[i]);
      return fracQ(r, { d, q: `Find the area of the region between $y = ${poly(f)}$ and $y = ${poly(g)}$.`, n: (q - p) ** 3, den: 6, wrong: [[(q - p) ** 3, 3], [(q - p) ** 2, 2], [-((q - p) ** 3), 6]], hint: 'Set them equal to find the limits.',
        steps: [`Intersections: $x = ${p}$ and $x = ${q}$.`, `$\\int_{${p}}^{${q}} (${poly(diff)})\\,dx = ${fr((q - p) ** 3, 6)}$.`] });
    }, 'Subtracting top from bottom and getting a negative area.'),

  T('volume-disc', 'Volumes: Disc & Washer Methods',
    'Revolving about the $x$-axis: discs give $V = \\pi\\int_a^b [R(x)]^2\\,dx$; washers give $V = \\pi\\int_a^b \\left([R(x)]^2 - [r(x)]^2\\right)dx$, with $R$ the outer and $r$ the inner radius.',
    (r, d) => {
      const b = r.i(1, 4);
      if (d === 1) { const c = r.i(1, 4); return piQ(r, { d, q: `Find the volume when the region under $y = ${c}$ from $x = 0$ to $x = ${b}$ is revolved about the $x$-axis. (In terms of $\\pi$.)`, k: c * c * b, wrong: [c * b, 2 * c * b, c * c * b * 2], hint: 'A cylinder: πR²h.', steps: [`$\\pi\\int_0^{${b}} ${c * c}\\,dx = ${piTex(c * c * b)}$.`] }); }
      if (d === 2) return piQ(r, { d, q: `The region under $y = \\sqrt{x}$ from $x = 0$ to $x = ${b * b}$ is revolved about the $x$-axis. Find the volume (in terms of $\\pi$).`, k: b ** 4 / 2, wrong: [b ** 4, (2 * b ** 3) / 3, b ** 2], hint: 'π∫ x dx.', steps: [`$\\pi\\int_0^{${b * b}} x\\,dx = \\pi \\cdot \\frac{${b ** 4}}{2}$.`] });
      // washer: between y = x and y = x² from 0 to 1 about x-axis: π∫(x² − x⁴) = π(1/3 − 1/5) = 2π/15
      return piQ(r, { d, q: 'The region between $y = x$ and $y = x^2$ is revolved about the $x$-axis. Find the volume (in terms of $\\pi$).', k: 2 / 15, wrong: [1 / 6, 1 / 30 * 2 + 1 / 6, 1 / 3], hint: 'Washer: outer x, inner x².', steps: ['Intersect at $0$ and $1$.', '$\\pi\\int_0^1 (x^2 - x^4)\\,dx = \\pi\\left(\\frac13 - \\frac15\\right) = \\frac{2\\pi}{15}$.'] });
    }, 'Squaring the difference $(R - r)^2$ instead of computing $R^2 - r^2$.'),

  T('volume-cross', 'Volumes with Known Cross Sections',
    'If cross sections perpendicular to the $x$-axis have area $A(x)$, then $V = \\int_a^b A(x)\\,dx$. A square with side $s$ has $A = s^2$; a semicircle with diameter $s$ has $A = \\frac{\\pi}{8}s^2$; an equilateral triangle has $A = \\frac{\\sqrt3}{4}s^2$.',
    (r, d) => {
      const b = r.i(1, 4), c = r.i(1, 3);
      // base region between y = c x and the x-axis from 0 to b; side s = c x
      const I = (c * c * b ** 3) / 3;
      if (d < 3) return fracQ(r, { d, q: `The base of a solid is the region under $y = ${c === 1 ? '' : c}x$ from $x = 0$ to $x = ${b}$. Cross sections perpendicular to the $x$-axis are squares. Find the volume.`, n: c * c * b ** 3, den: 3, wrong: [[c * c * b ** 3, 2], [c * b * b, 2], [c * c * b ** 2, 3]], hint: 'A(x) = (side)².', steps: [`Side $= ${c === 1 ? '' : c}x$, $A = ${c * c === 1 ? '' : c * c}x^2$.`, `$\\int_0^{${b}} ${c * c === 1 ? '' : c * c}x^2\\,dx = ${fr(c * c * b ** 3, 3)}$.`] });
      return piQ(r, { d, q: `Same base (under $y = ${c === 1 ? '' : c}x$ from $0$ to $${b}$), but cross sections are semicircles with diameters in the base. Find the volume (in terms of $\\pi$).`, k: I / 8, wrong: [I / 4, I / 2, I], hint: 'A = (π/8)s².', steps: [`$A(x) = \\frac{\\pi}{8}(${c === 1 ? '' : c}x)^2$.`, `$V = \\frac{\\pi}{8} \\cdot ${fr(c * c * b ** 3, 3)} = ${piTex(I / 8)}$.`] });
    }, 'Using the radius instead of the diameter for semicircle cross sections.')
];
