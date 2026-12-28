// Reads handwritten maths on the device: ink → pieces → symbols (InkNet) →
// a search over whole lines → layout (powers, fractions, roots) → LaTeX.
//
// A piece is { b, n, key, size, ink() }: a box and its 32×32 picture. Pieces
// come from pen strokes.
// Nothing in here looks at whether the maths is right, so it can't quietly
// "fix" the mistake a student needs to see.
import { picture, softmax } from './inknet.js';

const box = (pts) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
export const join = (...b) => ({ x0: Math.min(...b.map((k) => k.x0)), y0: Math.min(...b.map((k) => k.y0)), x1: Math.max(...b.map((k) => k.x1)), y1: Math.max(...b.map((k) => k.y1)) });
const W = (b) => b.x1 - b.x0, H = (b) => b.y1 - b.y0, CX = (b) => (b.x0 + b.x1) / 2, CY = (b) => (b.y0 + b.y1) / 2, big = (b) => Math.max(W(b), H(b));
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1] || 0;

function gap(a, b, stop) { // closest distance between two strokes
  let best = Infinity;
  const seg = ([px, py], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
  for (const [p, q] of [[a, b], [b, a]]) for (const pt of p) for (let i = q.length > 1 ? 1 : 0; i < q.length; i++) { best = Math.min(best, seg(pt, q[Math.max(0, i - 1)], q[i])); if (best < stop) return best; }
  return best;
}
const piece = (strokes) => ({ strokes, b: join(...strokes.map(box)), n: strokes.length, key: strokes[0], size: strokes.reduce((a, s) => a + s.length, 0), ink: () => picture(strokes) });
// Strokes that touch belong to one symbol.
export function fromStrokes(strokes) {
  strokes = strokes.filter((s) => s.length);
  const b = strokes.map(box), size = median(b.map(big).filter((v) => v > 4)) || 30, near = Math.max(2, size * 0.09), up = strokes.map((_, i) => i);
  const root = (i) => (up[i] === i ? i : (up[i] = root(up[i])));
  for (let i = 0; i < strokes.length; i++) for (let j = 0; j < i; j++) {
    if (b[i].x0 - near > b[j].x1 || b[j].x0 - near > b[i].x1 || b[i].y0 - near > b[j].y1 || b[j].y0 - near > b[i].y1) continue;
    if (gap(strokes[i], strokes[j], near) < near) up[root(i)] = root(j);
  }
  const g = new Map();
  strokes.forEach((s, i) => { const r = root(i); if (!g.has(r)) g.set(r, []); g.get(r).push(s); });
  return [...g.values()].map(piece);
}

// ── One symbol ───────────────────────────────────────────────────────────
// Symbols that rarely appear in school algebra need more evidence.
const RARE = { i: 0.05, t: 0.12, m: 0.25, g: 0.2, k: 0.4, r: 0.25, h: 0.35, s: 0.3, f: 0.6, e: 0.6, '/': 0.35, theta: 0.5, sum: 0.5, inf: 0.6, c: 0.5, int: 0.7, sqrt: 0.9 };
const seen = new WeakMap(), isLetter = (c) => /^([a-z]|theta)$/.test(c);
function classify(net, g, letters) {
  const was = seen.get(g.key);
  let z = was && was.n === g.n && was.v === net.version && was.size === g.size ? was.z : null;
  if (!z) { z = net.scores(net.features(g.ink())).z; seen.set(g.key, { z, n: g.n, v: net.version, size: g.size }); }
  // A letter nothing else on the page uses is less likely than one that is.
  const raw = softmax(z), w = raw.map((p, i) => { const c = net.classes[i]; return p * (RARE[c] ?? 1) * (letters?.size && isLetter(c) && !letters.has(c) ? 0.3 : 1); }), s = w.reduce((a, b) => a + b, 0), label = net.classes[w.indexOf(Math.max(...w))];
  return { ...g, p: Object.fromEntries(net.classes.map((c, i) => [c, w[i] / s])), raw: Object.fromEntries(net.classes.map((c, i) => [c, raw[i]])), label, sure: Math.max(...w) / s };
}

// ── The symbols of one line ──────────────────────────────────────────────
export function symbols(net, pieces, { letters } = {}) {
  const tall = median(pieces.map((g) => big(g.b))) || 30, out = [];
  for (const g of pieces) out.push(big(g.b) < tall * 0.2 ? { ...g, label: 'dot', sure: 0.9, p: {}, raw: {}, fixed: true } : classify(net, g, letters));
  const drop = new Set(), over = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) >= 0.5 * Math.min(W(a), W(b)) - tall * 0.12;
  const both = (a, b) => (a.strokes && b.strokes ? piece([...a.strokes, ...b.strokes]) : a.merge?.(b));
  const fuse = (a, b, label) => { Object.assign(a, both(a, b), { label, b: join(a.b, b.b), sure: Math.min(a.sure, b.sure), p: {}, raw: {}, fixed: true }); drop.add(b); };
  const flat = (s) => s.label === '-' || (W(s.b) > 3 * H(s.b) && s.label !== 'dot');
  // Pieces that don't touch: = ± ≤ ≥ ÷ i
  for (const a of out) for (const b of out) {
    if (a === b || drop.has(a) || drop.has(b) || !over(a.b, b.b)) continue;
    const dy = CY(b.b) - CY(a.b);
    if (flat(a) && flat(b) && dy > 0 && dy < 0.9 * Math.max(W(a.b), W(b.b)) && W(a.b) < 2 * W(b.b) && W(b.b) < 2 * W(a.b) && !out.some((c) => c !== a && c !== b && !drop.has(c) && over(c.b, a.b) && CY(c.b) > CY(a.b) && CY(c.b) < CY(b.b))) fuse(a, b, '=');
    else if (flat(b) && dy > 0 && b.b.y0 - a.b.y1 < 0.35 * H(a.b) && W(b.b) < 1.5 * W(a.b) && ['<', '>', '+'].includes(a.label) && !out.some((c) => c !== a && c !== b && !drop.has(c) && over(c.b, b.b) && CY(c.b) > CY(b.b))) fuse(a, b, { '<': '<=', '>': '>=', '+': 'pm' }[a.label]);
    else if (b.label === 'dot' && dy < 0 && H(a.b) > 2 * W(a.b) && a.b.y0 - b.b.y1 < H(a.b)) fuse(a, b, 'i');
  }
  // One symbol drawn in two pieces, like a 5 whose top bar floats: try reading
  // close neighbours as one, and keep it only when that's clearly better.
  for (const a of out) for (const b of out) {
    if (a === b || drop.has(a) || drop.has(b) || a.fixed || b.fixed || Math.min(a.sure, b.sure) > 0.75) continue;
    const dx = Math.max(a.b.x0, b.b.x0) - Math.min(a.b.x1, b.b.x1), dy = Math.max(a.b.y0, b.b.y0) - Math.min(a.b.y1, b.b.y1);
    if (dx > tall * 0.12 || dy > tall * 0.18 || big(join(a.b, b.b)) > tall * 1.35) continue;
    const m = both(a, b), one = m && classify(net, { ...m, key: {} }, letters);
    if (one && one.sure > 0.9 && one.label !== '-' && one.label !== 'sqrt') { Object.assign(a, one); drop.add(b); }
  }
  return out.filter((s) => !drop.has(s)).sort((a, b) => a.b.x0 - b.b.x0);
}

