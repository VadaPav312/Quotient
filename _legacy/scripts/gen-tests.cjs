/* Generator: builds 20 subfolder test pages (tests/precalc/u1..10.html,
 * tests/calc/u1..10.html). Each page contains 10 full-length versions (A–J),
 * each with 20 questions (6 easy, 8 moderate, 6 hard). All answers are
 * computed independently from the question text via question.mk.
 *
 * Run:  node scripts/gen-tests.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

/* ───────────────────────── helpers ───────────────────────── */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
function sgn(n) { return n >= 0 ? '+' + n : String(n); }               // "+3" / "-3"
function signedTex(n) { return (n < 0 ? '-' : '+') + Math.abs(n); }     // tex separator
function coeffStr(n, v) {                                               // "3x", "-x", "x"
  if (n === 0) return '';
  if (n === 1) return v;
  if (n === -1) return '-' + v;
  return n + v;
}
function frac(a, b) {                                                   // reduced "12/8" -> "3/2"
  if (b < 0) { a = -a; b = -b; }
  const g = gcd(a, b);
  a /= g; b /= g;
  return (b === 1) ? String(a) : a + '/' + b;
}
function fracTex(a, b) {
  if (b < 0) { a = -a; b = -b; }
  const g = gcd(a, b);
  a /= g; b /= g;
  return (b === 1) ? String(a) : '\\frac{' + a + '}{' + b + '}';
}
function mulberry32(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* ───────────────────── page template ─────────────────────── */
function makeR(seed, qIdx) {
  let s = (seed * 7919 + qIdx * 15485863) | 0;
  const rnd = mulberry32(s);
  return {
    int: (lo, hi) => Math.floor(rnd() * (hi - lo + 1)) + lo,
    nz: (lo, hi) => { let v = 0; while (v === 0) v = Math.floor(rnd() * (hi - lo + 1)) + lo; return v; },
    pick: (arr) => arr[Math.floor(rnd() * arr.length)]
  };
}

/* Builds a single question (position k) for unit `u` from a seed. */
function buildOne(u, seed, k) {
  const r = makeR(seed, k);
  const spec = u.builders[k](r);    // { q, d, a }
  return { q: spec.q, a: String(spec.a), d: spec.d };
}

/* Each unit spec:
 *   id, title, course ('precalc'|'calc'), difficulty mix constant,
 *   questions: array of 10 question-builders (index = qIdx).
 *     Each builder (r) returns ONE question template; the generator instantiates
 *     it 10 times (once per version) with fresh parameters, then computes the
 *     answer via the returned .a and .mk.
 * A builder returns: { q, a, d } where a may be a string or { value, mk } —
 * `mk` is a pure function(value) -> typed answer string (never derived from q). */
const SPECS = require('./test-specs.cjs');
const UNITS = SPECS.ALL_UNITS;

/* ───────────────────── page template ─────────────────────── */
function pageFor(u) {
  const versions = [];
  // Variety strategy: identify fully static builders (identical text for any
  // seed — static concept-questions repeat across versions by design), then
  // make every NON-static position's text unique across all 10 versions by
  // re-rolling just that position whenever it duplicates an earlier version.
  // Result: any two versions share at most the static positions.
  const staticPos = new Set();
  u.builders.forEach((build, k) => {
    const texts = new Set();
    for (let s = 1; s <= 8; s++) texts.add(build(makeR(s, k)).q);
    if (texts.size === 1) staticPos.add(k);
  });
  for (let v = 0; v < 10; v++) {
    const base = u.seeds[v] | 0;
    const questions = u.builders.map((build, k) => {
      let off = 0;
      let q = buildOne(u, base, k);
      while (!staticPos.has(k) && off <= 500 && versions.some(prev => prev.questions[k].q === q.q)) {
        off++;
        q = buildOne(u, (base + off * 7907) | 0, k);
      }
      if (off > 500) console.warn('  ! ' + u.course + '-u' + u.id + ' v' + v + ' q' + k + ': could not diversify text');
      return q;
    });
    versions.push({
      id: 'Test Version ' + String.fromCharCode(65 + v) + '-0' + (v + 1),
      title: u.title,
      questions
    });
  }

  const bankRaw = JSON.stringify(versions, null, 1);
  const courseLabel = u.course === 'precalc' ? 'Precalculus' : 'Calculus';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${courseLabel} Unit ${u.id} Practice Test | MathAssist</title>
  <script src="../profile.js"></script>
  <script src="../math-format.js" defer></script>
  <script src="../test-shell.js" defer></script>
  <link rel="stylesheet" href="../shared-test.css">
  <style>#ma-version-hint{text-align:center;color:#94a3b8;font-size:.85rem;margin-bottom:.8rem}</style>
</head>
<body>
  <header>
    <a href="../index.html" class="logo"><span class="logo-text">MathAssist</span></a>
    <nav><a href="../tests.html" class="ma-quit-test" id="ma-quit-test">Quit Test</a></nav>
  </header>

  <div class="container">
    <div class="test-info">
      <h1 id="unit-title">${u.title}</h1>
      <p id="test-id" data-course="${courseLabel}" data-unit="${u.id}">${courseLabel} · Unit ${u.id} · Version :</p>
    </div>
    <div id="quiz-container"></div>
    <button id="submit-btn">Finish &amp; Grade</button>
    <div id="animation-zone">
      <div id="score-val" class="score-display"></div>
      <div id="feedback-msg" class="feedback-text"></div>
    </div>
  </div>

  <script>
    const testBank = ${bankRaw};
  </script>
</body>
</html>
`;
}

/* ─────────────────────── build all ───────────────────────── */
const OUT = {
  precalc: path.join(__dirname, '..', 'tests', 'precalc'),
  calc: path.join(__dirname, '..', 'tests', 'calc')
};
Object.values(OUT).forEach(d => fs.mkdirSync(d, { recursive: true }));

let totalQ = 0;
for (const u of UNITS) {
  const html = pageFor(u);
  const file = path.join(OUT[u.course], 'u' + u.id + '.html');
  fs.writeFileSync(file, html);
  totalQ += u.builders.length * 10;
  console.log('✓', file, '(' + u.builders.length + '×10 questions)');
}
console.log('Total questions:', totalQ);
