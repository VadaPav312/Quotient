// Checks a page of working without any AI: used when there's no connection, or
// when the cloud AI can't answer. InkNet reads the ink (inkread.js); this file
// does the maths, by comparing every line with the one before it.
//
// It returns the same shape as the AI, so the page draws both the same way. It
// only says "mistake" when the maths proves it AND the reading is clear. When it
// can't tell, it says so.
import { parseLine, diagnose, varsOf, same, roots, linear, fnOf, neat, numTex, texOf, TITLES } from './mistakes.js';

const M = () => globalThis.math, near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const REL = /\\leq?(?![a-zA-Z])|\\geq?(?![a-zA-Z])|<|>|≤|≥/, CLEAR = 0.5;
const minus = (L, R) => M().parse(`(${L}) - (${R})`);

// One line → what it says: an equation, an expression, a list of answers, an inequality or a derivative.
export function read(tex) {
  const s = String(tex || '').replace(/\$/g, '').replace(/^\s*=\s*/, '').replace(/\\(text|mathrm)\s*\{\s*(or|and)\s*\}/g, ',').trim();
  if (!s) return null;
  const rel = s.match(REL);
  if (rel) {
    const [a, b, more] = s.split(new RegExp(REL.source)), L = parseLine(a), R = parseLine(b);
    if (more !== undefined || !L || !R || L.sides.length > 1 || R.sides.length > 1) return null;
    const l = L.sides[0], r = R.sides[0], v = varsOf(l, r), k = v.length === 1 && linear(minus(l, r), v[0]);
    if (!k || !k[0]) return null;
    const less = /l|<|≤/.test(rel[0].replace('\\', '')) !== k[0] < 0;
    return { kind: 'range', v: v[0], at: -k[1] / k[0], less, open: /^[<>]$/.test(rel[0]), done: l.isSymbolNode && !varsOf(r).length, sides: [l, r] };
  }
  const parts = s.split(/,/).flatMap((p) => (/\\pm|±/.test(p) ? ['+', '-'].map((k) => p.replace(/\\pm|±/, k)) : [p])).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1) { // x = 2, x = −3
    const name = parts[0].match(/^([a-z])\s*=/)?.[1], vals = parts.map((p) => parseLine(p)).map((p) => (p && !varsOf(p.sides.at(-1)).length ? p.sides.at(-1).compile().evaluate() : NaN));
    return name && vals.every(Number.isFinite) ? { kind: 'answers', v: name, vals, done: true } : null;
  }
  const p = parseLine(s);
  if (!p) return null;
  const v = varsOf(...p.sides);
  if (p.deriv || p.dx[0]) return { kind: 'deriv', ...p, v: v[0] };
  if (p.sides.length === 1) return { kind: 'expr', ...p, v: v[0] };
  if (p.sides.length > 2 || !v.length || same(...p.sides)) return { kind: 'chain', ...p, v: v[0] };
  const [l, r] = p.sides, solved = l.isSymbolNode && !varsOf(r).length;
  return { kind: 'eq', ...p, v: v[0], vars: v.length, done: solved, ...(solved ? { vals: [r.compile().evaluate()] } : {}) };
}
const answers = (x) => (x.vals ? x.vals : x.kind === 'eq' && x.vars === 1 ? roots(...x.sides, x.v) : null);
const list = (v, a) => a.map((k) => `${v} = ${numTex(k)}`).join(',\\ ');

