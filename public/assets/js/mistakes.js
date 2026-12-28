// The mistake engine: works out which wrong rule a student followed.
//
// Wrong answers are rarely random. Each rule below is a common misconception
// written as a rewrite ("square each part separately"). diagnose() applies every
// rule to the line before and looks for one that gives exactly what the student
// wrote. There is no AI here: a match means that rule reproduces their line.
// Needs math.js as globalThis.math.
const M = () => globalThis.math;

// ── Reading maths: LaTeX or typed text → a math.js expression ────────────
const FN = { sin: 'sin', cos: 'cos', tan: 'tan', sec: 'sec', csc: 'csc', cot: 'cot', ln: 'log', log: 'log10', exp: 'exp', arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
function closing(s, i) { // index of the bracket that closes s[i]
  const o = s[i], c = { '(': ')', '{': '}', '[': ']' }[o];
  for (let d = 0, k = i; k < s.length; k++) { if (s[k] === o) d++; else if (s[k] === c && --d === 0) return k; }
  throw new Error('unclosed');
}
const clean = (s) => String(s ?? '').replace(/\$/g, '').replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4').replace(/π/g, '\\pi ').replace(/√/g, 'sqrt')
  .replace(/\\(left|right|displaystyle|quad|qquad|big|Big)(?![a-zA-Z])|\\[,;:! ]/g, ' ').replace(/\\(cdot|times)(?![a-zA-Z])/g, '*').replace(/\\div(?![a-zA-Z])/g, '/').replace(/\\[dt]frac/g, '\\frac').replace(/\\operatorname/g, '');

export function toExpr(src) {
  const s = clean(src);
  let i = 0;
  const space = () => { while (/\s/.test(s[i] || '')) i++; };
  const group = () => { // {…}, or one character, as LaTeX reads it
    space();
    if (s[i] === '{') { const e = closing(s, i), g = s.slice(i + 1, e); i = e + 1; return toExpr(g); }
    if (s[i] === '\\') return atom();
    return toExpr(s[i++] || '');
  };
  const power = () => {
    space();
    if (s[i] !== '^') return '';
    i++; space();
    let e;
    const num = s.slice(i).match(/^-?\d+(\.\d+)?/);
    if (num) { e = num[0]; i += e.length; } else if (s[i] === '(') e = atom(); else e = group();
    return /^\d+$/.test(e) || /^\(.*\)$/.test(e) ? `^${e}` : `^(${e})`;
  };
  const func = (name) => {
    const p = power();
    space();
    let arg;
    if (s[i] === '(') { const e = closing(s, i); arg = toExpr(s.slice(i + 1, e)); i = e + 1; } else if (s[i] === '{') arg = group(); else { // sin 2x: everything up to the next + or −
      const from = i; let d = 0;
      while (i < s.length && !(d === 0 && /[+\-=,)]/.test(s[i]))) { if ('({['.includes(s[i])) d++; if (')}]'.includes(s[i])) d--; i++; }
      arg = toExpr(s.slice(from, i));
    }
    return p ? `(${name}(${arg})${p})` : `${name}(${arg})`;
  };
  function atom() {
    space();
    const c = s[i];
    let m = s.slice(i).match(/^\d+(\.\d+)?|^\.\d+/);
    if (m) { i += m[0].length; return m[0]; }
    if (c === '(' || c === '[' || c === '{') { const e = closing(s, i), g = s.slice(i + 1, e); i = e + 1; return `(${toExpr(g)})`; }
    if (c === '|') { const e = s.indexOf('|', i + 1); if (e < 0) throw new Error('unclosed'); const g = s.slice(i + 1, e); i = e + 1; return `abs(${toExpr(g)})`; }
    m = s.slice(i).match(/^\\?([a-zA-Z]+)/);
    if (!m) throw new Error(`can't read ${c}`);
    const word = m[1], slash = m[0][0] === '\\';
    if (slash && word === 'frac') { i += 5; const a = group(), b = group(); return `((${a})/(${b}))`; }
    if (word.startsWith('sqrt')) {
      i += slash ? 5 : 4; space();
      if (s[i] === '[') { const e = closing(s, i), k = toExpr(s.slice(i + 1, e)); i = e + 1; return `nthRoot(${group()},${k})`; }
      if (s[i] === '(') { const e = closing(s, i), g = s.slice(i + 1, e); i = e + 1; return `sqrt(${toExpr(g)})`; }
      return `sqrt(${s[i] === '{' || s[i] === '\\' ? group() : atom()})`;
    }
    const f = Object.keys(FN).sort((a, b) => b.length - a.length).find((k) => word.startsWith(k));
    if (f) { i += f.length + (slash ? 1 : 0); return func(FN[f]); }
    if (word.startsWith('pi')) { i += 2 + (slash ? 1 : 0); return 'pi'; }
    if (slash) throw new Error(`can't read \\${word}`);
    i++;
    return c;
  }
  let out = '', was = false; // was: the last thing written was a value, so another value multiplies it
  for (space(); i < s.length; space()) {
    if ('+-*/'.includes(s[i])) { out += s[i++]; was = false; continue; }
    const a = atom() + power();
    out += (was ? '*' : '') + a; was = true;
  }
  if (!out) throw new Error('empty');
  return out;
}

