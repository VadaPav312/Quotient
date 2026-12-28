import { initPage, animate, stagger, utils, reduced, $, $$, h, icon, esc, store, toast, confirmDialog, sound } from '../ui.js';
import { rich } from '../math.js';
import { vision } from '../api.js';
import { diagnoseWork } from '../mistakes.js';
import { getNet, keepNet } from '../net.js';
import { fromStrokes, readPage } from '../inkread.js';
import { checkLines, lessons, study } from '../offcheck.js';
import { whyCard } from '../why.js';
import { mountAlive } from '../alive.js';

initPage('whiteboard');

// ── Elements & icons ───────────────────────────────────────────────────────
const stage = $('#stage'), cv = $('#board'), ctx = cv.getContext('2d'), marks = $('#marks');
const TOOL_ICONS = { pen: 'pen', marker: 'marker', eraser: 'eraser', line: 'line', rect: 'square', circle: 'circle', hand: 'hand' };
$$('#tools [data-tool]').forEach((b) => { b.innerHTML = icon(TOOL_ICONS[b.dataset.tool]); });
$('#undo').innerHTML = icon('undo'); $('#redo').innerHTML = icon('redo'); $('#grid').innerHTML = icon('grid');
$('#clear').innerHTML = icon('trash'); $('#save').innerHTML = icon('download'); $('#panel-close').innerHTML = icon('x');
const checkBtn = $('#check');
const CHECK_LABEL = `${icon('scan')}Check my work`;
checkBtn.innerHTML = CHECK_LABEL;

const COLORS = ['#111110', '#2c46f5', '#dc2626', '#16a34a', '#d97706', '#7c3aed'];
const SIZES = [2, 4, 8];
$('#colors').innerHTML = COLORS.map((c, i) => `<button data-color="${c}" style="background:${c}" class="${i ? '' : 'on'}" aria-label="Color ${i + 1}"></button>`).join('');
$('#sizes').innerHTML = SIZES.map((s, i) => `<button data-size="${s}" class="${i === 1 ? 'on' : ''}" aria-label="Size ${s}"><i style="width:${s + 3}px;height:${s + 3}px"></i></button>`).join('');

// ── State ──────────────────────────────────────────────────────────────────
// A page is { items: [...], problem, view: {x, y, z} }.
// Items: { t: 'stroke', tool: 'pen'|'marker', color, size, pts: [[x,y,p],...] }
//        { t: 'line'|'rect'|'circle', color, size, a: [x,y], b: [x,y] }
const saved = store.get('whiteboard:pages', null);
let pages = saved?.length ? saved : [newPage()];
let cur = Math.min(store.get('whiteboard:cur', 0), pages.length - 1);
let tool = 'pen', color = COLORS[0], size = SIZES[1], showGrid = store.get('whiteboard:grid', true);
const undoStack = pages.map(() => []), redoStack = pages.map(() => []);
let results = null; // last check result for the current page
function newPage() { return { items: [], problem: '', view: { x: 0, y: 0, z: 1 } }; }
const page = () => pages[cur];

let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { store.set('whiteboard:pages', pages); store.set('whiteboard:cur', cur); }
    catch { toast('This board is too big to save locally. Download it to keep a copy.', 'bad'); }
  }, 300);
}

// Problem handoff from Practice/Learn.
const handoff = store.get('whiteboard:handoff', null);
if (handoff) {
  store.del('whiteboard:handoff');
  if (page().items.length) { pages.push(newPage()); undoStack.push([]); redoStack.push([]); cur = pages.length - 1; }
  page().problem = handoff.q;
  page().trusted = !!handoff.trusted;
}

// ── Canvas sizing & view ─────────────────────────────────────────────────────
let W = 0, H = 0, DPR = 1;
function resize() {
  const r = stage.getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width; H = r.height;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  marks.setAttribute('viewBox', `0 0 ${W} ${H}`);
  draw();
}
new ResizeObserver(resize).observe(stage);

