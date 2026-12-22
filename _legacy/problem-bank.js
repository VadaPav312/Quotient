/* MathAssist — Curriculum Problem Bank
 * Every micro-topic in the Algebra 1 / Geometry / Algebra 2 curriculum has a
 * generator that returns a deterministic pool of 50 problems. The public
 * surface is:
 *   MA_BANK.topics                -> array of topic descriptors
 *   MA_BANK.match(query)          -> best matching topic (or null)
 *   MA_BANK.allMatches(query, n)  -> top n matches with scores
 *   MA_BANK.getProblems(query, k) -> { topic, problems[] } — k random picks
 *   MA_BANK.SCOPE_MESSAGE         -> human readable scope statement
 *
 * Problem shape:
 *   {
 *     question: string (HTML / LaTeX inline with $...$),
 *     answer:   string,
 *     choices?: string[] (when MCQ),
 *     kind?:    'open' | 'mcq' | 'graph',
 *     graph?:   { lines: [{ m, b, label }...], solution: [x, y] }
 *     hint?:    string,
 *     explanation?: string
 *   }
 */
(function () {
  'use strict';

  // ── Seeded RNG (Mulberry32) ─────────────────────────────────
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function R(seed) {
    const r = mulberry32(seed >>> 0);
    return {
      f: r,
      i: (lo, hi) => Math.floor(r() * (hi - lo + 1)) + lo,
      iNonZero: (lo, hi) => {
        let v = 0;
        while (v === 0) v = Math.floor(r() * (hi - lo + 1)) + lo;
        return v;
      },
      pick: (arr) => arr[Math.floor(r() * arr.length)],
      sign: () => (r() < 0.5 ? -1 : 1),
      bool: () => r() < 0.5
    };
  }

  // ── Pretty printers ─────────────────────────────────────────
  function signed(n) { return n >= 0 ? '+' + n : String(n); }
  function term(coef, varStr) {
    if (coef === 0) return '';
    if (varStr === '') return String(coef);
    if (coef === 1) return varStr;
    if (coef === -1) return '-' + varStr;
    return coef + varStr;
  }
  function poly(coefs, v) {
    v = v || 'x';
    const deg = coefs.length - 1;
    const parts = [];
    coefs.forEach((c, idx) => {
      const power = deg - idx;
      if (c === 0) return;
      const piece = power === 0 ? String(Math.abs(c))
        : power === 1 ? (Math.abs(c) === 1 ? v : Math.abs(c) + v)
          : (Math.abs(c) === 1 ? v + '^{' + power + '}' : Math.abs(c) + v + '^{' + power + '}');
      const sign = parts.length === 0 ? (c < 0 ? '-' : '') : (c < 0 ? ' - ' : ' + ');
      parts.push(sign + piece);
    });
    return parts.length ? parts.join('') : '0';
  }
  function frac(a, b) {
    if (b === 0) return '\\text{undefined}';
    if (b < 0) { a = -a; b = -b; }
    const g = gcd(Math.abs(a), Math.abs(b));
    a = a / g; b = b / g;
    if (b === 1) return String(a);
    return '\\dfrac{' + a + '}{' + b + '}';
  }
  function gcd(a, b) { while (b) { [a, b] = [b, a % b]; } return a || 1; }
  function simpFrac(a, b) {
    if (b === 0) return { a: NaN, b: 0 };
    if (b < 0) { a = -a; b = -b; }
    const g = gcd(Math.abs(a), Math.abs(b));
    return { a: a / g, b: b / g };
  }
  function decToFrac(dec) {
    if (Number.isInteger(dec)) return String(dec);
    const denom = 1000;
    const num = Math.round(dec * denom);
    const { a, b } = simpFrac(num, denom);
    return b === 1 ? String(a) : a + '/' + b;
  }

  // ── Topic table ─────────────────────────────────────────────
  // Each topic has { id, course, name, keywords[], gen(seed) -> [50 problems] }
  const T = [];
  function add(t) { T.push(t); }

  // ╔══════════════════════════════════════════════════════════╗
  // ║                       ALGEBRA 1                          ║
  // ╚══════════════════════════════════════════════════════════╝

  // A. Real Numbers & Operations
  add({
    id: 'alg1-classify-numbers', course: 'alg1', name: 'Classifying Numbers',
    keywords: ['classify', 'natural', 'whole', 'integer', 'rational', 'irrational', 'real number'],
    gen: (seed) => {
      const r = R(seed); const out = [];
      const samples = [
        { v: '7', cls: 'Natural, Whole, Integer, Rational' },
        { v: '0', cls: 'Whole, Integer, Rational' },
        { v: '-5', cls: 'Integer, Rational' },
        { v: '\\frac{3}{4}', cls: 'Rational' },
        { v: '\\sqrt{2}', cls: 'Irrational' },
        { v: '\\pi', cls: 'Irrational' },
        { v: '0.\\overline{3}', cls: 'Rational' },
        { v: '\\sqrt{9}', cls: 'Natural, Whole, Integer, Rational' },
        { v: '-\\frac{1}{2}', cls: 'Rational' },
        { v: '\\sqrt{5}', cls: 'Irrational' }
      ];
      for (let n = 0; n < 50; n++) {
        const s = samples[n % samples.length];
        out.push({
          question: `Which sets does $${s.v}$ belong to? (e.g. natural, whole, integer, rational, irrational)`,
          answer: s.cls,
          kind: 'open',
          hint: 'A repeating or terminating decimal is rational; a non-terminating non-repeating decimal is irrational.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-frac-dec-convert', course: 'alg1', name: 'Fraction ↔ Decimal',
    keywords: ['fraction', 'decimal', 'convert', 'terminating', 'repeating'],
    gen: (seed) => {
      const r = R(seed); const out = [];
      for (let n = 0; n < 50; n++) {
        const toDecimal = r.bool();
        const a = r.i(1, 9), b = r.pick([2, 3, 4, 5, 6, 8, 9, 10, 11]);
        if (toDecimal) {
          const val = a / b;
          const repeats = (b === 3 || b === 6 || b === 9 || b === 11);
          out.push({
            question: `Convert $\\dfrac{${a}}{${b}}$ to a decimal.`,
            answer: repeats ? val.toFixed(6).replace(/0+$/, '') + '…' : String(val),
            hint: repeats ? 'The decimal will repeat — show enough digits to see the pattern.' : 'Divide numerator by denominator.'
          });
        } else {
          const val = +(a / b).toFixed(2);
          out.push({
            question: `Convert $${val}$ to a fraction in lowest terms.`,
            answer: '$' + frac(Math.round(val * 100), 100) + '$',
            hint: 'Write as hundredths, then simplify.'
          });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg1-abs-value', course: 'alg1', name: 'Absolute Value',
    keywords: ['absolute value', '|x|', 'distance', 'modulus'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const inner = r.i(-30, 30), outer = r.i(-10, 10);
        const ans = Math.abs(inner) + outer;
        out.push({
          question: `Evaluate $|${inner}| ${signed(outer)}$.`,
          answer: String(ans),
          hint: 'Absolute value first, then add.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-properties', course: 'alg1', name: 'Properties of Operations',
    keywords: ['commutative', 'associative', 'distributive', 'identity', 'inverse', 'property'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const probs = [
        { q: 'Name the property: $a+b = b+a$', a: 'Commutative property of addition' },
        { q: 'Name the property: $a(b+c) = ab+ac$', a: 'Distributive property' },
        { q: 'Name the property: $(a+b)+c = a+(b+c)$', a: 'Associative property of addition' },
        { q: 'Name the property: $a \\cdot 1 = a$', a: 'Multiplicative identity' },
        { q: 'Name the property: $a + 0 = a$', a: 'Additive identity' },
        { q: 'Name the property: $a + (-a) = 0$', a: 'Additive inverse' },
        { q: 'Name the property: $a \\cdot \\dfrac{1}{a} = 1$ (a≠0)', a: 'Multiplicative inverse' },
        { q: 'Name the property: $ab = ba$', a: 'Commutative property of multiplication' },
        { q: 'Name the property: $(ab)c = a(bc)$', a: 'Associative property of multiplication' }
      ];
      for (let n = 0; n < 50; n++) {
        const p = probs[n % probs.length];
        out.push({ question: p.q, answer: p.a });
      }
      return out;
    }
  });

  add({
    id: 'alg1-evaluate-expr', course: 'alg1', name: 'Evaluating Expressions',
    keywords: ['evaluate', 'substitute', 'expression', 'plug in'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const x = r.i(-6, 8), a = r.iNonZero(-5, 6), b = r.i(-10, 10), c = r.iNonZero(-4, 5);
        const ans = a * x * x + b * x + c;
        out.push({
          question: `Evaluate $${poly([a, b, c])}$ when $x = ${x}$.`,
          answer: String(ans),
          hint: 'Substitute, then apply order of operations.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-unit-conversion', course: 'alg1', name: 'Unit Conversions',
    keywords: ['unit', 'conversion', 'dimensional analysis', 'feet', 'meters', 'hours'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const conv = [
        { q: (n) => `Convert ${n} feet to inches.`, k: 12, lbl: 'in' },
        { q: (n) => `Convert ${n} yards to feet.`, k: 3, lbl: 'ft' },
        { q: (n) => `Convert ${n} hours to minutes.`, k: 60, lbl: 'min' },
        { q: (n) => `Convert ${n} minutes to seconds.`, k: 60, lbl: 's' },
        { q: (n) => `Convert ${n} kilometers to meters.`, k: 1000, lbl: 'm' },
        { q: (n) => `Convert ${n} meters to centimeters.`, k: 100, lbl: 'cm' },
        { q: (n) => `Convert ${n} pounds to ounces.`, k: 16, lbl: 'oz' },
        { q: (n) => `Convert ${n} gallons to quarts.`, k: 4, lbl: 'qt' }
      ];
      for (let n = 0; n < 50; n++) {
        const c = conv[n % conv.length]; const val = r.i(2, 20);
        out.push({ question: c.q(val), answer: (val * c.k) + ' ' + c.lbl });
      }
      return out;
    }
  });

  // B. Expressions & Algebraic Manipulation
  add({
    id: 'alg1-like-terms', course: 'alg1', name: 'Combining Like Terms',
    keywords: ['like terms', 'combine', 'simplify expression'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-9, 9), b = r.iNonZero(-9, 9), c = r.iNonZero(-9, 9), d = r.iNonZero(-9, 9);
        const expr = `${term(a, 'x')}${signed(b)}y${signed(c)}x${signed(d)}y`;
        out.push({
          question: `Combine like terms: $${expr}$`,
          answer: `$${term(a + c, 'x') + (b + d >= 0 ? '+' : '') + term(b + d, 'y')}$`,
          hint: 'Add coefficients of x-terms; add coefficients of y-terms.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-distribute', course: 'alg1', name: 'Distributive Property',
    keywords: ['distribute', 'expand', 'parentheses'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-7, 7), b = r.iNonZero(-9, 9), c = r.iNonZero(-9, 9);
        out.push({
          question: `Expand: $${a}(${term(b, 'x')}${signed(c)})$`,
          answer: `$${term(a * b, 'x') + signed(a * c)}$`,
          hint: 'Multiply each term inside by the factor outside.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-gcf-factor', course: 'alg1', name: 'Factoring with GCF',
    keywords: ['gcf', 'greatest common factor', 'factor out'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const g = r.i(2, 9), a = r.iNonZero(2, 7), b = r.iNonZero(2, 8);
        out.push({
          question: `Factor: $${g * a}x${signed(g * b)}$`,
          answer: `$${g}(${a}x${signed(b)})$`,
          hint: `Pull out the GCF (${g}).`
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-translate-phrase', course: 'alg1', name: 'Translating Verbal Phrases',
    keywords: ['translate', 'verbal', 'phrase', 'word', 'expression'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const tmpl = [
        { q: (n) => `Translate: "five more than a number"`, a: 'x + 5' },
        { q: (n) => `Translate: "twice a number decreased by 3"`, a: '2x − 3' },
        { q: (n) => `Translate: "the quotient of a number and 7"`, a: 'x / 7' },
        { q: (n) => `Translate: "${n} less than three times a number"`, a: `3x − ${n}` },
        { q: (n) => `Translate: "the product of a number and ${n}"`, a: `${n}x` },
        { q: (n) => `Translate: "${n} more than half a number"`, a: `x/2 + ${n}` },
        { q: (n) => `Translate: "the sum of a number and ${n}"`, a: `x + ${n}` },
        { q: (n) => `Translate: "${n} subtracted from a number"`, a: `x − ${n}` }
      ];
      for (let n = 0; n < 50; n++) {
        const t = tmpl[n % tmpl.length]; const v = r.i(2, 25);
        out.push({ question: t.q(v), answer: t.a });
      }
      return out;
    }
  });

  // C. Linear Equations
  add({
    id: 'alg1-linear-equations', course: 'alg1', name: 'Linear Equations',
    keywords: ['linear equation', 'solve for x', 'one variable', 'two-step', 'multi-step'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(2, 9), b = r.i(-15, 15), c = r.i(-25, 25);
        // a*x + b = c
        const ansNum = c - b, ansDen = a;
        const { a: aa, b: bb } = simpFrac(ansNum, ansDen);
        const ans = bb === 1 ? String(aa) : `\\dfrac{${aa}}{${bb}}`;
        out.push({
          question: `Solve for x: $${a}x ${signed(b)} = ${c}$`,
          answer: `$x = ${ans}$`,
          hint: 'Isolate the x-term, then divide.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-vars-both-sides', course: 'alg1', name: 'Variables on Both Sides',
    keywords: ['both sides', 'variable on both sides', 'linear equation'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        let a = r.iNonZero(2, 8), b = r.iNonZero(2, 8);
        while (a === b) b = r.iNonZero(2, 8);
        const c = r.i(-15, 15), d = r.i(-15, 15);
        // ax + c = bx + d  ->  (a-b)x = d - c
        const num = d - c, den = a - b;
        const { a: aa, b: bb } = simpFrac(num, den);
        const ans = bb === 1 ? String(aa) : `\\dfrac{${aa}}{${bb}}`;
        out.push({
          question: `Solve for x: $${a}x ${signed(c)} = ${b}x ${signed(d)}$`,
          answer: `$x = ${ans}$`,
          hint: 'Get all x-terms on one side and constants on the other.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-literal-equations', course: 'alg1', name: 'Literal Equations',
    keywords: ['literal', 'solve for variable', 'rearrange', 'formula'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const tmpl = [
        { q: 'Solve $A = lw$ for $w$.', a: '$w = A / l$' },
        { q: 'Solve $C = 2\\pi r$ for $r$.', a: '$r = C / (2\\pi)$' },
        { q: 'Solve $V = lwh$ for $h$.', a: '$h = V / (lw)$' },
        { q: 'Solve $y = mx + b$ for $m$.', a: '$m = (y - b)/x$' },
        { q: 'Solve $y = mx + b$ for $b$.', a: '$b = y - mx$' },
        { q: 'Solve $d = rt$ for $t$.', a: '$t = d/r$' },
        { q: 'Solve $F = \\dfrac{9}{5}C + 32$ for $C$.', a: '$C = \\dfrac{5}{9}(F - 32)$' },
        { q: 'Solve $P = 2l + 2w$ for $l$.', a: '$l = (P - 2w)/2$' },
        { q: 'Solve $A = \\dfrac{1}{2}bh$ for $h$.', a: '$h = 2A/b$' },
        { q: 'Solve $a^2+b^2=c^2$ for $c$ (positive).', a: '$c = \\sqrt{a^2+b^2}$' }
      ];
      for (let n = 0; n < 50; n++) out.push(Object.assign({}, tmpl[n % tmpl.length]));
      return out;
    }
  });

  add({
    id: 'alg1-abs-value-equations', course: 'alg1', name: 'Absolute Value Equations',
    keywords: ['absolute value equation', '|x| =', 'two cases'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(2, 6), b = r.i(-12, 12), c = r.i(1, 20);
        // |a x + b| = c
        const num1 = c - b, num2 = -c - b;
        const x1 = simpFrac(num1, a), x2 = simpFrac(num2, a);
        const fmt = (s) => s.b === 1 ? String(s.a) : `\\dfrac{${s.a}}{${s.b}}`;
        out.push({
          question: `Solve: $|${a}x ${signed(b)}| = ${c}$`,
          answer: `$x = ${fmt(x1)}$ or $x = ${fmt(x2)}$`,
          hint: 'Split into two cases — the inside equals +c or −c.'
        });
      }
      return out;
    }
  });

  // D. Inequalities
  add({
    id: 'alg1-inequalities', course: 'alg1', name: 'Linear Inequalities',
    keywords: ['inequality', 'less than', 'greater than', 'solve inequality'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const ops = ['<', '>', '\\le', '\\ge'];
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(2, 8), b = r.i(-15, 15), c = r.i(-20, 20);
        const op = r.pick(ops);
        const flip = a < 0 ? { '<': '>', '>': '<', '\\le': '\\ge', '\\ge': '\\le' } : null;
        const finalOp = flip ? flip[op] : op;
        const { a: aa, b: bb } = simpFrac(c - b, a);
        const ans = bb === 1 ? String(aa) : `\\dfrac{${aa}}{${bb}}`;
        out.push({
          question: `Solve: $${a}x ${signed(b)} ${op} ${c}$`,
          answer: `$x ${finalOp} ${ans}$`,
          hint: 'Flip the inequality sign if you multiply or divide by a negative.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-compound-inequalities', course: 'alg1', name: 'Compound Inequalities',
    keywords: ['compound inequality', 'and', 'or', 'between'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const lo = r.i(-12, 0), hi = r.i(1, 15);
        const b = r.i(-5, 5);
        // lo < x + b < hi
        out.push({
          question: `Solve: $${lo} < x ${signed(b)} < ${hi}$`,
          answer: `$${lo - b} < x < ${hi - b}$`,
          hint: 'Apply the same operation to all three parts.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-abs-value-inequalities', course: 'alg1', name: 'Absolute Value Inequalities',
    keywords: ['absolute value inequality', '|x| <', '|x| >'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const c = r.i(2, 20), b = r.i(-8, 8);
        const isLess = r.bool();
        if (isLess) {
          out.push({
            question: `Solve: $|x ${signed(b)}| < ${c}$`,
            answer: `$${-c - b} < x < ${c - b}$`,
            hint: 'For |·| < c, the inside is between −c and c.'
          });
        } else {
          out.push({
            question: `Solve: $|x ${signed(b)}| > ${c}$`,
            answer: `$x < ${-c - b}$ or $x > ${c - b}$`,
            hint: 'For |·| > c, the inside is below −c or above c.'
          });
        }
      }
      return out;
    }
  });

  // E. Graphing & Linear Functions
  add({
    id: 'alg1-slope-from-points', course: 'alg1', name: 'Slope from Two Points',
    keywords: ['slope', 'two points', 'rise over run', 'rate of change'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        let x1 = r.i(-8, 8), x2 = r.i(-8, 8); while (x1 === x2) x2 = r.i(-8, 8);
        const y1 = r.i(-8, 8), y2 = r.i(-8, 8);
        const { a, b } = simpFrac(y2 - y1, x2 - x1);
        const ans = b === 1 ? String(a) : `\\dfrac{${a}}{${b}}`;
        out.push({
          question: `Find the slope through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
          answer: `$m = ${ans}$`,
          hint: '$m = (y_2-y_1)/(x_2-x_1)$'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-slope-intercept', course: 'alg1', name: 'Slope-Intercept Form',
    keywords: ['slope intercept', 'y = mx + b', 'write equation', 'line'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const m = r.iNonZero(-5, 5), b = r.i(-10, 10);
        const x = r.iNonZero(-6, 6); const y = m * x + b;
        out.push({
          question: `Write the line with slope $${m}$ through $(${x}, ${y})$ in slope-intercept form.`,
          answer: `$y = ${m}x ${signed(b)}$`,
          hint: 'Use $y - y_1 = m(x - x_1)$ then solve for y.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-parallel-perpendicular', course: 'alg1', name: 'Parallel & Perpendicular Lines',
    keywords: ['parallel', 'perpendicular', 'negative reciprocal', 'same slope'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const m = r.iNonZero(-5, 5), b = r.i(-10, 10);
        const parallel = r.bool();
        const x0 = r.i(-6, 6), y0 = r.i(-10, 10);
        if (parallel) {
          out.push({
            question: `Write the line parallel to $y = ${m}x ${signed(b)}$ through $(${x0}, ${y0})$.`,
            answer: `$y = ${m}x ${signed(y0 - m * x0)}$`,
            hint: 'Parallel lines share the same slope.'
          });
        } else {
          const mp = simpFrac(-1, m);
          const ansSlope = mp.b === 1 ? String(mp.a) : `\\dfrac{${mp.a}}{${mp.b}}`;
          out.push({
            question: `Write the line perpendicular to $y = ${m}x ${signed(b)}$ through $(${x0}, ${y0})$.`,
            answer: `$y = ${ansSlope}x + (${y0} - (${ansSlope})(${x0}))$  — simplify in slope-intercept form.`,
            hint: 'Perpendicular slope is the negative reciprocal.'
          });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg1-intercepts', course: 'alg1', name: 'X- and Y-Intercepts',
    keywords: ['intercept', 'x-intercept', 'y-intercept', 'crosses'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-5, 5), b = r.iNonZero(-5, 5), c = r.iNonZero(-12, 12);
        // ax + by = c
        const xint = simpFrac(c, a), yint = simpFrac(c, b);
        const fmt = (f) => f.b === 1 ? String(f.a) : `\\dfrac{${f.a}}{${f.b}}`;
        out.push({
          question: `Find the x- and y-intercepts of $${a}x ${signed(b)}y = ${c}$.`,
          answer: `x-int: $(${fmt(xint)}, 0)$; y-int: $(0, ${fmt(yint)})$`,
          hint: 'Set y=0 for x-intercept; set x=0 for y-intercept.'
        });
      }
      return out;
    }
  });

  // F. Functions
  add({
    id: 'alg1-function-evaluate', course: 'alg1', name: 'Evaluating Functions',
    keywords: ['function', 'f(x)', 'evaluate function'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-4, 4), b = r.i(-8, 8), c = r.i(-8, 8);
        const x = r.i(-5, 5);
        const ans = a * x * x + b * x + c;
        out.push({
          question: `If $f(x) = ${poly([a, b, c])}$, find $f(${x})$.`,
          answer: String(ans),
          hint: 'Substitute the value for x and simplify.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-domain-range', course: 'alg1', name: 'Domain and Range',
    keywords: ['domain', 'range', 'function input', 'function output'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const samples = [
        { q: 'Find the domain of $f(x) = \\dfrac{1}{x-3}$.', a: 'All real x except $x = 3$' },
        { q: 'Find the domain of $f(x) = \\sqrt{x-5}$.', a: '$x \\ge 5$' },
        { q: 'Find the range of $f(x) = x^2$.', a: '$y \\ge 0$' },
        { q: 'Find the domain of $f(x) = 2x - 7$.', a: 'All real numbers' },
        { q: 'Find the range of $f(x) = |x| - 4$.', a: '$y \\ge -4$' },
        { q: 'Find the domain of $f(x) = \\sqrt{9 - x^2}$.', a: '$-3 \\le x \\le 3$' },
        { q: 'Find the domain of $f(x) = \\dfrac{1}{x^2-4}$.', a: 'All real x except $x = \\pm 2$' }
      ];
      for (let n = 0; n < 50; n++) out.push(Object.assign({}, samples[n % samples.length]));
      return out;
    }
  });

  add({
    id: 'alg1-piecewise', course: 'alg1', name: 'Piecewise Functions',
    keywords: ['piecewise', 'step function', 'multiple pieces'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const c = r.i(-5, 5);
        const a = r.iNonZero(-3, 5), b = r.iNonZero(-3, 5);
        const x = r.i(-8, 8);
        const ans = x < c ? a * x : b * x + 2;
        out.push({
          question: `Given $f(x) = \\begin{cases} ${a}x & x < ${c} \\\\ ${b}x + 2 & x \\ge ${c} \\end{cases}$, find $f(${x})$.`,
          answer: String(ans),
          hint: `Check whether ${x} < ${c} or ${x} \\ge ${c}.`
        });
      }
      return out;
    }
  });

  // G. Systems
  add({
    id: 'alg1-linear-systems', course: 'alg1', name: 'Linear Systems',
    keywords: ['linear system', 'systems of equations', 'substitution', 'elimination', 'two equations'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        // pick solution (xs, ys), then build two lines
        const xs = r.i(-5, 5), ys = r.i(-5, 5);
        let m1 = r.iNonZero(-3, 3); const b1 = ys - m1 * xs;
        let m2 = r.iNonZero(-3, 3); while (m2 === m1) m2 = r.iNonZero(-3, 3);
        const b2 = ys - m2 * xs;
        const q = `Solve the system:<br>$y = ${m1}x ${signed(b1)}$<br>$y = ${m2}x ${signed(b2)}$`;
        out.push({
          question: q,
          answer: `$(${xs}, ${ys})$`,
          kind: 'graph',
          graph: { lines: [{ m: m1, b: b1, label: `y = ${m1}x${signed(b1)}` }, { m: m2, b: b2, label: `y = ${m2}x${signed(b2)}` }], solution: [xs, ys] },
          hint: 'Two non-parallel lines meet at exactly one point — that point solves the system.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg1-linear-inequality-systems', course: 'alg1', name: 'Systems of Linear Inequalities',
    keywords: ['system of inequalities', 'shaded region', 'feasible region'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const m1 = r.iNonZero(-3, 3), b1 = r.i(-6, 6), m2 = r.iNonZero(-3, 3), b2 = r.i(-6, 6);
        out.push({
          question: `Describe the region: $y < ${m1}x ${signed(b1)}$ AND $y \\ge ${m2}x ${signed(b2)}$. (above/below each line)`,
          answer: `Below $y = ${m1}x ${signed(b1)}$ (dashed) AND on/above $y = ${m2}x ${signed(b2)}$ (solid).`,
          hint: 'Shade based on the inequality direction; dashed for strict, solid for ≤ or ≥.'
        });
      }
      return out;
    }
  });

  // H. Exponents
  add({
    id: 'alg1-exponent-rules', course: 'alg1', name: 'Exponent Rules',
    keywords: ['exponent', 'power', 'product of powers', 'quotient of powers', 'power of power'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const kind = n % 5;
        if (kind === 0) {
          const a = r.i(2, 8), b = r.i(2, 8);
          out.push({ question: `Simplify: $x^{${a}} \\cdot x^{${b}}$`, answer: `$x^{${a + b}}$`, hint: 'Add exponents when multiplying like bases.' });
        } else if (kind === 1) {
          const a = r.i(5, 12), b = r.i(2, 4);
          out.push({ question: `Simplify: $\\dfrac{x^{${a}}}{x^{${b}}}$`, answer: `$x^{${a - b}}$`, hint: 'Subtract exponents when dividing like bases.' });
        } else if (kind === 2) {
          const a = r.i(2, 6), b = r.i(2, 5);
          out.push({ question: `Simplify: $(x^{${a}})^{${b}}$`, answer: `$x^{${a * b}}$`, hint: 'Multiply exponents in a power of a power.' });
        } else if (kind === 3) {
          const a = r.i(2, 5);
          out.push({ question: `Simplify: $x^{-${a}}$`, answer: `$\\dfrac{1}{x^{${a}}}$`, hint: 'A negative exponent flips the base.' });
        } else {
          out.push({ question: `Simplify: $7^0$`, answer: `$1$`, hint: 'Any nonzero base to the 0 power equals 1.' });
        }
      }
      return out;
    }
  });

  // I. Scientific Notation
  add({
    id: 'alg1-scientific-notation', course: 'alg1', name: 'Scientific Notation',
    keywords: ['scientific notation', 'standard form', 'exponent of 10'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const toSci = r.bool();
        const a = (1 + Math.floor(r.f() * 90) / 10).toFixed(2);
        const e = r.i(2, 8) * (r.bool() ? 1 : -1);
        if (toSci) {
          const std = Number(a) * Math.pow(10, e);
          out.push({
            question: `Write $${std.toExponential().includes('e') ? std.toExponential() : std}$ in scientific notation.`,
            answer: `$${a} \\times 10^{${e}}$`,
            hint: 'Move the decimal until the coefficient is between 1 and 10.'
          });
        } else {
          const std = Number(a) * Math.pow(10, e);
          out.push({
            question: `Write $${a} \\times 10^{${e}}$ in standard (decimal) form.`,
            answer: String(std),
            hint: 'Positive exponent → shift right; negative → shift left.'
          });
        }
      }
      return out;
    }
  });

  // J. Polynomials
  add({
    id: 'alg1-poly-arith', course: 'alg1', name: 'Polynomial Arithmetic',
    keywords: ['polynomial', 'add polynomials', 'subtract polynomials', 'multiply binomial'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const choose = n % 3;
        if (choose === 0) {
          const a = r.iNonZero(-5, 5), b = r.iNonZero(-9, 9), c = r.iNonZero(-9, 9);
          const d = r.iNonZero(-5, 5), e = r.iNonZero(-9, 9), f = r.iNonZero(-9, 9);
          out.push({
            question: `Add: $(${poly([a, b, c])}) + (${poly([d, e, f])})$`,
            answer: `$${poly([a + d, b + e, c + f])}$`
          });
        } else if (choose === 1) {
          const a = r.iNonZero(-5, 5), b = r.iNonZero(-9, 9);
          const c = r.iNonZero(-5, 5), d = r.iNonZero(-9, 9);
          out.push({
            question: `Multiply: $(${term(a, 'x')}${signed(b)})(${term(c, 'x')}${signed(d)})$`,
            answer: `$${poly([a * c, a * d + b * c, b * d])}$`,
            hint: 'Use FOIL.'
          });
        } else {
          const a = r.iNonZero(-5, 5), b = r.iNonZero(-9, 9), c = r.iNonZero(-9, 9);
          const d = r.iNonZero(-5, 5), e = r.iNonZero(-9, 9), f = r.iNonZero(-9, 9);
          out.push({
            question: `Subtract: $(${poly([a, b, c])}) - (${poly([d, e, f])})$`,
            answer: `$${poly([a - d, b - e, c - f])}$`,
            hint: 'Distribute the negative.'
          });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg1-special-products', course: 'alg1', name: 'Special Products',
    keywords: ['perfect square trinomial', 'difference of squares', 'special product'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const ds = r.bool();
        const a = r.iNonZero(2, 8);
        if (ds) {
          out.push({
            question: `Multiply: $(x + ${a})(x - ${a})$`,
            answer: `$x^2 - ${a * a}$`,
            hint: 'Difference of squares: $(a+b)(a-b) = a^2 - b^2$.'
          });
        } else {
          out.push({
            question: `Expand: $(x + ${a})^2$`,
            answer: `$x^2 + ${2 * a}x + ${a * a}$`,
            hint: 'Perfect square: $(a+b)^2 = a^2 + 2ab + b^2$.'
          });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg1-factor-trinomial', course: 'alg1', name: 'Factoring Trinomials',
    keywords: ['factor trinomial', 'quadratic factoring', 'factor x^2'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const p = r.iNonZero(-7, 7), q = r.iNonZero(-7, 7);
        // (x + p)(x + q) = x^2 + (p+q) x + pq
        const sum = p + q, prod = p * q;
        out.push({
          question: `Factor: $x^2 ${signed(sum)}x ${signed(prod)}$`,
          answer: `$(x ${signed(p)})(x ${signed(q)})$`,
          hint: `Find two integers that multiply to ${prod} and add to ${sum}.`
        });
      }
      return out;
    }
  });

  // K. Quadratics
  add({
    id: 'alg1-quadratic-formula', course: 'alg1', name: 'Quadratic Formula',
    keywords: ['quadratic formula', 'discriminant', 'roots of quadratic'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(1, 3), b = r.iNonZero(-9, 9), c = r.iNonZero(-12, 12);
        const disc = b * b - 4 * a * c;
        if (disc < 0) {
          out.push({
            question: `Solve $${poly([a, b, c])} = 0$ using the quadratic formula.`,
            answer: `No real solutions (discriminant = ${disc})`,
            hint: 'If $b^2 - 4ac < 0$, the equation has complex roots only.'
          });
        } else {
          const sd = Math.sqrt(disc);
          if (Number.isInteger(sd)) {
            const r1 = simpFrac(-b + sd, 2 * a), r2 = simpFrac(-b - sd, 2 * a);
            const fmt = (f) => f.b === 1 ? String(f.a) : `\\dfrac{${f.a}}{${f.b}}`;
            out.push({
              question: `Solve $${poly([a, b, c])} = 0$ using the quadratic formula.`,
              answer: `$x = ${fmt(r1)}$ or $x = ${fmt(r2)}$`,
              hint: '$x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}$'
            });
          } else {
            out.push({
              question: `Solve $${poly([a, b, c])} = 0$ using the quadratic formula.`,
              answer: `$x = \\dfrac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}}$`,
              hint: '$x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}$'
            });
          }
        }
      }
      return out;
    }
  });

  add({
    id: 'alg1-quadratic-graphs', course: 'alg1', name: 'Quadratic Graphs (Parabolas)',
    keywords: ['parabola', 'vertex', 'axis of symmetry', 'quadratic graph'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-3, 3), b = r.iNonZero(-9, 9), c = r.iNonZero(-12, 12);
        const vx = simpFrac(-b, 2 * a);
        const vxNum = -b, vxDen = 2 * a;
        const vy = c - (b * b) / (4 * a);
        out.push({
          question: `Find the vertex of $y = ${poly([a, b, c])}$.`,
          answer: `$\\left(${vx.b === 1 ? vx.a : `\\dfrac{${vx.a}}{${vx.b}}`}, ${Number.isInteger(vy) ? vy : vy.toFixed(2)}\\right)$`,
          hint: 'Vertex x = −b/(2a); plug back in for y.'
        });
      }
      return out;
    }
  });

  // ╔══════════════════════════════════════════════════════════╗
  // ║                       GEOMETRY                           ║
  // ╚══════════════════════════════════════════════════════════╝

  add({
    id: 'geo-distance', course: 'geo', name: 'Distance Formula',
    keywords: ['distance formula', 'distance between points'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const x1 = r.i(-8, 8), y1 = r.i(-8, 8), x2 = r.i(-8, 8), y2 = r.i(-8, 8);
        const d2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
        const d = Math.sqrt(d2);
        out.push({
          question: `Find the distance between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
          answer: Number.isInteger(d) ? String(d) : `$\\sqrt{${d2}}$ (≈ ${d.toFixed(3)})`,
          hint: '$d = \\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$'
        });
      }
      return out;
    }
  });

  add({
    id: 'geo-midpoint', course: 'geo', name: 'Midpoint Formula',
    keywords: ['midpoint', 'middle of segment'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const x1 = r.i(-10, 10), y1 = r.i(-10, 10), x2 = r.i(-10, 10), y2 = r.i(-10, 10);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        out.push({
          question: `Find the midpoint of $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
          answer: `$\\left(${mx}, ${my}\\right)$`,
          hint: 'Average the x-coordinates and the y-coordinates.'
        });
      }
      return out;
    }
  });

  add({
    id: 'geo-angle-pairs', course: 'geo', name: 'Angle Pair Relationships',
    keywords: ['vertical angle', 'linear pair', 'parallel lines transversal', 'complementary', 'supplementary'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const kind = n % 4;
        const a = r.i(20, 80);
        if (kind === 0) {
          out.push({ question: `Two angles are complementary. One is ${a}°. Find the other.`, answer: (90 - a) + '°', hint: 'Complementary angles sum to 90°.' });
        } else if (kind === 1) {
          out.push({ question: `Two angles are supplementary. One is ${a}°. Find the other.`, answer: (180 - a) + '°', hint: 'Supplementary angles sum to 180°.' });
        } else if (kind === 2) {
          out.push({ question: `Two angles are a linear pair. One is ${a}°. Find the other.`, answer: (180 - a) + '°', hint: 'A linear pair sums to 180°.' });
        } else {
          out.push({ question: `Vertical angles: if one is ${a}°, the other is ____.`, answer: a + '°', hint: 'Vertical angles are equal.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'geo-triangle-sum', course: 'geo', name: 'Triangle Angle Sum',
    keywords: ['triangle angle sum', 'angles of triangle', 'interior angles'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.i(20, 80), b = r.i(20, 80);
        if (a + b >= 170) { n--; continue; }
        out.push({
          question: `Two angles of a triangle are ${a}° and ${b}°. Find the third.`,
          answer: (180 - a - b) + '°',
          hint: 'Angles of a triangle sum to 180°.'
        });
      }
      return out;
    }
  });

  add({
    id: 'geo-pythagorean', course: 'geo', name: 'Pythagorean Theorem',
    keywords: ['pythagoras', 'pythagorean', 'right triangle', 'hypotenuse', 'legs'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const trips = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 40, 41], [6, 8, 10], [9, 12, 15], [20, 21, 29]];
      for (let n = 0; n < 50; n++) {
        const [a, b, c] = trips[n % trips.length];
        const which = n % 3;
        if (which === 0) {
          out.push({ question: `Right triangle with legs ${a} and ${b}. Find the hypotenuse.`, answer: String(c), hint: '$a^2 + b^2 = c^2$' });
        } else if (which === 1) {
          out.push({ question: `Right triangle with hypotenuse ${c} and leg ${a}. Find the other leg.`, answer: String(b), hint: 'Solve $a^2 + b^2 = c^2$ for the missing leg.' });
        } else {
          const m = r.i(2, 4);
          out.push({ question: `Right triangle with legs ${a * m} and ${b * m}. Find the hypotenuse.`, answer: String(c * m), hint: 'Scale of a Pythagorean triple.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'geo-triangle-congruence', course: 'geo', name: 'Triangle Congruence',
    keywords: ['SSS', 'SAS', 'ASA', 'AAS', 'HL', 'congruent triangles'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const items = [
        { q: 'Two sides and the included angle are congruent. Which postulate?', a: 'SAS' },
        { q: 'All three pairs of sides are congruent. Which postulate?', a: 'SSS' },
        { q: 'Two angles and the included side are congruent. Which postulate?', a: 'ASA' },
        { q: 'Two angles and a non-included side are congruent. Which postulate?', a: 'AAS' },
        { q: 'Right triangle with congruent hypotenuse and one leg. Which postulate?', a: 'HL' },
        { q: 'Are two triangles with all three angles equal necessarily congruent? Why or why not?', a: 'No — AAA gives similar, not necessarily congruent triangles.' }
      ];
      for (let n = 0; n < 50; n++) out.push(Object.assign({}, items[n % items.length]));
      return out;
    }
  });

  add({
    id: 'geo-similarity', course: 'geo', name: 'Similar Triangles',
    keywords: ['similar', 'scale factor', 'proportional sides', 'AA similarity'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const k = r.i(2, 5);
        const a = r.i(3, 9), b = r.i(3, 9), c = r.i(3, 9);
        const which = n % 3;
        if (which === 0) {
          out.push({ question: `Triangle ABC has sides ${a}, ${b}, ${c}. A similar triangle has corresponding side ${a * k}. Find the scale factor.`, answer: String(k), hint: 'Divide corresponding sides.' });
        } else if (which === 1) {
          out.push({ question: `Triangles are similar with scale factor ${k}. If small side = ${a}, find large side.`, answer: String(a * k), hint: 'Multiply by the scale factor.' });
        } else {
          out.push({ question: `Triangles are similar; scale factor is ${k}. If the small triangle's perimeter is ${a + b + c}, find the large triangle's perimeter.`, answer: String((a + b + c) * k), hint: 'Perimeter scales by k; area by $k^2$.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'geo-trig-soh-cah-toa', course: 'geo', name: 'Right Triangle Trigonometry',
    keywords: ['SOHCAHTOA', 'sine', 'cosine', 'tangent', 'right triangle trig'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const samples = [
        { q: 'In a right triangle, opposite = 3, hypotenuse = 5. Find $\\sin\\theta$.', a: '3/5' },
        { q: 'Opposite = 5, adjacent = 12. Find $\\tan\\theta$.', a: '5/12' },
        { q: 'Adjacent = 4, hypotenuse = 5. Find $\\cos\\theta$.', a: '4/5' },
        { q: 'If $\\sin\\theta = \\frac{7}{25}$, find $\\cos\\theta$ (positive).', a: '24/25' },
        { q: 'If $\\tan\\theta = \\frac{3}{4}$, find $\\sin\\theta$ (positive).', a: '3/5' }
      ];
      for (let n = 0; n < 50; n++) out.push(Object.assign({}, samples[n % samples.length]));
      return out;
    }
  });

  add({
    id: 'geo-quadrilaterals', course: 'geo', name: 'Quadrilaterals',
    keywords: ['quadrilateral', 'rectangle', 'parallelogram', 'rhombus', 'trapezoid', 'square'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const samples = [
        { q: 'In a parallelogram, opposite angles are ____.', a: 'congruent (equal)' },
        { q: 'The diagonals of a rectangle are ____.', a: 'congruent' },
        { q: 'The diagonals of a rhombus are ____.', a: 'perpendicular bisectors of each other' },
        { q: 'A square is a rhombus AND a ____.', a: 'rectangle' },
        { q: 'The sum of interior angles of a quadrilateral is ___°.', a: '360' },
        { q: 'The non-parallel sides of an isosceles trapezoid are ____.', a: 'congruent' }
      ];
      for (let n = 0; n < 50; n++) out.push(Object.assign({}, samples[n % samples.length]));
      return out;
    }
  });

  add({
    id: 'geo-polygons', course: 'geo', name: 'Polygon Angle Sums',
    keywords: ['polygon', 'interior angle sum', 'exterior angle', 'pentagon', 'hexagon'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const sides = r.i(3, 20);
        const which = n % 3;
        if (which === 0) {
          out.push({ question: `Find the sum of interior angles of a ${sides}-gon.`, answer: ((sides - 2) * 180) + '°', hint: '$(n - 2) \\cdot 180°$' });
        } else if (which === 1) {
          out.push({ question: `Find the measure of each interior angle of a regular ${sides}-gon.`, answer: ((sides - 2) * 180 / sides).toFixed(2) + '°', hint: 'Divide the interior sum by n.' });
        } else {
          out.push({ question: `Find the measure of each exterior angle of a regular ${sides}-gon.`, answer: (360 / sides).toFixed(2) + '°', hint: 'Exterior angles always sum to 360°.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'geo-circles', course: 'geo', name: 'Circles',
    keywords: ['circle', 'arc length', 'sector area', 'central angle', 'inscribed angle', 'tangent', 'chord'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const radius = r.i(2, 12), angle = r.pick([30, 45, 60, 90, 120, 150, 180]);
        const which = n % 4;
        if (which === 0) {
          out.push({ question: `Find the arc length of a circle with radius ${radius} subtended by a ${angle}° central angle.`, answer: `$\\dfrac{${angle} \\pi r}{180}$ = $${(angle * radius / 180).toFixed(3)} \\pi$`, hint: 'Arc length = $\\theta/360 \\cdot 2\\pi r$.' });
        } else if (which === 1) {
          out.push({ question: `Find the sector area of a circle with radius ${radius} and central angle ${angle}°.`, answer: `$${(angle * radius * radius / 360).toFixed(3)} \\pi$`, hint: 'Sector area = $\\theta/360 \\cdot \\pi r^2$.' });
        } else if (which === 2) {
          out.push({ question: `An inscribed angle subtends an arc of ${2 * angle}°. Find the inscribed angle.`, answer: angle + '°', hint: 'Inscribed angle is half the intercepted arc.' });
        } else {
          out.push({ question: `Write the equation of a circle centered at the origin with radius ${radius}.`, answer: `$x^2 + y^2 = ${radius * radius}$`, hint: 'Standard form: $x^2 + y^2 = r^2$.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'geo-area-volume', course: 'geo', name: 'Area & Volume',
    keywords: ['area', 'volume', 'prism', 'cylinder', 'cone', 'sphere'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 6;
        const a = r.i(2, 10), b = r.i(2, 10), h = r.i(2, 10);
        if (which === 0) {
          out.push({ question: `Find the area of a triangle with base ${a} and height ${b}.`, answer: String(a * b / 2), hint: 'A = (1/2) b h' });
        } else if (which === 1) {
          out.push({ question: `Find the volume of a rectangular prism ${a} × ${b} × ${h}.`, answer: String(a * b * h), hint: 'V = l w h' });
        } else if (which === 2) {
          out.push({ question: `Find the volume of a cylinder with radius ${a} and height ${h}.`, answer: `$${a * a * h}\\pi$`, hint: 'V = π r² h' });
        } else if (which === 3) {
          out.push({ question: `Find the volume of a cone with radius ${a} and height ${h}.`, answer: `$${(a * a * h / 3).toFixed(3)}\\pi$`, hint: 'V = (1/3) π r² h' });
        } else if (which === 4) {
          out.push({ question: `Find the volume of a sphere with radius ${a}.`, answer: `$${(4 / 3 * a * a * a).toFixed(3)}\\pi$`, hint: 'V = (4/3) π r³' });
        } else {
          out.push({ question: `Find the area of a circle with radius ${a}.`, answer: `$${a * a}\\pi$`, hint: 'A = π r²' });
        }
      }
      return out;
    }
  });

  add({
    id: 'geo-transformations', course: 'geo', name: 'Transformations',
    keywords: ['translation', 'reflection', 'rotation', 'dilation', 'transformation'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const x = r.i(-8, 8), y = r.i(-8, 8);
        const which = n % 5;
        if (which === 0) {
          const dx = r.i(-6, 6), dy = r.i(-6, 6);
          out.push({ question: `Translate $(${x}, ${y})$ by $(${dx}, ${dy})$.`, answer: `$(${x + dx}, ${y + dy})$`, hint: 'Add the translation vector to each coordinate.' });
        } else if (which === 1) {
          out.push({ question: `Reflect $(${x}, ${y})$ across the x-axis.`, answer: `$(${x}, ${-y})$`, hint: 'Reflection across x-axis negates y.' });
        } else if (which === 2) {
          out.push({ question: `Reflect $(${x}, ${y})$ across the y-axis.`, answer: `$(${-x}, ${y})$`, hint: 'Reflection across y-axis negates x.' });
        } else if (which === 3) {
          out.push({ question: `Rotate $(${x}, ${y})$ 90° counterclockwise about the origin.`, answer: `$(${-y}, ${x})$`, hint: '$(x, y) \\to (-y, x)$' });
        } else {
          const k = r.i(2, 4);
          out.push({ question: `Dilate $(${x}, ${y})$ by scale factor ${k} centered at origin.`, answer: `$(${k * x}, ${k * y})$`, hint: 'Multiply each coordinate by k.' });
        }
      }
      return out;
    }
  });

  // ╔══════════════════════════════════════════════════════════╗
  // ║                       ALGEBRA 2                          ║
  // ╚══════════════════════════════════════════════════════════╝

  add({
    id: 'alg2-function-ops', course: 'alg2', name: 'Function Operations',
    keywords: ['function composition', 'f(g(x))', 'add functions', 'multiply functions'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-4, 4), b = r.i(-7, 7), c = r.iNonZero(-4, 4), d = r.i(-7, 7);
        const x = r.i(-5, 5);
        const which = n % 4;
        if (which === 0) {
          out.push({ question: `If $f(x) = ${term(a, 'x')}${signed(b)}$ and $g(x) = ${term(c, 'x')}${signed(d)}$, find $(f+g)(${x})$.`, answer: String((a + c) * x + b + d), hint: 'Add the outputs.' });
        } else if (which === 1) {
          out.push({ question: `If $f(x) = ${term(a, 'x')}${signed(b)}$ and $g(x) = ${term(c, 'x')}${signed(d)}$, find $f(g(${x}))$.`, answer: String(a * (c * x + d) + b), hint: 'Compute g(${x}) first, then plug into f.'.replace('${x}', x) });
        } else if (which === 2) {
          out.push({ question: `Find $(fg)(${x})$ for $f(x) = ${term(a, 'x')}${signed(b)}$, $g(x) = ${term(c, 'x')}${signed(d)}$.`, answer: String((a * x + b) * (c * x + d)), hint: 'Multiply f(x) and g(x).' });
        } else {
          out.push({ question: `If $f(x) = ${term(a, 'x')}${signed(b)}$, find $f^{-1}(x)$.`, answer: `$\\dfrac{x ${signed(-b)}}{${a}}$`, hint: 'Swap x and y, then solve for y.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-complex-numbers', course: 'alg2', name: 'Complex Numbers',
    keywords: ['complex number', 'imaginary', 'i', 'a + bi'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-8, 8), b = r.iNonZero(-8, 8);
        const c = r.iNonZero(-8, 8), d = r.iNonZero(-8, 8);
        const which = n % 4;
        if (which === 0) {
          out.push({ question: `Simplify: $(${a} + ${b}i) + (${c} + ${d}i)$`, answer: `$${a + c} + ${b + d}i$` });
        } else if (which === 1) {
          out.push({ question: `Simplify: $(${a} + ${b}i)(${c} + ${d}i)$`, answer: `$${a * c - b * d} + ${a * d + b * c}i$`, hint: 'FOIL, remember $i^2 = -1$.' });
        } else if (which === 2) {
          out.push({ question: `Find $|${a} + ${b}i|$ (modulus).`, answer: `$\\sqrt{${a * a + b * b}}$`, hint: 'Modulus = $\\sqrt{a^2 + b^2}$.' });
        } else {
          const power = r.i(1, 10);
          const result = ['1', 'i', '-1', '-i'][power % 4];
          out.push({ question: `Simplify $i^{${power}}$.`, answer: result, hint: '$i^4 = 1$, so reduce the exponent mod 4.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-poly-division', course: 'alg2', name: 'Polynomial Division',
    keywords: ['polynomial long division', 'synthetic division', 'remainder theorem'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const k = r.iNonZero(-5, 5);
        // Build (x - k) * (quadratic) + remainder
        const q1 = r.iNonZero(1, 4), q2 = r.iNonZero(-6, 6), q3 = r.iNonZero(-9, 9);
        const rem = r.i(-5, 5);
        // P(x) = (x - k)(q1 x^2 + q2 x + q3) + rem
        // = q1 x^3 + (q2 - k q1) x^2 + (q3 - k q2) x + (-k q3 + rem)
        const a = q1, b = q2 - k * q1, c = q3 - k * q2, d = -k * q3 + rem;
        out.push({
          question: `Divide $${poly([a, b, c, d])}$ by $(x ${signed(-k)})$. Give quotient and remainder.`,
          answer: `Quotient: $${poly([q1, q2, q3])}$, Remainder: $${rem}$`,
          hint: 'Use synthetic division with the root k = ' + k + '.'
        });
      }
      return out;
    }
  });

  add({
    id: 'alg2-rational-functions', course: 'alg2', name: 'Rational Functions',
    keywords: ['rational function', 'asymptote', 'vertical asymptote', 'horizontal asymptote', 'hole'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const k = r.iNonZero(-6, 6), p = r.iNonZero(-6, 6);
        const which = n % 3;
        if (which === 0) {
          out.push({ question: `Find the vertical asymptote of $f(x) = \\dfrac{x + ${p}}{x ${signed(-k)}}$.`, answer: `$x = ${k}$`, hint: 'Set the denominator equal to 0.' });
        } else if (which === 1) {
          out.push({ question: `Find the horizontal asymptote of $f(x) = \\dfrac{2x + 3}{x ${signed(-k)}}$.`, answer: `$y = 2$`, hint: 'When degrees match, ratio of leading coefficients.' });
        } else {
          out.push({ question: `Identify the hole in $f(x) = \\dfrac{(x ${signed(-k)})(x ${signed(p)})}{(x ${signed(-k)})}$.`, answer: `Hole at $x = ${k}$`, hint: 'A factor that cancels in numerator and denominator creates a hole.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-radicals', course: 'alg2', name: 'Radicals & Radical Equations',
    keywords: ['radical', 'square root', 'simplify radical', 'rationalize'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 3;
        if (which === 0) {
          const a = r.i(2, 6), b = r.i(2, 12);
          const radicand = a * a * b;
          out.push({ question: `Simplify $\\sqrt{${radicand}}$.`, answer: `$${a}\\sqrt{${b}}$`, hint: 'Pull out the largest perfect square factor.' });
        } else if (which === 1) {
          const c = r.iNonZero(2, 12), b = r.i(1, 6);
          out.push({ question: `Solve: $\\sqrt{x + ${b}} = ${c}$`, answer: `$x = ${c * c - b}$`, hint: 'Square both sides; check for extraneous solutions.' });
        } else {
          const a = r.i(2, 9);
          out.push({ question: `Rationalize: $\\dfrac{1}{\\sqrt{${a}}}$`, answer: `$\\dfrac{\\sqrt{${a}}}{${a}}$`, hint: 'Multiply top and bottom by the radical.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-exponentials', course: 'alg2', name: 'Exponential Functions',
    keywords: ['exponential', 'growth', 'decay', 'compound interest'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 3;
        if (which === 0) {
          const a = r.i(2, 5), rate = r.i(2, 25), t = r.i(2, 10);
          const final = a * Math.pow(1 + rate / 100, t);
          out.push({ question: `A population of ${a * 1000} grows at ${rate}% per year. Find the population after ${t} years.`, answer: Math.round(final * 1000).toLocaleString() + ' (approx)', hint: 'Use $P(t) = P_0 (1+r)^t$.' });
        } else if (which === 1) {
          const principal = 1000 * r.i(1, 9), rate = r.pick([3, 4, 5, 6, 7, 8]) / 100, t = r.i(2, 10);
          const final = principal * Math.pow(1 + rate, t);
          out.push({ question: `Invest \\$${principal} at ${rate * 100}% annual interest compounded yearly. Value after ${t} years?`, answer: '\\$' + final.toFixed(2), hint: '$A = P(1+r)^t$' });
        } else {
          out.push({ question: `Solve: $2^x = 32$`, answer: `$x = 5$`, hint: 'Write 32 as a power of 2.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-logarithms', course: 'alg2', name: 'Logarithms',
    keywords: ['logarithm', 'log', 'ln', 'change of base'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 4;
        if (which === 0) {
          const base = r.pick([2, 3, 4, 5, 10]);
          const exp = r.i(2, 5);
          out.push({ question: `Evaluate $\\log_{${base}}(${Math.pow(base, exp)})$.`, answer: String(exp), hint: 'Ask: ${base} to what power equals the inside?'.replace('${base}', base) });
        } else if (which === 1) {
          const a = r.i(2, 10), b = r.i(2, 10);
          out.push({ question: `Use log properties to expand $\\log(${a}${b})$.`, answer: `$\\log(${a}) + \\log(${b})$`, hint: 'Product rule: log(ab) = log a + log b.' });
        } else if (which === 2) {
          const base = r.pick([2, 3, 5]), x = r.i(2, 7);
          out.push({ question: `Solve: $\\log_{${base}}(x) = ${x}$`, answer: `$x = ${Math.pow(base, x)}$`, hint: 'Convert to exponential form.' });
        } else {
          out.push({ question: `Express $\\log_5(20)$ using change of base (natural log).`, answer: `$\\dfrac{\\ln 20}{\\ln 5}$`, hint: '$\\log_b(x) = \\ln x / \\ln b$.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-sequences', course: 'alg2', name: 'Sequences and Series',
    keywords: ['arithmetic sequence', 'geometric sequence', 'series', 'sum'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 4;
        const a1 = r.iNonZero(-8, 8), d = r.iNonZero(-5, 5), nTerm = r.i(5, 15);
        if (which === 0) {
          out.push({ question: `Arithmetic sequence: $a_1 = ${a1}$, $d = ${d}$. Find $a_{${nTerm}}$.`, answer: String(a1 + (nTerm - 1) * d), hint: '$a_n = a_1 + (n-1)d$' });
        } else if (which === 1) {
          out.push({ question: `Find the sum of the first ${nTerm} terms: $a_1 = ${a1}$, $d = ${d}$.`, answer: String(nTerm * (2 * a1 + (nTerm - 1) * d) / 2), hint: '$S_n = n/2 \\cdot (2a_1 + (n-1)d)$' });
        } else if (which === 2) {
          const ratio = r.pick([2, 3, -2]);
          out.push({ question: `Geometric sequence: $a_1 = ${a1}$, $r = ${ratio}$. Find $a_5$.`, answer: String(a1 * Math.pow(ratio, 4)), hint: '$a_n = a_1 r^{n-1}$' });
        } else {
          out.push({ question: `Write a recursive formula: $a_1 = ${a1}$, $a_n = a_{n-1} ${signed(d)}$.`, answer: `$a_1 = ${a1}$; $a_n = a_{n-1} ${signed(d)}$`, hint: 'A recursive formula expresses each term using the previous one.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-probability', course: 'alg2', name: 'Probability',
    keywords: ['probability', 'permutation', 'combination', 'independent', 'conditional'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 5;
        const n1 = r.i(5, 10), k = r.i(2, 4);
        if (which === 0) {
          out.push({ question: `Compute $P(${n1}, ${k})$ (permutations).`, answer: String((() => { let v = 1; for (let i = 0; i < k; i++) v *= (n1 - i); return v; })()), hint: '$P(n,k) = n!/(n-k)!$' });
        } else if (which === 1) {
          out.push({ question: `Compute $C(${n1}, ${k})$ (combinations).`, answer: String((() => { let num = 1, den = 1; for (let i = 0; i < k; i++) { num *= (n1 - i); den *= (i + 1); } return num / den; })()), hint: '$C(n,k) = n!/(k!(n-k)!)$' });
        } else if (which === 2) {
          out.push({ question: `What is the probability of rolling a 6 on a fair six-sided die?`, answer: '1/6', hint: 'Favorable outcomes over total.' });
        } else if (which === 3) {
          out.push({ question: `Probability of rolling two 6s on two fair dice (independent events)?`, answer: '1/36', hint: 'Multiply probabilities of independent events.' });
        } else {
          out.push({ question: `A bag has 3 red and 4 blue marbles. Probability of drawing a red?`, answer: '3/7', hint: 'Red outcomes / total outcomes.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-conics', course: 'alg2', name: 'Conic Sections',
    keywords: ['conic', 'parabola', 'ellipse', 'hyperbola', 'circle', 'focus'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const which = n % 4;
        const h = r.i(-5, 5), k = r.i(-5, 5), aSq = r.i(4, 36), bSq = r.i(4, 36);
        if (which === 0) {
          out.push({ question: `Identify the conic: $(x ${signed(-h)})^2 + (y ${signed(-k)})^2 = ${aSq}$.`, answer: `Circle, center $(${h}, ${k})$, radius $\\sqrt{${aSq}}$.`, hint: 'A standard circle equation.' });
        } else if (which === 1) {
          out.push({ question: `Identify: $\\dfrac{x^2}{${aSq}} + \\dfrac{y^2}{${bSq}} = 1$.`, answer: aSq > bSq ? `Ellipse, major axis horizontal, $a = \\sqrt{${aSq}}, b = \\sqrt{${bSq}}$.` : `Ellipse, major axis vertical.`, hint: 'Ellipse standard form: $x^2/a^2 + y^2/b^2 = 1$.' });
        } else if (which === 2) {
          out.push({ question: `Identify: $\\dfrac{x^2}{${aSq}} - \\dfrac{y^2}{${bSq}} = 1$.`, answer: `Hyperbola opening left/right, center at origin.`, hint: 'Standard hyperbola: $x^2/a^2 - y^2/b^2 = 1$.' });
        } else {
          out.push({ question: `Find the vertex of $y = (x ${signed(-h)})^2 ${signed(k)}$.`, answer: `$(${h}, ${k})$`, hint: 'Vertex form of a parabola.' });
        }
      }
      return out;
    }
  });

  add({
    id: 'alg2-trig-identities', course: 'alg2', name: 'Trigonometric Identities',
    keywords: ['trig identity', 'pythagorean identity', 'double angle', 'sum and difference'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const samples = [
        { q: 'Simplify: $\\sin^2 x + \\cos^2 x$.', a: '1' },
        { q: 'Simplify: $1 + \\tan^2 x$.', a: '$\\sec^2 x$' },
        { q: 'Simplify: $1 + \\cot^2 x$.', a: '$\\csc^2 x$' },
        { q: 'Expand: $\\sin(2x)$.', a: '$2 \\sin x \\cos x$' },
        { q: 'Expand: $\\cos(2x)$.', a: '$\\cos^2 x - \\sin^2 x$ (or $1 - 2\\sin^2 x$)' },
        { q: 'Evaluate: $\\sin(30°)$', a: '1/2' },
        { q: 'Evaluate: $\\cos(60°)$', a: '1/2' },
        { q: 'Evaluate: $\\tan(45°)$', a: '1' },
        { q: 'Evaluate: $\\sin(90°)$', a: '1' },
        { q: 'Evaluate: $\\cos(0°)$', a: '1' }
      ];
      for (let n = 0; n < 50; n++) out.push(Object.assign({}, samples[n % samples.length]));
      return out;
    }
  });

  add({
    id: 'alg2-vertex-form', course: 'alg2', name: 'Vertex Form / Completing the Square',
    keywords: ['completing the square', 'vertex form', 'parabola transformation'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const h = r.iNonZero(-6, 6), k = r.iNonZero(-12, 12);
        // y = (x - h)^2 + k => x^2 - 2h x + h^2 + k
        const b = -2 * h, c = h * h + k;
        out.push({
          question: `Write $y = x^2 ${signed(b)}x ${signed(c)}$ in vertex form.`,
          answer: `$y = (x ${signed(-h)})^2 ${signed(k)}$`,
          hint: 'Complete the square: take half of b, square it.'
        });
      }
      return out;
    }
  });

  // ╔══════════════════════════════════════════════════════════╗
  // ║                       PRECALCULUS                        ║
  // ╚══════════════════════════════════════════════════════════╝

  add({
    id: 'precalc-limits-intro', course: 'precalc', name: 'Limits (Intro)',
    keywords: ['limit', 'limits', 'approaches', 'removable'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-4, 4), b = r.i(-9, 9), c = r.iNonZero(-4, 4);
        const root = a === c ? c + 1 : c;
        out.push({ question: `Evaluate $\\lim_{x\\to${root}} (${a}x ${signed(b)})$.`, answer: String(a * root + b), hint: 'Direct substitution.' });
      }
      return out;
    }
  });

  add({
    id: 'precalc-unit-circle', course: 'precalc', name: 'Unit Circle Values',
    keywords: ['unit circle', 'sin', 'cos', 'tan', 'sine', 'cosine', 'tangent', 'radians', 'pi over'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      const TABLE = {
        '0': { sin: '0', cos: '1' },
        'pi/6': { sin: '1/2', cos: 'sqrt(3)/2' },
        'pi/4': { sin: 'sqrt(2)/2', cos: 'sqrt(2)/2' },
        'pi/3': { sin: 'sqrt(3)/2', cos: '1/2' },
        'pi/2': { sin: '1', cos: '0' }
      };
      const keys = Object.keys(TABLE);
      for (let n = 0; n < 50; n++) {
        const k = keys[n % keys.length];
        const wantSin = r.bool();
        const v = wantSin ? TABLE[k].sin : TABLE[k].cos;
        out.push({ question: `Evaluate $\\${wantSin ? 'sin' : 'cos'}\\left(${k}\\right)$ (radians).`, answer: v, hint: 'Memorize the special-angle values.' });
      }
      return out;
    }
  });

  add({
    id: 'precalc-exp-log-eq', course: 'precalc', name: 'Exponential & Log Equations',
    keywords: ['logarithm', 'log', 'ln', 'exponential equation', 'e^x', 'log laws'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const b = r.pick([2, 3, 5]);
        const x = r.i(2, 5);
        if (n % 2 === 0) {
          out.push({ question: `Solve $${b}^{x} = ${b ** x}$.`, answer: String(x), hint: `What exponent of ${b} gives ${b ** x}?` });
        } else {
          out.push({ question: `Evaluate $\\log_{${b}} ${b ** x}$.`, answer: String(x), hint: `${b} to what power?` });
        }
      }
      return out;
    }
  });

  add({
    id: 'precalc-conics-circle', course: 'precalc', name: 'Circles & Conics',
    keywords: ['circle', 'conic', 'ellipse', 'hyperbola', 'parabola', 'radius', 'center'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const h = r.i(-6, 6), k = r.i(-6, 6), rad = r.i(2, 10);
        const hQ = h === 0 ? 'x^2' : `(x ${signed(-h)})^2`;   // (x - h)^2
        const kQ = k === 0 ? 'y^2' : `(y ${signed(-k)})^2`;   // (y - k)^2
        if (n % 2 === 0) {
          out.push({ question: `A circle has equation $${hQ} + ${kQ} = ${rad * rad}$. Radius?`, answer: String(rad), hint: '$r^2$ is the right-hand side.' });
        } else {
          out.push({ question: `A circle has equation $${hQ} + ${kQ} = ${rad * rad}$. What is $h + k$ for its center $(h, k)$?`, answer: String(h + k), hint: 'Rewrite as $(x-h)^2+(y-k)^2=r^2$; add the two center coordinates.' });
        }
      }
      return out;
    }
  });

  // ╔══════════════════════════════════════════════════════════╗
  // ║                         CALCULUS                         ║
  // ╚══════════════════════════════════════════════════════════╝

  add({
    id: 'calc-power-rule', course: 'calc', name: 'Power Rule Derivatives',
    keywords: ['derivative', 'power rule', 'differentiate', 'd/dx'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-5, 5), b = r.iNonZero(-9, 9), p = r.i(2, 5);
        if (n % 2 === 0) {
          out.push({ question: `Differentiate $f(x) = ${a}x^{${p}} ${signed(b)}$.`, answer: `${a * p}x^{${p - 1}}`, hint: 'Power rule: bring down the exponent.' });
        } else {
          const x = r.i(-4, 4);
          const slope = a * p * Math.pow(x, p - 1);
          out.push({ question: `Slope of the tangent to $f(x) = ${a}x^{${p}} ${signed(b)}$ at $x = ${x}$.`, answer: String(slope), hint: "Differentiate first, then substitute." });
        }
      }
      return out;
    }
  });

  add({
    id: 'calc-basic-integrals', course: 'calc', name: 'Basic Integrals',
    keywords: ['integral', 'antiderivative', 'integrate', 'definite integral', 'u substitution'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(-6, 6), p = r.i(1, 4), up = p + 1;
        const bnd = r.i(1, 3);
        if (n % 2 === 0) {
          out.push({ question: `Integrate: $\\int ${a === 1 ? '' : a}x^{${p}}\\,dx$`, answer: `${frac(a, up)}x^{${up}}+C`, hint: 'Raise the power, divide by the new power, add C.' });
        } else {
          const ans = a * Math.pow(bnd, up) / up;
          out.push({ question: `Evaluate $\\int_0^{${bnd}} ${a === 1 ? '' : a}x^{${p}}\\,dx$`, answer: String(ans), hint: `Antiderivative then plug in ${bnd} and 0.` });
        }
      }
      return out;
    }
  });

  add({
    id: 'calc-chain-deriv', course: 'calc', name: 'Chain Rule Derivatives',
    keywords: ['chain rule', 'composite derivative', 'inner function', 'e^', 'sin(', 'cos('],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const a = r.iNonZero(1, 5);
        const kind = n % 3;
        if (kind === 0) out.push({ question: `Differentiate $f(x) = e^{${a}x}$.`, answer: `${a}e^{${a}x}`, hint: 'Exponent rule: e^{u} \\to e^{u}\\,u\\,' });
        if (kind === 1) out.push({ question: `Differentiate $\\sin(${a}x)$.`, answer: `${a}\\cos(${a}x)`, hint: 'Sin \\to cos, times inner derivative.' });
        if (kind === 2) out.push({ question: `Differentiate $\\ln(${a}x^2)$.`, answer: `\\dfrac{2}{x}`, hint: 'Simplify to $\\ln a + 2\\ln x$ first.' });
      }
      return out;
    }
  });

  add({
    id: 'calc-limits-fund', course: 'calc', name: 'Limit Evaluation',
    keywords: ['limit', 'lim x approaches', 'continuous', 'squeeze'],
    gen: (seed) => {
      const out = []; const r = R(seed);
      for (let n = 0; n < 50; n++) {
        const c = r.i(1, 4);
        const a = r.iNonZero(-4, 4), b = r.i(-9, 9);
        out.push({ question: `Evaluate $\\lim_{x\\to${c}} \\dfrac{x^2 ${signed(-c * c)}}{x ${signed(-c)}}$. (Hint: factor)`, answer: String(2 * c), hint: 'Cancel the $x - c$ factor, then substitute.' });
      }
      return out;
    }
  });

  // ── Scope notice ────────────────────────────────────────────
  const SCOPE_MESSAGE = 'Problems are generated in the Algebra 1, Geometry, Algebra 2, Precalculus, and Calculus curriculum.';

  // ── Fuzzy matcher ───────────────────────────────────────────
  function normalize(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function tokens(s) { return normalize(s).split(' ').filter(Boolean); }
  function scoreTopic(query, t) {
    const q = normalize(query); if (!q) return 0;
    const qTok = tokens(q);
    let score = 0;
    // exact substring of name
    if (normalize(t.name).includes(q)) score += 50;
    // keyword exact match
    t.keywords.forEach(k => {
      const nk = normalize(k);
      if (nk === q) score += 30;
      if (nk.includes(q)) score += 14;
      if (q.includes(nk)) score += 18;
      // token-level
      qTok.forEach(qt => {
        if (nk.includes(qt) && qt.length > 2) score += 4;
      });
    });
    // name tokens
    const nameTok = tokens(t.name);
    qTok.forEach(qt => {
      if (nameTok.includes(qt)) score += 8;
      else if (nameTok.some(nt => nt.startsWith(qt) || qt.startsWith(nt))) score += 3;
    });
    return score;
  }

  function allMatches(query, limit) {
    const scored = T.map(t => ({ topic: t, score: scoreTopic(query, t) }))
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score);
    return limit ? scored.slice(0, limit) : scored;
  }

  function match(query) {
    const m = allMatches(query, 1);
    return m.length ? m[0].topic : null;
  }

  // ── Sampler ─────────────────────────────────────────────────
  function getProblems(query, count) {
    const topic = match(query);
    if (!topic) return { topic: null, problems: [], scope: SCOPE_MESSAGE };
    // Deterministic-but-rotating seed: bucket by time so the same query
    // returns a different sample on subsequent generations
    const seed = (Date.now() & 0xffffff) ^ topic.id.split('').reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 0);
    const pool = topic.gen(seed);
    const k = Math.min(count || 5, pool.length);
    // shuffle and take k
    const arr = pool.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return { topic, problems: arr.slice(0, k), scope: SCOPE_MESSAGE };
  }

  // ── Public API ──────────────────────────────────────────────
  window.MA_BANK = {
    topics: T,
    match,
    allMatches,
    getProblems,
    SCOPE_MESSAGE
  };
})();
