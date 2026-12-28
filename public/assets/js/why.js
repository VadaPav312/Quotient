// "See why it's wrong": turns a diagnosis from mistakes.js into a live picture.
// Every picture has a slider and one button that repairs the mistake.
import { $, h, esc, icon, reduced, animate } from './ui.js';
import { tex } from './math.js';
import { fnOf, linear, poly, neat, texOf, numTex, varsOf, same, polyTex } from './mistakes.js';

const f1 = (x) => (Number.isFinite(x) ? String(+x.toFixed(Math.abs(x) < 10 ? 2 : 1)).replace('-', '−') : 'undefined');
const val = (n) => fnOf(n)(0);
const W = 480, H = 300;
const rect = (x, y, w, hh, c, extra = '') => (w > 0.2 && hh > 0.2 ? `<rect class="${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${hh.toFixed(1)}" rx="3" ${extra}/>` : '');
const text = (x, y, s, c = '', a = 'middle') => `<text class="${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}">${esc(s)}</text>`;
const path = (d, c) => `<path class="${c}" d="${d}"/>`;
const line = (x1, y1, x2, y2, c) => path(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, c);
const plain = (n) => neat(n).replace(/[{}]/g, '').replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/-/g, '−').replace(/\\frac(\d+)/g, '$1');
const ax = (n) => { const l = linear(n); return l && l[1] === 0 && l[0] > 0 ? l[0] : null; }; // a in a·x
const cst = (n) => (varsOf(n).length ? null : val(n));

