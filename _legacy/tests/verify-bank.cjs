/* Verify generated unit-test banks: loads each tests/<course>/u*.html,
 * extracts the testBank JSON, and checks every question/answer. Also ports
 * MA_FMT.normalizeAnswer to catch answers that won't grade cleanly.
 *
 * Run:  node tests/verify-bank.cjs
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DIRS = ['precalc', 'calc'];
const ROOT = path.join(__dirname, '..');

/* Port of MA_FMT.normalizeAnswer (answer-space canonicalization). */
function numericValue(t) {
  if (/^-?\d+(\.\d+)?$/.test(t) || /^-?\.\d+$/.test(t)) return trimNum(parseFloat(t));
  const m = t.match(/^(-?\d+)\/(-?\d+)$/);
  if (m) {
    const d = parseInt(m[2], 10);
    if (d === 0) return null;
    return trimNum(parseInt(m[1], 10) / d);
  }
  return null;
}
function trimNum(v) { return isFinite(v) ? String(Math.round(v * 1e4) / 1e4) : null; }
function normalizeAnswer(s) {
  let t = String(s == null ? '' : s).toLowerCase().trim();
  t = t.replace(/\$+/g, '');
  t = t.replace(/\\left|\\right|\\,|\\;|\\!|\\ |\\quad|\\qquad/g, '');
  t = t.replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
  t = t.replace(/\\sqrt\s*\{([^{}]+)\}/g, 'sqrt($1)');
  t = t.replace(/\\cdot|\\times|\\ast|·|×/g, '*');
  t = t.replace(/\\div|÷/g, '/');
  t = t.replace(/\\pi|π/g, 'pi');
  t = t.replace(/\\le(q)?\b/g, '<=').replace(/\\ge(q)?\b/g, '>=').replace(/\\neq\b/g, '!=');
  t = t.replace(/\^\s*\{([^{}]+)\}/g, '^$1');
  t = t.replace(/\\[a-z]+/g, '');
  t = t.replace(/[{}]/g, '');
  t = t.replace(/√/g, 'sqrt');
  t = t.replace(/\s+/g, '');
  t = t.replace(/^\+/, '');
  t = t.replace(/\*/g, '');
  t = t.replace(/^[a-z]=/, '');
  const num = numericValue(t);
  if (num !== null) t = num;
  return t;
}

function extractBank(html) {
  const m = html.match(/const testBank = (\[[\s\S]*\]);\s*<\/script>/);
  if (!m) return null;
  return JSON.parse(m[1]);
}

let totalVersions = 0, totalQ = 0, errors = 0;
const samples = [];

for (const dir of DIRS) {
  const folder = path.join(ROOT, 'tests', dir);
  const files = fs.readdirSync(folder).filter(f => /^u\d+\.html$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
  for (const f of files) {
    const html = fs.readFileSync(path.join(folder, f), 'utf8');
    const bank = extractBank(html);
    if (!bank) { console.error('✗', dir + '/' + f, '— no testBank found'); errors++; continue; }
    if (bank.length !== 10) { console.error('✗', dir + '/' + f, '— expected 10 versions, got', bank.length); errors++; continue; }
    const sizes = new Set(bank.map(v => v.questions.length));
    if (sizes.size !== 1) { console.error('✗', dir + '/' + f, '— inconsistent question counts:', [...sizes].join(',')); errors++; continue; }

    // Variety check: between any two versions, shared question texts must stay
    // within tolerance. Unlike the generator (which knows the spec), the bank
    // alone can't see static builders — instead measure how many question
    // positions are constant across ALL 10 versions (those repeat by design)
    // and allow a small margin above that floor.
    const consts = bank[0].questions.filter((q, k) =>
      bank.every(ver => ver.questions[k].q === q.q)).length;
    const TOL = consts + 2;
    for (let i = 0; i < bank.length; i++) {
      for (let j = i + 1; j < bank.length; j++) {
        const A = bank[i].questions.map(q => q.q), B = bank[j].questions.map(q => q.q);
        const shared = A.filter((t, k) => t === B[k]).length;
        if (shared > TOL) {
          errors++;
          console.error('  ✗', dir + '/' + f, 'versions', i, 'vs', j, '—', shared, 'identical questions (floor ' + consts + ', tolerance ' + TOL + ')');
        }
      }
    }

    for (const ver of bank) {
      totalVersions++;
      for (const q of ver.questions) {
        totalQ++;
        const probs = [];
        if (!q.q || typeof q.q !== 'string') probs.push('missing question text');
        if (!q.a || typeof q.a !== 'string') probs.push('missing answer');
        else {
          const la = normalizeAnswer(q.a);
          if (!la) probs.push('answer normalizes to empty');
          if (/placeholder|TODO|lorem|XXX/i.test(q.a)) probs.push('placeholder answer');
          if (q.a.length > 90) probs.push('answer too long (' + q.a.length + ' chars): ' + q.a.slice(0, 60) + '…');
          if (/\bNaN\b|\bundefined\b/i.test(q.a)) probs.push('NaN/undefined in answer: ' + q.a);
        }
        if (!['easy', 'moderate', 'hard'].includes(q.d)) probs.push('bad difficulty: ' + q.d);
        if (probs.length) {
          errors++;
          console.error('  ✗', dir + '/' + f, ver.id, 'Q:', String(q.q).slice(0, 70), '⇒', probs.join('; '));
        }
      }
    }
    const mix = bank[0].questions.reduce((m, q) => { m[q.d] = (m[q.d] || 0) + 1; return m; }, {});
    console.log('✓', dir + '/' + f, '—', bank.length, 'versions ×', bank[0].questions.length, 'q', JSON.stringify(mix));
  }
}

console.log('\nVersions:', totalVersions, '| Questions:', totalQ);
if (errors) { console.error('ERRORS:', errors); process.exit(1); }
console.log('All checks passed ✓');
