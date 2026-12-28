// Grading on the server. Students' browsers never get the answer key for
// assigned work, so every mark is decided here.
import { create, all } from 'mathjs';
import { check } from '../public/assets/js/check.js';
import { topicById, generate } from '../public/assets/js/topics/index.js';

const math = create(all, { predictable: false });
// What a student types is parsed first and only runs if it is plain arithmetic:
// known functions, one-letter variables and nothing that can take long.
const FUNCS = new Set(['sqrt', 'cbrt', 'nthRoot', 'abs', 'exp', 'log', 'log10', 'log2', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh']);
const NAMES = new Set(['pi', 'Infinity', 'e', 'i', ...FUNCS]);
const OPS = new Set(['+', '-', '*', '/', '^', '!']);
const extra = { arcsin: math.asin, arccos: math.acos, arctan: math.atan };
export function safeParse(src) {
  if (String(src).length > 300) throw new Error('too long');
  const node = math.parse(String(src));
  let n = 0;
  node.traverse((x) => {
    if (++n > 150) throw new Error('too big');
    const fine = x.isConstantNode ? typeof x.value === 'number'
      : x.isParenthesisNode ? true
      : x.isSymbolNode ? NAMES.has(x.name) || /^[a-zA-Z]$/.test(x.name)
      : x.isOperatorNode ? OPS.has(x.op)
      : x.isFunctionNode ? x.fn.isSymbolNode && FUNCS.has(x.fn.name) : false;
    if (!fine) throw new Error('not allowed');
  });
  return node;
}
globalThis.math = { evaluate: (s, scope = {}) => safeParse(s).compile().evaluate({ ...extra, ...scope }), complex: math.complex };

// "$1,250" and "45%" are how people write numbers; the checker wants 1250 and 45.
const plain = (s) => { const t = String(s ?? '').trim(); return /^-?\$?-?\d{1,3}(,\d{3})+(\.\d+)?%?$|^-?\$\s?-?[\d.]+$|^-?[\d./ ]+%$/.test(t) ? t.replace(/[$,%\s]/g, '') : t; };

// Works out how to compare with the answer a teacher typed. "|" separates
// answers that all count.
export function specFor(answer) {
  const a = plain(answer);
  const body = a.replace(/^\s*[a-z](\([a-z]\))?\s*=\s*/i, '');
  if (/^[a-zA-Z]$/.test(a)) return { type: 'text', value: a };
  const inner = /^\(.*,.*\)$/.test(body) ? body.slice(1, -1) : null;
  const parts = (inner ?? body).split(',').map((x) => x.trim());
  const value = (s) => { try { const v = globalThis.math.evaluate(s.replace(/π/g, 'pi').replace(/−/g, '-')); return typeof v === 'number' && Number.isFinite(v) ? v : null; } catch { return null; } };
  if (parts.length > 1) return parts.every((p) => value(p) != null) ? { type: inner != null ? 'tuple' : 'set', value: body } : { type: 'text', value: a };
  if (value(body) != null) {
    const dec = (body.match(/^-?\d*\.(\d+)$/) || [])[1];
    return { type: 'num', value: body, ...(dec?.length >= 2 ? { atol: 0.5 * 10 ** -dec.length + 1e-9 } : {}) }; // a rounded key accepts the exact value
  }
  try {
    const vars = new Set();
    safeParse(body.replace(/π/g, 'pi')).traverse((x) => { if (x.isSymbolNode && !NAMES.has(x.name)) vars.add(x.name); });
    if (vars.size) return { type: 'expr', value: body, vars: [...vars] };
  } catch { /* words */ }
  return { type: 'text', value: a };
}
const rightTyped = (given, answer) => String(answer).split('|').map((a) => a.trim()).filter(Boolean).some((a) => check(plain(given), specFor(a)));

export const makeBank = (t, seed, d) => {
  const topic = topicById(t);
  if (!topic) throw new Error('unknown topic');
  const { q, a, key, choices, steps, hint, ans } = generate(topic, seed, d);
  return { q, a, key, choices, steps, hint, ans };
};

// One question's answer type for this assignment: 'choice', 'input' or 'written'.
export const modeOf = (q, typed) => (q.src === 'own' ? (q.kind === 'typed' ? 'input' : q.kind) : typed && q.p.ans && q.p.ans.type !== 'choice' ? 'input' : 'choice');

// Points earned, or null when a teacher has to read it.
export function mark(q, given, typed) {
  const mode = modeOf(q, typed);
  if (!String(given ?? '').trim()) return 0;
  if (mode === 'written') return null;
  let ok = false;
  try {
    if (mode === 'choice') ok = q.src === 'own' ? Number(given) === q.correct : q.p.choices[Number(given)] === q.p.key;
    else ok = q.src === 'own' ? rightTyped(given, q.answer) : check(plain(given), q.p.ans);
  } catch { ok = false; }
  return ok ? q.pts : 0;
}

// Live events: a typed answer against one right (or known wrong) answer.
export function grade(given, answer, type = '') {
  try { return type ? check(plain(given), { type, value: answer }) : rightTyped(given, answer); } catch { return false; }
}