const toWorld = (sx, sy) => { const v = page().view; return [(sx - v.x) / v.z, (sy - v.y) / v.z]; };
const toScreen = (wx, wy) => { const v = page().view; return [wx * v.z + v.x, wy * v.z + v.y]; };

// ── Rendering ──────────────────────────────────────────────────────────────
function drawGrid(v) {
  const step = 32 * v.z;
  if (step < 8) return;
  ctx.save();
  ctx.fillStyle = 'rgba(17,17,16,0.16)';
  const ox = ((v.x % step) + step) % step, oy = ((v.y % step) + step) % step;
  const r = Math.max(0.8, Math.min(1.4, v.z));
  for (let x = ox; x < W; x += step) for (let y = oy; y < H; y += step) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function strokePath(c, it) {
  const pts = it.pts;
  if (pts.length === 1) {
    c.beginPath(); c.arc(pts[0][0], pts[0][1], it.size * (it.tool === 'marker' ? 2.6 : 0.6), 0, Math.PI * 2); c.fillStyle = it.color; c.fill(); return;
  }
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = it.color;
  if (it.tool === 'marker') {
    c.lineWidth = it.size * 5;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
    c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    c.stroke();
    return;
  }
  // Pen: pressure-aware width via segment-by-segment quadratic curves.
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1], p1 = pts[i];
    const pm = i < pts.length - 1 ? [(p1[0] + pts[i + 1][0]) / 2, (p1[1] + pts[i + 1][1]) / 2] : p1;
    const start = i === 1 ? p0 : [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    c.lineWidth = it.size * (0.55 + (p1[2] ?? 0.5) * 0.9);
    c.beginPath(); c.moveTo(start[0], start[1]); c.quadraticCurveTo(p1[0], p1[1], pm[0], pm[1]); c.stroke();
  }
}
function drawItem(c, it) {
  c.save();
  if (it.t === 'stroke') {
    if (it.tool === 'marker') { c.globalAlpha = 0.28; c.globalCompositeOperation = 'multiply'; }
    strokePath(c, it);
  } else {
    c.strokeStyle = it.color; c.lineWidth = it.size * 1.1; c.lineCap = 'round'; c.lineJoin = 'round';
    const [ax, ay] = it.a, [bx, by] = it.b;
    c.beginPath();
    if (it.t === 'line') { c.moveTo(ax, ay); c.lineTo(bx, by); }
    if (it.t === 'rect') c.roundRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay), 3);
    if (it.t === 'circle') c.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
let live = null, alive = null; // item being drawn; the living graph
function draw() {
  const v = page().view;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (showGrid) drawGrid(v);
  ctx.setTransform(DPR * v.z, 0, 0, DPR * v.z, DPR * v.x, DPR * v.y);
  for (const it of page().items) drawItem(ctx, it);
  if (live) drawItem(ctx, live);
  drawMarks();
  alive?.place();
  $('#zoom-reset').textContent = `${Math.round(v.z * 100)}%`;
}
let raf = 0;
const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };

// ── History ──────────────────────────────────────────────────────────────────
function commit(op) { alive?.changed(op.item ? [op.item] : op.entries ? op.entries.map((e) => e.item) : []); undoStack[cur].push(op); redoStack[cur].length = 0; clearResults(); persist(); syncHistoryBtns(); }
function applyOp(op, reverse) {
  const items = page().items;
  if (op.type === 'add') { if (reverse) items.splice(items.indexOf(op.item), 1); else items.push(op.item); }
  if (op.type === 'remove') {
    if (reverse) op.entries.slice().sort((a, b) => a.i - b.i).forEach(({ i, item }) => items.splice(i, 0, item));
    else op.entries.forEach(({ item }) => items.splice(items.indexOf(item), 1));
  }
  if (op.type === 'clear') { if (reverse) page().items = op.items.slice(); else page().items = []; }
}
function undo() { const op = undoStack[cur].pop(); if (!op) return; applyOp(op, true); redoStack[cur].push(op); clearResults(); persist(); draw(); syncHistoryBtns(); }
function redo() { const op = redoStack[cur].pop(); if (!op) return; applyOp(op, false); undoStack[cur].push(op); clearResults(); persist(); draw(); syncHistoryBtns(); }
function syncHistoryBtns() { $('#undo').disabled = !undoStack[cur].length; $('#redo').disabled = !redoStack[cur].length; }

