// Handwriting that comes alive: InkNet reads an equation on the whiteboard, the
// ink flies into its graph, and changing a number by hand bends the curve.
import { $, h, icon, esc, toast, animate, reduced } from './ui.js';
import { tex } from './math.js';
import { vision } from './api.js';
import { getNet } from './net.js';
import { readInk } from './inkread.js';
import { toExpr, varsOf } from './mistakes.js';

const W = 460, H = 320;
// "y = 2 sin x", "f(x) = …" or just "x^2": a function. Anything else with x and y: a curve.
export function plotOf(latex) {
  const parts = latex.replace(/f\s*\(\s*x\s*\)/, 'y').split('='), math = globalThis.math;
  if (parts.length > 2 || !parts.at(-1).trim()) return null;
  const [l, r] = parts.map((p) => math.parse(toExpr(p)));
  const isY = (n) => n?.isSymbolNode && n.name === 'y', only = (n, ok) => varsOf(n).every((v) => ok.includes(v));
  const f = parts.length === 1 && !isY(l) ? l : isY(l) ? r : isY(r) ? l : null;
  if (f && only(f, ['x'])) return { f, node: f };
  if (r && only(l, ['x', 'y']) && only(r, ['x', 'y']) && varsOf(l, r).length) return { curve: math.parse(`(${l}) - (${r})`), node: math.parse(`(${l}) - (${r})`) };
  return null;
}
const numbers = (n) => { const out = []; n.traverse((k, path, parent) => { if (k.isConstantNode && typeof k.value === 'number' && !(parent?.isOperatorNode && parent.op === '^' && path === 'args[1]' && k.value === 2)) out.push(k); }); return out.slice(0, 5); };

