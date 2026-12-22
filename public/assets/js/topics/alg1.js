import { P, mc, mcNum, mcSet, fr, frp, num, poly, polyp, term, sgn, lin, paren, gcd, reduce, radical, pmRadical } from './kit.js';

const k2 = (k) => k + 1;
const T = (id, title, summary, gen) => ({ id: `alg1.${id}`, title, summary, gen });

export default {
  id: 'alg1', name: 'Algebra 1', short: 'Alg 1', color: 'var(--c-alg1)',
  blurb: 'Expressions, equations, linear functions, systems, exponents and quadratics.',
  units: [
    { title: 'Foundations', topics: [
      T('order-ops', 'Order of Operations',
        'Work in this order: <b>parentheses</b>, <b>exponents</b>, <b>multiplication and division</b> (left to right), then <b>addition and subtraction</b> (left to right).',
        (r, d) => {
          if (d === 1) {
            const a = r.i(2, 20), b = r.i(2, 9), c = r.i(2, 9), p = b * c;
            return P({ d, q: `Evaluate $${a} + ${b} \\times ${c}$.`, a: `${a + p}`, ans: { type: 'num', value: a + p },
              choices: mcNum(r, a + p, [(a + b) * c, a + b + c, a * b + c]),
              hint: 'Multiply before you add.',
              steps: [`Multiply first: $${b} \\times ${c} = ${p}$.`, `Then add: $${a} + ${p} = ${a + p}$.`] });
          }
          if (d === 2) {
            const a = r.i(5, 30), b = r.i(2, 6), c = r.i(1, 12), dd = r.i(1, 12), e = c - dd, p = b * e, v = a - p;
            return P({ d, q: `Evaluate $${a} - ${b}(${c} - ${dd})$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [(a - b) * e, a - b * c - b * dd, a + p]),
              hint: 'Start inside the parentheses, then multiply, then subtract.',
              steps: [`Parentheses: $${c} - ${dd} = ${e}$.`, `Multiply: $${b} \\cdot ${paren(e)} = ${p}$.`, `Subtract: $${a} - ${paren(p)} = ${v}$.`] });
          }
          const s = r.nz(-6, 6), sq = s * s;
          const divs = [1, 2, 3, 4, 6, 9, 12, 18, 36].filter((k) => sq % k === 0 && k > 1);
          const c = divs.length ? r.pick(divs) : 1;
          const a = r.i(-5, 12), b = a - s, e = r.i(2, 6), f = r.nz(-5, 5);
          const v = sq / c + e * f;
          return P({ d, q: `Evaluate $(${a} - ${paren(b)})^2 \\div ${c} + ${e} \\cdot ${paren(f)}$.`, a: `${v}`, ans: { type: 'num', value: v },
            choices: mcNum(r, v, [(sq / c + e) * f, -sq / c + e * f, sq / c - e * f]),
            hint: 'Parentheses, then the exponent, then divide and multiply, then add.',
            steps: [`Parentheses: $${a} - ${paren(b)} = ${s}$.`, `Exponent: $${paren(s)}^2 = ${sq}$.`, `Divide: $${sq} \\div ${c} = ${sq / c}$; multiply: $${e} \\cdot ${paren(f)} = ${e * f}$.`, `Add: $${sq / c} + ${paren(e * f)} = ${v}$.`] });
        }),
      T('like-terms', 'Like Terms & Distributing',
        'Distribute with $a(b+c)=ab+ac$, then combine <b>like terms</b>: terms with the same variable and power. Add their coefficients.',
        (r, d) => {
          let q, A, B, steps, wrong;
          if (d === 1) {
            const a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.nz(-9, 9), e = r.nz(-9, 9);
            A = a + c; B = b + e;
            q = `${lin(a, b)}${term(c, 'x')}${sgn(e)}`;
            steps = [`Group like terms: $(${a}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}x) + (${b} ${e < 0 ? '-' : '+'} ${Math.abs(e)})$.`, `Combine: $${lin(A, B)}$.`];
            wrong = [lin(a - c, b + e), lin(A, b - e), lin(A + B, 0)];
          } else if (d === 2) {
            const a = r.nz(-6, 6), b = r.nz(-6, 6), c = r.nz(-9, 9), e = r.nz(-9, 9);
            A = a * b + e; B = a * c;
            q = `${a}(${lin(b, c)})${term(e, 'x')}`;
            steps = [`Distribute $${a}$: $${poly([a * b, a * c])}${term(e, 'x')}$.`, `Combine the $x$ terms: $${a * b}x ${e < 0 ? '-' : '+'} ${Math.abs(e)}x = ${A}x$.`, `Result: $${lin(A, B)}$.`];
            wrong = [lin(a * b + e, c), lin(b + e, a * c), lin(A, B + a)];
          } else {
            const a = r.nz(2, 6) * r.sign(), b = r.nz(-5, 5), c = r.nz(-6, 6), e = r.i(2, 6), f = r.nz(-5, 5), g = r.nz(-6, 6);
            A = a * b - e * f; B = a * c - e * g;
            q = `${a}(${lin(b, c)}) - ${e}(${lin(f, g)})`;
            steps = [`Distribute $${a}$: $${poly([a * b, a * c])}$.`, `Distribute $-${e}$ (the sign goes with it): $${poly([-e * f, -e * g])}$.`, `Combine: $(${a * b} ${-e * f < 0 ? '-' : '+'} ${Math.abs(e * f)})x + (${a * c} ${-e * g < 0 ? '-' : '+'} ${Math.abs(e * g)}) = ${lin(A, B)}$.`];
            wrong = [lin(a * b - e * f, a * c + e * g), lin(a * b + e * f, a * c - e * g), lin(A, a * c - g)];
          }
          if (A === 0 && B === 0) return null;
          const ansTex = lin(A, B);
          return P({ d, q: `Simplify $${q}$.`, a: ansTex, ans: { type: 'expr', value: polyp([A, B]) }, input: polyp([A, B]),
            choices: mc(r, ansTex, wrong, (k) => lin(A + (k % 2 ? k : -k), B)),
            hint: d === 1 ? 'Add the x-coefficients together and the constants together.' : 'Multiply every term inside the parentheses, watching signs.', steps });
        }),
      T('evaluate', 'Evaluating Expressions',
        'Substitute the given value for the variable <b>in parentheses</b>, then simplify with the order of operations. $(-3)^2 = 9$ but $-3^2 = -9$.',
        (r, d) => {
          if (d === 1) {
            const a = r.nz(-9, 9), b = r.i(-15, 15), x = r.i(-6, 9), v = a * x + b;
            return P({ d, q: `Evaluate $${lin(a, b)}$ when $x = ${x}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [a + x + b, a * x - b, -a * x + b]),
              hint: `Replace $x$ with $(${x})$.`, steps: [`Substitute: $${a}(${x})${sgn(b)}$.`, `Multiply: $${a * x}${sgn(b)}$.`, `Result: $${v}$.`] });
          }
          if (d === 2) {
            const a = r.nz(-4, 4), b = r.i(-9, 9), c = r.i(-12, 12), x = r.nz(-5, 5), v = a * x * x + b * x + c;
            return P({ d, q: `Evaluate $${poly([a, b, c])}$ when $x = ${x}$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [-a * x * x + b * x + c, a * 2 * x + b * x + c, (a * x) ** 2 + b * x + c]),
              hint: `Square first: $(${x})^2 = ${x * x}$.`,
              steps: [`Substitute: $${a}(${x})^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${x})${sgn(c)}$.`, `Square: $(${x})^2 = ${x * x}$.`, `Multiply: $${a * x * x} ${b * x < 0 ? '-' : '+'} ${Math.abs(b * x)}${sgn(c)}$.`, `Result: $${v}$.`] });
          }
          const a = r.i(2, 5), b = r.nz(-6, 6), x = r.nz(-4, 4), y = r.nz(-5, 5), v = a * x * x - b * x * y + y * y;
          return P({ d, q: `Evaluate $${a}x^2 ${b < 0 ? '+' : '-'} ${Math.abs(b)}xy + y^2$ when $x = ${x}$ and $y = ${y}$.`, a: `${v}`, ans: { type: 'num', value: v },
            choices: mcNum(r, v, [a * x * x + b * x * y + y * y, (a * x) ** 2 - b * x * y + y * y, a * x * x - b * x * y - y * y]),
            hint: 'Substitute both values in parentheses, then follow the order of operations.',
            steps: [`Substitute: $${a}(${x})^2 ${b < 0 ? '+' : '-'} ${Math.abs(b)}(${x})(${y}) + (${y})^2$.`, `Powers: $${a}(${x * x}) ${b < 0 ? '+' : '-'} ${Math.abs(b)}(${x * y}) + ${y * y}$.`, `Multiply: $${a * x * x}${sgn(-b * x * y)} + ${y * y}$.`, `Result: $${v}$.`] });
        })
    ] },
    { title: 'Linear Equations', topics: [
      T('two-step', 'Two-Step Equations',
        'Undo operations in reverse order: first undo addition or subtraction, then undo multiplication or division. Whatever you do to one side, do to the other.',
        (r, d) => {
          const x = r.i(-12, 12);
          if (d < 3) {
            const a = d === 1 ? r.i(2, 9) : r.nz(-9, 9) || 2, b = d === 1 ? r.i(1, 20) : r.nz(-20, 20), c = a * x + b;
            return P({ d, q: `Solve for $x$: $${lin(a, b)} = ${c}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [(c + b) / a, c / a - b, (c - b) * a].filter(Number.isInteger)),
              hint: `First ${b < 0 ? 'add' : 'subtract'} ${Math.abs(b)} on both sides.`,
              steps: [`${b < 0 ? 'Add' : 'Subtract'} $${Math.abs(b)}$ on both sides: $${a}x = ${c - b}$.`, `Divide both sides by $${a}$: $x = ${x}$.`, `Check: $${a}(${x})${sgn(b)} = ${c}$. ✓`] });
          }
          const a = r.i(2, 6), b = r.nz(-10, 10), xx = a * r.i(-6, 8), c = xx / a + b;
          return P({ d, q: `Solve for $x$: $\\dfrac{x}{${a}} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${c}$.`, a: `x = ${xx}`, ans: { type: 'num', value: xx },
            choices: mcNum(r, xx, [(c + b) * a, c * a - b, (c - b) / a]),
            hint: `Undo the ${b < 0 ? 'subtraction' : 'addition'} first, then multiply by ${a}.`,
            steps: [`${b < 0 ? 'Add' : 'Subtract'} $${Math.abs(b)}$: $\\dfrac{x}{${a}} = ${c - b}$.`, `Multiply both sides by $${a}$: $x = ${xx}$.`] });
        }),
      T('multi-step', 'Variables on Both Sides',
        'Distribute first if needed. Then collect the $x$ terms on one side and the constants on the other, and divide.',
        (r, d) => {
          const x = r.i(-9, 9);
          if (d === 1) {
            let a = r.nz(-8, 8), c = r.nz(-8, 8); if (a === c) c = a + 2;
            const b = r.i(-15, 15), e = (a - c) * x + b;
            return P({ d, q: `Solve: $${lin(a, b)} = ${lin(c, e)}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [(e + b) / (a - c), (e - b) / (a + c), -x].filter(Number.isInteger)),
              hint: `${c < 0 ? "Add" : "Subtract"} $${Math.abs(c)}x$ from both sides to get the variables together.`,
              steps: [`${c < 0 ? "Add" : "Subtract"} $${Math.abs(c)}x$ from both sides: $${lin(a - c, b)} = ${e}$.`, `${b < 0 ? 'Add' : 'Subtract'} $${Math.abs(b)}$: $${a - c}x = ${e - b}$.`, `Divide by $${a - c}$: $x = ${x}$.`] });
          }
          const a = r.nz(-6, 6), b = r.nz(-6, 6);
          let c = r.nz(-8, 8); if (c === a) c = a + 1;
          if (d === 2) {
            const e = a * (x + b) - c * x;
            return P({ d, q: `Solve: $${a}(x ${b < 0 ? '-' : '+'} ${Math.abs(b)}) = ${lin(c, e)}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [(e - b) / (a - c), (e - a * b) / (a + c), x + 1].filter(Number.isInteger)),
              hint: `Distribute $${a}$ first.`,
              steps: [`Distribute: $${lin(a, a * b)} = ${lin(c, e)}$.`, `${c < 0 ? "Add" : "Subtract"} $${Math.abs(c)}x$: $${lin(a - c, a * b)} = ${e}$.`, `Isolate: $${a - c}x = ${e - a * b}$.`, `Divide: $x = ${x}$.`] });
          }
          const f = r.nz(-9, 9), g = r.i(2, 5) * r.sign();
          let k = r.nz(-6, 6);
          if (a === g) return null;
          k = a * (x + b) + f - g * x; // a(x+b) + f = g x + k  ->  k chosen so x solves
          return P({ d, q: `Solve: $${a}(x ${b < 0 ? '-' : '+'} ${Math.abs(b)})${sgn(f)} = ${lin(g, k)}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
            choices: mcNum(r, x, [-x, x + 2, (k - a * b) / (a - g)].filter(Number.isInteger)),
            hint: 'Distribute, combine constants on the left, then collect x terms.',
            steps: [`Distribute: $${lin(a, a * b)}${sgn(f)} = ${lin(g, k)}$.`, `Combine: $${lin(a, a * b + f)} = ${lin(g, k)}$.`, `${g < 0 ? "Add" : "Subtract"} $${Math.abs(g)}x$: $${lin(a - g, a * b + f)} = ${k}$.`, `Isolate: $${a - g}x = ${k - a * b - f}$, so $x = ${x}$.`] });
        }),
      T('inequalities', 'Linear Inequalities',
        'Solve like an equation, but <b>flip the inequality</b> whenever you multiply or divide both sides by a negative number.',
        (r, d) => {
          const ops = ['<', '>', '\\le', '\\ge'];
          const flip = { '<': '>', '>': '<', '\\le': '\\ge', '\\ge': '\\le' };
          const op = r.pick(ops), x = r.i(-8, 8);
          const a = d === 1 ? r.i(2, 7) : r.nz(-7, 7) * (d === 3 ? 1 : 1), b = r.nz(-12, 12), c = a * x + b;
          const neg = a < 0, res = neg ? flip[op] : op;
          const correct = `x ${res} ${x}`;
          let q = `${lin(a, b)} ${op} ${c}`;
          const steps = [`${b < 0 ? 'Add' : 'Subtract'} $${Math.abs(b)}$: $${a}x ${op} ${c - b}$.`,
            neg ? `Divide by $${a}$, a negative number, so flip the sign: $x ${res} ${x}$.` : `Divide by $${a}$: $x ${res} ${x}$.`];
          if (d === 3) {
            const m = r.i(2, 4), e = r.nz(-5, 5);
            // m(ax + e) op m*c + ... keep simple: distribute form
            q = `${m}(${lin(a, b)})${sgn(e)} ${op} ${m * c + e}`;
            steps.unshift(`Subtract $${e}$ and divide by $${m}$ (positive, no flip): $${lin(a, b)} ${op} ${c}$.`);
          }
          return P({ d, q: `Solve: $${q}$.`, a: correct, ans: { type: 'choice' },
            choices: mc(r, correct, [`x ${flip[res]} ${x}`, `x ${res} ${-x}`, `x ${flip[res]} ${-x}`], (k) => `x ${k % 2 ? flip[res] : res} ${x + Math.ceil(k / 2)}`),
            hint: a < 0 ? 'You will divide by a negative. What happens to the sign?' : 'Isolate x step by step.', steps });
        })
    ] },
    { title: 'Linear Functions', topics: [
      T('slope', 'Slope',
        'Slope is rise over run: $m = \\dfrac{y_2 - y_1}{x_2 - x_1}$. Positive slopes rise left to right; negative slopes fall.',
        (r, d) => {
          if (d === 3) {
            const A = r.nz(-6, 6), B = r.nz(-6, 6), C = r.i(-12, 12);
            const [n, dd] = reduce(-A, B);
            return P({ d, q: `Find the slope of the line $${A}x ${B < 0 ? '-' : '+'} ${Math.abs(B)}y = ${C}$.`, a: fr(n, dd), ans: { type: 'num', value: n / dd }, input: frp(n, dd),
              choices: mc(r, fr(n, dd), [fr(A, B), fr(-B, A), fr(B, A)], (k) => fr(n + k, dd)),
              hint: 'Solve for y to get the form y = mx + b.',
              steps: [`Subtract $${A}x$: $${B}y = ${poly([-A, C])}$.`, `Divide by $${B}$: $y = ${fr(-A, B)}x + ${fr(C, B)}$.`, `The slope is the coefficient of $x$: $m = ${fr(n, dd)}$.`] });
          }
          const x1 = r.i(-8, 8), y1 = r.i(-8, 8);
          let x2 = r.i(-8, 8); if (x2 === x1) x2 = x1 + r.i(1, 5);
          const y2 = d === 1 ? y1 + (x2 - x1) * r.nz(-3, 3) : r.i(-9, 9);
          const [n, dd] = reduce(y2 - y1, x2 - x1);
          const t = fr(n, dd);
          return P({ d, q: `Find the slope of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`, a: t, ans: { type: 'num', value: n / dd }, input: frp(n, dd),
            choices: mc(r, t, [fr(x2 - x1, y2 - y1), fr(y2 + y1, x2 + x1), fr(-(y2 - y1), x2 - x1)], (k) => fr(n + k, dd)),
            hint: 'Subtract the y-values on top and the x-values on the bottom, in the same order.',
            steps: [`$m = \\dfrac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}}$.`, `$m = \\dfrac{${y2 - y1}}{${x2 - x1}} = ${t}$.`] });
        }),
      T('line-eq', 'Equations of Lines',
        'Slope-intercept form is $y = mx + b$. With a point $(x_1, y_1)$ and slope $m$, use $y - y_1 = m(x - x_1)$ and solve for $y$. Parallel lines share a slope; perpendicular slopes are negative reciprocals.',
        (r, d) => {
          let m = r.nz(-5, 5), x1 = r.i(-6, 6), y1 = r.i(-9, 9), q, steps;
          if (d === 1) {
            q = `Write the equation, in slope-intercept form, of the line with slope $${m}$ through $(${x1}, ${y1})$.`;
          } else if (d === 2) {
            const x2 = x1 + r.i(1, 4), y2 = y1 + m * (x2 - x1);
            q = `Write the equation, in slope-intercept form, of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`;
            steps = [`Slope: $m = \\dfrac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = ${m}$.`];
          } else {
            const perp = r.bool();
            const k = r.nz(-6, 6);
            if (perp) {
              m = r.pick([1, -1, 2, -2]); // slope of answer; original line slope is -1/m
              const [on, od] = reduce(-1, m);
              q = `Write the equation of the line perpendicular to $y = ${fr(on, od) === '1' ? '' : fr(on, od) === '-1' ? '-' : fr(on, od)}x${sgn(k)}$ through $(${x1}, ${y1})$.`;
              steps = [`The given slope is $${fr(on, od)}$; the perpendicular slope is its negative reciprocal, $${m}$.`];
            } else {
              q = `Write the equation of the line parallel to $y = ${lin(m, k)}$ through $(${x1}, ${y1})$.`;
              steps = [`Parallel lines have equal slopes: $m = ${m}$.`];
            }
          }
          const b = y1 - m * x1;
          steps = [...(steps || []), `Point-slope: $y - ${paren(y1)} = ${m}(x - ${paren(x1)})$.`, `Solve for $y$: $b = ${y1} - (${m})(${x1}) = ${b}$.`, `$y = ${lin(m, b)}$.`];
          const ansTex = `y = ${lin(m, b)}`;
          return P({ d, q, a: ansTex, ans: { type: 'expr', value: polyp([m, b]) }, input: `y = ${polyp([m, b])}`,
            choices: mc(r, ansTex, [`y = ${lin(m, y1 + m * x1)}`, `y = ${lin(-m, b)}`, `y = ${lin(m, x1 - m * y1)}`], (k) => `y = ${lin(m, b + k)}`),
            hint: 'Find b by plugging the point into y = mx + b.', steps });
        }),
      T('functions', 'Function Notation',
        '$f(x)$ is the output when the input is $x$. To find $f(3)$, replace every $x$ with $3$. To solve $f(x) = k$, set the rule equal to $k$.',
        (r, d) => {
          if (d < 3) {
            const a = r.nz(-3, 3), b = r.i(-6, 6), c = r.i(-9, 9), k = r.nz(-5, 5);
            const coefs = d === 1 ? [0, a * 2, c] : [a, b, c];
            const v = coefs[0] * k * k + coefs[1] * k + coefs[2];
            return P({ d, q: `If $f(x) = ${poly(coefs.slice(d === 1 ? 1 : 0))}$, find $f(${k})$.`, a: `${v}`, ans: { type: 'num', value: v },
              choices: mcNum(r, v, [coefs[0] * k * k - coefs[1] * k + coefs[2], v + 2 * coefs[2], -v]),
              hint: `Substitute $(${k})$ for every $x$.`,
              steps: [`$f(${k}) = ${d === 1 ? `${coefs[1]}(${k})${sgn(c)}` : `${a}(${k})^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${k})${sgn(c)}`}$.`, `$= ${v}$.`] });
          }
          const a = r.nz(-6, 6), b = r.i(-10, 10), x = r.i(-7, 7), k = a * x + b;
          return P({ d, q: `If $f(x) = ${lin(a, b)}$, find $x$ so that $f(x) = ${k}$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
            choices: mcNum(r, x, [a * k + b, (k + b) / a, -x].filter(Number.isInteger)),
            hint: 'This asks for the input, not the output. Set the rule equal to the value.',
            steps: [`Set $${lin(a, b)} = ${k}$.`, `$${a}x = ${k - b}$.`, `$x = ${x}$.`] });
        })
    ] },
    { title: 'Systems & Exponents', topics: [
      T('systems', 'Systems of Equations',
        'A solution satisfies both equations: where the lines cross. Use <b>substitution</b> when a variable is already isolated, or <b>elimination</b>: scale and add the equations to cancel a variable.',
        (r, d) => {
          const x = r.i(-6, 6), y = r.i(-6, 6);
          let q, steps;
          if (d === 1) {
            const m = r.nz(-4, 4); let n = r.nz(-4, 4); if (n === m) n = m + 1;
            const b = y - m * x, c = y - n * x;
            q = `\\begin{cases} y = ${lin(m, b)} \\\\ y = ${lin(n, c)} \\end{cases}`;
            steps = [`Set the right sides equal: $${lin(m, b)} = ${lin(n, c)}$.`, `$${m - n}x = ${c - b}$, so $x = ${x}$.`, `Substitute: $y = ${m}(${x})${sgn(b)} = ${y}$.`, `Solution: $(${x}, ${y})$.`];
          } else if (d === 2) {
            const a = r.nz(-5, 5), b = r.nz(-5, 5), m = r.nz(-4, 4), k = y - m * x;
            q = `\\begin{cases} ${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}y = ${a * x + b * y} \\\\ y = ${lin(m, k)} \\end{cases}`;
            if (a + b * m === 0) return null;
            steps = [`Substitute $y = ${lin(m, k)}$ into the first equation.`, `$${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${lin(m, k)}) = ${a * x + b * y}$.`, `$${a + b * m}x${sgn(b * k)} = ${a * x + b * y}$, so $x = ${x}$.`, `Then $y = ${m}(${x})${sgn(k)} = ${y}$.`];
          } else {
            let a = r.nz(-5, 5), b = r.nz(-5, 5), c = r.nz(-5, 5), e = r.nz(-5, 5);
            if (a * e - b * c === 0) e += 1;
            if (a * e - b * c === 0) return null;
            const s1 = a * x + b * y, s2 = c * x + e * y;
            q = `\\begin{cases} ${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}y = ${s1} \\\\ ${c}x ${e < 0 ? '-' : '+'} ${Math.abs(e)}y = ${s2} \\end{cases}`;
            steps = [`Multiply the first equation by $${e}$ and the second by $${b}$ so the $y$ terms match.`, `Subtract: $(${a * e} - ${paren(b * c)})x = ${s1 * e} - ${paren(s2 * b)}$, so $${a * e - b * c}x = ${s1 * e - s2 * b}$.`, `$x = ${x}$.`, `Back-substitute into the first equation: $${a}(${x}) ${b < 0 ? '-' : '+'} ${Math.abs(b)}y = ${s1}$, so $y = ${y}$.`];
          }
          return P({ d, q: `Solve the system: $${q}$. Enter the solution as $(x, y)$.`, a: `(${x}, ${y})`, ans: { type: 'tuple', value: [x, y] },
            choices: mc(r, `(${x}, ${y})`, [`(${y}, ${x})`, `(${-x}, ${y})`, `(${x}, ${-y})`], (k) => `(${x + k}, ${y})`),
            hint: d === 3 ? 'Make the coefficients of one variable opposites, then add.' : 'Replace y in one equation with what it equals.', steps });
        }),
      T('exponents', 'Exponent Rules',
        'Multiply → add exponents: $x^a x^b = x^{a+b}$. Divide → subtract: $\\frac{x^a}{x^b} = x^{a-b}$. Power of a power → multiply: $(x^a)^b = x^{ab}$. And $x^{-n} = \\frac{1}{x^n}$, $x^0 = 1$.',
        (r, d) => {
          let q, c = 1, e, steps, wrong;
          if (d === 1) {
            const a = r.i(2, 9), b = r.i(2, 9), kind = r.i(0, 2);
            if (kind === 0) { q = `x^{${a}} \\cdot x^{${b}}`; e = a + b; wrong = [`x^{${a * b}}`, `x^{${Math.abs(a - b)}}`, `2x^{${a + b}}`]; steps = [`Same base, multiplying: add exponents. $${a} + ${b} = ${e}$.`]; }
            else if (kind === 1) { const big = a + b; q = `\\dfrac{x^{${big}}}{x^{${b}}}`; e = a; wrong = [`x^{${big + b}}`, `x^{${big * b}}`, `x^{${Math.round(big / b) || 1}}`]; steps = [`Same base, dividing: subtract exponents. $${big} - ${b} = ${a}$.`]; }
            else { q = `(x^{${a}})^{${b}}`; e = a * b; wrong = [`x^{${a + b}}`, `x^{${a ** 2}}`, `${b}x^{${a}}`]; steps = [`Power of a power: multiply exponents. $${a} \\cdot ${b} = ${e}$.`]; }
          } else if (d === 2) {
            c = r.i(2, 4); const a = r.i(1, 4), b = r.i(2, 3), k = r.i(1, 5);
            q = `(${c}x^{${a}})^{${b}} \\cdot x^{${k}}`; e = a * b + k; c = c ** b;
            const cb = Math.round(c ** (1 / b));
            wrong = [`${cb}x^{${e}}`, `${c}x^{${(a + b) + k}}`, `${cb * b}x^{${e}}`];
            steps = [`Raise each factor to the $${b}$: $${cb}^{${b}} = ${c}$ and $(x^{${a}})^{${b}} = x^{${a * b}}$.`, `Multiply by $x^{${k}}$: add exponents, $${a * b} + ${k} = ${e}$.`];
          } else {
            const a = r.i(2, 6), b = r.i(3, 8), k = r.i(1, 4); c = r.i(2, 5) * 2;
            q = `\\dfrac{${c}x^{${a}} \\cdot x^{-${k}}}{2x^{${b}}}`; e = a - k - b; c = c / 2;
            wrong = [`${c}x^{${a + k - b}}`, `${c * 4}x^{${e}}`, `${c}x^{${-e}}`];
            steps = [`Numerator: $x^{${a}} \\cdot x^{-${k}} = x^{${a - k}}$.`, `Divide: $\\frac{${c * 2}}{2} = ${c}$ and $x^{${a - k} - ${b}} = x^{${e}}$.`, e < 0 ? `A negative exponent means reciprocal: $${c}x^{${e}} = \\dfrac{${c}}{x^{${-e}}}$.` : `Result: $${c}x^{${e}}$.`];
          }
          const ansTex = `${c === 1 ? '' : c}x^{${e}}`;
          const ansP = `${c}*x^(${e})`;
          return P({ d, q: `Simplify $${q}$.`, a: ansTex, ans: { type: 'expr', value: ansP }, input: ansP,
            choices: mc(r, ansTex, wrong, (k) => `${c === 1 ? '' : c}x^{${e + k}}`), hint: 'Look at whether you are multiplying, dividing, or raising a power to a power.', steps });
        }),
      T('poly-mult', 'Multiplying Polynomials',
        'Multiply every term of the first polynomial by every term of the second, then combine like terms. For binomials: First, Outer, Inner, Last. $(a+b)^2 = a^2 + 2ab + b^2$.',
        (r, d) => {
          let a = 1, b = r.nz(-9, 9), c = 1, e = r.nz(-9, 9), q;
          if (d >= 2) { a = r.nz(-4, 4); c = r.i(1, 5); }
          if (d === 3 && r.bool()) { c = a; e = b; q = `(${lin(a, b)})^2`; } else q = `(${lin(a, b)})(${lin(c, e)})`;
          const A = a * c, B = a * e + b * c, C = b * e;
          const ansTex = poly([A, B, C]);
          return P({ d, q: `Multiply and simplify: $${q}$.`, a: ansTex, ans: { type: 'expr', value: polyp([A, B, C]) }, input: polyp([A, B, C]),
            choices: mc(r, ansTex, [poly([A, 0, C]), poly([A, a * e - b * c, C]), poly([A, B, -C])], (k) => poly([A, B + k, C])),
            hint: 'Use FOIL: First, Outer, Inner, Last.',
            steps: [`First: $${term(a, 'x', true)} \\cdot ${term(c, 'x', true)} = ${term(A, 'x^2', true)}$.`, `Outer + Inner: $${a * e}x + ${paren(b * c)}x = ${B}x$.`, `Last: $${b} \\cdot ${paren(e)} = ${C}$.`, `Result: $${ansTex}$.`] });
        })
    ] },
    { title: 'Quadratics', topics: [
      T('factoring', 'Factoring Trinomials',
        'For $x^2 + bx + c$, find two numbers that <b>multiply to $c$</b> and <b>add to $b$</b>. Then $x^2+bx+c = (x+p)(x+q)$. When $a \\ne 1$, try factor pairs of $a$ too, and always check by expanding.',
        (r, d) => {
          let a = 1, p = d === 1 ? r.i(1, 9) : r.nz(-9, 9), q = d === 1 ? r.i(1, 9) : r.nz(-9, 9);
          if (d === 3) a = r.pick([2, 3, 5]);
          // (a x + p)(x + q)
          const B = a * q + p, C = p * q;
          const f = (A, s, t) => `(${lin(A, s)})(${lin(1, t)})`;
          const correct = f(a, p, q);
          return P({ d, q: `Factor completely: $${poly([a, B, C])}$.`, a: correct, ans: { type: 'choice' },
            choices: mc(r, correct, [f(a, -p, -q), f(a, q, p), f(a, p, -q), f(a, -p, q)]),
            hint: a === 1 ? `Find two numbers that multiply to $${C}$ and add to $${B}$.` : `Look for factors of $${a} \\cdot ${C} = ${a * C}$ that add to $${B}$.`,
            steps: a === 1
              ? [`Need two numbers with product $${C}$ and sum $${B}$: $${p}$ and $${q}$.`, `So $${poly([1, B, C])} = ${correct}$.`, `Check: FOIL gives back $${poly([1, B, C])}$. ✓`]
              : [`Find factors of $ac = ${a * C}$ that add to $${B}$: $${a * q}$ and $${p}$.`, `Split the middle: $${a}x^2${term(a * q, 'x')}${term(p, 'x')}${sgn(C)}$.`, `Group: $${a}x(${lin(1, q)})${term(p, '')}(${lin(1, q)})$.`, `Factor: $${correct}$.`] });
        }),
      T('solve-quad', 'Solving by Factoring',
        'Move everything to one side so it equals $0$, factor, then use the <b>zero product property</b>: if $AB = 0$, then $A = 0$ or $B = 0$.',
        (r, d) => {
          let a = 1, p = r.i(-9, 9), q = r.i(-9, 9), n = 1;
          if (d === 3) { a = r.pick([2, 3]); n = 1; }
          // roots p (from x - p) and q/a (from a x - q)
          const A = a, B = -(a * p + q), C = p * q;
          const roots = [p, q / a];
          let lhs = poly([A, B, C]), rhs = '0';
          if (d === 2) { const k = r.nz(-8, 8); lhs = poly([A, B, C + k]); rhs = String(k); }
          const vals = p === q / a ? [p] : roots;
          const fv = (v) => fr(Math.round(v * a), a);
          const fmt = (vs) => { const u = [...new Set(vs.map(fv))]; return u.length === 1 ? `x = ${u[0]}` : `x = ${u[0]} \\text{ or } x = ${u[1]}`; };
          const M = mcSet(r, vals, [[-p, -q / a], [p, -q / a], [-p, q / a]], fmt, (k) => [p + k, q / a - k]);
          return P({ d, q: `Solve: $${lhs} = ${rhs}$.`, a: M.a, ans: { type: 'set', value: vals }, input: vals.map((v) => Number.isInteger(v) ? v : frp(q, a)).join(', '),
            choices: M.choices,
            hint: 'Get 0 on one side, factor, then set each factor to 0.',
            steps: [...(d === 2 ? [`Subtract $${rhs}$ so one side is 0: $${poly([A, B, C])} = 0$.`] : []), `Factor: $(${lin(1, -p)})(${lin(a, -q)}) = 0$.`, `Set each factor to 0: $x = ${fr(p, 1)}$ or $x = ${fr(q, a)}$.`] });
        }),
      T('quad-formula', 'Quadratic Formula',
        'For $ax^2 + bx + c = 0$: $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. The <b>discriminant</b> $b^2 - 4ac$ tells you how many real solutions: positive → 2, zero → 1, negative → 0.',
        (r, d) => {
          const a = r.nz(-3, 4), b = r.i(-9, 9), c = r.nz(-9, 9), D = b * b - 4 * a * c;
          if (d === 1) {
            return P({ d, q: `Find the discriminant of $${poly([a, b, c])} = 0$.`, a: `${D}`, ans: { type: 'num', value: D },
              choices: mcNum(r, D, [b * b + 4 * a * c, -b * b - 4 * a * c, b - 4 * a * c]),
              hint: 'Compute b² − 4ac carefully with signs.',
              steps: [`$a = ${a}$, $b = ${b}$, $c = ${c}$.`, `$b^2 - 4ac = ${paren(b)}^2 - 4(${a})(${c}) = ${b * b} - ${paren(4 * a * c)} = ${D}$.`] });
          }
          if (d === 2) {
            const n = D > 0 ? 2 : D === 0 ? 1 : 0;
            const label = (k) => (k === 2 ? 'Two real solutions' : k === 1 ? 'One real solution' : 'No real solutions');
            return P({ d, q: `How many real solutions does $${poly([a, b, c])} = 0$ have?`, a: label(n), ans: { type: 'choice' },
              choices: mc(r, label(n), [label(0), label(1), label(2), 'Infinitely many solutions']),
              hint: 'Find the sign of the discriminant.',
              steps: [`Discriminant: $${paren(b)}^2 - 4(${a})(${c}) = ${D}$.`, `$${D}$ is ${D > 0 ? 'positive' : D === 0 ? 'zero' : 'negative'}, so ${label(n).toLowerCase()}.`] });
          }
          // d === 3: irrational roots
          let aa = r.i(1, 3), bb = r.nz(-8, 8), cc = r.nz(-6, 6), DD = bb * bb - 4 * aa * cc;
          let tries = 0;
          while ((DD <= 0 || Number.isInteger(Math.sqrt(DD))) && tries++ < 50) { bb = r.nz(-8, 8); cc = r.nz(-6, 6); DD = bb * bb - 4 * aa * cc; }
          if (DD <= 0 || Number.isInteger(Math.sqrt(DD))) { aa = 1; bb = 2; cc = -1; DD = 8; }
          const [k, m] = radical(DD);
          const ansTex = `x = ${pmRadical(-bb, k, m, 2 * aa)}`;
          const r1 = (-bb + Math.sqrt(DD)) / (2 * aa), r2 = (-bb - Math.sqrt(DD)) / (2 * aa);
          return P({ d, q: `Solve with the quadratic formula: $${poly([aa, bb, cc])} = 0$.`, a: ansTex, ans: { type: 'set', value: [r1, r2] },
            input: `(${-bb}+sqrt(${DD}))/${2 * aa}, (${-bb}-sqrt(${DD}))/${2 * aa}`,
            choices: mc(r, ansTex, [`x = ${pmRadical(bb, k, m, 2 * aa)}`, `x = ${pmRadical(-bb, k, m, aa)}`, `x = ${pmRadical(-bb, ...radical(bb * bb + 4 * aa * Math.abs(cc)), 2 * aa)}`], (k) => `x = ${pmRadical(-bb + k, k2(k), m, 2 * aa)}`),
            hint: 'Find the discriminant first, then simplify the square root.',
            steps: [`$a = ${aa}$, $b = ${bb}$, $c = ${cc}$.`, `Discriminant: $${paren(bb)}^2 - 4(${aa})(${cc}) = ${DD}$.`, `$\\sqrt{${DD}} = ${k === 1 ? `\\sqrt{${m}}` : `${k}\\sqrt{${m}}`}$.`, `$x = \\dfrac{${-bb} \\pm ${k === 1 ? '' : k}\\sqrt{${m}}}{${2 * aa}}$, which simplifies to $${ansTex.slice(4)}$.`] });
        })
    ] }
  ]
};

