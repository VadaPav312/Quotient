// Precalculus: topics added for the full-year course.
import { topicMaker, numQ, fracQ, choiceQ, tupleQ, setQ, fr, frp, num, poly, paren, reduce, gcd, sgn, mc, P, radical, radTex, radp, radTexPi, piMultiple } from '../kit.js';

const T = topicMaker('precalc');
const r2 = (x) => Math.round(x * 100) / 100;
const DEG = Math.PI / 180;
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const C_ = (n, k) => fact(n) / (fact(k) * fact(n - k));

export default [
  T('even-odd', 'Even & Odd Functions',
    '$f$ is even if $f(-x) = f(x)$ (symmetric about the $y$-axis) and odd if $f(-x) = -f(x)$ (symmetric about the origin). Polynomials with only even powers are even; only odd powers, odd. Most functions are neither.',
    (r, d) => {
      const kind = r.pick(['even', 'odd', 'neither']);
      const c = () => r.nz(-6, 6);
      let f;
      if (kind === 'even') f = d === 3 ? `${c()}x^4 ${sgn(c())}x^2 \\cos x`.replace(/ ([+-]) (\d+)x\^2 \\cos x/, ' $1 $2\\cos x') : poly([c(), 0, c(), 0, c()]);
      else if (kind === 'odd') f = d === 3 ? `${c()}x^3 ${sgn(c()).trim()}\\sin x` : poly([c(), 0, c(), 0]);
      else f = poly([c(), c(), 0, c()]);
      const ans = `\\text{${kind}}`;
      return choiceQ(r, { d, q: `Is $f(x) = ${f}$ even, odd, or neither?`, a: ans, wrong: ['\\text{even}', '\\text{odd}', '\\text{neither}', '\\text{both}'].filter((w) => w !== ans), hint: 'Compute f(−x) and compare.',
        steps: ['Replace $x$ with $-x$.', kind === 'even' ? '$f(-x) = f(x)$: even.' : kind === 'odd' ? '$f(-x) = -f(x)$: odd.' : 'Neither relation holds: neither.'] });
    }, 'Calling a function odd because it has an odd-degree term. Every term must be odd.'),

  T('increasing', 'Increasing, Decreasing & Extrema',
    'A function is increasing where its graph rises left to right and decreasing where it falls. For $y = a(x - h)^2 + k$ with $a > 0$ it decreases on $(-\\infty, h)$ and increases on $(h, \\infty)$; the vertex is the minimum.',
    (r, d) => {
      const h = r.i(-6, 6), k = r.i(-9, 9), a = d === 1 ? 1 : r.pick([-3, -2, -1, 1, 2, 3]);
      const f = `${a === 1 ? '' : a === -1 ? '-' : a}(x ${sgn(-h).trim()})^2 ${sgn(k).trim()}`;
      if (d < 3) {
        const ans = a > 0 ? `(${h}, \\infty)` : `(-\\infty, ${h})`;
        return choiceQ(r, { d, q: `On what interval is $f(x) = ${f}$ increasing?`, a: ans, wrong: [a > 0 ? `(-\\infty, ${h})` : `(${h}, \\infty)`, `(${-h}, \\infty)`, `(-\\infty, ${-h})`, `(${k}, \\infty)`, `(${h + 1}, \\infty)`, `(-\\infty, ${h - 1})`].filter((w) => w !== ans), hint: 'Find the vertex and which way it opens.',
          steps: [`Vertex at $x = ${h}$, opens ${a > 0 ? 'up' : 'down'}.`, `Increasing on $${ans}$.`] });
      }
      return numQ(r, { d, q: `Find the ${a > 0 ? 'minimum' : 'maximum'} value of $f(x) = ${f}$.`, v: k, wrong: [h, -k, a * k], hint: 'The vertex gives the extreme value.', steps: [`Vertex $(${h}, ${k})$, so the ${a > 0 ? 'minimum' : 'maximum'} is $${k}$.`] });
    }, 'Giving the interval in $y$-values. Intervals of increase are stated with $x$-values.'),

  T('synth-div', 'Synthetic Division',
    'To divide by $x - c$, bring down the leading coefficient, multiply by $c$, add to the next coefficient, and repeat. The last number is the remainder; the others are the quotient coefficients (one degree lower).',
    (r, d) => {
      const c = r.nz(-4, 4), q = [r.nz(-4, 4), r.i(-6, 6), r.i(-6, 6)], rem = d === 1 ? 0 : r.i(-9, 9);
      // dividend = (x - c) q(x) + rem
      const co = [q[0], q[1] - c * q[0], q[2] - c * q[1], -c * q[2] + rem];
      if (d < 3) return numQ(r, { d, q: `Divide $${poly(co)}$ by $x ${sgn(-c).trim()}$. What is the constant term of the quotient?`, v: q[2], wrong: [rem, co[3], q[1]], hint: 'Synthetic division with c = ' + c + '.',
        steps: [`Coefficients: $${co.join(', ')}$; use $c = ${c}$.`, `Quotient: $${poly(q)}$${rem ? `, remainder $${rem}$` : ''}.`] });
      return numQ(r, { d, q: `Find the remainder when $${poly(co)}$ is divided by $x ${sgn(-c).trim()}$.`, v: rem, wrong: [q[2], -rem || 1, co[3]], hint: 'The last number in synthetic division.', steps: [`Synthetic division gives quotient $${poly(q)}$.`, `Remainder $${rem}$.`] });
    }, 'Using $-c$ in the box when dividing by $x - c$. Use $c$ itself.'),

  T('holes', 'Holes in Rational Functions',
    'If a factor $(x - a)$ cancels from the numerator and denominator, the graph has a hole at $x = a$ instead of an asymptote. Find its $y$-value by plugging $a$ into the simplified function.',
    (r, d) => {
      const a = r.nz(-5, 5), b = r.nz(-5, 5), c = r.nz(-5, 5);
      if (a === b || a === c || b === c) return null;
      const f = `\\dfrac{${poly([1, -(a + b), a * b])}}{${poly([1, -(a + c), a * c])}}`;
      if (d === 1) return numQ(r, { d, q: `$f(x) = ${f}$ has a hole. At what $x$?`, v: a, wrong: [c, b, -a], hint: 'Which factor cancels?', steps: [`$f(x) = \\dfrac{(x ${sgn(-a).trim()})(x ${sgn(-b).trim()})}{(x ${sgn(-a).trim()})(x ${sgn(-c).trim()})}$.`, `$(x ${sgn(-a).trim()})$ cancels: hole at $x = ${a}$.`] });
      if (d === 2) return numQ(r, { d, q: `$f(x) = ${f}$. Where is its vertical asymptote? Give $x = ?$`, v: c, wrong: [a, b, -c], hint: 'The factor that does not cancel.', steps: [`After cancelling $(x ${sgn(-a).trim()})$, the denominator is $x ${sgn(-c).trim()}$.`, `Vertical asymptote $x = ${c}$.`] });
      return tupleQ(r, { d, q: `Find the hole in $f(x) = ${f}$ as a point.`, v: [a, (a - b) / (a - c)], wrong: [[a, 0], [c, (a - b) / (a - c)], [a, (a - c) / (a - b)]], hint: 'Plug the x-value into the simplified function.',
        steps: [`Simplified: $\\dfrac{x ${sgn(-b).trim()}}{x ${sgn(-c).trim()}}$.`, `At $x = ${a}$: $\\dfrac{${a - b}}{${a - c}} = ${fr(a - b, a - c)}$.`] , fmt: (v) => num(v) });
    }, 'Treating a cancelled factor as a vertical asymptote.'),

  T('slant', 'Slant Asymptotes',
    'When the numerator\'s degree is exactly one more than the denominator\'s, divide: the quotient (a line $y = mx + b$) is the slant asymptote. The remainder becomes negligible as $|x| \\to \\infty$.',
    (r, d) => {
      const m = r.nz(-4, 4), b = r.i(-6, 6), c = r.nz(-5, 5), rem = r.nz(-9, 9);
      // (m x + b)(x - c) + rem  over (x - c)
      const top = [m, b - m * c, -b * c + rem];
      const ask = d === 1 ? 'm' : 'b';
      return numQ(r, { d, q: `The slant asymptote of $f(x) = \\dfrac{${poly(top)}}{x ${sgn(-c).trim()}}$ is $y = mx + b$. Find $${ask}$.`, v: ask === 'm' ? m : b, wrong: ask === 'm' ? [-m, top[1], m + c] : [top[1], b - m * c, -b], hint: 'Divide the numerator by the denominator.',
        steps: [`Divide by $x ${sgn(-c).trim()}$: quotient $${poly([m, b])}$, remainder $${rem}$.`, `Slant asymptote $y = ${poly([m, b])}$.`] });
    }, 'Using the ratio of leading coefficients. That rule is for horizontal asymptotes.'),

  T('poly-ineq', 'Polynomial Inequalities',
    'Find all zeros, mark them on a number line, and test one value in each interval (a sign chart). Keep the intervals where the polynomial has the sign you want. Even-multiplicity zeros do not change the sign.',
    (r, d) => {
      const zs = r.shuffle([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4]).slice(0, 3).sort((a, b) => a - b);
      const [p, q, s] = zs, f = `(x ${sgn(-p).trim()})(x ${sgn(-q).trim()})(x ${sgn(-s).trim()})`.replace(/\(x \+ 0\)|\(x - 0\)/g, 'x');
      const gt = d === 1 ? true : r.bool();
      const pos = `${p} < x < ${q} \\text{ or } x > ${s}`, neg = `x < ${p} \\text{ or } ${q} < x < ${s}`;
      const ans = gt ? pos : neg;
      return choiceQ(r, { d, q: `Solve $${f} ${gt ? '>' : '<'} 0$.`, a: ans, wrong: [gt ? neg : pos, `${p} < x < ${s}`, `x > ${s}`, `x < ${p} \\text{ or } x > ${s}`].filter((w) => w !== ans), hint: 'Sign chart: test each interval.',
        steps: [`Zeros: $${p}, ${q}, ${s}$.`, 'For large $x$ all factors are positive; signs alternate moving left.', `$${ans}$.`] });
    }, 'Forgetting that signs alternate across each simple zero.'),

  T('exp-log-eq', 'Solving Exponential Equations with Logs',
    'Isolate the exponential, then take a log of both sides: $b^{x} = c \\Rightarrow x = \\frac{\\log c}{\\log b}$. With the variable on both sides, use $\\log(a^{x}) = x\\log a$ and collect the $x$ terms.',
    (r, d) => {
      const b = r.pick([2, 3, 5, 7]), c = r.pick([10, 20, 50, 100, 15, 40]);
      if (d === 1) { const v = r2(Math.log(c) / Math.log(b)); return numQ(r, { d, q: `Solve $${b}^x = ${c}$ to the nearest hundredth.`, v, wrong: [r2(Math.log(b) / Math.log(c)), r2(c / b), r2(Math.log(c / b))], hint: 'Take log of both sides.', steps: [`$x = \\frac{\\log ${c}}{\\log ${b}} \\approx ${num(v)}$.`] }); }
      if (d === 2) { const a = r.i(2, 6), k = r.i(1, 9); const v = r2(Math.log((c + k) / a) / Math.log(b)); return numQ(r, { d, q: `Solve $${a} \\cdot ${b}^x - ${k} = ${c}$ to the nearest hundredth.`, v, wrong: [r2(Math.log(c / a) / Math.log(b)), r2(Math.log(c + k) / Math.log(a * b)), r2(Math.log((c - k) / a) / Math.log(b))].filter(Number.isFinite), hint: 'Isolate the power first.', steps: [`$${b}^x = \\frac{${c + k}}{${a}}$.`, `$x = \\frac{\\log(${c + k}/${a})}{\\log ${b}} \\approx ${num(v)}$.`] }); }
      const p = r.pick([2, 3]), q = r.pick([5, 7]);
      // p^(x+1) = q^x  →  (x+1) ln p = x ln q  →  x = ln p / (ln q − ln p)
      const v = r2(Math.log(p) / (Math.log(q) - Math.log(p)));
      return numQ(r, { d, q: `Solve $${p}^{x + 1} = ${q}^x$ to the nearest hundredth.`, v, wrong: [r2(Math.log(q) / (Math.log(q) - Math.log(p))), r2(Math.log(p) / Math.log(q)), r2(-v)], hint: 'Take ln, then collect x terms.', steps: [`$(x + 1)\\ln ${p} = x \\ln ${q}$.`, `$x = \\frac{\\ln ${p}}{\\ln ${q} - \\ln ${p}} \\approx ${num(v)}$.`] });
    }, 'Taking the log before isolating, e.g. $\\log(3 \\cdot 2^x) \\ne 3x\\log 2$.'),

  T('log-model', 'Logarithmic Models',
    'Log scales compress huge ranges: pH $= -\\log[\\text{H}^+]$, decibels $= 10\\log\\frac{I}{I_0}$, Richter $M = \\log\\frac{I}{I_0}$. One unit on a base-10 log scale means a factor of $10$.',
    (r, d) => {
      if (d === 1) { const k = r.i(2, 12); return numQ(r, { d, q: `A solution has $[\\text{H}^+] = 10^{-${k}}$. What is its pH?`, v: k, wrong: [-k, 10 * k, k + 1], hint: 'pH = −log[H⁺].', steps: [`$-\\log 10^{-${k}} = ${k}$.`] }); }
      if (d === 2) { const a = r.i(3, 8), b = a + r.i(1, 3); return numQ(r, { d, q: `How many times more intense is a magnitude ${b} earthquake than a magnitude ${a} one?`, v: 10 ** (b - a), wrong: [b - a, 10 * (b - a), 2 ** (b - a)], hint: 'Each unit is a factor of 10.', steps: [`$10^{${b} - ${a}} = ${10 ** (b - a)}$.`] }); }
      const db = r.i(3, 12) * 10;
      return numQ(r, { d, q: `A sound is $${db}$ dB, where dB $= 10\\log\\frac{I}{I_0}$. How many times $I_0$ is its intensity?`, v: 10 ** (db / 10), fmt: (x) => x.toExponential().includes('e+') && x >= 1e6 ? num(x) : num(x), wrong: [db / 10, 10 ** (db / 10 - 1), 10 * db], hint: 'Divide by 10, then raise 10 to that power.', steps: [`$\\log\\frac{I}{I_0} = ${db / 10}$.`, `$\\frac{I}{I_0} = 10^{${db / 10}}$.`] });
    }, 'Thinking magnitude $6$ is twice magnitude $3$. Each step is $\\times 10$, so it is $1000$ times.'),

  T('exp-model', 'Half-Life & Doubling Time',
    'A quantity that halves every $h$ units is $A = A_0\\left(\\frac12\\right)^{t/h}$; one that doubles every $D$ units is $A = A_0 \\cdot 2^{t/D}$. To find the time, solve with logs.',
    (r, d) => {
      const h = r.pick([2, 3, 5, 8, 10, 12]), n = r.i(1, 5), A0 = r.pick([64, 128, 256, 320, 640, 800]);
      if (d === 1) return numQ(r, { d, q: `A substance has a half-life of $${h}$ years. Starting with $${A0}$ g, how much remains after $${n * h}$ years?`, v: A0 / 2 ** n, wrong: [A0 / (2 * n), A0 - n * h, A0 / 2 ** (n + 1)], hint: `${n} half-lives pass.`, steps: [`$${n * h} / ${h} = ${n}$ half-lives.`, `$${A0} \\cdot (\\tfrac12)^{${n}} = ${num(A0 / 2 ** n)}$ g.`] });
      if (d === 2) return numQ(r, { d, q: `Bacteria double every $${h}$ hours. Starting with $${A0}$, how many after $${n * h}$ hours?`, v: A0 * 2 ** n, wrong: [A0 * 2 * n, A0 + 2 ** n, A0 * 2 ** (n - 1)], hint: 'Count doublings.', steps: [`$${n}$ doublings: $${A0} \\cdot 2^{${n}} = ${A0 * 2 ** n}$.`] });
      const frac = r.pick([0.1, 0.2, 0.3, 0.4, 0.6, 0.7]), t = r2((h * Math.log(frac)) / Math.log(0.5));
      return numQ(r, { d, q: `A substance has a half-life of $${h}$ days. How long until only $${frac * 100}\\%$ remains? (Nearest hundredth.)`, v: t, wrong: [r2(h * frac * 2), r2((h * Math.log(1 - frac)) / Math.log(0.5)), r2(h / frac)], hint: 'Solve (1/2)^{t/h} = fraction with logs.', steps: [`$(\\tfrac12)^{t/${h}} = ${frac}$.`, `$t = ${h} \\cdot \\frac{\\ln ${frac}}{\\ln 0.5} \\approx ${num(t)}$ days.`] });
    }, 'Multiplying by $\\frac12$ once per year instead of once per half-life.'),

  T('log-domain', 'Graphs & Domains of Logarithms',
    '$y = \\log_b x$ is defined only for $x > 0$ and has a vertical asymptote at $x = 0$. For $y = \\log_b(x - h) + k$, the domain is $x > h$ and the asymptote is $x = h$. It is the inverse of $y = b^x$.',
    (r, d) => {
      const h = r.nz(-7, 7), k = r.i(-5, 5), m = d === 3 ? r.pick([2, 3, -2]) : 1;
      const inner = m === 1 ? `x ${sgn(-h).trim()}` : `${m}x ${sgn(-m * h).trim()}`;
      const ans = m > 0 ? `x > ${h}` : `x < ${h}`;
      if (d === 1) return numQ(r, { d, q: `Find the vertical asymptote of $y = \\log_2(x ${sgn(-h).trim()}) ${sgn(k).trim()}$. Give $x = ?$`, v: h, wrong: [-h, k, h + 1], hint: 'Where the argument is 0.', steps: [`$x ${sgn(-h).trim()} = 0$ at $x = ${h}$.`] });
      return choiceQ(r, { d, q: `Find the domain of $y = \\ln(${inner}) ${sgn(k).trim()}$.`, a: ans, wrong: [m > 0 ? `x < ${h}` : `x > ${h}`, `x > ${-h}`, `x \\ge ${h}`, '\\text{all real numbers}'], hint: 'The argument must be positive.', steps: [`Need $${inner} > 0$.`, `$${ans}$.`] });
    }, 'Including the asymptote value. The argument must be strictly positive.'),

  T('arc-length', 'Arc Length & Angular Speed',
    'With $\\theta$ in radians, arc length is $s = r\\theta$ and sector area is $\\frac12 r^2\\theta$. Angular speed $\\omega = \\frac\\theta t$ and linear speed $v = r\\omega$.',
    (r, d) => {
      const rad = r.i(2, 15), n = r.pick([1, 2, 3, 5]), den = r.pick([2, 3, 4, 6]);
      const th = (n * Math.PI) / den;
      if (d === 1) {
        const k = (rad * n) / den, pk = (a, b) => { const t = fr(a, b); return t === '1' ? '\\pi' : `${t}\\pi`; };
        const ans = pk(rad * n, den);
        return P({ d, q: `Find the arc length on a circle of radius $${rad}$ subtended by $\\theta = ${radTexPi(n, den)}$. Leave in terms of $\\pi$.`, a: ans, ans: { type: 'num', value: k * Math.PI }, input: `${frp(rad * n, den)}*pi`, hint: 's = rθ.', steps: [`$s = ${rad} \\cdot ${radTexPi(n, den)} = ${ans}$.`],
          choices: mc(r, ans, [pk(rad * rad * n, 2 * den), pk(n, den * rad), pk(2 * rad * n, den)].filter((w) => w !== ans), (j) => pk(rad * n + j * den, den)) });
      }
      if (d === 2) { const deg = r.pick([30, 45, 60, 90, 120, 150]); const v = r2(rad * deg * DEG); return numQ(r, { d, q: `A circle has radius $${rad}$ cm. Find the length of an arc with central angle $${deg}^\\circ$ (nearest hundredth).`, v, wrong: [r2(rad * deg), r2(0.5 * rad * rad * deg * DEG), r2(rad * deg * DEG * 2)], hint: 'Convert to radians first.', steps: [`$${deg}^\\circ = ${num(deg * DEG, 4)}$ rad.`, `$s = ${rad} \\cdot ${num(deg * DEG, 4)} \\approx ${num(v)}$ cm.`] }); }
      const rpm = r.i(10, 120), v = r2(2 * Math.PI * rpm * rad / 60);
      return numQ(r, { d, q: `A wheel of radius $${rad}$ cm spins at $${rpm}$ revolutions per minute. Find the linear speed of a point on the rim in cm/s (nearest hundredth).`, v, wrong: [r2(rpm * rad / 60), r2(2 * Math.PI * rpm * rad), r2(Math.PI * rpm * rad / 60)], hint: 'ω = 2π · rev/s; v = rω.', steps: [`$\\omega = \\frac{2\\pi \\cdot ${rpm}}{60}$ rad/s.`, `$v = ${rad}\\omega \\approx ${num(v)}$ cm/s.`] });
    }, 'Using degrees in $s = r\\theta$. The angle must be in radians.'),

  T('ref-angle', 'Reference & Coterminal Angles',
    'Coterminal angles differ by multiples of $360^\\circ$ ($2\\pi$). The reference angle is the acute angle to the $x$-axis: in QII $180 - \\theta$, QIII $\\theta - 180$, QIV $360 - \\theta$.',
    (r, d) => {
      const th = r.i(1, 35) * 10;
      if (th % 90 === 0) return null;
      if (d === 1) { const k = r.pick([-2, -1, 1, 2]); return numQ(r, { d, q: `Find the coterminal angle of $${th + 360 * k}^\\circ$ between $0^\\circ$ and $360^\\circ$.`, v: th, wrong: [360 - th, th + 180, Math.abs(th - 180)], hint: 'Add or subtract 360°.', steps: [`$${th + 360 * k} ${k > 0 ? '-' : '+'} ${360 * Math.abs(k)} = ${th}^\\circ$.`] }); }
      const ref = th < 90 ? th : th < 180 ? 180 - th : th < 270 ? th - 180 : 360 - th;
      if (d === 2) return numQ(r, { d, q: `Find the reference angle of $${th}^\\circ$.`, v: ref, wrong: [180 - ref, 90 - ref || ref + 10, th - 90].filter((w) => w > 0), hint: 'Distance to the nearest x-axis.', steps: [`$${th}^\\circ$ is in quadrant ${th < 90 ? 'I' : th < 180 ? 'II' : th < 270 ? 'III' : 'IV'}.`, `Reference angle $${ref}^\\circ$.`] });
      const n = r.pick([5, 7, 11, 13, 17, 19, 23]), den = 6 * r.pick([1, 2]);
      const t = (n * 180) / den % 360;
      const refd = t < 90 ? t : t < 180 ? 180 - t : t < 270 ? t - 180 : 360 - t;
      if (refd === 0 || refd === 90) return null;
      return P({ d, q: `Find the reference angle of $\\theta = ${radTexPi(n, den)}$ (in radians).`, a: piMultiple(refd * DEG), ans: { type: 'num', value: refd * DEG }, input: num(refd * DEG, 6), hint: 'Reduce mod 2π, then measure to the x-axis.',
        choices: mc(r, piMultiple(refd * DEG), [piMultiple((180 - refd) * DEG), piMultiple(((n * 180) / den % 180 || 30) * DEG), piMultiple((90 - refd || 15) * DEG)], (j) => piMultiple((refd + 15 * j) * DEG)), steps: [`$${radTexPi(n, den)}$ is coterminal with $${t}^\\circ$.`, `Reference angle $${refd}^\\circ = ${piMultiple(refd * DEG)}$.`] });
    }, 'Measuring the reference angle to the $y$-axis. It is always measured to the $x$-axis.'),

  T('period-amp', 'Amplitude, Period & Phase Shift',
    'For $y = A\\sin(B(x - C)) + D$: amplitude $|A|$, period $\\frac{2\\pi}{|B|}$, phase shift $C$ (right if positive), midline $y = D$. The same holds for cosine.',
    (r, d) => {
      const A = r.nz(-6, 6), B = r.pick([1, 2, 3, 4, 6]), C = r.pick([0, 1, 2, -1]) , D = r.i(-5, 5), fn = r.pick(['\\sin', '\\cos']);
      const eq = `y = ${A === 1 ? '' : A === -1 ? '-' : A}${fn}(${B === 1 ? '' : B}${C ? `(x ${sgn(-C).trim()})` : 'x'}) ${sgn(D).trim()}`.replace(' + 0', '');
      if (d === 1) return numQ(r, { d, q: `Find the amplitude of $${eq}$.`, v: Math.abs(A), wrong: [A < 0 ? A : -A, B, Math.abs(A) * 2], hint: '|A|.', steps: [`Amplitude $= |${A}| = ${Math.abs(A)}$.`] });
      if (d === 2) return P({ d, q: `Find the period of $${eq}$.`, a: radTexPi(2, B), ans: { type: 'num', value: (2 * Math.PI) / B }, input: `2*pi/${B}`, hint: '2π / B.', steps: [`Period $= \\frac{2\\pi}{${B}} = ${radTexPi(2, B)}$.`],
        choices: mc(r, radTexPi(2, B), [radTexPi(2 * B, 1), radTexPi(1, B), String(B)], (j) => radTexPi(2, B + j)) });
      return numQ(r, { d, q: `Find the maximum value of $${eq}$.`, v: Math.abs(A) + D, wrong: [A + D === Math.abs(A) + D ? D - Math.abs(A) : A + D, Math.abs(A), D], hint: 'Midline + amplitude.', steps: [`Midline $y = ${D}$, amplitude $${Math.abs(A)}$.`, `Max $= ${D} + ${Math.abs(A)} = ${Math.abs(A) + D}$.`] });
    }, 'Taking the period as $B$. The period is $\\frac{2\\pi}{B}$.'),

  T('tan-graphs', 'Graphs of Tangent & Reciprocal Functions',
    '$y = \\tan x$ has period $\\pi$ and vertical asymptotes at $x = \\frac\\pi2 + k\\pi$. For $y = \\tan(Bx)$ the period is $\\frac{\\pi}{|B|}$. $\\csc$, $\\sec$, $\\cot$ have asymptotes where $\\sin$, $\\cos$, $\\tan$ are zero.',
    (r, d) => {
      const B = r.pick([2, 3, 4, 6]);
      if (d === 1) return P({ d, q: `Find the period of $y = \\tan(${B}x)$.`, a: radTexPi(1, B), ans: { type: 'num', value: Math.PI / B }, input: `pi/${B}`, hint: 'π / B.', steps: [`$\\frac{\\pi}{${B}} = ${radTexPi(1, B)}$.`], choices: mc(r, radTexPi(1, B), [radTexPi(2, B), radTexPi(B, 1), radTexPi(1, 2 * B)], (j) => radTexPi(1, B + j)) });
      if (d === 2) { const fnc = r.pick([['\\sec x', '\\frac{\\pi}{2}', 'x = \\frac{\\pi}{2} + k\\pi'], ['\\csc x', '\\pi', 'x = k\\pi'], ['\\cot x', '\\pi', 'x = k\\pi'], ['\\tan x', '\\frac{\\pi}{2}', 'x = \\frac{\\pi}{2} + k\\pi']]);
        return choiceQ(r, { d, q: `Where does $y = ${fnc[0]}$ have vertical asymptotes?`, a: fnc[2], wrong: ['x = \\frac{\\pi}{2} + k\\pi', 'x = k\\pi', 'x = \\frac{\\pi}{4} + k\\pi', 'x = 2k\\pi'].filter((w) => w !== fnc[2]), hint: 'Where the denominator function is zero.', steps: [`$${fnc[0]}$ is not defined at $${fnc[2]}$.`] }); }
      return P({ d, q: `What is the first vertical asymptote of $y = \\tan(${B}x)$ to the right of $x = 0$?`, a: `x = ${radTexPi(1, 2 * B)}`, ans: { type: 'num', value: Math.PI / (2 * B) }, input: `pi/${2 * B}`, hint: 'Bx = π/2.', steps: [`$${B}x = \\frac\\pi2$ gives $x = ${radTexPi(1, 2 * B)}$.`],
        choices: mc(r, `x = ${radTexPi(1, 2 * B)}`, [`x = ${radTexPi(1, B)}`, `x = ${radTexPi(B, 2)}`, 'x = \\frac{\\pi}{2}'], (j) => `x = ${radTexPi(1, 2 * B + j)}`) });
    }, 'Using $2\\pi$ as the period of tangent. Tangent repeats every $\\pi$.'),

  T('sinusoid-model', 'Sinusoidal Models',
    'Model periodic data with $y = A\\sin(B(t - C)) + D$: $D = \\frac{\\max + \\min}{2}$ (midline), $A = \\frac{\\max - \\min}{2}$ (amplitude), and $B = \\frac{2\\pi}{\\text{period}}$.',
    (r, d) => {
      const mn = r.i(2, 30), mx = mn + 2 * r.i(2, 20), per = r.pick([12, 24, 10, 6, 4]);
      if (d === 1) return numQ(r, { d, q: `A tide varies between $${mn}$ ft and $${mx}$ ft. What is the midline $D$?`, v: (mx + mn) / 2, wrong: [(mx - mn) / 2, mx - mn, mx], hint: 'Average the max and min.', steps: [`$\\frac{${mx} + ${mn}}{2} = ${(mx + mn) / 2}$.`] });
      if (d === 2) return numQ(r, { d, q: `A Ferris wheel seat goes from $${mn}$ m to $${mx}$ m. What is the amplitude $A$?`, v: (mx - mn) / 2, wrong: [(mx + mn) / 2, mx - mn, mn], hint: 'Half the difference.', steps: [`$\\frac{${mx} - ${mn}}{2} = ${(mx - mn) / 2}$.`] });
      return P({ d, q: `A temperature cycle repeats every $${per}$ hours. Find $B$ in $y = A\\sin(Bt) + D$.`, a: radTexPi(2, per), ans: { type: 'num', value: (2 * Math.PI) / per }, input: `2*pi/${per}`, hint: 'B = 2π / period.', steps: [`$B = \\frac{2\\pi}{${per}} = ${radTexPi(2, per)}$.`], choices: mc(r, radTexPi(2, per), [String(per), radTexPi(per, 2), radTexPi(1, per)], (j) => radTexPi(2, per + j)) });
    }, 'Using the period itself as $B$. $B = \\frac{2\\pi}{\\text{period}}$.'),

  T('sum-diff', 'Sum & Difference Formulas',
    '$\\sin(a \\pm b) = \\sin a\\cos b \\pm \\cos a\\sin b$ and $\\cos(a \\pm b) = \\cos a\\cos b \\mp \\sin a\\sin b$. Write angles like $75^\\circ = 45^\\circ + 30^\\circ$ to get exact values.',
    (r, d) => {
      const S = { 15: ['\\frac{\\sqrt6 - \\sqrt2}{4}', '\\frac{\\sqrt6 + \\sqrt2}{4}'], 75: ['\\frac{\\sqrt6 + \\sqrt2}{4}', '\\frac{\\sqrt6 - \\sqrt2}{4}'], 105: ['\\frac{\\sqrt6 + \\sqrt2}{4}', '\\frac{\\sqrt2 - \\sqrt6}{4}'], 165: ['\\frac{\\sqrt6 - \\sqrt2}{4}', '-\\frac{\\sqrt6 + \\sqrt2}{4}'] };
      const split = { 15: '45^\\circ - 30^\\circ', 75: '45^\\circ + 30^\\circ', 105: '60^\\circ + 45^\\circ', 165: '120^\\circ + 45^\\circ' };
      if (d === 3) {
        const [p, q] = r.pick(TRIPLES), [s, t] = r.pick(TRIPLES);
        // sin a = p/q... use triangle: sin a = a1/h1, cos a = b1/h1 (QI)
        const [a1, b1, h1] = [p, q, Math.hypot(p, q)].map(Math.round), [a2, b2, h2] = [s, t, Math.round(Math.hypot(s, t))];
        return fracQ(r, { d, q: `$\\alpha$ and $\\beta$ are acute with $\\sin\\alpha = ${fr(a1, h1)}$ and $\\cos\\beta = ${fr(b2, h2)}$. Find $\\sin(\\alpha + \\beta)$.`, n: a1 * b2 + b1 * a2, den: h1 * h2, wrong: [[a1 * b2 - b1 * a2, h1 * h2], [b1 * b2 - a1 * a2, h1 * h2], [a1 + b2, h1 + h2]],
          hint: 'Find cos α and sin β from right triangles first.', steps: [`$\\cos\\alpha = ${fr(b1, h1)}$, $\\sin\\beta = ${fr(a2, h2)}$.`, `$\\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta = ${fr(a1 * b2 + b1 * a2, h1 * h2)}$.`] });
      }
      const ang = r.pick([15, 75, 105, 165]), useSin = d === 1 ? true : r.bool();
      const ans = S[ang][useSin ? 0 : 1];
      const pool = ['\\frac{\\sqrt6 - \\sqrt2}{4}', '\\frac{\\sqrt6 + \\sqrt2}{4}', '\\frac{\\sqrt2 - \\sqrt6}{4}', '-\\frac{\\sqrt6 + \\sqrt2}{4}', '\\frac{\\sqrt3 + 1}{2}', '\\frac{\\sqrt2}{2}'];
      return choiceQ(r, { d, q: `Find the exact value of $\\${useSin ? 'sin' : 'cos'} ${ang}^\\circ$.`, a: ans, wrong: pool.filter((w) => w !== ans), hint: `Write ${ang}° = ${split[ang].replace(/\^\\circ/g, '°').replace(/\\/g, '')}.`,
        steps: [`$${ang}^\\circ = ${split[ang]}$.`, `Apply the ${useSin ? 'sine' : 'cosine'} ${ang === 15 ? 'difference' : 'sum'} formula.`, `$= ${ans}$.`] });
    }, 'Writing $\\sin(a + b) = \\sin a + \\sin b$. Use the full formula.'),

  T('double-angle', 'Double-Angle Formulas',
    '$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$, $\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta = 1 - 2\\sin^2\\theta = 2\\cos^2\\theta - 1$, and $\\tan 2\\theta = \\frac{2\\tan\\theta}{1 - \\tan^2\\theta}$.',
    (r, d) => {
      const [a, b, c] = r.pick(TRIPLES);
      if (d === 1) return fracQ(r, { d, q: `$\\theta$ is acute and $\\sin\\theta = ${fr(a, c)}$. Find $\\sin 2\\theta$.`, n: 2 * a * b, den: c * c, wrong: [[2 * a, c], [a * b, c * c], [b * b - a * a, c * c]], hint: 'Find cos θ first.', steps: [`$\\cos\\theta = ${fr(b, c)}$.`, `$\\sin 2\\theta = 2 \\cdot ${fr(a, c)} \\cdot ${fr(b, c)} = ${fr(2 * a * b, c * c)}$.`] });
      if (d === 2) return fracQ(r, { d, q: `$\\cos\\theta = ${fr(b, c)}$. Find $\\cos 2\\theta$.`, n: 2 * b * b - c * c, den: c * c, wrong: [[2 * b, c], [b * b, c * c], [c * c - 2 * b * b, c * c]], hint: 'cos 2θ = 2cos²θ − 1.', steps: [`$2\\left(${fr(b, c)}\\right)^2 - 1 = ${fr(2 * b * b - c * c, c * c)}$.`] });
      const tn = 2 * a * b, td = b * b - a * a;
      return fracQ(r, { d, q: `$\\theta$ is acute and $\\tan\\theta = ${fr(a, b)}$. Find $\\tan 2\\theta$.`, n: tn, den: td, wrong: [[2 * a, b], [2 * a * b, b * b + a * a], [-tn, td]], hint: 'tan 2θ = 2tanθ / (1 − tan²θ).', steps: [`$\\frac{2 \\cdot ${fr(a, b)}}{1 - ${fr(a * a, b * b)}} = ${fr(tn, td)}$.`] });
    }, 'Writing $\\sin 2\\theta = 2\\sin\\theta$.'),

  T('tri-area', 'Area of an Oblique Triangle',
    'With two sides and the included angle: Area $= \\frac12 ab\\sin C$. With all three sides, Heron\'s formula: $s = \\frac{a + b + c}{2}$ and Area $= \\sqrt{s(s - a)(s - b)(s - c)}$.',
    (r, d) => {
      const a = r.i(3, 20), b = r.i(3, 20);
      if (d === 1) { const C = r.pick([30, 150]); return numQ(r, { d, q: `Find the area of a triangle with sides $${a}$ and $${b}$ and included angle $${C}^\\circ$.`, v: (a * b) / 4, wrong: [(a * b) / 2, a * b, (a * b * Math.sqrt(3)) / 4], hint: 'sin 30° = 1/2.', steps: [`$\\frac12(${a})(${b})\\sin ${C}^\\circ = \\frac{${a * b}}{4} = ${num((a * b) / 4)}$.`] }); }
      if (d === 2) { const C = r.i(20, 160); const v = r2(0.5 * a * b * Math.sin(C * DEG)); return numQ(r, { d, q: `Find the area of a triangle with sides $${a}$, $${b}$ and included angle $${C}^\\circ$ (nearest hundredth).`, v, wrong: [r2(a * b * Math.sin(C * DEG)), r2(0.5 * a * b * Math.cos(C * DEG)), r2(0.5 * a * b)], hint: '½ab sin C.', steps: [`$\\frac12(${a})(${b})\\sin ${C}^\\circ \\approx ${num(v)}$.`] }); }
      const t = r.pick([[13, 14, 15, 84], [5, 5, 6, 12], [10, 13, 13, 60], [9, 10, 17, 36], [7, 15, 20, 42]]);
      return numQ(r, { d, q: `Use Heron's formula to find the area of a triangle with sides $${t[0]}$, $${t[1]}$, $${t[2]}$.`, v: t[3], wrong: [t[3] * 2, (t[0] * t[1]) / 2, t[0] + t[1] + t[2]], hint: 's = half the perimeter.', steps: [`$s = ${(t[0] + t[1] + t[2]) / 2}$.`, `Area $= \\sqrt{${(t[0] + t[1] + t[2]) / 2}(${(t[0] + t[1] + t[2]) / 2 - t[0]})(${(t[0] + t[1] + t[2]) / 2 - t[1]})(${(t[0] + t[1] + t[2]) / 2 - t[2]})} = ${t[3]}$.`] });
    }, 'Using an angle that is not between the two given sides.'),

  T('dot-product', 'Dot Product & Angles Between Vectors',
    '$\\langle a, b\\rangle \\cdot \\langle c, d\\rangle = ac + bd$. Also $\\mathbf u \\cdot \\mathbf v = |\\mathbf u||\\mathbf v|\\cos\\theta$, so $\\cos\\theta = \\frac{\\mathbf u \\cdot \\mathbf v}{|\\mathbf u||\\mathbf v|}$. Vectors are orthogonal exactly when the dot product is $0$.',
    (r, d) => {
      const u = [r.nz(-6, 6), r.nz(-6, 6)], v = [r.nz(-6, 6), r.nz(-6, 6)], dot = u[0] * v[0] + u[1] * v[1];
      if (d === 1) return numQ(r, { d, q: `Find $\\langle ${u.join(', ')} \\rangle \\cdot \\langle ${v.join(', ')} \\rangle$.`, v: dot, wrong: [u[0] * v[1] + u[1] * v[0], u[0] * v[0] - u[1] * v[1], u[0] + v[0] + u[1] + v[1]], hint: 'Multiply matching parts and add.', steps: [`$${u[0]}(${v[0]}) + ${u[1]}(${v[1]}) = ${dot}$.`] });
      if (d === 2) { const k = r.nz(-4, 4); // find k with <u0,u1>·<k, w> = 0 → choose w so integer
        const w = u[0] * r.nz(-3, 3); const kk = (-u[1] * w) / u[0];
        return numQ(r, { d, q: `Find $k$ so that $\\langle ${u.join(', ')} \\rangle$ and $\\langle k, ${w} \\rangle$ are orthogonal.`, v: kk, wrong: [-kk, (u[1] * w) / (u[0] || 1) + k * 0 + 1, w], hint: 'Set the dot product to 0.', steps: [`$${u[0]}k + ${u[1]}(${w}) = 0$.`, `$k = ${num(kk)}$.`] }); }
      if (u[0] * v[1] === u[1] * v[0]) return null; // parallel: no real angle to find, and rounding can break acos
      const th = r1(Math.acos(dot / (Math.hypot(...u) * Math.hypot(...v))) / DEG);
      return numQ(r, { d, q: `Find the angle between $\\langle ${u.join(', ')} \\rangle$ and $\\langle ${v.join(', ')} \\rangle$ to the nearest tenth of a degree.`, v: th, wrong: [r1(180 - th), r1(90 - th > 0 ? 90 - th : th / 2), r1(th + 10)], hint: 'cos θ = u·v / (|u||v|).', steps: [`$\\mathbf u \\cdot \\mathbf v = ${dot}$; $|\\mathbf u| = ${num(Math.hypot(...u), 3)}$, $|\\mathbf v| = ${num(Math.hypot(...v), 3)}$.`, `$\\theta \\approx ${num(th)}^\\circ$.`] });
    }, 'Cross-multiplying components. Multiply $x$ with $x$ and $y$ with $y$.'),

  T('polar-convert', 'Converting Polar & Rectangular',
    'From polar to rectangular: $x = r\\cos\\theta$, $y = r\\sin\\theta$. From rectangular to polar: $r = \\sqrt{x^2 + y^2}$ and $\\tan\\theta = \\frac yx$ (choose the quadrant carefully). Equations convert with $r^2 = x^2 + y^2$.',
    (r, d) => {
      if (d === 1) { const rr = r.i(1, 9), ang = r.pick([0, 90, 180, 270]); const xy = [Math.round(rr * Math.cos(ang * DEG)), Math.round(rr * Math.sin(ang * DEG))]; return tupleQ(r, { d, q: `Convert the polar point $(${rr}, ${piMultiple(ang * DEG)})$ to rectangular.`, v: xy, wrong: [[xy[1], xy[0]], [-xy[0] || rr, -xy[1]], [rr, ang]], hint: 'x = r cos θ, y = r sin θ.', steps: [`$x = ${rr}\\cos ${piMultiple(ang * DEG)} = ${xy[0]}$, $y = ${rr}\\sin ${piMultiple(ang * DEG)} = ${xy[1]}$.`] }); }
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), sx = r.sign(), sy = r.sign();
      if (d === 2) return numQ(r, { d, q: `Convert $(${sx * a}, ${sy * b})$ to polar form $(r, \\theta)$ with $r > 0$. What is $r$?`, v: c, wrong: [a + b, c * c, Math.abs(a - b)], hint: 'r = √(x² + y²).', steps: [`$r = \\sqrt{${a * a} + ${b * b}} = ${c}$.`] });
      const k = r.i(1, 9);
      const ans = r.bool() ? [`r = ${k}`, `x^2 + y^2 = ${k * k}`] : [`r = ${2 * k}\\cos\\theta`, `x^2 + y^2 = ${2 * k}x`];
      return choiceQ(r, { d, q: `Convert $${ans[0]}$ to a rectangular equation.`, a: ans[1], wrong: [`x^2 + y^2 = ${k}`, `x = ${k}`, `y^2 = ${2 * k}x`, `x^2 - y^2 = ${k * k}`, `x^2 + y^2 = ${2 * k}y`].filter((w) => w !== ans[1]), hint: 'Use r² = x² + y² and x = r cos θ.',
        steps: [ans[0].includes('cos') ? `Multiply by $r$: $r^2 = ${2 * k}r\\cos\\theta$.` : `Square: $r^2 = ${k * k}$.`, `$${ans[1]}$.`] });
    }, 'Using $\\tan^{-1}\\frac yx$ without checking the quadrant.'),

  T('complex-polar', 'Complex Numbers in Polar Form',
    '$a + bi = r(\\cos\\theta + i\\sin\\theta)$ with modulus $r = \\sqrt{a^2 + b^2}$. Multiplying multiplies moduli and adds angles. De Moivre: $[r(\\cos\\theta + i\\sin\\theta)]^n = r^n(\\cos n\\theta + i\\sin n\\theta)$.',
    (r, d) => {
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]);
      if (d === 1) return numQ(r, { d, q: `Find the modulus of $${a} ${r.bool() ? '+' : '-'} ${b}i$.`, v: c, wrong: [a + b, c * c, b - a], hint: '√(a² + b²).', steps: [`$\\sqrt{${a}^2 + ${b}^2} = ${c}$.`] });
      if (d === 2) { const r1_ = r.i(2, 5), r2_ = r.i(2, 5), t1 = r.pick([20, 30, 45, 60]), t2 = r.pick([10, 15, 30, 40]); return numQ(r, { d, q: `$z_1 = ${r1_}(\\cos ${t1}^\\circ + i\\sin ${t1}^\\circ)$ and $z_2 = ${r2_}(\\cos ${t2}^\\circ + i\\sin ${t2}^\\circ)$. What is the argument (angle, in degrees) of $z_1 z_2$?`, v: t1 + t2, wrong: [t1 * t2, Math.abs(t1 - t2), (t1 + t2) / 2], hint: 'Angles add when multiplying.', steps: [`$${t1} + ${t2} = ${t1 + t2}^\\circ$; modulus $${r1_ * r2_}$.`] }); }
      const rr = r.i(2, 3), n = r.i(3, 5);
      return numQ(r, { d, q: `Using De Moivre's Theorem, find the modulus of $\\left[${rr}\\left(\\cos\\frac{\\pi}{6} + i\\sin\\frac{\\pi}{6}\\right)\\right]^{${n}}$.`, v: rr ** n, wrong: [rr * n, rr ** (n - 1), n ** rr], hint: 'Raise the modulus to the nth power.', steps: [`Modulus $${rr}^{${n}} = ${rr ** n}$, angle $${radTexPi(n, 6)}$.`] });
    }, 'Multiplying the angles when multiplying complex numbers. Angles add.'),

  T('parametric', 'Parametric Equations',
    'Parametric equations give $x$ and $y$ separately in terms of $t$. Plug in $t$ to get points. To eliminate the parameter, solve one equation for $t$ and substitute into the other (or use $\\cos^2 t + \\sin^2 t = 1$).',
    (r, d) => {
      const a = r.nz(-4, 4), b = r.i(-6, 6), c = r.nz(-3, 3), e = r.i(-6, 6), t = r.i(-3, 4);
      if (d === 1) return tupleQ(r, { d, q: `$x = ${poly([a, b], 't')}$, $y = ${poly([c, 0, e], 't')}$. Find the point at $t = ${t}$.`, v: [a * t + b, c * t * t + e], wrong: [[c * t * t + e, a * t + b], [a * t + b, c * t + e], [a + b, c + e]], hint: 'Plug t into both.', steps: [`$x = ${a * t + b}$, $y = ${c * t * t + e}$.`] });
      if (d === 2) { // x = t + b, y = c t + e → y = c(x − b) + e: find slope / intercept
        return numQ(r, { d, q: `Eliminate the parameter: $x = t ${sgn(b).trim()}$, $y = ${poly([c, e], 't')}$. The result is $y = mx + k$. Find $k$.`, v: e - c * b, wrong: [e + c * b, e, -c * b], hint: 't = x − b.', steps: [`$t = x ${sgn(-b).trim()}$.`, `$y = ${c}(x ${sgn(-b).trim()}) ${sgn(e).trim()} = ${poly([c, e - c * b])}$.`] });
      }
      const p = r.i(2, 6), q = r.i(2, 6);
      const ans = `\\frac{x^2}{${p * p}} + \\frac{y^2}{${q * q}} = 1`;
      return choiceQ(r, { d, q: `Eliminate the parameter: $x = ${p}\\cos t$, $y = ${q}\\sin t$.`, a: ans, wrong: [`\\frac{x^2}{${p}} + \\frac{y^2}{${q}} = 1`, `x^2 + y^2 = ${p * q}`, `\\frac{x^2}{${p * p}} - \\frac{y^2}{${q * q}} = 1`, `\\frac{x^2}{${q * q}} + \\frac{y^2}{${p * p}} = 1`].filter((w) => w !== ans), hint: 'cos² t + sin² t = 1.',
        steps: [`$\\cos t = \\frac x{${p}}$, $\\sin t = \\frac y{${q}}$.`, `$${ans}$ (an ellipse).`] });
    }, 'Forgetting that $t$ may only cover part of the curve (direction and domain matter).'),

  T('determinant', 'Determinants & Inverses',
    'For $\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}$ the determinant is $ad - bc$, and if it is nonzero the inverse is $\\frac{1}{ad - bc}\\begin{bmatrix} d & -b \\\\ -c & a \\end{bmatrix}$. A zero determinant means no inverse.',
    (r, d) => {
      const m = [[r.i(-6, 6), r.i(-6, 6)], [r.i(-6, 6), r.i(-6, 6)]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
      const show = (M) => `\\begin{bmatrix} ${M[0].join(' & ')} \\\\ ${M[1].join(' & ')} \\end{bmatrix}`;
      if (d === 1) return numQ(r, { d, q: `Find $\\det ${show(m)}$.`, v: det, wrong: [m[0][0] * m[1][1] + m[0][1] * m[1][0], m[0][1] * m[1][0] - m[0][0] * m[1][1], m[0][0] * m[1][0] - m[0][1] * m[1][1]], hint: 'ad − bc.', steps: [`$(${m[0][0]})(${m[1][1]}) - (${m[0][1]})(${m[1][0]}) = ${det}$.`] });
      if (d === 2) { if (det === 0) return null; return fracQ(r, { d, q: `Find the top-left entry of the inverse of $${show(m)}$.`, n: m[1][1], den: det, wrong: [[m[0][0], det], [-m[1][1], det], [1, m[0][0] || 2]], hint: 'Swap a and d, negate b and c, divide by det.', steps: [`$\\det = ${det}$.`, `Top-left $= \\frac{${m[1][1]}}{${det}} = ${fr(m[1][1], det)}$.`] }); }
      const a = r.nz(-5, 5), b = r.nz(-5, 5), c = r.nz(-5, 5);
      // det [[k, a],[b, c]] = 0 → k = ab/c
      if ((a * b) % c) return null;
      return numQ(r, { d, q: `For what $k$ does $\\begin{bmatrix} k & ${a} \\\\ ${b} & ${c} \\end{bmatrix}$ have no inverse?`, v: (a * b) / c, wrong: [-(a * b) / c, a * b, c], hint: 'Set the determinant to 0.', steps: [`$${c}k - ${paren(a * b)} = 0$.`, `$k = ${(a * b) / c}$.`] });
    }, 'Computing $ad + bc$. It is a difference.'),

  T('matrix-mult', 'Matrix Multiplication',
    'The entry in row $i$, column $j$ of $AB$ is the dot product of row $i$ of $A$ with column $j$ of $B$. $AB$ exists only when $A$ has as many columns as $B$ has rows, and usually $AB \\ne BA$.',
    (r, d) => {
      const A = [[r.i(-5, 5), r.i(-5, 5)], [r.i(-5, 5), r.i(-5, 5)]], B = [[r.i(-5, 5), r.i(-5, 5)], [r.i(-5, 5), r.i(-5, 5)]];
      const show = (M) => `\\begin{bmatrix} ${M.map((row) => row.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
      if (d === 1) { const sizes = [[2, 3, 3, 4], [3, 2, 2, 5], [4, 1, 1, 3], [2, 2, 2, 3]]; const [p, q, s, t] = r.pick(sizes); return choiceQ(r, { d, q: `$A$ is $${p} \\times ${q}$ and $B$ is $${s} \\times ${t}$. What size is $AB$?`, a: `${p} \\times ${t}`, wrong: [`${q} \\times ${s}`, `${t} \\times ${p}`, `${p} \\times ${q}`, '\\text{undefined}'].filter((w) => w !== `${p} \\times ${t}`), hint: 'Outer dimensions.', steps: [`Inner dimensions match ($${q} = ${s}$).`, `Result: $${p} \\times ${t}$.`] }); }
      const i = r.i(0, 1), j = r.i(0, 1), v = A[i][0] * B[0][j] + A[i][1] * B[1][j];
      return numQ(r, { d, q: `$A = ${show(A)}$, $B = ${show(B)}$. Find the entry in row $${i + 1}$, column $${j + 1}$ of $${d === 3 ? 'BA' : 'AB'}$.`, v: d === 3 ? B[i][0] * A[0][j] + B[i][1] * A[1][j] : v,
        wrong: d === 3 ? [v, A[i][j] * B[i][j], B[i][0] * A[j][0] + B[i][1] * A[j][1] + 1] : [B[i][0] * A[0][j] + B[i][1] * A[1][j] + (A[i][j] === B[i][j] ? 1 : 0), A[i][j] * B[i][j], A[i][0] * B[j][0] + A[i][1] * B[j][1] + 2], hint: 'Row of the first · column of the second.',
        steps: d === 3 ? [`Row $${i + 1}$ of $B$ · column $${j + 1}$ of $A$.`, `$= ${B[i][0] * A[0][j] + B[i][1] * A[1][j]}$.`] : [`Row $${i + 1}$ of $A$ · column $${j + 1}$ of $B$.`, `$(${A[i][0]})(${B[0][j]}) + (${A[i][1]})(${B[1][j]}) = ${v}$.`] });
    }, 'Multiplying entry by entry. Matrix multiplication uses rows times columns.'),

  T('ellipse', 'Ellipses',
    'For $\\frac{(x - h)^2}{a^2} + \\frac{(y - k)^2}{b^2} = 1$ with $a > b$: center $(h, k)$, major axis length $2a$, and foci $c$ units from the center where $c^2 = a^2 - b^2$.',
    (r, d) => {
      const [b, c, a] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 6, 10], [4, 3, 5], [12, 5, 13]]), h = r.i(-5, 5), k = r.i(-5, 5);
      const eq = `\\frac{(x ${sgn(-h).trim()})^2}{${a * a}} + \\frac{(y ${sgn(-k).trim()})^2}{${b * b}} = 1`;
      if (d === 1) return numQ(r, { d, q: `Find the length of the major axis of $${eq}$.`, v: 2 * a, wrong: [a, 2 * b, a * a], hint: '2a, where a² is the larger denominator.', steps: [`$a^2 = ${a * a}$, so $a = ${a}$ and $2a = ${2 * a}$.`] });
      if (d === 2) return numQ(r, { d, q: `Find the distance from the center to each focus of $${eq}$.`, v: c, wrong: [Math.sqrt(a * a + b * b) % 1 ? a + b : Math.sqrt(a * a + b * b), a - b, c * c], hint: 'c² = a² − b².', steps: [`$c^2 = ${a * a} - ${b * b} = ${c * c}$.`, `$c = ${c}$.`] });
      return tupleQ(r, { d, q: `Find the focus of $${eq}$ with the larger $x$-coordinate.`, v: [h + c, k], wrong: [[h + a, k], [h, k + c], [h - c, k]], hint: 'Foci lie on the major axis.', steps: [`$c = \\sqrt{${a * a} - ${b * b}} = ${c}$.`, `Focus $(${h} + ${c}, ${k}) = (${h + c}, ${k})$.`] });
    }, 'Using $c^2 = a^2 + b^2$ for an ellipse. That is the hyperbola relationship.'),

  T('hyperbola', 'Hyperbolas',
    'For $\\frac{(x - h)^2}{a^2} - \\frac{(y - k)^2}{b^2} = 1$: center $(h, k)$, vertices $a$ units left and right, foci $c$ units away where $c^2 = a^2 + b^2$, and asymptotes with slopes $\\pm\\frac ba$.',
    (r, d) => {
      const [a, b, c] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]]), h = r.i(-5, 5), k = r.i(-5, 5);
      const eq = `\\frac{(x ${sgn(-h).trim()})^2}{${a * a}} - \\frac{(y ${sgn(-k).trim()})^2}{${b * b}} = 1`;
      if (d === 1) return tupleQ(r, { d, q: `Find the vertex of $${eq}$ with the larger $x$-coordinate.`, v: [h + a, k], wrong: [[h + c, k], [h, k + a], [h + b, k]], hint: 'a units from the center.', steps: [`Center $(${h}, ${k})$, $a = ${a}$.`, `Vertex $(${h + a}, ${k})$.`] });
      if (d === 2) return numQ(r, { d, q: `Find the distance from the center to each focus of $${eq}$.`, v: c, wrong: [Math.sqrt(Math.abs(a * a - b * b)) % 1 ? a + b : Math.sqrt(Math.abs(a * a - b * b)), a, c * c], hint: 'c² = a² + b².', steps: [`$c^2 = ${a * a} + ${b * b} = ${c * c}$, $c = ${c}$.`] });
      return fracQ(r, { d, q: `Find the positive slope of the asymptotes of $${eq}$.`, n: b, den: a, wrong: [[a, b], [b * b, a * a], [c, a]], hint: 'Slopes ± b/a.', steps: [`$\\pm\\frac ba = \\pm ${fr(b, a)}$.`] });
    }, 'Flipping the asymptote slope. For a horizontal hyperbola it is $\\frac ba$.'),

  T('parabola-focus', 'Parabolas: Focus & Directrix',
    'A parabola is all points equally far from a focus and a directrix. $(x - h)^2 = 4p(y - k)$ has vertex $(h, k)$, focus $(h, k + p)$ and directrix $y = k - p$. $(y - k)^2 = 4p(x - h)$ opens sideways.',
    (r, d) => {
      const p = r.nz(-4, 4), h = r.i(-5, 5), k = r.i(-5, 5);
      const eq = `(x ${sgn(-h).trim()})^2 = ${4 * p}(y ${sgn(-k).trim()})`.replace(/\(x \+ 0\)/, 'x').replace(/\(y \+ 0\)/, 'y');
      if (d === 1) return numQ(r, { d, q: `For $x^2 = ${4 * p}y$, find $p$ (the distance from vertex to focus, with sign).`, v: p, wrong: [4 * p, -p, p * p], hint: '4p is the coefficient.', steps: [`$4p = ${4 * p}$, so $p = ${p}$.`] });
      if (d === 2) return tupleQ(r, { d, q: `Find the focus of $${eq}$.`, v: [h, k + p], wrong: [[h, k - p], [h + p, k], [h, k + 4 * p]], hint: 'Focus (h, k + p).', steps: [`$4p = ${4 * p}$, $p = ${p}$.`, `Focus $(${h}, ${k + p})$.`] });
      return numQ(r, { d, q: `The directrix of $${eq}$ is $y = c$. Find $c$.`, v: k - p, wrong: [k + p, -p, k - 4 * p], hint: 'Directrix y = k − p.', steps: [`$p = ${p}$.`, `Directrix $y = ${k} - ${paren(p)} = ${k - p}$.`] });
    }, 'Using $4p$ as the focal distance. Divide by 4 first.'),

  T('seq-recursive', 'Recursive Sequences',
    'A recursive formula gives a starting term and a rule using earlier terms, like $a_1 = 3$, $a_n = 2a_{n-1} + 1$. Generate terms one at a time. Arithmetic: $a_n = a_{n-1} + d$; geometric: $a_n = r\\,a_{n-1}$.',
    (r, d) => {
      const a1 = r.i(-5, 8), m = d === 1 ? 1 : r.pick([2, 3, -1, -2]), c = r.i(-5, 5), n = r.i(4, 6);
      let a = a1; const seq = [a1];
      for (let k = 2; k <= n; k++) { a = m * a + c; seq.push(a); }
      return numQ(r, { d, q: `$a_1 = ${a1}$ and $a_n = ${m === 1 ? '' : m === -1 ? '-' : m}a_{n-1} ${sgn(c).trim()}$. Find $a_{${n}}$.`.replace(' + 0$', '$'), v: a, wrong: [seq[n - 2], m * a + c, a1 + (n - 1) * (m + c)], hint: 'Build the terms one at a time.', steps: [`Terms: $${seq.join(', ')}$.`, `$a_{${n}} = ${a}$.`] });
    }, 'Trying to jump straight to $a_n$. Recursive rules need each previous term.'),

  T('binomial', 'The Binomial Theorem',
    '$(a + b)^n = \\sum_{k=0}^{n} \\binom nk a^{n-k}b^k$. The coefficients come from Pascal\'s triangle. The term containing $b^k$ is $\\binom nk a^{n-k}b^k$.',
    (r, d) => {
      const n = r.i(4, 8), k = r.i(1, n - 1);
      if (d === 1) return numQ(r, { d, q: `Find $\\dbinom{${n}}{${k}}$.`, v: C_(n, k), wrong: [C_(n, k) * fact(k), n * k, C_(n, k) + n].filter((w) => w !== C_(n, k)), hint: 'n! / (k!(n − k)!).', steps: [`$\\frac{${n}!}{${k}!\\,${n - k}!} = ${C_(n, k)}$.`] });
      const a = d === 2 ? 1 : r.i(2, 3), b = r.nz(-3, 3);
      const coef = C_(n, k) * a ** (n - k) * b ** k;
      return numQ(r, { d, q: `Find the coefficient of $x^{${n - k}}$ in $(${a === 1 ? '' : a}x ${sgn(b).trim()})^{${n}}$.`, v: coef, wrong: [C_(n, k), C_(n, k) * a ** (n - k) * Math.abs(b) ** k * (coef < 0 ? 1 : -1), C_(n, n - k - 1 >= 0 ? k + 1 : k) * a ** (n - k) * b ** k + 1], hint: `Term with b^${k}.`,
        steps: [`$\\binom{${n}}{${k}}(${a === 1 ? '' : a}x)^{${n - k}}(${b})^{${k}}$.`, `Coefficient: $${C_(n, k)} \\cdot ${a ** (n - k)} \\cdot ${paren(b ** k)} = ${coef}$.`] });
    }, 'Forgetting to raise the constant (and its sign) to its power.'),

  T('inf-geo', 'Infinite Geometric Series',
    'An infinite geometric series $a + ar + ar^2 + \\cdots$ converges only when $|r| < 1$, and then its sum is $S = \\frac{a}{1 - r}$. If $|r| \\ge 1$, it diverges.',
    (r, d) => {
      const a = r.nz(-12, 12) * 2, [p, q] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [-1, 2], [-1, 3], [-2, 3]]);
      if (d === 3 && r.bool()) {
        const big = r.pick([[3, 2], [4, 3], [5, 4], [-3, 2]]);
        return choiceQ(r, { d, q: `Does $\\displaystyle\\sum_{n=0}^{\\infty} ${a}\\left(${fr(big[0], big[1])}\\right)^n$ converge? If so, to what?`, a: '\\text{diverges}', wrong: [fr(a * big[1], big[1] - big[0]), fr(a, 1), '0'], hint: 'Check |r|.', steps: [`$|r| = ${fr(Math.abs(big[0]), big[1])} \\ge 1$: diverges.`] });
      }
      return fracQ(r, { d, q: d === 1 ? `Find the sum: $${a} + ${a}\\left(${fr(p, q)}\\right) + ${a}\\left(${fr(p, q)}\\right)^2 + \\cdots$` : `Find $\\displaystyle\\sum_{n=1}^{\\infty} ${a}\\left(${fr(p, q)}\\right)^{n-1}$.`, n: a * q, den: q - p, wrong: [[a * q, q + p], [a, q - p], [a * p, q - p]], hint: 'S = a / (1 − r).',
        steps: [`$a = ${a}$, $r = ${fr(p, q)}$, $|r| < 1$.`, `$S = \\frac{${a}}{1 - ${paren(fr(p, q))}} = ${fr(a * q, q - p)}$.`] });
    }, 'Applying $\\frac{a}{1 - r}$ when $|r| \\ge 1$.'),

  T('one-sided', 'One-Sided Limits',
    '$\\lim_{x \\to c^-} f(x)$ uses values just left of $c$; $\\lim_{x \\to c^+} f(x)$ uses values just right. The two-sided limit exists only when both one-sided limits exist and are equal.',
    (r, d) => {
      const c = r.i(-3, 4), m1 = r.nz(-3, 3), b1 = r.i(-5, 5), m2 = r.nz(-3, 3);
      const L = m1 * c + b1, same = d === 1 ? false : r.bool(0.5);
      const b2 = same ? L - m2 * c : L - m2 * c + r.nz(-4, 4), R = m2 * c + b2;
      const f = `f(x) = \\begin{cases} ${poly([m1, b1])}, & x < ${c} \\\\ ${poly([m2, b2])}, & x \\ge ${c} \\end{cases}`;
      if (d === 1) { const side = r.pick(['-', '+']); return numQ(r, { d, q: `$${f}$. Find $\\displaystyle\\lim_{x \\to ${c}^${side}} f(x)$.`, v: side === '-' ? L : R, wrong: [side === '-' ? R : L, L + R, c], hint: `${side === '-' ? 'Left' : 'Right'} piece.`, steps: [`Use the ${side === '-' ? 'left' : 'right'} piece at $x = ${c}$: $${side === '-' ? L : R}$.`] }); }
      const ans = L === R ? String(L) : '\\text{does not exist}';
      return choiceQ(r, { d, q: `$${f}$. Find $\\displaystyle\\lim_{x \\to ${c}} f(x)$.`, a: ans, wrong: [String(L === R ? L + 1 : L), String(L === R ? -L - 1 : R), '\\text{does not exist}', '0', String(L + R), String(L - 2), String(R + 2), '\\infty'].filter((w) => w !== ans), hint: 'Compare both one-sided limits.',
        steps: [`Left: $${L}$. Right: $${R}$.`, L === R ? `Equal: the limit is $${L}$.` : 'Different: the limit does not exist.'] });
    }, 'Thinking the limit must equal $f(c)$. The limit ignores the value at $c$ itself.'),

  // ── Modeling, polar and matrix topics ──────────────────────────────────────────────
  T('ap-rates', 'Rates of Change',
    'The average rate of change of $f$ on $[a, b]$ is $\\frac{f(b) - f(a)}{b - a}$. If these rates keep growing over equal-length intervals, $f$ is concave up; if they shrink, concave down. Linear functions have a constant rate of change.',
    (r, d) => {
      const co = [r.nz(-3, 3), r.i(-5, 5), r.i(-6, 6)], ev = (x) => co[0] * x * x + co[1] * x + co[2];
      const a = r.i(-3, 2), b = a + r.i(1, 4);
      if (d === 1) return numQ(r, { d, q: `Find the average rate of change of $f(x) = ${poly(co)}$ on $[${a}, ${b}]$.`, v: (ev(b) - ev(a)) / (b - a), wrong: [ev(b) - ev(a), (ev(b) + ev(a)) / (b - a), (ev(a) - ev(b)) / (b + a || 1) + 0.5], hint: 'Change in output over change in input.',
        steps: [`$\\frac{f(${b}) - f(${a})}{${b} - ${paren(a)}} = \\frac{${ev(b)} - ${paren(ev(a))}}{${b - a}} = ${num((ev(b) - ev(a)) / (b - a))}$.`] });
      const xs = [0, 1, 2, 3, 4], kind = r.pick(['up', 'down', 'linear']);
      const m = r.i(2, 6), base = r.i(1, 20);
      const ys = xs.map((x) => kind === 'linear' ? base + m * x : kind === 'up' ? base + m * x + x * x : base + m * 3 * x - x * x);
      const ans = { up: '\\text{increasing at an increasing rate (concave up)}', down: '\\text{increasing at a decreasing rate (concave down)}', linear: '\\text{increasing at a constant rate (linear)}' }[kind];
      const table = `\\begin{array}{c|ccccc} x & ${xs.join(' & ')} \\\\ \\hline f(x) & ${ys.join(' & ')} \\end{array}`;
      return choiceQ(r, { d, q: `Describe how $f$ changes on $[0, 4]$: $${table}$`, a: ans, wrong: ['\\text{increasing at an increasing rate (concave up)}', '\\text{increasing at a decreasing rate (concave down)}', '\\text{increasing at a constant rate (linear)}', '\\text{decreasing at a decreasing rate}'].filter((w) => w !== ans), hint: 'Look at the differences between consecutive outputs.',
        steps: [`Differences: $${ys.slice(1).map((y, i) => y - ys[i]).join(', ')}$.`, kind === 'linear' ? 'Constant differences: linear.' : kind === 'up' ? 'Differences grow: concave up.' : 'Differences shrink: concave down.'] });
    }, 'Confusing "increasing" with "concave up". A function can increase while its rate of change decreases.'),

  T('multiplicity', 'Zeros & Multiplicity',
    'If $(x - a)^k$ is a factor of a polynomial, $a$ is a zero of multiplicity $k$. With odd $k$ the graph crosses the $x$-axis; with even $k$ it touches and turns back. A degree-$n$ polynomial has exactly $n$ complex zeros counted with multiplicity.',
    (r, d) => {
      const a = r.nz(-5, 5), b = r.nz(-5, 5), j = r.i(1, 3), k = r.i(1, 3);
      if (a === b) return null;
      const f = `(x ${sgn(-a).trim()})^{${j}}(x ${sgn(-b).trim()})^{${k}}`.replace(/\^\{1\}/g, '');
      if (d === 1) return numQ(r, { d, q: `What is the degree of $p(x) = ${f}$?`, v: j + k, wrong: [j * k, 2, Math.max(j, k)].filter((w) => w !== j + k), hint: 'Add the exponents.', steps: [`$${j} + ${k} = ${j + k}$.`] });
      const ans = j % 2 ? '\\text{crosses the } x\\text{-axis}' : '\\text{touches the } x\\text{-axis and turns around}';
      if (d === 2) return choiceQ(r, { d, q: `At $x = ${a}$, what does the graph of $p(x) = ${f}$ do?`, a: ans, wrong: ['\\text{crosses the } x\\text{-axis}', '\\text{touches the } x\\text{-axis and turns around}', '\\text{has a vertical asymptote}', '\\text{has a hole}'].filter((w) => w !== ans), hint: 'Odd multiplicity crosses; even touches.', steps: [`Multiplicity $${j}$ is ${j % 2 ? 'odd' : 'even'}.`] });
      const n = r.i(3, 7), real = r.i(1, n);
      if ((n - real) % 2) return null;
      return numQ(r, { d, q: `A degree-$${n}$ polynomial with real coefficients has exactly $${real}$ real zeros (counted with multiplicity). How many non-real zeros does it have?`, v: n - real, wrong: [real, n, n - real + 1], hint: 'Non-real zeros come in conjugate pairs.', steps: [`Total $${n}$ zeros; $${n} - ${real} = ${n - real}$ are non-real.`] });
    }, 'Counting a repeated zero once when finding the degree or the total number of zeros.'),

  T('model-select', 'Choosing a Function Model',
    'Equal input steps with constant differences in output suggest a linear model; constant second differences, quadratic; constant ratios, exponential. Context matters too: repeated percent change is exponential, periodic behavior is sinusoidal.',
    (r, d) => {
      const kind = r.pick(['linear', 'quadratic', 'exponential']), a = r.i(2, 6), b = r.i(1, 9), g = r.pick([2, 3]);
      const xs = [0, 1, 2, 3, 4];
      const ys = xs.map((x) => kind === 'linear' ? b + a * x : kind === 'quadratic' ? b + x * x * a - x : b * g ** x);
      const table = `\\begin{array}{c|ccccc} x & ${xs.join(' & ')} \\\\ \\hline y & ${ys.join(' & ')} \\end{array}`;
      if (d < 3) {
        const ans = `\\text{${kind}}`;
        return choiceQ(r, { d, q: `Which model fits the data best? $${table}$`, a: ans, wrong: ['\\text{linear}', '\\text{quadratic}', '\\text{exponential}', '\\text{sinusoidal}'].filter((w) => w !== ans), hint: 'Check differences, second differences, then ratios.',
          steps: [kind === 'linear' ? 'First differences are constant.' : kind === 'quadratic' ? 'Second differences are constant.' : `Each output is ${g} times the previous one.`, `So it is ${kind}.`] });
      }
      const ctx = r.pick([['A bank account earns $3\\%$ interest compounded yearly.', 'exponential'], ['Daylight hours over a year.', 'sinusoidal'], ['A taxi charges a base fee plus a fixed cost per mile.', 'linear'], ['The height of a thrown ball over time.', 'quadratic']]);
      const ans = `\\text{${ctx[1]}}`;
      return choiceQ(r, { d, q: `Which type of model best fits this situation? ${ctx[0]}`, a: ans, wrong: ['\\text{linear}', '\\text{quadratic}', '\\text{exponential}', '\\text{sinusoidal}'].filter((w) => w !== ans), hint: 'Constant change, percent change, or repeating?', steps: [`This is ${ctx[1]}.`] });
    }, 'Calling data exponential because it grows fast. Check for a constant ratio.'),

  T('seq-models', 'Sequences as Functions',
    'An arithmetic sequence is a linear function on the integers: $a_n = a_0 + dn$. A geometric sequence is exponential: $g_n = g_0 r^n$. Over equal input steps, linear models add a constant and exponential models multiply by one.',
    (r, d) => {
      const g0 = r.i(2, 9), rr = r.pick([2, 3, 0.5]), n = r.i(2, 5);
      if (d === 1) { const a0 = r.i(-9, 9), dd = r.nz(-6, 6); return numQ(r, { d, q: `An arithmetic sequence has $a_0 = ${a0}$ and common difference $${dd}$. Find $a_{${n + 3}}$.`, v: a0 + dd * (n + 3), wrong: [a0 + dd * (n + 2), a0 * dd ** (n + 3) === a0 + dd * (n + 3) ? 0 : a0 * dd, dd * (n + 3)], hint: 'aₙ = a₀ + dn.', steps: [`$${a0} + ${paren(dd)}(${n + 3}) = ${a0 + dd * (n + 3)}$.`] }); }
      if (d === 2) return numQ(r, { d, q: `A geometric sequence has $g_0 = ${g0}$ and ratio $${num(rr)}$. Find $g_{${n}}$.`, v: g0 * rr ** n, wrong: [g0 * rr ** (n - 1), g0 + rr * n, g0 * rr * n], hint: 'gₙ = g₀rⁿ.', steps: [`$${g0} \\cdot ${num(rr)}^{${n}} = ${num(g0 * rr ** n)}$.`] });
      const k = r.i(2, 4), v1 = g0 * rr ** k;
      return numQ(r, { d, q: `An exponential function has $f(0) = ${g0}$ and $f(${k}) = ${num(v1)}$. Find $f(${2 * k})$.`, v: v1 * rr ** k, wrong: [2 * v1, v1 + (v1 - g0), v1 * rr], hint: 'Equal input steps multiply by the same factor.', steps: [`From $0$ to $${k}$ the output is multiplied by $${num(rr ** k)}$.`, `$f(${2 * k}) = ${num(v1)} \\cdot ${num(rr ** k)} = ${num(v1 * rr ** k)}$.`] });
    }, 'Adding the ratio in a geometric sequence. Geometric sequences multiply.'),

  T('semi-log', 'Semi-Log Plots',
    'On a semi-log plot the $y$-axis is logarithmic. Exponential data $y = ab^x$ appears linear because $\\log y = \\log a + x\\log b$: the slope is $\\log b$ and the intercept is $\\log a$.',
    (r, d) => {
      const a = r.pick([1, 10, 100]), b = r.pick([10, 100, 1000]), lb = Math.log10(b), la = Math.log10(a);
      if (d === 1) { const ans = '\\text{exponential}'; return choiceQ(r, { d, q: 'Data plotted with $\\log y$ against $x$ forms a straight line. What kind of function is $y$ of $x$?', a: ans, wrong: ['\\text{linear}', '\\text{logarithmic}', '\\text{quadratic}', '\\text{sinusoidal}'], hint: 'log y linear in x.', steps: ['$\\log y = mx + c$ means $y = 10^c(10^m)^x$: exponential.'] }); }
      if (d === 2) return numQ(r, { d, q: `On a semi-log plot (base 10), the line through the data has slope $${lb}$. By what factor does $y$ grow when $x$ increases by $1$?`, v: b, wrong: [lb, 10 * lb, b / 10], hint: 'b = 10^slope.', steps: [`$b = 10^{${lb}} = ${b}$.`] });
      return numQ(r, { d, q: `The semi-log line for $y = ab^x$ is $\\log y = ${lb}x + ${la}$. Find $a$.`, v: a, wrong: [la, b, 10 * a], hint: 'a = 10^intercept.', steps: [`$\\log a = ${la}$, so $a = 10^{${la}} = ${a}$.`] });
    }, 'Reading the slope of the semi-log line as the growth factor. The factor is $10^{\\text{slope}}$.'),

  T('residuals', 'Residuals & Model Validation',
    'A residual is actual minus predicted: $y - \\hat y$. Positive means the model underestimates. A good model has residuals scattered randomly around $0$; a curved residual pattern means the model type is wrong.',
    (r, d) => {
      const m = r.nz(-5, 5), b = r.i(-10, 20), x = r.i(1, 10), e = r.nz(-6, 6), y = m * x + b + e;
      if (d === 1) return numQ(r, { d, q: `The model is $\\hat y = ${poly([m, b])}$. At $x = ${x}$ the actual value is $${y}$. Find the residual.`, v: e, wrong: [-e, y, m * x + b], hint: 'Actual − predicted.', steps: [`Predicted: $${m * x + b}$.`, `Residual: $${y} - ${paren(m * x + b)} = ${e}$.`] });
      if (d === 2) { const ans = e > 0 ? '\\text{underestimates}' : '\\text{overestimates}'; return choiceQ(r, { d, q: `A model's residual at $x = ${x}$ is $${e}$. Does the model over- or underestimate there?`, a: ans, wrong: [e > 0 ? '\\text{overestimates}' : '\\text{underestimates}', '\\text{is exact}', '\\text{cannot tell}'], hint: 'Residual = actual − predicted.', steps: [e > 0 ? 'Actual is above the prediction: underestimate.' : 'Actual is below the prediction: overestimate.'] }); }
      const ans = '\\text{a different type of model is more appropriate}';
      return choiceQ(r, { d, q: 'The residual plot for a linear model shows a clear U-shaped pattern. What does this suggest?', a: ans, wrong: ['\\text{the linear model is appropriate}', '\\text{the data has no outliers}', '\\text{the slope is too small}'], hint: 'Patterns in residuals are a warning sign.', steps: ['A curved pattern means the data curves; try a nonlinear model.'] });
    }, 'Computing predicted minus actual. A residual is actual minus predicted.'),

  T('polar-graphs', 'Graphs of Polar Functions',
    '$r = a\\cos(n\\theta)$ or $a\\sin(n\\theta)$ is a rose with $n$ petals if $n$ is odd and $2n$ petals if $n$ is even. $r = a + b\\cos\\theta$ is a limaçon: a cardioid when $|a| = |b|$, with an inner loop when $|a| < |b|$. $r = a$ is a circle.',
    (r, d) => {
      const n = r.i(2, 7), a = r.i(1, 6);
      if (d < 3) { const petals = n % 2 ? n : 2 * n; return numQ(r, { d, q: `How many petals does $r = ${a}\\${r.pick(['sin', 'cos'])}(${n}\\theta)$ have?`, v: petals, wrong: [n % 2 ? 2 * n : n, n + 1, a].filter((w) => w !== petals), hint: 'Odd n: n petals. Even n: 2n petals.', steps: [`$n = ${n}$ is ${n % 2 ? 'odd' : 'even'}: $${petals}$ petals.`] }); }
      const b = r.i(1, 6), kind = a === b ? 'a cardioid' : a < b ? 'a limaçon with an inner loop' : 'a limaçon without an inner loop';
      const ans = `\\text{${kind}}`;
      return choiceQ(r, { d, q: `Identify the graph of $r = ${a} + ${b}\\cos\\theta$.`, a: ans, wrong: ['\\text{a cardioid}', '\\text{a limaçon with an inner loop}', '\\text{a limaçon without an inner loop}', '\\text{a rose curve}', '\\text{a circle}'].filter((w) => w !== ans), hint: 'Compare |a| and |b|.', steps: [`$|a| = ${a}$, $|b| = ${b}$: ${kind}.`] });
    }, 'Giving $n$ petals for even $n$. Even $n$ gives $2n$ petals.'),

  T('polar-rates', 'Rates of Change in Polar',
    'For $r = f(\\theta)$, if $r > 0$ and increasing, the point moves away from the origin; if $r > 0$ and decreasing, toward it. If $r < 0$ and decreasing, $|r|$ grows, so the point moves away. Average rate: $\\frac{f(\\beta) - f(\\alpha)}{\\beta - \\alpha}$.',
    (r, d) => {
      const a = r.i(1, 5), b = r.i(1, 5);
      if (d === 1) { const ans = '\\text{moving away from the origin}'; return choiceQ(r, { d, q: `For $r = ${a} + ${b}\\theta$ with $\\theta > 0$, is the point moving toward or away from the origin as $\\theta$ increases?`, a: ans, wrong: ['\\text{moving toward the origin}', '\\text{staying the same distance}', '\\text{cannot tell}'], hint: 'r is positive and increasing.', steps: ['$r > 0$ and increasing: distance from the origin grows.'] }); }
      if (d === 2) return P({ d, q: `Find the average rate of change of $r = ${a}\\cos\\theta$ on $\\left[0, \\frac\\pi2\\right]$.`, a: `-\\dfrac{${2 * a}}{\\pi}`, ans: { type: 'num', value: (-2 * a) / Math.PI }, input: `-${2 * a}/pi`, hint: '(r(π/2) − r(0)) / (π/2).',
        choices: mc(r, `-\\dfrac{${2 * a}}{\\pi}`, [`\\dfrac{${2 * a}}{\\pi}`, `-${a}`, `-\\dfrac{${a}\\pi}{2}`]), steps: [`$\\frac{0 - ${a}}{\\pi/2} = -\\frac{${2 * a}}{\\pi}$.`] });
      const ans = '\\text{moving away from the origin}';
      return choiceQ(r, { d, q: `For $r = ${a}\\cos\\theta$ on $\\frac\\pi2 < \\theta < \\pi$, $r$ is negative and decreasing. Is the point moving toward or away from the origin?`, a: ans, wrong: ['\\text{moving toward the origin}', '\\text{staying the same distance}', '\\text{cannot tell}'], hint: 'Distance is |r|.', steps: ['$r < 0$ and decreasing means $|r|$ is increasing: moving away.'] });
    }, 'Saying a decreasing $r$ always means moving toward the origin. If $r < 0$, decreasing means farther away.'),

  T('matrix-transform', 'Matrices as Transformations',
    'A $2 \\times 2$ matrix $A$ maps a vector $\\vec v$ to $A\\vec v$. Rotation by $\\theta$: $\\begin{bmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{bmatrix}$. $|\\det A|$ is the area scale factor, and composing transformations multiplies matrices.',
    (r, d) => {
      const v = [r.nz(-6, 6), r.nz(-6, 6)];
      if (d === 1) { const M = [[r.i(-4, 4), r.i(-4, 4)], [r.i(-4, 4), r.i(-4, 4)]]; const out = [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
        return tupleQ(r, { d, q: `Find the image of $\\langle ${v.join(', ')} \\rangle$ under $\\begin{bmatrix} ${M[0].join(' & ')} \\\\ ${M[1].join(' & ')} \\end{bmatrix}$. Give $(x, y)$.`, v: out, wrong: [[M[0][0] * v[0] + M[1][0] * v[1], M[0][1] * v[0] + M[1][1] * v[1]], [out[1], out[0]], [M[0][0] * v[0], M[1][1] * v[1]]], hint: 'Rows times the vector.', steps: [`$(${M[0][0]})(${v[0]}) + (${M[0][1]})(${v[1]}) = ${out[0]}$; $(${M[1][0]})(${v[0]}) + (${M[1][1]})(${v[1]}) = ${out[1]}$.`] }); }
      if (d === 2) { const t = r.pick([90, 180, 270]); const out = t === 90 ? [-v[1], v[0]] : t === 180 ? [-v[0], -v[1]] : [v[1], -v[0]];
        return tupleQ(r, { d, q: `Rotate $\\langle ${v.join(', ')} \\rangle$ by $${t}^\\circ$ counterclockwise using the rotation matrix. Give $(x, y)$.`, v: out, wrong: [t === 90 ? [v[1], -v[0]] : t === 270 ? [-v[1], v[0]] : [v[1], v[0]], [-out[0], -out[1]], [v[0], -v[1]]], hint: 'Plug θ into the rotation matrix.', steps: [`$\\cos ${t}^\\circ = ${Math.round(Math.cos(t * Math.PI / 180))}$, $\\sin ${t}^\\circ = ${Math.round(Math.sin(t * Math.PI / 180))}$.`, `Image: $(${out.join(', ')})$.`] }); }
      const M = [[r.nz(-4, 4), r.i(-4, 4)], [r.i(-4, 4), r.nz(-4, 4)]], det = M[0][0] * M[1][1] - M[0][1] * M[1][0], A = r.i(2, 9);
      if (!det) return null;
      return numQ(r, { d, q: `A region of area $${A}$ is transformed by $\\begin{bmatrix} ${M[0].join(' & ')} \\\\ ${M[1].join(' & ')} \\end{bmatrix}$. What is the area of the image?`, v: A * Math.abs(det), wrong: [A * det === A * Math.abs(det) ? A * (Math.abs(det) + 1) : A * det, Math.abs(det), A * (M[0][0] + M[1][1])], hint: 'Multiply by |det|.', steps: [`$\\det = ${det}$.`, `Area $= ${A} \\cdot ${Math.abs(det)} = ${A * Math.abs(det)}$.`] });
    }, 'Multiplying the vector by columns instead of rows, or forgetting the absolute value of the determinant.')
];
const r1 = (x) => Math.round(x * 10) / 10;