const TEX = { sqrt: '\\sqrt', pi: '\\pi ', theta: '\\theta ', int: '\\int ', sum: '\\sum ', inf: '\\infty ', pm: '\\pm ', '<=': '\\le ', '>=': '\\ge ', div: '\\div ' };
const WORDS = [['sin', '\\sin '], ['cos', '\\cos '], ['tan', '\\tan '], ['log', '\\log '], ['ln', '\\ln ']];
const LOOKS = { i: ['i', '1', '/'], l: ['1', 'i', '/', 'e'], o: ['0', 'a'], s: ['s', '5'], t: ['t', '+'], g: ['g', '9', 'y'] };

// ── A whole line at once ─────────────────────────────────────────────────
// Looked at alone, a slanted 1 can be a slash. In a line it can't start one or
// follow a plus. Keeps the best few readings of the line so far (beam search),
// scoring each by the network's odds and by how written maths fits together.
const KIND = (c) => (/^\d$/.test(c) ? 'num' : isLetter(c) || c === 'pi' || c === 'inf' ? 'let' : c === '(' ? 'open' : c === ')' ? 'close' : ['+', '-', '/', 'div', 'pm'].includes(c) ? 'op' : ['=', '<', '>', '<=', '>='].includes(c) ? 'rel' : c === 'dot' ? 'dot' : 'big');
function fit(prev, kind, c, raised, depth) { // log-odds of c coming next
  if (raised) return ['num', 'let', 'open', 'big'].includes(kind) || c === '-' ? 0 : -2.5;
  let s = 0;
  const begins = !prev || prev === 'rel' || prev === 'open';
  if (kind === 'op' && c !== '-' && c !== 'pm' && (begins || prev === 'op')) s -= 3;
  if (kind === 'op' && c === '-' && prev === 'op') s -= 2;
  if (kind === 'rel' && (prev === 'op' || prev === 'rel' || prev === 'open')) s -= 4;
  if (kind === 'close') { if (!depth) s -= 4; if (begins || prev === 'op') s -= 3; }
  if (kind === 'num' && prev === 'let') s -= 1.6; // x2: usually x^2 or something else
  if (kind === 'num' && prev === 'close') s -= 1;
  return s;
}
const raisedAt = (a, b) => a && CY(b.b) < a.b.y0 + H(a.b) * 0.28 && b.b.y1 < a.b.y0 + H(a.b) * 0.68;
function decode(items) {
  let beam = [{ s: 0, prev: null, depth: 0, rel: 0, picks: [], base: null }];
  items.forEach((it) => {
    const open = !it.fixed && !it.word && !['-', 'sqrt', 'frac', 'root'].includes(it.label) && Object.keys(it.p || {}).length;
    const options = open ? Object.entries(it.p).sort((a, b) => b[1] - a[1]).slice(0, 4).filter(([c, p]) => p > 0.004 && !['-', 'sqrt'].includes(c)) : [[it.label, 1]];
    const next = [];
    for (const h of beam) for (const [c, p] of options) {
      const kind = it.word ? 'let' : KIND(c), up = raisedAt(h.base, it);
      next.push({ s: h.s + Math.log(p) + (it.word ? 0 : fit(h.prev, kind, c, up, h.depth)) - (kind === 'rel' && h.rel ? 1.5 : 0), prev: up ? h.prev : kind, depth: Math.max(0, h.depth + (kind === 'open') - (kind === 'close')), rel: h.rel + (kind === 'rel'), picks: [...h.picks, c], base: up || ['op', 'rel', 'open'].includes(kind) ? (up ? h.base : null) : it });
    }
    beam = next.sort((a, b) => b.s - a.s).slice(0, 12);
  });
  const end = (h) => h.s - (h.prev === 'op' || h.prev === 'rel' ? 2.5 : 0) - h.depth * 2;
  const best = beam.reduce((a, b) => (end(b) > end(a) ? b : a), beam[0]);
  items.forEach((it, i) => { const c = best.picks[i]; if (c !== it.label) { it.label = c; it.sure = Math.max(it.p[c], Math.min(0.6, 3 * it.p[c])); } });
}

