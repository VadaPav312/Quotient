// Calculus BC: topics added for the full-year course (every BC-only AP topic).
import { topicMaker, numQ, fracQ, choiceQ, tupleQ, fr, frp, num, poly, paren, reduce, gcd, sgn, mc, P } from '../kit.js';

const T = topicMaker('calcbc');
const r3 = (x) => Math.round(x * 1000) / 1000;
const r4 = (x) => Math.round(x * 10000) / 10000;
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const piFrac = (k) => reduce(Math.round(k * 5040), 5040);
const piTex = (k) => (k === 1 ? '\\pi' : `${fr(...piFrac(k))}\\pi`);
function piQ(r, { d, q, k, wrong = [], steps, hint = '' }) {
  return P({ d, q, a: piTex(k), ans: { type: 'num', value: k * Math.PI }, input: `${frp(...piFrac(k))}*pi`, steps, hint,
    choices: mc(r, piTex(k), wrong.filter((w) => w > 0 && Math.abs(w - k) > 1e-9).map(piTex), (j) => piTex(k + j / 2)) });
}
const CONV = '\\text{converges}', DIV = '\\text{diverges}';
const yesNo = (r, { d, q, conv, steps, hint, extra = [] }) => choiceQ(r, { d, q, a: conv ? CONV : DIV, wrong: [conv ? DIV : CONV, '\\text{converges to } 0', '\\text{the test is inconclusive}', ...extra], steps, hint });