// ── Lines ────────────────────────────────────────────────────────────────
const parse = (e) => M().parse(e);
const read = (src) => { try { const node = parse(toExpr(src)); node.compile(); return node; } catch { return null; } };
function splitEq(s) {
  const out = ['']; let d = 0;
  for (const c of s) { if ('({['.includes(c)) d++; if (')}]'.includes(c)) d--; if (c === '=' && d === 0) out.push(''); else out[out.length - 1] += c; }
  return out;
}
// { sides: [node], deriv } or null. "f(x) =" and "y' =" are labels, not maths.
export function parseLine(line) {
  if (!line) return null;
  let s = String(line);
  const inside = s.match(/\$([^$]+)\$/); // a sentence with maths in it
  if (inside) s = inside[1];
  s = s.replace(/\\(Rightarrow|implies|therefore|to|rightarrow)(?![a-zA-Z])/g, ' ').replace(/\\text\s*\{[^}]*\}/g, ' ').replace(/[.,;:]\s*$/, '')
    .replace(/^\s*(please\s+)?(solve|expand|simplify|multiply|evaluate|differentiate|find|work out|compute|the derivative of|derivative of|for x)\b[: ]*/i, '');
  let deriv = false;
  const sides = [];
  for (let part of splitEq(s)) {
    part = part.trim();
    if (/^([a-zA-Z]\s*(\^\{?\\prime\}?|['′])\s*(\(\s*[a-z]\s*\))?|\\frac\s*\{\s*d\s*[a-z]?\s*\}\s*\{\s*d\s*x\s*\}|d[a-z]?\/dx)$/.test(part)) { deriv = true; continue; }
    if (/^[fgh]\s*\(\s*[a-z]\s*\)$/.test(part)) continue;
    const dx = part.match(/^(?:\\frac\s*\{\s*d\s*\}\s*\{\s*d\s*x\s*\}|d\/dx)\s*(.+)$/);
    if (dx) { const node = read(dx[1]); if (!node) return null; sides.push({ node, d: true }); continue; }
    const node = read(part);
    if (!node) return null;
    sides.push({ node });
  }
  return sides.length ? { sides: sides.map((x) => x.node), dx: sides.map((x) => !!x.d), deriv } : null;
}

// ── Comparing ────────────────────────────────────────────────────────────
const CONST = new Set(['e', 'pi', 'i']);
export function varsOf(...nodes) {
  const v = new Set();
  nodes.forEach((n) => n.traverse((x, path, parent) => { if (x.isSymbolNode && !CONST.has(x.name) && !(parent?.isFunctionNode && path === 'fn')) v.add(x.name); }));
  return [...v];
}
const val = (code, scope) => { try { const v = code.evaluate({ ...scope }); return typeof v === 'number' ? v : NaN; } catch { return NaN; } };
export const fnOf = (node, v = 'x') => { const c = node.compile(); return (x) => val(c, { [v]: x }); };
const near = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const POINTS = [1.3, 2.7, 0.45, 3.6, 5.2, -0.9, -2.2];
export function same(a, b, pts = POINTS) {
  const vars = varsOf(a, b), ca = a.compile(), cb = b.compile();
  let seen = 0;
  for (const p of vars.length ? pts : [1]) {
    const scope = Object.fromEntries(vars.map((v, j) => [v, p + j * 0.71]));
    const x = val(ca, scope), y = val(cb, scope);
    if (!Number.isFinite(x) || !Number.isFinite(y)) { if (Number.isFinite(x) !== Number.isFinite(y) && p > 0) return false; continue; }
    if (!near(x, y)) return false;
    seen++;
  }
  return seen >= (vars.length ? 3 : 1);
}
const num = (node) => (varsOf(node).length ? null : val(node.compile(), {}));
// [a, b] when the node is a·x + b, else null
export function linear(node, v = 'x') {
  if (varsOf(node).some((k) => k !== v)) return null;
  const f = fnOf(node, v), b = f(0), a = f(1) - b;
  return [2, -3, 0.5].every((x) => near(f(x), a * x + b)) ? [snap(a), snap(b)] : null;
}
const snap = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
// Coefficients [c0, c1, …] when the node is a polynomial of degree 4 or less.
export function poly(node, v = 'x') {
  if (varsOf(node).some((k) => k !== v)) return null;
  const f = fnOf(node, v), xs = [0, 1, -1, 2, -2], c = [0, 0, 0, 0, 0];
  xs.forEach((xi, i) => { // Lagrange
    let p = [1], den = 1;
    xs.forEach((xj, j) => { if (i === j) return; den *= xi - xj; const q = Array(p.length + 1).fill(0); p.forEach((a, k) => { q[k + 1] += a; q[k] -= a * xj; }); p = q; });
    p.forEach((a, k) => { c[k] += (a * f(xi)) / den; });
  });
  if (!c.every(Number.isFinite)) return null;
  const at = (x) => c.reduce((s, a, k) => s + a * x ** k, 0);
  if (![3, 0.37, -4.1].every((x) => Math.abs(f(x) - at(x)) < 1e-6 * Math.max(1, Math.abs(at(x))))) return null;
  const r = c.map(snap);
  while (r.length > 1 && Math.abs(r.at(-1)) < 1e-9) r.pop();
  return r;
}

// ── Writing maths back out ───────────────────────────────────────────────
export function numTex(x) {
  if (Number.isInteger(x)) return String(x);
  for (let q = 2; q <= 60; q++) { const p = x * q; if (Math.abs(p - Math.round(p)) < 1e-9) return `${x < 0 ? '-' : ''}\\frac{${Math.abs(Math.round(p))}}{${q}}`; }
  return String(+x.toFixed(2));
}
export function polyTex(c, v = 'x') {
  let s = '';
  for (let k = c.length - 1; k >= 0; k--) {
    if (Math.abs(c[k]) < 1e-9 && (s || k)) continue;
    const a = Math.abs(c[k]), body = k === 0 ? numTex(a) : `${near(a, 1) ? '' : numTex(a)}${v}${k > 1 ? `^{${k}}` : ''}`;
    s += s ? (c[k] < 0 ? ` - ${body}` : ` + ${body}`) : (c[k] < 0 ? `-${body}` : body);
  }
  return s || '0';
}
export function texOf(node) {
  const n = typeof node === 'string' ? parse(node) : node;
  return n.toTex({ parenthesis: 'auto', implicit: 'hide' }).replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/~/g, '').replace(/(\d|\})\s*\\cdot\s*(?=[a-zA-Z\\({])/g, '$1').replace(/([a-z])\s*\\cdot\s*(?=\\left\()/g, '$1');
}
export function neat(node) { // tidy form: a polynomial when it is one
  const vars = varsOf(node), c = vars.length < 2 && poly(node, vars[0] || 'x');
  return c ? polyTex(c, vars[0] || 'x') : texOf(node);
}

// ── The wrong rules ──────────────────────────────────────────────────────
const un = (n) => (n.isParenthesisNode ? un(n.content) : n);
const isOp = (n, op) => n.isOperatorNode && n.op === op && n.args.length === 2;
const str = (n) => `(${n.toString()})`;
const sumOf = (n) => { const u = un(n); return isOp(u, '+') || isOp(u, '-') ? { A: u.args[0], B: u.args[1], s: u.op } : null; };
const flip = (s) => (s === '+' ? '-' : '+');
const baseExp = (n) => { const u = un(n); return isOp(u, '^') ? [un(u.args[0]), num(u.args[1])] : u.isSymbolNode ? [u, 1] : null; };

const RULES = [
  { id: 'square', title: 'Squared each part separately', find(n) {
    if (!isOp(n, '^')) return [];
    const p = num(n.args[1]), t = sumOf(n.args[0]);
    if (!t || !(p === 2 || p === 3)) return [];
    const { A, B, s } = t, out = [{ to: `${str(A)}^${p} ${s} ${str(B)}^${p}`, kept: s }];
    if (s === '-') out.push({ to: `${str(A)}^${p} + ${str(B)}^${p}`, kept: '+' });
    return out.map((o) => ({ ...o, A, B, s, p }));
  } },
  { id: 'negative', title: 'Lost the minus sign', find(n) {
    // P − k(A ± B), or −k(A ± B): the minus belongs to B too.
    let P = null, k = '1', inner;
    if (isOp(n, '-')) { P = n.args[0]; inner = un(n.args[1]); } else if (n.isOperatorNode && n.fn === 'unaryMinus') inner = un(n.args[0]); else if (isOp(n, '*') && num(n.args[0]) < 0) { k = String(-num(n.args[0])); inner = un(n.args[1]); } else return [];
    let t = sumOf(inner);
    if (!t && isOp(inner, '*') && num(inner.args[0]) > 0) { k = String(num(inner.args[0])); t = sumOf(inner.args[1]); }
    if (!t) return [];
    const head = `${P ? str(P) : '0'} - (${k})*${str(t.A)}`;
    return [{ to: `${head} ${t.s} (${k})*${str(t.B)}`, P, k: num(parse(k)), ...t }];
  } },
  { id: 'distribute', title: 'Multiplied only one part', find(n) {
    if (!isOp(n, '*')) return [];
    const out = [];
    for (const [k, r] of [[n.args[0], n.args[1]], [n.args[1], n.args[0]]]) {
      const t = sumOf(r);
      if (!t || sumOf(k)) continue;
      out.push({ to: `${str(k)}*${str(t.A)} ${t.s} ${str(t.B)}`, k, ...t, missed: 'B' }, { to: `${str(t.A)} ${t.s} ${str(k)}*${str(t.B)}`, k, ...t, missed: 'A' });
    }
    return out;
  } },
  { id: 'cancel', title: 'Cancelled part of a sum', find(n) {
    if (!isOp(n, '/')) return [];
    const t = sumOf(n.args[0]), D = un(n.args[1]), d = sumOf(D);
    if (!t) return [];
    const { A, B, s } = t, out = [];
    if (d) { if (same(A, d.A)) out.push({ to: `(0 ${s} ${str(B)})/(0 ${d.s} ${str(d.B)})` }); if (same(B, d.B) && s === d.s) out.push({ to: `${str(A)}/${str(d.A)}` }); return out.map((o) => ({ ...o, ...t, D })); }
    out.push({ to: `${str(A)}/${str(D)} ${s} ${str(B)}`, left: 'B' }, { to: `${str(A)} ${s} ${str(B)}/${str(D)}`, left: 'A' });
    if (same(A, D)) out.push({ to: `0 ${s} ${str(B)}` }, { to: `1 ${s} ${str(B)}` });
    if (same(B, D)) out.push({ to: str(A) });
    return out.map((o) => ({ ...o, ...t, D }));
  } },
  { id: 'root', title: 'Split a square root over a sum', find(n) {
    if (!(n.isFunctionNode && n.fn.name === 'sqrt')) return [];
    const t = sumOf(n.args[0]);
    return t ? [{ to: `sqrt(${t.A}) ${t.s} sqrt(${t.B})`, ...t }] : [];
  } },
  { id: 'fractions', title: 'Added tops and bottoms', find(n) {
    if (!isOp(n, '+') && !isOp(n, '-')) return [];
    const [a, b] = n.args.map(un);
    if (!isOp(a, '/') || !isOp(b, '/')) return [];
    return [{ to: `(${a.args[0]} ${n.op} ${b.args[0]})/(${a.args[1]} ${n.op} ${b.args[1]})`, a, b, s: n.op }];
  } },
  { id: 'powers', title: 'Mixed up the power rules', find(n) {
    if (isOp(n, '*')) {
      const a = baseExp(n.args[0]), b = baseExp(n.args[1]);
      return a && b && a[1] && b[1] && varsOf(a[0]).length && same(a[0], b[0]) ? [{ to: `${str(a[0])}^(${a[1] * b[1]})`, m: a[1], n: b[1], base: a[0], kind: 'times' }] : [];
    }
    if (isOp(n, '^')) {
      const a = baseExp(n.args[0]), e = num(n.args[1]);
      return a && e && a[1] > 1 && varsOf(a[0]).length ? [{ to: `${str(a[0])}^(${a[1] + e})`, m: a[1], n: e, base: a[0], kind: 'power' }] : [];
    }
    return [];
  } }
];
export const TITLES = { ...Object.fromEntries(RULES.map((r) => [r.id, r.title])), chain: 'Forgot the inside derivative', move: 'Moved a term without flipping its sign', oneside: 'Changed only one side', undo: 'Used the wrong opposite', balance: 'The two sides stopped matching', graph: 'These are not equal' };

// Every way one of the wrong rules can rewrite this expression.
export function* wrongs(node) {
  const spots = [];
  node.traverse((n) => { if (n.isOperatorNode || n.isFunctionNode) spots.push(n); });
  for (const spot of spots) for (const r of RULES) for (const hit of r.find(spot)) {
    let to;
    try { to = parse(hit.to); } catch { continue; }
    const whole = spot === node ? to : node.transform((n) => (n === spot ? M().parse(`(${hit.to})`) : n));
    yield { id: r.id, whole, spot, ...hit };
  }
}
function ruleFor(from, claimed) {
  if (same(from, claimed)) return null;
  // √(x²) is read as x, the way students mean it, so roots compare at positive x.
  for (const w of wrongs(from)) if (same(w.whole, claimed, w.id === 'root' ? POINTS.filter((p) => p > 0) : POINTS) && !same(w.whole, from)) return w;
  return null;
}
const derivative = (node) => { try { return M().derivative(node, 'x'); } catch { return null; } };
// A function of k·x + c whose derivative came out without the k.
function chainFor(from, claimed) {
  const truth = derivative(from);
  if (!truth || same(truth, claimed)) return null;
  let found = null;
  from.traverse((n) => {
    if (found) return;
    const inside = n.isFunctionNode ? n.args[0] : isOp(n, '^') ? (num(n.args[1]) != null ? n.args[0] : n.args[1]) : null;
    const l = inside && linear(un(inside));
    if (l && Math.abs(l[0]) > 1e-9 && !near(l[0], 1) && same(truth, parse(`(${l[0]})*(${claimed})`))) found = { id: 'chain', k: l[0], truth, inside: un(inside) };
  });
  return found;
}
// Where L = R holds, between −60 and 60.
export function roots(L, R, v = 'x') {
  const f = fnOf(parse(`(${L}) - (${R})`), v), l = linear(parse(`(${L}) - (${R})`), v);
  if (l) return l[0] ? [snap(-l[1] / l[0])] : [];
  const out = [];
  for (let x = -60; x < 60; x += 0.125) {
    let a = x, b = x + 0.125, fa = f(a);
    const fb = f(b);
    if (fa === 0) { out.push(a); continue; }
    if (!(fa * fb < 0) || Math.abs(fa) > 1e6) continue;
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
    out.push(snap(+a.toFixed(9)));
  }
  return out;
}
const minus = (a, b) => parse(`(${a}) - (${b})`);
const simple = (n) => { const c = poly(n); return c && c.filter((x) => Math.abs(x) > 1e-9).length === 1; };
function equationFor([L, R], [L2, R2]) {
  const v = varsOf(L, R)[0];
  if (!v || varsOf(L, R, L2, R2).length > 1) return null;
  const was = roots(L, R, v), is = roots(L2, R2, v);
  if (!was.length || !is.length || is.every((x) => was.some((y) => near(x, y)))) return null;
  const mine = is.find((x) => !was.some((y) => near(x, y))), truth = was.reduce((a, b) => (Math.abs(b - mine) < Math.abs(a - mine) ? b : a));
  const base = { L, R, L2, R2, v, mine, truth };
  for (const [a, b, side] of [[L, L2, 'left'], [R, R2, 'right']]) {
    const [c, d] = side === 'left' ? [R, R2] : [L, L2];
    const w = same(c, d) && ruleFor(a, b);
    if (w) return { ...w, from: a, to: b, eq: base };
  }
  const dl = minus(L2, L), dr = minus(R2, R), zl = same(dl, parse('0')), zr = same(dr, parse('0'));
  if (!zl && !zr && simple(dl) && same(dl, parse(`-(${dr})`))) return { id: 'move', ...base, moved: neat(simpleSign(dl)) };
  const l = linear(L, v), l2 = linear(L2, v), r = num(R), r2 = num(R2);
  if (l && l2 && r != null && r2 != null && near(l2[0], 1) && l2[1] === 0) {
    if (l[1] === 0 && near(r2, r - l[0])) return { id: 'undo', ...base, why: 'times', k: l[0] };
    if (near(l[0], 1) && l[1] && near(r2, r / l[1])) return { id: 'undo', ...base, why: 'plus', k: l[1] };
  }
  if (zl !== zr && simple(zl ? dr : dl)) return { id: 'oneside', ...base };
  return { id: 'balance', ...base };
}
const simpleSign = (n) => { const c = poly(n); return parse(c.map((a, k) => `${Math.abs(a)}*x^${k}`).join('+')); };

const done = (d, from, to) => ({ ...d, title: TITLES[d.id], from: d.from || from, to: d.to && typeof d.to !== 'string' ? d.to : to });

// before, after: two lines of work (LaTeX or typed). before may be empty when
// the line is a claim on its own, like (x+3)^2 = x^2 + 9. Returns null when
// nothing is wrong or it can't be read.
export function diagnose(before, after) {
  try {
    const B = parseLine(after), A = parseLine(before);
    if (!B) return null;
    const last = B.sides.at(-1);
    if (B.deriv || (B.dx[0] && B.sides.length > 1)) {
      const from = B.dx[0] ? B.sides[0] : A?.sides.at(-1);
      if (!from) return null;
      const hit = chainFor(from, last), truth = derivative(from);
      if (hit) return done(hit, from, last);
      return truth && !same(truth, last) && varsOf(from, last).length === 1 ? done({ id: 'graph', deriv: true, truth }, from, last) : null;
    }
    // Inside the line: a = b
    for (let i = 1; i < B.sides.length; i++) { const w = ruleFor(B.sides[i - 1], B.sides[i]); if (w) return done(w, B.sides[i - 1], B.sides[i]); }
    if (A && A.sides.length === 2 && B.sides.length === 2) { const e = equationFor(A.sides, B.sides); return e && done(e, A.sides[0], B.sides[0]); }
    if (A && (A.sides.length === 1 || B.sides.length === 1)) {
      const from = A.sides.at(-1), to = B.sides[0];
      const w = ruleFor(from, to);
      if (w) return done(w, from, to);
      return !same(from, to) && varsOf(from, to).length <= 1 ? done({ id: 'graph', truth: from }, from, to) : null;
    }
    if (!A && B.sides.length === 2 && !same(...B.sides) && varsOf(...B.sides).length <= 1) return done({ id: 'graph', truth: B.sides[0] }, B.sides[0], B.sides[1]);
    return null;
  } catch (e) { return null; }
}

// A whole page of checked work: the diagnosis for the line the mistake is on.
export function diagnoseWork(problem, steps) {
  const weak = (d) => ['graph', 'balance'].includes(d.id);
  const lines = steps.map((s) => s.work);
  const tryLine = (i) => {
    let fallback = null;
    // Two lines up only when the line between couldn't be read.
    for (const b of [lines[i - 1], i <= 1 ? problem : null, i > 1 && !parseLine(lines[i - 1]) ? lines[i - 2] : null, null]) {
      const d = b == null && i > 0 ? null : diagnose(b, lines[i]);
      if (d && !weak(d)) return d;
      fallback ||= d;
    }
    return fallback;
  };
  const wrong = steps.map((s, i) => (s.status === 'ok' ? -1 : i)).filter((i) => i >= 0);
  let soft = null;
  for (const i of wrong) { const d = tryLine(i); if (d && !weak(d)) return { line: i, d }; if (d) soft ||= { line: i, d }; }
  // The AI sometimes marks the line after the slip: look for a sure match anywhere.
  if (wrong.length) for (let i = 0; i < lines.length; i++) { const d = tryLine(i); if (d && !weak(d)) return { line: i, d }; }
  return soft;
}

// ── Questions that catch each mistake ────────────────────────────────────
const pick = (a) => a[Math.floor(Math.random() * a.length)], int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const FAMILIES = {
  square: ['Squaring a sum', () => { const e = `(x+${int(2, 7)})^2`; return { q: `Expand $${e}$`, e }; }],
  squareMinus: ['Squaring a difference', () => { const e = `(x-${int(2, 7)})^2`; return { q: `Expand $${e}$`, e }; }],
  distribute: ['Distributing', () => { const e = `${int(2, 6)}(x+${int(2, 7)})`; return { q: `Expand $${e}$`, e }; }],
  negative: ['Subtracting a bracket', () => { const e = `${int(8, 15)}-(x-${int(2, 6)})`; return { q: `Simplify $${e}$`, e }; }],
  cancel: ['Dividing a sum', () => { const d = int(2, 5), e = `(${d}x+${d * int(2, 5)})/${d}`, [a, b] = e.slice(1).split(')/'); return { q: `Simplify $\\dfrac{${a}}{${b}}$`, e }; }],
  root: ['Root of a sum', () => { const [a, b] = pick([[9, 16], [36, 64], [25, 144], [16, 9], [64, 225]]); return { q: `Evaluate $\\sqrt{${a} + ${b}}$`, e: `sqrt(${a}+${b})` }; }],
  fractions: ['Adding fractions', () => { const [a, b, c, d] = pick([[1, 2, 1, 3], [1, 3, 1, 4], [2, 3, 1, 5], [1, 2, 2, 5], [3, 4, 1, 3]]); return { q: `Add $\\frac{${a}}{${b}} + \\frac{${c}}{${d}}$`, e: `${a}/${b}+${c}/${d}` }; }],
  powers: ['Multiplying powers', () => { const m = int(2, 5), n = int(3, 5); return { q: `Simplify $x^{${m}} \\cdot x^{${n}}$`, e: `x^${m}*x^${n}` }; }],
  equation: ['Solving an equation', () => { const a = int(3, 9), x = int(3, 9); return { q: `Solve $x + ${a} = ${x + a}$`, eq: [`x+${a}`, String(x + a)], right: String(x), slips: [`${x + 2 * a}`, `${x + a}/${a}`] }; }],
  chain: ['Chain rule', () => { const k = int(2, 6), f = pick(['sin', 'cos']), out = f === 'sin' ? 'cos' : 'sin', sg = f === 'sin' ? '' : '-'; return { q: `Find the derivative of $\\${f}(${k}x)$`, fn: `${f}(${k}x)`, right: `${sg}${k}*${out}(${k}*x)`, tex: `${sg}${k}\\${out}(${k}x)`, slips: [`${sg}${out}(${k}*x)`] }; }]
};
// { q, answer, type, show, bugs: [{ id, value, before, after }] }: each bug is a
// wrong answer we can recognise, with the two lines that explain it.
export function question(id) {
  const g = FAMILIES[id][1]();
  if (g.eq) return { q: g.q, type: 'num', answer: g.right, show: `x = ${g.right}`, bugs: g.slips.map((v, i) => ({ id: i ? 'undo' : 'move', value: v, before: g.eq.join('='), after: `x=${v}` })) };
  if (g.fn) return { q: g.q, type: 'expr', answer: g.right, show: g.tex, bugs: g.slips.map((v) => ({ id: 'chain', value: v, before: `f(x)=${g.fn}`, after: `f'(x)=${v}` })) };
  const node = parse(toExpr(g.e)), type = varsOf(node).length ? 'expr' : 'num', bugs = [];
  for (const w of wrongs(node)) {
    if (same(w.whole, node) || bugs.some((b) => same(parse(toExpr(b.value)), w.whole))) continue;
    const c = poly(w.whole), value = type === 'num' ? (() => { const v = num(w.whole); const f = M().fraction(v.toFixed(10)); return Number.isInteger(v) ? String(v) : `${Number(f.n) * Number(f.s)}/${f.d}`; })() : c && c.length <= 5 ? plainPoly(c) : w.id === 'powers' ? `x^${w.m * w.n}` : w.whole.toString();
    bugs.push({ id: w.id, value, before: g.e, after: value });
  }
  const c = poly(node);
  return { q: g.q, type, answer: type === 'num' ? node.toString() : c ? plainPoly(c) : node.toString(), show: type === 'num' ? numTex(num(node)) : c ? polyTex(c) : id === 'powers' ? `x^{${g.e.match(/\d+/g).reduce((a, b) => +a + +b, 0)}}` : neat(node), bugs };
}
const plainPoly = (c) => polyTex(c).replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/[{} ]/g, '');
