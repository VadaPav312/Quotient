import { initPage, animate, stagger, reduced, $, $$, h, icon, esc, store, toast, segmented, copyText, confirmDialog, modal } from '../ui.js';
import { tex } from '../math.js';

initPage('calculator');

// Wait for the deferred math.js global.
await new Promise((r) => (globalThis.math ? r() : window.addEventListener('load', r, { once: true })));
const M = math.create(math.all, { predictable: true }); // sqrt(-1) → NaN, not Complex

// ═════════════════════════════════════════════════════════════════════════
//  Expression parsing
// ═════════════════════════════════════════════════════════════════════════
const PALETTE = ['#2c46f5', '#dc2626', '#16a34a', '#7c3aed', '#d97706', '#0891b2', '#111110'];
const KNOWN = new Set(['ans', 'pi', 'e', 'theta', 'tau', 'phi', 'Infinity', 'ln', 'log', 'log10', 'log2', 'sqrt', 'cbrt', 'nthRoot', 'abs', 'exp', 'floor', 'ceil', 'round', 'sign', 'min', 'max', 'mod',
  'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'atan2', 'asec', 'acsc', 'acot', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'arcsin', 'arccos', 'arctan', 'factorial', 'gamma', 'nCr', 'nPr', 'combinations', 'permutations', 'random', 'mean', 'median', 'sum', 'prod', 'gcd', 'lcm']);
const RESERVED_VARS = new Set(['x', 'y', 't', 'r', 'theta', 'e', 'pi']);

function prep(src, fnNames) {
  let s = src
    .replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/')
    .replace(/π/g, 'pi').replace(/θ/g, 'theta').replace(/τ/g, 'tau').replace(/√/g, 'sqrt').replace(/∞/g, 'Infinity')
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/\*\*/g, '^');
  // |x| → abs(x) (non-nested pairs)
  for (let k = 0; k < 4 && /\|[^|]+\|/.test(s); k++) s = s.replace(/\|([^|]+)\|/, 'abs($1)');
  // Desmos-style names
  s = s.replace(/\barc(sin|cos|tan)\b/g, 'a$1').replace(/\blog\s*\(/g, 'log10(').replace(/\bln\s*\(/g, 'log(');
  // Split unknown multi-letter identifiers into single-letter products: "ax" → "a*x"
  s = s.replace(/[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)?/g, (id, off, str) => {
    const call = /^\s*\(/.test(str.slice(off + id.length));
    if (KNOWN.has(id) || fnNames.has(id)) return id;
    if (call && id.length > 1 && typeof M[id] === 'function') return id; // other math.js functions
    const out = id.length === 1 || /_/.test(id) || /^[A-Za-z]\d+$/.test(id) ? id : id.split('').join('*');
    // a variable right before "(" multiplies: "a (x - h)" → "a*(x - h)"
    return call ? `${out}*` : out;
  });
  // Implicit multiplication between a closing paren and identifier/number is handled by math.js.
  return s;
}

// Split at the top-level relation operator.
function splitRel(s) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && (c === '=' || c === '<' || c === '>')) {
      let op = c;
      if (s[i + 1] === '=') op += '=';
      if (c === '=' && s[i + 1] === '=') op = '=';
      return { lhs: s.slice(0, i).trim(), op, rhs: s.slice(i + op.length + (c === '=' && s[i + 1] === '=' ? 1 : 0)).trim() };
    }
  }
  return null;
}
function splitTopComma(s) {
  const parts = []; let depth = 0, last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) { parts.push(s.slice(last, i)); last = i + 1; }
  }
  parts.push(s.slice(last));
  return parts.map((p) => p.trim());
}
// "(1,2),(3,4)" → ["1,2","3,4"] when the whole string is a list of tuples
function tupleList(s) {
  const out = []; let depth = 0, start = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') { if (depth === 0) { if (s.slice(out.length ? s.lastIndexOf(')', i) + 1 : 0, i).replace(/,/g, '').trim()) return null; start = i + 1; } depth++; }
    else if (c === ')') { depth--; if (depth === 0) { const inner = s.slice(start, i); if (splitTopComma(inner).length !== 2) return null; out.push(inner); } }
    else if (depth === 0 && c !== ',' && c.trim()) return null;
  }
  return out.length ? out : null;
}

function freeSymbols(node) {
  const set = new Set();
  node.traverse((n, path, parent) => {
    if (n.type === 'SymbolNode' && !(parent && parent.type === 'FunctionNode' && parent.fn === n)) set.add(n.name);
  });
  return set;
}