// ── Pointer input ──────────────────────────────────────────────────────────────
const pointers = new Map();
let mode = null, panStart = null, pinch = null, spaceDown = false, erased = null;
function pressure(e) { return e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5; }

cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (pointers.size === 2) { // two-finger pan/zoom; cancel the stroke in progress
    live = null; mode = 'pinch';
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], view: { ...page().view } };
    return;
  }
  if (tool === 'hand' || spaceDown || e.button === 1) {
    mode = 'pan'; panStart = { x: e.offsetX, y: e.offsetY, view: { ...page().view } }; stage.classList.add('grabbing'); return;
  }
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const [x, y] = toWorld(e.offsetX, e.offsetY);
  if (tool === 'eraser') { mode = 'erase'; erased = []; eraseAt(x, y); return; }
  mode = 'draw';
  if (tool === 'pen' || tool === 'marker') live = { t: 'stroke', tool, color: tool === 'marker' && color === COLORS[0] ? '#f5d90a' : color, size, pts: [[round(x), round(y), pressure(e)]] };
  else live = { t: tool, color, size, a: [round(x), round(y)], b: [round(x), round(y)] };
  schedule();
});
const round = (n) => Math.round(n * 10) / 10;

cv.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (mode === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const z = clampZ(pinch.view.z * (d / pinch.d));
    const wx = (pinch.c[0] - pinch.view.x) / pinch.view.z, wy = (pinch.c[1] - pinch.view.y) / pinch.view.z;
    Object.assign(page().view, { z, x: c[0] - wx * z, y: c[1] - wy * z });
    schedule(); return;
  }
  if (mode === 'pan') { const v = page().view; v.x = panStart.view.x + (e.offsetX - panStart.x); v.y = panStart.view.y + (e.offsetY - panStart.y); schedule(); return; }
  const [x, y] = toWorld(e.offsetX, e.offsetY);
  if (mode === 'erase') { eraseAt(x, y); return; }
  if (mode !== 'draw' || !live) return;
  if (live.t === 'stroke') {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) {
      const [cx, cy] = toWorld(ev.offsetX, ev.offsetY);
      const last = live.pts[live.pts.length - 1];
      if (Math.hypot(cx - last[0], cy - last[1]) * page().view.z < 1.5) continue;
      live.pts.push([round(cx), round(cy), pressure(ev)]);
    }
  } else {
    let bx = x, by = y;
    if (e.shiftKey) { // constrain: square/circle, or 45° lines
      const dx = x - live.a[0], dy = y - live.a[1];
      if (live.t === 'line') { const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy); bx = live.a[0] + Math.cos(ang) * len; by = live.a[1] + Math.sin(ang) * len; }
      else { const m = Math.max(Math.abs(dx), Math.abs(dy)); bx = live.a[0] + Math.sign(dx || 1) * m; by = live.a[1] + Math.sign(dy || 1) * m; }
    }
    live.b = [round(bx), round(by)];
  }
  schedule();
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (mode === 'pinch') { if (pointers.size === 0) { mode = null; persist(); } return; }
  if (mode === 'pan') { stage.classList.remove('grabbing'); persist(); }
  if (mode === 'erase' && erased.length) commit({ type: 'remove', entries: erased });
  if (mode === 'draw' && live) {
    const tiny = live.t !== 'stroke' && Math.hypot(live.b[0] - live.a[0], live.b[1] - live.a[1]) < 3;
    if (!tiny) { page().items.push(live); commit({ type: 'add', item: live }); }
    live = null; schedule();
  }
  mode = null; erased = null;
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function hits(it, x, y, r) {
  if (it.t === 'stroke') {
    const pad = r + (it.tool === 'marker' ? it.size * 2.5 : it.size / 2);
    if (it.pts.length === 1) return Math.hypot(it.pts[0][0] - x, it.pts[0][1] - y) < pad;
    for (let i = 1; i < it.pts.length; i++) if (distToSeg(x, y, it.pts[i - 1][0], it.pts[i - 1][1], it.pts[i][0], it.pts[i][1]) < pad) return true;
    return false;
  }
  const [ax, ay] = it.a, [bx, by] = it.b, pad = r + it.size;
  if (it.t === 'line') return distToSeg(x, y, ax, ay, bx, by) < pad;
  if (it.t === 'rect') {
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
    return [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].some(([a, b, c, d]) => distToSeg(x, y, a, b, c, d) < pad);
  }
  const cx = (ax + bx) / 2, cy = (ay + by) / 2, rx = Math.abs(bx - ax) / 2 || 1, ry = Math.abs(by - ay) / 2 || 1;
  const k = Math.hypot((x - cx) / rx, (y - cy) / ry);
  return Math.abs(k - 1) * Math.min(rx, ry) < pad;
}
function eraseAt(x, y) {
  const r = 10 / page().view.z;
  const items = page().items;
  for (let i = items.length - 1; i >= 0; i--) {
    if (hits(items[i], x, y, r)) { erased.push({ i, item: items[i] }); items.splice(i, 1); }
  }
  schedule();
}

