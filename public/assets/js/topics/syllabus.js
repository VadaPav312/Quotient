// Full-year unit order for each course. Topic ids are relative to the course.
// Every topic from the original course file and from more/<course>.js must
// appear exactly once (index.js checks this).
export const SYLLABUS = {
  alg1: [
    ['Foundations of Algebra', ['integers', 'fractions', 'order-ops', 'like-terms', 'evaluate']],
    ['Solving Equations', ['one-step', 'two-step', 'multi-step', 'literal', 'proportions']],
    ['Inequalities', ['inequalities', 'compound', 'abs-ineq', 'ineq-word']],
    ['Functions', ['relations', 'functions', 'domain-range', 'rate-change', 'arith-seq']],
    ['Linear Functions', ['slope', 'intercepts', 'line-eq', 'point-slope', 'parallel-perp']],
    ['Linear Models & Statistics', ['direct-var', 'lin-model', 'center', 'spread']],
    ['Systems of Equations', ['systems', 'elimination', 'sys-word', 'sys-ineq']],
    ['Exponents & Exponential Functions', ['exponents', 'neg-exp', 'sci-note', 'exp-func']],
    ['Polynomials & Factoring', ['poly-add', 'poly-mult', 'special-prod', 'gcf', 'factoring']],
    ['Quadratic Functions & Equations', ['vertex-aos', 'sqrt-solve', 'solve-quad', 'quad-formula', 'discriminant']]
  ],
  geo: [
    ['Tools of Geometry', ['segment-add', 'angle-add', 'distance', 'midpoint', 'partition']],
    ['Reasoning & Angle Relationships', ['conditionals', 'angle-pairs', 'vert-algebra', 'parallel', 'slope-lines']],
    ['Triangles & Congruence', ['triangle-angles', 'isosceles', 'congruence', 'cpctc']],
    ['Relationships in Triangles', ['tri-ineq', 'midsegment', 'bisector-thm', 'centroid']],
    ['Transformations', ['transform', 'rotations', 'reflect', 'dilations']],
    ['Similarity', ['similar', 'sim-proportion', 'sim-area', 'geomean']],
    ['Right Triangles & Trigonometry', ['pythagorean', 'converse-pyth', 'special-right', 'trig-ratios', 'solve-right', 'elevation']],
    ['Polygons & Area', ['polygons', 'quads', 'area', 'coord-area']],
    ['Circles', ['circles', 'arcs', 'inscribed', 'chords', 'circle-eq']],
    ['Surface Area & Volume', ['surface-area', 'volume', 'cone-sphere']]
  ],
  alg2: [
    ['Equations & Functions Review', ['piecewise', 'abs-eq', 'sys3']],
    ['Quadratics & Complex Numbers', ['vertex-form', 'quad-ineq', 'complex', 'complex-div', 'complex-roots', 'powers-i']],
    ['Polynomial Functions', ['end-behavior', 'poly-zeros', 'remainder', 'rem-thm']],
    ['Solving Polynomial Equations', ['rational-root', 'sum-cubes', 'poly-solve']],
    ['Radicals & Rational Exponents', ['rational-exp', 'simplify-rad', 'rad-ops', 'radical-eq']],
    ['Functions & Inverses', ['func-ops', 'composition', 'inverse', 'transform-parent']],
    ['Exponential Functions', ['exp-growth', 'compound', 'e-base']],
    ['Logarithms', ['log-eval', 'log-props', 'change-base', 'exp-eq', 'log-eq']],
    ['Rational Functions', ['rat-simplify', 'rat-ops', 'rat-eq', 'asymptotes']],
    ['Sequences & Series', ['arithmetic', 'arith-series', 'geometric', 'sigma']],
    ['Probability & Statistics', ['counting', 'perm-comb', 'prob-rules', 'cond-prob', 'normal']]
  ],
  precalc: [
    ['Functions & Rates of Change', ['domain', 'transformations', 'even-odd', 'increasing', 'ap-rates']],
    ['Polynomial Functions', ['multiplicity', 'synth-div', 'poly-ineq', 'binomial']],
    ['Rational Functions & Modeling', ['rational', 'holes', 'slant', 'limits-intro', 'one-sided', 'model-select']],
    ['Sequences & Exponential Functions', ['seq-recursive', 'seq-models', 'inf-geo', 'exp-model']],
    ['Logarithmic Functions & Data', ['log-domain', 'exp-log-eq', 'log-model', 'semi-log', 'residuals']],
    ['Angles, the Unit Circle & Sinusoids', ['radians', 'arc-length', 'ref-angle', 'unit-circle', 'trig-graphs', 'period-amp', 'sinusoid-model']],
    ['Tangent, Inverse Trig & Identities', ['tan-graphs', 'inverse-trig', 'identities', 'sum-diff', 'double-angle', 'trig-eq']],
    ['Polar Functions', ['polar', 'polar-convert', 'polar-graphs', 'polar-rates', 'complex-polar']],
    ['Parametric Functions & Conics', ['parametric', 'parabola-focus', 'ellipse', 'hyperbola', 'conics']],
    ['Vectors & Triangles', ['vectors', 'dot-product', 'law-sines-cosines', 'tri-area']],
    ['Matrices', ['matrices', 'determinant', 'matrix-mult', 'matrix-transform']]
  ],
  calcab: [
    ['Limits & Continuity', ['limits', 'limit-laws', 'squeeze', 'limits-inf', 'continuity', 'disc-types', 'ivt']],
    ['Differentiation: Definition & Basic Rules', ['deriv-def', 'avg-inst', 'power-rule', 'product-quotient', 'transcendental', 'tangent', 'differentiability']],
    ['Composite, Implicit & Inverse Functions', ['chain-rule', 'implicit', 'inverse-deriv', 'inv-trig-deriv', 'higher-order']],
    ['Contextual Applications of Differentiation', ['motion', 'rates-context', 'related-rates', 'linearization']],
    ['Analytical Applications of Differentiation', ['mvt', 'evt', 'extrema', 'inc-dec', 'concavity', 'optimization']],
    ['Integration & Accumulation of Change', ['riemann', 'trapezoid', 'ftc', 'antiderivatives', 'definite', 'def-props', 'u-sub']],
    ['Differential Equations', ['slope-field', 'separable', 'exp-growth-de']],
    ['Applications of Integration', ['avg-value', 'accumulation', 'area-between', 'volume-disc', 'volume-cross']]
  ],
  calcbc: [
    ['Limits, Growth & L\'Hôpital', ['lhopital', 'indeterminate', 'growth-rates', 'log-diff']],
    ['Integration Techniques', ['parts', 'tabular', 'trig-integrals', 'trig-sub', 'partial-fractions', 'technique']],
    ['Improper Integrals', ['improper', 'improper-compare']],
    ['Applications of Integration', ['arc-length', 'shells']],
    ['Differential Equations', ['euler', 'cooling', 'logistic']],
    ['Parametric Equations & Vectors', ['parametric', 'param-second', 'param-speed', 'vector-motion']],
    ['Polar Curves', ['polar-deriv', 'polar-area', 'polar-between']],
    ['Sequences & Series Tests', ['sequences', 'nth-term', 'geo-series', 'telescoping', 'p-series', 'comparison', 'ratio-test', 'alt-series', 'abs-cond', 'convergence']],
    ['Power Series', ['radius', 'interval', 'series-ops']],
    ['Taylor & Maclaurin Series', ['taylor', 'maclaurin', 'taylor-approx', 'known-sums', 'lagrange']]
  ],
  // Follows the AP framework first tested in May 2027, one topic for each of its 55 topics.
  stats: [
    ['Displaying Data', ['intro', 'variables', 'freq-table', 'bar-pie', 'histograms']],
    ['Describing Data', ['shape', 'summary-stats', 'boxplots', 'z-scores']],
    ['Collecting Data', ['investigative', 'sampling', 'bias', 'experiments']],
    ['Two-Way Tables & Probability', ['two-way-tables', 'joint-marginal', 'simulation', 'probability', 'mutually-exclusive', 'conditional-prob', 'independence']],
    ['Random Variables & Distributions', ['random-variables', 'expected-value', 'binomial', 'normal', 'clt']],
    ['Estimating a Proportion', ['estimators', 'phat-dist', 'ci-prop', 'ci-prop-claim']],
    ['Testing a Proportion', ['test-prop-setup', 'p-values', 'test-prop', 'errors-power']],
    ['Comparing Two Proportions', ['diff-prop-dist', 'ci-diff-prop', 'ci-diff-prop-claim', 'test-diff-prop-setup', 'test-diff-prop']],
    ['Chi-Square Tests', ['chi-setup', 'chi-test']],
    ['Inference for One Mean', ['xbar-dist', 'ci-mean', 'ci-mean-claim', 'test-mean-setup', 'test-mean']],
    ['Comparing Two Means', ['diff-mean-dist', 'ci-diff-mean', 'ci-diff-mean-claim', 'test-diff-mean-setup', 'test-diff-mean']],
    ['Regression', ['scatterplots', 'correlation', 'regression', 'residuals', 'least-squares']]
  ]
};
