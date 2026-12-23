// Interactive lesson visuals: a tiny SVG plotter plus sliders.
//
// A visual is made with V(view, sliders, draw, see, goal, ok):
//   view    [xmin, xmax, ymin, ymax]; wrap in bare() for no grid or axes
//   sliders [S(key, min, max, start, step, label), ...]
//   draw    (g, s) => readout. Draws on g using slider values s and returns
//           a line of text with $TeX$ that updates live under the picture.
//   see     what to notice; goal: a small challenge; ok: (s) => solved?
import { h, $, $$, icon, reduced } from '../ui.js';
import { rich } from '../math.js';
import { num } from '../topics/kit.js';

export const W = 460, H = 300;
export const R = String.raw;
export const n = (x, dp = 2) => num(Math.abs(x) < 1e-9 ? 0 : x, dp);
export const S = (k, min, max, v, step = 1, label = k) => ({ k, min, max, v, step, label });
export const V = (view, sliders, draw, see, goal, ok) => ({ view, sliders, draw, see, goal, ok });
export const bare = (...v) => Object.assign(v, { bare: true });
export const STD = [-7.667, 7.667, -5, 5]; // square units
export const GEO = bare(-7.667, 7.667, -5, 5);
export const rad = (deg) => (deg * Math.PI) / 180;
export const range = (a, b, step = 1) => { const o = []; for (let x = a; x <= b + 1e-9; x += step) o.push(x); return o; };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const px = (v) => clamp(v, -2000, 2000).toFixed(1);
const nice = (span, max) => { for (let p = 0.01; ; p *= 10) for (const m of [1, 2, 5]) if (span / (m * p) <= max) return m * p; };

