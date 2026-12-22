import { P, mc, mcNum, mcSet, piMultiple, fr, frp, num, poly, polyp, sgn, lin, paren, reduce, radical, radTex, radp, radTexPi, radpPi, gcd } from './kit.js';

const T = (id, title, summary, gen) => ({ id: `precalc.${id}`, title, summary, gen });

// Exact unit-circle values for multiples of π/6 and π/4 (angle as n/d · π).
const EXACT = {
  '0': ['0', 0], '1/2': ['\\frac{1}{2}', 0.5], '-1/2': ['-\\frac{1}{2}', -0.5],
  's2': ['\\frac{\\sqrt{2}}{2}', Math.SQRT1_2], '-s2': ['-\\frac{\\sqrt{2}}{2}', -Math.SQRT1_2],
  's3': ['\\frac{\\sqrt{3}}{2}', Math.sqrt(3) / 2], '-s3': ['-\\frac{\\sqrt{3}}{2}', -Math.sqrt(3) / 2],
  '1': ['1', 1], '-1': ['-1', -1]
};
const TAN_EXACT = { '0': '0', '1': '1', '-1': '-1', 'r3': '\\sqrt{3}', '-r3': '-\\sqrt{3}', 'i3': '\\frac{\\sqrt{3}}{3}', '-i3': '-\\frac{\\sqrt{3}}{3}' };
function exactKey(v) {
  for (const [k, [, val]] of Object.entries(EXACT)) if (Math.abs(val - v) < 1e-9) return k;
  return null;
}
function tanKey(v) {
  const map = { '0': 0, '1': 1, '-1': -1, 'r3': Math.sqrt(3), '-r3': -Math.sqrt(3), 'i3': 1 / Math.sqrt(3), '-i3': -1 / Math.sqrt(3) };
  for (const [k, val] of Object.entries(map)) if (Math.abs(val - v) < 1e-9) return k;
  return null;
}
const STD = [[0, 1], [1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6], [1, 1], [7, 6], [5, 4], [4, 3], [3, 2], [5, 3], [7, 4], [11, 6]];
const plainExact = (k) => ({ '0': '0', '1/2': '1/2', '-1/2': '-1/2', s2: 'sqrt(2)/2', '-s2': '-sqrt(2)/2', s3: 'sqrt(3)/2', '-s3': '-sqrt(3)/2', '1': '1', '-1': '-1' }[k]);
const plainTan = (k) => ({ '0': '0', '1': '1', '-1': '-1', r3: 'sqrt(3)', '-r3': '-sqrt(3)', i3: 'sqrt(3)/3', '-i3': '-sqrt(3)/3' }[k]);