// Parse every row into a typed item.
function analyze(rows) {
  const fnNames = new Set();
  rows.forEach((r) => { const m = r.text.match(/^\s*([A-Za-z]\w*)\s*\(\s*([A-Za-z]\w*)\s*\)\s*=/); if (m && !['x', 'y', 'r'].includes(m[1])) fnNames.add(m[1]); });
  return rows.map((row) => {
    const out = { id: row.id, row, kind: 'empty', error: '', free: [] };
    const raw = row.text.trim();
    if (!raw) return out;
    try {
      const s = prep(raw, fnNames);
      const rel = splitRel(s);
      const compile = (str) => { const node = M.parse(str); return { node, code: node.compile(), syms: freeSymbols(node) }; };
      if (!rel) {
        const tl = tupleList(s);
        if (tl) {
          const pts = tl.map((inner) => splitTopComma(inner).map(compile));
          const usesT = pts.some((p) => p.some((c) => c.syms.has('t')));
          if (usesT && pts.length === 1) return { ...out, kind: 'param', fx: pts[0][0], fy: pts[0][1], deps: union(pts[0]) };
          return { ...out, kind: 'points', pts, deps: union(pts.flat()) };
        }
        const c = compile(s);
        if (c.syms.has('y') && c.syms.has('x')) return { ...out, kind: 'error', error: 'Add "= …" to make this an equation.' };
        if (c.syms.has('x')) return { ...out, kind: 'fx', f: c, op: '=', deps: c.syms };
        return { ...out, kind: 'value', f: c, deps: c.syms };
      }
      const { lhs, op, rhs } = rel;
      if (!lhs || !rhs) return { ...out, kind: 'error', error: 'Incomplete equation.' };
      const fm = lhs.match(/^([A-Za-z]\w*)\s*\(\s*([A-Za-z]\w*)\s*\)$/);
      if (op === '=' && fm && !['x', 'y', 'r'].includes(fm[1])) {
        const c = compile(rhs);
        return { ...out, kind: 'fdef', name: fm[1], param: fm[2], f: c, deps: c.syms, plot: fm[2] === 'x' };
      }
      const L = compile(lhs), R = compile(rhs);
      if (lhs === 'y' && !R.syms.has('y')) return { ...out, kind: 'fx', f: R, op, deps: R.syms };
      if (rhs === 'y' && !L.syms.has('y')) return { ...out, kind: 'fx', f: L, op: flip(op), deps: L.syms };
      if (lhs === 'x' && !R.syms.has('x')) return { ...out, kind: 'fy', f: R, op, deps: R.syms };
      if (lhs === 'r' && !R.syms.has('r')) return { ...out, kind: 'polar', f: R, op, deps: R.syms };
      if (op === '=' && /^[A-Za-z](_\w+)?$/.test(lhs) && !RESERVED_VARS.has(lhs)) {
        const isNum = /^-?\d*\.?\d+(e-?\d+)?$/i.test(rhs.replace(/\s/g, ''));
        return { ...out, kind: isNum ? 'slider' : 'const', name: lhs, f: R, deps: R.syms };
      }
      const F = compile(`(${lhs}) - (${rhs})`);
      return { ...out, kind: 'implicit', f: F, op, deps: F.syms };
    } catch (e) {
      return { ...out, kind: 'error', error: friendly(e.message) };
    }
  });
}
const union = (cs) => { const s = new Set(); cs.forEach((c) => c.syms.forEach((x) => s.add(x))); return s; };
const flip = (op) => ({ '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[op] || op);
function friendly(msg) {
  if (/Unexpected end/.test(msg)) return 'Looks unfinished.';
  if (/Parenthesis/.test(msg)) return 'Check your parentheses.';
  if (/Unexpected operator/.test(msg)) return 'Unexpected operator.';
  return msg.replace(/\(char \d+\)/, '').trim();
}

// ═════════════════════════════════════════════════════════════════════════
//  Scope: sliders, constants, user functions
// ═════════════════════════════════════════════════════════════════════════
let scope = {};
const DEFAULT_FREE = { x: 1, y: 1, t: 1, theta: 1, r: 1 };
function buildScope(items) {
  scope = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };
  // degrees-free trig helpers math.js lacks
  scope.arcsin = Math.asin; scope.arccos = Math.acos; scope.arctan = Math.atan;
  const defs = items.filter((it) => it.kind === 'slider' || it.kind === 'const' || it.kind === 'fdef');
  // user functions first (they look up scope lazily)
  for (const d of defs.filter((d) => d.kind === 'fdef')) {
    const { code, } = d.f, p = d.param;
    scope[d.name] = (...args) => {
      const old = scope[p]; scope[p] = args[0];
      try { return toNum(code.evaluate(scope)); } finally { if (old === undefined) delete scope[p]; else scope[p] = old; }
    };
  }
  // constants: resolve repeatedly so order doesn't matter
  const pending = defs.filter((d) => d.kind !== 'fdef');
  for (let pass = 0; pass < 4 && pending.length; pass++) {
    for (let i = pending.length - 1; i >= 0; i--) {
      const d = pending[i];
      try { const v = toNum(d.f.code.evaluate(scope)); if (Number.isFinite(v)) { scope[d.name] = v; d.value = v; pending.splice(i, 1); } } catch { /* not yet */ }
    }
  }
  pending.forEach((d) => { d.error = d.error || 'Depends on something undefined.'; });
  // free-variable detection for "add slider" chips
  const defined = new Set(Object.keys(scope));
  for (const it of items) {
    if (!it.deps) continue;
    const allowed = new Set(it.kind === 'fx' ? ['x'] : it.kind === 'fy' ? ['y'] : it.kind === 'polar' ? ['theta'] : it.kind === 'param' ? ['t'] : it.kind === 'implicit' ? ['x', 'y'] : it.kind === 'fdef' ? [it.param] : []);
    it.free = [...it.deps].filter((s) => !defined.has(s) && !allowed.has(s) && !(s in M) && s !== it.name);
  }
}
function toNum(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v && typeof v.toNumber === 'function') { try { return v.toNumber(); } catch { return NaN; } }
  if (v && v.re !== undefined) return Math.abs(v.im) < 1e-12 ? v.re : NaN;
  return NaN;
}
function evalAt(code, vars) {
  for (const k in vars) scope[k] = vars[k];
  try { return toNum(code.evaluate(scope)); } catch { return NaN; }
}

// ═════════════════════════════════════════════════════════════════════════
//  Expression list UI
// ═════════════════════════════════════════════════════════════════════════
let uid = 0;
const pendingView = {};
const DEFAULT_ROWS = [{ text: 'f(x) = x^3/3 - x' }, { text: 'y = f(a) + (a^2 - 1)(x - a)' }, { text: '(a, f(a))' }, { text: 'a = 1.5', min: -3, max: 3 }];
const fromHash = decodeState(location.hash.slice(1));
let rows = (fromHash || store.get('calc:rows', null) || DEFAULT_ROWS).map((r, i) => ({ id: ++uid, text: r.text || '', hidden: !!r.hidden, color: r.color || PALETTE[i % PALETTE.length], min: r.min ?? -10, max: r.max ?? 10, step: r.step ?? 0 }));
let items = [];
let focusId = null;

const list = $('#list');
function save() {
  store.set('calc:rows', rows.map(({ text, hidden, color, min, max, step }) => ({ text, hidden, color, min, max, step })));
}
function encodeState() { return btoa(unescape(encodeURIComponent(JSON.stringify({ r: rows.map(({ text, hidden, color, min, max }) => ({ text, hidden, color, min, max })), v: view })))).replace(/=+$/, ''); }
function decodeState(s) {
  if (!s) return null;
  try { const d = JSON.parse(decodeURIComponent(escape(atob(s)))); if (d.v) Object.assign(pendingView, d.v); return Array.isArray(d.r) ? d.r : null; } catch { return null; }
}

function rowEl(row, i) {
  const el = h(`<div class="expr" data-id="${row.id}" style="--c:${row.color}">
    <div class="expr-gutter"><span class="expr-idx">${i + 1}</span><button class="swatch" title="Show / hide" aria-label="Toggle visibility"></button></div>
    <div class="expr-main">
      <input class="expr-input" value="${esc(row.text)}" spellcheck="false" autocomplete="off" placeholder="${i === 0 ? 'y = x^2' : ''}" aria-label="Expression ${i + 1}">
      <div class="expr-pretty"></div>
      <div class="expr-meta"></div>
      <div class="expr-slider"></div>
    </div>
    <button class="expr-del" title="Delete" aria-label="Delete expression">${icon('x')}</button>
  </div>`);
  return el;
}
function renderList() {
  list.innerHTML = '';
  rows.forEach((r, i) => list.append(rowEl(r, i)));
  list.append(h('<div class="expr-new" id="expr-new">Click to add an expression</div>'));
  refresh();
}
function rowNode(id) { return $(`.expr[data-id="${id}"]`, list); }