function layout(items, order) {
  items = [...items];
  // Fractions: a bar with something above and below. Widest first.
  for (const bar of items.filter((s) => s.label === '-').sort((a, b) => W(b.b) - W(a.b))) {
    if (!items.includes(bar)) continue;
    const on = items.filter((s) => s !== bar && CX(s.b) > bar.b.x0 - 4 && CX(s.b) < bar.b.x1 + 4), top = on.filter((s) => CY(s.b) < CY(bar.b)), low = on.filter((s) => CY(s.b) > CY(bar.b));
    if (!top.length || !low.length) continue;
    const mine = [];
    items = items.filter((s) => s !== bar && !on.includes(s));
    items.push({ label: 'frac', fixed: true, tex: `\\frac{${layout(top, mine)}}{${layout(low, mine)}}`, mine, b: join(bar.b, ...on.map((s) => s.b)), sure: 1, p: {}, raw: {} });
  }
  for (const r of items.filter((s) => s.label === 'sqrt').sort((a, b) => W(b.b) - W(a.b))) {
    if (!items.includes(r)) continue;
    const mine = [r], inside = items.filter((s) => s !== r && CX(s.b) > r.b.x0 && CX(s.b) < r.b.x1 && CY(s.b) > r.b.y0 && CY(s.b) < r.b.y1 + H(r.b) * 0.3);
    items = items.filter((s) => s !== r && !inside.includes(s));
    items.push({ ...r, label: 'root', fixed: true, tex: `\\sqrt{${inside.length ? layout(inside, mine) : ''}}`, mine });
  }
  items.sort((a, b) => a.b.x0 - b.b.x0);
  for (let i = 0; i < items.length; i++) {
    const word = WORDS.find(([w]) => i + w.length <= items.length && [...w].every((c, k) => { const it = items[i + k]; return Object.keys(it.raw || {}).length ? Math.max(...(LOOKS[c] || [c]).map((o) => it.raw[o] || 0)) > (k ? 0.12 : 0.25) : it.label === c; }) && Math.max(...[...w].map((c, k) => items[i + k].raw?.[c] || 0)) > 0.4);
    if (!word) continue;
    [...word[0]].forEach((c, k) => { Object.assign(items[i + k], { word: k ? ' ' : word[1], label: c, sure: Math.max(items[i + k].sure || 0, 0.6) }); }); // the word vouches for its letters
    i += word[0].length - 1;
  }
  decode(items);
  let tex = '';
  for (let i = 0; i < items.length;) {
    const s = items[i], from = i;
    if (s.word) { tex += s.word; i++; while (items[i]?.word === ' ') i++; } else {
      tex += s.tex || (s.label === 'dot' ? (CY(s.b) > (items[i - 1] ? items[i - 1].b.y0 + H(items[i - 1].b) * 0.75 : 0) ? '.' : '\\cdot ') : TEX[s.label] || s.label);
      i++;
    }
    order.push(...(s.mine || items.slice(from, i)));
    const last = items[i - 1];
    // Raised symbols after a base are its power.
    if (['+', '-', '=', '/', 'dot', 'pm', '<', '>', '<=', '>=', 'div', '('].includes(last.label)) continue;
    const sup = [];
    while (i < items.length && raisedAt(last, items[i])) sup.push(items[i++]);
    if (sup.length) tex += `^{${layout(sup, order)}}`;
  }
  return tex;
}
function line(net, pieces, opts) {
  const s = symbols(net, pieces, opts), order = [], tex = s.length ? layout(s, order).trim() : '';
  return { symbols: order, tex, sure: order.length ? Math.min(...order.map((k) => k.sure)) : 0, b: s.length ? join(...s.map((k) => k.b)) : null };
}
// { tex, sure, symbols }: sure is the least certain symbol's share.
export const readInk = (net, strokes) => line(net, fromStrokes(strokes), {});