// Wheel: scroll pans, pinch/ctrl+wheel zooms (trackpads send ctrl+wheel for pinch).
const clampZ = (z) => Math.max(0.25, Math.min(4, z));
stage.addEventListener('wheel', (e) => {
  if (!e.target.closest('#board')) return;
  e.preventDefault();
  const v = page().view;
  if (e.ctrlKey || e.metaKey) zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.01));
  else { v.x -= e.deltaX; v.y -= e.deltaY; schedule(); persist(); }
}, { passive: false });
function zoomAt(sx, sy, factor, animated = false) {
  const v = page().view, z = clampZ(v.z * factor);
  const wx = (sx - v.x) / v.z, wy = (sy - v.y) / v.z;
  const target = { z, x: sx - wx * z, y: sy - wy * z };
  if (animated && !reduced) animate(v, { ...target, duration: 320, ease: 'outExpo', onUpdate: schedule, onComplete: persist });
  else { Object.assign(v, target); schedule(); persist(); }
}
$('#zoom-in').addEventListener('click', () => zoomAt(W / 2, H / 2, 1.25, true));
$('#zoom-out').addEventListener('click', () => zoomAt(W / 2, H / 2, 0.8, true));
$('#zoom-reset').addEventListener('click', () => { const v = page().view; animate(v, { x: 0, y: 0, z: 1, duration: 400, ease: 'outExpo', onUpdate: schedule, onComplete: persist }); });

// ── Toolbar ──────────────────────────────────────────────────────────────────
function setTool(t) {
  tool = t; stage.dataset.tool = t;
  $$('#tools [data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
  const on = $(`#tools [data-tool="${t}"]`);
  if (!reduced) animate(on, { scale: [0.85, 1], duration: 400, ease: 'outBack' });
}
$('#tools').addEventListener('click', (e) => {
  const t = e.target.closest('[data-tool]'); if (t) return setTool(t.dataset.tool);
  const c = e.target.closest('[data-color]');
  if (c) { color = c.dataset.color; $$('#colors button').forEach((b) => b.classList.toggle('on', b === c)); if (tool === 'eraser' || tool === 'hand') setTool('pen'); animate(c, { scale: [0.7, 1], duration: 400, ease: 'outBack' }); return; }
  const s = e.target.closest('[data-size]');
  if (s) { size = +s.dataset.size; $$('#sizes button').forEach((b) => b.classList.toggle('on', b === s)); }
});
$('#undo').addEventListener('click', undo);
$('#redo').addEventListener('click', redo);
$('#grid').addEventListener('click', () => { showGrid = !showGrid; store.set('whiteboard:grid', showGrid); $('#grid').classList.toggle('on', showGrid); draw(); });
$('#grid').classList.toggle('on', showGrid);
$('#clear').addEventListener('click', async () => {
  if (!page().items.length) return;
  if (!(await confirmDialog('Clear this page?', 'You can undo this afterwards.', 'Clear page', true))) return;
  commit({ type: 'clear', items: page().items.slice() });
  page().items = [];
  draw();
});
$('#save').addEventListener('click', () => {
  const url = exportImage({ mime: 'image/png', maxSide: 2400, pad: 40 })?.url;
  if (!url) return toast('Nothing to download yet.');
  const a = document.createElement('a'); a.href = url; a.download = `whiteboard-page-${cur + 1}.png`; a.click();
});

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (mod) return;
  if (e.code === 'Space' && !spaceDown) { spaceDown = true; stage.classList.add('panning'); e.preventDefault(); return; }
  const map = { p: 'pen', h: 'marker', e: 'eraser', l: 'line', r: 'rect', o: 'circle' };
  if (map[e.key.toLowerCase()]) setTool(map[e.key.toLowerCase()]);
});
document.addEventListener('keyup', (e) => { if (e.code === 'Space') { spaceDown = false; stage.classList.remove('panning'); } });