// Re-analyze and update every row's meta UI + graph.
function refresh() {
  items = analyze(rows);
  buildScope(items);
  items.forEach((it, i) => updateRowMeta(it, i));
  save();
  draw();
}
function prettyTex(it) {
  const raw = it.row.text.trim();
  if (!raw || it.kind === 'error') return '';
  try {
    const s = prep(raw, new Set(items.filter((x) => x.kind === 'fdef').map((x) => x.name)));
    const rel = splitRel(s);
    const t = (str) => M.parse(str).toTex({ parenthesis: 'auto', implicit: 'hide' }).replace(/\\cdot/g, '\\,').replace(/\\mathrm{theta}/g, '\\theta');
    const opTex = { '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' };
    if (rel) return tex(`${t(rel.lhs)} ${opTex[rel.op]} ${t(rel.rhs)}`);
    const tl = tupleList(s);
    if (tl) return tex(tl.map((inner) => `\\left(${splitTopComma(inner).map(t).join(',\\ ')}\\right)`).join(',\\ '));
    return tex(t(s));
  } catch { return ''; }
}
function fmt(v) {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : 'undefined';
  if (Math.abs(v) >= 1e10 || (Math.abs(v) < 1e-6 && v !== 0)) return v.toExponential(4).replace('e', '×10^');
  return String(+v.toFixed(6)).replace('-', '−');
}
function updateRowMeta(it, i) {
  const el = rowNode(it.id);
  if (!el) return;
  const plotted = ['fx', 'fy', 'polar', 'param', 'implicit', 'points'].includes(it.kind) || (it.kind === 'fdef' && it.plot);
  el.classList.toggle('no-swatch', !plotted);
  el.classList.toggle('hidden-curve', it.row.hidden);
  el.classList.toggle('focus', focusId === it.id);
  $('.expr-pretty', el).innerHTML = it.kind === 'slider' || it.kind === 'empty' ? '' : prettyTex(it);
  const meta = $('.expr-meta', el);
  let m = '';
  if (it.error) m += `<span class="expr-err">${esc(it.error)}</span>`;
  if (it.kind === 'value') { const v = evalAt(it.f.code, {}); m += `<span class="expr-val">= ${esc(fmt(v))}</span>`; }
  if (it.kind === 'const' && Number.isFinite(it.value)) m += `<span class="expr-val">= ${esc(fmt(it.value))}</span>`;
  if (it.free?.length) m += `<span class="faint">add slider:</span>${it.free.map((s) => `<button class="slider-chip" data-add-slider="${esc(s)}">${esc(s)}</button>`).join('')}${it.free.length > 1 ? `<button class="slider-chip" data-add-slider="${esc(it.free.join(','))}">all</button>` : ''}`;
  meta.innerHTML = m;
  // slider
  const sw = $('.expr-slider', el);
  if (it.kind === 'slider') {
    const r = it.row, v = Number.isFinite(it.value) ? it.value : 0;
    if (!$('input[type=range]', sw)) {
      sw.innerHTML = `<div class="slider-row"><button class="play" title="Animate">${icon('play')}</button><input type="number" class="s-min" value="${r.min}"><input type="range" class="range" min="${r.min}" max="${r.max}" step="${r.step || (r.max - r.min) / 200}"><input type="number" class="s-max" value="${r.max}"></div>`;
    }
    const range = $('input[type=range]', sw);
    if (document.activeElement !== range) range.value = v;
  } else sw.innerHTML = '';
}

// List events
list.addEventListener('input', (e) => {
  const el = e.target.closest('.expr'); if (!el) return;
  const row = rows.find((r) => r.id === +el.dataset.id);
  if (e.target.matches('.expr-input')) { row.text = e.target.value; refresh(); return; }
  if (e.target.matches('input[type=range]')) {
    row.text = row.text.replace(/=.*/, `= ${+(+e.target.value).toFixed(4)}`);
    $('.expr-input', el).value = row.text;
    refresh();
  }
});
list.addEventListener('change', (e) => {
  const el = e.target.closest('.expr'); if (!el) return;
  const row = rows.find((r) => r.id === +el.dataset.id);
  if (e.target.matches('.s-min, .s-max')) {
    const v = +e.target.value;
    if (e.target.matches('.s-min')) row.min = v; else row.max = v;
    if (row.min >= row.max) row.max = row.min + 1;
    $('.expr-slider', el).innerHTML = '';
    refresh();
  }
});
list.addEventListener('click', (e) => {
  if (e.target.closest('#expr-new')) { addRow('', rows.length); return; }
  const el = e.target.closest('.expr'); if (!el) return;
  const id = +el.dataset.id, idx = rows.findIndex((r) => r.id === id), row = rows[idx];
  if (e.target.closest('.swatch')) { row.hidden = !row.hidden; refresh(); return; }
  if (e.target.closest('.expr-del')) { deleteRow(idx); return; }
  const add = e.target.closest('[data-add-slider]');
  if (add) { add.dataset.addSlider.split(',').forEach((name, k) => addRow(`${name} = 1`, idx + 1 + k, false)); renderList(); return; }
  const play = e.target.closest('.play');
  if (play) { toggleAnim(row, play); return; }
});
list.addEventListener('focusin', (e) => {
  const el = e.target.closest('.expr'); if (!el) return;
  focusId = +el.dataset.id;
  $$('.expr', list).forEach((x) => x.classList.toggle('focus', x === el));
  draw();
});
list.addEventListener('keydown', (e) => {
  if (!e.target.matches('.expr-input')) return;
  const el = e.target.closest('.expr'), idx = rows.findIndex((r) => r.id === +el.dataset.id);
  if (e.key === 'Enter') { e.preventDefault(); addRow('', idx + 1); }
  if (e.key === 'Backspace' && !e.target.value && rows.length > 1) { e.preventDefault(); deleteRow(idx, true); }
  if (e.key === 'ArrowDown' && rows[idx + 1]) { e.preventDefault(); $('.expr-input', rowNode(rows[idx + 1].id)).focus(); }
  if (e.key === 'ArrowUp' && rows[idx - 1]) { e.preventDefault(); $('.expr-input', rowNode(rows[idx - 1].id)).focus(); }
});
function nextColor() { const used = rows.map((r) => r.color); return PALETTE.find((c) => !used.includes(c)) || PALETTE[rows.length % PALETTE.length]; }
function addRow(text, at, rerender = true) {
  const row = { id: ++uid, text, hidden: false, color: nextColor(), min: -10, max: 10, step: 0 };
  rows.splice(at, 0, row);
  if (!rerender) return row;
  renderList();
  const el = rowNode(row.id);
  $('.expr-input', el).focus();
  if (!reduced) animate(el, { opacity: [0, 1], x: [-10, 0], duration: 350, ease: 'outExpo' });
  return row;
}
function deleteRow(idx, focusPrev) {
  const el = rowNode(rows[idx].id);
  stopAnim(rows[idx]);
  const finish = () => {
    rows.splice(idx, 1);
    if (!rows.length) rows.push({ id: ++uid, text: '', hidden: false, color: PALETTE[0], min: -10, max: 10, step: 0 });
    renderList();
    const target = rows[Math.max(0, idx - (focusPrev ? 1 : 0))] || rows[0];
    if (focusPrev) $('.expr-input', rowNode(target.id))?.focus();
  };
  if (reduced) return finish();
  animate(el, { opacity: 0, x: -12, duration: 160, ease: 'inQuad', onComplete: finish });
}