// ── A whole page ─────────────────────────────────────────────────────────
// Sorts pieces into lines of writing, top to bottom.
export function rowsOf(pieces) {
  const tall = median(pieces.map((p) => H(p.b)).filter((h, _, a) => h > Math.max(...a) * 0.25)) || 30, up = pieces.map((_, i) => i);
  const root = (i) => (up[i] === i ? i : (up[i] = root(up[i]))), tie = (i, j) => { up[root(i)] = root(j); };
  const full = pieces.map((p) => H(p.b) > tall * 0.45);
  for (let i = 0; i < pieces.length; i++) for (let j = 0; j < i; j++) {
    if (!full[i] || !full[j]) continue;
    const a = pieces[i].b, b = pieces[j].b;
    if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.4 * Math.min(H(a), H(b))) tie(i, j);
  }
  // A fraction bar ties together what sits just above and just below it.
  pieces.forEach((p, i) => {
    if (full[i] || W(p.b) < tall * 0.4) return;
    const near = (s) => pieces.map((q, j) => j).filter((j) => full[j] && CX(pieces[j].b) > p.b.x0 - 4 && CX(pieces[j].b) < p.b.x1 + 4 && (s < 0 ? p.b.y0 - pieces[j].b.y1 : pieces[j].b.y0 - p.b.y1) > -tall * 0.15 && (s < 0 ? p.b.y0 - pieces[j].b.y1 : pieces[j].b.y0 - p.b.y1) < tall * 0.42);
    const t = near(-1), l = near(1);
    if (t.length && l.length) for (const j of [...t, ...l]) tie(j, i);
  });
  const rows = new Map();
  pieces.forEach((p, i) => { if (full[i] || root(i) !== i || pieces.some((_, j) => j !== i && root(j) === i)) { const r = root(i); rows.set(r, [...(rows.get(r) || []), p]); } });
  const list = [...rows.values()].map((ps) => ({ ps, b: join(...ps.map((p) => p.b)) })), placed = new Set(list.flatMap((r) => r.ps));
  // Dashes and dots go with the line they're level with.
  for (const p of pieces) if (!placed.has(p)) {
    const y = CY(p.b), d = (r) => Math.max(r.b.y0 - y, y - r.b.y1, 0) + 0.05 * Math.abs(CY(r.b) - y), r = list.reduce((a, b) => (!a || d(b) < d(a) ? b : a), null);
    if (r && d(r) < tall) r.ps.push(p); else list.push({ ps: [p], b: p.b });
  }
  return list.map((r) => ({ ps: r.ps, b: join(...r.ps.map((p) => p.b)) })).sort((a, b) => CY(a.b) - CY(b.b));
}
// Reads twice: once to learn which letters this page uses, then with that in mind.
export function readPage(net, pieces, { letters = [] } = {}) {
  const rows = rowsOf(pieces), used = new Set(letters);
  const first = rows.map((r) => line(net, r.ps, {}));
  for (const l of first) for (const s of l.symbols) if (!s.word && isLetter(s.label) && s.raw?.[s.label] > 0.8) used.add(s.label);
  return rows.map((r, i) => (used.size ? line(net, r.ps, { letters: used }) : first[i])).filter((l) => l.symbols.length);
}