// Classes: a (blue), b (orange), c (green), m (muted); add "dash",
// "thin" or "thick"; "f" fills a shape softly, "solid" fills it fully.
export class G {
  constructor(view) {
    this.v = view; this.o = [];
    this.kx = W / (view[1] - view[0]); this.ky = H / (view[3] - view[2]);
    if (!view.bare) this.axes();
  }
  x(x) { return (x - this.v[0]) * this.kx; }
  y(y) { return H - (y - this.v[2]) * this.ky; }
  raw(s) { this.o.push(s); return this; }
  axes() {
    const [x0, x1, y0, y1] = this.v, sx = nice(x1 - x0, 16), sy = nice(y1 - y0, 11);
    const ax = clamp(this.y(0), 0, H), ay = clamp(this.x(0), 0, W);
    for (let i = Math.ceil(x0 / sx); i * sx <= x1; i++) {
      this.raw(`<line class="grid" x1="${px(this.x(i * sx))}" x2="${px(this.x(i * sx))}" y1="0" y2="${H}"/>`);
      if (i && i % 2 === 0 && this.x(i * sx) > 10 && this.x(i * sx) < W - 10) this.raw(`<text class="tick" x="${px(this.x(i * sx))}" y="${px(Math.min(ax + 13, H - 4))}" text-anchor="middle">${n(i * sx)}</text>`);
    }
    for (let i = Math.ceil(y0 / sy); i * sy <= y1; i++) {
      this.raw(`<line class="grid" y1="${px(this.y(i * sy))}" y2="${px(this.y(i * sy))}" x1="0" x2="${W}"/>`);
      if (i && i % 2 === 0 && this.y(i * sy) > 10 && this.y(i * sy) < H - 10) this.raw(`<text class="tick" x="${px(Math.max(ay - 5, 20))}" y="${px(this.y(i * sy) + 3.5)}" text-anchor="end">${n(i * sy)}</text>`);
    }
    if (y0 <= 0 && y1 >= 0) this.raw(`<line class="axis" x1="0" x2="${W}" y1="${px(ax)}" y2="${px(ax)}"/>`);
    if (x0 <= 0 && x1 >= 0) this.raw(`<line class="axis" y1="0" y2="${H}" x1="${px(ay)}" x2="${px(ay)}"/>`);
  }
  path(pts, cls = 'a', close = false) {
    if (pts.length > 1) this.raw(`<path class="${cls}" d="M${pts.map(([x, y]) => `${px(this.x(x))} ${px(this.y(y))}`).join('L')}${close ? 'Z' : ''}"/>`);
    return this;
  }
  poly(pts, cls = 'f a') { return this.path(pts, cls, true); }
  // Graph of f, broken where it is undefined or jumps (asymptotes).
  fn(f, cls = 'a', from = this.v[0], to = this.v[1]) {
    const N = 320, tall = this.v[3] - this.v[2];
    let run = [], prev = null;
    const flush = () => { this.path(run, cls); run = []; };
    for (let i = 0; i <= N; i++) {
      const x = from + ((to - from) * i) / N, y = f(x);
      if (!Number.isFinite(y) || Math.abs(y) > 1e6) { flush(); prev = null; continue; }
      if (prev != null && Math.abs(y - prev) > tall * 0.8) flush();
      run.push([x, y]); prev = y;
    }
    flush();
    return this;
  }
  param(fx, fy, t0, t1, cls = 'a', N = 240) { return this.path(range(0, N).map((i) => { const t = t0 + ((t1 - t0) * i) / N; return [fx(t), fy(t)]; }), cls); }
  area(f, a, b, cls = 'f a flat', base = () => 0) {
    const N = 90, up = range(0, N).map((i) => a + ((b - a) * i) / N);
    return this.poly([...up.map((x) => [x, f(x)]), ...up.reverse().map((x) => [x, base(x)])], cls);
  }
  seg(x1, y1, x2, y2, cls = 'a') { return this.path([[x1, y1], [x2, y2]], cls); }
  line(m, b, cls = 'a') { return this.seg(this.v[0], m * this.v[0] + b, this.v[1], m * this.v[1] + b, cls); }
  thru(x, y, m, cls = 'a') { return this.line(m, y - m * x, cls); }
  hline(y, cls = 'm dash') { return this.seg(this.v[0], y, this.v[1], y, cls); }
  vline(x, cls = 'm dash') { return this.seg(x, this.v[2], x, this.v[3], cls); }
  rect(x, y, w, hh, cls = 'f a') { return this.poly([[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]], cls); }
  circle(x, y, r, cls = 'a') { return this.raw(`<ellipse class="${cls}" cx="${px(this.x(x))}" cy="${px(this.y(y))}" rx="${px(Math.abs(r * this.kx))}" ry="${px(Math.abs(r * this.ky))}"/>`); }
  pt(x, y, cls = 'a', label = '', dx = 9, dy = -9) {
    this.raw(`<circle class="pt ${cls}" cx="${px(this.x(x))}" cy="${px(this.y(y))}" r="5"/>`);
    return label ? this.txt(x, y, label, cls, dx, dy, 'start') : this;
  }
  hole(x, y, cls = 'a') { return this.raw(`<circle class="hole ${cls}" cx="${px(this.x(x))}" cy="${px(this.y(y))}" r="5"/>`); }
  txt(x, y, s, cls = '', dx = 0, dy = 4, anchor = 'middle') {
    const X = clamp(this.x(x) + dx, 6, W - 6), Y = clamp(this.y(y) + dy, 13, H - 5);
    const est = String(s).length * 7.4; // keep labels inside the frame
    const a = anchor === 'start' && X + est > W ? 'end' : anchor === 'middle' && X + est / 2 > W ? 'end' : anchor === 'middle' && X < est / 2 ? 'start' : anchor;
    return this.raw(`<text class="t ${cls}" x="${px(a === 'end' && anchor === 'start' ? Math.min(X - 2 * Math.max(dx, 0), W - 6) : X)}" y="${px(Y)}" text-anchor="${a}">${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`);
  }
  arrow(x1, y1, x2, y2, cls = 'a') {
    this.seg(x1, y1, x2, y2, cls);
    const X = this.x(x2), Y = this.y(y2), t = Math.atan2(Y - this.y(y1), X - this.x(x1));
    if (Math.hypot(Y - this.y(y1), X - this.x(x1)) < 3) return this;
    const p = (d) => `${px(X - 9 * Math.cos(t + d))} ${px(Y - 9 * Math.sin(t + d))}`;
    return this.raw(`<path class="head ${cls}" d="M${px(X)} ${px(Y)}L${p(0.42)}L${p(-0.42)}Z"/>`);
  }
  // Angle mark at (x, y) from angle a0 to a1 (degrees, counterclockwise), radius in units.
  ang(x, y, r, a0, a1, cls = 'b', label = '') {
    this.param((t) => x + r * Math.cos(rad(t)), (t) => y + r * Math.sin(rad(t)), a0, a1, cls, 40);
    if (label) { const m = rad((a0 + a1) / 2); this.txt(x + (r + 0.75) * Math.cos(m), y + (r + 0.6) * Math.sin(m), label, cls); }
    return this;
  }
  right(x, y, dx = 1, dy = 1, s = 0.4) { return this.path([[x + dx * s, y], [x + dx * s, y + dy * s], [x, y + dy * s]], 'm'); }
  // Horizontal number line at height y, labelled every `step`.
  numline(lo, hi, y = 0, step = 1) {
    this.seg(lo, y, hi, y, 'm');
    for (const x of range(lo, hi, step)) this.raw(`<line class="m" x1="${px(this.x(x))}" x2="${px(this.x(x))}" y1="${px(this.y(y) - 4)}" y2="${px(this.y(y) + 4)}"/>`).txt(x, y, n(x), 'tk', 0, 19);
    return this;
  }
  // Curved jump along a number line.
  hop(a, b, y = 0, cls = 'a', label = '', up = 1.1) {
    if (a === b) return this;
    this.param((t) => a + (b - a) * t, (t) => y + up * 4 * t * (1 - t), 0, 0.97, cls, 30);
    this.arrow(a + (b - a) * 0.96, y + up * 4 * 0.96 * 0.04, b, y, cls);
    return label ? this.txt((a + b) / 2, y + up, label, cls, 0, -7) : this;
  }
  // Labelled bar.
  tape(x, y, w, hh, label = '', cls = 'f a') { this.rect(x, y, w, hh, cls); return label === '' ? this : this.txt(x + w / 2, y + hh / 2, label, /cell/.test(cls) ? 'm' : /solid/.test(cls) ? 'on' : cls.replace(/\bf\b|solid|flat|cube/g, '')); }
  bars(vals, cls = () => 'f a', w = 0.7, x0 = 1) { vals.forEach((v, i) => this.rect(x0 + i - w / 2, 0, w, v, cls(i, v))); return this; }
  grid2(rows, x, y, cw, ch, cls = () => '') { // table of text cells, top-left at (x, y)
    rows.forEach((row, i) => row.forEach((c, j) => { if (c === null) return; this.rect(x + j * cw, y - (i + 1) * ch, cw, ch, `cell ${cls(i, j)}`); this.txt(x + (j + 0.5) * cw, y - (i + 0.5) * ch, c, cls(i, j).replace(/\bf\b/, '')); }));
    return this;
  }
}