// Slider animation
const anims = new Map();
function toggleAnim(row, btn) {
  if (anims.has(row.id)) { stopAnim(row); return; }
  btn.classList.add('on'); btn.innerHTML = icon('x');
  let dir = 1, last = performance.now();
  const tick = (now) => {
    const it = items.find((x) => x.id === row.id);
    if (!it || it.kind !== 'slider') { stopAnim(row); return; }
    const dt = Math.min(64, now - last); last = now;
    let v = it.value + dir * (row.max - row.min) * dt / 4000;
    if (v > row.max) { v = row.max; dir = -1; } else if (v < row.min) { v = row.min; dir = 1; }
    row.text = row.text.replace(/=.*/, `= ${+v.toFixed(3)}`);
    const el = rowNode(row.id);
    if (el && document.activeElement !== $('.expr-input', el)) $('.expr-input', el).value = row.text;
    refresh();
    anims.set(row.id, requestAnimationFrame(tick));
  };
  anims.set(row.id, requestAnimationFrame(tick));
}
function stopAnim(row) {
  if (!anims.has(row.id)) return;
  cancelAnimationFrame(anims.get(row.id)); anims.delete(row.id);
  const el = rowNode(row.id), b = el && $('.play', el);
  if (b) { b.classList.remove('on'); b.innerHTML = icon('play'); }
}

// ═════════════════════════════════════════════════════════════════════════
//  Graph view
// ═════════════════════════════════════════════════════════════════════════
const graph = $('#graph'), cv = $('#plot'), g = cv.getContext('2d'), traceEl = $('#trace');
let view = { cx: 0, cy: 0, s: 50, ...store.get('calc:view', {}) }; // s = pixels per unit
Object.assign(view, pendingView);
let W = 0, H = 0, DPR = 1;
const X = (x) => W / 2 + (x - view.cx) * view.s;
const Y = (y) => H / 2 - (y - view.cy) * view.s;
const iX = (px) => view.cx + (px - W / 2) / view.s;
const iY = (py) => view.cy - (py - H / 2) / view.s;

function resize() {
  const r = graph.getBoundingClientRect();
  if (!r.width) return;
  DPR = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  draw();
}
new ResizeObserver(resize).observe(graph);

function niceStep(pxPerUnit) {
  const target = 90 / pxPerUnit; // ~90px between major lines
  const p = 10 ** Math.floor(Math.log10(target));
  const m = target / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
function label(v, step) {
  if (Math.abs(v) < step * 1e-6) return '0';
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  if (Math.abs(v) >= 1e6 || Math.abs(v) < 1e-4) return v.toExponential(1);
  return v.toFixed(digits).replace('-', '−');
}

function drawGrid() {
  const step = niceStep(view.s), minor = step / (String(step / 10 ** Math.floor(Math.log10(step)))[0] === '2' ? 4 : 5);
  const x0 = iX(0), x1 = iX(W), y0 = iY(H), y1 = iY(0);
  g.lineWidth = 1;
  g.strokeStyle = '#f0efea';
  g.beginPath();
  for (let x = Math.ceil(x0 / minor) * minor; x <= x1; x += minor) { const px = Math.round(X(x)) + 0.5; g.moveTo(px, 0); g.lineTo(px, H); }
  for (let y = Math.ceil(y0 / minor) * minor; y <= y1; y += minor) { const py = Math.round(Y(y)) + 0.5; g.moveTo(0, py); g.lineTo(W, py); }
  g.stroke();
  g.strokeStyle = '#dddcd5';
  g.beginPath();
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const px = Math.round(X(x)) + 0.5; g.moveTo(px, 0); g.lineTo(px, H); }
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const py = Math.round(Y(y)) + 0.5; g.moveTo(0, py); g.lineTo(W, py); }
  g.stroke();
  // axes
  g.strokeStyle = '#6b6a64'; g.lineWidth = 1.25;
  g.beginPath();
  const ax = X(0), ay = Y(0);
  if (ax >= 0 && ax <= W) { g.moveTo(Math.round(ax) + 0.5, 0); g.lineTo(Math.round(ax) + 0.5, H); }
  if (ay >= 0 && ay <= H) { g.moveTo(0, Math.round(ay) + 0.5); g.lineTo(W, Math.round(ay) + 0.5); }
  g.stroke();
  // labels
  g.font = '500 11.5px Geist, system-ui, sans-serif'; g.fillStyle = '#6b6a64';
  const ly = Math.min(Math.max(ay + 15, 15), H - 6);
  g.textAlign = 'center';
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) {
    if (Math.abs(x) < step / 2) continue;
    const t = label(x, step), px = X(x);
    halo(t, px, ly);
  }
  g.textAlign = 'right';
  const lx = Math.min(Math.max(ax - 7, 30), W - 6);
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) {
    if (Math.abs(y) < step / 2) continue;
    halo(label(y, step), lx, Y(y) + 4);
  }
  if (ax >= 0 && ax <= W && ay >= 0 && ay <= H) { g.textAlign = 'right'; halo('0', ax - 6, ay + 15); }
}
function halo(t, x, y) { g.save(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(t, x, y); g.restore(); g.fillText(t, x, y); }

// Sample y=f(x) with asymptote breaks. Returns array of segments [[px,py],...].
function sampleFx(fn) {
  const segs = []; let seg = [];
  const n = Math.ceil(W * 1.5), dx = (iX(W) - iX(0)) / n;
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const x = iX(0) + i * dx;
    const y = fn(x);
    if (!Number.isFinite(y)) { if (seg.length > 1) segs.push(seg); seg = []; prev = null; continue; }
    const py = Y(y), px = X(x);
    if (prev) {
      const jump = Math.abs(py - prev[1]);
      if (jump > H * 1.5) {
        // probable asymptote: check midpoint
        const ym = fn(x - dx / 2);
        if (!Number.isFinite(ym) || Math.abs(Y(ym) - (py + prev[1]) / 2) > jump / 3) { if (seg.length > 1) segs.push(seg); seg = []; }
      }
    }
    seg.push([px, Math.max(-1e5, Math.min(1e5, py))]);
    prev = [px, py];
  }
  if (seg.length > 1) segs.push(seg);
  return segs;
}
function strokeSegs(segs, color, width = 2.5, dash = null) {
  g.save();
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
  if (dash) g.setLineDash(dash);
  for (const s of segs) {
    if (s.length === 1) continue;
    g.beginPath(); g.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) g.lineTo(s[i][0], s[i][1]);
    g.stroke();
  }
  g.restore();
}
const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