// Is this line what the one before it says? → { ok } | { lost } | { bad, d } | { unsure }
function follows(a, b, texA, texB) {
  const named = () => diagnose(texA, texB);
  if (b.kind === 'deriv') { const f = b.dx?.[0] || a; if (!f) return { unsure: 1 }; const d = named(); return d ? { bad: 1, d } : { ok: 1 }; }
  if (a.kind === 'range' || b.kind === 'range') {
    if (a.kind !== b.kind || a.v !== b.v) return { unsure: 1 };
    if (!near(a.at, b.at)) return { bad: 1, why: `The line above means $${a.v}$ is ${a.less ? 'below' : 'above'} $${numTex(a.at)}$.` };
    return a.less !== b.less ? { bad: 1, why: 'Multiplying or dividing by a negative number flips the inequality sign.' } : a.open !== b.open ? { bad: 1, why: 'Keep the "or equal to" the same as in the line above.' } : { ok: 1 };
  }
  const A = answers(a), B = answers(b);
  if (A && B && a.v === b.v) {
    if (!A.length || !B.length) return a.sides && b.sides && scaled(a, b) ? { ok: 1 } : { unsure: 1 };
    const extra = B.filter((x) => !A.some((y) => near(x, y))), lost = A.filter((y) => !B.some((x) => near(x, y)));
    if (extra.length) return { bad: 1, d: named(), extra: extra[0], A };
    return lost.length ? { lost, v: a.v } : { ok: 1 };
  }
  if (a.kind === 'eq' && b.kind === 'eq') return scaled(a, b) ? { ok: 1 } : { unsure: 1 };
  const from = a.sides?.at(-1), to = b.sides?.[0];
  if (!from || !to || a.kind === 'eq' || b.kind === 'eq' || a.kind === 'deriv') return { unsure: 1 };
  if (varsOf(from).join() !== varsOf(to).join() && varsOf(from).length && varsOf(to).length) return { unsure: 1 };
  return same(from, to) ? { ok: 1 } : { bad: 1, d: named(), from };
}
function scaled(a, b) { // same equation, multiplied through by a number
  const f = minus(...a.sides).compile(), g = minus(...b.sides).compile(), vs = [...new Set([...varsOf(...a.sides), ...varsOf(...b.sides)])]; let k = null, n = 0;
  for (const p of [1.3, 2.7, 0.45, 3.6, -0.9]) {
    const at = Object.fromEntries(vs.map((v, i) => [v, p + i * 0.77])); let x, y;
    try { x = f.evaluate(at); y = g.evaluate(at); } catch { return false; }
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x + y)) continue;
    if (Math.abs(x) < 1e-9) { if (Math.abs(y) > 1e-9) return false; continue; }
    if (k == null) k = y / x; else if (!near(k, y / x)) return false;
    n++;
  }
  return n >= 3 && Math.abs(k) > 1e-9;
}
// Inside one line: does each side equal the next?
function insideOf(x, tex) {
  if (x.kind === 'chain') for (let i = 1; i < x.sides.length; i++) if (!same(x.sides[i - 1], x.sides[i])) return { bad: 1, d: diagnose('', tex), from: x.sides[i - 1] };
  // (x+3)² = x² + 9 on its own could be an equation to solve; it's only a mistake when it matches a known wrong rule.
  if (x.kind === 'eq' && !x.done) { const d = diagnose('', tex); if (d && !['graph', 'balance'].includes(d.id)) return { bad: 1, d }; }
  return null;
}
function plain(r, b) { // one sentence saying what's wrong, with proof
  if (r.why) return r.why;
  const t = r.d && !['graph', 'balance'].includes(r.d.id) ? `${TITLES[r.d.id]}. ` : '';
  if (r.extra != null) return `${t}$${b.v} = ${numTex(r.extra)}$ doesn't work in the line above. That line gives $${list(b.v, r.A)}$.`;
  if (r.d?.truth && r.d.truth.isNode && r.d.deriv) return `${t}The derivative is $${neat(r.d.truth)}$.`;
  return r.from ? `${t}This should equal $${neat(r.from)}$.` : `${t || 'This doesn\'t follow from the line above.'}`;
}

