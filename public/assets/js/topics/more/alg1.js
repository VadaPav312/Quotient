// Algebra 1: topics added for the full-year course.
import { topicMaker, numQ, fracQ, choiceQ, exprQ, tupleQ, setQ, fr, frp, num, poly, polyp, paren, reduce, gcd, sgn, mc, P, sq } from '../kit.js';

const T = topicMaker('alg1');

export default [
  T('integers', 'Integer Operations',
    'Adding a negative is subtracting: $a + (-b) = a - b$. Subtracting a negative is adding: $a - (-b) = a + b$. For $\\times$ and $\\div$: same signs give a positive, different signs give a negative.',
    (r, d) => {
      if (d === 1) {
        const a = r.i(-20, 20), b = r.nz(-20, 20), op = r.pick(['+', '-']);
        const v = op === '+' ? a + b : a - b;
        return numQ(r, { d, q: `Compute $${a} ${op} ${paren(b)}$.`, v, wrong: [op === '+' ? a - b : a + b, -v, Math.abs(a) + Math.abs(b)],
          hint: op === '-' ? 'Subtracting a number is adding its opposite.' : 'Combine using signs.',
          steps: [op === '-' ? `Rewrite: $${a} - ${paren(b)} = ${a} + ${paren(-b)}$.` : `Add: $${a} + ${paren(b)}$.`, `$= ${v}$.`] });
      }
      if (d === 2) {
        const a = r.nz(-12, 12), b = r.nz(-12, 12), div = r.bool();
        if (div) {
          const p = a * b;
          return numQ(r, { d, q: `Compute $${p} \\div ${paren(b)}$.`, v: a, wrong: [-a, p - b, a * 2],
            hint: 'Divide the absolute values, then decide the sign.', steps: [`$|${p}| \\div |${b}| = ${Math.abs(a)}$.`, `Signs: ${p < 0 === b < 0 ? 'same, so positive' : 'different, so negative'}. Answer: $${a}$.`] });
        }
        return numQ(r, { d, q: `Compute $${paren(a)} \\times ${paren(b)}$.`, v: a * b, wrong: [-a * b, a + b, a - b],
          hint: 'Multiply, then apply the sign rule.', steps: [`$|${a}| \\times |${b}| = ${Math.abs(a * b)}$.`, `Signs: ${a < 0 === b < 0 ? 'same, so positive' : 'different, so negative'}. Answer: $${a * b}$.`] });
      }
      const a = r.i(-15, 15), b = r.nz(-9, 9), c = r.nz(-9, 9), e = r.nz(-6, 6);
      const v = a - b * c + e;
      return numQ(r, { d, q: `Compute $${a} - ${paren(b)} \\cdot ${paren(c)} ${sgn(e).trim()}$.`, v, wrong: [(a - b) * c + e, a + b * c + e, a - b * c - e],
        hint: 'Multiply first, then add and subtract left to right.',
        steps: [`Multiply: $${paren(b)} \\cdot ${paren(c)} = ${b * c}$.`, `$${a} - ${paren(b * c)} = ${a - b * c}$.`, `$${a - b * c} ${sgn(e).trim()} = ${v}$.`] });
    }, 'Writing $-3 - (-5) = -8$. Subtracting a negative means adding: $-3 + 5 = 2$.'),

  T('fractions', 'Fraction Operations',
    'To add or subtract, rewrite over a common denominator. To multiply, multiply straight across. To divide, multiply by the reciprocal. Simplify at the end.',
    (r, d) => {
      const den = () => r.pick([2, 3, 4, 5, 6, 8, 10, 12]);
      const a = r.nz(-9, 9), b = den(), c = r.nz(1, 9), e = den();
      if (d === 1) {
        return fracQ(r, { d, q: `Compute $${fr(a, b)} + ${fr(c, e)}$.`, n: a * e + c * b, den: b * e, wrong: [[a + c, b + e], [a * c, b * e], [a * e - c * b, b * e]],
          hint: 'Use a common denominator.', steps: [`Common denominator $${b * e}$: $\\frac{${a * e}}{${b * e}} + \\frac{${c * b}}{${b * e}}$.`, `$= \\frac{${a * e + c * b}}{${b * e}} = ${fr(a * e + c * b, b * e)}$.`] });
      }
      if (d === 2) {
        const div = r.bool();
        if (div) return fracQ(r, { d, q: `Compute $${fr(a, b)} \\div ${fr(c, e)}$.`, n: a * e, den: b * c, wrong: [[a * c, b * e], [b * c, a * e], [a + c, b + e]],
          hint: 'Multiply by the reciprocal.', steps: [`$${fr(a, b)} \\cdot \\frac{${e}}{${c}}$.`, `$= \\frac{${a * e}}{${b * c}} = ${fr(a * e, b * c)}$.`] });
        return fracQ(r, { d, q: `Compute $${fr(a, b)} \\cdot ${fr(c, e)}$.`, n: a * c, den: b * e, wrong: [[a * e, b * c], [a + c, b + e], [a * e + c * b, b * e]],
          hint: 'Multiply numerators and denominators.', steps: [`$\\frac{${a} \\cdot ${c}}{${b} \\cdot ${e}} = \\frac{${a * c}}{${b * e}}$.`, `Simplify: $${fr(a * c, b * e)}$.`] });
      }
      const g = r.nz(1, 5), h = den();
      // a/b - (c/e)(g/h)
      const n = a * e * h - c * g * b, dd = b * e * h;
      return fracQ(r, { d, q: `Compute $${fr(a, b)} - ${fr(c, e)} \\cdot ${fr(g, h)}$.`, n, den: dd, wrong: [[(a * e - c * b) * g, b * e * h], [a * e * h + c * g * b, dd], [a - c * g, b - e * h || 1]],
        hint: 'Multiply before subtracting.', steps: [`Product: $${fr(c, e)} \\cdot ${fr(g, h)} = ${fr(c * g, e * h)}$.`, `Subtract over a common denominator: $${fr(a, b)} - ${fr(c * g, e * h)} = ${fr(n, dd)}$.`] });
    }, 'Adding tops and bottoms: $\\frac12 + \\frac13 \\ne \\frac25$. You need a common denominator first.'),

  T('one-step', 'One-Step Equations',
    'Undo the operation on $x$ with its inverse, doing the same thing to both sides: subtract to undo $+$, add to undo $-$, divide to undo $\\times$, multiply to undo $\\div$.',
    (r, d) => {
      const x = r.i(-15, 15), a = r.nz(-12, 12);
      if (d === 1) return numQ(r, { d, q: `Solve $x ${sgn(a).trim()} = ${x + a}$.`, v: x, wrong: [x + 2 * a, -x, x + a],
        hint: `Undo the ${a < 0 ? 'subtraction' : 'addition'}.`, steps: [`${a < 0 ? 'Add' : 'Subtract'} $${Math.abs(a)}$ on both sides.`, `$x = ${x}$.`] });
      if (d === 2) return numQ(r, { d, q: `Solve $${a}x = ${a * x}$.`, v: x, wrong: [a * x - a, -x, a * x * a],
        hint: 'Divide both sides by the coefficient.', steps: [`Divide both sides by $${a}$.`, `$x = \\frac{${a * x}}{${a}} = ${x}$.`] });
      const k = r.nz(-9, 9), y = r.nz(-12, 12);
      return numQ(r, { d, q: `Solve $\\dfrac{x}{${k}} = ${y}$.`, v: k * y, wrong: [y / k, -k * y, y + k],
        hint: 'Multiply both sides by the denominator.', steps: [`Multiply both sides by $${k}$.`, `$x = ${y} \\cdot ${paren(k)} = ${k * y}$.`] });
    }, 'Doing an operation to only one side. Whatever you do to the left, do to the right.'),

  T('literal', 'Literal Equations',
    'Solve for one variable in a formula exactly as you would solve a number equation: isolate it by undoing operations in reverse order. The answer is an expression, not a number.',
    (r, d) => {
      const sets = {
        1: [['A = lw', 'w', '\\dfrac{A}{l}', ['Al', 'A - l', '\\dfrac{l}{A}']], ['d = rt', 't', '\\dfrac{d}{r}', ['dr', 'd - r', '\\dfrac{r}{d}']], ['V = Bh', 'h', '\\dfrac{V}{B}', ['VB', 'V - B', '\\dfrac{B}{V}']], ['C = 2\\pi r', 'r', '\\dfrac{C}{2\\pi}', ['2\\pi C', 'C - 2\\pi', '\\dfrac{2C}{\\pi}']]],
        2: [['P = 2l + 2w', 'l', '\\dfrac{P - 2w}{2}', ['P - 2w', '\\dfrac{P}{2} - 2w', '\\dfrac{P + 2w}{2}']], ['y = mx + b', 'x', '\\dfrac{y - b}{m}', ['\\dfrac{y}{m} - b', 'my - b', '\\dfrac{y + b}{m}']], ['A = \\tfrac12 bh', 'h', '\\dfrac{2A}{b}', ['\\dfrac{A}{2b}', '2Ab', '\\dfrac{b}{2A}']], ['F = \\tfrac95 C + 32', 'C', '\\dfrac59(F - 32)', ['\\dfrac95(F - 32)', '\\dfrac59 F - 32', 'F - 32']]],
        3: [['ax + by = c', 'y', '\\dfrac{c - ax}{b}', ['c - ax - b', '\\dfrac{c + ax}{b}', '\\dfrac{c}{b} - ax']], ['A = P(1 + rt)', 'r', '\\dfrac{A - P}{Pt}', ['\\dfrac{A}{Pt} - 1', '\\dfrac{A - P}{t}', 'A - P - t']], ['S = \\dfrac{n}{2}(a + l)', 'a', '\\dfrac{2S}{n} - l', ['\\dfrac{S}{2n} - l', '2Sn - l', '\\dfrac{2S - l}{n}']], ['V = \\tfrac13 \\pi r^2 h', 'h', '\\dfrac{3V}{\\pi r^2}', ['\\dfrac{V}{3\\pi r^2}', '3V\\pi r^2', '\\dfrac{\\pi r^2}{3V}']]]
      };
      const [eq, v, a, wrong] = r.pick(sets[d]);
      return choiceQ(r, { d, q: `Solve $${eq}$ for $${v}$.`, a: `${v} = ${a}`, wrong: wrong.map((w) => `${v} = ${w}`),
        hint: `Isolate $${v}$ by undoing what's done to it.`, steps: [`Start from $${eq}$.`, `Undo the operations around $${v}$ in reverse order.`, `$${v} = ${a}$.`] });
    }, 'Undoing in the wrong order: in $P = 2l + 2w$, subtract $2w$ first, then divide by $2$.'),

  T('proportions', 'Ratios & Proportions',
    'A proportion $\\frac ab = \\frac cd$ is solved by cross-multiplying: $ad = bc$. Then solve the resulting linear equation.',
    (r, d) => {
      if (d === 1) {
        const k = r.i(2, 6), b = r.i(2, 9), c = r.i(2, 9);
        return numQ(r, { d, q: `Solve $\\dfrac{${b}}{${c}} = \\dfrac{x}{${c * k}}$.`, v: b * k, wrong: [c * k / b, b + c * k - c, b * c * k], hint: 'Cross-multiply.',
          steps: [`Cross-multiply: $${c}x = ${b} \\cdot ${c * k}$.`, `$x = \\frac{${b * c * k}}{${c}} = ${b * k}$.`] });
      }
      if (d === 2) {
        const x = r.i(-8, 12), a = r.nz(-6, 6), b = r.i(2, 6), c = r.i(2, 6);
        // (x + a)/b = (x + a)c/(b c)  → choose RHS = m/n with m = (x+a)*c, n = b*c
        const m = (x + a) * c, n = b * c;
        return numQ(r, { d, q: `Solve $\\dfrac{x ${sgn(a).trim()}}{${b}} = \\dfrac{${m}}{${n}}$.`, v: x, wrong: [x + 2 * a, m / n - a, x - 1], hint: 'Cross-multiply, then solve.',
          steps: [`Cross-multiply: $${n}(x ${sgn(a).trim()}) = ${b * m}$.`, `$x ${sgn(a).trim()} = ${b * m / n}$.`, `$x = ${x}$.`] });
      }
      const x = r.i(-6, 10), b = r.nz(-5, 5), c = r.i(2, 5);
      if (x + b === 0) return null;
      const a = c * (x + b), dd = 1;
      // a/(x+b) = c/1  → x = a/c - b
      return numQ(r, { d, q: `Solve $\\dfrac{${a}}{x ${sgn(b).trim()}} = ${c}$.`, v: x, wrong: [a / c + b, a * c - b, x + 1], hint: 'Multiply both sides by the denominator.',
        steps: [`$${a} = ${c}(x ${sgn(b).trim()})$.`, `$x ${sgn(b).trim()} = ${a / c}$.`, `$x = ${x}$ (check: denominator $\\ne 0$).`] });
    }, 'Multiplying straight across instead of cross-multiplying.'),

  T('compound', 'Compound Inequalities',
    '"And" inequalities ($a < x < b$) describe the overlap; solve all three parts at once. "Or" inequalities describe either piece. Dividing by a negative flips every inequality sign.',
    (r, d) => {
      const lo = r.i(-8, 2), hi = lo + r.i(3, 10), m = d === 3 ? -r.i(2, 4) : r.i(2, 5), c = r.i(-9, 9);
      // lo < x < hi  → m*lo + c ? m x + c ? m*hi + c
      const A = m * lo + c, B = m * hi + c;
      if (m > 0) {
        const a = `${lo} < x < ${hi}`;
        return choiceQ(r, { d, q: `Solve $${A} < ${m}x ${sgn(c).trim()} < ${B}$.`, a, wrong: [`${lo} > x > ${hi}`, `${A - c} < x < ${B - c}`, `${lo + 1} < x < ${hi + 1}`, `x < ${lo} \\text{ or } x > ${hi}`],
          hint: 'Do the same thing to all three parts.', steps: [`Subtract $${c}$ from all parts: $${A - c} < ${m}x < ${B - c}$.`, `Divide by $${m}$: $${a}$.`] });
      }
      const a = `${lo} < x < ${hi}`;
      return choiceQ(r, { d, q: `Solve $${B} < ${m}x ${sgn(c).trim()} < ${A}$.`, a, wrong: [`${hi} < x < ${lo}`, `${-hi} < x < ${-lo}`, `x < ${lo} \\text{ or } x > ${hi}`, `${lo - 1} < x < ${hi - 1}`],
        hint: 'Dividing by a negative flips the signs.', steps: [`Subtract $${c}$: $${B - c} < ${m}x < ${A - c}$.`, `Divide by $${m}$ and flip: $${hi} > x > ${lo}$.`, `Rewrite: $${a}$.`] });
    }, 'Forgetting to flip both signs when dividing all parts by a negative.'),

  T('abs-ineq', 'Absolute Value Inequalities',
    '$|x - a| < b$ means $x$ is within $b$ of $a$: $a - b < x < a + b$. $|x - a| > b$ means farther than $b$: $x < a - b$ or $x > a + b$.',
    (r, d) => {
      const a = r.i(-6, 6), b = r.i(1, 8), k = d === 3 ? r.i(2, 4) : 1, less = d === 1 ? true : r.bool();
      const inner = k === 1 ? `x ${sgn(-a).trim()}` : `${k}x ${sgn(-k * a).trim()}`;
      const B = k * b;
      const sym = less ? '<' : '\\ge';
      const ans = less ? `${a - b} < x < ${a + b}` : `x \\le ${a - b} \\text{ or } x \\ge ${a + b}`;
      const wrong = less ? [`x < ${a - b} \\text{ or } x > ${a + b}`, `${-a - b} < x < ${-a + b}`, `${a - B} < x < ${a + B}`, `${a} < x < ${a + b}`, `${a - b + 1} < x < ${a + b + 1}`, `${a - b - 1} < x < ${a + b - 1}`]
        : [`${a - b} \\le x \\le ${a + b}`, `x \\le ${-a - b} \\text{ or } x \\ge ${-a + b}`, `x \\le ${a - B} \\text{ or } x \\ge ${a + B}`, `x \\ge ${a + b}`, `x \\le ${a - b + 1} \\text{ or } x \\ge ${a + b + 1}`, `x \\le ${a - b - 1} \\text{ or } x \\ge ${a + b - 1}`];
      return choiceQ(r, { d, q: `Solve $|${inner}| ${sym} ${B}$.`, a: ans, wrong: wrong.filter((w) => w !== ans),
        hint: less ? '"Less than" gives one interval between two values.' : '"Greater than" splits into two pieces.',
        steps: [k > 1 ? `Divide by $${k}$: $|x ${sgn(-a).trim()}| ${sym} ${b}$.` : `Distance from $x$ to $${a}$ is ${less ? 'less than' : 'at least'} $${b}$.`, less ? `$-${b} < x ${sgn(-a).trim()} < ${b}$.` : `$x ${sgn(-a).trim()} \\le -${b}$ or $x ${sgn(-a).trim()} \\ge ${b}$.`, `$${ans}$.`] });
    }, 'Writing $|x| > 3$ as $-3 < x < 3$. "Greater than" gives two separate pieces.'),

  T('ineq-word', 'Inequality Word Problems',
    'Translate "at most" as $\\le$ and "at least" as $\\ge$. Solve the inequality, then interpret: if you need a whole number of items, round in the direction that keeps the condition true.',
    (r, d) => {
      const budget = r.i(40, 200), fee = r.i(5, 25), each = r.pick([3, 4, 6, 7, 8, 9, 12]);
      if (d < 3) {
        const max = Math.floor((budget - fee) / each);
        return numQ(r, { d, q: `A gym charges a sign-up fee of ${fee} dollars plus ${each} dollars per class. You have ${budget} dollars. What is the greatest number of classes you can take?`, v: max,
          wrong: [Math.ceil((budget - fee) / each) === max ? max + 1 : Math.ceil((budget - fee) / each), Math.floor(budget / each), max - 1], hint: 'Write $fee + each \\cdot x \\le budget$.',
          steps: [`$${fee} + ${each}x \\le ${budget}$.`, `$${each}x \\le ${budget - fee}$, so $x \\le ${num((budget - fee) / each, 2)}$.`, `Whole classes only: $${max}$.`] });
      }
      const goal = r.i(300, 900), have = r.i(20, 150), per = r.pick([15, 20, 25, 30, 35, 40]);
      const weeks = Math.ceil((goal - have) / per);
      return numQ(r, { d, q: `You have ${have} dollars saved and add ${per} dollars each week. What is the fewest number of weeks until you have at least ${goal} dollars?`, v: weeks,
        wrong: [Math.floor((goal - have) / per) === weeks ? weeks - 1 : Math.floor((goal - have) / per), Math.ceil(goal / per), weeks + 1], hint: 'Solve $have + per \\cdot w \\ge goal$ and round up.',
        steps: [`$${have} + ${per}w \\ge ${goal}$.`, `$w \\ge ${num((goal - have) / per, 2)}$.`, `Round up: $${weeks}$ weeks.`] });
    }, 'Rounding the wrong way. "At most" rounds down; "at least" rounds up.'),

  T('relations', 'Relations & Functions',
    'A relation is a function when every input has exactly one output. In a list of ordered pairs, no $x$-value may repeat with a different $y$-value. On a graph, use the vertical line test.',
    (r, d) => {
      const n = d === 1 ? 3 : 4;
      const mk = (fn) => { const xs = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, n); return xs.map((x) => [x, fn(x)]); };
      const good = mk(() => r.i(-5, 5));
      const bad = () => { const p = mk(() => r.i(-5, 5)); p[p.length - 1] = [p[0][0], p[0][1] + r.nz(1, 4)]; return p; };
      const show = (ps) => `\\{${ps.map(([x, y]) => `(${x}, ${y})`).join(',\\ ')}\\}`;
      const a = show(good);
      const wrong = [show(bad()), show(bad()), show(bad()), show(bad())];
      return choiceQ(r, { d, q: 'Which relation is a function?', a, wrong, hint: 'Look for an $x$-value that repeats.',
        steps: ['A function cannot send one input to two outputs.', `In $${a}$ every $x$ appears once.`, 'Each other choice repeats an $x$-value with different $y$-values.'] });
    }, 'Thinking a repeated $y$-value breaks the rule. Repeated outputs are fine; repeated inputs are not.'),

  T('domain-range', 'Domain & Range',
    'The domain is the set of inputs ($x$-values); the range is the set of outputs ($y$-values). For $f(x) = \\sqrt{x - a}$ the domain is $x \\ge a$; for $\\frac{1}{x - a}$ it is $x \\ne a$.',
    (r, d) => {
      if (d === 1) {
        const xs = r.shuffle([-4, -2, -1, 0, 1, 3, 5]).slice(0, 4).sort((a, b) => a - b), ys = xs.map(() => r.i(-6, 6));
        const pairs = r.shuffle(xs.map((x, i) => [x, ys[i]]));
        const set = (v) => `\\{${[...new Set(v)].sort((a, b) => a - b).join(', ')}\\}`;
        const askRange = r.bool();
        const a = askRange ? set(ys) : set(xs);
        return choiceQ(r, { d, q: `What is the ${askRange ? 'range' : 'domain'} of $\\{${pairs.map(([x, y]) => `(${x}, ${y})`).join(',\\ ')}\\}$?`, a,
          wrong: [askRange ? set(xs) : set(ys), set([...xs, ...ys]), set((askRange ? ys : xs).map((v) => -v))], extra: (j) => set((askRange ? ys : xs).map((v) => v + j)),
          hint: askRange ? 'Collect the y-values.' : 'Collect the x-values.', steps: [`The ${askRange ? 'range' : 'domain'} is every ${askRange ? 'output' : 'input'} that appears.`, `$${a}$.`] });
      }
      const a = r.nz(-7, 7);
      if (d === 2) return choiceQ(r, { d, q: `What is the domain of $f(x) = \\sqrt{x ${sgn(-a).trim()}}$?`, a: `x \\ge ${a}`, wrong: [`x \\ge ${-a}`, `x > ${a}`, `x \\le ${a}`, '\\text{all real numbers}'],
        hint: 'The expression under a square root cannot be negative.', steps: [`Need $x ${sgn(-a).trim()} \\ge 0$.`, `So $x \\ge ${a}$.`] });
      return choiceQ(r, { d, q: `What is the domain of $f(x) = \\dfrac{3}{x ${sgn(-a).trim()}}$?`, a: `x \\ne ${a}`, wrong: [`x \\ne ${-a}`, `x > ${a}`, '\\text{all real numbers}', `x \\ne 3`],
        hint: 'The denominator cannot be zero.', steps: [`$x ${sgn(-a).trim()} = 0$ when $x = ${a}$.`, `Domain: all reals except $${a}$, written $x \\ne ${a}$.`] });
    }, 'Mixing up domain and range. Domain is about inputs, the $x$-values.'),

  T('rate-change', 'Average Rate of Change',
    'The average rate of change of $f$ from $x = a$ to $x = b$ is $\\dfrac{f(b) - f(a)}{b - a}$: the slope of the line through those two points.',
    (r, d) => {
      const A = d === 1 ? 0 : r.nz(-3, 3), B = r.i(-6, 6), C = r.i(-9, 9);
      const f = (x) => A * x * x + B * x + C;
      const p = r.i(-4, 2), q = p + r.i(1, 5);
      const v = (f(q) - f(p)) / (q - p);
      return numQ(r, { d, q: `Find the average rate of change of $f(x) = ${poly([A, B, C])}$ from $x = ${p}$ to $x = ${q}$.`, v, wrong: [f(q) - f(p), (q - p) / ((f(q) - f(p)) || 1), (f(q) + f(p)) / (q - p)],
        hint: 'Compute f at both ends, then rise over run.', steps: [`$f(${q}) = ${f(q)}$, $f(${p}) = ${f(p)}$.`, `$\\dfrac{${f(q)} - ${paren(f(p))}}{${q} - ${paren(p)}} = \\dfrac{${f(q) - f(p)}}{${q - p}} = ${num(v)}$.`] });
    }, 'Forgetting to divide by $b - a$. The change in $f$ alone is not a rate.'),

  T('arith-seq', 'Arithmetic Sequences',
    'An arithmetic sequence adds the same common difference $d$ each time. Its $n$th term is $a_n = a_1 + (n - 1)d$.',
    (r, d) => {
      const a1 = r.i(-10, 15), k = r.nz(-6, 8);
      if (d === 1) {
        const n = r.i(6, 20), v = a1 + (n - 1) * k;
        return numQ(r, { d, q: `The sequence ${[0, 1, 2, 3].map((i) => `$${a1 + i * k}$`).join(', ')}, … continues. Find $a_{${n}}$.`, v, wrong: [a1 + n * k, n * k, v - a1], hint: 'Use a_n = a_1 + (n − 1)d.',
          steps: [`$a_1 = ${a1}$, $d = ${k}$.`, `$a_{${n}} = ${a1} + ${n - 1} \\cdot ${paren(k)} = ${v}$.`] });
      }
      if (d === 2) {
        const m = r.i(3, 6), n = m + r.i(3, 8), am = a1 + (m - 1) * k, an = a1 + (n - 1) * k;
        return numQ(r, { d, q: `In an arithmetic sequence, $a_{${m}} = ${am}$ and $a_{${n}} = ${an}$. Find the common difference.`, v: k, wrong: [(an - am) / (n - m + 1), an - am, -k], hint: 'Divide the change in terms by the change in position.',
          steps: [`$d = \\dfrac{${an} - ${paren(am)}}{${n} - ${m}} = \\dfrac{${an - am}}{${n - m}} = ${k}$.`] });
      }
      const n = r.i(10, 40), target = a1 + (n - 1) * k;
      return numQ(r, { d, q: `For $a_n = ${a1} + (n - 1)(${k})$, which term equals $${target}$? Find $n$.`, v: n, wrong: [n - 1, n + 1, (target - a1) / k], hint: 'Set a_n equal to the value and solve for n.',
        steps: [`$${a1} + (n - 1)(${k}) = ${target}$.`, `$n - 1 = ${(target - a1) / k}$.`, `$n = ${n}$.`] });
    }, 'Using $a_1 + nd$. The first term already counts as one step, so it is $(n - 1)d$.'),

  T('intercepts', 'Intercepts & Standard Form',
    'In $Ax + By = C$, find the $x$-intercept by setting $y = 0$, and the $y$-intercept by setting $x = 0$. The two intercepts are a quick way to graph the line.',
    (r, d) => {
      const A = r.nz(-6, 6), B = r.nz(-6, 6), k = r.nz(-4, 4), C = A * B * k;
      const askX = d === 1 ? true : d === 2 ? false : r.bool();
      const v = askX ? C / A : C / B;
      return numQ(r, { d, q: `Find the ${askX ? 'x' : 'y'}-intercept of $${poly([A, 0])} ${B < 0 ? '-' : '+'} ${Math.abs(B) === 1 ? '' : Math.abs(B)}y = ${C}$.`, v, wrong: [askX ? C / B : C / A, -v, C], hint: `Set ${askX ? 'y' : 'x'} = 0.`,
        steps: [`Set $${askX ? 'y' : 'x'} = 0$: $${askX ? `${A}x` : `${B}y`} = ${C}$.`, `$${askX ? 'x' : 'y'} = ${num(v)}$.`] });
    }, 'Setting the wrong variable to zero. For the $x$-intercept, set $y = 0$.'),

  T('point-slope', 'Point-Slope Form',
    'A line with slope $m$ through $(x_1, y_1)$ is $y - y_1 = m(x - x_1)$. Distribute and add $y_1$ to get slope-intercept form $y = mx + b$.',
    (r, d) => {
      const m = r.nz(-5, 5), x1 = r.i(-6, 6), y1 = r.i(-8, 8), b = y1 - m * x1;
      if (d === 1) return numQ(r, { d, q: `A line has slope $${m}$ and passes through $(${x1}, ${y1})$. Find its $y$-intercept $b$.`, v: b, wrong: [y1 + m * x1, y1 - x1, m * x1], hint: 'Substitute the point into y = mx + b.',
        steps: [`$${y1} = ${m}(${x1}) + b$.`, `$b = ${y1} - ${paren(m * x1)} = ${b}$.`] });
      const x2 = x1 + r.nz(-4, 4), y2 = y1 + m * (x2 - x1);
      if (d === 2) return numQ(r, { d, q: `Find the $y$-intercept of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`, v: b, wrong: [y1 + m * x1, m, y2 - m * x1], hint: 'Find the slope first.',
        steps: [`$m = \\dfrac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = ${m}$.`, `$b = ${y1} - ${m}(${x1}) = ${b}$.`] });
      const t = r.i(-8, 8);
      return numQ(r, { d, q: `The line $y ${sgn(-y1).trim()} = ${m}(x ${sgn(-x1).trim()})$ passes through $(${t}, k)$. Find $k$.`, v: m * (t - x1) + y1, wrong: [m * (t - x1) - y1, m * (t + x1) + y1, m * t], hint: 'Substitute x and solve for y.',
        steps: [`$k ${sgn(-y1).trim()} = ${m}(${t} ${sgn(-x1).trim()}) = ${m * (t - x1)}$.`, `$k = ${m * (t - x1) + y1}$.`] });
    }, 'Sign errors: through $(3, -2)$ the form is $y + 2 = m(x - 3)$.'),

  T('parallel-perp', 'Parallel & Perpendicular Lines',
    'Parallel lines have equal slopes. Perpendicular lines have slopes that are negative reciprocals: $m_1 m_2 = -1$, so $m_2 = -\\frac{1}{m_1}$.',
    (r, d) => {
      const p = r.nz(-6, 6), q = r.pick([1, 2, 3, 4]), b0 = r.i(-9, 9);
      const mTex = fr(p, q);
      if (d === 1) return fracQ(r, { d, q: `What is the slope of a line perpendicular to $y = ${mTex}x ${sgn(b0).trim()}$?`, n: -q, den: p, wrong: [[q, p], [p, q], [-p, q]], hint: 'Flip and change the sign.',
        steps: [`Original slope: $${mTex}$.`, `Negative reciprocal: $${fr(-q, p)}$.`] });
      const x1 = r.i(-6, 6) * (d === 2 ? 1 : p), y1 = r.i(-8, 8);
      if (d === 2) {
        // parallel: slope p/q through (x1*q, y1): choose x1 multiple of q
        const X = r.i(-3, 3) * q, b = y1 - (p * X) / q;
        return numQ(r, { d, q: `A line parallel to $y = ${mTex}x ${sgn(b0).trim()}$ passes through $(${X}, ${y1})$. Find its $y$-intercept.`, v: b, wrong: [y1 + (p * X) / q, b0, y1], hint: 'Same slope; substitute the point.',
          steps: [`Slope $${mTex}$.`, `$${y1} = ${mTex}(${X}) + b$, so $b = ${num(b)}$.`] });
      }
      // perpendicular through (X, y1) with slope -q/p: choose X multiple of p
      const X = r.i(-3, 3) * p, b = y1 + (q * X) / p;
      return numQ(r, { d, q: `A line perpendicular to $y = ${mTex}x ${sgn(b0).trim()}$ passes through $(${X}, ${y1})$. Find its $y$-intercept.`, v: b, wrong: [y1 - (q * X) / p, y1 - (p * X) / q, b0], hint: 'Use the negative reciprocal slope.',
        steps: [`Perpendicular slope: $${fr(-q, p)}$.`, `$${y1} = ${fr(-q, p)}(${X}) + b$, so $b = ${num(b)}$.`] });
    }, 'Only flipping, or only changing the sign. Perpendicular needs both.'),

  T('direct-var', 'Direct & Inverse Variation',
    'Direct variation: $y = kx$ (doubling $x$ doubles $y$). Inverse variation: $y = \\frac{k}{x}$ (doubling $x$ halves $y$). Find $k$ from one pair, then use it.',
    (r, d) => {
      const k = r.nz(-6, 9), x1 = r.nz(-6, 6), x2 = r.nz(-9, 9);
      if (d < 3) {
        const y1 = k * x1, v = k * x2;
        return numQ(r, { d, q: `$y$ varies directly with $x$, and $y = ${y1}$ when $x = ${x1}$. Find $y$ when $x = ${x2}$.`, v, wrong: [y1 * x1 / x2, y1 + x2 - x1, x2 / k], hint: 'Find k = y/x first.',
          steps: [`$k = \\frac{${y1}}{${x1}} = ${k}$.`, `$y = ${k} \\cdot ${paren(x2)} = ${v}$.`] });
      }
      const K = r.pick([12, 24, 36, 48, 60]) * r.pick([1, -1]), xa = r.pick([2, 3, 4, 6]), xb = r.pick([2, 3, 4, 6, 12].filter((v) => v !== xa));
      return numQ(r, { d, q: `$y$ varies inversely with $x$, and $y = ${K / xa}$ when $x = ${xa}$. Find $y$ when $x = ${xb}$.`, v: K / xb, wrong: [(K / xa) * xb / xa, K * xb, (K / xa / xa) * xb], hint: 'For inverse variation k = xy.',
        steps: [`$k = xy = ${xa} \\cdot ${paren(K / xa)} = ${K}$.`, `$y = \\frac{${K}}{${xb}} = ${num(K / xb)}$.`] });
    }, 'Using $y = kx$ for an inverse variation problem. Inverse means $xy = k$.'),

  T('lin-model', 'Linear Models',
    'A linear model has a starting value (the $y$-intercept) and a constant rate (the slope): total $= \\text{start} + \\text{rate} \\times \\text{time}$. Set two models equal to find when they match.',
    (r, d) => {
      const start = r.i(20, 120), rate = r.i(5, 40), n = r.i(3, 18);
      if (d === 1) return numQ(r, { d, q: `A phone plan costs ${start} dollars up front plus ${rate} dollars per month. What is the total cost after $${n}$ months?`, v: start + rate * n, wrong: [(start + rate) * n, rate * n, start * n + rate], hint: 'Start + rate × months.',
        steps: [`$C = ${start} + ${rate}m$.`, `$C(${n}) = ${start} + ${rate * n} = ${start + rate * n}$.`] });
      if (d === 2) return numQ(r, { d, q: `A tank holds $${start + rate * n}$ liters and drains at $${rate}$ liters per minute. After how many minutes does it hold $${start}$ liters?`, v: n, wrong: [n + 1, start / rate, (start + rate * n) / rate], hint: 'Write V = initial − rate·t.',
        steps: [`$${start + rate * n} - ${rate}t = ${start}$.`, `$${rate}t = ${rate * n}$, so $t = ${n}$.`] });
      const r2 = rate + r.i(3, 15), s2 = start - (r2 - rate) * n;
      if (s2 < 0) return null;
      return numQ(r, { d, q: `Plan A: ${start} dollars plus ${rate} dollars/month. Plan B: ${s2} dollars plus ${r2} dollars/month. After how many months do they cost the same?`, v: n, wrong: [n + 1, n - 1, (start + s2) / (rate + r2)], hint: 'Set the two models equal.',
        steps: [`$${start} + ${rate}m = ${s2} + ${r2}m$.`, `$${start - s2} = ${r2 - rate}m$.`, `$m = ${n}$.`] });
    }, 'Mixing up the starting value and the rate when writing the model.'),

  T('center', 'Mean, Median & Mode',
    'Mean: add all values and divide by how many. Median: the middle value after sorting (average the two middle values for an even count). Mode: the most frequent value.',
    (r, d) => {
      const n = d === 1 ? 5 : d === 2 ? 6 : 7;
      const vals = Array.from({ length: n - 1 }, () => r.i(1, 30));
      const target = Math.round(vals.reduce((a, b) => a + b, 0) / (n - 1));
      const last = target * n - vals.reduce((a, b) => a + b, 0);
      if (last < 0 || last > 60) return null;
      vals.push(last);
      const sorted = [...vals].sort((a, b) => a - b);
      const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      const ask = d === 1 ? 'mean' : d === 2 ? 'median' : r.pick(['mean', 'median']);
      const list = r.shuffle(vals).join(', ');
      if (ask === 'mean') return numQ(r, { d, q: `Find the mean of: $${list}$.`, v: target, wrong: [med, vals.reduce((a, b) => a + b, 0) / (n - 1), target + 1], hint: 'Add them up and divide by the count.',
        steps: [`Sum $= ${vals.reduce((a, b) => a + b, 0)}$.`, `Mean $= \\frac{${target * n}}{${n}} = ${target}$.`] });
      return numQ(r, { d, q: `Find the median of: $${list}$.`, v: med, wrong: [target, sorted[Math.floor(n / 2)] === med ? sorted[Math.floor(n / 2) - 1] : sorted[Math.floor(n / 2)], vals[Math.floor(n / 2)]], hint: 'Sort first, then take the middle.',
        steps: [`Sorted: $${sorted.join(', ')}$.`, n % 2 ? `Middle value: $${med}$.` : `Average the middle two: $\\frac{${sorted[n / 2 - 1]} + ${sorted[n / 2]}}{2} = ${num(med)}$.`] });
    }, 'Taking the middle of the unsorted list. Always sort before finding the median.'),

  T('spread', 'Range & Interquartile Range',
    'Range $=$ max $-$ min. The interquartile range is $\\text{IQR} = Q_3 - Q_1$, where $Q_1$ and $Q_3$ are the medians of the lower and upper halves. IQR measures the spread of the middle $50\\%$ and resists outliers.',
    (r, d) => {
      const n = 8, vals = Array.from({ length: n }, () => r.i(2, 60));
      const s = [...vals].sort((a, b) => a - b);
      const range = s[n - 1] - s[0];
      const q1 = (s[1] + s[2]) / 2, q3 = (s[5] + s[6]) / 2;
      const list = r.shuffle(vals).join(', ');
      if (d === 1) return numQ(r, { d, q: `Find the range of: $${list}$.`, v: range, wrong: [q3 - q1, s[n - 1], (s[0] + s[n - 1]) / 2], hint: 'Largest minus smallest.',
        steps: [`Max $${s[n - 1]}$, min $${s[0]}$.`, `Range $= ${range}$.`] });
      return numQ(r, { d, q: `Find the interquartile range of: $${list}$.`, v: q3 - q1, wrong: [range, s[6] - s[1], q3], hint: 'Split the sorted list into halves of 4.',
        steps: [`Sorted: $${s.join(', ')}$.`, `$Q_1 = \\frac{${s[1]} + ${s[2]}}{2} = ${num(q1)}$, $Q_3 = \\frac{${s[5]} + ${s[6]}}{2} = ${num(q3)}$.`, `IQR $= ${num(q3 - q1)}$.`] });
    }, 'Forgetting to sort before splitting into halves.'),

  T('elimination', 'Systems by Elimination',
    'Multiply one or both equations so a variable has opposite coefficients, then add the equations to eliminate it. Solve for the remaining variable and substitute back.',
    (r, d) => {
      const x = r.i(-6, 6), y = r.i(-6, 6);
      if (x === y || x === -y) return null;
      let a1 = r.nz(-5, 5), b1 = r.nz(-5, 5), a2 = r.nz(-5, 5), b2 = d === 1 ? -b1 : r.nz(-5, 5);
      if (a1 * b2 - a2 * b1 === 0) return null;
      const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
      const L = (a, b, c) => `${poly([a, 0]).replace(/x$/, 'x')} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y = ${c}`;
      return tupleQ(r, { d, q: `Solve the system: $\\begin{cases} ${L(a1, b1, c1)} \\\\ ${L(a2, b2, c2)} \\end{cases}$`, v: [x, y], wrong: [[y, x], [-x, y], [x, -y]],
        hint: d === 1 ? 'Add the equations: y cancels.' : 'Scale the equations so one variable cancels.',
        steps: [d === 1 ? `Add: $${a1 + a2}x = ${c1 + c2}$, so $x = ${x}$.` : `Eliminate $y$: multiply by $${b2}$ and $${b1}$, subtract: $${a1 * b2 - a2 * b1}x = ${c1 * b2 - c2 * b1}$, so $x = ${x}$.`, `Substitute: $y = ${y}$.`, `Solution $(${x}, ${y})$.`] });
    }, 'Adding when the coefficients have the same sign. Make them opposites first.'),

  T('sys-word', 'Systems Word Problems',
    'Name two unknowns, write one equation for each fact (often a "how many" total and a "how much" total), then solve the system.',
    (r, d) => {
      const pa = r.pick([8, 10, 12, 15]), pc = r.pick([4, 5, 6, 7]), A = r.i(10, 80), C = r.i(10, 80);
      if (d < 3) return numQ(r, { d, q: `A theater sold $${A + C}$ tickets for ${pa * A + pc * C} dollars. Adult tickets cost ${pa} dollars and child tickets ${pc} dollars. How many adult tickets were sold?`, v: A, wrong: [C, (pa * A + pc * C) / pa, A + 5], hint: 'a + c = total; pa·a + pc·c = revenue.',
        steps: [`$a + c = ${A + C}$ and $${pa}a + ${pc}c = ${pa * A + pc * C}$.`, `Substitute $c = ${A + C} - a$: $${pa - pc}a = ${pa * A + pc * C - pc * (A + C)}$.`, `$a = ${A}$.`] });
      const sp = r.i(2, 6) * 50, w = r.i(1, 4) * 10;
      // boat: downstream speed (b + w) t1 = D, upstream (b - w) t2 = D; give speeds
      return numQ(r, { d, q: `A plane flies with the wind at $${sp + w}$ mph and against it at $${sp - w}$ mph. What is the wind speed?`, v: w, wrong: [sp, 2 * w, (sp + w) / 2], hint: 'p + w and p − w are given.',
        steps: [`$p + w = ${sp + w}$ and $p - w = ${sp - w}$.`, `Subtract: $2w = ${2 * w}$.`, `$w = ${w}$ mph.`] });
    }, 'Using one equation with two unknowns. Each fact gives its own equation.'),

  T('sys-ineq', 'Systems of Inequalities',
    'A point solves a system of inequalities when it satisfies every inequality. Graphically, the solution set is where all the shaded regions overlap. Solid boundaries include the line ($\\le, \\ge$); dashed ones don\'t.',
    (r, d) => {
      const m1 = r.nz(-3, 3), b1 = r.i(-4, 4), m2 = r.nz(-3, 3), b2 = r.i(-4, 4);
      const s1 = r.bool(), s2 = r.bool();
      const ok = ([x, y]) => (s1 ? y > m1 * x + b1 : y <= m1 * x + b1) && (s2 ? y >= m2 * x + b2 : y < m2 * x + b2);
      const pts = [];
      for (let k = 0; k < 400 && pts.length < 60; k++) pts.push([r.i(-6, 6), r.i(-8, 8)]);
      const good = pts.filter(ok), bad = pts.filter((p) => !ok(p));
      if (!good.length || bad.length < 3) return null;
      const g = r.pick(good), show = ([x, y]) => `(${x}, ${y})`;
      const wrongs = r.shuffle(bad).map(show).filter((w) => w !== show(g));
      return choiceQ(r, { d, q: `Which point is a solution of $\\begin{cases} y ${s1 ? '>' : '\\le'} ${poly([m1, b1])} \\\\ y ${s2 ? '\\ge' : '<'} ${poly([m2, b2])} \\end{cases}$?`, a: show(g), wrong: wrongs,
        hint: 'Test each point in both inequalities.', steps: [`Test $${show(g)}$: first gives $${g[1]} ${s1 ? '>' : '\\le'} ${m1 * g[0] + b1}$ ✓.`, `Second gives $${g[1]} ${s2 ? '\\ge' : '<'} ${m2 * g[0] + b2}$ ✓.`, 'The other points fail at least one inequality.'] });
    }, 'Checking only one inequality. A solution must satisfy all of them.'),

  T('neg-exp', 'Zero & Negative Exponents',
    '$a^0 = 1$ for $a \\ne 0$, and $a^{-n} = \\dfrac{1}{a^n}$. A negative exponent moves a factor across the fraction bar; it does not make the number negative.',
    (r, d) => {
      const a = r.pick([2, 3, 4, 5, 10]), n = r.i(1, 3);
      if (d === 1) return fracQ(r, { d, q: `Evaluate $${a}^{-${n}}$.`, n: 1, den: a ** n, wrong: [[-(a ** n), 1], [-a * n, 1], [1, a * n]], hint: 'Negative exponent: take the reciprocal.',
        steps: [`$${a}^{-${n}} = \\dfrac{1}{${a}^{${n}}} = ${fr(1, a ** n)}$.`] });
      if (d === 2) {
        const p = r.i(-5, -1), q = r.i(2, 7), e = p + q, b = r.pick([2, 3]);
        return fracQ(r, { d, q: `Evaluate $${b}^{${p}} \\cdot ${b}^{${q}}$.`, n: e >= 0 ? b ** e : 1, den: e >= 0 ? 1 : b ** -e, wrong: [[b ** (p * q < 0 ? 1 : p * q), 1], [b ** q, 1], [1, b ** q]], hint: 'Add the exponents.',
          steps: [`$${b}^{${p} + ${q}} = ${b}^{${e}}$.`, `$= ${e >= 0 ? b ** e : fr(1, b ** -e)}$.`] });
      }
      const p = r.i(2, 5), q = r.pick([3, 5, 7].filter((v) => gcd(v, p) === 1)), m = r.i(1, 3);
      return fracQ(r, { d, q: `Evaluate $\\left(\\dfrac{${p}}{${q}}\\right)^{-${m}}$.`, n: q ** m, den: p ** m, wrong: [[p ** m, q ** m], [-(p ** m), q ** m], [q * m, p * m]], hint: 'Flip the fraction, then raise to the positive power.',
        steps: [`$\\left(\\dfrac{${q}}{${p}}\\right)^{${m}} = ${fr(q ** m, p ** m)}$.`] });
    }, 'Thinking $2^{-3} = -8$. A negative exponent means reciprocal: $\\frac18$.'),

  T('sci-note', 'Scientific Notation',
    'A number in scientific notation is $a \\times 10^n$ with $1 \\le a < 10$. To multiply, multiply the $a$ parts and add the exponents, then adjust so $a$ is between $1$ and $10$.',
    (r, d) => {
      const sci = (m, e) => `${num(m)} \\times 10^{${e}}`;
      if (d === 1) {
        const m = r.i(11, 99) / 10, e = r.i(-6, 8);
        const value = m * 10 ** e;
        const shown = e >= 0 ? value.toLocaleString('en-US', { maximumFractionDigits: 0 }) : value.toFixed(-e + 1);
        return choiceQ(r, { d, q: `Write $${shown.replace(/,/g, '{,}')}$ in scientific notation.`, a: sci(m, e), wrong: [sci(m, -e), sci(m * 10, e - 1), sci(m, e + 1), sci(m / 10, e + 1)],
          hint: 'Move the decimal so one nonzero digit is in front.', steps: [`Place the decimal after the first digit: $${num(m)}$.`, `It moved $${Math.abs(e)}$ places, so the exponent is $${e}$.`] });
      }
      const a = r.i(2, 9), b = r.i(2, 9), e1 = r.i(-5, 9), e2 = r.i(-5, 9);
      let m = a * b, e = e1 + e2;
      if (m >= 10) { m /= 10; e += 1; }
      if (d === 2) return choiceQ(r, { d, q: `Compute $(${a} \\times 10^{${e1}})(${b} \\times 10^{${e2}})$.`, a: sci(m, e), wrong: [sci(a * b, e1 + e2), sci(m, e1 * e2), sci(m, e + 1), sci(m, e - 1)].filter((w) => w !== sci(m, e)),
        extra: (j) => sci(m, e + j + 1), hint: 'Multiply the front numbers, add the exponents, then adjust.', steps: [`$${a} \\cdot ${b} = ${a * b}$ and $10^{${e1} + ${e2}} = 10^{${e1 + e2}}$.`, a * b >= 10 ? `$${a * b} = ${num(m)} \\times 10$, so add $1$ to the exponent.` : 'Already between 1 and 10.', `$${sci(m, e)}$.`] });
      const big = a * b, den = a;
      return choiceQ(r, { d, q: `Compute $\\dfrac{${big} \\times 10^{${e1}}}{${den} \\times 10^{${e2}}}$.`, a: sci(b, e1 - e2), wrong: [sci(b, e1 + e2), sci(b, e2 - e1), sci(b / 10, e1 - e2 + 1) === sci(b, e1 - e2) ? sci(b, e1 - e2 + 1) : sci(b, e1 - e2 + 1), sci(big, e1 - e2)],
        extra: (j) => sci(b, e1 - e2 - j - 1), hint: 'Divide the front numbers, subtract the exponents.', steps: [`$\\frac{${big}}{${den}} = ${b}$.`, `$10^{${e1} - ${paren(e2)}} = 10^{${e1 - e2}}$.`, `$${sci(b, e1 - e2)}$.`] });
    }, 'Forgetting to adjust: $12 \\times 10^5$ should be written $1.2 \\times 10^6$.'),

  T('exp-func', 'Exponential Functions',
    'In $f(x) = a \\cdot b^x$, $a$ is the starting value and $b$ is the growth factor. If $b = 1 + r$ the quantity grows by $r$ each step; if $b = 1 - r$ it decays by $r$.',
    (r, d) => {
      if (d === 1) {
        const a = r.i(2, 9), b = r.pick([2, 3, 4]), x = r.i(0, 4);
        return numQ(r, { d, q: `Evaluate $f(${x})$ for $f(x) = ${a} \\cdot ${b}^x$.`, v: a * b ** x, wrong: [(a * b) ** x, a * b * x, a + b ** x], hint: 'Exponent first, then multiply.',
          steps: [`$${b}^{${x}} = ${b ** x}$.`, `$${a} \\cdot ${b ** x} = ${a * b ** x}$.`] });
      }
      const pct = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40]), grow = r.bool(), a = r.i(1, 9) * 100;
      const b = grow ? 1 + pct / 100 : 1 - pct / 100;
      if (d === 2) return numQ(r, { d, q: `$f(t) = ${a}(${num(b)})^t$. By what percent does $f$ ${grow ? 'grow' : 'decay'} each period?`, v: pct, wrong: [Math.round(b * 100), 100 - pct, pct / 10], hint: `${grow ? 'b = 1 + r' : 'b = 1 − r'}.`,
        steps: [`$b = ${num(b)} = 1 ${grow ? '+' : '-'} ${num(pct / 100)}$.`, `Rate $= ${pct}\\%$ ${grow ? 'growth' : 'decay'}.`] });
      const t = r.i(2, 4), v = Math.round(a * b ** t * 100) / 100;
      return numQ(r, { d, q: `A population of $${a}$ ${grow ? 'grows' : 'shrinks'} by $${pct}\\%$ per year. What is it after $${t}$ years? (Round to the nearest hundredth.)`, v, wrong: [Math.round(a * (1 + (grow ? 1 : -1) * pct * t / 100) * 100) / 100, Math.round(a * (grow ? 1 - pct / 100 : 1 + pct / 100) ** t * 100) / 100, Math.round(a * b ** (t + 1) * 100) / 100],
        hint: 'Multiply by the factor once per year.', steps: [`Factor $b = ${num(b)}$.`, `$${a}(${num(b)})^{${t}} \\approx ${num(v, 2)}$.`] });
    }, 'Treating $5\\%$ growth as adding $5$ each year. Exponential growth multiplies by $1.05$.'),

  T('poly-add', 'Adding & Subtracting Polynomials',
    'Combine like terms: same variable, same power. When subtracting, distribute the negative to every term of the second polynomial first.',
    (r, d) => {
      const A = [r.nz(-6, 6), r.i(-9, 9), r.i(-9, 9)], B = [r.nz(-6, 6), r.i(-9, 9), r.i(-9, 9)];
      const sub = d > 1;
      if (d === 3) { A.unshift(r.nz(-3, 3)); B.unshift(0); }
      const L = Math.max(A.length, B.length), a2 = [...Array(L - A.length).fill(0), ...A], b2 = [...Array(L - B.length).fill(0), ...B];
      const res = a2.map((c, i) => (sub ? c - b2[i] : c + b2[i]));
      const wrong1 = a2.map((c, i) => (sub ? c + b2[i] : c - b2[i]));
      const wrong2 = a2.map((c, i) => (sub ? (i === 0 ? c - b2[i] : c + b2[i]) : c + b2[i] + (i === L - 1 ? 1 : 0)));
      const wrong3 = res.map((c, i) => (i === L - 2 ? c + r.nz(-2, 2) : c));
      if (res.every((c) => c === 0)) return null;
      return exprQ(r, { d, q: `Simplify $(${poly(a2)}) ${sub ? '-' : '+'} (${poly(b2)})$.`, a: poly(res), typed: polyp(res), wrong: [poly(wrong1), poly(wrong2), poly(wrong3)],
        extra: (j) => poly(res.map((c, i) => (i === L - 1 ? c + j : c))), hint: sub ? 'Distribute the minus sign first.' : 'Combine like terms.',
        steps: [sub ? `Distribute: $${poly(a2)} ${poly(b2.map((c) => -c)).startsWith('-') ? '' : '+'} ${poly(b2.map((c) => -c))}$.` : 'Group like terms.', `Combine: $${poly(res)}$.`] });
    }, 'Subtracting only the first term of the second polynomial. The minus applies to every term.'),

  T('special-prod', 'Special Products',
    '$(a + b)^2 = a^2 + 2ab + b^2$, $(a - b)^2 = a^2 - 2ab + b^2$, and $(a + b)(a - b) = a^2 - b^2$. These patterns save time and show up again in factoring.',
    (r, d) => {
      const a = d === 3 ? r.i(2, 5) : 1, b = r.nz(-9, 9);
      const kind = d === 1 ? 'sq' : r.pick(['sq', 'conj']);
      if (kind === 'conj') {
        const res = [a * a, 0, -b * b];
        return exprQ(r, { d, q: `Expand $(${poly([a, Math.abs(b)])})(${poly([a, -Math.abs(b)])})$.`, a: poly(res), typed: polyp(res), wrong: [poly([a * a, 0, b * b]), poly([a * a, -2 * a * Math.abs(b), -b * b]), poly([a * a, 2 * a * Math.abs(b), -b * b])],
          hint: 'Sum times difference: the middle terms cancel.', steps: ['$(A + B)(A - B) = A^2 - B^2$.', `$= ${poly(res)}$.`] });
      }
      const res = [a * a, 2 * a * b, b * b];
      return exprQ(r, { d, q: `Expand $(${poly([a, b])})^2$.`, a: poly(res), typed: polyp(res), wrong: [poly([a * a, 0, b * b]), poly([a * a, a * b, b * b]), poly([a * a, -2 * a * b, b * b])],
        hint: "Don't forget the middle term 2ab.", steps: ['$(A + B)^2 = A^2 + 2AB + B^2$.', `$A = ${a === 1 ? 'x' : a + 'x'}$, $B = ${b}$: $${poly(res)}$.`] });
    }, 'Writing $(x + 3)^2 = x^2 + 9$. The middle term $6x$ is missing.'),

  T('gcf', 'Factoring Out the GCF',
    'Find the greatest common factor of every term (the largest number and the lowest power of each variable they share) and write the polynomial as GCF $\\times$ (what\'s left).',
    (r, d) => {
      const g = r.i(2, 6), p = d === 1 ? 0 : r.i(1, 3);
      const terms = d === 3 ? [r.nz(-5, 5), r.nz(-5, 5), r.nz(-5, 5)] : [r.nz(-5, 5), r.nz(-5, 5)];
      if (gcd(gcd(terms[0], terms[1]), terms[2] ?? terms[0]) !== 1) return null;
      const n = terms.length;
      // inside: terms[k] x^{n-1-k}; outside: g x^p
      const inside = poly(terms.map((t) => t));
      const full = poly([...terms.map((t) => t * g), ...Array(p).fill(0)]);
      const out = `${g}${p === 0 ? '' : p === 1 ? 'x' : `x^{${p}}`}`;
      const a = `${out}(${inside})`;
      const half = `${g}(${poly([...terms, ...Array(p).fill(0)])})`;
      const wrongOut = `${g * 2}${p === 0 ? '' : p === 1 ? 'x' : `x^{${p}}`}(${poly(terms.map((t) => t / 2)).includes('.') ? poly(terms.map((t) => t * 2)) : poly(terms.map((t) => t / 2))})`;
      return choiceQ(r, { d, q: `Factor completely: $${full}$.`, a, wrong: [p ? half : `${g}x(${inside})`, wrongOut, `${out}(${poly(terms.map((t, i) => (i === n - 1 ? t * g : t)))})`, `${out}(${poly(terms.map((t) => -t))})`],
        hint: 'Largest number and lowest power of x in every term.', steps: [`GCF of the coefficients: $${g}$.${p ? ` Lowest power of $x$: $${p === 1 ? 'x' : `x^{${p}}`}$.` : ''}`, `Divide each term by $${out}$: $${inside}$.`, `$${a}$.`] });
    }, 'Leaving a common factor inside the parentheses. Check that what is left has no common factor.'),

  T('vertex-aos', 'Vertex & Axis of Symmetry',
    'For $y = ax^2 + bx + c$, the axis of symmetry is $x = -\\dfrac{b}{2a}$ and the vertex is on it. In vertex form $y = a(x - h)^2 + k$ the vertex is $(h, k)$; it is a minimum when $a > 0$ and a maximum when $a < 0$.',
    (r, d) => {
      const a = r.nz(-3, 3), h = r.i(-5, 5), k = r.i(-9, 9);
      const b = -2 * a * h, c = a * h * h + k;
      if (d === 1) return numQ(r, { d, q: `Find the axis of symmetry of $y = ${poly([a, b, c])}$. Give $x = ?$`, v: h, wrong: [-h, b / a, h + 1], hint: 'x = −b / 2a.',
        steps: [`$x = -\\dfrac{${b}}{2 \\cdot ${paren(a)}} = ${h}$.`] });
      if (d === 2) return tupleQ(r, { d, q: `Find the vertex of $y = ${poly([a, b, c])}$.`, v: [h, k], wrong: [[-h, k], [h, c], [k, h]], hint: 'Find x = −b/2a, then plug in.',
        steps: [`$x = -\\dfrac{${b}}{${2 * a}} = ${h}$.`, `$y = ${a}(${h})^2 + ${paren(b)}(${h}) + ${paren(c)} = ${k}$.`, `Vertex $(${h}, ${k})$.`] });
      return numQ(r, { d, q: `What is the ${a > 0 ? 'minimum' : 'maximum'} value of $y = ${a}(x ${sgn(-h).trim()})^2 ${sgn(k).trim()}$?`, v: k, wrong: [h, -k, a + k], hint: 'In vertex form the extreme value is k.',
        steps: [`Vertex $(${h}, ${k})$.`, `$a ${a > 0 ? '> 0' : '< 0'}$, so $${k}$ is the ${a > 0 ? 'minimum' : 'maximum'}.`] });
    }, 'Reading $y = (x - 3)^2$ as vertex $x = -3$. The sign flips: the vertex is at $x = 3$.'),

  T('sqrt-solve', 'Solving by Square Roots',
    'If $x^2 = k$ with $k > 0$, then $x = \\pm\\sqrt{k}$: two solutions. For $a(x - h)^2 = m$, isolate the square, take $\\pm$ the square root, then solve for $x$.',
    (r, d) => {
      const s = r.i(1, 12);
      if (d === 1) return setQ(r, { d, q: `Solve $x^2 = ${s * s}$.`, v: [s, -s], wrong: [[s], [s * s / 2, -s * s / 2], [s, s * s]], hint: 'Remember the ±.',
        steps: [`$x = \\pm\\sqrt{${s * s}} = \\pm ${s}$.`] });
      const a = d === 2 ? 1 : r.i(2, 5), h = r.nz(-6, 6), t = r.i(1, 7), k = d === 3 ? r.i(-9, 9) : 0;
      const m = a * t * t;
      return setQ(r, { d, q: `Solve $${a === 1 ? '' : a}(x ${sgn(-h).trim()})^2 ${k ? sgn(k).trim() : ''} = ${m + k}$.`, v: [h + t, h - t], wrong: [[h + t], [-h + t, -h - t], [h + m, h - m]],
        hint: 'Isolate the square, then take ± the root.', steps: [k ? `Subtract $${k}$${a > 1 ? ` and divide by $${a}$` : ''}: $(x ${sgn(-h).trim()})^2 = ${t * t}$.` : (a > 1 ? `Divide by $${a}$: $(x ${sgn(-h).trim()})^2 = ${t * t}$.` : `$(x ${sgn(-h).trim()})^2 = ${t * t}$.`), `$x ${sgn(-h).trim()} = \\pm ${t}$.`, `$x = ${h + t}$ or $x = ${h - t}$.`] });
    }, 'Forgetting the negative root. $x^2 = 25$ has two solutions: $5$ and $-5$.'),

  T('discriminant', 'The Discriminant',
    'For $ax^2 + bx + c = 0$, the discriminant $D = b^2 - 4ac$ tells how many real solutions there are: $D > 0$ gives two, $D = 0$ gives one, $D < 0$ gives none (two complex solutions).',
    (r, d) => {
      const a = r.nz(-4, 4), b = r.i(-9, 9), c = r.i(-9, 9), D = b * b - 4 * a * c;
      if (d === 1 || d === 3) {
        const ans = D > 0 ? '2 \\text{ real solutions}' : D === 0 ? '1 \\text{ real solution}' : '\\text{no real solutions}';
        return choiceQ(r, { d, q: `How many real solutions does $${poly([a, b, c])} = 0$ have?`, a: ans, wrong: ['2 \\text{ real solutions}', '1 \\text{ real solution}', '\\text{no real solutions}', '\\text{infinitely many}'].filter((w) => w !== ans),
          hint: 'Compute b² − 4ac.', steps: [`$D = ${paren(b)}^2 - 4(${a})(${c}) = ${D}$.`, D > 0 ? '$D > 0$: two real solutions.' : D === 0 ? '$D = 0$: one real solution.' : '$D < 0$: no real solutions.'] });
      }
      return numQ(r, { d, q: `Find the discriminant of $${poly([a, b, c])} = 0$.`, v: D, wrong: [b * b + 4 * a * c, b - 4 * a * c, -b * b - 4 * a * c], hint: 'D = b² − 4ac.',
        steps: [`$b^2 = ${b * b}$, $4ac = ${4 * a * c}$.`, `$D = ${b * b} - ${paren(4 * a * c)} = ${D}$.`] });
    }, 'Dropping the sign of $c$: with $c = -3$, $-4ac$ becomes $+12a$.')
];