// Marching squares for F(x,y)=0, plus optional sign fill.
function implicit(F, color, op, focused) {
  const cell = 5, cols = Math.ceil(W / cell) + 1, rowsN = Math.ceil(H / cell) + 1;
  const vals = new Float64Array(cols * rowsN);
  for (let j = 0; j < rowsN; j++) for (let i = 0; i < cols; i++) vals[j * cols + i] = F(iX(i * cell), iY(j * cell));
  if (op !== '=') {
    g.fillStyle = alpha(color, 0.16);
    const want = op[0] === '<' ? -1 : 1;
    for (let j = 0; j < rowsN - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const v = vals[j * cols + i];
      if (Number.isFinite(v) && Math.sign(v) === want) g.fillRect(i * cell, j * cell, cell, cell);
    }
  }
  const lines = [];
  const interp = (a, b, va, vb) => a + (b - a) * (va / (va - vb));
  for (let j = 0; j < rowsN - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = vals[j * cols + i], b = vals[j * cols + i + 1], c = vals[(j + 1) * cols + i + 1], d = vals[(j + 1) * cols + i];
    if (![a, b, c, d].every(Number.isFinite)) continue;
    const x = i * cell, y = j * cell;
    const pts = [];
    if ((a > 0) !== (b > 0)) pts.push([interp(x, x + cell, a, b), y]);
    if ((b > 0) !== (c > 0)) pts.push([x + cell, interp(y, y + cell, b, c)]);
    if ((d > 0) !== (c > 0)) pts.push([interp(x, x + cell, d, c), y + cell]);
    if ((a > 0) !== (d > 0)) pts.push([x, interp(y, y + cell, a, d)]);
    if (pts.length < 2) continue;
    // reject sign flips across poles (huge magnitudes)
    const mag = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
    if (mag > 1e6) continue;
    lines.push([pts[0], pts[1]]);
    if (pts.length === 4) lines.push([pts[2], pts[3]]);
  }
  strokeSegs(lines, color, focused ? 3 : 2.5, op === '<' || op === '>' ? [7, 6] : null);
}