// Each scene: { slider, start(t) → svg and reading, fix, say }. t goes 0 → 1 as it is repaired.
const SCENES = {
  square(d) {
    if (d.p !== 2 || (d.s === '-' && d.kept === '+')) return null;
    const a = ax(d.A), b = cst(d.B), a0 = cst(d.A);
    if (!(b > 0) || !(a || a0 > 0)) return null;
    const A = (x) => (a ? a * x : a0), max = a ? Math.max(4, Math.ceil((b * 2.2) / a)) : 0, big = A(max) + (d.s === '+' ? b : 0), k = 232 / big, plus = d.s === '+';
    const la = plain(d.A), lb = plain(d.B), sq = (s) => (/^\d+$/.test(s) ? String(s * s) : /^[a-z]$/.test(s) ? `${s}²` : `(${s})²`);
    return {
      slider: a && { min: plus ? 1 : Math.ceil(b / a) + 1, max, v: Math.min(max, Math.max(plus ? 1 : Math.ceil(b / a) + 1, Math.round((b * 1.5) / a))) }, fix: plus ? 'Fill the gaps' : 'Cut the strips too',
      say: plus ? `A square with side $${neat(d.A)} + ${neat(d.B)}$ has **four** pieces, not two. You found the two squares. The two rectangles between them are missing: that's the $${neat(math.parse(`2*(${d.A})*(${d.B})`))}$.` : `To shrink the side by $${neat(d.B)}$ you have to cut a strip off **two** edges. Taking away $${neat(d.B)}^2$ only removes the little corner.`,
      draw(x, t) {
        const p = A(x) * k, q = b * k, full = plus ? p + q : p, X = 120 + (232 - full) / 2, Y = 34 + (232 - full) / 2, lost = 2 * A(x) * b, extra = 2 * b * (A(x) - b), c = t > 0.99 ? 'good' : 'lost';
        if (plus) return { svg: rect(X, Y, p, p, 'a') + rect(X + p, Y + p, q, q, 'b') + rect(X + p, Y, q, p, c, `style="--t:${t}"`) + rect(X, Y + p, p, q, c, `style="--t:${t}"`) + text(X + p / 2, Y + p / 2 + 5, sq(la)) + text(X + p + q / 2, Y + p + q / 2 + 5, sq(lb)) + (Math.min(p, q) > 16 ? text(X + p + q / 2, Y + p / 2 + 5, t > 0.5 ? f1(A(x) * b) : '?') + text(X + p / 2, Y + p + q / 2 + 5, t > 0.5 ? f1(A(x) * b) : '?') : '') + text(X + p / 2, Y - 9, la, 'dim') + text(X + p + q / 2, Y - 9, lb, 'dim') + text(X - 10, Y + p / 2 + 5, la, 'dim', 'end') + text(X - 10, Y + p + q / 2 + 5, lb, 'dim', 'end'),
          read: [['The whole square', (A(x) + b) ** 2], ['Yours', A(x) ** 2 + b * b + lost * t], ['Missing', lost * (1 - t)]] };
        const i = p - q;
        return { svg: rect(X, Y, i, i, 'a') + rect(X + i, Y, q, i, t > 0.99 ? 'ghost' : 'lost', `style="--t:${t}"`) + rect(X, Y + i, i, q, t > 0.99 ? 'ghost' : 'lost', `style="--t:${t}"`) + rect(X + i, Y + i, q, q, 'ghost') + text(X + i / 2, Y + i / 2 + 5, `(${la} − ${lb})²`) + text(X + p / 2, Y - 9, la, 'dim') + text(X + p + 8, Y + i + q / 2 + 5, lb, 'dim', 'start'),
          read: [['The small square', (A(x) - b) ** 2], ['Yours', A(x) ** 2 - b * b - extra * t], ['Too much', extra * (1 - t)]] };
      }
    };
  },
  distribute(d) {
    const n = cst(d.k), a = ax(d.A), b = cst(d.B);
    if (!(Number.isInteger(n) && n > 1 && n < 10 && a && b > 0)) return null;
    const plus = d.s === '+', max = Math.max(4, Math.ceil((b * (plus ? 2 : 3)) / a)), k = 400 / (a * max + (plus ? b : 0)), hh = Math.min(plus && n < 5 ? 46 : 40, 230 / n), hit = d.missed === 'B';
    const la = plain(d.A), lb = plain(d.B);
    return {
      slider: { min: plus ? 1 : Math.ceil(b / a), max, v: Math.round(max * 0.7) }, fix: plus ? `Give all ${n} rows their share` : `Cut all ${n} rows`,
      say: `$${n}(${neat(d.A)} ${d.s} ${neat(d.B)})$ means **${n} full rows** of $${neat(d.A)} ${d.s} ${neat(d.B)}$. You multiplied the $${neat(hit ? d.A : d.B)}$ by ${n}, but only one row got ${plus ? 'its' : 'the'} $${plus ? '' : '-'}${neat(hit ? d.B : d.A)}$.`,
      draw(x, t) {
        const p = a * x * k, q = b * k, Y = (H - n * (hh + 4)) / 2, X = (W - p - (plus ? q : 0)) / 2;
        let s = '';
        for (let i = 0; i < n; i++) {
          const y = Y + i * (hh + 4), first = i === 0, on = t * (n - 1) >= i, c = on ? 'good' : 'lost', mid = y + hh / 2 + 5;
          if (plus) s += rect(X, y, p, hh, hit || first ? 'a' : c) + rect(X + p, y, q, hh, !hit || first ? 'b' : c) + text(X + p / 2, mid, la) + (q > 16 ? text(X + p + q / 2, mid, lb) : '');
          else s += rect(X, y, p - q, hh, 'a') + rect(X + p - q, y, q, hh, first || on ? 'ghost' : 'lost') + (p - q > 40 ? text(X + (p - q) / 2, mid, `${la} − ${lb}`) : '');
        }
        const truth = n * (a * x + (plus ? b : -b)), mine = hit ? n * a * x + (plus ? b : -b) : a * x + n * (plus ? b : -b);
        return { svg: s, read: [[`All ${n} rows`, truth], ['Yours', mine + (truth - mine) * t], [truth > mine ? 'Missing' : 'Too much', Math.abs(truth - mine) * (1 - t)]] };
      }
    };
  },
  negative(d) {
    const a = ax(d.A), b = cst(d.B), P = d.P ? cst(d.P) : 0;
    if (!a || !(b > 0) || P == null) return null;
    const minus = d.s === '-', step = d.k * b, max = Math.max(5, Math.ceil(b * 1.6)), end = (x) => P - d.k * a * x, lo = Math.min(end(max) - step, 0) - 1, hi = Math.max(P, end(1) + step) + 1, X = (v) => 30 + ((v - lo) / (hi - lo)) * (W - 60);
    return {
      slider: { min: 1, max, v: Math.min(max, b + 1) }, fix: 'Turn the last jump around',
      say: minus ? `Taking away $${neat(d.A)} - ${neat(d.B)}$ is **less** than taking away $${neat(d.A)}$. You took away $${numTex(step)}$ too much, so you have to give it **back**: $-(-${numTex(step)}) = +${numTex(step)}$.` : `You're taking away $${neat(d.A)}$ **and** $${neat(d.B)}$, so both jumps go left. The minus belongs to everything in the bracket.`,
      draw(x, t) {
        const m = end(x), dir = minus ? 1 : -1, tip = m + dir * step * (2 * t - 1), y = 190, hop = (p, q, c, up) => path(`M${X(p)} ${y}Q${(X(p) + X(q)) / 2} ${y - up} ${X(q)} ${y}`, c), every = Math.max(1, Math.ceil((hi - lo) / 14));
        let s = line(20, y, W - 20, y, 'axis');
        for (let v = Math.ceil(lo / every) * every; v <= hi; v += every) s += line(X(v), y - 4, X(v), y + 4, 'axis') + text(X(v), y + 22, f1(v), 'dim');
        s += hop(P, m, 'arc a', 110) + text((X(P) + X(m)) / 2, y - 66, `−${plain(math.parse(`${d.k}*(${d.A})`))}`) + hop(m, tip, `arc ${t > 0.99 ? 'good' : 'lost'}`, 70) + `<circle class="dot ${t > 0.99 ? 'good' : 'lost'}" cx="${X(tip)}" cy="${y}" r="7"/><circle class="ring" cx="${X(m + dir * step)}" cy="${y}" r="10"/>` + text(X(m + dir * step), y + 46, 'should land here', 'dim') + line(X(m + dir * step), y + 28, X(m + dir * step), y + 33, 'axis');
        return { svg: s, read: [['The real value', m + dir * step], ['Yours', tip], ['Off by', Math.abs(m + dir * step - tip)]] };
      }
    };
  },
  cancel(d) {
    const n = cst(d.D), a = ax(d.A), b = cst(d.B);
    if (!d.left || d.s !== '+' || !(Number.isInteger(n) && n > 1 && n < 8 && a && b > 0)) return null;
    const max = 6, k = 380 / Math.max((a * max) / n + b, a * max + b / n), hh = Math.min(48, 220 / n), left = d.left === 'B';
    return {
      slider: { min: 1, max, v: 3 }, fix: 'Share both parts',
      say: `Dividing by ${n} shares the **whole** top between ${n} people. You split the $${neat(left ? d.A : d.B)}$ ${n} ways, but handed someone the entire $${neat(left ? d.B : d.A)}$.`,
      draw(x, t) {
        const p = (a * x * k), q = b * k, Y = (H - n * (hh + 5)) / 2;
        let s = '';
        for (let i = 0; i < n; i++) {
          const y = Y + i * (hh + 5), wp = left ? p / n : i ? (p / n) * t : p - ((p * (n - 1)) / n) * t, wq = !left ? q / n : i ? (q / n) * t : q - ((q * (n - 1)) / n) * t, c = t > 0.99 ? 'good' : 'lost';
          s += rect(75, y, wp, hh, left ? 'a' : c) + rect(75 + wp, y, wq, hh, left ? c : 'b') + text(62, y + hh / 2 + 5, String(i + 1), 'dim', 'end');
        }
        const truth = (a * x + b) / n, mine = left ? (a * x) / n + b : a * x + b / n;
        return { svg: s, read: [['A fair share', truth], ['Yours', mine + (truth - mine) * t], ['Too much', (mine - truth) * (1 - t)]] };
      }
    };
  },
  root(d) {
    if (d.s !== '+') return null;
    const b = Math.sqrt(cst(d.B) ?? -1), a0 = cst(d.A), sq = a0 == null ? poly(d.A) : null, a = sq && sq.length === 3 && !sq[0] && !sq[1] ? Math.sqrt(sq[2]) : null;
    if (!(b > 0) || !(a || a0 > 0)) return null;
    const A = (x) => (a ? a * x : Math.sqrt(a0)), max = Math.ceil((b * 1.8) / (a || 1)), k = Math.min(175 / b, 270 / A(max), 400 / (A(max) + b));
    return {
      slider: a && { min: 1, max, v: Math.max(1, Math.round(b / a)) }, fix: 'Take the shortcut',
      say: `These numbers are the sides of a right triangle. Adding the roots walks along **both** sides. The real answer is the **straight line across**, which is always shorter.`,
      draw(x, t) {
        const p = A(x) * k, q = b * k, X = (W - p) / 2, Y = 205, hyp = Math.hypot(A(x), b), mine = A(x) + b;
        const cx = X + p - t * p * 0.5, cy = Y - t * q * 0.5, c = t > 0.99 ? 'good' : 'lost';
        return { svg: path(`M${X} ${Y}L${X + p} ${Y}L${X + p} ${Y - q}Z`, 'tri') + line(X, Y, X + p, Y - q, 'thick good') + path(`M${X} ${Y}L${cx} ${cy}L${X + p} ${Y - q}`, `thick none ${c}`) + text(X + p / 2, Y + 20, f1(A(x)), 'dim') + text(X + p + 12, Y - q / 2 + 5, f1(b), 'dim', 'start') + rect(40, 244, hyp * k, 12, 'good') + rect(40, 264, (mine + (hyp - mine) * t) * k, 12, c),
          read: [['Straight across', hyp], ['Yours', mine + (hyp - mine) * t], ['Too long by', (mine - hyp) * (1 - t)]] };
      }
    };
  },
  fractions(d) {
    if (d.s !== '+') return null;
    const [p, q, r, s] = [...d.a.args, ...d.b.args].map(cst);
    if (![p, q, r, s].every((v) => Number.isInteger(v) && v > 0) || q * s > 60) return null;
    const m = q * s, g = (a, b) => (b ? g(b, a % b) : a), n = m / g(q, s), sum = p / q + r / s, mine = (p + r) / (q + s), wide = Math.max(1, sum), k = 400 / wide;
    const bar = (y, parts, on, c, label) => { let o = ''; for (let i = 0; i < parts; i++) o += rect(60 + (i * k) / parts, y, k / parts - 1.5, 30, i < on ? c : 'ghost'); return o + text(48, y + 20, label, 'dim', 'end'); };
    return {
      fix: 'Cut into equal pieces', say: `Your answer, $\\frac{${p + r}}{${q + s}}$, is ${mine < Math.max(p / q, r / s) ? `**smaller** than the $\\frac{${p / q > r / s ? `${p}}{${q}` : `${r}}{${s}`}}$ you started with. Adding can't shrink it` : 'not the total length'}. The pieces are different sizes, so they have to be cut to the **same size** before you can count them.`,
      draw(x, t) {
        const cut = t > 0.5, got = mine + (sum - mine) * t;
        return { svg: (cut ? bar(28, n, (p * n) / q, 'a', `${(p * n) / q}/${n}`) : bar(28, q, p, 'a', `${p}/${q}`)) + (cut ? bar(74, n, (r * n) / s, 'b', `${(r * n) / s}/${n}`) : bar(74, s, r, 'b', `${r}/${s}`)) + rect(60, 150, (p / q) * k, 30, 'a') + rect(60 + (p / q) * k, 150, (r / s) * k, 30, 'b') + text(48, 170, 'Sum', 'dim', 'end') + rect(60, 200, got * k, 30, t > 0.99 ? 'good' : 'lost') + text(48, 220, 'Yours', 'dim', 'end') + line(60 + sum * k, 140, 60 + sum * k, 244, 'mark'),
          read: [['The real sum', `${(p * n) / q + (r * n) / s}/${n}`], ['Yours', t > 0.99 ? `${(p * n) / q + (r * n) / s}/${n}` : `${p + r}/${q + s}`], ['Missing', (sum - mine) * (1 - t)]] };
      }
    };
  },
  powers(d) {
    const { m, n, kind } = d, b = plain(d.base);
    if (!(Number.isInteger(m) && Number.isInteger(n) && m > 0 && n > 0 && m <= 8 && n <= 8 && m * n <= 40)) return null;
    const times = kind === 'times', truth = times ? m + n : m * n, mine = times ? m * n : m + n;
    return {
      fix: 'Count them', right: `${b}^{${truth}}`, say: times ? `$${b}^{${m}}$ is just ${m} ${b}'s multiplied together, and $${b}^{${n}}$ is ${n} more. Put them side by side and **count**: that's $${m} + ${n} = ${truth}$ of them.` : `$(${b}^{${m}})^{${n}}$ is **${n} groups** with ${m} ${b}'s in each. Count every one: $${m} \\times ${n} = ${truth}$.`,
      draw(x, t) {
        const chip = (i, j, w, c, s = b) => rect(i, j, w, w, c) + text(i + w / 2, j + w / 2 + 5, s);
        let o = '', c = 0;
        if (times) { const w = Math.min(40, 400 / (truth + 0.5)), X = (W - truth * (w + 4) - 14) / 2; for (let i = 0; i < truth; i++) { o += chip(X + i * (w + 4) + (i >= m ? 14 : 0), 90, w, i < m ? 'a' : 'b'); if (t * truth > i) { c++; o += text(X + i * (w + 4) + (i >= m ? 14 : 0) + w / 2, 80, String(i + 1), 'dim'); } } } else { const w = Math.min(36, 210 / n, 380 / m), X = (W - m * (w + 4)) / 2, Y = (260 - n * (w + 6)) / 2 + 10; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const k = j * m + i; if (t * truth > k) c++; o += chip(X + i * (w + 4), Y + j * (w + 6), w, t * truth > k ? 'good' : j % 2 ? 'b' : 'a'); } }
        return { svg: o, read: [['Count so far', c], ['The real power', truth], ['Yours', t > 0.99 ? truth : mine]] };
      }
    };
  },
  chain(d) {
    const f = fnOf(d.from), real = fnOf(d.truth), k = d.k, R = Math.min(4, Math.max(1.5, 7 / Math.abs(k)));
    const ys = Array.from({ length: 80 }, (_, i) => f(-R + (i * R) / 40)).filter(Number.isFinite), top = Math.min(6, Math.max(1.4, ...ys.map(Math.abs)) * 1.25), X = (x) => W / 2 + (x / R) * (W / 2), Y = (y) => H / 2 - (y / top) * (H / 2);
    return {
      slider: { min: -R * 0.8, max: R * 0.8, v: 0.12 * R, step: R / 100 }, fix: `Multiply by the ${numTex(k)}`,
      say: `The slope line should lie **along** the curve. Yours is too ${Math.abs(k) > 1 ? 'flat' : 'steep'}, because the inside, $${neat(d.inside)}$, moves $${numTex(k)}$ times as fast as $x$. Multiply by $${numTex(k)}$ and it fits.`,
      draw(x, t) {
        const y = f(x), m = real(x), mine = (m / k) * (1 + (k - 1) * t), L = R * 0.32, tan = (s, c) => { const q = L / Math.hypot(1, (s * R * H) / (top * W)); return line(X(x - q), Y(y - s * q), X(x + q), Y(y + s * q), c); };
        return { svg: axes(X, Y, R, top) + curve(f, X, Y, -R, R, 'thick none a') + tan(m, 'thick faint good') + tan(mine, `thick ${t > 0.99 ? 'good' : 'lost'}`) + `<circle class="dot a" cx="${X(x)}" cy="${Y(y)}" r="6"/>`, read: [['Real slope', m], ['Yours', mine], ['Off by', Math.abs(m - mine)]] };
      }
    };
  },
  balance(d) {
    const e = d.eq || d, L = fnOf(e.L, e.v), Rr = fnOf(e.R, e.v), { mine, truth } = e;
    const lo = Math.floor(Math.min(mine, truth, 0) - 1), hi = Math.ceil(Math.max(mine, truth) + 2), most = Math.max(1, ...[lo, hi, mine].map((x) => Math.abs(L(x) - Rr(x))));
    const how = { move: `To move $${e.moved || ''}$ across, you do the **opposite** to both sides.`, undo: d.why === 'times' ? `$${numTex(d.k || 0)}$ is **multiplying** the $${e.v}$, so undo it by dividing, not subtracting.` : `$${numTex(d.k || 0)}$ is being **added**, so undo it by subtracting, not dividing.`, oneside: 'You changed one side and left the other alone, so the scale tips.' }[d.id] || 'Whatever you do to one side, do to the other.';
    return {
      slider: { min: lo, max: hi, v: mine, step: 0.1, label: e.v }, fix: 'Bring it level', to: truth, say: `Put your answer, $${e.v} = ${numTex(mine)}$, back into $${texOf(e.L)} = ${texOf(e.R)}$ and the scale **isn't level**. ${how}`,
      draw(x) {
        const l = L(x), r = Rr(x), a = Math.max(-1, Math.min(1, (r - l) / most)) * 13, rad = (a * Math.PI) / 180, arm = 150, cx = W / 2, cy = 92, at = (s) => [cx + s * arm * Math.cos(rad), cy + s * arm * Math.sin(rad)], ok = Math.abs(l - r) < 0.05, c = ok ? 'good' : 'lost';
        const pan = ([px, py], v, s) => line(px, py, px - 42, py + 78, 'axis') + line(px, py, px + 42, py + 78, 'axis') + path(`M${px - 54} ${py + 78}h108q-8 26-54 26t-54-26z`, `pan ${c}`) + text(px, py + 66, f1(v), 'heavy') + text(px, py + 126, s, 'dim');
        return { svg: path(`M${cx} ${cy}L${cx - 34} 262h68z`, 'stand') + line(...at(-1), ...at(1), 'thick') + `<circle class="dot ${c}" cx="${cx}" cy="${cy}" r="8"/>` + pan(at(-1), l, 'left side') + pan(at(1), r, 'right side'), read: [['Left side', l], ['Right side', r], [ok ? 'Level' : 'Off by', Math.abs(l - r)]] };
      }
    };
  },
  graph(d) {
    const v = varsOf(d.from, d.to)[0] || 'x', f = fnOf(d.truth || d.from, v), g = fnOf(d.to, v), R = 5, xs = Array.from({ length: 41 }, (_, i) => -R + i / 4), all = xs.flatMap((x) => [f(x), g(x)]).filter(Number.isFinite).map(Math.abs).sort((a, b) => a - b);
    if (!all.length) return null;
    const top = Math.max(2, all[Math.floor(all.length * 0.8)] * 1.2), X = (x) => W / 2 + (x / R) * (W / 2), Y = (y) => Math.max(-400, Math.min(700, H / 2 - (y / top) * (H / 2)));
    const flat = varsOf(d.from, d.to).length === 0;
    return {
      slider: !flat && { min: -R, max: R, v: 2, step: 0.1, label: v }, fix: 'Show the right one',
      say: d.id === 'cancel' ? `If cancelling were allowed, these two would match for **every** $${v}$. You can only cancel something that multiplies the whole top and the whole bottom.` : flat ? 'These two values are not the same.' : `If the two expressions were equal, their graphs would be the **same curve**. Slide $${v}$ and watch the gap.`,
      draw(x, t) {
        const mix = (u) => g(u) + (f(u) - g(u)) * t, a = f(x), b = mix(x);
        return { svg: axes(X, Y, R, top) + curve(f, X, Y, -R, R, 'thick none faint good') + curve(mix, X, Y, -R, R, `thick none ${t > 0.99 ? 'good' : 'lost'}`) + (Number.isFinite(a) && Number.isFinite(b) ? line(X(x), Y(a), X(x), Y(b), 'gapline') + `<circle class="dot good" cx="${X(x)}" cy="${Y(a)}" r="6"/><circle class="dot ${t > 0.99 ? 'good' : 'lost'}" cx="${X(x)}" cy="${Y(b)}" r="6"/>` : ''), read: [[d.deriv ? 'Real derivative' : 'The real value', a], ['Yours', b], ['Gap', Math.abs(a - b)]] };
      }
    };
  }
};
function curve(f, X, Y, a, b, c) {
  let d = '', pen = false, was = null;
  for (let i = 0; i <= 240; i++) { const x = a + ((b - a) * i) / 240, y = f(x); if (!Number.isFinite(y) || (was != null && Math.abs(Y(y) - Y(was)) > 320)) { pen = false; was = Number.isFinite(y) ? y : null; continue; } d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true; was = y; }
  return path(d || 'M0 0', c);
}
const axes = (X, Y) => line(0, Y(0), W, Y(0), 'axis') + line(X(0), 0, X(0), H, 'axis');

