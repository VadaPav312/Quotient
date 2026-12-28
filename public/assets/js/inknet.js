// InkNet in the browser: runs our handwriting network, and trains it.
// Written from scratch in plain JavaScript, with no machine-learning library.
//
//   32×32 ink → 9 residual blocks in 3 stages (24, 48, 96 channels) with squeeze-and-excite
//   attention → 96 features → 128 → one score per symbol
//
// The convolutions stay fixed. The last two layers can keep learning here, from
// the student's own handwriting. Nothing they draw leaves the device.
export const SIZE = 32;

export async function loadNet(base = '/assets/model/') {
  const [info, bin] = await Promise.all([fetch(`${base}inknet.json`).then((r) => r.json()), fetch(`${base}inknet.bin`).then((r) => r.arrayBuffer())]);
  return new InkNet(info, bin);
}

// 3×3 convolution with padding 1. Returns { d, c, n }: data, channels, side.
function conv({ d, c, n }, { w, b, out }, stride) {
  const p = n + 2, pad = new Float32Array(c * p * p), m = Math.ceil(n / stride), res = new Float32Array(out * m * m);
  for (let k = 0; k < c; k++) for (let y = 0; y < n; y++) pad.set(d.subarray((k * n + y) * n, (k * n + y + 1) * n), (k * p + y + 1) * p + 1);
  for (let o = 0; o < out; o++) {
    const to = o * m * m;
    for (let k = 0; k < c; k++) {
      const q = (o * c + k) * 9, w0 = w[q], w1 = w[q + 1], w2 = w[q + 2], w3 = w[q + 3], w4 = w[q + 4], w5 = w[q + 5], w6 = w[q + 6], w7 = w[q + 7], w8 = w[q + 8];
      for (let y = 0; y < m; y++) {
        let i = (k * p + y * stride) * p, j = i + p, l = j + p, t = to + y * m;
        for (let x = 0; x < m; x++, i += stride, j += stride, l += stride, t++) {
          res[t] += pad[i] * w0 + pad[i + 1] * w1 + pad[i + 2] * w2 + pad[j] * w3 + pad[j + 1] * w4 + pad[j + 2] * w5 + pad[l] * w6 + pad[l + 1] * w7 + pad[l + 2] * w8;
        }
      }
    }
    for (let t = to; t < to + m * m; t++) res[t] += b[o];
  }
  return { d: res, c: out, n: m };
}
const relu = (a) => { for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0; return a; };
function dense(x, { w, b, out }) {
  const y = new Float32Array(out), n = x.length;
  for (let o = 0; o < out; o++) { let s = b[o]; for (let i = 0, q = o * n; i < n; i++) s += w[q + i] * x[i]; y[o] = s; }
  return y;
}
function average({ d, c, n }) {
  const y = new Float32Array(c), a = n * n;
  for (let k = 0; k < c; k++) { let s = 0; for (let i = k * a; i < (k + 1) * a; i++) s += d[i]; y[k] = s / a; }
  return y;
}
export function softmax(z) { const m = Math.max(...z), e = Array.from(z, (v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); }
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export class InkNet {
  constructor(info, bin) {
    this.classes = [...info.classes]; this.plan = info.plan; this.report = info.report; this.id = `${info.report.parameters}:${info.report.accuracy}`; this.t = {};
    for (const { name, shape, at } of info.tensors) {
      const out = shape[0], each = shape.slice(1).reduce((a, b) => a * b, 1), s = new Float32Array(bin, at, out), b = new Float32Array(bin.slice(at + out * 4, at + out * 8)), q = new Int8Array(bin, at + out * 8, out * each), w = new Float32Array(out * each);
      for (let o = 0, i = 0; o < out; o++) for (let k = 0; k < each; k++, i++) w[i] = q[i] * s[o];
      this.t[name] = { w, b, out };
    }
    const m = bytes(info.memory.x), dim = m.length / info.memory.labels.length;
    this.memory = info.memory.labels.map((y, i) => ({ y, x: Float32Array.from(m.subarray(i * dim, (i + 1) * dim), (v) => v * info.memory.scale) }));
    this.taught = [];
  }
  // The fixed part: ink (32×32 values from 0 to 1) → 96 features. Keeps each stage's maps when asked.
  features(ink, maps) {
    let x = { d: Float32Array.from(ink), c: 1, n: SIZE };
    this.plan.forEach(({ stride, blocks }, i) => {
      x = conv(x, this.t[`s${i}`], stride); relu(x.d);
      for (let j = 0; j < blocks; j++) {
        const k = `s${i}b${j}`, a = conv(x, this.t[`${k}a`], 1); relu(a.d);
        const y = conv(a, this.t[`${k}b`], 1), g = dense(relu(dense(average(y), this.t[`${k}q`])), this.t[`${k}e`]), area = y.n * y.n;
        for (let c = 0; c < y.c; c++) { const s = 1 / (1 + Math.exp(-g[c])); for (let p = c * area; p < (c + 1) * area; p++) y.d[p] = y.d[p] * s + x.d[p]; }
        relu(y.d); x = y;
      }
      maps?.push(x);
    });
    return average(x);
  }
  scores(f) { const h = relu(dense(f, this.t.embed)); return { h, z: dense(h, this.t.head) }; }
  read(ink, { maps = false } = {}) {
    const m = maps ? [] : null, f = this.features(ink, m), { h, z } = this.scores(f), p = softmax(z);
    const top = p.map((v, i) => [this.classes[i], v]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { label: top[0][0], sure: top[0][1], top, ...(maps ? { maps: m, embed: h, features: f } : {}) };
  }
  // A symbol it has never seen gets its own new output.
  addClass(name) {
    const i = this.classes.indexOf(name);
    if (i >= 0) return i;
    const { w, b, out } = this.t.head, n = w.length / out, W = new Float32Array(w.length + n), B = new Float32Array(out + 1);
    W.set(w); B.set(b);
    this.t.head = { w: W, b: B, out: out + 1 };
    return this.classes.push(name) - 1;
  }
  // Trains the last two layers (96→128→symbols) by gradient descent on the new
  // examples mixed with remembered old ones. onStep(loss, step) may be async.
  async learn(samples, { steps = 120, rate = 0.02, onStep } = {}) {
    for (const s of samples) {
      const y = this.addClass(s.label);
      for (const ink of [s.ink, ...Array.from({ length: 7 }, () => wobble(s.ink))]) this.taught.push({ y, x: this.features(ink) });
    }
    const E = this.t.embed, H = this.t.head, nx = 96, nh = E.out, no = H.out;
    const vel = [E.w, E.b, H.w, H.b].map((a) => new Float32Array(a.length)), any = (a) => a[(Math.random() * a.length) | 0], losses = [];
    const total = () => H.w.length + H.b.length + E.w.length + E.b.length;
    for (let step = 0; step < steps; step++) {
      const batch = [...Array.from({ length: 16 }, () => any(this.taught)), ...Array.from({ length: 48 }, () => any(this.memory))];
      const g = [E.w, E.b, H.w, H.b].map((a) => new Float32Array(a.length));
      let loss = 0;
      for (const { x, y } of batch) {
        const { h, z } = this.scores(x), p = softmax(z), back = new Float32Array(nh);
        loss -= Math.log(p[y] + 1e-9);
        for (let o = 0; o < no; o++) { const d = (p[o] - (o === y ? 1 : 0)) / batch.length; if (Math.abs(d) < 1e-7) continue; g[3][o] += d; for (let i = 0, q = o * nh; i < nh; i++) { g[2][q + i] += d * h[i]; back[i] += d * H.w[q + i]; } }
        for (let i = 0; i < nh; i++) { if (h[i] <= 0) continue; const d = back[i]; g[1][i] += d; for (let k = 0, q = i * nx; k < nx; k++) g[0][q + k] += d * x[k]; }
      }
      const lr = rate * (1 - (step / steps) * 0.8);
      [E.w, E.b, H.w, H.b].forEach((a, k) => { const v = vel[k], d = g[k]; for (let i = 0; i < a.length; i++) { v[i] = 0.9 * v[i] - lr * d[i]; a[i] += v[i]; } });
      losses.push(loss / batch.length);
      await onStep?.(losses.at(-1), step);
    }
    return { losses, weights: total() };
  }
  // What it has learned from this person, small enough for local storage.
  save() { const r = (a) => Array.from(a, (v) => +v.toFixed(4)); return { id: this.id, classes: [...this.classes], layers: ['embed', 'head'].map((k) => ({ w: r(this.t[k].w), b: r(this.t[k].b), out: this.t[k].out })), taught: this.taught.slice(-160).map((s) => ({ y: s.y, x: r(s.x) })) }; }
  restore(s) {
    if (!s?.layers || s.id !== this.id || s.layers[0].w.length !== this.t.embed.w.length) return;
    this.classes = [...s.classes]; this.taught = s.taught.map((t) => ({ y: t.y, x: Float32Array.from(t.x) }));
    ['embed', 'head'].forEach((k, i) => { const l = s.layers[i]; this.t[k] = { w: Float32Array.from(l.w), b: Float32Array.from(l.b), out: l.out }; });
  }
}

// ── Ink → the 32×32 picture the network sees ─────────────────────────────
// Same framing as ml/prepare.py: longest side 26 pixels, centred.
export function picture(strokes, pen = 2.5) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const k = (26 - pen) / Math.max(x1 - x0, y1 - y0, 1e-6), ox = 16 - ((x0 + x1) / 2) * k, oy = 16 - ((y0 + y1) / 2) * k, a = new Float32Array(SIZE * SIZE), r = pen / 2;
  const dab = (ax, ay, bx, by) => { // a line with soft edges, drawn by distance
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)); y <= Math.min(31, Math.ceil(Math.max(ay, by) + r + 1)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)); x <= Math.min(31, Math.ceil(Math.max(ax, bx) + r + 1)); x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay, t = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0, v = r + 0.5 - Math.hypot(px - t * dx, py - t * dy);
      if (v > 0) a[y * SIZE + x] = Math.max(a[y * SIZE + x], Math.min(1, v));
    }
  };
  for (const s of strokes) { if (s.length === 1) dab(s[0][0] * k + ox, s[0][1] * k + oy, s[0][0] * k + ox, s[0][1] * k + oy); for (let i = 1; i < s.length; i++) dab(s[i - 1][0] * k + ox, s[i - 1][1] * k + oy, s[i][0] * k + ox, s[i][1] * k + oy); }
  return a;
}
// The same drawing, slightly turned, stretched and moved.
export function wobble(ink) {
  const r = (s) => (Math.random() * 2 - 1) * s, a = r(0.2), sx = 1 + r(0.13), sy = 1 + r(0.13), dx = r(2), dy = r(2), c = Math.cos(a), s = Math.sin(a), out = new Float32Array(ink.length);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const u = x - 15.5, v = y - 15.5, X = (c * u - s * v) * sx + 15.5 + dx, Y = (s * u + c * v) * sy + 15.5 + dy, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j;
    const at = (p, q) => (p < 0 || q < 0 || p > 31 || q > 31 ? 0 : ink[q * SIZE + p]);
    out[y * SIZE + x] = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  }
  return out;
}