let pois = []; // points of interest for the focused curve
function draw() {
  if (!W) return;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W, H);
  drawGrid();
  pois = [];
  const explicit = []; // for intersections
  for (const it of items) {
    if (it.row.hidden || it.error) continue;
    const color = it.row.color, focused = it.id === focusId, width = focused ? 3 : 2.5;
    try {
      if (it.kind === 'fx' || (it.kind === 'fdef' && it.plot)) {
        const code = it.f.code, p = it.kind === 'fdef' ? it.param : 'x';
        const fn = (x) => evalAt(code, { [p]: x });
        const segs = sampleFx(fn);
        if (it.op && it.op !== '=') {
          const up = it.op[0] === '>';
          g.fillStyle = alpha(color, 0.16);
          for (const s of segs) {
            g.beginPath(); g.moveTo(s[0][0], up ? 0 : H);
            s.forEach(([px, py]) => g.lineTo(px, py));
            g.lineTo(s[s.length - 1][0], up ? 0 : H); g.closePath(); g.fill();
          }
        }
        strokeSegs(segs, color, width, it.op === '<' || it.op === '>' ? [7, 6] : null);
        explicit.push({ it, fn });
        if (focused) pois.push(...findPois(fn, color));
      } else if (it.kind === 'fy') {
        const code = it.f.code;
        const fn = (y) => evalAt(code, { y });
        // sample along y
        const segs = []; let seg = [];
        const n = Math.ceil(H * 1.5);
        for (let i = 0; i <= n; i++) {
          const y = iY(H) + (i / n) * (iY(0) - iY(H)), x = fn(y);
          if (!Number.isFinite(x) || Math.abs(X(x)) > 1e5) { if (seg.length > 1) segs.push(seg); seg = []; continue; }
          seg.push([X(x), Y(y)]);
        }
        if (seg.length > 1) segs.push(seg);
        if (it.op !== '=') {
          const right = it.op[0] === '>';
          g.fillStyle = alpha(color, 0.16);
          for (const s of segs) { g.beginPath(); g.moveTo(right ? W : 0, s[0][1]); s.forEach(([px, py]) => g.lineTo(px, py)); g.lineTo(right ? W : 0, s[s.length - 1][1]); g.closePath(); g.fill(); }
        }
        strokeSegs(segs, color, width, it.op === '<' || it.op === '>' ? [7, 6] : null);
      } else if (it.kind === 'polar') {
        const code = it.f.code, pts = [];
        const n = 1600, max = Math.PI * 2 * (it.deps.has('theta') && /theta\s*\/|\/\s*\d/.test(it.row.text) ? 4 : 1);
        for (let i = 0; i <= n; i++) {
          const th = (i / n) * max, r = evalAt(code, { theta: th });
          pts.push(Number.isFinite(r) ? [X(r * Math.cos(th)), Y(r * Math.sin(th))] : null);
        }
        strokeSegs(splitNulls(pts), color, width);
      } else if (it.kind === 'param') {
        const pts = [], n = 1200;
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * Math.PI * 2;
          const x = evalAt(it.fx.code, { t }), y = evalAt(it.fy.code, { t });
          pts.push(Number.isFinite(x) && Number.isFinite(y) ? [X(x), Y(y)] : null);
        }
        strokeSegs(splitNulls(pts), color, width);
      } else if (it.kind === 'implicit') {
        const code = it.f.code;
        implicit((x, y) => evalAt(code, { x, y }), color, it.op, focused);
      } else if (it.kind === 'points') {
        for (const [cx, cy] of it.pts) {
          const x = evalAt(cx.code, {}), y = evalAt(cy.code, {});
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          g.fillStyle = color; g.beginPath(); g.arc(X(x), Y(y), focused ? 6 : 5, 0, Math.PI * 2); g.fill();
          g.font = '500 12px Geist, system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#3a3935';
          halo(`(${fmt(x)}, ${fmt(y)})`, X(x) + 9, Y(y) - 8);
          pois.push({ x, y, label: 'point', color, always: true });
        }
      }
    } catch { /* bad row: skip */ }
  }
  // intersections between the focused explicit curve and the others
  const f = explicit.find((e) => e.it.id === focusId);
  if (f) for (const o of explicit) if (o !== f) pois.push(...roots((x) => f.fn(x) - o.fn(x)).map((x) => ({ x, y: f.fn(x), label: 'intersection', color: '#6b6a64' })));
  // draw POIs
  for (const p of pois) {
    if (p.always) continue;
    g.fillStyle = '#fff'; g.strokeStyle = '#8a8983'; g.lineWidth = 2;
    g.beginPath(); g.arc(X(p.x), Y(p.y), 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  if (hover) drawHover();
  store.set('calc:view', view);
}
const splitNulls = (pts) => { const segs = []; let s = []; for (const p of pts) { if (!p || Math.abs(p[0]) > 1e5 || Math.abs(p[1]) > 1e5) { if (s.length > 1) segs.push(s); s = []; } else s.push(p); } if (s.length > 1) segs.push(s); return segs; };

function roots(fn) {
  const out = [], n = 600, x0 = iX(0), x1 = iX(W), dx = (x1 - x0) / n;
  let pa = x0, va = fn(pa);
  for (let i = 1; i <= n && out.length < 40; i++) {
    const pb = x0 + i * dx, vb = fn(pb);
    if (Number.isFinite(va) && Number.isFinite(vb)) {
      if (va === 0) out.push(pa);
      else if (va * vb < 0) {
        let a = pa, b = pb, fa = va;
        for (let k = 0; k < 50; k++) { const m = (a + b) / 2, fm = fn(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
        const r = (a + b) / 2;
        // skip asymptote sign flips
        if (Math.abs(fn(r)) < 1e-6 * Math.max(1, Math.abs(va), Math.abs(vb)) + 1e-6) out.push(r);
      }
    }
    pa = pb; va = vb;
  }
  return out;
}
function findPois(fn, color) {
  const out = roots(fn).map((x) => ({ x, y: 0, label: 'x-intercept', color }));
  const y0 = fn(0);
  if (Number.isFinite(y0) && X(0) >= 0 && X(0) <= W) out.push({ x: 0, y: y0, label: 'y-intercept', color });
  // extrema: sign change of slope
  const n = 500, x0 = iX(0), x1 = iX(W), dx = (x1 - x0) / n;
  let a = fn(x0), b = fn(x0 + dx);
  for (let i = 2; i <= n && out.length < 60; i++) {
    const c = fn(x0 + i * dx);
    if ([a, b, c].every(Number.isFinite) && ((b > a && b > c) || (b < a && b < c))) {
      const isMax = b > a;
      let lo = x0 + (i - 2) * dx, hi = x0 + i * dx;
      for (let k = 0; k < 60; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if ((fn(m1) < fn(m2)) === isMax) lo = m1; else hi = m2; }
      const x = (lo + hi) / 2, y = fn(x);
      if (Number.isFinite(y) && Math.abs(Y(y)) < 1e5) out.push({ x, y, label: isMax ? 'maximum' : 'minimum', color });
    }
    a = b; b = c;
  }
  return out;
}

// Hover/trace
let hover = null;
function drawHover() {
  const { px, py, x, y, color, lbl } = hover;
  g.fillStyle = color; g.strokeStyle = '#fff'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill(); g.stroke();
  traceEl.hidden = false;
  traceEl.style.left = `${px}px`; traceEl.style.top = `${py}px`;
  traceEl.innerHTML = `${lbl ? `<span class="lbl">${esc(lbl)}</span>` : ''}(${esc(fmt(x))}, ${esc(fmt(y))})`;
}
function updateHover(mx, my) {
  hover = null;
  // POIs first
  let best = null, bestD = 12;
  for (const p of pois) { const d = Math.hypot(X(p.x) - mx, Y(p.y) - my); if (d < bestD) { bestD = d; best = { px: X(p.x), py: Y(p.y), x: p.x, y: p.y, color: p.color, lbl: p.label === 'point' ? '' : p.label }; } }
  if (!best) {
    bestD = 14;
    const x = iX(mx);
    for (const it of items) {
      if (it.row.hidden || it.error || !(it.kind === 'fx' || (it.kind === 'fdef' && it.plot))) continue;
      const y = evalAt(it.f.code, { [it.kind === 'fdef' ? it.param : 'x']: x });
      if (!Number.isFinite(y)) continue;
      const d = Math.abs(Y(y) - my);
      if (d < bestD) { bestD = d; best = { px: mx, py: Y(y), x, y, color: it.row.color, lbl: '' }; }
    }
  }
  hover = best;
  if (!hover) traceEl.hidden = true;
  draw();
}

// Pan / zoom
const ptrs = new Map();
let drag = null, pinch = null;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), view: { ...view }, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; drag = null; return; }
  drag = { x: e.offsetX, y: e.offsetY, view: { ...view }, moved: false };
});
cv.addEventListener('pointermove', (e) => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const s = clampS(pinch.view.s * d / pinch.d);
    const wx = pinch.view.cx + (pinch.c[0] - W / 2) / pinch.view.s, wy = pinch.view.cy - (pinch.c[1] - H / 2) / pinch.view.s;
    view.s = s; view.cx = wx - (pinch.c[0] - W / 2) / s; view.cy = wy + (pinch.c[1] - H / 2) / s;
    schedule(); return;
  }
  if (drag) {
    const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y;
    if (Math.hypot(dx, dy) > 3) { drag.moved = true; graph.classList.add('dragging'); hover = null; traceEl.hidden = true; }
    if (drag.moved) { view.cx = drag.view.cx - dx / view.s; view.cy = drag.view.cy + dy / view.s; schedule(); }
    return;
  }
  if (e.pointerType === 'mouse') updateHover(e.offsetX, e.offsetY);
});
const endPtr = (e) => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (drag && !drag.moved) updateHover(e.offsetX, e.offsetY);
  drag = null; graph.classList.remove('dragging');
};
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('pointerleave', () => { if (!drag) { hover = null; traceEl.hidden = true; draw(); } });
const clampS = (s) => Math.max(1e-3, Math.min(1e6, s));
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022));
  zoomAt(e.offsetX, e.offsetY, k);
}, { passive: false });
function zoomAt(px, py, k, animated) {
  const wx = iX(px), wy = iY(py), s = clampS(view.s * k);
  const target = { s, cx: wx - (px - W / 2) / s, cy: wy + (py - H / 2) / s };
  if (animated && !reduced) animate(view, { ...target, duration: 380, ease: 'outExpo', onUpdate: draw });
  else { Object.assign(view, target); schedule(); }
}
let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
$('#z-in').innerHTML = icon('plus'); $('#z-out').innerHTML = icon('minus'); $('#z-home').innerHTML = icon('target');
$('#z-in').addEventListener('click', () => zoomAt(W / 2, H / 2, 1.6, true));
$('#z-out').addEventListener('click', () => zoomAt(W / 2, H / 2, 1 / 1.6, true));
$('#z-home').addEventListener('click', () => { if (reduced) { Object.assign(view, { cx: 0, cy: 0, s: 50 }); draw(); } else animate(view, { cx: 0, cy: 0, s: 50, duration: 500, ease: 'outExpo', onUpdate: draw }); });