export const start = (v) => Object.fromEntries(v.sliders.map((s) => [s.k, s.v]));
export function render(v, s) {
  const g = new G(typeof v.view === 'function' ? v.view(s) : v.view);
  const readout = v.draw(g, s);
  return { svg: g.o.join(''), readout };
}

// Mounts a visual into el. Returns a function that stops any animation.
export function mountVisual(el, v, { title = '', compact = false } = {}) {
  const s = start(v);
  let raf = 0, solved = false;
  const root = h(`<figure class="viz">
    <div class="viz-stage"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Interactive diagram: ${title.replace(/["<>&]/g, '')}"></svg></div>
    <div class="viz-read rich"></div>
    <div class="viz-ctrl">
      <div class="viz-sliders">${v.sliders.map((x) => `<label class="viz-slider"><span>${x.label}</span><input type="range" min="${x.min}" max="${x.max}" step="${x.step}" value="${x.v}" data-k="${x.k}"><output>${n(x.v)}</output></label>`).join('')}</div>
      <button type="button" class="btn btn-sm viz-play">${icon('play')}Animate</button>
    </div>
    ${compact ? '' : `<figcaption><div class="viz-see"><p class="eyebrow">What to notice</p><div class="rich">${rich(v.see, { trusted: true })}</div></div>
    <div class="viz-goal"><span class="viz-check">${icon('target')}</span><div><p class="eyebrow">Try it</p><div class="rich">${rich(v.goal, { trusted: true })}</div></div></div></figcaption>`}
  </figure>`);
  const svg = $('svg', $('.viz-stage', root)), read = $('.viz-read', root), play = $('.viz-play', root);
  const paint = () => { const r = render(v, s); svg.innerHTML = r.svg; read.innerHTML = rich(r.readout, { trusted: true }); };
  const put = (k, val) => {
    s[k] = val;
    const i = $(`input[data-k="${k}"]`, root);
    i.value = val; i.nextElementSibling.textContent = n(val);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; play.innerHTML = `${icon('play')}Animate`; };
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    stop();
    put(k, +e.target.value);
    paint();
    if (!solved && !compact && v.ok(s)) {
      solved = true;
      const goal = $('.viz-goal', root);
      goal.classList.add('done');
      $('.viz-check', goal).innerHTML = icon('check');
      $('.eyebrow', goal).textContent = 'You got it';
    }
  });
  play.addEventListener('click', () => {
    if (raf) return stop();
    const sl = v.sliders[0], from = s[sl.k], span = sl.max - sl.min, t0 = performance.now(), ms = 6000;
    const p0 = (from - sl.min) / span;
    play.innerHTML = `${icon('square')}Stop`;
    let last = null;
    const tick = (now) => {
      if (!root.isConnected) return;
      const t = Math.min(1, (now - t0) / ms);
      let p = (p0 + 2 * t) % 2; if (p > 1) p = 2 - p; // sweep to both ends and back
      const val = +(sl.min + Math.round((p * span) / sl.step) * sl.step).toFixed(6);
      if (val !== last) { last = val; put(sl.k, clamp(val, sl.min, sl.max)); paint(); }
      if (t < 1) raf = requestAnimationFrame(tick); else { put(sl.k, from); paint(); stop(); }
    };
    raf = requestAnimationFrame(tick);
  });
  paint();
  el.append(root);
  return stop;
}
