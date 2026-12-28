// Foresight in the browser: forecasts how a student will do on each topic weeks
// from now. A small transformer we trained on 3.5 million real answers
// (ml/foresight). Plain JavaScript, no machine-learning library, and it runs on
// the device of whoever is looking, so no history is sent anywhere for this.
//
// It never sees topic names. Each past answer is only: right or wrong, how long
// ago, and whether it was this topic, a related one (same unit) or another.
const DAY = 864e5, SAME = 0, NEAR = 1, OTHER = 2;
const lg = (days) => Math.log1p(Math.max(0, days) * 24) / 8, soft = (v) => Math.log1p(Math.exp(v));

let model = null;
export const getForesight = (base = '/assets/model/') => (model ||= Promise.all([fetch(`${base}foresight.json`).then((r) => r.json()), fetch(`${base}foresight.bin`).then((r) => r.arrayBuffer())]).then(([i, b]) => new Foresight(i, b)).catch((e) => { model = null; throw e; }));

export class Foresight {
  constructor(info, bin) {
    this.info = info; this.report = info.report; this.t = {};
    for (const [name, { shape, at, exact }] of Object.entries(info.tensors)) {
      const n = shape.reduce((a, b) => a * b, 1);
      if (exact) { this.t[name] = new Float32Array(bin.slice(at, at + n * 4)); continue; }
      const [rows] = shape, each = n / rows, s = new Float32Array(bin, at, rows), q = new Int8Array(bin, at + rows * 4, n), w = new Float32Array(n);
      for (let r = 0, i = 0; r < rows; r++) for (let k = 0; k < each; k++, i++) w[i] = q[i] * s[r];
      this.t[name] = w;
    }
    this.d = this.t['norm.weight'].length;
  }
  line(name, x) { // a linear layer over rows of x
    const w = this.t[`${name}.weight`], b = this.t[`${name}.bias`], out = b.length, n = w.length / out, rows = x.length / n, y = new Float32Array(rows * out);
    for (let r = 0; r < rows; r++) for (let o = 0; o < out; o++) { let s = b[o]; for (let i = 0, q = o * n, p = r * n; i < n; i++) s += w[q + i] * x[p + i]; y[r * out + o] = s; }
    return y;
  }
  norm(name, x) {
    const g = this.t[`${name}.weight`], b = this.t[`${name}.bias`], d = this.d, y = new Float32Array(x.length);
    for (let r = 0; r < x.length; r += d) {
      let m = 0, v = 0;
      for (let i = 0; i < d; i++) m += x[r + i]; m /= d;
      for (let i = 0; i < d; i++) v += (x[r + i] - m) ** 2;
      const k = 1 / Math.sqrt(v / d + 1e-5);
      for (let i = 0; i < d; i++) y[r + i] = (x[r + i] - m) * k * g[i] + b[i];
    }
    return y;
  }
  // Attention that knows how two answers are related and how much time lies between them.
  attend(at, x, m, rel, gap) {
    const { d } = this, H = this.info.heads, e = d / H, q = this.line(`${at}.q`, x), k = this.line(`${at}.k`, m), v = this.line(`${at}.v`, m), T = x.length / d, S = m.length / d, y = new Float32Array(T * d);
    const R = this.t[`${at}.rel`], F = this.t[`${at}.fade`], K = this.t[`${at}.kind`], w = new Float32Array(S);
    for (let h = 0; h < H; h++) {
      const fade = soft(F[h]) * 4;
      for (let t = 0; t < T; t++) {
        let top = -Infinity, sum = 0;
        for (let s = 0; s < S; s++) { let a = 0; for (let i = 0, p = t * d + h * e, r = s * d + h * e; i < e; i++) a += q[p + i] * k[r + i]; a = a / Math.sqrt(e) + R[h * 3 + rel[t * S + s]] - fade * gap[t * S + s]; w[s] = a; if (a > top) top = a; }
        for (let s = 0; s < S; s++) { w[s] = Math.exp(w[s] - top); sum += w[s]; }
        for (let s = 0; s < S; s++) { const a = w[s] / sum; if (a < 1e-7) continue; for (let i = 0, p = t * d + h * e, r = s * d + h * e, c = rel[t * S + s] * d + h * e; i < e; i++) y[p + i] += a * (v[r + i] + K[c + i]); }
      }
    }
    return this.line(`${at}.o`, y);
  }
  layer(name, x, m, rel, gap) {
    const n = this.norm(`${name}.n1`, x), a = this.attend(`${name}.att`, n, m || n, rel, gap), y = x.map((v, i) => v + a[i]);
    const f = this.line(`${name}.f1`, this.norm(`${name}.n2`, y)).map((v) => (v > 0 ? v : 0)), g = this.line(`${name}.f2`, f);
    return y.map((v, i) => v + g[i]);
  }
  // past: [{ ok, topic, unit, ago }] oldest first, ago in days. ask: [{ topic, unit, ahead }].
  // Returns the chance of a right answer for each question asked.
  forecast(past, ask) {
    const S = past.length, T = ask.length, { d, t, info } = this, x = this.line('when', Float32Array.from(past, (p) => lg(p.ago)));
    past.forEach((p, i) => { for (let k = 0, a = (p.ok ? 1 : 0) * d; k < d; k++) x[i * d + k] += t['answer.weight'][a + k]; });
    const how = (a, b) => (a.topic === b.topic ? SAME : a.unit === b.unit ? NEAR : OTHER), rel = new Uint8Array(S * S), gap = new Float32Array(S * S), r2 = new Uint8Array(T * S), g2 = new Float32Array(T * S);
    past.forEach((a, i) => past.forEach((b, j) => { rel[i * S + j] = how(a, b); gap[i * S + j] = lg(Math.abs(a.ago - b.ago)); }));
    let m = x; for (let l = 0; l < info.past; l++) m = this.layer(`past.${l}`, m, null, rel, gap);
    m = this.norm('mid', m);
    const right = past.reduce((n, p) => n + !!p.ok, 0), share = (c, n) => (c + 1.5) / (n + 2), f = new Float32Array(T * 8);
    ask.forEach((a, i) => {
      let n = 0, c = 0, nn = 0, cn = 0, last = 400;
      past.forEach((p, j) => { const r = how(a, p); r2[i * S + j] = r; g2[i * S + j] = lg(p.ago + a.ahead); if (r === SAME) { n++; c += !!p.ok; last = Math.min(last, p.ago); } if (r !== OTHER) { nn++; cn += !!p.ok; } });
      f.set([lg(a.ahead), share(c, n), Math.log1p(n) / 4, share(cn, nn), share(right, S), lg(last + a.ahead), share(c, n) * Math.log1p(n) / 4, Math.log((c + 1.5) / (n - c + 0.5)) - 1.0986], i * 8);
    });
    let y = this.line('query', f); for (let l = 0; l < info.ask; l++) y = this.layer(`ask.${l}`, y, m, r2, g2);
    // A plain part reads the record on the topic; the transformer moves it by a limited amount.
    const plain = this.line('plain', f);
    return Array.from(this.line('out', this.norm('norm', y)), (v, i) => 1 / (1 + Math.exp(-plain[i] - Math.tanh(v))));
  }
}