// lines: [{ tex, sure, box }] top to bottom. problem: typed text, or ''.
export function checkLines(problem, lines) {
  const given = read(problem); let prev = given && { x: given, tex: problem, sure: 1 }, start = prev;
  const steps = lines.map(({ tex, sure, box }) => {
    const x = read(tex), out = (status, comment = '') => ({ work: tex, status, comment, box });
    if (!x) return out('warning', sure < CLEAR ? "I couldn't read this line clearly." : "I can read this line, but I can't check this kind of maths offline.");
    const inner = insideOf(x, tex), before = prev; let r = inner;
    if (!r && before) { r = follows(before.x, x, before.tex, tex); if (x.kind === 'chain' && r.unsure) r = { ok: 1 }; }
    if (!start) start = { x, tex };
    prev = { x, tex, sure };
    if (!r) return out('ok', before ? '' : 'The starting point.');
    if (r.bad) return Math.min(sure, inner ? 1 : before.sure) < CLEAR ? out('warning', `I read this as $${tex}$. If that's right, it doesn't follow from the line above.`) : out('error', plain(r, x));
    if (r.lost) return out('warning', `This works, but there's another answer too: $${list(r.v, r.lost)}$.`);
    return r.unsure ? out('warning', "I couldn't tell if this follows from the line above.") : out('ok');
  });
  const bad = steps.findIndex((s) => s.status === 'error'), warn = steps.some((s) => s.status === 'warning'), last = prev?.x;
  const ended = !!last && (last.done || last.kind === 'chain' || (['expr', 'deriv'].includes(last.kind) && steps.length > (given ? 0 : 1)));
  const verdict = !steps.length || steps.every((s) => s.status === 'warning') ? 'unreadable' : bad >= 0 ? 'mistakes' : ended && !warn ? 'correct' : 'incomplete';
  const summary = { mistakes: `Line ${bad + 1} doesn't match the line before it.`, correct: 'Every line follows from the one before it.', incomplete: warn ? 'Nothing here is wrong for certain, but some lines need a second look.' : 'So far, every line follows from the one before it. Keep going.', unreadable: 'Try writing a little larger, with space between the lines.' }[verdict];
  return { problem: problem || '', verdict, summary, steps, correctAnswer: verdict === 'mistakes' ? answerTo(start?.x) : '', by: 'device' };
}
function answerTo(x) {
  if (!x) return '';
  if (x.kind === 'range') return `${x.v} ${x.less ? (x.open ? '<' : '\\le') : x.open ? '>' : '\\ge'} ${numTex(x.at)}`;
  const a = answers(x);
  if (a) return a.length ? list(x.v, a) : '';
  if (x.kind === 'expr' || x.kind === 'chain') { const n = x.sides[0], v = fnOf(n)(0); return varsOf(n).length ? neat(n) : Number.isFinite(v) ? numTex(v) : texOf(n); }
  return '';
}

// ── Learning a student's handwriting, quietly ────────────────────────────
// When the cloud AI does answer, it has read the same ink. Where the two
// readings line up symbol by symbol, any symbol InkNet got wrong becomes a
// training example, so reading offline gets better at this person's writing.
const TOKEN = { '\\cdot': 'dot', '\\times': 'dot', '\\pi': 'pi', '\\theta': 'theta', '\\int': 'int', '\\sum': 'sum', '\\infty': 'inf', '\\pm': 'pm', '\\le': '<=', '\\leq': '<=', '\\ge': '>=', '\\geq': '>=', '\\div': 'div', '\\sqrt': 'sqrt', '.': 'dot' };
export function tokens(tex) {
  const out = [];
  for (const [t] of String(tex).replace(/\$|\\(left|right|displaystyle|[dt]?frac|,|;|!|quad)(?![a-zA-Z])|\\[,;! ]/g, ' ').matchAll(/\\[a-zA-Z]+|[^\s{}^_\\]/g)) {
    if (TOKEN[t]) out.push(TOKEN[t]); else if (/^\\(sin|cos|tan|log|ln)$/.test(t)) out.push(...t.slice(1)); else if (t[0] === '\\') return null; else out.push(t);
  }
  return out;
}
export function lessons(net, rows, works) {
  if (rows.length !== works.length) return [];
  return rows.flatMap((row, i) => {
    const want = tokens(works[i]), got = row.symbols;
    if (!want || want.length !== got.length) return [];
    const off = got.map((s, k) => [s, want[k]]).filter(([s, w]) => s.label !== w);
    // Mostly the same line, and InkNet thought the right symbol was at least possible.
    return off.length > Math.max(1, want.length * 0.34) ? [] : off.filter(([s, w]) => s.ink && net.classes.includes(w) && (s.raw?.[w] || 0) > 0.002).map(([s, w]) => ({ label: w, ink: s.ink() }));
  }).slice(0, 12);
}
export async function study(net, samples) {
  if (!samples.length) return false;
  const score = () => net.memory.reduce((n, { x, y }) => { const { z } = net.scores(x); return n + (z.indexOf(Math.max(...z)) === y); }, 0) / net.memory.length;
  const was = net.save(), before = score();
  await net.learn(samples, { steps: 60, rate: 0.015, onStep: (_, k) => (k % 6 ? null : new Promise((r) => setTimeout(r, 4))) });
  if (score() < before - 0.02) { net.restore(was); return false; } // it forgot something: undo
  net.version++;
  return true;
}