// ── Pages ──────────────────────────────────────────────────────────────────────
function renderPages() {
  $('#pages').innerHTML = pages.map((_, i) => `<button class="btn btn-ghost btn-sm page-btn${i === cur ? ' on' : ''}" data-page="${i}">${i + 1}</button>`).join('')
    + `<button class="btn btn-ghost btn-icon btn-sm" id="add-page" title="New page">${icon('plus')}</button>`
    + (pages.length > 1 ? `<button class="btn btn-ghost btn-icon btn-sm" id="del-page" title="Delete this page">${icon('minus')}</button>` : '');
}
$('#pages').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-page]');
  if (b) return goPage(+b.dataset.page);
  if (e.target.closest('#add-page')) { pages.push(newPage()); undoStack.push([]); redoStack.push([]); goPage(pages.length - 1); return; }
  if (e.target.closest('#del-page')) {
    if (page().items.length && !(await confirmDialog(`Delete page ${cur + 1}?`, 'Its drawing will be gone for good.', 'Delete page', true))) return;
    pages.splice(cur, 1); undoStack.splice(cur, 1); redoStack.splice(cur, 1);
    goPage(Math.max(0, cur - 1));
  }
});
function goPage(i) {
  const dir = i > cur ? 1 : -1;
  cur = i; results = null; alive?.close();
  renderPages(); renderProblem(); syncHistoryBtns(); closePanel(true); persist();
  draw();
  if (!reduced) animate(cv, { opacity: [0.2, 1], x: [24 * dir, 0], duration: 380, ease: 'outExpo' });
}

// ── Problem card ─────────────────────────────────────────────────────────────────
const pInput = $('#problem-input'), pView = $('#problem-view');
function renderProblem() {
  const p = page().problem || '';
  pView.innerHTML = p ? rich(p, { trusted: !!page().trusted }) : '';
  pInput.value = page().trusted ? '' : p;
  pInput.hidden = true; pView.hidden = false;
  $('#problem-edit').textContent = p ? 'Edit' : 'Add';
}
$('#problem-edit').addEventListener('click', () => {
  if (pInput.hidden) {
    pInput.hidden = false; pView.hidden = true;
    if (page().trusted) pInput.value = pView.textContent.trim();
    pInput.focus(); $('#problem-edit').textContent = 'Done';
  } else saveProblem();
});
function saveProblem() { page().problem = pInput.value.trim(); page().trusted = false; persist(); renderProblem(); }
pInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveProblem(); } });