// ── For the report: which topics need help in the long run ───────────────
// log: newest first, "topic|1 or 0|time". unitOf(topic) names its unit.
//
// The model learned from a dataset whose topics mix many kinds of question, so
// there a topic's own record says little beyond the student's overall level. Our
// topics are narrower: every question in one comes from the same generator. So
// the model's forecast is the starting point, worth OWN answers, and the
// student's real answers on the topic are added to it (a beta-binomial update).
export const MONTH = 30, ENOUGH = 10, OWN = 8, KIN = 0.25;
export function readLog(log) { return (log || []).map((s) => { const [topic, ok, at] = s.split('|'); return { topic, ok: ok === '1', at: +at }; }).filter((e) => e.at).reverse(); }
const recent = (log, unitOf, now) => readLog(log).filter((e) => unitOf(e.topic)).slice(-128).map((e) => ({ ...e, unit: unitOf(e.topic), ago: Math.max(0, (now - e.at) / DAY) }));
const tally = (past, key) => { const by = new Map(); for (const p of past) { const t = by.get(p[key]) || { id: p[key], n: 0, c: 0, last: 0, unit: p.unit }; t.n++; t.c += p.ok; t.last = p.at; by.set(p[key], t); } return [...by.values()]; };
export function outlook(net, log, unitOf, now = Date.now()) {
  const past = recent(log, unitOf, now);
  if (past.length < ENOUGH) return null;
  const topics = tally(past, 'topic'), when = [0, 7, 14, 21, MONTH], p = net.forecast(past, topics.flatMap((t) => when.map((ahead) => ({ topic: t.id, unit: t.unit, ahead: ahead || 0.02 }))));
  return topics.map((t, i) => {
    const path = p.slice(i * when.length, (i + 1) * when.length).map((v) => (OWN * v + t.c) / (OWN + t.n));
    return { ...t, path, soon: path[0], later: path.at(-1) };
  }).sort((a, b) => a.later - b.later);
}
// Topics the student hasn't tried yet, forecast from related ones (same unit).
// The model's forecast is again worth OWN answers; each answer on a related
// topic counts for KIN of one. KIN is our judgement: the dataset's loose topic
// groups showed only a small link, but our units build on their own topics.
// next(unit) names the next topic not tried in that unit, if there is one.
export function upcoming(net, log, unitOf, next, now = Date.now()) {
  const past = recent(log, unitOf, now);
  if (past.length < ENOUGH) return [];
  const units = tally(past, 'unit').map((u) => ({ ...u, topic: next(u.id) })).filter((u) => u.topic && u.n >= 5);
  if (!units.length) return [];
  const p = net.forecast(past, units.map((u) => ({ topic: u.topic, unit: u.id, ahead: MONTH })));
  return units.map((u, i) => {
    const kin = tally(past.filter((e) => e.unit === u.id), 'topic').sort((a, b) => (a.c + 1) / (a.n + 2) - (b.c + 1) / (b.n + 2));
    return { id: u.topic, unit: u.id, later: (OWN * p[i] + KIN * u.c) / (OWN + KIN * u.n), from: kin[0] };
  }).sort((a, b) => a.later - b.later);
}