export default [
  T('indeterminate', 'Other Indeterminate Forms',
    'Rewrite $0 \\cdot \\infty$ as a quotient, and $\\infty - \\infty$ with a common denominator, to use L\'Hôpital. For $1^\\infty$, $0^0$, $\\infty^0$, take the log: if $\\ln y \\to L$ then $y \\to e^L$. Key result: $\\lim_{x\\to\\infty}\\left(1 + \\frac kx\\right)^x = e^k$.',
    (r, d) => {
      const k = r.nz(-4, 5);
      if (d === 1) return numQ(r, { d, q: `Evaluate $\\displaystyle\\lim_{x\\to 0^+} x\\ln x$.`, v: 0, wrong: [1, -1, -Math.E], fmt: (x) => num(x), hint: 'Rewrite as ln x / (1/x).', steps: ['$\\frac{\\ln x}{1/x}$ is $\\frac{-\\infty}{\\infty}$.', 'L\'Hôpital: $\\frac{1/x}{-1/x^2} = -x \\to 0$.'] });
      if (d === 2) return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to\\infty}\\left(1 ${k < 0 ? '-' : '+'} \\frac{${Math.abs(k)}}{x}\\right)^{x}$.`, a: `e^{${k}}`, ans: { type: 'num', value: Math.exp(k) }, input: `e^(${k})`, hint: 'Take the natural log.',
        choices: mc(r, `e^{${k}}`, ['1', `e^{${-k}}`, `e^{${2 * k}}`, '\\infty'], (j) => `e^{${k + j}}`), steps: ['$\\ln y = x\\ln(1 + k/x) \\to k$ by L\'Hôpital.', `$y \\to e^{${k}}$.`] });
      const a = r.i(2, 6);
      return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to 0}(1 + ${a}x)^{1/x}$.`, a: `e^{${a}}`, ans: { type: 'num', value: Math.exp(a) }, input: `e^${a}`, hint: 'ln y = ln(1 + ax)/x.', choices: mc(r, `e^{${a}}`, ['1', `e^{1/${a}}`, `${a}`, '\\infty']), steps: [`$\\ln y = \\frac{\\ln(1 + ${a}x)}{x} \\to ${a}$.`, `$y \\to e^{${a}}$.`] });
    }, 'Calling $1^\\infty$ equal to $1$. It is indeterminate.'),

  T('growth-rates', 'Comparing Growth Rates',
    'As $x \\to \\infty$: $\\ln x \\ll x^p \\ll b^x \\ll x! \\ll x^x$ (for $p > 0$, $b > 1$). So $\\frac{\\ln x}{x^p} \\to 0$, $\\frac{x^{100}}{e^x} \\to 0$, and so on.',
    (r, d) => {
      const p = r.i(2, 50), b = r.pick([2, 3, 'e']);
      const items = [[`\\dfrac{x^{${p}}}{${b}^x}`, '0'], [`\\dfrac{${b}^x}{x^{${p}}}`, '\\infty'], [`\\dfrac{(\\ln x)^{${p}}}{x}`, '0'], [`\\dfrac{x!}{${b}^x}`, '\\infty'], [`\\dfrac{${b}^x}{x^x}`, '0']];
      const [f, ans] = r.pick(d === 1 ? items.slice(0, 2) : items);
      return choiceQ(r, { d, q: `Evaluate $\\displaystyle\\lim_{x\\to\\infty} ${f}$.`, a: ans, wrong: ['0', '\\infty', '1', `${p}`, '\\text{does not exist}'].filter((w) => w !== ans), hint: 'Which grows faster?', steps: ['Growth order: $\\ln x \\ll x^p \\ll b^x \\ll x! \\ll x^x$.', `So the limit is $${ans}$.`] });
    }, 'Thinking a huge power like $x^{100}$ beats $e^x$. Exponentials always win eventually.'),

  T('log-diff', 'Logarithmic Differentiation',
    'For $y = f(x)^{g(x)}$, take $\\ln$ of both sides: $\\ln y = g(x)\\ln f(x)$, differentiate implicitly, and multiply by $y$. Example: $\\frac{d}{dx}x^x = x^x(\\ln x + 1)$.',
    (r, d) => {
      const a = r.i(1, 3);
      if (d === 1) return P({ d, q: `Find $\\dfrac{dy}{dx}$ at $x = 1$ for $y = x^{x}$.`, a: '1', ans: { type: 'num', value: 1 }, input: '1', hint: 'y′ = xˣ(ln x + 1).', choices: mc(r, '1', ['0', 'e', '2']), steps: ['$y\' = x^x(\\ln x + 1)$.', 'At $x = 1$: $1 \\cdot (0 + 1) = 1$.'] });
      if (d === 2) { const v = r3(Math.E ** Math.E * 2); return numQ(r, { d, q: 'Find $\\dfrac{dy}{dx}$ at $x = e$ for $y = x^{x}$ (3 decimals).', v, wrong: [r3(Math.E ** Math.E), r3(Math.E ** (Math.E - 1) * Math.E), r3(2 * Math.E)], hint: 'y′ = xˣ(ln x + 1).', steps: ['$y\' = e^e(1 + 1) = 2e^e$.', `$\\approx ${num(v)}$.`] }); }
      const x0 = a + 1, v = r3(x0 ** (a) * (a / x0) * 0 + x0 ** a * Math.log(x0) * 0 + (x0 ** (1 / x0)) * ((1 - Math.log(x0)) / (x0 * x0)));
      return numQ(r, { d, q: `Find $\\dfrac{dy}{dx}$ at $x = ${x0}$ for $y = x^{1/x}$ (3 decimals).`, v, wrong: [r3(x0 ** (1 / x0)), r3((1 / x0) * x0 ** (1 / x0 - 1)), r3(-v || 0.1)], hint: 'ln y = (ln x)/x.', steps: ['$\\frac{y\'}{y} = \\frac{1 - \\ln x}{x^2}$.', `$y'(${x0}) = ${x0}^{1/${x0}} \\cdot \\frac{1 - \\ln ${x0}}{${x0 * x0}} \\approx ${num(v)}$.`] });
    }, 'Using the power rule on $x^x$. The exponent is not constant.'),

  T('tabular', 'Repeated Integration by Parts',
    'For $\\int x^n e^{ax}\\,dx$ or $\\int x^n \\sin(ax)\\,dx$, apply parts $n$ times (the tabular method): differentiate the polynomial down to $0$, integrate the other factor repeatedly, and alternate signs $+, -, +, \\dots$.',
    (r, d) => {
      if (d === 1) { const v = r3(Math.E - 2); return numQ(r, { d, q: 'Evaluate $\\displaystyle\\int_0^1 x^2 e^x\\,dx$ (3 decimals).', v, wrong: [r3(Math.E - 1), r3(Math.E / 3), r3(Math.E + 2)], hint: 'Antiderivative eˣ(x² − 2x + 2).', steps: ['$\\int x^2e^x\\,dx = e^x(x^2 - 2x + 2) + C$.', `$[e^x(x^2 - 2x + 2)]_0^1 = e - 2 \\approx ${num(v)}$.`] }); }
      if (d === 2) { const v = r3(Math.PI * Math.PI - 4); return numQ(r, { d, q: 'Evaluate $\\displaystyle\\int_0^{\\pi} x^2 \\sin x\\,dx$ (3 decimals).', v, wrong: [r3(Math.PI * Math.PI), r3(Math.PI * Math.PI + 4), r3(2 * Math.PI)], hint: 'Tabular: x², 2x, 2 with −cos, −sin, cos.', steps: ['$\\int x^2\\sin x = -x^2\\cos x + 2x\\sin x + 2\\cos x$.', `Evaluate: $\\pi^2 - 4 \\approx ${num(v)}$.`] }); }
      const v = r3(6 - 2 * Math.E);
      return numQ(r, { d, q: 'Evaluate $\\displaystyle\\int_0^1 x^3 e^x\\,dx$ (3 decimals).', v, wrong: [r3(Math.E - 2), r3(2 * Math.E - 6 + 1), r3(Math.E / 4)], hint: 'Three rounds of parts.', steps: ['$e^x(x^3 - 3x^2 + 6x - 6)$.', `$[\\,]_0^1 = (1 - 3 + 6 - 6)e + 6 = 6 - 2e \\approx ${num(v)}$.`] });
    }, 'Dropping the alternating signs in the tabular method.'),

  T('trig-integrals', 'Trigonometric Integrals',
    'With an odd power of $\\sin$ (or $\\cos$), save one factor and convert the rest with $\\sin^2 + \\cos^2 = 1$, then substitute. With even powers, use $\\sin^2 x = \\frac{1 - \\cos 2x}{2}$ and $\\cos^2 x = \\frac{1 + \\cos 2x}{2}$.',
    (r, d) => {
      if (d === 1) return piQ(r, { d, q: 'Evaluate $\\displaystyle\\int_0^{\\pi} \\sin^2 x\\,dx$ (in terms of $\\pi$).', k: 1 / 2, wrong: [1, 1 / 4, 2], hint: 'sin²x = (1 − cos 2x)/2.', steps: ['$\\int_0^\\pi \\frac{1 - \\cos 2x}{2}\\,dx = \\frac\\pi2$.'] });
      if (d === 2) return fracQ(r, { d, q: 'Evaluate $\\displaystyle\\int_0^{\\pi/2} \\sin^3 x\\,dx$.', n: 2, den: 3, wrong: [[1, 3], [3, 4], [1, 1]], hint: 'sin³ = sin(1 − cos²); u = cos x.', steps: ['$\\int (1 - u^2)(-du)$ with $u = \\cos x$.', '$= \\left[-\\cos x + \\frac{\\cos^3 x}{3}\\right]_0^{\\pi/2} = \\frac23$.'] });
      return fracQ(r, { d, q: 'Evaluate $\\displaystyle\\int_0^{\\pi/2} \\sin^2 x\\cos x\\,dx$.', n: 1, den: 3, wrong: [[2, 3], [1, 2], [1, 6]], hint: 'u = sin x.', steps: ['$u = \\sin x$, $du = \\cos x\\,dx$.', '$\\int_0^1 u^2\\,du = \\frac13$.'] });
    }, 'Forgetting the factor $\\frac12$ in the half-angle identities.'),

  T('trig-sub', 'Trigonometric Substitution',
    '$\\sqrt{a^2 - x^2}$: let $x = a\\sin\\theta$. $\\sqrt{a^2 + x^2}$: let $x = a\\tan\\theta$. $\\sqrt{x^2 - a^2}$: let $x = a\\sec\\theta$. Key results: $\\int\\frac{dx}{\\sqrt{a^2 - x^2}} = \\sin^{-1}\\frac xa + C$ and $\\int\\frac{dx}{a^2 + x^2} = \\frac1a\\tan^{-1}\\frac xa + C$.',
    (r, d) => {
      const a = r.i(1, 6);
      if (d === 1) { const ans = `x = ${a === 1 ? '' : a}\\sin\\theta`; return choiceQ(r, { d, q: `Which substitution suits $\\displaystyle\\int \\sqrt{${a * a} - x^2}\\,dx$?`, a: ans, wrong: [`x = ${a === 1 ? '' : a}\\tan\\theta`, `x = ${a === 1 ? '' : a}\\sec\\theta`, `u = ${a * a} - x^2`, `x = ${a * a}\\sin\\theta`], hint: 'a² − x² pairs with sine.', steps: ['$a^2 - a^2\\sin^2\\theta = a^2\\cos^2\\theta$.'] }); }
      if (d === 2) return piQ(r, { d, q: `Evaluate $\\displaystyle\\int_0^{${a}} \\dfrac{dx}{${a * a} + x^2}$ (in terms of $\\pi$).`, k: 1 / (4 * a), wrong: [1 / 4, a / 4, 1 / (2 * a)], hint: '(1/a) tan⁻¹(x/a).', steps: [`$\\frac1{${a}}\\tan^{-1}(1) = \\frac{1}{${a}} \\cdot \\frac\\pi4$.`] });
      return piQ(r, { d, q: `Evaluate $\\displaystyle\\int_0^{${a}} \\sqrt{${a * a} - x^2}\\,dx$ (in terms of $\\pi$).`, k: (a * a) / 4, wrong: [(a * a) / 2, a * a, a / 4], hint: 'It is a quarter circle.', steps: [`Quarter of a circle of radius $${a}$: $\\frac{\\pi(${a})^2}{4}$.`] });
    }, 'Forgetting to convert $dx$: with $x = a\\sin\\theta$, $dx = a\\cos\\theta\\,d\\theta$.'),

  T('technique', 'Choosing an Integration Technique',
    'Ask in order: is it a basic form? Does an inside function have its derivative nearby ($u$-sub)? Is it a product of unlike types (parts)? A rational function (partial fractions)? A root of a quadratic (trig sub)? Powers of trig (identities)?',
    (r, d) => {
      const items = [['x e^{x^2}', 'u\\text{-substitution}'], ['x e^{x}', '\\text{integration by parts}'], ['\\dfrac{1}{x^2 - 1}', '\\text{partial fractions}'], ['\\dfrac{1}{\\sqrt{4 - x^2}}', '\\text{inverse trig form}'], ['x\\ln x', '\\text{integration by parts}'], ['\\sin^3 x', '\\text{trig identity, then } u\\text{-sub}'], ['\\dfrac{2x}{x^2 + 1}', 'u\\text{-substitution}'], ['\\dfrac{x + 3}{x^2 + x - 2}', '\\text{partial fractions}']];
      const [f, ans] = r.pick(d === 1 ? items.slice(0, 3) : items);
      const opts = ['u\\text{-substitution}', '\\text{integration by parts}', '\\text{partial fractions}', '\\text{inverse trig form}', '\\text{trig identity, then } u\\text{-sub}'];
      return choiceQ(r, { d, q: `Which technique fits $\\displaystyle\\int ${f}\\,dx$ best?`, a: ans, wrong: opts.filter((o) => o !== ans), hint: 'Look for an inside function and its derivative first.', steps: [`$\\int ${f}\\,dx$: ${ans.replace(/\\text\{|\}/g, '')}.`] });
    }, 'Reaching for parts when a simple $u$-substitution works.'),

  T('improper-compare', 'Comparison for Improper Integrals',
    '$\\int_1^\\infty \\frac{dx}{x^p}$ converges exactly when $p > 1$. If $0 \\le f \\le g$: $\\int g$ converging forces $\\int f$ to converge, and $\\int f$ diverging forces $\\int g$ to diverge.',
    (r, d) => {
      const p = r.pick([0.5, 1, 1.5, 2, 3, 0.8, 1.2]);
      const pt = p === 0.5 ? '\\sqrt x' : `x^{${num(p)}}`;
      if (d === 1) return yesNo(r, { d, q: `Does $\\displaystyle\\int_1^{\\infty} \\dfrac{dx}{${pt}}$ converge or diverge?`, conv: p > 1, hint: 'p-test: converges iff p > 1.', steps: [`$p = ${num(p)}$, ${p > 1 ? '$p > 1$: converges.' : '$p \\le 1$: diverges.'}`] });
      const items = [['\\dfrac{1}{x^2 + 5}', true, '$\\frac{1}{x^2 + 5} < \\frac{1}{x^2}$, which converges.'], ['\\dfrac{1}{x - 0.5}', false, '$\\frac{1}{x - 0.5} > \\frac1x$, which diverges.'], ['\\dfrac{\\sin^2 x}{x^2}', true, '$0 \\le \\frac{\\sin^2 x}{x^2} \\le \\frac1{x^2}$.'], ['\\dfrac{2 + \\cos x}{x}', false, '$\\frac{2 + \\cos x}{x} \\ge \\frac1x$.'], ['e^{-x^2}', true, '$e^{-x^2} \\le e^{-x}$ for $x \\ge 1$.']];
      const [f, conv, why] = r.pick(items);
      return yesNo(r, { d, q: `Does $\\displaystyle\\int_1^{\\infty} ${f}\\,dx$ converge or diverge?`, conv, hint: 'Compare with a p-integral.', steps: [why] });
    }, 'Comparing in the wrong direction: being smaller than a divergent integral proves nothing.'),

  T('arc-length', 'Arc Length',
    'The length of $y = f(x)$ from $a$ to $b$ is $L = \\displaystyle\\int_a^b \\sqrt{1 + [f\'(x)]^2}\\,dx$. For a line it reduces to the distance formula.',
    (r, d) => {
      if (d === 1) { const m = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17]]), w = r.i(1, 4); return fracQ(r, { d, q: `Find the arc length of $y = ${fr(m[1], m[0])}x$ from $x = 0$ to $x = ${w * m[0]}$.`, n: w * m[2], den: 1, wrong: [[w * m[1], 1], [w * (m[0] + m[1]), 1], [w * m[2] * 2, 1]], hint: 'For a line, it is just the distance.', steps: [`$\\sqrt{1 + (${fr(m[1], m[0])})^2} = ${fr(m[2], m[0])}$.`, `$L = ${fr(m[2], m[0])} \\cdot ${w * m[0]} = ${w * m[2]}$.`] }); }
      if (d === 2) { const b = r.pick([3, 8, 15]); // y = (2/3)x^{3/2}: √(1 + x)
        const L = (2 / 3) * ((1 + b) ** 1.5 - 1);
        return fracQ(r, { d, q: `Find the arc length of $y = \\frac23 x^{3/2}$ from $x = 0$ to $x = ${b}$.`, n: Math.round(2 * ((1 + b) ** 1.5 - 1)), den: 3, wrong: [[Math.round((1 + b) ** 1.5), 3], [b, 1], [Math.round(2 * (1 + b) ** 1.5), 3]], hint: 'f′ = √x, so 1 + (f′)² = 1 + x.', steps: [`$L = \\int_0^{${b}} \\sqrt{1 + x}\\,dx = \\frac23[(1 + x)^{3/2}]_0^{${b}}$.`, `$= \\frac23(${(1 + b) ** 1.5} - 1) = ${fr(Math.round(2 * ((1 + b) ** 1.5 - 1)), 3)}$.`] }); }
      const ans = '\\displaystyle\\int_0^{2} \\sqrt{1 + 4x^2}\\,dx';
      return choiceQ(r, { d, q: 'Which integral gives the arc length of $y = x^2$ from $x = 0$ to $x = 2$?', a: ans, wrong: ['\\displaystyle\\int_0^{2} \\sqrt{1 + x^4}\\,dx', '\\displaystyle\\int_0^{2} (1 + 2x)\\,dx', '\\displaystyle\\int_0^{2} \\sqrt{1 + 2x}\\,dx'], hint: 'Square the derivative.', steps: ['$f\'(x) = 2x$, $(f\')^2 = 4x^2$.', `$L = ${ans}$.`] });
    }, 'Forgetting to square the derivative inside the root.'),

  T('shells', 'Volumes by Shells',
    'Revolving around the $y$-axis, a vertical strip at $x$ sweeps a cylindrical shell: $V = 2\\pi\\int_a^b x\\,f(x)\\,dx$ (radius $x$, height $f(x)$). Shells often avoid solving for $x$ in terms of $y$.',
    (r, d) => {
      const b = r.i(1, 3);
      if (d === 1) { const c = r.i(1, 4); return piQ(r, { d, q: `The region under $y = ${c}$ from $x = 0$ to $x = ${b}$ is revolved about the $y$-axis. Find the volume (in terms of $\\pi$).`, k: c * b * b, wrong: [2 * c * b * b, c * b, c * c * b], hint: '2π∫ x · c dx.', steps: [`$2\\pi\\int_0^{${b}} ${c}x\\,dx = 2\\pi \\cdot \\frac{${c * b * b}}{2} = ${piTex(c * b * b)}$.`] }); }
      if (d === 2) return piQ(r, { d, q: `The region under $y = x^2$ from $x = 0$ to $x = ${b}$ is revolved about the $y$-axis. Find the volume (in terms of $\\pi$).`, k: (b ** 4) / 2, wrong: [b ** 4, (b ** 5) / 5, (b ** 3) / 3], hint: '2π∫ x · x² dx.', steps: [`$2\\pi\\int_0^{${b}} x^3\\,dx = 2\\pi \\cdot \\frac{${b ** 4}}{4} = ${piTex(b ** 4 / 2)}$.`] });
      return piQ(r, { d, q: 'The region between $y = x$ and $y = x^2$ is revolved about the $y$-axis. Find the volume (in terms of $\\pi$).', k: 1 / 6, wrong: [1 / 3, 2 / 15, 1 / 12], hint: 'Height x − x².', steps: ['$2\\pi\\int_0^1 x(x - x^2)\\,dx = 2\\pi\\left(\\frac13 - \\frac14\\right) = \\frac\\pi6$.'] });
    }, 'Using $f(x)$ as the radius. In the shell method the radius is the distance to the axis, $x$.'),

  T('cooling', "Newton's Law of Cooling",
    'An object\'s temperature changes at a rate proportional to its difference from the surroundings: $\\frac{dT}{dt} = -k(T - T_s)$. The solution is $T(t) = T_s + (T_0 - T_s)e^{-kt}$.',
    (r, d) => {
      const Ts = r.i(15, 25), T0 = r.i(70, 98), k = r.pick([0.05, 0.1, 0.2]), t = r.i(2, 15);
      if (d === 1) return numQ(r, { d, q: `$\\dfrac{dT}{dt} = -${k}(T - ${Ts})$. What temperature does $T$ approach as $t \\to \\infty$?`, v: Ts, wrong: [T0, 0, T0 - Ts], hint: 'The equilibrium solution.', steps: [`$\\frac{dT}{dt} = 0$ when $T = ${Ts}$; $T \\to ${Ts}$.`] });
      if (d === 2) { const v = Math.round((Ts + (T0 - Ts) * Math.exp(-k * t)) * 100) / 100; return numQ(r, { d, q: `Coffee at $${T0}^\\circ$C sits in a $${Ts}^\\circ$C room with $k = ${k}$. Find its temperature after $${t}$ minutes (nearest hundredth).`, v, wrong: [Math.round(T0 * Math.exp(-k * t) * 100) / 100, Math.round((Ts + (T0 - Ts) * Math.exp(-k)) * 100) / 100, Math.round((T0 - k * t * (T0 - Ts)) * 100) / 100], hint: 'T = Tₛ + (T₀ − Tₛ)e^{−kt}.', steps: [`$T = ${Ts} + ${T0 - Ts}e^{-${k}(${t})} \\approx ${num(v)}$.`] }); }
      const T = r.i(Ts + 5, T0 - 5), tt = Math.round((Math.log((T0 - Ts) / (T - Ts)) / k) * 100) / 100;
      return numQ(r, { d, q: `An object cools from $${T0}^\\circ$ in a $${Ts}^\\circ$ room with $k = ${k}$. When does it reach $${T}^\\circ$? (Nearest hundredth.)`, v: tt, wrong: [Math.round((Math.log(T0 / T) / k) * 100) / 100, Math.round(((T0 - T) / (k * (T0 - Ts))) * 100) / 100, Math.round(tt * 2 * 100) / 100], hint: 'Solve for t with ln.', steps: [`$${T - Ts} = ${T0 - Ts}e^{-${k}t}$.`, `$t = \\frac{\\ln(${T0 - Ts}/${T - Ts})}{${k}} \\approx ${num(tt)}$.`] });
    }, 'Using $T = T_0e^{-kt}$, which ignores the surrounding temperature.'),

  T('param-second', 'Second Derivatives of Parametric Curves',
    'For $x(t)$, $y(t)$: $\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}$, and $\\frac{d^2y}{dx^2} = \\dfrac{\\frac{d}{dt}\\left(\\frac{dy}{dx}\\right)}{dx/dt}$. Divide by $dx/dt$ again: do not just differentiate $dy/dx$ with respect to $t$.',
    (r, d) => {
      const a = r.nz(1, 3), t = r.i(1, 3);
      // x = a t, y = t³ → dy/dx = 3t²/a, d²y/dx² = (6t/a)/a
      if (d === 1) return fracQ(r, { d, q: `$x = ${a === 1 ? '' : a}t$, $y = t^3$. Find $\\dfrac{dy}{dx}$ at $t = ${t}$.`, n: 3 * t * t, den: a, wrong: [[3 * t * t * a, 1], [a, 3 * t * t], [6 * t, a]], hint: '(dy/dt)/(dx/dt).', steps: [`$\\frac{3t^2}{${a}}$ at $t = ${t}$: $${fr(3 * t * t, a)}$.`] });
      if (d === 2) return fracQ(r, { d, q: `$x = ${a === 1 ? '' : a}t$, $y = t^3$. Find $\\dfrac{d^2y}{dx^2}$ at $t = ${t}$.`, n: 6 * t, den: a * a, wrong: [[6 * t, a], [3 * t * t, a * a], [6 * t * a, 1]], hint: 'Differentiate dy/dx in t, then divide by dx/dt.', steps: [`$\\frac{dy}{dx} = \\frac{3t^2}{${a}}$; $\\frac{d}{dt} = \\frac{6t}{${a}}$.`, `Divide by $${a}$: $${fr(6 * t, a * a)}$.`] });
      // x = t², y = t³: dy/dx = 3t/2, d²y/dx² = (3/2)/(2t) = 3/(4t)
      return fracQ(r, { d, q: `$x = t^2$, $y = t^3$. Find $\\dfrac{d^2y}{dx^2}$ at $t = ${t}$.`, n: 3, den: 4 * t, wrong: [[3, 2], [3 * t, 2], [3, 2 * t]], hint: 'dy/dx = 3t/2.', steps: ['$\\frac{dy}{dx} = \\frac{3t^2}{2t} = \\frac{3t}{2}$.', `$\\frac{d^2y}{dx^2} = \\frac{3/2}{2t} = ${fr(3, 4 * t)}$.`] });
    }, 'Stopping at $\\frac{d}{dt}(dy/dx)$ without dividing by $dx/dt$.'),

  T('param-speed', 'Speed & Distance on Parametric Curves',
    'Speed is $\\sqrt{(x\')^2 + (y\')^2}$. The distance traveled (arc length) from $t = a$ to $t = b$ is $\\displaystyle\\int_a^b \\sqrt{(x\'(t))^2 + (y\'(t))^2}\\,dt$.',
    (r, d) => {
      const [p, q, h] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), t = r.i(1, 4);
      if (d === 1) return numQ(r, { d, q: `A particle moves with $x(t) = ${p}t$, $y(t) = ${q}t ${sgn(r.i(-5, 5)).trim()}$. Find its speed.`, v: h, wrong: [p + q, h * h, q - p], hint: '√(x′² + y′²).', steps: [`$\\sqrt{${p}^2 + ${q}^2} = ${h}$.`] });
      if (d === 2) return numQ(r, { d, q: `$x(t) = ${p}t$, $y(t) = ${q}t$. Find the distance traveled from $t = 0$ to $t = ${t}$.`, v: h * t, wrong: [(p + q) * t, h, h * t * t], hint: 'Constant speed × time.', steps: [`Speed $${h}$; distance $${h} \\cdot ${t} = ${h * t}$.`] });
      const R = r.i(1, 6);
      return piQ(r, { d, q: `Find the distance traveled by $x = ${R}\\cos t$, $y = ${R}\\sin t$ from $t = 0$ to $t = \\pi$ (in terms of $\\pi$).`, k: R, wrong: [2 * R, R * R, R / 2], hint: 'Speed is constant R.', steps: [`Speed $= \\sqrt{${R * R}\\sin^2 t + ${R * R}\\cos^2 t} = ${R}$.`, `Distance $= ${R}\\pi$.`] });
    }, 'Integrating $x\' + y\'$ instead of $\\sqrt{(x\')^2 + (y\')^2}$.'),

  T('polar-deriv', 'Slopes of Polar Curves',
    'For $r = f(\\theta)$, use $x = r\\cos\\theta$, $y = r\\sin\\theta$: $\\dfrac{dy}{dx} = \\dfrac{r\'\\sin\\theta + r\\cos\\theta}{r\'\\cos\\theta - r\\sin\\theta}$. Also $\\frac{dr}{d\\theta}$ tells whether points move away from ($> 0$) or toward ($< 0$) the pole.',
    (r, d) => {
      const a = r.i(1, 5);
      if (d === 1) { const th = r.pick([[0, 'cos', a], [90, 'sin', 0]]); const v = -a * Math.sin(th[0] * Math.PI / 180); return numQ(r, { d, q: `For $r = ${a}\\cos\\theta$, find $\\dfrac{dr}{d\\theta}$ at $\\theta = ${th[0] === 0 ? '0' : '\\frac\\pi2'}$.`, v: Math.round(v), wrong: [a, -Math.round(v) || a + 1, 0 === Math.round(v) ? 1 : 0], hint: 'Differentiate r in θ.', steps: [`$r' = -${a}\\sin\\theta$; value $${Math.round(v)}$.`] }); }
      if (d === 2) { const ans = '\\text{moving toward the pole}'; return choiceQ(r, { d, q: `For $r = ${a} + \\cos\\theta$ at $\\theta = \\frac\\pi2$, is the point moving away from or toward the pole?`, a: ans, wrong: ['\\text{moving away from the pole}', '\\text{not moving}', '\\text{cannot tell}'], hint: 'Sign of dr/dθ.', steps: ['$r\' = -\\sin\\theta = -1 < 0$: toward the pole.'] }); }
      // r = θ at θ = π/2: x = θcosθ, y = θ sinθ; dy/dx = (sin + θcos)/(cos − θ sin) = 1/(−π/2) = −2/π
      return P({ d, q: 'Find $\\dfrac{dy}{dx}$ for $r = \\theta$ at $\\theta = \\frac\\pi2$.', a: '-\\dfrac{2}{\\pi}', ans: { type: 'num', value: -2 / Math.PI }, input: '-2/pi', hint: 'Use the polar slope formula.', choices: mc(r, '-\\dfrac{2}{\\pi}', ['\\dfrac{2}{\\pi}', '-\\dfrac{\\pi}{2}', '0']),
        steps: ['$r\' = 1$. Numerator: $\\sin\\frac\\pi2 + \\frac\\pi2\\cos\\frac\\pi2 = 1$.', 'Denominator: $\\cos\\frac\\pi2 - \\frac\\pi2\\sin\\frac\\pi2 = -\\frac\\pi2$.', '$\\frac{dy}{dx} = -\\frac2\\pi$.'] });
    }, 'Using $\\frac{dr}{d\\theta}$ as the slope $\\frac{dy}{dx}$.'),

  T('polar-between', 'Area of Polar Regions',
    'Area $= \\frac12\\int_\\alpha^\\beta r^2\\,d\\theta$. For one petal, integrate between consecutive zeros of $r$. Between two curves: $\\frac12\\int_\\alpha^\\beta (r_{\\text{outer}}^2 - r_{\\text{inner}}^2)\\,d\\theta$.',
    (r, d) => {
      const a = r.i(1, 4), n = r.pick([2, 3]);
      if (d === 1) return piQ(r, { d, q: `Find the area inside $r = ${a}$ (a circle) using the polar area formula (in terms of $\\pi$).`, k: a * a, wrong: [2 * a * a, a, (a * a) / 2], hint: '½∫₀^{2π} r² dθ.', steps: [`$\\frac12\\int_0^{2\\pi} ${a * a}\\,d\\theta = ${piTex(a * a)}$.`] });
      if (d === 2) return piQ(r, { d, q: `Find the area of one petal of $r = ${a}\\cos(${n}\\theta)$ (in terms of $\\pi$).`, k: (a * a) / (4 * n), wrong: [(a * a) / (2 * n), (a * a) / n, (a * a) / 4], hint: `One petal: θ from −π/${2 * n} to π/${2 * n}.`, steps: [`$\\frac12\\int_{-\\pi/${2 * n}}^{\\pi/${2 * n}} ${a * a}\\cos^2(${n}\\theta)\\,d\\theta = ${piTex((a * a) / (4 * n))}$.`] });
      return piQ(r, { d, q: `Find the area inside $r = ${2 * a}$ and outside $r = ${a}$ (in terms of $\\pi$).`, k: 3 * a * a, wrong: [a * a, 4 * a * a, 2 * a * a], hint: 'Outer² − inner².', steps: [`$\\frac12\\int_0^{2\\pi} (${4 * a * a} - ${a * a})\\,d\\theta = ${piTex(3 * a * a)}$.`] });
    }, 'Forgetting the $\\frac12$ in the polar area formula.'),

  T('sequences', 'Convergence of Sequences',
    'A sequence $a_n$ converges if $\\lim_{n\\to\\infty} a_n$ is a finite number. Use limit techniques (compare degrees, L\'Hôpital, growth rates). Don\'t confuse a sequence converging with its series converging.',
    (r, d) => {
      const p = r.nz(-6, 6), q = r.nz(1, 6);
      if (d === 1) return fracQ(r, { d, q: `Find $\\displaystyle\\lim_{n\\to\\infty} \\dfrac{${p}n^2 + ${r.i(1, 9)}}{${q}n^2 - ${r.i(1, 9)}n}$.`, n: p, den: q, wrong: [[q, p], [0, 1], [p + 1, q]], hint: 'Equal degrees.', steps: [`Leading coefficients: $${fr(p, q)}$.`] });
      if (d === 2) return choiceQ(r, { d, q: `Does $a_n = \\dfrac{n^{${q}}}{e^n}$ converge? If so, to what?`, a: '\\text{converges to } 0', wrong: ['\\text{diverges}', '\\text{converges to } 1', `\\text{converges to } ${q + 1}`, '\\text{converges to } \\infty'], hint: 'Exponentials beat powers.', steps: ['$e^n$ grows faster, so $a_n \\to 0$.'] });
      const ans = '\\text{diverges}';
      return choiceQ(r, { d, q: 'Does $a_n = (-1)^n\\dfrac{n}{n + 1}$ converge?', a: ans, wrong: ['\\text{converges to } 0', '\\text{converges to } 1', '\\text{converges to } -1'], hint: 'Look at even and odd terms.', steps: ['Even terms $\\to 1$, odd terms $\\to -1$: no single limit.'] });
    }, 'Thinking $a_n \\to 0$ means the series $\\sum a_n$ converges.'),

  T('nth-term', 'The nth-Term Test for Divergence',
    'If $\\lim_{n\\to\\infty} a_n \\ne 0$ (or doesn\'t exist), then $\\sum a_n$ diverges. If the limit is $0$, the test tells you nothing: try another test.',
    (r, d) => {
      const p = r.nz(1, 6), q = r.nz(1, 6);
      if (d === 1) return yesNo(r, { d, q: `What does the $n$th-term test say about $\\displaystyle\\sum_{n=1}^\\infty \\dfrac{${p}n}{${q}n + 1}$?`, conv: false, hint: 'Find lim aₙ.', steps: [`$a_n \\to ${fr(p, q)} \\ne 0$: diverges.`] });
      const items = [['\\dfrac{1}{n}', '\\text{the test is inconclusive}', 'Terms go to $0$; the test says nothing (this harmonic series actually diverges).'], ['\\cos\\left(\\dfrac1n\\right)', DIV, '$\\cos(1/n) \\to 1 \\ne 0$: diverges.'], ['\\dfrac{n^2}{2^n}', '\\text{the test is inconclusive}', 'Terms go to $0$; use another test.'], ['\\left(1 + \\dfrac1n\\right)^n', DIV, 'Terms go to $e \\ne 0$: diverges.']];
      const [f, ans, why] = r.pick(items);
      return choiceQ(r, { d, q: `What does the $n$th-term test say about $\\displaystyle\\sum_{n=1}^\\infty ${f}$?`, a: ans, wrong: [CONV, DIV, '\\text{the test is inconclusive}', '\\text{converges to } 0'].filter((w) => w !== ans), hint: 'Only divergence can be concluded.', steps: [why] });
    }, 'Concluding a series converges because its terms go to $0$.'),

  T('telescoping', 'Telescoping Series',
    'If the terms can be written as $b_n - b_{n+1}$ (often via partial fractions), the partial sums collapse: $S_N = b_1 - b_{N+1}$. If $b_{N+1} \\to 0$, the sum is $b_1$.',
    (r, d) => {
      const k = r.i(1, 3);
      if (d === 1) return numQ(r, { d, q: 'Find $\\displaystyle\\sum_{n=1}^{\\infty} \\left(\\frac1n - \\frac1{n + 1}\\right)$.', v: 1, wrong: [0, 2, 0.5], hint: 'Write out a few terms.', steps: ['$S_N = 1 - \\frac{1}{N + 1} \\to 1$.'] });
      if (d === 2) return fracQ(r, { d, q: 'Find $\\displaystyle\\sum_{n=1}^{\\infty} \\dfrac{1}{n(n + 1)}$.', n: 1, den: 1, wrong: [[1, 2], [2, 1], [0, 1]], hint: 'Partial fractions: 1/n − 1/(n + 1).', steps: ['$\\frac{1}{n(n+1)} = \\frac1n - \\frac1{n+1}$.', 'Sum $= 1$.'] });
      // sum 1/(n(n+k)) = (1/k)(1 + 1/2 + ... + 1/k)
      let H = 0; for (let j = 1; j <= k + 1; j++) H += 1 / j;
      const kk = k + 1, val = H / kk;
      const [nn, dd] = reduce(Math.round(val * 3600), 3600);
      return fracQ(r, { d, q: `Find $\\displaystyle\\sum_{n=1}^{\\infty} \\dfrac{${kk}}{n(n + ${kk})}$.`, n: Math.round(H * 60), den: 60, wrong: [[1, 1], [kk, 1], [Math.round(H * 60) - 30, 60]], hint: 'Partial fractions, then many terms cancel.', steps: [`$\\frac{${kk}}{n(n + ${kk})} = \\frac1n - \\frac{1}{n + ${kk}}$.`, `Survivors: $1 + \\dots + \\frac1{${kk}} = ${fr(Math.round(H * 60), 60)}$.`] });
    }, 'Assuming every term cancels. The first few $b_n$ survive.'),

  T('p-series', 'p-Series & the Integral Test',
    '$\\sum \\frac{1}{n^p}$ converges if $p > 1$ and diverges if $p \\le 1$ (the harmonic series $p = 1$ diverges). Integral test: for positive decreasing $f$, $\\sum f(n)$ and $\\int_1^\\infty f(x)\\,dx$ converge or diverge together.',
    (r, d) => {
      const p = r.pick([0.5, 1, 1.01, 2, 3, 0.9, 4 / 3]);
      const pt = p === 0.5 ? '\\sqrt n' : p === 4 / 3 ? 'n^{4/3}' : `n^{${num(p)}}`;
      if (d < 3) return yesNo(r, { d, q: `Does $\\displaystyle\\sum_{n=1}^{\\infty} \\dfrac{1}{${pt}}$ converge?`, conv: p > 1, hint: 'p-series test.', steps: [`$p = ${num(p, 3)}$: ${p > 1 ? 'converges' : 'diverges'}.`] });
      const items = [['\\dfrac{1}{n\\ln n}', false, '$\\int_2^\\infty \\frac{dx}{x\\ln x} = [\\ln(\\ln x)]_2^\\infty = \\infty$.'], ['\\dfrac{1}{n(\\ln n)^2}', true, '$\\int_2^\\infty \\frac{dx}{x(\\ln x)^2} = \\frac{1}{\\ln 2}$, finite.'], ['\\dfrac{n}{e^{n^2}}', true, '$\\int_1^\\infty xe^{-x^2}\\,dx = \\frac{1}{2e}$.']];
      const [f, conv, why] = r.pick(items);
      return yesNo(r, { d, q: `Use the integral test: does $\\displaystyle\\sum_{n=2}^{\\infty} ${f}$ converge?`, conv, hint: 'Integrate the matching function.', steps: [why] });
    }, 'Thinking the harmonic series converges because its terms shrink.'),

  T('comparison', 'Comparison Tests',
    'Direct comparison: if $0 \\le a_n \\le b_n$ and $\\sum b_n$ converges, so does $\\sum a_n$ (and if $\\sum a_n$ diverges, so does $\\sum b_n$). Limit comparison: if $\\lim \\frac{a_n}{b_n} = L$ with $0 < L < \\infty$, both series do the same thing.',
    (r, d) => {
      const items = [['\\dfrac{1}{n^2 + 3}', true, 'Compare with $\\frac1{n^2}$ (converges).'], ['\\dfrac{1}{\\sqrt n - 0.5}', false, 'Larger than $\\frac1{\\sqrt n}$ (diverges).'], ['\\dfrac{3n + 1}{n^3 + 2}', true, 'Limit-compare with $\\frac1{n^2}$: $L = 3$.'], ['\\dfrac{n}{n^2 + 1}', false, 'Limit-compare with $\\frac1n$: $L = 1$.'], ['\\dfrac{2^n}{3^n + 1}', true, 'Less than $(2/3)^n$, a convergent geometric series.'], ['\\dfrac{\\sqrt{n}}{n + 4}', false, 'Limit-compare with $\\frac{1}{\\sqrt n}$: $L = 1$.']];
      const [f, conv, why] = r.pick(d === 1 ? [items[0], items[1], items[4]] : items);
      return yesNo(r, { d, q: `Does $\\displaystyle\\sum_{n=1}^{\\infty} ${f}$ converge or diverge?`, conv, hint: 'Compare with the dominant terms.', steps: [why] });
    }, 'Choosing a comparison series in the wrong direction (bigger than a divergent one proves nothing).'),

  T('ratio-test', 'The Ratio Test',
    'Compute $L = \\lim_{n\\to\\infty}\\left|\\frac{a_{n+1}}{a_n}\\right|$. If $L < 1$ the series converges absolutely; if $L > 1$ it diverges; if $L = 1$ the test is inconclusive. It works best with factorials and powers like $3^n$.',
    (r, d) => {
      const b = r.i(2, 6), k = r.i(1, 4);
      const items = [[`\\dfrac{${b}^n}{n!}`, 0, true], [`\\dfrac{n^${k}}{${b}^n}`, 1 / b, true], [`\\dfrac{n!}{${b}^n}`, Infinity, false], [`\\dfrac{${b}^n}{n^${k}}`, b, false], [`\\dfrac{(n!)^2}{(2n)!}`, 0.25, true]];
      const [f, L, conv] = r.pick(d === 1 ? items.slice(0, 2) : items);
      if (d === 2 && r.bool()) {
        const val = Number.isFinite(L) ? L : null;
        if (val !== null) return numQ(r, { d, q: `For $\\displaystyle\\sum ${f}$, find $L = \\lim\\left|\\frac{a_{n+1}}{a_n}\\right|$.`, v: r4(val), wrong: [1, r4(val * 2 + 0.1), b], fmt: (x) => num(x, 4), hint: 'Simplify the ratio.', steps: [`$L = ${num(r4(val), 4)}$.`] });
      }
      return yesNo(r, { d, q: `Use the ratio test on $\\displaystyle\\sum_{n=1}^{\\infty} ${f}$.`, conv, hint: 'Find L.', steps: [`$L = ${Number.isFinite(L) ? num(L, 4) : '\\infty'}$.`, conv ? '$L < 1$: converges.' : '$L > 1$: diverges.'] });
    }, 'Concluding anything when $L = 1$. The test is inconclusive there.'),

  T('alt-series', 'Alternating Series & Error Bound',
    'Alternating series test: $\\sum (-1)^n b_n$ converges if $b_n$ decreases to $0$. Error bound: stopping after $N$ terms, the error is at most the first omitted term, $|S - S_N| \\le b_{N+1}$.',
    (r, d) => {
      const N = r.i(3, 9);
      if (d === 1) return yesNo(r, { d, q: 'Does $\\displaystyle\\sum_{n=1}^{\\infty} \\dfrac{(-1)^{n+1}}{n}$ converge?', conv: true, hint: 'Alternating series test.', steps: ['$b_n = \\frac1n$ decreases to $0$: converges (conditionally).'] });
      if (d === 2) return fracQ(r, { d, q: `Using $S_{${N}}$ to estimate $\\displaystyle\\sum_{n=1}^{\\infty} \\dfrac{(-1)^{n+1}}{n^2}$, what is the alternating series error bound?`, n: 1, den: (N + 1) ** 2, wrong: [[1, N * N], [1, N + 1], [1, (N + 2) ** 2]], hint: 'First omitted term.', steps: [`Error $\\le b_{${N + 1}} = \\frac{1}{${(N + 1) ** 2}}$.`] });
      return fracQ(r, { d, q: `Using the first $${N}$ terms of $\\displaystyle\\sum_{n=0}^{\\infty} \\dfrac{(-1)^n}{n!}$, bound the error.`, n: 1, den: fact(N), wrong: [[1, fact(N - 1)], [1, fact(N + 1)], [1, N]], hint: 'Terms n = 0 … N − 1 are used.', steps: [`First omitted term: $n = ${N}$, $\\frac{1}{${N}!} = \\frac1{${fact(N)}}$.`] });
    }, 'Using the last included term as the bound. It is the first omitted term.'),

  T('abs-cond', 'Absolute & Conditional Convergence',
    '$\\sum a_n$ converges absolutely if $\\sum |a_n|$ converges. It converges conditionally if $\\sum a_n$ converges but $\\sum|a_n|$ diverges. Absolute convergence implies convergence.',
    (r, d) => {
      const items = [['\\dfrac{(-1)^n}{n}', 'conditionally'], ['\\dfrac{(-1)^n}{n^2}', 'absolutely'], ['\\dfrac{(-1)^n}{\\sqrt n}', 'conditionally'], ['\\dfrac{(-1)^n n}{n + 1}', 'diverges'], ['\\dfrac{(-1)^n}{2^n}', 'absolutely'], ['\\dfrac{(-1)^n}{\\ln n}', 'conditionally']];
      const [f, kind] = r.pick(d === 1 ? items.slice(0, 2) : items);
      const map = { absolutely: '\\text{converges absolutely}', conditionally: '\\text{converges conditionally}', diverges: '\\text{diverges}' };
      return choiceQ(r, { d, q: `Classify $\\displaystyle\\sum_{n=2}^{\\infty} ${f}$.`, a: map[kind], wrong: [...Object.values(map).filter((w) => w !== map[kind]), '\\text{the test is inconclusive}'], hint: 'Test Σ|aₙ| first, then the alternating series.',
        steps: [kind === 'absolutely' ? '$\\sum |a_n|$ converges.' : kind === 'conditionally' ? '$\\sum|a_n|$ diverges, but the alternating series test passes.' : 'Terms do not go to $0$.'] });
    }, 'Calling a series absolutely convergent just because it alternates.'),

  T('interval', 'Interval of Convergence',
    'Find the radius $R$ with the ratio test, giving $|x - a| < R$. Then test each endpoint separately by plugging it in: endpoints can converge or diverge independently.',
    (r, d) => {
      const a = r.i(-4, 4), R = r.i(1, 5);
      const base = `\\sum_{n=1}^{\\infty} \\dfrac{(x ${sgn(-a).trim()})^n}{${R === 1 ? '' : R + '^n'}${R === 1 ? 'n' : ' n'}}`.replace('(x + 0)', 'x');
      if (d === 1) return numQ(r, { d, q: `Find the radius of convergence of $\\displaystyle${base}$.`, v: R, wrong: [1 / R, 2 * R, a || R + 1], hint: 'Ratio test.', steps: [`$\\left|\\frac{x ${sgn(-a).trim()}}{${R}}\\right| < 1$.`, `$R = ${R}$.`] });
      const ans = `[${a - R}, ${a + R})`;
      return choiceQ(r, { d, q: `Find the interval of convergence of $\\displaystyle${base}$.`, a: ans, wrong: [`(${a - R}, ${a + R})`, `[${a - R}, ${a + R}]`, `(${a - R}, ${a + R}]`, `(${-a - R}, ${-a + R})`].filter((w) => w !== ans), hint: 'Test both endpoints.',
        steps: [`Radius $${R}$, center $${a}$.`, `At $x = ${a + R}$: $\\sum\\frac1n$ diverges. At $x = ${a - R}$: $\\sum\\frac{(-1)^n}{n}$ converges.`, `$${ans}$.`] });
    }, 'Skipping the endpoint checks.'),

  T('series-ops', 'Building New Series from Known Ones',
    'Start from a known series and transform it: substitute ($e^{-x^2} = \\sum \\frac{(-x^2)^n}{n!}$), multiply by powers of $x$, or differentiate/integrate term by term ($\\frac{1}{(1 - x)^2} = \\sum n x^{n-1}$). The radius stays the same.',
    (r, d) => {
      const k = r.i(2, 4);
      if (d === 1) { const n = r.i(1, 3), c = (-1) ** n / fact(n); return fracQ(r, { d, q: `What is the coefficient of $x^{${2 * n}}$ in the Maclaurin series for $e^{-x^2}$?`, n: (-1) ** n, den: fact(n), wrong: [[1, fact(n)], [(-1) ** n, fact(2 * n)], [1, fact(2 * n)]], hint: 'Substitute −x² into eˣ.', steps: [`$e^{u} = \\sum \\frac{u^n}{n!}$ with $u = -x^2$.`, `Coefficient of $x^{${2 * n}}$: $\\frac{(-1)^{${n}}}{${n}!} = ${fr((-1) ** n, fact(n))}$.`] }); }
      if (d === 2) return numQ(r, { d, q: `What is the coefficient of $x^{${k}}$ in the series for $\\dfrac{1}{(1 - x)^2}$?`, v: k + 1, wrong: [k, 1, k * k], hint: 'Differentiate 1/(1 − x) = Σ xⁿ.', steps: ['$\\frac{1}{(1 - x)^2} = \\sum_{n\\ge1} n x^{n-1}$.', `Coefficient of $x^{${k}}$: $${k + 1}$.`] });
      return fracQ(r, { d, q: `What is the coefficient of $x^{${2 * k + 1}}$ in the Maclaurin series for $\\tan^{-1}x$?`, n: (-1) ** k, den: 2 * k + 1, wrong: [[1, 2 * k + 1], [(-1) ** k, fact(2 * k + 1)], [(-1) ** (k + 1), 2 * k + 1]], hint: 'Integrate 1/(1 + x²) = Σ(−x²)ⁿ.', steps: ['$\\tan^{-1}x = \\sum \\frac{(-1)^n x^{2n+1}}{2n + 1}$.', `Coefficient: $${fr((-1) ** k, 2 * k + 1)}$.`] });
    }, 'Forgetting that substituting $-x^2$ doubles every exponent.'),

  T('taylor-approx', 'Approximating with Taylor Polynomials',
    'Plug a value near the center into a Taylor polynomial to estimate the function: $e^{0.1} \\approx 1 + 0.1 + \\frac{0.1^2}{2}$. More terms and a closer center give better estimates.',
    (r, d) => {
      const x = r.pick([0.1, 0.2, 0.3, 0.5]);
      if (d === 1) { const v = r4(1 + x + x * x / 2); return numQ(r, { d, q: `Use the degree-2 Maclaurin polynomial of $e^x$ to estimate $e^{${x}}$ (4 decimals).`, v, wrong: [r4(1 + x), r4(Math.exp(x)), r4(1 + x + x * x)], fmt: (y) => num(y, 4), hint: '1 + x + x²/2.', steps: [`$1 + ${x} + \\frac{${x}^2}{2} = ${num(v, 4)}$.`] }); }
      if (d === 2) { const v = r4(x - x ** 3 / 6); return numQ(r, { d, q: `Use the degree-3 Maclaurin polynomial of $\\sin x$ to estimate $\\sin(${x})$ (4 decimals).`, v, wrong: [r4(x), r4(x - x ** 3 / 3), r4(x + x ** 3 / 6)], fmt: (y) => num(y, 4), hint: 'x − x³/6.', steps: [`$${x} - \\frac{${x}^3}{6} = ${num(v, 4)}$.`] }); }
      const v = r4(x - x * x / 2 + x ** 3 / 3);
      return numQ(r, { d, q: `Use the degree-3 Maclaurin polynomial of $\\ln(1 + x)$ to estimate $\\ln(${num(1 + x)})$ (4 decimals).`, v, wrong: [r4(x - x * x / 2), r4(x + x * x / 2 + x ** 3 / 3), r4(Math.log(1 + x) + 0.001)], fmt: (y) => num(y, 4), hint: 'x − x²/2 + x³/3.', steps: [`$${x} - \\frac{${x}^2}{2} + \\frac{${x}^3}{3} = ${num(v, 4)}$.`] });
    }, 'Plugging in $1 + x$ instead of $x$ for the $\\ln(1 + x)$ series.'),

  T('known-sums', 'Summing Series with Known Functions',
    'Recognize a numeric series as a known Maclaurin series evaluated at a point: $\\sum \\frac{x^n}{n!} = e^x$, $\\sum \\frac{(-1)^n x^{2n+1}}{(2n+1)!} = \\sin x$, $\\sum (-1)^{n+1}\\frac{x^n}{n} = \\ln(1 + x)$, $\\sum x^n = \\frac{1}{1 - x}$.',
    (r, d) => {
      const k = r.i(2, 5);
      if (d === 1) return P({ d, q: `Find $\\displaystyle\\sum_{n=0}^{\\infty} \\dfrac{${k}^n}{n!}$.`, a: `e^{${k}}`, ans: { type: 'num', value: Math.exp(k) }, input: `e^${k}`, hint: 'eˣ at x = ' + k + '.', choices: mc(r, `e^{${k}}`, [`e^{1/${k}}`, `${k}e`, `\\frac{1}{1 - ${k}}`]), steps: [`This is $e^x$ with $x = ${k}$.`] });
      if (d === 2) return P({ d, q: `Find $\\displaystyle\\sum_{n=0}^{\\infty} \\dfrac{(-1)^n}{${k}^n\\, n!}$.`, a: `e^{-1/${k}}`, ans: { type: 'num', value: Math.exp(-1 / k) }, input: `e^(-1/${k})`, hint: 'x = −1/k.', choices: mc(r, `e^{-1/${k}}`, [`e^{1/${k}}`, `e^{-${k}}`, `\\frac{${k}}{${k} + 1}`]), steps: [`$e^x$ with $x = -\\frac1{${k}}$.`] });
      return P({ d, q: 'Find $\\displaystyle\\sum_{n=1}^{\\infty} \\dfrac{(-1)^{n+1}}{n}$.', a: '\\ln 2', ans: { type: 'num', value: Math.log(2) }, input: 'ln(2)', hint: 'ln(1 + x) at x = 1.', choices: mc(r, '\\ln 2', ['1', 'e', '\\frac{\\pi}{4}']), steps: ['$\\ln(1 + x) = \\sum (-1)^{n+1}\\frac{x^n}{n}$ at $x = 1$.'] });
    }, 'Misreading the starting index (n = 0 versus n = 1) and getting an answer off by the first term.')
];