// ── Export ─────────────────────────────────────────────────────────────────────────
function bounds(items) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  for (const it of items) {
    if (it.t === 'stroke') { const r = it.tool === 'marker' ? it.size * 2.5 : it.size; it.pts.forEach(([x, y]) => add(x, y, r)); }
    else { add(it.a[0], it.a[1], it.size); add(it.b[0], it.b[1], it.size); }
  }
  return isFinite(x0) ? { x0, y0, x1, y1 } : null;
}
function exportImage({ mime = 'image/jpeg', maxSide = 1600, pad = 30, quality = 0.85, items = page().items } = {}) {
  const b = bounds(items);
  if (!b) return null;
  const bw = b.x1 - b.x0 + pad * 2, bh = b.y1 - b.y0 + pad * 2;
  // Upscale small drawings so handwriting is legible, cap big ones.
  const scale = Math.min(maxSide / Math.max(bw, bh), 2.5);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bw * scale)); c.height = Math.max(1, Math.round(bh * scale));
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(scale, 0, 0, scale, (pad - b.x0) * scale, (pad - b.y0) * scale);
  for (const it of items) drawItem(g, it);
  return { url: c.toDataURL(mime, quality), frame: { x0: b.x0 - pad, y0: b.y0 - pad, w: bw, h: bh } };
}

// ── Check my work ──────────────────────────────────────────────────────────────────
function clearResults() { if (results) { results = null; drawMarks(); } }
// If the AI left out where a line is, find it from the ink: strokes that overlap
// vertically form a row. Only used when the rows match the lines it read.
function fillBoxes(steps, f) {
  if (steps.every((s) => s.box)) return steps;
  const rows = [];
  for (const b of page().items.map((it) => bounds([it])).filter(Boolean).sort((a, z) => a.y0 - z.y0)) {
    const r = rows[rows.length - 1];
    if (r && b.y0 <= r.y1) { r.x0 = Math.min(r.x0, b.x0); r.x1 = Math.max(r.x1, b.x1); r.y1 = Math.max(r.y1, b.y1); }
    else rows.push({ ...b });
  }
  if (rows.length !== steps.length) return steps;
  const X = (x) => ((x - f.x0) / f.w) * 1000, Y = (y) => ((y - f.y0) / f.h) * 1000;
  return steps.map((s, i) => (s.box ? s : { ...s, box: [Y(rows[i].y0), X(rows[i].x0), Y(rows[i].y1), X(rows[i].x1)] }));
}
function drawMarks() {
  if (!results) { marks.innerHTML = ''; return; }
  const f = results.frame;
  marks.innerHTML = results.steps.map((s, i) => {
    if (!s.box || s.status === 'ok') return '';
    const [ymin, xmin, ymax, xmax] = s.box;
    const [sx0, sy0] = toScreen(f.x0 + (xmin / 1000) * f.w, f.y0 + (ymin / 1000) * f.h);
    const [sx1, sy1] = toScreen(f.x0 + (xmax / 1000) * f.w, f.y0 + (ymax / 1000) * f.h);
    const x = sx0 - 6, y = sy0 - 5, w = sx1 - sx0 + 12, hgt = sy1 - sy0 + 10;
    return `<g data-step="${i}"><rect class="m-${s.status}${results.active === i ? ' m-active' : ''}" x="${x}" y="${y}" width="${w}" height="${hgt}" rx="8"/>
      <rect class="tag ${s.status}" x="${x + w - 22}" y="${y - 10}" width="22" height="20" rx="6" style="stroke:none"/>
      <text x="${x + w - 11}" y="${y + 4}" text-anchor="middle" fill="#fff">${i + 1}</text></g>`;
  }).join('');
}

const panel = $('#panel'), pbody = $('#panel-body');
function openPanel() {
  if (!panel.hidden) return;
  panel.hidden = false;
  if (!reduced) animate(panel, { x: [40, 0], opacity: [0, 1], duration: 450, ease: 'outExpo' });
}
function closePanel(instant) {
  if (panel.hidden) return;
  if (instant || reduced) { panel.hidden = true; clearResults(); return; }
  animate(panel, { x: 40, opacity: 0, duration: 220, ease: 'inQuad', onComplete: () => { panel.hidden = true; utils.set(panel, { x: 0, opacity: 1 }); } });
  clearResults();
}
$('#panel-close').addEventListener('click', () => closePanel());

let scanning = null;
function startScan() {
  const line = h('<div class="scan-line"></div>');
  stage.append(line);
  const a = reduced ? null : animate(line, { y: [-120, H], duration: 1500, loop: true, ease: 'inOutSine', alternate: true });
  return () => { a?.pause(); line.remove(); };
}

