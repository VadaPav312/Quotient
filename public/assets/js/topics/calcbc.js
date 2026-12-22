import { P, mc, mcNum, fr, frp, num, poly, polyp, sgn, lin, paren, reduce, radical, radTex, radp, gcd } from './kit.js';

const T = (id, title, summary, gen) => ({ id: `calcbc.${id}`, title, summary, gen });
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const coefX = (c, v = 'x') => (c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`);
const piFrac = (n, d) => { [n, d] = reduce(n, d); return d === 1 ? `${n === 1 ? '' : n}\\pi` : `\\frac{${n === 1 ? '' : n}\\pi}{${d}}`; };

export default {
  id: 'calcbc', name: 'Calculus BC', short: 'Calc BC', color: 'var(--c-calcbc)',
  blurb: 'Advanced integration, parametric, polar and vector calculus, differential equations and infinite series.',
  units: [
    { title: 'Integration Techniques', topics: [
      T('parts', 'Integration by Parts',
        '$\\int u\\,dv = uv - \\int v\\,du$. Choose $u$ by LIATE (Logs, Inverse trig, Algebraic, Trig, Exponential): the earlier type is usually $u$.',
        (r, d) => {
          const k = r.i(1, 4), kt = k === 1 ? '' : k;
          if (d === 1) {
            // ∫ x e^{kx} dx = e^{kx}(x/k - 1/k^2)
            const t = `\\frac{x e^{${kt}x}}{${k}} - \\frac{e^{${kt}x}}{${k * k}} + C`.replace(/\\frac\{(.+?)\}\{1\}/g, '$1');
            const val = `x*exp(${k}*x)/${k} - exp(${k}*x)/${k * k}`;
            return P({ d, q: `Find $\\displaystyle\\int x e^{${kt}x}\\,dx$.`, a: t, ans: { type: 'expr', value: val, constant: true }, input: `${val} + C`,
              choices: mc(r, t, [`\\frac{x^2 e^{${kt}x}}{2} + C`, `\\frac{x e^{${kt}x}}{${k}} + \\frac{e^{${kt}x}}{${k * k}} + C`.replace(/\\frac\{(.+?)\}\{1\}/g, '$1'), `x e^{${kt}x} - e^{${kt}x} + C`].filter((s) => s !== t), (j) => `\\frac{x e^{${kt}x}}{${k + j}} - \\frac{e^{${kt}x}}{${(k + j) ** 2}} + C`),
              hint: 'Let u = x and dv = e^(kx) dx.',
              steps: [`$u = x$, $du = dx$; $dv = e^{${kt}x}dx$, $v = \\frac{1}{${k}}e^{${kt}x}$.`, `$\\int = \\frac{x}{${k}}e^{${kt}x} - \\int \\frac{1}{${k}}e^{${kt}x}\\,dx$.`, `$= ${t}$.`] });
          }
          if (d === 2) {
            const fn = r.pick(['sin', 'cos']);
            // ∫ x sin(kx) = -x cos(kx)/k + sin(kx)/k^2 ; ∫ x cos(kx) = x sin(kx)/k + cos(kx)/k^2
            const t = fn === 'sin'
              ? `-\\frac{x\\cos(${kt}x)}{${k}} + \\frac{\\sin(${kt}x)}{${k * k}} + C`
              : `\\frac{x\\sin(${kt}x)}{${k}} + \\frac{\\cos(${kt}x)}{${k * k}} + C`;
            const clean = (s) => s.replace(/\\frac\{(.+?)\}\{1\}/g, '$1');
            const val = fn === 'sin' ? `-x*cos(${k}*x)/${k} + sin(${k}*x)/${k * k}` : `x*sin(${k}*x)/${k} + cos(${k}*x)/${k * k}`;
            const tt = clean(t);
            return P({ d, q: `Find $\\displaystyle\\int x\\${fn}(${kt}x)\\,dx$.`, a: tt, ans: { type: 'expr', value: val, constant: true }, input: `${val} + C`,
              choices: mc(r, tt, [clean(tt.replace(/\+ \\frac\{\\(sin|cos)/, '- \\frac{\\$1')), clean(fn === 'sin' ? `\\frac{x\\cos(${kt}x)}{${k}} + \\frac{\\sin(${kt}x)}{${k * k}} + C` : `-\\frac{x\\sin(${kt}x)}{${k}} + \\frac{\\cos(${kt}x)}{${k * k}} + C`), clean(`\\frac{x^2}{2}\\${fn}(${kt}x) + C`)], (j) => clean(t.replace(`{${k * k}}`, `{${k * k + j}}`))),
              hint: `Let u = x and dv = ${fn}(${kt}x) dx.`,
              steps: [`$u = x$, $dv = \\${fn}(${kt}x)\\,dx$, $v = ${fn === 'sin' ? '-' : ''}\\frac{1}{${k}}\\${fn === 'sin' ? 'cos' : 'sin'}(${kt}x)$.`, `$uv - \\int v\\,du = ${fn === 'sin' ? '-' : ''}\\frac{x}{${k}}\\${fn === 'sin' ? 'cos' : 'sin'}(${kt}x) ${fn === 'sin' ? '+' : '-'} \\int ${fn === 'sin' ? '' : ''}\\frac{1}{${k}}\\${fn === 'sin' ? 'cos' : 'sin'}(${kt}x)\\,dx$.`, `$= ${tt}$.`] });
          }
          // ∫ x^n ln x dx = x^{n+1} ln x/(n+1) - x^{n+1}/(n+1)^2
          const n = r.i(1, 4), m = n + 1;
          const t = `\\frac{x^{${m}}\\ln x}{${m}} - \\frac{x^{${m}}}{${m * m}} + C`;
          const val = `x^${m}*log(x)/${m} - x^${m}/${m * m}`;
          return P({ d, q: `Find $\\displaystyle\\int ${n === 1 ? 'x' : `x^{${n}}`}\\ln x\\,dx$.`, a: t, ans: { type: 'expr', value: val, constant: true }, input: `${val} + C`,
            choices: mc(r, t, [`\\frac{x^{${m}}\\ln x}{${m}} + \\frac{x^{${m}}}{${m * m}} + C`, `\\frac{x^{${m}}}{${m}}\\cdot\\frac{1}{x} + C`, `x^{${n}}(x\\ln x - x) + C`]),
            hint: 'LIATE: let u = ln x.',
            steps: [`$u = \\ln x$, $du = \\frac{dx}{x}$; $dv = x^{${n}}dx$, $v = \\frac{x^{${m}}}{${m}}$.`, `$\\int = \\frac{x^{${m}}\\ln x}{${m}} - \\int \\frac{x^{${n}}}{${m}}\\,dx$.`, `$= ${t}$.`] });
        }),
      T('partial-fractions', 'Partial Fractions',
        'Factor the denominator and split: $\\frac{px+q}{(x-a)(x-b)} = \\frac{A}{x-a} + \\frac{B}{x-b}$. Solve for $A$ and $B$ (cover-up: plug in $x = a$, $x = b$), then integrate each piece to a log.',
        (r, d) => {
          const a = r.nz(-5, 5); let b = r.nz(-5, 5); if (b === a) b = a + 1; if (b === 0) b = a + 2;
          const A = r.nz(-4, 4), B = r.nz(-4, 4);
          // numerator: A(x - b) + B(x - a) = (A + B)x - (A b + B a)
          const p = A + B, q = -(A * b + B * a);
          const den = poly([1, -(a + b), a * b]);
          const top = poly([p, q]);
          if (d === 1) {
            return P({ d, q: `Find $A$ if $\\dfrac{${top}}{${den}} = \\dfrac{A}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}} + \\dfrac{B}{x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}$.`, a: `A = ${A}`, ans: { type: 'num', value: A },
              choices: mcNum(r, A, [B, -A, p]), hint: `Multiply through, then set x = ${a}.`,
              steps: [`$${top} = A(x ${b < 0 ? '+' : '-'} ${Math.abs(b)}) + B(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})$.`, `Let $x = ${a}$: $${p * a + q} = A(${a - b})$.`, `$A = ${A}$.`] });
          }
          const lnA = `${A === 1 ? '' : A === -1 ? '-' : A}\\ln|x ${a < 0 ? '+' : '-'} ${Math.abs(a)}|`;
          const lnB = `${B < 0 ? '-' : '+'} ${Math.abs(B) === 1 ? '' : Math.abs(B)}\\ln|x ${b < 0 ? '+' : '-'} ${Math.abs(b)}|`;
          if (d === 2) {
            const t = `${lnA} ${lnB} + C`;
            const val = `${A}*log(abs(x - (${a}))) + ${B}*log(abs(x - (${b})))`;
            const lnA2 = `${B === 1 ? '' : B === -1 ? '-' : B}\\ln|x ${a < 0 ? '+' : '-'} ${Math.abs(a)}|`, lnB2 = `${A < 0 ? '-' : '+'} ${Math.abs(A) === 1 ? '' : Math.abs(A)}\\ln|x ${b < 0 ? '+' : '-'} ${Math.abs(b)}|`;
            return P({ d, q: `Find $\\displaystyle\\int \\dfrac{${top}}{${den}}\\,dx$.`, a: t, ans: { type: 'expr', value: val, constant: true }, input: `${val} + C`,
              choices: mc(r, t, [`${lnA2} ${lnB2} + C`, `\\ln|${den}| + C`, `${lnA} ${lnB.replace(/^[+-]/, (s) => (s === '+' ? '-' : '+'))} + C`], (j) => (A + j === 0 ? null : `${A + j === 1 ? '' : A + j === -1 ? '-' : A + j}\\ln|x ${a < 0 ? '+' : '-'} ${Math.abs(a)}| ${lnB} + C`)),
              hint: 'Split into partial fractions first.',
              steps: [`Factor: $${den} = (x ${a < 0 ? '+' : '-'} ${Math.abs(a)})(x ${b < 0 ? '+' : '-'} ${Math.abs(b)})$.`, `Cover-up: $A = ${A}$, $B = ${B}$.`, `$\\int \\left(\\frac{${A}}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}} + \\frac{${B}}{x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}\\right)dx = ${t}$.`] });
          }
          // definite: ∫_2^3 1/(x(x-1)) dx type with nice ln answer → numeric
          const lo = Math.max(a, b) + 1, hi = lo + r.i(1, 3);
          const v = A * Math.log(Math.abs((hi - a) / (lo - a))) + B * Math.log(Math.abs((hi - b) / (lo - b)));
          const R = Math.round(v * 1000) / 1000;
          return P({ d, q: `Evaluate $\\displaystyle\\int_{${lo}}^{${hi}} \\dfrac{${top}}{${den}}\\,dx$ to three decimal places.`, a: num(R, 3), ans: { type: 'num', value: R, atol: 0.0011 }, input: num(R, 3),
            choices: mcNum(r, R, [Math.round((B * Math.log(Math.abs((hi - a) / (lo - a))) + A * Math.log(Math.abs((hi - b) / (lo - b)))) * 1000) / 1000, -R, Math.round(Math.log(Math.abs((hi - a) * (hi - b) / ((lo - a) * (lo - b)))) * 1000) / 1000], (x) => num(x, 3)),
            hint: 'Antiderivative first, then plug in the limits.',
            steps: [`Antiderivative: $${lnA} ${lnB}$.`, `Evaluate from $${lo}$ to $${hi}$: $${A}\\ln\\frac{${Math.abs(hi - a)}}{${Math.abs(lo - a)}} ${B < 0 ? '-' : '+'} ${Math.abs(B)}\\ln\\frac{${Math.abs(hi - b)}}{${Math.abs(lo - b)}}$.`, `$\\approx ${num(R, 3)}$.`] });
        }),
      T('improper', 'Improper Integrals',
        'Replace the infinite limit (or the bad point) with a variable and take a limit. $\\int_1^\\infty \\frac{1}{x^p}dx$ converges to $\\frac{1}{p-1}$ when $p > 1$ and diverges when $p \\le 1$.',
        (r, d) => {
          if (d === 1) {
            const p = r.i(2, 6), [n, dd] = reduce(1, p - 1);
            return P({ d, q: `Evaluate $\\displaystyle\\int_1^\\infty \\dfrac{1}{x^{${p}}}\\,dx$.`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(1, p), '\\text{diverges}', fr(1, p + 1)], (j) => fr(1, p + j)), hint: 'Antiderivative of x^(−p) is x^(1−p)/(1−p).',
              steps: [`$\\lim_{b\\to\\infty} \\left[\\frac{x^{${1 - p}}}{${1 - p}}\\right]_1^b = \\lim_{b\\to\\infty}\\left(\\frac{b^{${1 - p}}}{${1 - p}} - \\frac{1}{${1 - p}}\\right)$.`, `$b^{${1 - p}} \\to 0$, so the value is $${fr(n, dd)}$.`] });
          }
          if (d === 2) {
            const k = r.i(1, 5), c = r.i(1, 4);
            const [n, dd] = reduce(c, k);
            return P({ d, q: `Evaluate $\\displaystyle\\int_0^\\infty ${c === 1 ? '' : c}e^{-${k === 1 ? '' : k}x}\\,dx$.`, a: fr(n, dd), ans: { type: 'num', value: c / k }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), ['\\text{diverges}', fr(k, c), String(c)], (j) => fr(c + j, k)), hint: 'Antiderivative: −(c/k)e^(−kx).',
              steps: [`$\\lim_{b\\to\\infty}\\left[-\\frac{${c}}{${k}}e^{-${k}x}\\right]_0^b$.`, `$= 0 - \\left(-\\frac{${c}}{${k}}\\right) = ${fr(n, dd)}$.`] });
          }
          const p = r.pick([0.5, 1, 2, 3, 1.5]);
          const conv = p > 1;
          const t = conv ? '\\text{Converges}' : '\\text{Diverges}';
          const pt = p === 0.5 ? '\\sqrt{x}' : p === 1.5 ? 'x\\sqrt{x}' : p === 1 ? 'x' : `x^{${p}}`;
          return P({ d, q: `Does $\\displaystyle\\int_1^\\infty \\dfrac{1}{${pt}}\\,dx$ converge or diverge?`, a: t, ans: { type: 'choice' },
            choices: mc(r, t, ['\\text{Converges}', '\\text{Diverges}', '\\text{Converges to } 0', '\\text{Cannot be determined}']), hint: 'Compare p to 1.',
            steps: [`This is a p-integral with $p = ${p}$.`, conv ? `$p > 1$, so it converges (to $${fr(...reduce(2, 2 * p - 2))}$).` : `$p \\le 1$, so it diverges.`] });
        })
    ] },
    { title: "L'Hôpital, Parametric & Polar", topics: [
      T('lhopital', "L'Hôpital's Rule",
        'If a limit gives $\\frac00$ or $\\frac{\\infty}{\\infty}$, then $\\lim \\frac{f}{g} = \\lim \\frac{f\'}{g\'}$ (if the new limit exists). You may need to apply it more than once.',
        (r, d) => {
          const k = r.i(2, 7), m = r.i(1, 5);
          if (d === 1) {
            const [n, dd] = reduce(k, m);
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to0} \\dfrac{e^{${k}x} - 1}{${m === 1 ? '' : m}x}$.`, a: fr(n, dd), ans: { type: 'num', value: k / m }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), ['0', fr(1, m), '1'], (j) => fr(n + j, dd)), hint: '0/0: differentiate top and bottom.',
              steps: [`Substitution gives $\\frac00$.`, `L'Hôpital: $\\lim \\dfrac{${k}e^{${k}x}}{${m}}$.`, `$= ${fr(n, dd)}$.`] });
          }
          if (d === 2) {
            const [n, dd] = reduce(k * k, 2 * m);
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to0} \\dfrac{1 - \\cos(${k}x)}{${m === 1 ? '' : m}x^2}$.`, a: fr(n, dd), ans: { type: 'num', value: (k * k) / (2 * m) }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(k, 2 * m), fr(k * k, m), '0'], (j) => fr(n + j, dd)), hint: 'Apply the rule twice.',
              steps: [`$\\frac00$: differentiate: $\\dfrac{${k}\\sin(${k}x)}{${2 * m}x}$, still $\\frac00$.`, `Again: $\\dfrac{${k * k}\\cos(${k}x)}{${2 * m}}$.`, `At $x = 0$: $${fr(n, dd)}$.`] });
          }
          const p = r.i(2, 4);
          return P({ d, q: `Evaluate $\\displaystyle\\lim_{x\\to\\infty} \\dfrac{x^{${p}}}{e^{${k === 1 ? '' : k}x}}$.`, a: '0', ans: { type: 'num', value: 0 },
            choices: mc(r, '0', ['\\infty', '1', fr(fact(p), k ** p)]), hint: 'Apply the rule repeatedly until the power of x is gone.',
            steps: [`$\\frac{\\infty}{\\infty}$: apply L'Hôpital $${p}$ times.`, `Top becomes $${fact(p)}$, bottom $${k ** p}e^{${k}x} \\to \\infty$.`, 'Limit $= 0$: exponentials beat polynomials.'] });
        }),
      T('parametric', 'Parametric Derivatives',
        'For $x(t), y(t)$: $\\frac{dy}{dx} = \\dfrac{dy/dt}{dx/dt}$. Second derivative: $\\frac{d^2y}{dx^2} = \\dfrac{\\frac{d}{dt}\\left(\\frac{dy}{dx}\\right)}{dx/dt}$.',
        (r, d) => {
          const a = r.nz(-4, 4), b = r.i(-5, 5), c = r.nz(-3, 3), e = r.i(-5, 5), t0 = r.nz(-3, 3);
          if (d < 3) {
            // x = a t + b ... d1: x = t^2 + b, y = c t^3 + e t
            const xco = d === 1 ? [1, 0, b] : [a, 0, b];
            const yco = [c, 0, e, 0];
            const dx = 2 * xco[0] * t0, dy = 3 * c * t0 * t0 + e;
            if (dx === 0) return null;
            const [n, dd] = reduce(dy, dx);
            return P({ d, q: `Find $\\frac{dy}{dx}$ at $t = ${t0}$ for $x = ${poly(xco, 't')}$, $y = ${poly(yco, 't')}$.`, a: fr(n, dd), ans: { type: 'num', value: dy / dx }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(dx, dy || 1), fr(dy, 1), fr(-dy, dx)], (j) => fr(n + j, dd)), hint: 'Divide dy/dt by dx/dt.',
              steps: [`$\\frac{dx}{dt} = ${poly([2 * xco[0], 0], 't')}$, $\\frac{dy}{dt} = ${poly([3 * c, 0, e], 't')}$.`, `At $t = ${t0}$: $\\frac{dx}{dt} = ${dx}$, $\\frac{dy}{dt} = ${dy}$.`, `$\\frac{dy}{dx} = \\frac{${dy}}{${dx}} = ${fr(n, dd)}$.`] });
          }
          // speed / horizontal tangent: x = t^2, y = t^3 - 3k^2 t: horizontal tangent where dy/dt=0: t = ±k
          const kk = r.i(1, 4);
          const t1 = kk;
          const pt = [t1 * t1, t1 ** 3 - 3 * kk * kk * t1];
          return P({ d, q: `The curve $x = t^2$, $y = t^3 - ${3 * kk * kk}t$ has a horizontal tangent for some $t > 0$. Find that point $(x, y)$.`, a: `(${pt[0]}, ${pt[1]})`, ans: { type: 'tuple', value: pt },
            choices: mc(r, `(${pt[0]}, ${pt[1]})`, [`(${pt[0]}, ${-pt[1]})`, `(${t1}, ${pt[1]})`, `(0, 0)`], (j) => `(${pt[0] + j}, ${pt[1]})`), hint: 'Horizontal tangent: dy/dt = 0 (with dx/dt ≠ 0).',
            steps: [`$\\frac{dy}{dt} = 3t^2 - ${3 * kk * kk} = 0 \\Rightarrow t = ${kk}$ (taking $t > 0$).`, `$\\frac{dx}{dt} = 2t = ${2 * kk} \\ne 0$.`, `Point: $(${pt[0]}, ${pt[1]})$.`] });
        }),
      T('polar-area', 'Polar Area',
        'Area enclosed by a polar curve: $A = \\frac12\\int_\\alpha^\\beta r^2\\,d\\theta$. A rose $r = a\\cos(n\\theta)$ has petal area $\\frac{\\pi a^2}{4n}$ each; a circle $r = a\\sin\\theta$ has area $\\frac{\\pi a^2}{4}$.',
        (r, d) => {
          const a = r.i(1, 6) * 2;
          if (d === 1) {
            const t = piFrac(a * a, 4);
            return P({ d, q: `Find the area enclosed by $r = ${a}\\sin\\theta$.`, a: t, ans: { type: 'num', value: (Math.PI * a * a) / 4 }, input: `${(a * a) / 4}pi`,
              choices: mc(r, t, [piFrac(a * a, 1), piFrac(a * a, 2), piFrac(a, 1)], (j) => piFrac(a * a / 4 + j, 1)), hint: 'This is a circle of diameter a.',
              steps: [`$A = \\frac12\\int_0^\\pi ${a * a}\\sin^2\\theta\\,d\\theta$.`, `$\\int_0^\\pi \\sin^2\\theta\\,d\\theta = \\frac\\pi2$.`, `$A = \\frac12\\cdot${a * a}\\cdot\\frac\\pi2 = ${t}$.`] });
          }
          const n = r.pick([2, 3, 4, 5]);
          const petals = n % 2 ? n : 2 * n;
          const one = piFrac(a * a, 4 * n);
          if (d === 2) return P({ d, q: `Find the area of one petal of the rose $r = ${a}\\cos(${n}\\theta)$.`, a: one, ans: { type: 'num', value: (Math.PI * a * a) / (4 * n) }, input: `${a * a}pi/${4 * n}`,
            choices: mc(r, one, [piFrac(a * a, 2 * n), piFrac(a * a, 4), piFrac(a, 4 * n)], (j) => piFrac(a * a + j, 4 * n)), hint: `One petal spans θ from −π/(2·${n}) to π/(2·${n}).`,
            steps: [`One petal: $\\theta \\in \\left[-\\frac{\\pi}{${2 * n}}, \\frac{\\pi}{${2 * n}}\\right]$.`, `$A = \\frac12\\int ${a * a}\\cos^2(${n}\\theta)\\,d\\theta = \\frac12\\cdot${a * a}\\cdot\\frac{\\pi}{${2 * n}}$.`, `$= ${one}$.`] });
          const total = piFrac(a * a * petals, 4 * n);
          return P({ d, q: `Find the total area enclosed by all petals of $r = ${a}\\cos(${n}\\theta)$.`, a: total, ans: { type: 'num', value: (Math.PI * a * a * petals) / (4 * n) }, input: `${a * a * petals}pi/${4 * n}`,
            choices: mc(r, total, [piFrac(a * a * n, 4 * n), one, piFrac(a * a, 1)], (j) => piFrac(a * a * petals + j, 4 * n)), hint: `${n} is ${n % 2 ? 'odd' : 'even'}: the rose has ${petals} petals.`,
            steps: [`$n = ${n}$ is ${n % 2 ? 'odd → n' : 'even → 2n'} $= ${petals}$ petals.`, `Each petal: $${one}$.`, `Total: $${petals}\\cdot${one} = ${total}$.`] });
        })
    ] },
    { title: 'Vectors & Differential Equations', topics: [
      T('vector-motion', 'Vector-Valued Motion',
        'For position $\\vec r(t) = \\langle x(t), y(t)\\rangle$: velocity $\\vec v = \\vec r\\,\'(t)$, acceleration $\\vec a = \\vec v\\,\'(t)$, speed $|\\vec v| = \\sqrt{x\'(t)^2 + y\'(t)^2}$.',
        (r, d) => {
          const a = r.nz(-3, 3), b = r.i(-4, 4), c = r.nz(-3, 3), t0 = r.i(0, 3);
          // x = a t^2 + b t, y = c t^3
          const vx = 2 * a * t0 + b, vy = 3 * c * t0 * t0;
          if (d === 1) {
            const t = `\\langle ${vx}, ${vy}\\rangle`;
            return P({ d, q: `A particle has position $\\vec r(t) = \\langle ${poly([a, b, 0], 't')}, ${poly([c, 0, 0, 0], 't')}\\rangle$. Find its velocity at $t = ${t0}$.`, a: t, ans: { type: 'tuple', value: [vx, vy] }, input: `(${vx}, ${vy})`,
              choices: mc(r, t, [`\\langle ${a * t0 * t0 + b * t0}, ${c * t0 ** 3}\\rangle`, `\\langle ${2 * a}, ${6 * c * t0}\\rangle`, `\\langle ${vy}, ${vx}\\rangle`], (j) => `\\langle ${vx + j}, ${vy}\\rangle`), hint: 'Differentiate each component.',
              steps: [`$\\vec v(t) = \\langle ${poly([2 * a, b], 't')}, ${poly([3 * c, 0, 0], 't')}\\rangle$.`, `$\\vec v(${t0}) = \\langle ${vx}, ${vy}\\rangle$.`] });
          }
          if (d === 2) {
            const S = vx * vx + vy * vy, [k, m] = radical(S), t = radTex(k, m);
            if (S === 0) return null;
            return P({ d, q: `A particle has position $\\vec r(t) = \\langle ${poly([a, b, 0], 't')}, ${poly([c, 0, 0, 0], 't')}\\rangle$. Find its speed at $t = ${t0}$.`, a: t, ans: { type: 'num', value: Math.sqrt(S) }, input: radp(k, m),
              choices: mc(r, t, [String(Math.abs(vx) + Math.abs(vy)), String(S), radTex(...radical(S + 1))], (j) => radTex(...radical(S + j + 1))), hint: 'Speed = magnitude of velocity.',
              steps: [`$\\vec v(${t0}) = \\langle ${vx}, ${vy}\\rangle$.`, `Speed $= \\sqrt{${paren(vx)}^2 + ${paren(vy)}^2} = \\sqrt{${S}}${m > 1 && k > 1 ? ` = ${t}` : m === 1 ? ` = ${k}` : ''}$.`] });
          }
          // total distance with constant speed components: x = 3t, y = 4t on [0, T] → 5T, scaled triple
          const [p, q, h] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), T0 = r.i(2, 6);
          return P({ d, q: `A particle moves with velocity $\\vec v(t) = \\langle ${p}, ${q}\\rangle$ for $0 \\le t \\le ${T0}$. Find the total distance traveled.`, a: `${h * T0}`, ans: { type: 'num', value: h * T0 },
            choices: mcNum(r, h * T0, [(p + q) * T0, h, p * q * T0]), hint: 'Distance = ∫ speed dt.',
            steps: [`Speed $= \\sqrt{${p}^2 + ${q}^2} = ${h}$.`, `Distance $= \\int_0^{${T0}} ${h}\\,dt = ${h * T0}$.`] });
        }),
      T('euler', "Euler's Method",
        'Approximate a solution of $\\frac{dy}{dx} = f(x, y)$ from $(x_0, y_0)$ with step $h$: $y_{n+1} = y_n + h\\,f(x_n, y_n)$, $x_{n+1} = x_n + h$.',
        (r, d) => {
          const a = r.nz(-3, 3), b = r.i(-3, 3);
          const steps = d === 1 ? 1 : d === 2 ? 2 : 3;
          const h = r.pick([0.5, 0.1, 1, 0.25].slice(0, d === 3 ? 4 : 3));
          const useY = d >= 2;
          const f = (x, y) => (useY ? a * x + y : a * x + b);
          let x = r.i(-1, 2), y = r.i(-3, 4);
          const x0 = x, y0 = y;
          const log = [];
          for (let i = 0; i < steps; i++) {
            const s = f(x, y);
            const ny = Math.round((y + h * s) * 1e6) / 1e6;
            log.push(`$y_{${i + 1}} = ${num(y)} + ${h}\\cdot(${num(s)}) = ${num(ny)}$ at $x = ${num(x + h)}$.`);
            y = ny; x = Math.round((x + h) * 1e6) / 1e6;
          }
          const fTex = useY ? `${coefX(a)} + y` : lin(a, b);
          return P({ d, q: `Use Euler's method with step $h = ${h}$ to approximate $y(${num(x)})$ for $\\frac{dy}{dx} = ${fTex}$, $y(${x0}) = ${y0}$.`, a: num(y), ans: { type: 'num', value: y, atol: 1e-4 }, input: num(y),
            choices: mcNum(r, y, [y0 + (x - x0) * f(x0, y0) * 2, y + h, y0 + steps * f(x0, y0)]), hint: 'One step: new y = old y + h · slope.',
            steps: log });
        }),
      T('logistic', 'Logistic & Exponential Models',
        'Exponential: $\\frac{dy}{dt} = ky \\Rightarrow y = y_0e^{kt}$. Logistic: $\\frac{dP}{dt} = kP\\left(1 - \\frac PL\\right)$ approaches the carrying capacity $L$; growth is fastest at $P = \\frac L2$.',
        (r, d) => {
          if (d === 1) {
            const y0 = r.pick([10, 20, 50, 100]), k = r.pick([0.1, 0.2, 0.05, 0.3]), t = r.i(2, 10);
            const v = Math.round(y0 * Math.exp(k * t) * 100) / 100;
            return P({ d, q: `$\\frac{dy}{dt} = ${k}y$ and $y(0) = ${y0}$. Find $y(${t})$ to the nearest hundredth.`, a: num(v, 2), ans: { type: 'num', value: v, atol: 0.0051 }, input: num(v, 2),
              choices: mcNum(r, v, [Math.round(y0 * (1 + k) * t * 100) / 100, Math.round(y0 * Math.exp(k) * 100) / 100, Math.round((y0 + k * t) * 100) / 100], (x) => num(x, 2)), hint: 'y = y₀e^(kt)',
              steps: [`Separable: $y = ${y0}e^{${k}t}$.`, `$y(${t}) = ${y0}e^{${num(k * t)}} \\approx ${num(v, 2)}$.`] });
          }
          const L = r.pick([200, 500, 800, 1000, 1200, 5000]), k = r.pick([0.2, 0.3, 0.5, 0.8]);
          if (d === 2) {
            const ask = r.pick(['cap', 'half']);
            const v = ask === 'cap' ? L : L / 2;
            return P({ d, q: `A population satisfies $\\frac{dP}{dt} = ${k}P\\left(1 - \\frac{P}{${L}}\\right)$. ${ask === 'cap' ? 'Find $\\lim_{t\\to\\infty} P(t)$ if $P(0) = 10$.' : 'At what population is it growing fastest?'}`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [ask === 'cap' ? L / 2 : L, k * L, L / 4]), hint: ask === 'cap' ? 'The carrying capacity is the number in the denominator.' : 'Growth is fastest at half the carrying capacity.',
              steps: ask === 'cap' ? [`Carrying capacity $L = ${L}$.`, `$P(t) \\to ${L}$.`] : [`$\\frac{dP}{dt}$ is a parabola in $P$ with roots $0$ and $${L}$.`, `Its maximum is at the vertex: $P = \\frac{${L}}{2} = ${L / 2}$.`] });
          }
          const P0 = L / 4;
          const v = k * P0 * (1 - P0 / L);
          return P({ d, q: `For $\\frac{dP}{dt} = ${k}P\\left(1 - \\frac{P}{${L}}\\right)$, find $\\frac{dP}{dt}$ when $P = ${P0}$.`, a: num(v), ans: { type: 'num', value: v },
            choices: mcNum(r, v, [k * P0, k * P0 * (P0 / L), k * L / 4]), hint: 'Substitute P into the right side.',
            steps: [`$${k}(${P0})\\left(1 - \\frac{${P0}}{${L}}\\right) = ${num(k * P0)}\\cdot\\frac34 = ${num(v)}$.`] });
        })
    ] },
    { title: 'Series Convergence', topics: [
      T('geo-series', 'Geometric Series',
        '$\\sum_{n=0}^{\\infty} ar^n$ converges to $\\frac{a}{1-r}$ when $|r| < 1$ and diverges when $|r| \\ge 1$. Find $a$ as the first term and $r$ as the ratio of consecutive terms.',
        (r, d) => {
          const a = r.nz(-6, 9), [rn, rd] = r.pick([[1, 2], [1, 3], [2, 3], [-1, 2], [-1, 3], [1, 4], [3, 4], [-2, 3]]);
          const [sn, sd] = reduce(a * rd, rd - rn);
          if (d < 3) {
            const start = d === 1 ? 0 : 1;
            const first = start === 0 ? [a, 1] : reduce(a * rn, rd);
            const [s2n, s2d] = reduce(first[0] * rd, first[1] * (rd - rn));
            const sum = d === 1 ? fr(sn, sd) : fr(s2n, s2d);
            const val = d === 1 ? sn / sd : s2n / s2d;
            return P({ d, q: `Find $\\displaystyle\\sum_{n=${start}}^{\\infty} ${a === 1 ? '' : a === -1 ? '-' : a}\\left(${fr(rn, rd)}\\right)^n$.`, a: sum, ans: { type: 'num', value: val }, input: d === 1 ? frp(sn, sd) : frp(s2n, s2d),
              choices: mc(r, sum, [fr(a * rd, rd + rn), fr(sn * 2, sd), '\\text{diverges}', d === 1 ? fr(s2n, s2d) : fr(sn, sd)], (j) => fr((d === 1 ? sn : s2n) + j, d === 1 ? sd : s2d)),
              hint: start === 1 ? 'The first term is at n = 1, not 1.' : 'S = a/(1 − r).',
              steps: [`First term: $${fr(...first)}$, ratio $r = ${fr(rn, rd)}$ with $|r| < 1$.`, `$S = \\dfrac{${fr(...first)}}{1 - ${rn < 0 ? `\\left(${fr(rn, rd)}\\right)` : fr(rn, rd)}} = ${sum}$.`] });
          }
          // repeating decimal 0.\overline{ab}
          const ab = r.i(10, 98);
          const [n, dd] = reduce(ab, 99);
          return P({ d, q: `Write $0.\\overline{${ab}}$ as a fraction in lowest terms using a geometric series.`, a: fr(n, dd), ans: { type: 'num', value: ab / 99 }, input: frp(n, dd),
            choices: mc(r, fr(n, dd), [fr(ab, 100), fr(ab, 90), fr(ab, 999)], (j) => fr(ab + j, 99)), hint: `0.${ab}${ab}… = ${ab}/100 + ${ab}/100² + …`,
            steps: [`$0.\\overline{${ab}} = \\frac{${ab}}{100} + \\frac{${ab}}{100^2} + \\cdots$, with $a = \\frac{${ab}}{100}$ and $r = \\frac1{100}$.`, `$S = \\dfrac{${ab}/100}{1 - 1/100} = \\dfrac{${ab}}{99} = ${fr(n, dd)}$.`] });
        }),
      T('convergence', 'Convergence Tests',
        '<b>nth-term test</b>: if $a_n \\not\\to 0$, diverges. <b>p-series</b> $\\sum\\frac1{n^p}$ converges iff $p > 1$. <b>Ratio test</b>: $L = \\lim\\left|\\frac{a_{n+1}}{a_n}\\right|$, converges if $L < 1$. <b>Alternating series</b> converge if terms decrease to $0$.',
        (r, d) => {
          const C = '\\text{Converges}', D = '\\text{Diverges}';
          const pool = {
            1: [
              ['\\sum \\frac{1}{n^{2}}', C, 'p-series with $p = 2 > 1$: converges.'],
              ['\\sum \\frac{1}{n}', D, 'Harmonic series ($p = 1$): diverges.'],
              ['\\sum \\frac{1}{\\sqrt{n}}', D, 'p-series with $p = \\frac12 \\le 1$: diverges.'],
              ['\\sum \\frac{n}{n+1}', D, '$a_n \\to 1 \\ne 0$: diverges by the nth-term test.'],
              ['\\sum \\frac{1}{n^{3}}', C, 'p-series with $p = 3 > 1$: converges.'],
              ['\\sum \\frac{3n^2}{n^2 + 5}', D, '$a_n \\to 3 \\ne 0$: diverges by the nth-term test.']
            ],
            2: [
              ['\\sum \\frac{(-1)^n}{n}', C, 'Alternating, terms decrease to 0: converges (conditionally).'],
              ['\\sum \\frac{1}{n^2 + 1}', C, 'Compare with $\\sum \\frac1{n^2}$: converges.'],
              ['\\sum \\frac{1}{2n + 3}', D, 'Limit compare with $\\sum\\frac1n$: diverges.'],
              ['\\sum \\frac{(-1)^n n}{n + 2}', D, '$|a_n| \\to 1$, so $a_n \\not\\to 0$: diverges.'],
              ['\\sum \\frac{n}{n^3 + 1}', C, 'Limit compare with $\\sum\\frac1{n^2}$: converges.'],
              ['\\sum \\frac{\\ln n}{n}', D, '$\\frac{\\ln n}{n} > \\frac1n$ for $n \\ge 3$: diverges by comparison.']
            ],
            3: [
              ['\\sum \\frac{n!}{3^n}', D, 'Ratio test: $\\frac{n+1}{3} \\to \\infty$: diverges.'],
              ['\\sum \\frac{2^n}{n!}', C, 'Ratio test: $\\frac{2}{n+1} \\to 0 < 1$: converges.'],
              ['\\sum \\frac{n^2}{2^n}', C, 'Ratio test: $\\frac{(n+1)^2}{2n^2} \\to \\frac12 < 1$: converges.'],
              ['\\sum \\frac{3^n}{n^5}', D, 'Ratio test: limit is $3 > 1$: diverges.'],
              ['\\sum \\frac{n!}{n^n}', C, 'Ratio test: $\\left(\\frac{n}{n+1}\\right)^n \\to \\frac1e < 1$: converges.'],
              ['\\sum \\frac{1}{n\\ln n}', D, 'Integral test: $\\int \\frac{dx}{x\\ln x} = \\ln(\\ln x) \\to \\infty$: diverges.']
            ]
          };
          const [s, ans, why] = r.pick(pool[d]);
          return P({ d, q: `Does $\\displaystyle${s.replace('\\sum', '\\sum_{n=' + (s.includes('ln n}{n}') || s.includes('n\\ln n') ? '2' : '1') + '}^{\\infty}')}$ converge or diverge?`, a: ans, ans: { type: 'choice' },
            choices: mc(r, ans, [C, D, '\\text{Converges to } 0', '\\text{The test is inconclusive}']), hint: 'Check the nth-term test first, then pick a test that fits the form.',
            steps: [why] });
        }),
      T('radius', 'Radius of Convergence',
        'For a power series $\\sum c_n(x-a)^n$, use the ratio test: it converges where $\\lim\\left|\\frac{c_{n+1}}{c_n}\\right||x - a| < 1$. The radius $R$ is the distance from the center $a$ to where convergence stops.',
        (r, d) => {
          const k = r.i(2, 9), a = r.i(-4, 4);
          if (d === 1) {
            return P({ d, q: `Find the radius of convergence of $\\displaystyle\\sum_{n=0}^{\\infty} \\frac{x^n}{${k}^n}$.`, a: `${k}`, ans: { type: 'num', value: k },
              choices: mcNum(r, k, [1 / k, 1, k * k].filter((v) => Number.isInteger(v))), hint: 'This is geometric with ratio x/' + k + '.',
              steps: [`Geometric with $r = \\frac{x}{${k}}$.`, `Converges when $\\left|\\frac{x}{${k}}\\right| < 1$, so $|x| < ${k}$: $R = ${k}$.`] });
          }
          if (d === 2) {
            const t = `${a - 1} < x < ${a + 1}`;
            const xa = a === 0 ? 'x' : `(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})`;
            return P({ d, q: `The series $\\displaystyle\\sum_{n=1}^{\\infty} \\frac{${xa}^n}{n^2}$ has radius $1$. What is its center, and which open interval does it converge on?`, a: t, ans: { type: 'choice' },
              choices: mc(r, t, [`${-a - 1} < x < ${-a + 1}`, `${a - 2} < x < ${a + 2}`, `-1 < x < 1`, `${a} < x < ${a + 2}`], (j) => `${a - 1 - j} < x < ${a + 1 + 2 * j}`), hint: 'The center is the value that makes the base 0.',
              steps: [`Center $a = ${a}$, radius $1$.`, `Open interval: $${t}$. (Both endpoints also converge since $\\sum\\frac1{n^2}$ converges.)`] });
          }
          const m = r.i(2, 5);
          return P({ d, q: `Find the radius of convergence of $\\displaystyle\\sum_{n=0}^{\\infty} \\frac{${m}^n (x - ${a})^n}{n!}$.`.replace('x - -', 'x + ').replace('(x - 0)', 'x'), a: '\\infty', ans: { type: 'choice' },
            choices: mc(r, '\\infty', [String(m), fr(1, m), '0']), hint: 'Ratio test: the n! grows faster than any exponential.',
            steps: [`$\\left|\\frac{a_{n+1}}{a_n}\\right| = \\frac{${m}|x - ${a}|}{n + 1} \\to 0 < 1$ for every $x$.`, 'Converges for all $x$: $R = \\infty$.'] });
        })
    ] },
    { title: 'Taylor Series', topics: [
      T('taylor', 'Taylor Polynomials',
        'The Taylor polynomial at $x = a$: $P_n(x) = \\sum_{k=0}^n \\frac{f^{(k)}(a)}{k!}(x-a)^k$. The coefficient of $(x-a)^k$ is $\\frac{f^{(k)}(a)}{k!}$.',
        (r, d) => {
          if (d === 1) {
            const f0 = r.i(-5, 5), f1 = r.i(-6, 6), f2 = r.i(-8, 8) * 2;
            const t = `${poly([f2 / 2, f1, f0])}`;
            return P({ d, q: `$f(0) = ${f0}$, $f'(0) = ${f1}$, $f''(0) = ${f2}$. Find the second-degree Maclaurin polynomial.`, a: `P_2(x) = ${t}`, ans: { type: 'expr', value: polyp([f2 / 2, f1, f0]) }, input: polyp([f2 / 2, f1, f0]),
              choices: mc(r, `P_2(x) = ${t}`, [`P_2(x) = ${poly([f2, f1, f0])}`, `P_2(x) = ${poly([f0, f1, f2 / 2])}`, `P_2(x) = ${poly([f2 / 2, -f1, f0])}`], (j) => `P_2(x) = ${poly([f2 / 2 + j, f1, f0])}`),
              hint: "Divide f″(0) by 2!.", steps: [`$P_2(x) = f(0) + f'(0)x + \\frac{f''(0)}{2!}x^2$.`, `$= ${f0} + ${paren(f1)}x + \\frac{${f2}}{2}x^2 = ${t}$.`] });
          }
          if (d === 2) {
            const k = r.i(2, 5), n = r.i(2, 5);
            // f = e^{kx}: coefficient of x^n is k^n/n!
            const [cn, cd] = reduce(k ** n, fact(n));
            return P({ d, q: `Find the coefficient of $x^{${n}}$ in the Maclaurin series of $e^{${k}x}$.`, a: fr(cn, cd), ans: { type: 'num', value: k ** n / fact(n) }, input: frp(cn, cd),
              choices: mc(r, fr(cn, cd), [fr(k ** n, 1), fr(k, fact(n)), fr(1, fact(n))], (j) => fr(cn + j, cd)), hint: `Substitute ${k}x into the series for eˣ.`,
              steps: [`$e^u = \\sum\\frac{u^n}{n!}$ with $u = ${k}x$.`, `Coefficient of $x^{${n}}$: $\\frac{${k}^{${n}}}{${n}!} = \\frac{${k ** n}}{${fact(n)}} = ${fr(cn, cd)}$.`] });
          }
          // approximate ln(1 + x) or sqrt with P2 at a
          const x = r.pick([0.1, 0.2, 0.05, 0.3]);
          const v = Math.round((x - x * x / 2 + x ** 3 / 3) * 1e5) / 1e5;
          return P({ d, q: `Use the third-degree Maclaurin polynomial for $\\ln(1 + x)$ to approximate $\\ln(${num(1 + x)})$.`, a: num(v, 5), ans: { type: 'num', value: v, atol: 0.000006 }, input: num(v, 5),
            choices: mcNum(r, v, [Math.round((x + x * x / 2 + x ** 3 / 3) * 1e5) / 1e5, Math.round((x - x * x / 2) * 1e5) / 1e5, Math.round((x - x * x + x ** 3) * 1e5) / 1e5], (y) => num(y, 5)),
            hint: 'ln(1 + x) ≈ x − x²/2 + x³/3',
            steps: [`$P_3(x) = x - \\frac{x^2}{2} + \\frac{x^3}{3}$.`, `$P_3(${x}) = ${x} - ${num(x * x / 2, 6)} + ${num(x ** 3 / 3, 6)} \\approx ${num(v, 5)}$.`] });
        }),
      T('maclaurin', 'Known Maclaurin Series',
        '$e^x = \\sum\\frac{x^n}{n!}$, $\\sin x = \\sum\\frac{(-1)^nx^{2n+1}}{(2n+1)!}$, $\\cos x = \\sum\\frac{(-1)^nx^{2n}}{(2n)!}$, $\\frac1{1-x} = \\sum x^n$ ($|x|<1$). Build new series by substituting, multiplying, differentiating or integrating.',
        (r, d) => {
          const k = r.i(2, 4);
          const items = {
            1: [
              ['e^x', '1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\cdots', ['1 - x + \\frac{x^2}{2!} - \\frac{x^3}{3!} + \\cdots', 'x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots', '1 + x + x^2 + x^3 + \\cdots']],
              ['\\sin x', 'x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots', ['1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\cdots', 'x + \\frac{x^3}{3!} + \\frac{x^5}{5!} + \\cdots', 'x - \\frac{x^2}{2} + \\frac{x^3}{3} - \\cdots']],
              ['\\cos x', '1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\cdots', ['x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots', '1 + \\frac{x^2}{2!} + \\frac{x^4}{4!} + \\cdots', '1 - x^2 + x^4 - \\cdots']],
              ['\\frac{1}{1-x}', '1 + x + x^2 + x^3 + \\cdots', ['1 - x + x^2 - x^3 + \\cdots', '1 + x + \\frac{x^2}{2!} + \\cdots', 'x + \\frac{x^2}{2} + \\frac{x^3}{3} + \\cdots']]
            ],
            2: [
              [`e^{-x^2}`, '1 - x^2 + \\frac{x^4}{2!} - \\frac{x^6}{3!} + \\cdots', ['1 + x^2 + \\frac{x^4}{2!} + \\cdots', '1 - x + \\frac{x^2}{2!} - \\cdots', '1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\cdots']],
              [`\\frac{1}{1 + x^2}`, '1 - x^2 + x^4 - x^6 + \\cdots', ['1 + x^2 + x^4 + \\cdots', '1 - x + x^2 - \\cdots', 'x - \\frac{x^3}{3} + \\frac{x^5}{5} - \\cdots']],
              [`x\\cos x`, 'x - \\frac{x^3}{2!} + \\frac{x^5}{4!} - \\cdots', ['1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\cdots', 'x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots', 'x + \\frac{x^3}{2!} + \\frac{x^5}{4!} + \\cdots']],
              [`\\sin(${k}x)`, `${k}x - \\frac{${k ** 3}x^3}{3!} + \\frac{${k ** 5}x^5}{5!} - \\cdots`, [`${k}x - \\frac{${k}x^3}{3!} + \\frac{${k}x^5}{5!} - \\cdots`, `x - \\frac{x^3}{3!} + \\cdots`, `1 - \\frac{${k * k}x^2}{2!} + \\cdots`]]
            ],
            3: [
              ['\\arctan x', 'x - \\frac{x^3}{3} + \\frac{x^5}{5} - \\cdots', ['x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots', '1 - x^2 + x^4 - \\cdots', 'x + \\frac{x^3}{3} + \\frac{x^5}{5} + \\cdots']],
              ['\\ln(1 + x)', 'x - \\frac{x^2}{2} + \\frac{x^3}{3} - \\cdots', ['x + \\frac{x^2}{2} + \\frac{x^3}{3} + \\cdots', '1 - x + x^2 - \\cdots', 'x - \\frac{x^2}{2!} + \\frac{x^3}{3!} - \\cdots']],
              ['\\frac{1}{(1-x)^2}', '1 + 2x + 3x^2 + 4x^3 + \\cdots', ['1 + x + x^2 + \\cdots', '1 - 2x + 3x^2 - \\cdots', '2 + 6x + 12x^2 + \\cdots']]
            ]
          };
          const [f, ans, wrongs] = r.pick(items[d]);
          const how = {
            'e^x': 'Every derivative of $e^x$ is $1$ at $0$.', '\\sin x': 'Only odd powers, alternating signs.', '\\cos x': 'Only even powers, alternating signs.', '\\frac{1}{1-x}': 'Geometric series with ratio $x$.',
            'e^{-x^2}': 'Substitute $u = -x^2$ into $e^u$.', '\\frac{1}{1 + x^2}': 'Geometric series with ratio $-x^2$.', 'x\\cos x': 'Multiply the cosine series by $x$.',
            '\\arctan x': 'Integrate $\\frac1{1+x^2} = 1 - x^2 + x^4 - \\cdots$ term by term.', '\\ln(1 + x)': 'Integrate $\\frac1{1+x} = 1 - x + x^2 - \\cdots$.', '\\frac{1}{(1-x)^2}': 'Differentiate $\\frac1{1-x} = 1 + x + x^2 + \\cdots$.'
          }[f] || `Substitute $u = ${k}x$ into the sine series.`;
          return P({ d, q: `Which is the Maclaurin series for $${f}$?`, a: ans, ans: { type: 'choice' }, choices: mc(r, ans, wrongs), hint: 'Start from a series you know and transform it.', steps: [how, `$${f} = ${ans}$.`] });
        }),
      T('lagrange', 'Lagrange Error Bound',
        'If $|f^{(n+1)}(z)| \\le M$ between $a$ and $x$, then $|f(x) - P_n(x)| \\le \\frac{M}{(n+1)!}|x - a|^{n+1}$. For alternating series, the error is at most the first omitted term.',
        (r, d) => {
          const n = r.i(1, 4), x = r.pick([0.1, 0.2, 0.5]);
          if (d < 3) {
            const M = d === 1 ? 1 : r.pick([2, 3, 4, 6]);
            const v = (M * x ** (n + 1)) / fact(n + 1);
            const R = Number(v.toPrecision(3));
            return P({ d, q: `Suppose $|f^{(${n + 1})}(z)| \\le ${M}$ for all $z$. Bound the error of $P_{${n}}(${x})$ centered at $0$.`, a: `${R}`, ans: { type: 'num', value: R, rtol: 0.006 }, input: String(R),
              choices: mc(r, `${R}`, [String(Number(((M * x ** n) / fact(n)).toPrecision(3))), String(Number((x ** (n + 1) / fact(n + 1) * (M === 1 ? 2 : 1)).toPrecision(3))), String(Number(((M * x ** (n + 1)) / (n + 1)).toPrecision(3)))], (j) => String(Number((R * (1 + j)).toPrecision(3)))),
              hint: 'Use M |x − a|^(n+1) / (n+1)!.',
              steps: [`$\\text{Error} \\le \\dfrac{${M}}{${n + 1}!}|${x}|^{${n + 1}} = \\dfrac{${M}\\cdot${num(x ** (n + 1), 6)}}{${fact(n + 1)}}$.`, `$\\approx ${R}$.`] });
          }
          // alternating series: sin(x) with P = x - x^3/6, error ≤ x^5/120
          const xs = r.pick([0.1, 0.2, 0.3, 0.5]);
          const v = Number((xs ** 5 / 120).toPrecision(3));
          return P({ d, q: `$\\sin(${xs})$ is approximated by $${xs} - \\frac{${xs}^3}{6}$. Using the alternating series error bound, the error is at most:`, a: `${v}`, ans: { type: 'num', value: v, rtol: 0.006 }, input: String(v),
            choices: mc(r, `${v}`, [String(Number((xs ** 3 / 6).toPrecision(3))), String(Number((xs ** 4 / 24).toPrecision(3))), String(Number((xs ** 7 / 5040).toPrecision(3)))]),
            hint: 'The error is at most the first term left out.',
            steps: [`$\\sin x = x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots$ alternates with decreasing terms.`, `First omitted term: $\\frac{${xs}^5}{120} \\approx ${v}$.`] });
        })
    ] }
  ]
};