export function mountAlive({ stage, page, bounds, exportImage, toScreen, busy }) {
  const btn = $('#alive'), LABEL = `${icon('wand')}Bring to life`;
  let live = null; // { el, area, items, ys, plot }
  btn.innerHTML = LABEL;
  // The row of ink the student wrote last.
  function lastRow() {
    const ink = page().items.filter((i) => i.t === 'stroke' && i.tool === 'pen');
    if (!ink.length) return null;
    const boxes = ink.map((it) => ({ it, ...bounds([it]) })), size = boxes.map((b) => b.y1 - b.y0).sort((a, b) => a - b)[Math.floor(boxes.length * 0.75)] || 30;
    const row = [boxes.at(-1)]; let grew = true;
    while (grew) { grew = false; const y0 = Math.min(...row.map((b) => b.y0)) - size * 0.35, y1 = Math.max(...row.map((b) => b.y1)) + size * 0.35; for (const b of boxes) if (!row.includes(b) && b.y0 < y1 && b.y1 > y0) { row.push(b); grew = true; } }
    return ink.filter((i) => row.some((b) => b.it === i));
  }
  // Our own network first: instant and private. The cloud model only when it's unsure.
  async function read(items) {
    const net = await getNet(), mine = readInk(net, items.map((i) => i.pts));
    let plot = null;
    try { plot = plotOf(mine.tex); } catch { /* not a full equation */ }
    if (plot && mine.sure > 0.45) return { ...mine, plot, by: 'InkNet, on this device' };
    try { const r = await vision('read', { image: { mime: 'image/jpeg', data: exportImage({ items }).url.split(',')[1] } }), p = plotOf(r.tex); if (p) return { tex: r.tex, plot: p, by: 'Cloud AI' }; } catch (e) { if (!plot) throw e; }
    if (plot) return { ...mine, plot, by: 'InkNet, on this device' };
    return { tex: mine.tex, plot: null };
  }
  const scale = () => 42, X = (x) => W / 2 + x * scale(), Y = (y) => H / 2 - y * scale();
  const values = (f) => { const c = f.compile(); return Array.from({ length: 231 }, (_, i) => { try { const v = c.evaluate({ x: (i * 2 - W / 2) / scale() }); return typeof v === 'number' ? v : NaN; } catch { return NaN; } }); };
  const pathOf = (ys) => { let d = '', pen = false, was = 0; ys.forEach((y, i) => { if (!Number.isFinite(y) || Math.abs(y) > 40 || (pen && Math.abs(y - was) > 9)) { pen = false; was = y; return; } d += `${pen ? 'L' : 'M'}${i * 2} ${Y(y).toFixed(1)}`; pen = true; was = y; }); return d; };
  function implicit(node) { // marching squares
    const c = node.compile(), s = 7, nx = Math.ceil(W / s), ny = Math.ceil(H / s), v = []; let d = '';
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let z; try { z = c.evaluate({ x: (i * s - W / 2) / scale(), y: (H / 2 - j * s) / scale() }); } catch { z = NaN; } v.push(typeof z === 'number' ? z : NaN); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], z = q.map(([a, b]) => v[b * (nx + 1) + a]), cut = [];
      for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if ((z[k] < 0) !== (z[m] < 0) && Number.isFinite(z[k] + z[m])) { const t = z[k] / (z[k] - z[m]); cut.push(`${((q[k][0] + (q[m][0] - q[k][0]) * t) * s).toFixed(1)} ${((q[k][1] + (q[m][1] - q[k][1]) * t) * s).toFixed(1)}`); } }
      for (let k = 0; k + 1 < cut.length; k += 2) d += `M${cut[k]}L${cut[k + 1]}`;
    }
    return d;
  }
  const grid = () => { let s = ''; for (let x = -5; x <= 5; x++) s += `<path class="g${x ? '' : ' ax'}" d="M${X(x)} 0V${H}"/>`; for (let y = -3; y <= 3; y++) s += `<path class="g${y ? '' : ' ax'}" d="M0 ${Y(y)}H${W}"/>`; return s; };
  function paint(ms = 0) {
    const p = $('.al-curve', live.el);
    if (live.plot.curve) { live.ys = null; p.setAttribute('d', implicit(live.plot.curve)); return; }
    const to = values(live.plot.f), from = live.ys;
    live.ys = to;
    if (!ms || reduced || !from) return p.setAttribute('d', pathOf(to));
    const o = { t: 0 }; // bend from the old curve to the new one
    animate(o, { t: 1, duration: ms, ease: 'outElastic(1,.6)', onUpdate: () => p.setAttribute('d', pathOf(to.map((y, i) => (Number.isFinite(from[i]) ? from[i] + (y - from[i]) * o.t : y)))) });
  }
  function dials() {
    const el = $('.al-nums', live.el), ns = numbers(live.plot.node);
    el.innerHTML = ns.length ? `<span>Drag a number:</span>${ns.map((n, i) => `<button data-n="${i}" aria-label="Number ${n.value}, use arrow keys to change">${n.value}</button>`).join('')}` : '';
    el.querySelectorAll('button').forEach((b, i) => {
      const n = ns[i]; let from = null;
      const set = (v) => { n.value = Math.round(v * 10) / 10; b.textContent = n.value; paint(); };
      b.addEventListener('pointerdown', (e) => { from = [e.clientX, n.value]; try { b.setPointerCapture(e.pointerId); } catch { /* scripted */ } e.stopPropagation(); });
      b.addEventListener('pointermove', (e) => { if (from) set(from[1] + (e.clientX - from[0]) / 25); });
      b.addEventListener('pointerup', () => { from = null; });
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5 }[e.key]; if (d) { e.preventDefault(); set(n.value + d); } });
    });
  }
  function place() {
    if (!live) return;
    const [sx, sy] = toScreen(live.area.x0, live.area.y1), w = stage.clientWidth, hh = stage.clientHeight;
    live.el.style.left = `${Math.max(12, Math.min(w - live.el.offsetWidth - 12, sx))}px`; live.el.style.top = `${Math.max(12, Math.min(hh - live.el.offsetHeight - 74, sy + 22))}px`;
  }
  // Each point of ink flies to its place on the curve.
  function fly(items) {
    const ys = live.ys, svg = $('svg', live.el);
    if (reduced || !ys) return;
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), sr = stage.getBoundingClientRect(), r = svg.getBoundingClientRect(), k = r.width / W;
    cv.width = stage.clientWidth * dpr; cv.height = stage.clientHeight * dpr; cv.className = 'al-fly'; stage.append(cv); c.scale(dpr, dpr);
    const ink = items.flatMap((i) => i.pts), good = ys.map((y, i) => [i * 2, Y(y)]).filter(([, y]) => y > 0 && y < H), N = 260;
    if (!good.length) return cv.remove();
    const dots = Array.from({ length: N }, (_, i) => { const a = ink[Math.floor((i / N) * ink.length)], b = good[Math.floor((i / N) * good.length)]; return { a: toScreen(a[0], a[1]), b: [r.left - sr.left + b[0] * k, r.top - sr.top + b[1] * k], wait: (i / N) * 0.35, up: 30 + Math.random() * 70 }; });
    const curve = $('.al-curve', live.el), o = { t: 0 }; curve.style.opacity = 0;
    animate(o, { t: 1, duration: 1250, ease: 'linear', onUpdate: () => {
      c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#2c46f5';
      for (const d of dots) { const t = Math.max(0, Math.min(1, (o.t - d.wait) / 0.65)), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; c.beginPath(); c.arc(d.a[0] + (d.b[0] - d.a[0]) * e, d.a[1] + (d.b[1] - d.a[1]) * e - Math.sin(Math.PI * e) * d.up, 2.6, 0, 7); c.fill(); }
    }, onComplete: () => { curve.style.opacity = 1; cv.remove(); } });
  }
  let raf = 0;
  function ride(t) { // a point that travels along the curve
    if (!live) return;
    raf = requestAnimationFrame(ride);
    const dot = $('.al-dot', live.el), i = Math.round(((Math.sin(t / 2600) + 1) / 2) * 200 + 15), y = live.ys?.[i];
    if (!Number.isFinite(y)) { dot.setAttribute('r', 0); return; }
    dot.setAttribute('r', 6); dot.setAttribute('cx', i * 2); dot.setAttribute('cy', Y(y));
  }
  function show(r, items) {
    const first = !live;
    if (first) {
      const el = h(`<div class="wb-alive floating"><header><span class="al-tex"></span><button class="btn btn-ghost btn-icon btn-sm" aria-label="Close the graph">${icon('x')}</button></header><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph">${grid()}<path class="al-curve"/><circle class="al-dot" r="0"/></svg><div class="al-nums"></div><footer class="al-by"></footer></div>`);
      $('button', el).addEventListener('click', close);
      stage.append(el); live = { el, ys: null };
    }
    live.plot = r.plot; live.items = items; live.area = bounds(items);
    $('.al-tex', live.el).innerHTML = tex(r.tex); $('.al-by', live.el).textContent = `Read by ${r.by}. Change a number in your handwriting and watch.`;
    paint(first ? 0 : 900); dials(); place();
    if (first) { if (!reduced) animate(live.el, { opacity: [0, 1], scale: [0.94, 1], duration: 380, ease: 'outExpo' }); fly(items); if (!reduced) raf = requestAnimationFrame(ride); }
  }
  function close() { cancelAnimationFrame(raf); live?.el.remove(); live = null; }
  let turn = 0;
  async function run(quiet) {
    const items = lastRow(), id = ++turn;
    if (!items) { if (!quiet) toast('Write an equation first, like y = 2sin(x).'); return; }
    btn.disabled = true; btn.innerHTML = '<span class="loader"></span>Reading';
    try {
      const r = await read(items);
      if (id !== turn) return;
      if (!r.plot) { if (!quiet) toast(r.tex ? `I read "${r.tex}", which I can't graph. Try y = something with x.` : "I couldn't read that. Try writing it a little bigger.", 'info', 4200); } else show(r, items);
    } catch (e) { if (!quiet) toast(e.message, 'bad'); } finally { if (id === turn) { btn.disabled = false; btn.innerHTML = LABEL; } }
  }
  btn.addEventListener('click', () => { close(); run(false); });
  getNet().catch(() => {}); // ready before it's needed
  let wait = 0;
  return {
    place, close,
    // Ink changed near the equation: read it again once the pen rests.
    changed(items) {
      if (!live) return;
      const a = live.area, pad = (a.y1 - a.y0) * 0.6, near = items.some((i) => { const b = bounds([i]); return b && b.x0 < a.x1 + pad * 2 && b.x1 > a.x0 - pad && b.y0 < a.y1 + pad && b.y1 > a.y0 - pad; });
      if (near) { clearTimeout(wait); wait = setTimeout(() => { if (live && !busy()) run(true); }, 850); }
    }
  };
}