// The page as InkNet reads it: one entry per line of writing.
async function readRows(problem = '') {
  const net = await getNet(), ink = page().items.filter((i) => i.t === 'stroke' && i.tool === 'pen').map((i) => i.pts);
  return { net, rows: ink.length ? readPage(net, fromStrokes(ink), { letters: problem.match(/(?<![a-zA-Z\\])[a-z](?![a-zA-Z])/g) || [] }) : [] };
}
// AI first. With no connection, or when it can't answer, the device does it alone.
async function checkPage(img, problem) {
  let why = 'offline';
  if (navigator.onLine) try {
    const r = await vision('whiteboard', { image: { mime: 'image/jpeg', data: img.url.split(',')[1] }, problem }, { signal: AbortSignal.timeout(40_000) });
    setTimeout(() => learnFrom(r.steps).catch(() => {}), 900);
    return r;
  } catch (e) {
    if (e.status >= 400 && e.status < 500 && e.status !== 429) throw e; // the server said no, for example during a quiz
    why = navigator.onLine && e.status !== 0 ? 'busy' : 'offline';
  }
  if (store.get('ai-paused', 0) > Date.now()) throw new Error('Checking is paused while you have a quiz or test open.');
  const { rows } = await readRows(problem), f = img.frame;
  const X = (x) => ((x - f.x0) / f.w) * 1000, Y = (y) => ((y - f.y0) / f.h) * 1000;
  return { ...checkLines(problem, rows.map((r) => ({ tex: r.tex, sure: r.sure, box: [Y(r.b.y0), X(r.b.x0), Y(r.b.y1), X(r.b.x1)] }))), why };
}
// Quietly, after the AI has answered: learn from any symbol it read better than InkNet did.
async function learnFrom(steps) {
  const { net, rows } = await readRows(page().problem || '');
  if (await study(net, lessons(net, rows, steps.map((s) => s.work)))) keepNet(net);
}

checkBtn.addEventListener('click', async () => {
  if (scanning) return;
  if (!pInput.hidden) saveProblem();
  const img = exportImage();
  if (!img) { toast('Write out your work first.'); shake(checkBtn); return; }
  checkBtn.disabled = true; checkBtn.innerHTML = '<span class="loader"></span>Checking';
  const stop = startScan();
  scanning = true;
  openPanel();
  pbody.innerHTML = `<div class="skeleton" style="height:70px;margin-bottom:16px"></div>${[0, 1, 2].map(() => '<div class="skeleton" style="height:64px;margin-bottom:8px"></div>').join('')}<p class="faint" style="font-size:13px;margin-top:10px">Reading your handwriting…</p>`;
  try {
    const problem = page().trusted ? pView.textContent.trim() : page().problem;
    const res = await checkPage(img, problem || '');
    results = { ...res, steps: fillBoxes(res.steps, img.frame), frame: img.frame, active: null };
    renderResults();
    sound(res.verdict === 'correct' ? 'done' : 'bad');
  } catch (e) {
    pbody.innerHTML = `<div class="verdict unreadable"><span class="v-icon">${icon('x')}</span><div><h3>Couldn't check this</h3><p>${esc(e.message)}</p></div></div><p class="muted">You can still <a class="link" href="/why">type the line</a> and see what went wrong.</p>`;
  } finally {
    stop(); scanning = null;
    checkBtn.disabled = false; checkBtn.innerHTML = CHECK_LABEL;
  }
});
function shake(el) { if (!reduced) animate(el, { x: [0, -6, 6, -4, 4, 0], duration: 360, ease: 'inOutSine' }); }