export default {
  id: 'precalc', name: 'AP Precalculus', short: 'AP Precalc', color: 'var(--c-precalc)',
  blurb: 'The full AP Precalculus course: polynomial, rational, exponential, logarithmic, trigonometric and polar functions, then parametrics, vectors and matrices.',
  units: [
    { title: 'Functions', topics: [
      T('domain', 'Domain of Functions',
        'Exclude inputs that break the rule: a <b>denominator</b> can\'t be $0$; an <b>even root</b> needs a nonnegative radicand; a <b>log</b> needs a positive argument. Write the answer in interval notation.',
        (r, d) => {
          const a = r.nz(-8, 8);
          if (d === 1) {
            const c = `(-\\infty, ${a}) \\cup (${a}, \\infty)`;
            return P({ d, q: `Find the domain of $f(x) = \\dfrac{3}{x ${a < 0 ? '+' : '-'} ${Math.abs(a)}}$.`, a: c, ans: { type: 'choice' },
              choices: mc(r, c, [`(-\\infty, ${-a}) \\cup (${-a}, \\infty)`, `[${a}, \\infty)`, `(-\\infty, \\infty)`]), hint: 'The denominator cannot be zero.',
              steps: [`Set the denominator to zero: $x = ${a}$.`, `Exclude it: $${c}$.`] });
          }
          if (d === 2) {
            const k = r.nz(-6, 6), sq = r.bool();
            const c = sq ? `[${k}, \\infty)` : `(${k}, \\infty)`;
            return P({ d, q: sq ? `Find the domain of $f(x) = \\sqrt{x ${k < 0 ? '+' : '-'} ${Math.abs(k)}}$.` : `Find the domain of $f(x) = \\ln(x ${k < 0 ? '+' : '-'} ${Math.abs(k)})$.`, a: c, ans: { type: 'choice' },
              choices: mc(r, c, [sq ? `(${k}, \\infty)` : `[${k}, \\infty)`, `[${-k}, \\infty)`, `(-\\infty, ${k}]`]), hint: sq ? 'The radicand must be ≥ 0.' : 'The argument of ln must be > 0.',
              steps: [sq ? `Need $x ${k < 0 ? '+' : '-'} ${Math.abs(k)} \\ge 0$, so $x \\ge ${k}$.` : `Need $x ${k < 0 ? '+' : '-'} ${Math.abs(k)} > 0$, so $x > ${k}$.`, `Domain: $${c}$.`] });
          }
          const k = r.i(-6, 2), m = k + r.i(2, 7);
          const c = `[${k}, ${m}) \\cup (${m}, \\infty)`;
          return P({ d, q: `Find the domain of $f(x) = \\dfrac{\\sqrt{x ${k < 0 ? '+' : '-'} ${Math.abs(k)}}}{x ${m < 0 ? '+' : '-'} ${Math.abs(m)}}$.`.replace('x - 0', 'x').replace('x + 0', 'x'), a: c, ans: { type: 'choice' },
            choices: mc(r, c, [`[${k}, \\infty)`, `(${k}, ${m}) \\cup (${m}, \\infty)`, `(-\\infty, ${m}) \\cup (${m}, \\infty)`]), hint: 'Two restrictions: the radicand and the denominator.',
            steps: [`Radicand: $x \\ge ${k}$.`, `Denominator: $x \\ne ${m}$.`, `Together: $${c}$.`] });
        }),
      T('transformations', 'Transformations of Functions',
        '$y = a\\,f(b(x - h)) + k$: shift right $h$, up $k$; $|a|$ stretches vertically, $a < 0$ reflects over the $x$-axis; $b$ compresses horizontally by $\\frac1{|b|}$, $b<0$ reflects over the $y$-axis.',
        (r, d) => {
          const h = r.nz(-6, 6), k = r.nz(-6, 6);
          const horiz = (h > 0 ? `right ${h}` : `left ${-h}`), vert = (k > 0 ? `up ${k}` : `down ${-k}`);
          if (d === 1) {
            const f = r.pick(['x^2', '|x|', '\\sqrt{x}']);
            const g = f === '\\sqrt{x}' ? `\\sqrt{x ${h < 0 ? '+' : '-'} ${Math.abs(h)}}${sgn(k)}` : f === '|x|' ? `|x ${h < 0 ? '+' : '-'} ${Math.abs(h)}|${sgn(k)}` : `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2${sgn(k)}`;
            const c = `\\text{${horiz[0].toUpperCase() + horiz.slice(1)}, ${vert}}`;
            const flipH = h > 0 ? `left ${h}` : `right ${-h}`, flipV = k > 0 ? `down ${k}` : `up ${-k}`;
            return P({ d, q: `Describe how $g(x) = ${g}$ is obtained from $f(x) = ${f}$.`, a: c, ans: { type: 'choice' },
              choices: mc(r, c, [`\\text{${flipH[0].toUpperCase() + flipH.slice(1)}, ${vert}}`, `\\text{${horiz[0].toUpperCase() + horiz.slice(1)}, ${flipV}}`, `\\text{${flipH[0].toUpperCase() + flipH.slice(1)}, ${flipV}}`]),
              hint: 'Inside the function moves left/right (opposite the sign); outside moves up/down.',
              steps: [`$x ${h < 0 ? '+' : '-'} ${Math.abs(h)}$ inside shifts ${horiz}.`, `$${sgn(k).trim()}$ outside shifts ${vert}.`] });
          }
          const a = r.pick([2, 3, -1, -2, 0.5]);
          if (d === 2) {
            const g = `${a === 0.5 ? '\\tfrac12' : a === -1 ? '-' : a}(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2${sgn(k)}`;
            return P({ d, q: `The graph of $y = x^2$ is transformed to $y = ${g}$. What is the vertex of the new graph?`, a: `(${h}, ${k})`, ans: { type: 'tuple', value: [h, k] },
              choices: mc(r, `(${h}, ${k})`, [`(${-h}, ${k})`, `(${h * Math.abs(a)}, ${k})`, `(${k}, ${h})`], (j) => `(${h}, ${k + j})`),
              hint: 'Stretches and reflections do not move the vertex; shifts do.',
              steps: [`The vertex of $x^2$ is $(0,0)$.`, `It shifts ${horiz} and ${vert}: $(${h}, ${k})$.`] });
          }
          // point mapping under a f(x - h) + k
          const px = r.i(-5, 5), py = r.i(-5, 5);
          const nx = px + h, ny = a * py + k;
          const t = `(${nx}, ${num(ny)})`;
          return P({ d, q: `The point $(${px}, ${py})$ is on the graph of $y = f(x)$. Which point must be on $y = ${a === 0.5 ? '\\tfrac12' : a === -1 ? '-' : a}f(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})${sgn(k)}$?`, a: t, ans: { type: 'tuple', value: [nx, ny] },
            choices: mc(r, t, [`(${px - h}, ${num(a * py + k)})`, `(${nx}, ${num(a * (py + k))})`, `(${nx}, ${num(py + k)})`], (j) => `(${nx + j}, ${num(ny)})`),
            hint: 'x-values shift by h. y-values are multiplied by a, then shifted by k.',
            steps: [`New $x$: $${px} + ${paren(h)} = ${nx}$.`, `New $y$: $${a}(${py}) + ${paren(k)} = ${num(ny)}$.`] });
        }),
      T('rational', 'Rational Functions',
        '<b>Vertical asymptotes</b>: zeros of the denominator that don\'t cancel. <b>Horizontal asymptote</b>: compare degrees. Top smaller → $y=0$; equal → ratio of leading coefficients; top bigger → none. A factor that cancels makes a <b>hole</b>.',
        (r, d) => {
          const a = r.nz(-6, 6), b = r.nz(-6, 6);
          if (d === 1) {
            const p = r.nz(-6, 6), m = r.nz(-5, 5), k = r.nz(-5, 5);
            const t = `x = ${p}`;
            return P({ d, q: `Find the vertical asymptote of $f(x) = \\dfrac{${lin(m, k)}}{x ${p < 0 ? '+' : '-'} ${Math.abs(p)}}$.`, a: t, ans: { type: 'num', value: p },
              choices: mc(r, t, [`x = ${-p}`, `y = ${m === p ? m + 1 : m}`, `x = ${fr(-k, m)}`], (j) => `x = ${p + j}`), hint: 'Set the denominator equal to zero.',
              steps: [`$x ${p < 0 ? '+' : '-'} ${Math.abs(p)} = 0 \\Rightarrow x = ${p}$.`, `The numerator isn't zero there, so $x = ${p}$ is an asymptote.`] });
          }
          if (d === 2) {
            const m = r.nz(-6, 6), n = r.nz(-6, 6), deg = r.pick(['eq', 'lt', 'gt']);
            const top = deg === 'lt' ? lin(m, a) : deg === 'eq' ? poly([m, a, 1]) : poly([m, 0, a, 0]);
            const bottom = poly([n, 0, b]);
            const [hn, hd] = reduce(m, n);
            const t = deg === 'lt' ? 'y = 0' : deg === 'eq' ? `y = ${fr(hn, hd)}` : '\\text{none}';
            return P({ d, q: `Find the horizontal asymptote of $f(x) = \\dfrac{${top}}{${bottom}}$.`, a: t, ans: { type: 'choice' },
              choices: mc(r, t, ['y = 0', `y = ${fr(hn, hd)}`, '\\text{none}', `y = ${fr(n, m)}`, `y = ${fr(a, b)}`], (j) => `y = ${fr(hn + j, hd)}`), hint: 'Compare the degrees of the top and bottom.',
              steps: [`Degree of top: $${deg === 'lt' ? 1 : deg === 'eq' ? 2 : 3}$; bottom: $2$.`, deg === 'lt' ? 'Bottom wins, so $y = 0$.' : deg === 'eq' ? `Equal degrees: ratio of leading coefficients $\\frac{${m}}{${n}} = ${fr(hn, hd)}$.` : 'Top degree is bigger: no horizontal asymptote.'] });
          }
          const h = r.nz(-5, 5); let p = r.nz(-5, 5); if (p === h) p = h + 1;
          const val = (h - a); // f = (x - a)(x - h) / ((x - h)(x - p)) -> hole at x=h, y=(h-a)/(h-p)
          const [yn, yd] = reduce(h - a, h - p);
          const t = `\\left(${h}, ${fr(yn, yd)}\\right)`;
          return P({ d, q: `Find the hole in the graph of $f(x) = \\dfrac{${poly([1, -(a + h), a * h])}}{${poly([1, -(h + p), h * p])}}$.`, a: t, ans: { type: 'tuple', value: [h, yn / yd] }, input: `(${h}, ${frp(yn, yd)})`,
            choices: mc(r, t, [`\\left(${p}, ${fr(yn, yd)}\\right)`, `\\left(${h}, 0\\right)`, `\\left(${-h}, ${fr(yn, yd)}\\right)`], (j) => `\\left(${h}, ${fr(yn + j * yd, yd)}\\right)`),
            hint: 'Factor both and cancel the common factor.',
            steps: [`Factor: $\\dfrac{(${lin(1, -a)})(${lin(1, -h)})}{(${lin(1, -h)})(${lin(1, -p)})}$.`, `Cancel $(${lin(1, -h)})$: hole at $x = ${h}$.`, `Plug into the simplified $\\dfrac{${lin(1, -a)}}{${lin(1, -p)}}$: $y = \\dfrac{${h - a}}{${h - p}} = ${fr(yn, yd)}$.`] });
        })
    ] },
    { title: 'Trig Foundations', topics: [
      T('radians', 'Degrees & Radians',
        '$180° = \\pi$ radians. Degrees → radians: multiply by $\\frac{\\pi}{180}$. Radians → degrees: multiply by $\\frac{180}{\\pi}$.',
        (r, d) => {
          const [n, dd] = r.pick(STD.slice(1).concat([[5, 12], [7, 12], [2, 1], [9, 4]]));
          const deg = (180 * n) / dd;
          if (d === 1 || (d === 2 && r.bool())) {
            const t = radTexPi(n, dd);
            return P({ d, q: `Convert $${num(deg)}°$ to radians.`, a: t, ans: { type: 'num', value: (n * Math.PI) / dd }, input: radpPi(n, dd),
              choices: mc(r, t, [radTexPi(dd, n), radTexPi(n, dd * 2), radTexPi(2 * n, dd)], (j) => radTexPi(n + j, dd)), hint: 'Multiply by π/180.',
              steps: [`$${num(deg)} \\cdot \\dfrac{\\pi}{180} = ${t}$.`] });
          }
          if (d === 2) return P({ d, q: `Convert $${radTexPi(n, dd)}$ to degrees.`, a: `${num(deg)}°`, ans: { type: 'num', value: deg }, input: num(deg),
            choices: mc(r, `${num(deg)}°`, [`${num(deg / 2)}°`, `${num(deg * 2)}°`, `${num(360 - deg)}°`], (j) => `${num(deg + 15 * j)}°`), hint: 'Replace π with 180°.',
            steps: [`$${radTexPi(n, dd)} \\cdot \\dfrac{180°}{\\pi} = ${num(deg)}°$.`] });
          const rad = r.pick([2, 3, 4, 5, 6]), ang = r.pick([[1, 3], [3, 4], [5, 6], [2, 3], [1, 2]]);
          const [an, ad] = reduce(rad * ang[0], ang[1]);
          const t = radTexPi(an, ad);
          return P({ d, q: `Find the arc length on a circle of radius $${rad}$ cut off by a central angle of $${radTexPi(...ang)}$.`, a: t, ans: { type: 'num', value: (an * Math.PI) / ad }, input: radpPi(an, ad),
            choices: mc(r, t, [radTexPi(ang[0], ang[1] * rad), radTexPi(rad * rad * ang[0], 2 * ang[1]), radTexPi(2 * an, ad)], (j) => radTexPi(an + j, ad)), hint: 's = rθ (θ in radians)',
            steps: [`$s = r\\theta = ${rad} \\cdot ${radTexPi(...ang)} = ${t}$.`] });
        }),
      T('unit-circle', 'Unit Circle Values',
        'On the unit circle, the point at angle $\\theta$ is $(\\cos\\theta, \\sin\\theta)$, and $\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$. Learn the first quadrant, then use reference angles and the sign of each quadrant.',
        (r, d) => {
          const pool = d === 1 ? STD.filter(([n, dd]) => n / dd <= 0.5) : STD;
          const [n, dd] = r.pick(pool);
          const fn = d === 3 ? 'tan' : r.pick(['sin', 'cos']);
          const theta = (n * Math.PI) / dd;
          if (fn === 'tan') {
            if (Math.abs(Math.cos(theta)) < 1e-9) return null;
            const k = tanKey(Math.tan(theta));
            const opts = Object.keys(TAN_EXACT).filter((x) => x !== k);
            return P({ d, q: `Find the exact value of $\\tan\\left(${radTexPi(n, dd)}\\right)$.`, a: TAN_EXACT[k], ans: { type: 'num', value: Math.tan(theta) }, input: plainTan(k),
              choices: mc(r, TAN_EXACT[k], r.shuffle(opts).map((x) => TAN_EXACT[x])), hint: 'tan = sin / cos at that angle.',
              steps: [`$\\sin = ${EXACT[exactKey(Math.sin(theta))][0]}$, $\\cos = ${EXACT[exactKey(Math.cos(theta))][0]}$.`, `$\\tan = \\dfrac{\\sin}{\\cos} = ${TAN_EXACT[k]}$.`] });
          }
          const v = Math[fn](theta), k = exactKey(v);
          const other = exactKey(Math[fn === 'sin' ? 'cos' : 'sin'](theta));
          const neg = exactKey(-v) ;
          return P({ d, q: `Find the exact value of $\\${fn}\\left(${radTexPi(n, dd)}\\right)$.`, a: EXACT[k][0], ans: { type: 'num', value: v }, input: plainExact(k),
            choices: mc(r, EXACT[k][0], [EXACT[other][0], EXACT[neg][0], EXACT[exactKey(-Math[fn === 'sin' ? 'cos' : 'sin'](theta))][0]], () => EXACT[r.pick(Object.keys(EXACT))][0]),
            hint: `${fn === 'sin' ? 'Sine is the y' : 'Cosine is the x'}-coordinate on the unit circle.`,
            steps: [`$${radTexPi(n, dd)}$ is $${num((180 * n) / dd)}°$.`, `The point on the unit circle is $\\left(${EXACT[exactKey(Math.cos(theta))][0]}, ${EXACT[exactKey(Math.sin(theta))][0]}\\right)$.`, `$\\${fn} = ${EXACT[k][0]}$.`] });
        }),
      T('trig-graphs', 'Graphs of Sine & Cosine',
        'For $y = A\\sin(B(x - C)) + D$: amplitude $|A|$, period $\\frac{2\\pi}{|B|}$, phase shift $C$, midline $y = D$. Same for cosine.',
        (r, d) => {
          const A = r.nz(-5, 5), B = r.pick([1, 2, 3, 4, 0.5]), C = r.pick([[0, 1], [1, 4], [1, 3], [1, 2], [1, 6]]), D = r.i(-4, 4), fn = r.pick(['sin', 'cos']);
          const Bt = B === 0.5 ? '\\tfrac12' : B === 1 ? '' : B;
          const inner = C[0] === 0 ? `${Bt}x` : `${Bt}\\left(x - ${radTexPi(...C)}\\right)`;
          const f = `y = ${A === 1 ? '' : A === -1 ? '-' : A}\\${fn}\\left(${inner}\\right)${D ? sgn(D) : ''}`;
          if (d === 1) return P({ d, q: `Find the amplitude of $${f}$.`, a: `${Math.abs(A)}`, ans: { type: 'num', value: Math.abs(A) },
            choices: mcNum(r, Math.abs(A), [A, Math.abs(A) * 2, Math.abs(A) + Math.abs(D)]), hint: 'Amplitude is |A|.', steps: [`Amplitude $= |${A}| = ${Math.abs(A)}$.`] });
          if (d === 2) {
            const [pn, pd] = reduce(2 * (B === 0.5 ? 2 : 1), B === 0.5 ? 1 : B);
            const t = radTexPi(pn, pd);
            return P({ d, q: `Find the period of $${f}$.`, a: t, ans: { type: 'num', value: (2 * Math.PI) / B }, input: radpPi(pn, pd),
              choices: mc(r, t, [radTexPi(...reduce(2 * (B === 0.5 ? 1 : B), B === 0.5 ? 2 : 1)), radTexPi(...reduce(B === 0.5 ? 2 : 1, B === 0.5 ? 1 : B)), radTexPi(2, 1)], (j) => radTexPi(pn + j, pd)),
              hint: 'Period = 2π / |B|.', steps: [`$B = ${B}$.`, `Period $= \\dfrac{2\\pi}{${B}} = ${t}$.`] });
          }
          const max = Math.abs(A) + D, min = D - Math.abs(A);
          const ask = r.pick(['max', 'min']);
          const v = ask === 'max' ? max : min;
          return P({ d, q: `Find the ${ask === 'max' ? 'maximum' : 'minimum'} value of $${f}$.`, a: `${v}`, ans: { type: 'num', value: v },
            choices: mcNum(r, v, [ask === 'max' ? min : max, Math.abs(A), D]), hint: 'Midline ± amplitude.',
            steps: [`Midline $y = ${D}$, amplitude $${Math.abs(A)}$.`, `${ask === 'max' ? 'Max' : 'Min'} $= ${D} ${ask === 'max' ? '+' : '-'} ${Math.abs(A)} = ${v}$.`] });
        })
    ] },
    { title: 'Trig Analysis', topics: [
      T('inverse-trig', 'Inverse Trig',
        '$\\sin^{-1}$ returns angles in $[-\\frac\\pi2, \\frac\\pi2]$, $\\cos^{-1}$ in $[0, \\pi]$, $\\tan^{-1}$ in $(-\\frac\\pi2, \\frac\\pi2)$. Find the angle in that range with the given value.',
        (r, d) => {
          const fn = d === 1 ? r.pick(['sin', 'cos']) : r.pick(['sin', 'cos', 'tan']);
          const vals = {
            sin: [['0', 0, [0, 1]], ['\\frac{1}{2}', 0.5, [1, 6]], ['\\frac{\\sqrt{2}}{2}', Math.SQRT1_2, [1, 4]], ['\\frac{\\sqrt{3}}{2}', Math.sqrt(3) / 2, [1, 3]], ['1', 1, [1, 2]], ['-\\frac{1}{2}', -0.5, [-1, 6]], ['-\\frac{\\sqrt{2}}{2}', -Math.SQRT1_2, [-1, 4]], ['-\\frac{\\sqrt{3}}{2}', -Math.sqrt(3) / 2, [-1, 3]], ['-1', -1, [-1, 2]]],
            cos: [['1', 1, [0, 1]], ['\\frac{\\sqrt{3}}{2}', Math.sqrt(3) / 2, [1, 6]], ['\\frac{\\sqrt{2}}{2}', Math.SQRT1_2, [1, 4]], ['\\frac{1}{2}', 0.5, [1, 3]], ['0', 0, [1, 2]], ['-\\frac{1}{2}', -0.5, [2, 3]], ['-\\frac{\\sqrt{2}}{2}', -Math.SQRT1_2, [3, 4]], ['-\\frac{\\sqrt{3}}{2}', -Math.sqrt(3) / 2, [5, 6]], ['-1', -1, [1, 1]]],
            tan: [['0', 0, [0, 1]], ['1', 1, [1, 4]], ['\\sqrt{3}', Math.sqrt(3), [1, 3]], ['\\frac{\\sqrt{3}}{3}', 1 / Math.sqrt(3), [1, 6]], ['-1', -1, [-1, 4]], ['-\\sqrt{3}', -Math.sqrt(3), [-1, 3]]]
          };
          const pool = d === 1 ? vals[fn].filter((v) => v[1] >= 0) : vals[fn];
          const [vt, , [n, dd]] = r.pick(pool);
          const t = radTexPi(n, dd);
          const alt = fn === 'sin' ? radTexPi(...reduce(dd - n, dd)) : fn === 'cos' ? radTexPi(-n, dd) : radTexPi(...reduce(n + dd, dd));
          return P({ d, q: `Evaluate $\\${fn}^{-1}\\left(${vt}\\right)$ in radians.`, a: t, ans: { type: 'num', value: (n * Math.PI) / dd }, input: radpPi(n, dd),
            choices: mc(r, t, [alt, radTexPi(...reduce(n * 2 || 1, dd)), radTexPi(...reduce(-n || 1, dd * 2))], (j) => radTexPi(n + j, dd * 2)),
            hint: `Which angle in the range of $\\${fn}^{-1}$ has ${fn} equal to $${vt}$?`,
            steps: [`Range of $\\${fn}^{-1}$: $${fn === 'cos' ? '[0, \\pi]' : fn === 'sin' ? '[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]' : '(-\\frac{\\pi}{2}, \\frac{\\pi}{2})'}$.`, `$\\${fn}\\left(${t}\\right) = ${vt}$, and $${t}$ is in that range.`] });
        }),
      T('identities', 'Trig Identities',
        'Pythagorean identity: $\\sin^2\\theta + \\cos^2\\theta = 1$. Given one ratio and the quadrant, find the others; the quadrant decides the sign (All Students Take Calculus: QI all +, QII sin +, QIII tan +, QIV cos +).',
        (r, d) => {
          const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
          const [a, b, c] = r.pick(triples);
          const Q = d === 1 ? 1 : r.pick([2, 3, 4]);
          const sx = Q === 1 || Q === 4 ? 1 : -1, sy = Q <= 2 ? 1 : -1;
          // sin = sy*a/c, cos = sx*b/c
          const given = r.bool() ? 'sin' : 'cos';
          const want = d === 3 ? 'tan' : given === 'sin' ? 'cos' : 'sin';
          const sinV = [sy * a, c], cosV = [sx * b, c], tanV = [sy * a, sx * b];
          const vv = { sin: sinV, cos: cosV, tan: tanV };
          const t = fr(...vv[want]);
          const qn = ['I', 'II', 'III', 'IV'][Q - 1];
          return P({ d, q: `If $\\${given}\\theta = ${fr(...vv[given])}$ and $\\theta$ is in Quadrant ${qn}, find $\\${want}\\theta$.`, a: t, ans: { type: 'num', value: vv[want][0] / vv[want][1] }, input: frp(...vv[want]),
            choices: mc(r, t, [fr(-vv[want][0], vv[want][1]), fr(vv[want][1], vv[want][0]), fr(want === 'tan' ? sx * b : a, want === 'tan' ? sy * a : c)], (j) => fr(vv[want][0] + j, vv[want][1])),
            hint: 'Use sin² + cos² = 1, then pick the sign from the quadrant.',
            steps: [`$\\${given === 'sin' ? 'cos' : 'sin'}^2\\theta = 1 - \\left(${fr(...vv[given])}\\right)^2 = ${fr(given === 'sin' ? b * b : a * a, c * c)}$.`, `So $\\${given === 'sin' ? 'cos' : 'sin'}\\theta = \\pm${fr(given === 'sin' ? b : a, c)}$; in Quadrant ${qn} it is $${fr(...vv[given === 'sin' ? 'cos' : 'sin'])}$.`, ...(want === 'tan' ? [`$\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta} = ${t}$.`] : [])] });
        }),
      T('trig-eq', 'Solving Trig Equations',
        'Isolate the trig function, find the reference angle, then list <b>every</b> solution in the interval using the quadrants where the function has that sign.',
        (r, d) => {
          const fn = r.pick(['sin', 'cos']);
          const opts = fn === 'sin'
            ? [['\\frac{1}{2}', [[1, 6], [5, 6]]], ['\\frac{\\sqrt{3}}{2}', [[1, 3], [2, 3]]], ['-\\frac{1}{2}', [[7, 6], [11, 6]]], ['\\frac{\\sqrt{2}}{2}', [[1, 4], [3, 4]]], ['-\\frac{\\sqrt{2}}{2}', [[5, 4], [7, 4]]]]
            : [['\\frac{1}{2}', [[1, 3], [5, 3]]], ['\\frac{\\sqrt{3}}{2}', [[1, 6], [11, 6]]], ['-\\frac{1}{2}', [[2, 3], [4, 3]]], ['\\frac{\\sqrt{2}}{2}', [[1, 4], [7, 4]]], ['-\\frac{\\sqrt{3}}{2}', [[5, 6], [7, 6]]]];
          const [vt, sols] = r.pick(opts);
          let eq = `\\${fn} x = ${vt}`;
          const pre = [];
          if (d >= 2) {
            const c = r.nz(-5, 5);
            const dbl = { '\\frac{1}{2}': '1', '-\\frac{1}{2}': '-1', '\\frac{\\sqrt{3}}{2}': '\\sqrt{3}', '-\\frac{\\sqrt{3}}{2}': '-\\sqrt{3}', '\\frac{\\sqrt{2}}{2}': '\\sqrt{2}', '-\\frac{\\sqrt{2}}{2}': '-\\sqrt{2}' }[vt];
            eq = `2\\${fn} x${sgn(c)} = ${dbl}${sgn(c)}`;
            pre.push(`${c < 0 ? 'Add' : 'Subtract'} $${Math.abs(c)}$ and divide by $2$: $\\${fn} x = ${vt}$.`);
            if (d === 3) { const neg = dbl.startsWith('-'); const mag = neg ? dbl.slice(1) : dbl; eq = `2\\${fn}^2 x ${neg ? '+' : '-'} ${mag === '1' ? '' : mag}\\${fn} x = 0`; }
          }
          if (d === 3) {
            // 2 f^2 - 2 v f = 0 → f(f - v) = 0 → f = 0 or f = v
            const zeros = fn === 'sin' ? [[0, 1], [1, 1]] : [[1, 2], [3, 2]];
            const all = [...zeros, ...sols].sort((p, q) => p[0] / p[1] - q[0] / q[1]);
            const toV = (arr) => arr.map(([n, dd]) => (n * Math.PI) / dd);
            const fmtA = (vs) => [...vs].sort((x, y) => x - y).map(piMultiple).join(',\\ ');
            const M = mcSet(r, toV(all), [toV(sols), toV(zeros), toV([...zeros, sols[0]]), toV([...sols, zeros[0]])], fmtA);
            const t = M.a;
            pre.length = 0;
            return P({ d, q: `Solve on $[0, 2\\pi)$: $${eq}$.`, a: t, ans: { type: 'set', value: toV(all) }, input: all.map((s) => radpPi(...s)).join(', '),
              choices: M.choices,
              hint: 'Factor out the trig function.',
              steps: [`Factor: $2\\${fn} x\\left(\\${fn} x - ${vt}\\right) = 0$.`, `$\\${fn} x = 0$: $x = ${zeros.map((s) => radTexPi(...s)).join(', ')}$.`, `$\\${fn} x = ${vt}$: $x = ${sols.map((s) => radTexPi(...s)).join(', ')}$.`] });
          }
          const V = sols.map(([n, dd]) => (n * Math.PI) / dd);
          const fmtB = (vs) => [...vs].sort((x, y) => x - y).map(piMultiple).join(',\\ ');
          const wrap = (v) => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          const M2 = mcSet(r, V, [[V[0]], V.map((v) => wrap(v + Math.PI)), V.map((v) => wrap(2 * Math.PI - v)), V.map((v) => wrap(Math.PI - v))], fmtB, (j) => V.map((v) => wrap(v + (j * Math.PI) / 6)));
          const t = M2.a;
          return P({ d, q: `Solve on $[0, 2\\pi)$: $${eq}$.`, a: t, ans: { type: 'set', value: V }, input: sols.map((s) => radpPi(...s)).join(', '),
            choices: M2.choices,
            hint: `${fn === 'sin' ? 'Sine' : 'Cosine'} takes each value twice per cycle.`,
            steps: [...pre, `Reference angle: $${radTexPi(...(fn === 'sin' ? (sols[0][0] / sols[0][1] < 1 ? sols[0] : [sols[1][1] * 2 - sols[1][0] > 0 ? 2 * sols[1][1] - sols[1][0] : 1, sols[1][1]]) : (sols[0][0] / sols[0][1] <= 0.5 ? sols[0] : [sols[0][1] - sols[0][0], sols[0][1]])))}$.`, `Solutions in $[0, 2\\pi)$: $${t}$.`] });
        })
    ] },
    { title: 'Triangles, Vectors & Polar', topics: [
      T('law-sines-cosines', 'Law of Sines & Cosines',
        'Law of sines: $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$ (use with angle-side pairs). Law of cosines: $c^2 = a^2 + b^2 - 2ab\\cos C$ (use with SAS or SSS).',
        (r, d) => {
          const R = (x, p = 1) => Math.round(x * 10 ** p) / 10 ** p;
          const rad = (x) => (x * Math.PI) / 180;
          if (d === 1) {
            const A = r.i(25, 70), B = r.i(30, 80), a = r.i(5, 20);
            const b = R((a * Math.sin(rad(B))) / Math.sin(rad(A)));
            return P({ d, q: `In $\\triangle ABC$, $A = ${A}°$, $B = ${B}°$, and $a = ${a}$. Find $b$ to the nearest tenth.`, a: num(b, 1), ans: { type: 'num', value: b, atol: 0.051 }, input: num(b, 1),
              choices: mcNum(r, b, [R((a * Math.sin(rad(A))) / Math.sin(rad(B))), R(a * B / A), R(b + 2.3)], (x) => num(x, 1)), hint: 'a / sin A = b / sin B',
              steps: [`$\\dfrac{${a}}{\\sin ${A}°} = \\dfrac{b}{\\sin ${B}°}$.`, `$b = \\dfrac{${a}\\sin ${B}°}{\\sin ${A}°} \\approx ${num(b, 1)}$.`] });
          }
          if (d === 2) {
            const a = r.i(4, 15), b = r.i(4, 15), C = r.i(30, 140);
            const c = R(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(C))));
            return P({ d, q: `In $\\triangle ABC$, $a = ${a}$, $b = ${b}$, and $C = ${C}°$. Find $c$ to the nearest tenth.`, a: num(c, 1), ans: { type: 'num', value: c, atol: 0.051 }, input: num(c, 1),
              choices: mcNum(r, c, [R(Math.sqrt(a * a + b * b)), R(Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(rad(C)))), R(c + 1.9)], (x) => num(x, 1)), hint: 'c² = a² + b² − 2ab cos C',
              steps: [`$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${C}°$.`, `$c^2 \\approx ${num(R(c * c, 2), 2)}$, so $c \\approx ${num(c, 1)}$.`] });
          }
          const a = r.i(5, 12), b = r.i(5, 12), c = r.i(Math.abs(a - b) + 2, a + b - 2);
          const C = R((Math.acos((a * a + b * b - c * c) / (2 * a * b)) * 180) / Math.PI);
          return P({ d, q: `A triangle has sides $a = ${a}$, $b = ${b}$, $c = ${c}$. Find angle $C$ to the nearest tenth of a degree.`, a: `${num(C, 1)}°`, ans: { type: 'num', value: C, atol: 0.051 }, input: num(C, 1),
            choices: mc(r, `${num(C, 1)}°`, [`${num(R(180 - C), 1)}°`, `${num(R(C / 2 + 20), 1)}°`, `${num(R(C + 7.4), 1)}°`], (j) => `${num(R(C + j * 3.1), 1)}°`), hint: 'Solve the law of cosines for cos C.',
            steps: [`$\\cos C = \\dfrac{a^2 + b^2 - c^2}{2ab} = \\dfrac{${a * a} + ${b * b} - ${c * c}}{${2 * a * b}} = ${fr(a * a + b * b - c * c, 2 * a * b)}$.`, `$C = \\cos^{-1}\\left(${fr(a * a + b * b - c * c, 2 * a * b)}\\right) \\approx ${num(C, 1)}°$.`] });
        }),
      T('vectors', 'Vectors',
        'For $\\vec v = \\langle a, b\\rangle$: magnitude $|\\vec v| = \\sqrt{a^2 + b^2}$. Dot product $\\vec u\\cdot\\vec v = u_1v_1 + u_2v_2 = |\\vec u||\\vec v|\\cos\\theta$. Perpendicular vectors have dot product $0$.',
        (r, d) => {
          const a = r.nz(-8, 8), b = r.nz(-8, 8), c = r.nz(-8, 8), e = r.nz(-8, 8);
          if (d === 1) {
            const S = a * a + b * b, [k, m] = radical(S), t = radTex(k, m);
            return P({ d, q: `Find the magnitude of $\\vec v = \\langle ${a}, ${b}\\rangle$.`, a: t, ans: { type: 'num', value: Math.sqrt(S) }, input: radp(k, m),
              choices: mc(r, t, [String(Math.abs(a) + Math.abs(b)), radTex(...radical(Math.abs(a * a - b * b) || 2)), String(S)], (j) => radTex(...radical(S + j))), hint: '√(a² + b²)',
              steps: [`$|\\vec v| = \\sqrt{${paren(a)}^2 + ${paren(b)}^2} = \\sqrt{${S}}${k > 1 && m > 1 ? ` = ${t}` : m === 1 ? ` = ${k}` : ''}$.`] });
          }
          if (d === 2) {
            const v = a * c + b * e;
            return P({ d, q: `Find $\\vec u \\cdot \\vec v$ for $\\vec u = \\langle ${a}, ${b}\\rangle$ and $\\vec v = \\langle ${c}, ${e}\\rangle$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [a * e + b * c, a * c - b * e, (a + c) * (b + e)]), hint: 'Multiply matching components and add.',
              steps: [`$(${a})(${c}) + (${b})(${e}) = ${a * c} + ${paren(b * e)} = ${v}$.`] });
          }
          const k = r.nz(-6, 6), x = r.nz(-5, 5);
          // u = <a, b>, v = <x, k>; find k so perpendicular: a x + b k = 0 → choose ints
          const kk = (-a * x) / b;
          if (!Number.isInteger(kk)) return null;
          return P({ d, q: `Find $k$ so that $\\langle ${a}, ${b}\\rangle$ and $\\langle ${x}, k\\rangle$ are perpendicular.`, a: `k = ${kk}`, ans: { type: 'num', value: kk },
            choices: mcNum(r, kk, [-kk, (a * x) / b === kk ? kk + 1 : (b * x) / a, x]), hint: 'Perpendicular means dot product = 0.',
            steps: [`$${a}(${x}) + ${b}k = 0$.`, `$${b}k = ${-a * x}$, so $k = ${kk}$.`] });
        }),
      T('polar', 'Polar Coordinates',
        'Polar → rectangular: $x = r\\cos\\theta$, $y = r\\sin\\theta$. Rectangular → polar: $r = \\sqrt{x^2 + y^2}$, $\\tan\\theta = \\frac yx$ (check the quadrant).',
        (r, d) => {
          if (d < 3) {
            const pool = d === 1 ? [[0, 1], [1, 2], [1, 1], [3, 2]] : [[1, 6], [1, 3], [2, 3], [5, 6], [7, 6], [4, 3], [5, 3], [11, 6]];
            const [n, dd] = r.pick(pool), R0 = d === 1 ? r.i(1, 9) : r.pick([2, 4, 6, 8, 10]);
            const th = (n * Math.PI) / dd;
            const x = R0 * Math.cos(th), y = R0 * Math.sin(th);
            const fmt = (v) => { // R0 * exact
              const k = exactKey(v / R0); const half = { '1/2': [1, 1], '-1/2': [-1, 1], s3: [1, 3], '-s3': [-1, 3], '0': [0, 1], '1': [2, 1], '-1': [-2, 1] }[k];
              if (!half) return num(v);
              const [s, m] = half; const coef = (s * R0) / 2;
              return m === 1 ? num(coef) : radTex(coef, 3);
            };
            const fp = (v) => { const k = exactKey(v / R0); const half = { '1/2': [1, 1], '-1/2': [-1, 1], s3: [1, 3], '-s3': [-1, 3], '0': [0, 1], '1': [2, 1], '-1': [-2, 1] }[k]; const [s, m] = half; const coef = (s * R0) / 2; return m === 1 ? num(coef) : `${coef}*sqrt(3)`; };
            const t = `\\left(${fmt(x)}, ${fmt(y)}\\right)`;
            return P({ d, q: `Convert the polar point $\\left(${R0}, ${radTexPi(n, dd)}\\right)$ to rectangular coordinates.`, a: t, ans: { type: 'tuple', value: [x, y] }, input: `(${fp(x)}, ${fp(y)})`,
              choices: mc(r, t, [`\\left(${fmt(y)}, ${fmt(x)}\\right)`, `\\left(${fmt(-x)}, ${fmt(y)}\\right)`, `\\left(${fmt(x)}, ${fmt(-y)}\\right)`], (j) => `\\left(${fmt(x)}, ${num(Math.round(y) + j)}\\right)`),
              hint: 'x = r cos θ, y = r sin θ',
              steps: [`$x = ${R0}\\cos\\left(${radTexPi(n, dd)}\\right) = ${fmt(x)}$.`, `$y = ${R0}\\sin\\left(${radTexPi(n, dd)}\\right) = ${fmt(y)}$.`] });
          }
          const [n, dd] = r.pick([[1, 4], [3, 4], [5, 4], [7, 4]]), k = r.i(1, 6);
          const x = k * Math.sign(Math.cos((n * Math.PI) / dd)), y = k * Math.sign(Math.sin((n * Math.PI) / dd));
          const R0 = radTex(k, 2);
          const t = `\\left(${R0}, ${radTexPi(n, dd)}\\right)`;
          return P({ d, q: `Convert $(${x}, ${y})$ to polar coordinates with $r > 0$ and $0 \\le \\theta < 2\\pi$.`, a: t, ans: { type: 'tuple', value: [k * Math.SQRT2, (n * Math.PI) / dd] }, input: `(${k}*sqrt(2), ${radpPi(n, dd)})`,
            choices: mc(r, t, [`\\left(${R0}, ${radTexPi(...reduce(n + 4, 4 * (dd / 4)))}\\right)`.replace(/\\frac\{(\d+)\\pi\}\{4\}/, (m0, a0) => radTexPi(+a0 % 8, 4)), `\\left(${2 * k}, ${radTexPi(n, dd)}\\right)`, `\\left(${R0}, ${radTexPi(...reduce(8 - n, 4))}\\right)`], (j) => `\\left(${R0}, ${radTexPi((n + 2 * j) % 8 || 1, 4)}\\right)`),
            hint: 'r = √(x² + y²); find θ from the quadrant.',
            steps: [`$r = \\sqrt{${paren(x)}^2 + ${paren(y)}^2} = ${R0}$.`, `The point is in Quadrant ${['I', 'II', 'III', 'IV'][[1, 3, 5, 7].indexOf(n)]}, with reference angle $\\frac{\\pi}{4}$: $\\theta = ${radTexPi(n, dd)}$.`] });
        })
    ] },
    { title: 'Matrices, Conics & Limits', topics: [
      T('matrices', 'Matrices',
        'Determinant of $\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}$ is $ad - bc$. To multiply matrices, each entry is a row of the first <b>dotted</b> with a column of the second.',
        (r, d) => {
          const m = () => r.i(-6, 6);
          if (d === 1) {
            const [a, b, c, e] = [m(), m(), m(), m()], v = a * e - b * c;
            return P({ d, q: `Find $\\det\\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${e} \\end{bmatrix}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [a * e + b * c, a * b - c * e, b * c - a * e]), hint: 'ad − bc',
              steps: [`$(${a})(${e}) - (${b})(${c}) = ${a * e} - ${paren(b * c)} = ${v}$.`] });
          }
          if (d === 2) {
            const A = [[m(), m()], [m(), m()]], B = [[m(), m()], [m(), m()]];
            const i = r.i(0, 1), j = r.i(0, 1), v = A[i][0] * B[0][j] + A[i][1] * B[1][j];
            const mt = (M) => `\\begin{bmatrix} ${M[0][0]} & ${M[0][1]} \\\\ ${M[1][0]} & ${M[1][1]} \\end{bmatrix}`;
            return P({ d, q: `Let $A = ${mt(A)}$ and $B = ${mt(B)}$. Find the entry in row ${i + 1}, column ${j + 1} of $AB$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [A[i][j] * B[i][j], A[0][i] * B[j][0] + A[1][i] * B[j][1], A[i][0] * B[j][0] + A[i][1] * B[j][1]]), hint: `Row ${i + 1} of A dotted with column ${j + 1} of B.`,
              steps: [`Row ${i + 1} of $A$: $(${A[i][0]}, ${A[i][1]})$. Column ${j + 1} of $B$: $(${B[0][j]}, ${B[1][j]})$.`, `$(${A[i][0]})(${B[0][j]}) + (${A[i][1]})(${B[1][j]}) = ${v}$.`] });
          }
          const M = [[m(), m(), m()], [m(), m(), m()], [m(), m(), m()]];
          const c1 = M[1][1] * M[2][2] - M[1][2] * M[2][1], c2 = M[1][0] * M[2][2] - M[1][2] * M[2][0], c3 = M[1][0] * M[2][1] - M[1][1] * M[2][0];
          const v = M[0][0] * c1 - M[0][1] * c2 + M[0][2] * c3;
          return P({ d, q: `Find $\\det\\begin{bmatrix} ${M[0].join(' & ')} \\\\ ${M[1].join(' & ')} \\\\ ${M[2].join(' & ')} \\end{bmatrix}$.`, a: `${v}`, ans: { type: 'num', value: v },
            choices: mcNum(r, v, [M[0][0] * c1 + M[0][1] * c2 + M[0][2] * c3, -v, M[0][0] * c1]), hint: 'Expand along the first row with signs +, −, +.',
            steps: [`Minors along row 1: $${c1}$, $${c2}$, $${c3}$.`, `$\\det = ${M[0][0]}(${c1}) - ${paren(M[0][1])}(${c2}) + ${paren(M[0][2])}(${c3})$.`, `$= ${v}$.`] });
        }),
      T('conics', 'Conic Sections',
        'Circle: $(x-h)^2 + (y-k)^2 = r^2$. Complete the square on $x$ and $y$ to find the center and radius. Ellipse: $\\frac{(x-h)^2}{a^2} + \\frac{(y-k)^2}{b^2} = 1$; hyperbola has a minus sign.',
        (r, d) => {
          const h = r.nz(-6, 6), k = r.nz(-6, 6), R0 = r.i(2, 9);
          if (d === 1) {
            return P({ d, q: `Find the radius of the circle $(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2 + (y ${k < 0 ? '+' : '-'} ${Math.abs(k)})^2 = ${R0 * R0}$.`, a: `${R0}`, ans: { type: 'num', value: R0 },
              choices: mcNum(r, R0, [R0 * R0, R0 * 2, Math.abs(h) + Math.abs(k)]), hint: 'The right side is r².', steps: [`$r^2 = ${R0 * R0}$, so $r = ${R0}$.`] });
          }
          if (d === 2) {
            const D = -2 * h, E = -2 * k, F = h * h + k * k - R0 * R0;
            return P({ d, q: `Find the center of the circle $x^2 + y^2 ${D < 0 ? '-' : '+'} ${Math.abs(D)}x ${E < 0 ? '-' : '+'} ${Math.abs(E)}y${sgn(F)} = 0$.`, a: `(${h}, ${k})`, ans: { type: 'tuple', value: [h, k] },
              choices: mc(r, `(${h}, ${k})`, [`(${-h}, ${-k})`, `(${D}, ${E})`, `(${k}, ${h})`], (j) => `(${h + j}, ${k})`), hint: 'Complete the square in x and in y.',
              steps: [`Group: $(x^2 ${D < 0 ? '-' : '+'} ${Math.abs(D)}x) + (y^2 ${E < 0 ? '-' : '+'} ${Math.abs(E)}y) = ${-F}$.`, `Complete squares: add $${h * h}$ and $${k * k}$: $(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2 + (y ${k < 0 ? '+' : '-'} ${Math.abs(k)})^2 = ${R0 * R0}$.`, `Center: $(${h}, ${k})$, radius $${R0}$.`] });
          }
          const a2 = r.pick([4, 9, 16, 25, 36]), b2 = r.pick([1, 4, 9, 16].filter((x) => x !== a2)), type = r.pick(['ellipse', 'hyperbola', 'circle', 'parabola']);
          const eqs = {
            ellipse: `\\frac{x^2}{${a2}} + \\frac{y^2}{${b2}} = 1`,
            hyperbola: `\\frac{x^2}{${a2}} - \\frac{y^2}{${b2}} = 1`,
            circle: `x^2 + y^2 = ${a2}`,
            parabola: `y = ${r.i(2, 5)}x^2 ${sgn(r.nz(-6, 6))}`
          };
          const names = { ellipse: '\\text{Ellipse}', hyperbola: '\\text{Hyperbola}', circle: '\\text{Circle}', parabola: '\\text{Parabola}' };
          return P({ d, q: `Identify the conic: $${eqs[type]}$.`, a: names[type], ans: { type: 'choice' },
            choices: mc(r, names[type], Object.values(names)), hint: 'Look at which variables are squared and the sign between them.',
            steps: [type === 'ellipse' ? 'Both squared, added, different denominators: ellipse.' : type === 'hyperbola' ? 'Both squared with a minus sign between: hyperbola.' : type === 'circle' ? 'Both squared with equal coefficients: circle.' : 'Only one variable is squared: parabola.'] });
        }),
      T('limits-intro', 'Introduction to Limits',
        '$\\lim_{x\\to c} f(x)$ is the value $f(x)$ approaches as $x$ gets close to $c$. If direct substitution gives $\\frac00$, factor and cancel, then substitute.',
        (r, d) => {
          const c = r.nz(-6, 6);
          if (d === 1) {
            const co = [r.nz(-3, 3), r.i(-5, 5), r.i(-9, 9)], v = co[0] * c * c + co[1] * c + co[2];
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x \\to ${c}} \\left(${poly(co)}\\right)$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [co[0] * c * c - co[1] * c + co[2], v + co[2], -v]), hint: 'Polynomials are continuous: substitute.',
              steps: [`Substitute $x = ${c}$: $${v}$.`] });
          }
          const k = r.nz(-6, 6);
          if (d === 2) {
            // (x^2 - c^2)/(x - c) or (x - c)(x - k)/(x - c)
            const v = c - k;
            return P({ d, q: `Evaluate $\\displaystyle\\lim_{x \\to ${c}} \\dfrac{${poly([1, -(c + k), c * k])}}{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [c + k, 0, -v]), hint: 'Substitution gives 0/0: factor the top.',
              steps: [`Direct substitution gives $\\frac00$.`, `Factor: $\\dfrac{(x ${c < 0 ? '+' : '-'} ${Math.abs(c)})(x ${k < 0 ? '+' : '-'} ${Math.abs(k)})}{x ${c < 0 ? '+' : '-'} ${Math.abs(c)}} = x ${k < 0 ? '+' : '-'} ${Math.abs(k)}$.`, `Substitute: $${c} - ${paren(k)} = ${v}$.`] });
          }
          const a = r.pick([1, 4, 9, 16, 25]), s = Math.sqrt(a);
          const [n, dd] = reduce(1, 2 * s);
          return P({ d, q: `Evaluate $\\displaystyle\\lim_{x \\to ${a}} \\dfrac{\\sqrt{x} - ${s}}{x - ${a}}$.`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
            choices: mc(r, fr(n, dd), ['0', fr(1, s), fr(s, 2)], (j) => fr(1, 2 * s + j)), hint: 'Multiply by the conjugate, or factor x − a as a difference of squares.',
            steps: [`$x - ${a} = (\\sqrt x - ${s})(\\sqrt x + ${s})$.`, `Cancel: $\\dfrac{1}{\\sqrt x + ${s}}$.`, `Substitute: $\\dfrac{1}{${s} + ${s}} = ${fr(n, dd)}$.`] });
        })
    ] }
  ]
};