export function sceneFor(d) {
  const first = d.eq && !SCENES[d.id]?.(d) ? 'balance' : ['move', 'undo', 'oneside'].includes(d.id) ? 'balance' : d.id;
  const kind = SCENES[first] ? first : 'graph';
  const s = SCENES[kind](d);
  if (s) return { kind, ...s };
  const g = SCENES.graph({ ...d, truth: d.truth || d.from });
  return g && { kind: 'graph', ...g };
}
const md = (s) => s.split(/(\$[^$]+\$)/).map((p) => (p[0] === '$' ? tex(p.slice(1, -1)) : esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'))).join('');

// The finished card. d comes from diagnose().
export function whyCard(d, { compact = false, onFixed } = {}) {
  const s = sceneFor(d);
  if (!s) return null;
  const right = s.right || (d.eq || d.L ? `${(d.eq || d).v} = ${numTex((d.eq || d).truth)}` : neat(d.truth || d.from));
  const el = h(`<figure class="why${compact ? ' compact' : ''}"><figcaption><small>What happened</small><h3>${esc(d.title)}</h3>
    <p class="why-claim">${d.eq || d.L ? '<i>You got</i>' : ''}<span>${tex(d.eq || d.L ? `${(d.eq || d).v} = ${numTex((d.eq || d).mine)}` : `${texOf(d.from)}`)}</span>${d.eq || d.L ? '' : `<i>is not</i><span class="no">${tex(d.deriv || d.id === 'chain' ? texOf(d.to) : neat(d.to))}</span>`}</p></figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d.title)}"></svg><dl class="why-read"></dl>
    ${s.slider ? `<label class="why-slide"><span>${tex(s.slider.label || 'x')}</span><input type="range" min="${s.slider.min}" max="${s.slider.max}" step="${s.slider.step || 0.1}" value="${s.slider.v}"><output></output></label>` : ''}
    <p class="why-say">${md(s.say)}</p><div class="row row-between why-foot"><button class="btn btn-primary" data-fix>${icon('wand')}<span>${esc(s.fix)}</span></button><p class="why-right" hidden>${tex(right)}</p></div></figure>`);
  const svg = $(':scope > svg', el), read = $('.why-read', el), range = $('input', el), btn = $('[data-fix]', el), st = { x: s.slider ? Number(s.slider.v) : 0, t: 0 };
  const draw = () => {
    const r = s.draw(st.x, st.t);
    svg.innerHTML = r.svg;
    read.innerHTML = r.read.map(([k, v], i) => `<div class="${i === 2 && typeof v === 'number' && s.kind !== 'powers' ? (Math.abs(v) < 0.05 ? 'ok' : 'off') : ''}"><dt>${esc(k)}</dt><dd>${typeof v === 'number' ? f1(v) : esc(v)}</dd></div>`).join('');
    if (range) $('output', el).textContent = f1(st.x);
  };
  range?.addEventListener('input', () => { st.x = +range.value; draw(); });
  let fixed = false;
  const settle = (on) => { fixed = on; $('span', btn).textContent = on ? 'Show my mistake again' : s.fix; $('.why-right', el).hidden = !on; el.classList.toggle('fixed', on); if (on) onFixed?.(); };
  btn.addEventListener('click', () => {
    const go = fixed ? { t: 0, ...(s.to != null ? { x: Number(s.slider.v) } : {}) } : { t: 1, ...(s.to != null ? { x: s.to } : {}) }, on = !fixed;
    const paint = () => { if (range) range.value = st.x; draw(); };
    if (reduced) { Object.assign(st, go); paint(); return settle(on); }
    btn.disabled = true;
    animate(st, { ...go, duration: 1300, ease: 'inOutCubic', onUpdate: paint, onComplete: () => { btn.disabled = false; paint(); settle(on); } });
  });
  draw();
  if (!reduced && range) { // a small nudge, so it's clear the picture moves
    const v = st.x, span = (s.slider.max - s.slider.min) * 0.12, up = v + span <= s.slider.max ? 1 : -1;
    if (s.to == null) animate(st, { x: [v, v + up * span, v], duration: 1500, delay: 350, ease: 'inOutSine', onUpdate: () => { range.value = st.x; draw(); } });
  }
  return el;
}
export { polyTex, same };