// Header buttons
$('#add-expr').innerHTML = icon('plus'); $('#examples').innerHTML = icon('book'); $('#share').innerHTML = icon('link'); $('#clear-all').innerHTML = icon('trash');
$('#add-expr').addEventListener('click', () => addRow('', rows.length));
$('#share').addEventListener('click', async () => {
  const url = `${location.origin}/calculator#${encodeState()}`;
  history.replaceState(null, '', `#${encodeState()}`);
  await copyText(url); toast('Link copied. Anyone with it sees this graph.', 'good');
});
$('#clear-all').addEventListener('click', async () => {
  if (!(await confirmDialog('Clear all expressions?', 'This empties the list.', 'Clear', true))) return;
  rows.forEach(stopAnim);
  rows = [{ id: ++uid, text: '', hidden: false, color: PALETTE[0], min: -10, max: 10, step: 0 }];
  renderList(); $('.expr-input', list).focus();
});
const EXAMPLES = [
  ['Transformations', ['y = a (x - h)^2 + k', 'a = 1', 'h = 0', 'k = 0']],
  ['Sine waves', ['y = A sin(B (x - C))', 'A = 2', 'B = 1', 'C = 0']],
  ['Unit circle', ['x^2 + y^2 = 1', '(cos(t), sin(t))', '(cos(a), sin(a))', 'a = 0.8']],
  ['Tangent line', ['f(x) = x^3 - 3x', 'y = f(a) + (3a^2 - 3)(x - a)', '(a, f(a))', 'a = 1.5']],
  ['Rose curve', ['r = 3 cos(n θ)', 'n = 4']],
  ['Inequalities', ['y > x^2 - 4', 'y < 2 - x']],
  ['Exponential vs log', ['y = e^x', 'y = ln(x)', 'y = x']],
  ['Riemann idea', ['f(x) = sin(x) + 2', 'y <= f(x)', 'y >= 0']]
];
$('#examples').addEventListener('click', async () => {
  const pick = await modal({
    title: 'Examples', width: 460,
    body: `<div style="display:flex;flex-direction:column;gap:6px">${EXAMPLES.map(([name, ex], i) => `<button class="btn btn-block" style="justify-content:space-between" data-value="${i}"><span>${esc(name)}</span><span class="faint mono" style="font-size:12px">${esc(ex[0])}</span></button>`).join('')}</div>`,
    onMount: (box, close) => box.addEventListener('click', (e) => { const b = e.target.closest('[data-value]'); if (b) close(+b.dataset.value); })
  });
  if (pick == null || pick === false) return;
  rows.forEach(stopAnim);
  rows = EXAMPLES[pick][1].map((text, i) => ({ id: ++uid, text, hidden: false, color: PALETTE[i % PALETTE.length], min: -10, max: 10, step: 0 }));
  focusId = rows[0].id;
  renderList();
  if (!reduced) animate($$('.expr', list), { opacity: [0, 1], x: [-10, 0], delay: stagger(50), duration: 400, ease: 'outExpo' });
  animate(view, { cx: 0, cy: 0, s: 50, duration: 500, ease: 'outExpo', onUpdate: draw });
});