const VERDICT = {
  correct: ['check', 'Looks right'],
  mistakes: ['x', 'Found a mistake'],
  incomplete: ['clock', 'Not finished yet'],
  unreadable: ['eye', "Couldn't read that"]
};
function renderResults() {
  const r = results;
  const errors = r.steps.filter((s) => s.status === 'error').length;
  const [ic, title] = VERDICT[r.verdict];
  pbody.innerHTML = `
    ${r.by === 'device' ? `<p class="wb-off">${icon('bolt')}<span><b>${r.why === 'busy' ? 'The AI is busy, so this was checked on your device.' : "You're offline, so this was checked on your device."}</b> If a line was read wrong, write it a little larger.</span></p>` : ''}
    <div class="verdict ${r.verdict}"><span class="v-icon">${icon(ic)}</span><div><h3>${r.verdict === 'mistakes' && errors > 1 ? `Found ${errors} mistakes` : title}</h3><p class="rich">${rich(r.summary)}</p></div></div>
    ${r.problem ? `<p class="eyebrow" style="margin-bottom:6px">Problem</p><div class="rich" style="margin-bottom:16px">${rich(r.problem)}</div>` : ''}
    ${r.steps.length ? `<p class="eyebrow" style="margin-bottom:8px">Line by line</p>` : ''}
    <div class="wb-lines">${r.steps.map((s, i) => `
      <div class="wb-line ${s.status}" data-i="${i}">
        <div class="l-top"><span class="dot"></span>Line ${i + 1} · ${s.status === 'ok' ? 'Correct' : s.status === 'error' ? 'Mistake' : 'Check this'}</div>
        ${s.work ? `<div class="l-work rich">${rich(s.work.includes('$') ? s.work : `$${s.work}$`)}</div>` : ''}
        ${s.comment ? `<div class="l-comment rich">${rich(s.comment)}</div>` : ''}
      </div>`).join('')}</div>
    ${r.correctAnswer ? `<div class="answer-box"><span class="eyebrow">Correct answer</span><div class="rich" style="margin-top:4px">${rich(r.correctAnswer.includes('$') ? r.correctAnswer : `$${r.correctAnswer}$`)}</div></div>` : ''}`;
  if (!reduced) animate([...pbody.children, ...$$('.wb-line', pbody)], { opacity: [0, 1], y: [10, 0], delay: stagger(45), duration: 450, ease: 'outExpo' });
  // The same mistake as a moving picture, when it's one we know.
  const found = r.verdict === 'mistakes' ? diagnoseWork(r.problem || page().problem, r.steps) : null, pic = found && whyCard(found.d, { compact: true });
  if (pic) { pic.classList.add('wb-why'); $('.wb-lines', pbody).children[found.line].after(pic); }
  drawMarks();
  if (!reduced) animate($$('#marks rect.m-error, #marks rect.m-warning'), { opacity: [0, 1], scale: [1.08, 1], duration: 500, delay: stagger(80, { start: 200 }), ease: 'outBack' });
}
pbody.addEventListener('click', (e) => {
  const line = e.target.closest('.wb-line');
  if (!line || !results) return;
  const i = +line.dataset.i;
  results.active = results.active === i ? null : i;
  $$('.wb-line', pbody).forEach((l) => l.classList.toggle('active', +l.dataset.i === results.active));
  const s = results.steps[i];
  if (s.box && results.active === i) { // pan so the line is centered
    const f = results.frame, v = page().view;
    const cx = f.x0 + ((s.box[1] + s.box[3]) / 2000) * f.w, cy = f.y0 + ((s.box[0] + s.box[2]) / 2000) * f.h;
    animate(v, { x: W / 2 - cx * v.z, y: H / 2 - cy * v.z, duration: 500, ease: 'outExpo', onUpdate: schedule, onComplete: persist });
  } else drawMarks();
});

alive = mountAlive({ stage, page, bounds, exportImage, toScreen, busy: () => mode === 'draw' || mode === 'erase' });

// ── Boot ────────────────────────────────────────────────────────────────────────────
setTool('pen');
renderPages();
renderProblem();
syncHistoryBtns();
resize();
if (!reduced) animate(['.wb-tools', '.wb-problem', '.wb-bottom .wb-group', '.wb-check', '.wb-alive-btn'], { opacity: [0, 1], y: [8, 0], delay: stagger(60), duration: 550, ease: 'outExpo' });