// ═════════════════════════════════════════════════════════════════════════
//  Scientific calculator
// ═════════════════════════════════════════════════════════════════════════
const sciIn = $('#sci-input'), sciOut = $('#sci-result'), sciPretty = $('#sci-pretty');
let deg = store.get('calc:deg', false), second = false, ans = 0;
let hist = store.get('calc:hist', []);
const KEYS = [
  ['2nd', 'fn', 'second'], ['deg', 'fn', 'angle'], ['(', 'fn'], [')', 'fn'], ['%', 'fn', '%'], ['AC', 'fn', 'clear'],
  ['sin', 'fn', 'sin('], ['cos', 'fn', 'cos('], ['tan', 'fn', 'tan('], ['xʸ', 'op', '^'], ['√', 'fn', 'sqrt('], ['÷', 'op', '/'],
  ['ln', 'fn', 'ln('], ['log', 'fn', 'log('], ['7', 'num'], ['8', 'num'], ['9', 'num'], ['×', 'op', '*'],
  ['π', 'fn', 'π'], ['e', 'fn', 'e'], ['4', 'num'], ['5', 'num'], ['6', 'num'], ['−', 'op', '-'],
  ['x!', 'fn', '!'], ['1/x', 'fn', 'recip'], ['1', 'num'], ['2', 'num'], ['3', 'num'], ['+', 'op', '+'],
  ['ans', 'fn', 'ans'], ['EE', 'fn', 'e'], ['0', 'num'], ['.', 'num'], ['⌫', 'fn', 'back'], ['=', 'eq', 'eval']
];
const SECOND = { 'sin(': ['sin⁻¹', 'asin('], 'cos(': ['cos⁻¹', 'acos('], 'tan(': ['tan⁻¹', 'atan('], 'ln(': ['eˣ', 'e^('], 'log(': ['10ˣ', '10^('], 'sqrt(': ['x²', '^2'], '^': ['ʸ√x', 'nthRoot('] };
function renderKeys() {
  $('#keypad').innerHTML = KEYS.map(([lbl, cls, val]) => {
    let l = lbl, v = val ?? lbl;
    if (second && SECOND[v]) [l, v] = SECOND[v];
    const on = (v === 'second' && second) || (v === 'angle' && deg);
    if (v === 'angle') l = deg ? 'DEG' : 'RAD';
    return `<button class="key ${cls}${on ? ' on' : ''}" data-v="${esc(v)}">${esc(l)}</button>`;
  }).join('');
  $('#angle-chip').textContent = deg ? 'DEG' : 'RAD';
}
const toRad = (x) => (deg ? (x * Math.PI) / 180 : x), fromRad = (x) => (deg ? (x * 180) / Math.PI : x);
function sciScope() {
  return {
    ans, pi: Math.PI, e: Math.E,
    sin: (x) => Math.sin(toRad(x)), cos: (x) => Math.cos(toRad(x)), tan: (x) => Math.tan(toRad(x)),
    asin: (x) => fromRad(Math.asin(x)), acos: (x) => fromRad(Math.acos(x)), atan: (x) => fromRad(Math.atan(x)),
    sec: (x) => 1 / Math.cos(toRad(x)), csc: (x) => 1 / Math.sin(toRad(x)), cot: (x) => 1 / Math.tan(toRad(x))
  };
}
function sciPrep(s) {
  return prep(s, new Set()).replace(/(\d)\s*e\s*(-?\d)/g, '$1e$2').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
}
function sciEval(s) {
  const v = M.evaluate(sciPrep(s), sciScope());
  return toNum(v);
}
function fracOf(v) {
  if (!Number.isFinite(v) || Number.isInteger(v)) return '';
  try { const f = M.fraction(v); if (Number(f.d) <= 1000 && Math.abs(Number(f.n) / Number(f.d) - v) < 1e-12) return `${f.s < 0 ? '−' : ''}${f.n}/${f.d}`; } catch { /* ignore */ }
  return '';
}
function sciLive() {
  const s = sciIn.value.trim();
  sciOut.classList.remove('err');
  if (!s) { sciOut.innerHTML = ''; sciPretty.innerHTML = ''; return; }
  try { sciPretty.innerHTML = tex(M.parse(sciPrep(s)).toTex({ parenthesis: 'auto', implicit: 'hide' }).replace(/\\cdot/g, '\\times ')); } catch { sciPretty.innerHTML = ''; }
  try { const v = sciEval(s); if (Number.isFinite(v)) sciOut.innerHTML = `<span class="faint" style="font-size:.5em">=</span> ${esc(fmt(v))}`; } catch { /* still typing */ }
}
function sciCommit() {
  const s = sciIn.value.trim(); if (!s) return;
  try {
    const v = sciEval(s);
    if (!Number.isFinite(v)) throw new Error(Number.isNaN(v) ? 'Undefined (not a real number).' : 'Overflow.');
    ans = v;
    const fr = fracOf(v);
    sciOut.innerHTML = `${esc(fmt(v))}${fr ? `<span class="frac">${esc(fr)}</span>` : ''}`;
    if (!reduced) animate(sciOut, { opacity: [0.3, 1], y: [8, 0], duration: 400, ease: 'outExpo' });
    hist.unshift({ e: s, r: fmt(v) }); hist = hist.slice(0, 50); store.set('calc:hist', hist); renderHist(true);
    $('#sci-mem').textContent = `ans = ${fmt(v)}`;
    sciIn.value = '';
    sciIn.dataset.fresh = '1';
  } catch (e) {
    sciOut.classList.add('err'); sciOut.textContent = friendly(e.message);
    if (!reduced) animate(sciOut, { x: [0, -5, 5, -3, 3, 0], duration: 320 });
  }
}
function insert(text) {
  if (sciIn.dataset.fresh === '1') { sciIn.dataset.fresh = ''; if (/^[+\-*/^!%]/.test(text)) sciIn.value = 'ans'; }
  const a = sciIn.selectionStart ?? sciIn.value.length, b = sciIn.selectionEnd ?? a;
  sciIn.value = sciIn.value.slice(0, a) + text + sciIn.value.slice(b);
  const pos = a + text.length;
  sciIn.setSelectionRange(pos, pos);
  sciLive();
}
$('#keypad').addEventListener('click', (e) => {
  const k = e.target.closest('.key'); if (!k) return;
  const v = k.dataset.v;
  if (!reduced) animate(k, { scale: [0.92, 1], duration: 260, ease: 'outBack' });
  if (v === 'second') { second = !second; renderKeys(); sciIn.focus(); return; }
  if (v === 'angle') { deg = !deg; store.set('calc:deg', deg); renderKeys(); sciLive(); sciIn.focus(); return; }
  if (v === 'clear') { sciIn.value = ''; sciLive(); sciIn.focus(); return; }
  if (v === 'back') { const a = sciIn.selectionStart, b = sciIn.selectionEnd; if (a !== b) insert(''); else if (a > 0) { sciIn.value = sciIn.value.slice(0, a - 1) + sciIn.value.slice(a); sciIn.setSelectionRange(a - 1, a - 1); sciLive(); } sciIn.focus(); return; }
  if (v === 'eval') { sciCommit(); sciIn.focus(); return; }
  if (v === 'recip') { sciIn.value = `1/(${sciIn.value || 'ans'})`; sciLive(); sciIn.focus(); return; }
  insert(v);
  if (second) { second = false; renderKeys(); }
  sciIn.focus();
});
sciIn.addEventListener('input', () => { sciIn.dataset.fresh = ''; sciLive(); });
sciIn.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); sciCommit(); }
  if (e.key === 'Escape') { sciIn.value = ''; sciLive(); }
  if (sciIn.dataset.fresh === '1' && /^[+\-*/^]$/.test(e.key)) { e.preventDefault(); insert(e.key); }
});
function renderHist(animateFirst) {
  const el = $('#hist');
  el.innerHTML = hist.length ? hist.map((x, i) => `<div class="hist-item" data-i="${i}"><div class="e">${esc(x.e)}</div><div class="r">= ${esc(x.r)}</div></div>`).join('') : '<div class="hist-empty">Calculations show up here.<br>Click one to reuse it.</div>';
  if (animateFirst && hist.length && !reduced) animate(el.firstElementChild, { opacity: [0, 1], y: [-10, 0], duration: 400, ease: 'outExpo' });
}
$('#hist').addEventListener('click', (e) => { const it = e.target.closest('.hist-item'); if (!it) return; sciIn.value = hist[+it.dataset.i].e; sciIn.dataset.fresh = ''; sciLive(); sciIn.focus(); });
$('#hist-clear').addEventListener('click', () => { hist = []; store.set('calc:hist', hist); renderHist(); });

// Mode switch
const calcMain = $('.calc');
function setCalcMode(m) {
  const sci = m === 'sci';
  calcMain.classList.toggle('sci-on', sci);
  $('#graph').hidden = sci; $('#sci').hidden = !sci;
  $$('.exprs .expr-list, .exprs .exprs-foot, #add-expr, #examples, #share, #clear-all').forEach((x) => { x.style.display = sci ? 'none' : ''; });
  store.set('calc:mode', m);
  if (sci) { sciIn.focus(); if (!reduced) animate('.sci-wrap > *', { opacity: [0, 1], y: [12, 0], delay: stagger(70), duration: 500, ease: 'outExpo' }); }
  else resize();
}
const modeSeg = segmented($('#calc-mode'), setCalcMode);
const startMode = new URLSearchParams(location.search).get('mode') || store.get('calc:mode', 'graph');
if (startMode === 'sci') { modeSeg.set('sci'); setCalcMode('sci'); }

renderKeys(); renderHist();
renderList();
if (!reduced) animate($$('.expr', list), { opacity: [0, 1], x: [-10, 0], delay: stagger(40), duration: 400, ease: 'outExpo' });
