// AP Statistics visuals, in syllabus order.
import { V, S, R, n, bare, range } from './engine.js';
import { rng } from '../topics/kit.js';
import { rd, sum, mean, med, quart, phi, binom, tpdf, tTail, tStar, chiPdf, chiTail, lgamma } from '../topics/statkit.js';

const { sqrt, exp, abs, PI, sin, cos, min, max } = Math;
const pdf = (x, mu = 0, s = 1) => exp(-((x - mu) ** 2) / (2 * s * s)) / (s * sqrt(2 * PI));
const dot = (g, x, y, cls = 'a', r = 5) => g.raw(`<circle class="pt ${cls}" cx="${g.x(x).toFixed(1)}" cy="${g.y(y).toFixed(1)}" r="${r}"/>`);
const stack = (g, vals, y = 0.5, dy = 0.8, cls = () => 'a', r = 5) => { const c = {}; vals.forEach((v, i) => { c[v] = (c[v] ?? -1) + 1; dot(g, v, y + c[v] * dy, cls(i, v), r); }); };
const interval = (g, lo, hi, y, cls = 'a', label = '') => { g.seg(lo, y, hi, y, `${cls} thick`); const k = 8 / g.ky; g.seg(lo, y - k, lo, y + k, cls).seg(hi, y - k, hi, y + k, cls); dot(g, (lo + hi) / 2, y, cls); if (label) g.txt((lo + hi) / 2, y, label, cls, 0, -14); return g; };
const bell = (g, mu, s, cls = 'a', h = 1) => g.fn((x) => h * pdf(x, mu, s), cls);
const boxplot = (g, [a, q1, m, q3, b], y, h, cls = 'a') => g.seg(a, y, q1, y, cls).seg(q3, y, b, y, cls).seg(a, y - h / 3, a, y + h / 3, cls).seg(b, y - h / 3, b, y + h / 3, cls).rect(q1, y - h / 2, q3 - q1, h, `f ${cls}`).seg(m, y - h / 2, m, y + h / 2, 'b thick');
const noise = (seed, k) => { const r = rng(seed); return range(1, k).map(() => sqrt(-2 * Math.log(1 - r.f())) * cos(2 * PI * r.f())); };
const pv = (p) => (p < 0.001 ? '< 0.001' : `\\approx ${n(p, 3)}`);

const POP = rng(7).shuffle(range(0, 79)), TRAIT = new Set(rng(3).shuffle(range(0, 79)).slice(0, 32));
const HIST = [3, 5, 6, 7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 13, 14, 15, 17, 20, 23, 25, 26, 27, 28, 28, 29, 29, 30, 30, 30, 31, 31, 32, 33, 34, 35, 36, 37, 39];
const FLIPS = [11, 12, 13, 14].map((s) => { const r = rng(s); let c = 0; return range(1, 500).map((i) => { c += r.f() < 0.3 ? 1 : 0; return c / i; }); });
const zOf = [1.2816, 1.6449, 1.96, 2.5758], LV = [80, 90, 95, 99];
const CIS = [21, 22, 23, 24, 25].map((s) => noise(s, 20));
const CLOUD = (() => { // x scores and an uncorrelated y, both with mean 0 and SD 1
  const std = (a) => { const m = mean(a), s = sqrt(mean(a.map((v) => (v - m) ** 2))); return a.map((v) => (v - m) / s); };
  const x = std(noise(5, 40)), e = noise(9, 40), k = mean(x.map((v, i) => v * e[i])); return [x, std(e.map((v, i) => v - k * x[i]))];
})();
const LS = [[1, 2], [2, 2], [3, 4], [4, 3], [5, 5]];

export default {
  intro: V(bare(-0.5, 16, -0.6, 9), [S('k', 4, 40, 8, 4, 'sample size n')], (g, { k }) => {
    const pick = new Set(POP.slice(0, k)); range(0, 79).forEach((i) => { const x = (i % 16) * 0.95 + 0.6, y = 7.4 - Math.floor(i / 16) * 1.55, on = pick.has(i); if (on) g.raw(`<circle class="a" cx="${g.x(x).toFixed(1)}" cy="${g.y(y).toFixed(1)}" r="11" style="fill:none"/>`); dot(g, x, y, TRAIT.has(i) ? 'b' : 'm', 5.5); });
    const c = [...pick].filter((i) => TRAIT.has(i)).length; return R`Sample: $\frac{${c}}{${k}} \approx ${n(c / k)}$ are orange. Whole population: $\frac{32}{80} = 0.4$`;
  }, 'All $80$ dots are the <b>population</b>. The circled ones are the <b>sample</b>. You only see the circled dots in real life, and you use them to estimate the rest.', 'Take a sample of $40$.', (s) => s.k === 40),

  variables: V(bare(-0.8, 10.8, -1.6, 6.5), [S('v', 0, 3, 0, 1, 'variable')], (g, { v }) => {
    if (v === 0 || v === 3) { const [c, l] = v ? [[3, 4, 2], ['98101', '98052', '98004']] : [[4, 2, 3], ['brown', 'blue', 'green']]; g.seg(0, 0, 10, 0, 'm'); c.forEach((h, i) => g.rect(1 + i * 3, 0, 2, h * 1.2, 'f a').txt(2 + i * 3, 0, l[i], 'm', 0, 19)); }
    else { g.numline(0, 10, 0, v === 1 ? 1 : 2); if (v === 1) stack(g, [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 4, 6], 0.6, 0.9); else [1.37, 2.9, 3.42, 4.05, 4.61, 5.18, 5.77, 6.3, 7.84, 8.6].forEach((x) => dot(g, x, 0.6, 'b')); }
    return ['Eye color: groups with names, so <b>categorical</b>', 'Number of siblings: counted, so <b>quantitative and discrete</b>', 'Reaction time: any value in an interval, so <b>quantitative and continuous</b>', 'ZIP code: looks like a number, but it only names a place, so <b>categorical</b>'][v];
  }, 'Categories get separate bars. Counts land only on whole numbers. Measurements can land <b>anywhere</b> on the line.', 'Find the continuous variable.', (s) => s.v === 2),

  'freq-table': V(bare(-0.6, 9, -1.4, 8.4), [S('N', 60, 200, 200, 20, 'School B size'), S('p', 0, 1, 0, 1, 'counts / shares')], (g, { N, p }) => {
    const a = p ? 30 / 60 : 30, b = p ? 60 / N : 60, k = p ? 7 : 7 / 60; g.seg(0, 0, 8.6, 0, 'm').rect(1, 0, 2.4, a * k, 'f a').rect(5.2, 0, 2.4, b * k, 'f b').txt(2.2, a * k, p ? n(a) : '30', 'a', 0, -8).txt(6.4, b * k, p ? n(b) : '60', 'b', 0, -8).txt(2.2, 0, 'A: 30 of 60', 'm', 0, 20).txt(6.4, 0, `B: 60 of ${N}`, 'm', 0, 20);
    return R`A: $\frac{30}{60} = 0.5$ and B: $\frac{60}{${N}} \approx ${n(60 / N)}$`;
  }, 'School B always has the bigger <b>count</b>. Whether biking is more <b>common</b> there depends on how many students it has. Shares answer that question.', 'Make the two shares equal, and show the shares.', (s) => s.N === 120 && s.p === 1),

  'bar-pie': V(bare(-7.667, 7.667, -5, 5), [S('p', 5, 95, 40, 5, 'percent')], (g, { p }) => {
    const wedge = (a, b, cls) => g.poly([[-3.4, 0], ...range(0, 60).map((i) => { const t = PI / 2 - 2 * PI * (a + ((b - a) * i) / 60); return [-3.4 + 3.4 * cos(t), 3.4 * sin(t)]; })], cls);
    wedge(0, p / 100, 'f a'); wedge(p / 100, 1, 'f m'); g.seg(1.6, -3.4, 7.2, -3.4, 'm').rect(2, -3.4, 2, 0.068 * p, 'f a').rect(4.8, -3.4, 2, 0.068 * (100 - p), 'f m').txt(3, -3.4 + 0.068 * p, `${p}%`, 'a', 0, -8).txt(5.8, -3.4 + 0.068 * (100 - p), `${100 - p}%`, 'm', 0, -8);
    return R`$${p}\%$ of the circle is $${p / 100} \times 360 = ${n(3.6 * p)}^\circ$`;
  }, 'The same share is an <b>angle</b> in a pie chart and a <b>height</b> in a bar chart. Heights are easier to compare by eye than angles.', 'Make a slice of exactly $90^\\circ$.', (s) => s.p === 25),

  histograms: V(bare(-2, 42, -2, 21), [S('w', 1, 10, 2, 1, 'bin width')], (g, { w }) => {
    const bins = {}; HIST.forEach((x) => { const b = Math.floor(x / w); bins[b] = (bins[b] || 0) + 1; }); const k = Math.max(...Object.values(bins)), sc = 17 / k;
    Object.entries(bins).forEach(([b, c]) => g.rect(b * w, 0, w, c * sc, 'f a')); g.numline(0, 40, 0, 10); g.txt(0, 18.6, `tallest bar: ${k}`, 'm', 0, 0, 'start');
    return R`Width $${w}$: ${Object.keys(bins).length} bars for the same $40$ values`;
  }, 'The data never change, but the picture does. Very narrow bins are jagged. Very wide bins <b>hide the two peaks</b>.', 'Use exactly $5$ bars that cover $0$ to $40$.', (s) => s.w === 8),

  shape: V(bare(-0.5, 14.5, -1.6, 11), [S('k', -3, 3, 1, 1, 'skew')], (g, { k }) => {
    const c = 7 - k * 1.5, f = range(0, 13).map((i) => 9 * exp(-((i - c) ** 2) / (2 * (i > c ? 2 + k * 0.55 : 2 - k * 0.55) ** 2))), t = sum(f), mu = sum(f.map((v, i) => v * i)) / t; let a = 0, m = 0; for (; m < 14; m++) { if (a + f[m] >= t / 2) break; a += f[m]; } const md = m - 0.5 + (t / 2 - a) / f[m];
    f.forEach((v, i) => g.rect(i + 0.05, 0, 0.9, v, 'f a')); g.seg(0, 0, 14, 0, 'm').seg(mu + 0.5, 0, mu + 0.5, 10, 'b').seg(md + 0.5, 0, md + 0.5, 10, 'c dash').txt(mu + 0.5, 10, 'mean', 'b', k < 0 ? -22 : 22, 0).txt(md + 0.5, 10, 'median', 'c', k < 0 ? 28 : -28, 0);
    return k ? `Long tail on the ${k > 0 ? 'right' : 'left'}: <b>skewed ${k > 0 ? 'right' : 'left'}</b>. The mean is pulled ${k > 0 ? 'above' : 'below'} the median` : '<b>Symmetric</b>: the mean and the median agree';
  }, 'The skew is named after the <b>long tail</b>, not the tall side. The mean chases the tail. The median hardly moves.', 'Make a strongly left-skewed distribution.', (s) => s.k <= -2),

  'summary-stats': V(bare(-1, 25, -2.6, 7), [S('x', 5, 24, 9, 1, 'largest value')], (g, { x }) => {
    const a = [2, 3, 4, 4, 5, 5, 6, 7, x], [q1, , q3] = quart(a), hi = q3 + 1.5 * (q3 - q1), out = x > hi; g.numline(0, 24, 0, 4); stack(g, a, 0.6, 0.9, (i) => (i === 8 ? 'b' : 'a'));
    const m = mean(a); g.seg(m, -0.2, m, 5.2, 'b').txt(m, 5.2, `mean ${n(m)}`, 'b', 6, -5, 'start').seg(med(a), -0.2, med(a), 3.9, 'c dash').txt(med(a), 4, 'median 5', 'c', -6, 0, 'end').seg(hi, 0, hi, 3, 'm dash').txt(hi, 3, 'fence', 'm', 0, -6);
    return R`$Q_3 + 1.5 \times IQR = ${n(q3)} + ${n(1.5 * (q3 - q1))} = ${n(hi)}$, so $${x}$ is ${out ? '<b>an outlier</b>' : 'not an outlier'}`;
  }, 'Drag one value out. The <b>mean follows it</b>, and the median stays put. That is what "resistant" means.', 'Turn the orange value into an outlier.', (s) => { const a = [2, 3, 4, 4, 5, 5, 6, 7, s.x], [q1, , q3] = quart(a); return s.x > q3 + 1.5 * (q3 - q1); }),

  boxplots: V(bare(-2, 102, -2.6, 7), [S('q', 45, 80, 60, 5, 'Q₃'), S('b', 80, 100, 90, 5, 'maximum')], (g, { q, b }) => {
    const f = [10, 30, 40, q, b]; g.numline(0, 100, 0, 10); boxplot(g, f, 3.4, 2.2); f.slice(1).forEach((x, i) => { if (x > f[i]) g.txt((x + f[i]) / 2, 5.2, '25%', 'm'); }); return R`$IQR = Q_3 - Q_1 = ${q} - 30 = ${q - 30}$. Range $= ${b} - 10 = ${b - 10}$`;
  }, 'Each of the four parts always holds about $25\\%$ of the data. A longer part is not fuller, just <b>more spread out</b>.', 'Make the interquartile range $40$.', (s) => s.q === 70),

  'z-scores': V(bare(-3.6, 3.6, -0.22, 1.2), [S('x', 54, 90, 74, 2, 'Mia\'s score')], (g, { x }) => {
    const z = (x - 70) / 8; bell(g, 0, 1, 'm', 1.6); g.seg(-3.4, 0, 3.4, 0, 'm'); range(-3, 3).forEach((k) => g.txt(k, 0, k, 'tk', 0, 17)); g.seg(z, 0, z, 0.95, 'a').txt(z, 0.95, `Mia ${x}`, 'a', 0, -7).seg(1.5, 0, 1.5, 0.75, 'b').txt(1.5, 0.75, 'Leo 650', 'b', 0, -7);
    return R`Mia: $\frac{${x} - 70}{8} = ${n(z)}$. Leo: $\frac{650 - 500}{100} = 1.5$. ${z > 1.5 ? 'Mia did relatively better' : z < 1.5 ? 'Leo did relatively better' : '<b>A tie</b>'}`;
  }, 'The two tests use different scales, so raw scores can\'t be compared. Measured in <b>standard deviations from the mean</b>, both fit on one axis.', 'Give Mia a score that ties with Leo.', (s) => s.x === 82),

  investigative: V(bare(-0.4, 12.4, -0.4, 8.2), [S('sel', 0, 1, 0, 1, 'random sample'), S('asg', 0, 1, 0, 1, 'random assignment')], (g, { sel, asg }) => {
    g.txt(6, 7.6, asg ? 'random assignment' : 'people choose for themselves', 'm').txt(6, 0.2, sel ? 'random sample' : 'volunteers', 'm'); [[0.3, 4, 0, 1, 'Cause and effect', 'for people like these'], [6.2, 4, 1, 1, 'Cause and effect', 'for the population'], [0.3, 0.8, 0, 0, 'Association only', 'for people like these'], [6.2, 0.8, 1, 0, 'Association only', 'for the population']].forEach(([x, y, a, b, t, u]) => { const on = a === sel && b === asg; g.rect(x, y, 5.6, 2.9, on ? 'f c' : 'cell').txt(x + 2.8, y + 1.8, t, on ? 'c' : 'm').txt(x + 2.8, y + 0.9, u, on ? 'c' : 'm'); });
    return `${asg ? 'Assignment was random, so cause and effect is allowed' : 'Assignment was not random, so only an association'}; ${sel ? 'it applies to the whole population' : 'it applies only to people like these'}`;
  }, 'The two kinds of randomness do <b>different jobs</b>. Random assignment moves you up. Random selection moves you right.', 'Design a study that shows cause and effect for a whole population.', (s) => s.sel === 1 && s.asg === 1),

  sampling: V(bare(-0.4, 12.4, -0.6, 8), [S('m', 0, 3, 0, 1, 'method'), S('t', 1, 6, 1, 1, 'draw again')], (g, { m, t }) => {
    const r = rng(100 + t), on = new Set(), id = (i, j) => i * 10 + j; if (m === 0) r.shuffle(range(0, 59)).slice(0, 12).forEach((x) => on.add(x)); if (m === 1) range(0, 5).forEach((i) => r.shuffle(range(0, 9)).slice(0, 2).forEach((j) => on.add(id(i, j)))); if (m === 2) r.shuffle(range(0, 5)).slice(0, 2).forEach((i) => range(0, 9).forEach((j) => on.add(id(i, j)))); if (m === 3) for (let x = t - 1; x < 60; x += 6) on.add(x);
    range(0, 5).forEach((i) => { const X = (i % 3) * 4.1, Y = i < 3 ? 4.1 : 0.3; g.rect(X, Y, 3.8, 3.3, 'cell'); range(0, 9).forEach((j) => { const o = on.has(id(i, j)); dot(g, X + 0.55 + (j % 5) * 0.67, Y + 2.3 - Math.floor(j / 5) * 1.3, o ? 'b' : 'm', o ? 7 : 4.5); }); });
    return [`<b>Simple random</b>: any ${on.size} of the 60, wherever they are`, '<b>Stratified</b>: a few from <b>every</b> group', '<b>Cluster</b>: everyone in a few whole groups', '<b>Systematic</b>: a random start, then every 6th'][m];
  }, 'Look at which boxes have orange dots. Stratified samples touch <b>every</b> box. Cluster samples fill <b>whole</b> boxes and skip the rest.', 'Show a cluster sample.', (s) => s.m === 2),

  bias: V(bare(-1, 101, -2.4, 9), [S('b', 0, 30, 20, 5, 'bias'), S('k', 0, 3, 0, 1, 'larger samples')], (g, { b, k }) => {
    const N = [25, 100, 400, 1600][k], sd = 50 / sqrt(N); g.numline(0, 100, 0, 10).seg(50, 0, 50, 8.2, 'c dash').txt(50, 8.2, 'truth', 'c', 0, -5); noise(4, 36).forEach((z, i) => dot(g, min(99, max(1, 50 + b + z * sd)), 0.7 + (i % 9) * 0.75, 'a', 4)); return `Samples of $${N}$: the estimates spread by about $${n(sd)}$ and are centered $${b}$ ${b ? 'too high' : 'off: no bias'}`;
  }, 'A larger sample squeezes the estimates together. It does <b>nothing</b> to move them toward the truth. Only a better method fixes bias.', 'Get estimates that are both accurate and tightly grouped.', (s) => s.b === 0 && s.k === 3),

  experiments: V(bare(-0.4, 12.4, -0.8, 8), [S('b', 0, 1, 0, 1, 'block by age'), S('t', 1, 8, 1, 1, 'randomize again')], (g, { b, t }) => {
    const r = rng(40 + t), ids = range(0, 23), old = (i) => i < 8, A = new Set(b ? [...r.shuffle(range(0, 7)).slice(0, 4), ...r.shuffle(range(8, 23)).slice(0, 8)] : r.shuffle(ids).slice(0, 12)), cnt = [0, 0]; ['Treatment', 'Control'].forEach((nm, q) => { g.rect(q * 6.3, 0, 5.8, 6.4, 'cell').txt(q * 6.3 + 2.9, 7, nm, 'm'); ids.filter((i) => A.has(i) === !q).forEach((i, j) => { if (old(i)) cnt[q]++; dot(g, q * 6.3 + 0.9 + (j % 4) * 1.33, 5.2 - Math.floor(j / 4) * 2, old(i) ? 'b' : 'a', 8); }); });
    return `Older people (orange): $${cnt[0]}$ in treatment, $${cnt[1]}$ in control. ${b ? 'Blocking <b>guarantees</b> the balance' : 'Chance usually balances them, but not always'}`;
  }, 'Randomizing without blocks can leave one group older by luck. Blocking splits each age group separately, so age can\'t tilt the comparison.', 'Guarantee the same number of older people in each group.', (s) => s.b === 1),

  'two-way-tables': V(bare(-0.6, 10.6, -1.6, 10.8), [S('p', 10, 90, 30, 10, 'seniors who drive %'), S('w', 20, 80, 50, 10, 'juniors % of class')], (g, { p, w }) => {
    const W1 = w / 10 - 0.1; g.rect(0, 0, W1, 6, 'f a').rect(0, 6, W1, 4, 'f m').rect(W1 + 0.2, 0, 9.9 - W1, p / 10, 'f a').rect(W1 + 0.2, p / 10, 9.9 - W1, 10 - p / 10, 'f m').txt(W1 / 2, 3, '60%', 'a').txt(W1 + 5.05 - W1 / 2, p / 20, `${p}%`, 'a').txt(W1 / 2, 0, 'juniors', 'm', 0, 20).txt(W1 + 5.05 - W1 / 2, 0, 'seniors', 'm', 0, 20);
    return p === 60 ? 'The split is the same in both columns: <b>no association</b>' : R`$60\%$ of juniors drive, but $${p}\%$ of seniors do: <b>associated</b>`;
  }, 'This is a <b>mosaic plot</b>. Column width is group size. Column split is the share inside the group. Only the split tells you about association.', 'Make the two variables not associated.', (s) => s.p === 60),

  'joint-marginal': V(bare(-0.4, 12.4, -0.4, 8.4), [S('m', 0, 2, 0, 1, 'joint / marginal / conditional')], (g, { m }) => {
    const rows = [['', 'Tea', 'Coffee', 'Total'], ['Adults', '30', '50', '80'], ['Teens', '45', '25', '70'], ['Total', '75', '75', '150']], top = [[1, 1], [1, 3], [1, 1]][m], bot = [[3, 3], [3, 3], [1, 3]][m]; g.grid2(rows, 0, 8, 3, 2, (i, j) => (i === top[0] && j === top[1] ? 'f b' : i === bot[0] && j === bot[1] ? 'f a' : ''));
    return [R`<b>Joint</b>: adult and tea, out of everyone: $\frac{30}{150} = 0.2$`, R`<b>Marginal</b>: adults, out of everyone: $\frac{80}{150} \approx 0.533$`, R`<b>Conditional</b>: tea, out of the adults only: $\frac{30}{80} = 0.375$`][m];
  }, 'Orange is the top of the fraction and blue is the bottom. Joint and conditional use the <b>same top</b>. Only the bottom changes.', 'Show the conditional relative frequency.', (s) => s.m === 2),

  simulation: V(bare(-40, 520, -0.12, 1), [S('k', 10, 500, 20, 10, 'trials'), S('t', 1, 4, 1, 1, 'run')], (g, { k, t }) => {
    const f = FLIPS[t - 1]; g.seg(0, 0, 500, 0, 'm').seg(0, 0, 0, 1, 'm').seg(0, 0.3, 500, 0.3, 'c dash').txt(500, 0.3, 'true 0.3', 'c', 0, 18, 'end'); [0, 0.5].forEach((y) => g.txt(0, y, y, 'tk', -6, 4, 'end')); [100, 300, 500].forEach((x) => g.txt(x, 0, x, 'tk', 0, 16)); g.path(range(1, k).map((i) => [i, f[i - 1]]), 'a').pt(k, f[k - 1], 'b'); return R`After $${k}$ trials the proportion is $${n(f[k - 1], 3)}$, off by $${n(abs(f[k - 1] - 0.3), 3)}$`;
  }, 'Early on, the proportion swings wildly. With more trials it settles near the true probability. That is the <b>law of large numbers</b>.', 'Run at least $400$ trials.', (s) => s.k >= 400),

  probability: V(bare(-1.6, 9, -0.4, 7.4), [S('t', 2, 12, 4, 1, 'sum')], (g, { t }) => {
    range(1, 6).forEach((i) => { g.txt(i + 0.5, 6.9, i, 'm').txt(0.5, 6.5 - i, i, 'm'); range(1, 6).forEach((j) => { const on = i + j === t; g.rect(i, 6 - j, 1, 1, on ? 'f b' : 'cell').txt(i + 0.5, 6.5 - j, i + j, on ? 'b' : 'm'); }); }); const c = 6 - abs(t - 7);
    return R`$P(\text{sum} = ${t}) = \frac{${c}}{36} \approx ${n(c / 36, 3)}$ and $P(\text{not } ${t}) = \frac{${36 - c}}{36}$`;
  }, 'All $36$ squares are equally likely, so probability is just counting squares. The white squares are the <b>complement</b>.', 'Find the most likely sum.', (s) => s.t === 7),

  'mutually-exclusive': V(bare(-0.2, 12.2, -1, 6), [S('k', 1, 6, 6, 1, 'B: roll at most')], (g, { k }) => {
    range(1, 6).forEach((i) => { const A = i > 4, B = i <= k; g.rect((i - 1) * 2 + 0.1, 1, 1.8, 2.6, A && B ? 'f c' : A ? 'f a' : B ? 'f b' : 'cell').txt((i - 1) * 2 + 1, 2.3, i, 'm'); }); g.txt(10, 4.4, 'A: roll 5 or 6', 'a').txt(k, 0, `B: roll ${k > 1 ? `1 to ${k}` : 1}`, 'b'); const c = max(0, k - 4);
    return R`$P(A \cap B) = \frac{${c}}{6}$${c ? ': both can happen' : ', so they are <b>mutually exclusive</b>'}`;
  }, 'A green square belongs to both events. No green squares means they can\'t happen together, and only then can you simply add the probabilities.', 'Make $B$ as large as possible while keeping it mutually exclusive with $A$.', (s) => s.k === 4),

  'conditional-prob': V(bare(-0.6, 12.6, -0.4, 8.4), [S('p', 1, 20, 2, 1, 'have it %'), S('f', 2, 10, 8, 1, 'false alarms %')], (g, { p, f }) => {
    const tp = 9 * p, fp = f * (100 - p) / 10, k = 11.6 / 270; g.txt(0, 7.6, 'Out of 1000 people tested', 'm', 0, 0, 'start').txt(0, 6.4, `Has it, tests positive: ${n(tp, 0)}`, 'b', 0, 0, 'start').rect(0, 4.7, tp * k, 1.2, 'f b').txt(0, 3.6, `Does not have it, tests positive: ${n(fp, 0)}`, 'a', 0, 0, 'start').rect(0, 1.9, fp * k, 1.2, 'f a').txt(0, 0.6, 'The test catches 90% of real cases', 'm', 0, 0, 'start');
    return R`$P(\text{has it} \mid \text{positive}) = \frac{${n(tp, 0)}}{${n(tp, 0)} + ${n(fp, 0)}} \approx ${n(tp / (tp + fp))}$`;
  }, 'When a condition is rare, false alarms from the many healthy people can <b>outnumber</b> the real cases, even with a good test.', 'Make a positive result mean at least a $75\\%$ chance of having it.', (s) => 9 * s.p / (9 * s.p + s.f * (100 - s.p) / 10) >= 0.75),

  independence: V(bare(-1, 11, -1.4, 10.8), [S('a', 10, 90, 70, 10, 'B when A happens %'), S('b', 10, 90, 30, 10, 'B when A does not %')], (g, { a, b }) => {
    g.rect(0, 0, 4, a / 10, 'f b').rect(0, a / 10, 4, 10 - a / 10, 'cell').rect(4.2, 0, 5.8, b / 10, 'f b').rect(4.2, b / 10, 5.8, 10 - b / 10, 'cell').txt(2, 0, 'A (40%)', 'm', 0, 19).txt(7.1, 0, 'not A (60%)', 'm', 0, 19).txt(2, a / 20, `${a}%`, 'b').txt(7.1, b / 20, `${b}%`, 'b'); const P = (0.4 * a + 0.6 * b) / 100;
    return R`$P(B) = ${n(P)}$ and $P(B \mid A) = ${a / 100}$: ${a === b ? '<b>independent</b>' : 'not independent'}`;
  }, 'Orange is $B$. If the two heights match, learning that $A$ happened tells you nothing new about $B$.', 'Make $A$ and $B$ independent.', (s) => s.a === s.b),

  'random-variables': V(bare(-0.9, 5, -0.14, 1.08), [S('k', 0, 4, 1, 1, 'x')], (g, { k }) => {
    const p = [0.1, 0.2, 0.35, 0.25, 0.1]; g.seg(-0.6, 0, 4.8, 0, 'm'); let c = 0; p.forEach((v, i) => { const on = i <= k; g.rect(i - 0.35, 0, 0.7, v, on ? 'f a' : 'f m').txt(i, v / 2, v, on ? 'a' : 'm').txt(i, 0, i, 'tk', 0, 17); if (on) c += v; }); g.path([[-0.5, 0], ...range(0, k).flatMap((i) => { const u = sum(p.slice(0, i + 1)); return [[i - 0.5, sum(p.slice(0, i))], [i - 0.5, u], [i + 0.5, u]]; })], 'b'); return R`$P(X \le ${k}) = ${range(0, k).map((i) => p[i]).join(' + ')} = ${n(c)}$`;
  }, 'Each bar is $P(X = x)$. The orange staircase is the <b>cumulative</b> probability: it climbs by one bar at a time and ends at $1$.', 'Find the smallest $x$ with $P(X \\le x) \\ge 0.9$.', (s) => s.k === 3),

  'expected-value': V(bare(-1.6, 11.6, -0.36, 0.92), [S('p', 0, 70, 10, 5, 'P(X = 10) %')], (g, { p }) => {
    const q = [70 - p, 30, p], mu = (150 + 10 * p) / 100; g.seg(-1, 0, 11, 0, 'm thick'); q.forEach((v, i) => { if (v) g.rect(i * 5 - 0.6, 0, 1.2, v / 100, 'f a'); g.txt(i * 5, v / 100, `${v}%`, 'a', 0, -7); if (abs(i * 5 - mu) > 0.9) g.txt(i * 5, 0, i * 5, 'tk', 0, 17); }); g.poly([[mu, -0.01], [mu - 0.5, -0.13], [mu + 0.5, -0.13]], 'solid b').txt(mu, -0.13, `mean ${n(mu)}`, 'b', 0, 18); return R`$\mu_X = 0(${n(q[0] / 100)}) + 5(0.3) + 10(${n(p / 100)}) = ${n(mu)}$`;
  }, 'Think of the bars as weights on a board. The expected value is where it <b>balances</b>. It doesn\'t have to be a value $X$ can take.', 'Balance the board at exactly $5$.', (s) => s.p === 35),

  binomial: V(bare(-1.4, 20.8, -0.045, 0.44), [S('n', 2, 20, 10, 1, 'n'), S('p', 0.1, 0.9, 0.3, 0.1, 'p')], (g, { n: N, p }) => {
    g.seg(-0.8, 0, 20.6, 0, 'm'); range(0, N).forEach((k) => g.rect(k - 0.42, 0, 0.84, min(binom(N, k, p), 0.43), 'f a')); range(0, 20, 5).forEach((k) => g.txt(k, 0, k, 'tk', 0, 16)); const m = N * p, s = sqrt(N * p * (1 - p)); g.seg(m, 0, m, 0.4, 'b').txt(m, 0.4, 'mean', 'b', 6, 4, 'start'); return R`$\mu = np = ${n(m)}$, $\sigma = \sqrt{np(1-p)} \approx ${n(s)}$`;
  }, 'The bars pile up around $np$. With $p = 0.5$ they are symmetric. As $n$ grows they start to look like a normal curve.', 'Make the mean equal $6$.', (s) => abs(s.n * s.p - 6) < 1e-9),

  normal: V(bare(-3.7, 3.7, -0.06, 0.46), [S('z', -3, 3, 0.5, 0.5, 'z'), S('u', 0, 1, 0, 1, 'left / right')], (g, { z, u }) => {
    g.area(pdf, u ? z : -3.7, u ? 3.7 : z); bell(g, 0, 1); g.seg(-3.6, 0, 3.6, 0, 'm').seg(z, 0, z, pdf(z), 'b'); range(-3, 3).forEach((k) => g.txt(k, 0, k, 'tk', 0, 16)); return R`$P(Z ${u ? '>' : '<'} ${n(z)}) \approx ${n(u ? 1 - phi(z) : phi(z), 4)}$`;
  }, 'Area is probability, and the whole area is $1$. The left and right areas always <b>add to $1$</b>, and the curve is symmetric about $0$.', 'Shade the top $2.3\\%$.', (s) => s.z === 2 && s.u === 1),

  clt: V(bare(-0.12, 3.3, -0.26, 2.6), [S('k', 1, 30, 1, 1, 'sample size n')], (g, { k }) => {
    const f = (x) => (x <= 0 ? (k === 1 ? 1 : 0) : exp(k * Math.log(k) + (k - 1) * Math.log(x) - k * x - (k === 1 ? 0 : lgamma(k)))); g.area(f, 0.001, 3.2).fn((x) => exp(-x), 'm dash', 0, 3.2).fn(f, 'a', 0.001, 3.2).fn((x) => pdf(x, 1, 1 / sqrt(k)), 'b dash', 0, 3.2).seg(0, 0, 3.2, 0, 'm'); [0, 1, 2, 3].forEach((x) => g.txt(x, 0, x, 'tk', 0, 16)); g.txt(3.2, 2.4, 'means of n values', 'a', 0, 0, 'end').txt(3.2, 2.15, 'normal curve', 'b', 0, 0, 'end').txt(3.2, 1.9, 'population', 'm', 0, 0, 'end');
    return R`$n = ${k}$: the sample means have SD $\frac{\sigma}{\sqrt{${k}}} \approx ${n(1 / sqrt(k))}\sigma$${k >= 30 ? ' and are very close to normal' : ''}`;
  }, 'The population is strongly skewed. The <b>means</b> of samples are not: as $n$ grows they get narrower and match the normal curve.', 'Use $n = 30$.', (s) => s.k === 30),

  estimators: V(bare(-7.667, 7.667, -5, 5), [S('e', 0, 3, 0, 1, 'estimator')], (g, { e }) => {
    const [b, s] = [[2, 0.35], [2, 1.1], [0, 1.1], [0, 0.35]][e]; [4.2, 3, 1.8, 0.6].forEach((r, i) => g.circle(0, 0, r, i === 3 ? 'f c' : 'm')); noise(31, 15).forEach((z, i) => dot(g, b * 0.8 + z * s, b * 0.6 + noise(77, 15)[i] * s, 'a', 4.5)); return `${b ? '<b>Biased</b>: centered away from the target' : '<b>Unbiased</b>: centered on the target'}, with ${s > 1 ? '<b>high</b>' : '<b>low</b>'} variability`;
  }, 'The bullseye is the parameter and each dot is one sample\'s estimate. <b>Bias</b> is where the group is centered. <b>Variability</b> is how spread out it is.', 'Find the best estimator.', (s) => s.e === 3),

  'phat-dist': V(bare(-0.05, 1.05, -1.6, 13.5), [S('k', 10, 200, 20, 10, 'n'), S('p', 0.1, 0.9, 0.5, 0.1, 'p')], (g, { k, p }) => {
    const s = sqrt(p * (1 - p) / k), ok = k * p >= 9.999 && k * (1 - p) >= 9.999; range(0, k).forEach((i) => { const h = binom(k, i, p) * k; if (h > 0.02) g.rect((i - 0.45) / k, 0, 0.9 / k, h, 'f a'); }); g.fn((x) => pdf(x, p, s), 'b', 0, 1).seg(0, 0, 1, 0, 'm'); range(0, 10, 2).forEach((x) => g.txt(x / 10, 0, x / 10, 'tk', 0, 16)); return R`$\sigma_{\hat{p}} = \sqrt{\frac{${n(p)}(${n(1 - p)})}{${k}}} \approx ${n(s, 3)}$. Normal model: ${ok ? 'fine' : 'not yet, a count is below $10$'}`;
  }, 'Every $\\hat{p}$ you could get, with its probability. The center stays at $p$. Larger samples make it <b>narrower</b> and more normal.', 'With $p = 0.5$, get the standard deviation down to $0.05$.', (s) => s.p === 0.5 && s.k >= 100),

  'ci-prop': V(bare(0.36, 0.84, -2, 9), [S('k', 50, 1000, 100, 50, 'n'), S('c', 1, 3, 2, 1, 'confidence')], (g, { k, c }) => {
    const m = zOf[c] * sqrt(0.24 / k); g.numline(0.4, 0.8, 0, 0.1); interval(g, 0.6 - m, 0.6 + m, 4, 'a', `${LV[c]}%`); g.txt(0.6, 4, 'p-hat = 0.6', 'm', 0, 26); return R`$0.6 \pm ${n(zOf[c], 3)}\sqrt{\frac{0.6(0.4)}{${k}}}$ gives $(${n(0.6 - m, 3)},\ ${n(0.6 + m, 3)})$, margin $${n(m, 3)}$`;
  }, 'More data makes the interval shorter. More confidence makes it <b>longer</b>. Notice how slowly it shrinks once $n$ is large.', 'Get a $95\\%$ interval with a margin of error below $0.04$.', (s) => s.c === 2 && zOf[2] * sqrt(0.24 / s.k) < 0.04),

  'ci-prop-claim': V(bare(-5.4, 5.4, -1, 21), [S('c', 0, 3, 0, 1, 'confidence'), S('t', 1, 5, 1, 1, 'new samples')], (g, { c, t }) => {
    g.seg(0, 0, 0, 20.4, 'c dash'); let miss = 0; CIS[t - 1].forEach((z, i) => { const m = zOf[c], bad = abs(z) > m; if (bad) miss++; g.seg(z - m, i + 0.5, z + m, i + 0.5, bad ? 'b thick' : 'a'); dot(g, z, i + 0.5, bad ? 'b' : 'a', 3); }); return R`$${LV[c]}\%$ confidence: $${20 - miss}$ of these $20$ intervals capture the true value (green line)`;
  }, 'The green line never moves. The <b>intervals</b> are what change from sample to sample. The confidence level says how often the method hits.', 'Find a set of samples where all $20$ intervals capture the true value.', (s) => CIS[s.t - 1].every((z) => abs(z) <= zOf[s.c])),

  'test-prop-setup': V(bare(-0.5, 12, -1.6, 9), [S('k', 20, 200, 40, 10, 'n'), S('p', 0.1, 0.9, 0.1, 0.1, 'p₀')], (g, { k, p }) => {
    const v = [k * p, k * (1 - p)], h = (x) => min(7.6, x * 0.1 + (x > 0 ? 0.3 : 0)) * 1; g.seg(0, 0, 11.6, 0, 'm').seg(0, h(10), 11.6, h(10), 'b dash').txt(11.6, h(10), 'need 10', 'b', 0, -7, 'end'); v.forEach((x, i) => { const ok = x > 9.99; g.rect(1 + i * 4.6, 0, 3, h(x), ok ? 'f c' : 'f b').txt(2.5 + i * 4.6, h(x) / 2, n(x), ok ? 'c' : 'b').txt(2.5 + i * 4.6, 0, i ? 'expected failures' : 'expected successes', 'm', 0, 20); });
    return R`$np_0 = ${n(v[0])}$ and $n(1-p_0) = ${n(v[1])}$: ${min(...v) > 9.99 ? 'the normal condition is <b>met</b>' : 'the normal condition is <b>not met</b>'}`;
  }, 'A test starts by assuming $H_0$ is true, so the check uses $p_0$. When $p_0$ is far from $0.5$, you need a much larger sample.', 'With $p_0 = 0.1$, find the smallest $n$ that meets the condition.', (s) => s.p === 0.1 && s.k === 100),

  'p-values': V(bare(-3.9, 3.9, -0.06, 0.46), [S('z', 0, 3.5, 1, 0.1, 'z'), S('t', 0, 2, 0, 1, 'Hₐ: > / < / ≠')], (g, { z, t }) => {
    if (t !== 1) g.area(pdf, z, 3.9, 'f b flat'); if (t === 1) g.area(pdf, -3.9, z, 'f b flat'); if (t === 2) g.area(pdf, -3.9, -z, 'f b flat'); bell(g, 0, 1); g.seg(-3.8, 0, 3.8, 0, 'm').seg(z, 0, z, pdf(z) + 0.03, 'b').txt(z, pdf(z) + 0.03, 'our result', 'b', 6, -4, 'start'); range(-3, 3).forEach((k) => g.txt(k, 0, k, 'tk', 0, 16)); const p = t === 0 ? 1 - phi(z) : t === 1 ? phi(z) : 2 * (1 - phi(z));
    return R`$H_a$ uses "$${['>', '<', '\\ne'][t]}$". $p$-value $${pv(p)}$`;
  }, 'The curve shows what happens <b>if $H_0$ is true</b>. The orange area is the chance of a result at least this extreme. "Not equal" counts both tails.', 'Use "$\\ne$" and get a $p$-value below $0.05$.', (s) => s.t === 2 && 2 * (1 - phi(s.z)) < 0.05),

  'test-prop': V(bare(0.32, 0.68, -1, 9.2), [S('p', 0.4, 0.65, 0.53, 0.01, 'sample p̂')], (g, { p }) => {
    const z = (p - 0.5) / 0.05, v = 1 - phi(z), f = (x) => pdf(x, 0.5, 0.05); g.area(f, p, 0.68, 'f b flat').fn(f).seg(0.33, 0, 0.67, 0, 'm').seg(0.5822, 0, 0.5822, 6.4, 'c dash').txt(0.5822, 6.4, 'reject from here', 'c', 4, -4, 'start').seg(p, 0, p, f(p) + 0.6, 'b'); range(0, 6).forEach((k) => g.txt(0.35 + k * 0.05, 0, n(0.35 + k * 0.05), 'tk', 0, 16)); return R`$z = \frac{${n(p)} - 0.5}{0.05} = ${n(z)}$, $p$-value $${pv(v)}$: ${v <= 0.05 ? '<b>reject</b> $H_0$' : 'fail to reject $H_0$'}`;
  }, 'Testing $H_0: p = 0.5$ against $p > 0.5$ with $n = 100$ and $\\alpha = 0.05$. As $\\hat{p}$ moves away from $0.5$, the $p$-value shrinks until it crosses $\\alpha$.', 'Find the smallest $\\hat{p}$ that rejects $H_0$.', (s) => s.p === 0.59),

  'errors-power': V(bare(-3.4, 7.4, -0.06, 0.52), [S('c', 0.5, 3, 1, 0.1, 'cutoff'), S('d', 1, 4, 2, 0.5, 'true effect')], (g, { c, d }) => {
    const f = (x) => pdf(x, d); g.area(f, c, 7.4, 'f c flat').area(f, -3.4, c, 'f m flat').area(pdf, c, 7.4, 'f b flat').fn(pdf).fn(f, 'c').seg(-3.3, 0, 7.3, 0, 'm').seg(c, 0, c, 0.45, 'm dash').txt(c, 0.47, 'reject', 'm', 6, 0, 'start').txt(-0.6, 0.4, 'H₀ true', 'a', -6, -6, 'end').txt(d + 0.5, 0.4, 'H₀ false', 'c', 8, 4, 'start'); return R`Type I (orange) $${n(1 - phi(c), 3)}$, Type II (gray) $${n(phi(c - d), 3)}$, power (green) $${n(1 - phi(c - d), 3)}$`;
  }, 'Move the cutoff right: fewer false alarms, but <b>more misses</b>. The only free lunch is a bigger effect or a larger sample, which pulls the curves apart.', 'Get power of at least $0.8$ with a Type I error of at most $0.05$.', (s) => 1 - phi(s.c) <= 0.05 && 1 - phi(s.c - s.d) >= 0.8),

  'diff-prop-dist': V(bare(-0.7, 0.9, -0.9, 7.6), [S('a', 0.3, 0.8, 0.6, 0.05, 'p₁'), S('b', 0.3, 0.8, 0.5, 0.05, 'p₂')], (g, { a, b }) => {
    const s = sqrt((a * (1 - a) + b * (1 - b)) / 100), D = a - b, f = (x) => pdf(x, D, s); g.area(f, 0, max(0, D + 4 * s), 'f a flat').fn(f).seg(-0.65, 0, 0.85, 0, 'm').seg(0, 0, 0, 7, 'm dash').seg(D, 0, D, f(D), 'b').txt(D, f(D), 'p₁ − p₂', 'b', 0, -8); range(-6, 8, 2).forEach((k) => g.txt(k / 10, 0, n(k / 10), 'tk', 0, 16)); return R`Mean $${n(D)}$, SD $\sqrt{\frac{${n(a)}(${n(1 - a)})}{100} + \frac{${n(b)}(${n(1 - b)})}{100}} \approx ${n(s, 3)}$`;
  }, 'Differences between two samples are centered on the true difference. The shaded part is how often sample $1$ comes out ahead of sample $2$.', 'Center the distribution at $0.2$.', (s) => abs(s.a - s.b - 0.2) < 1e-9),

  'ci-diff-prop': V(bare(-0.42, 0.52, -2.2, 8), [S('a', 0.3, 0.7, 0.5, 0.05, 'p̂₁'), S('k', 50, 500, 50, 50, 'n in each group')], (g, { a, k }) => {
    const D = a - 0.45, m = 1.96 * sqrt((a * (1 - a) + 0.45 * 0.55) / k), out = abs(D) > m; g.numline(-0.4, 0.5, 0, 0.1).seg(0, 0, 0, 6.6, 'm dash').txt(0, 6.6, 'no difference', 'm', 0, -6); interval(g, D - m, D + m, 3.4, out ? 'c' : 'a'); return R`$\hat{p}_2 = 0.45$. $(${n(a)} - 0.45) \pm ${n(m, 3)}$ gives $(${n(D - m, 3)},\ ${n(D + m, 3)})$`;
  }, 'The interval is centered at the observed difference. A small gap can still be convincing if the samples are large enough to make the interval <b>short</b>.', 'Make an interval that doesn\'t contain $0$.', (s) => abs(s.a - 0.45) > 1.96 * sqrt((s.a * (1 - s.a) + 0.2475) / s.k)),

  'ci-diff-prop-claim': V(bare(-0.44, 0.44, -2.2, 8), [S('c', -0.2, 0.2, 0.05, 0.05, 'center'), S('m', 0.05, 0.15, 0.1, 0.05, 'margin')], (g, { c, m }) => {
    g.rect(-0.42, 0, 0.42, 6.4, 'f b flat').rect(0, 0, 0.42, 6.4, 'f a flat').numline(-0.4, 0.4, 0, 0.1).seg(0, 0, 0, 6.4, 'm dash').txt(-0.21, 6.4, 'p₂ higher', 'b', 0, -7).txt(0.21, 6.4, 'p₁ higher', 'a', 0, -7); const lo = rd(c - m), hi = rd(c + m); interval(g, lo, hi, 3.2, 'c'); return R`$(${n(lo)},\ ${n(hi)})$: ${lo > 0 ? 'evidence that $p_1 > p_2$' : hi < 0 ? 'evidence that $p_1 < p_2$' : '$0$ is included, so no convincing evidence of a difference'}`;
  }, 'If the interval sits <b>entirely</b> on one side of $0$, every plausible value agrees about which group is higher.', 'Give evidence that $p_1$ is less than $p_2$.', (s) => rd(s.c + s.m) < 0),

  'test-diff-prop-setup': V(bare(-0.6, 13, -1.8, 10.8), [S('a', 10, 90, 80, 10, 'group 1 %'), S('k', 40, 120, 80, 20, 'group 2 size')], (g, { a, k }) => {
    const p = (40 * a / 100 + 0.4 * k) / (40 + k), w = (10.4 * 40) / 160, w2 = (10.4 * k) / 160; g.rect(0, 0, w, a / 10, 'f a').rect(w + 0.3, 0, w2, 4, 'f b').seg(0, p * 10, w + w2 + 0.3, p * 10, 'c thick').txt(w + w2 + 0.3, p * 10, `${n(p * 100, 1)}%`, 'c', 6, 4, 'start').txt(w / 2, 0, 'n₁ = 40', 'a', 0, 20).txt(w + 0.3 + w2 / 2, 0, `n₂ = ${k}`, 'b', 0, 20).seg(0, 0, 12, 0, 'm'); return R`$\hat{p}_c = \frac{${n(0.4 * a)} + ${n(0.4 * k)}}{40 + ${k}} \approx ${n(p, 3)}$`;
  }, 'Width is sample size and height is the proportion. Pooling <b>levels out</b> both blocks. The bigger sample pulls the level toward itself.', 'Make the pooled proportion exactly $0.5$.', (s) => abs((0.4 * s.a + 0.4 * s.k) / (40 + s.k) - 0.5) < 1e-9),

  'test-diff-prop': V(bare(-3.9, 4.3, -0.06, 0.46), [S('k', 50, 400, 50, 50, 'n in each group')], (g, { k }) => {
    const z = 0.1 / sqrt(0.5 / k), p = 2 * (1 - phi(z)); g.area(pdf, z, 4.3, 'f b flat').area(pdf, -3.9, -z, 'f b flat'); bell(g, 0, 1); g.seg(-3.8, 0, 4.2, 0, 'm').seg(z, 0, z, 0.3, 'b').txt(z, 0.3, `z = ${n(z)}`, 'b', 6, -4, 'start'); range(-3, 4).forEach((x) => g.txt(x, 0, x, 'tk', 0, 16)); return R`$55\%$ against $45\%$ with $n = ${k}$ each: $z \approx ${n(z)}$, $p$-value $${pv(p)}$${p <= 0.05 ? ', <b>significant</b> at $0.05$' : ''}`;
  }, 'The gap is always $10$ points. Whether that is <b>convincing</b> depends on how much data is behind it.', 'Find the smallest sample size here that is significant at $\\alpha = 0.05$.', (s) => s.k === 200),

  'chi-setup': V(bare(-0.4, 12.4, -0.4, 8.4), [S('a', 5, 35, 32, 1, 'group 1 yes')], (g, { a }) => {
    const Y = a + 30, N = 100 - Y, E = [0.4 * Y, 0.4 * N, 0.6 * Y, 0.6 * N]; g.grid2([['', 'Yes', 'No', 'Total'], ['Group 1', a, 40 - a, 40], ['Group 2', 30, 30, 60], ['Total', Y, N, 100]], 0, 8.2, 3, 2, (i, j) => (i === 0 || j === 0 ? '' : i === 3 || j === 3 ? 'f m' : 'f a')); E.forEach((e, i) => g.txt(4.5 + (i % 2) * 3, i < 2 ? 5.2 : 3.2, `(${n(e, 1)})`, 'b', 0, 16)); return R`Expected for group 1 and yes: $\frac{40 \times ${Y}}{100} = ${n(0.4 * Y)}$. Observed: $${a}$`;
  }, 'Blue numbers were <b>observed</b>. Orange ones are <b>expected</b> if the groups behave the same. The test asks how far apart they are.', 'Make every observed count equal its expected count.', (s) => s.a === 20),

  'chi-test': V(bare(-0.9, 21, -0.045, 0.34), [S('x', 0.5, 20, 5, 0.5, 'χ²'), S('k', 2, 8, 4, 1, 'df')], (g, { x, k }) => {
    const f = (t) => chiPdf(t, k), p = chiTail(x, k); g.area((t) => min(0.34, f(t)), x, 21, 'f b flat').fn(f, 'a', 0.02, 21).seg(0, 0, 20.6, 0, 'm').seg(x, 0, x, min(0.3, f(x) + 0.05), 'b'); range(0, 20, 5).forEach((t) => g.txt(t, 0, t, 'tk', 0, 16)); return R`$\chi^2 = ${n(x)}$, $df = ${k}$: $p$-value $${pv(p)}$`;
  }, 'Chi-square is never negative, and only the <b>right tail</b> counts. More degrees of freedom move the curve right, so a larger $\\chi^2$ is needed.', 'With $df = 4$, find a $\\chi^2$ with a $p$-value below $0.05$.', (s) => s.k === 4 && chiTail(s.x, 4) < 0.05),

  'xbar-dist': V(bare(-3.7, 3.7, -0.35, 3.5), [S('k', 1, 8, 2, 1, '√n')], (g, { k }) => {
    g.area((x) => pdf(x, 0, 1 / k), -3.7, 3.7).fn(pdf, 'm').fn((x) => pdf(x, 0, 1 / k)).seg(-3.6, 0, 3.6, 0, 'm').txt(1.75, 0.16, 'individuals', 'm', 0, 0, 'start').txt(1 / k, pdf(1, 0, 1) * k, `means of ${k * k}`, 'a', 10, -4, 'start'); ['μ − 3σ', 'μ − 2σ', 'μ − σ', 'μ', 'μ + σ', 'μ + 2σ', 'μ + 3σ'].forEach((s, i) => g.txt(i - 3, 0, s, 'tk', 0, 16)); return R`$n = ${k * k}$: $\sigma_{\bar{x}} = \frac{\sigma}{\sqrt{${k * k}}} = ${k === 1 ? '' : R`\frac{1}{${k}}`}\sigma$`;
  }, 'Averages vary less than individuals. To cut the spread in half you need <b>four times</b> as much data, because of the square root.', 'Make the sample means vary one quarter as much as individuals.', (s) => s.k === 4),

  'ci-mean': V(bare(-4.6, 4.6, -0.06, 0.46), [S('k', 3, 40, 4, 1, 'sample size n')], (g, { k }) => {
    const t = tStar(95, k - 1), f = (x) => tpdf(x, k - 1); g.area(f, -t, t).fn(pdf, 'm dash').fn(f).seg(-4.5, 0, 4.5, 0, 'm').seg(t, 0, t, f(t) + 0.05, 'b').seg(-t, 0, -t, f(t) + 0.05, 'b').txt(0, 0.16, '95%', 'a').txt(1.1, 0.34, 'normal curve', 'm', 6, 0, 'start'); range(-4, 4, 2).forEach((x) => g.txt(x, 0, x, 'tk', 0, 16)); return R`$df = ${k - 1}$: $t^* = ${n(t, 3)}$, compared with $z^* = 1.960$`;
  }, 'With few data values, $s$ is a shaky guess for $\\sigma$. The $t$ curve has <b>heavier tails</b> to allow for that, so $t^*$ is larger than $z^*$.', 'Get $t^*$ down to $2.05$ or less.', (s) => tStar(95, s.k - 1) <= 2.05),

  'ci-mean-claim': V(bare(18, 82, -2.4, 9.4), [S('k', 10, 120, 20, 10, 'sample size n')], (g, { k }) => {
    const m = tStar(95, k - 1) * 10 / sqrt(k); g.rect(50 - m, 0, 2 * m, 8.6, 'f b flat').numline(20, 80, 0, 10); const c = {}; noise(12, k).forEach((z) => { const x = min(80, max(20, Math.round((50 + 10 * z) / 2) * 2)); c[x] = (c[x] ?? -1) + 1; dot(g, x, 0.5 + c[x] * 0.45, 'a', 3.6); }); g.txt(50, 8.6, 'interval for the mean', 'b', 0, -5); return R`$50 \pm ${n(m)}$ gives $(${n(50 - m)},\ ${n(50 + m)})$. Most of the data are <b>outside</b> it`;
  }, 'The interval is about the <b>mean</b>. As you collect more data it shrinks, but the individual values stay as spread out as ever.', 'Get the margin of error down to $2$.', (s) => tStar(95, s.k - 1) * 10 / sqrt(s.k) <= 2),

  'test-mean-setup': V(bare(-1.4, 13, -1.4, 9.6), [S('m', 0, 1, 0, 1, 'two groups / pairs'), S('d', 0, 3, 1, 0.5, 'improvement')], (g, { m, d }) => {
    const b = [1, 2.1, 3, 3.7, 4.4, 5, 5.8], e = [0.2, -0.3, 0.1, 0.3, -0.2, 0, -0.1]; g.txt(2, -0.4, 'before', 'a', 0, 8).txt(9, -0.4, 'after', 'b', 0, 8); b.forEach((y, i) => { const z = y + d + e[i]; if (m) g.seg(2, y, 9, z, 'c'); dot(g, 2, y, 'a', 6); dot(g, 9, z, 'b', 6); }); return m ? R`Linked pairs: every person changes by about $${n(d)}$, so test $\mu_{\text{diff}}$ with a <b>paired</b> $t$-test` : 'As two separate groups, the large differences between people hide the change';
  }, 'The dots are the same both times. Drawing the links shows how <b>consistent</b> the change is. A paired test uses that. A two-sample test throws it away.', 'Show the data as pairs.', (s) => s.m === 1),

  'test-mean': V(bare(-4.6, 5.4, -0.06, 0.46), [S('x', 50, 60, 52, 1, 'sample mean'), S('s', 5, 20, 10, 5, 'sample SD')], (g, { x, s }) => {
    const t = (x - 50) / (s / 5), p = tTail(t, 24), f = (u) => tpdf(u, 24), T = min(t, 5.2); g.area(f, T, 5.4, 'f b flat').fn(f).seg(-4.5, 0, 5.3, 0, 'm').seg(T, 0, T, f(T) + 0.08, 'b').txt(T, f(T) + 0.08, `t = ${n(t)}`, 'b', 0, -7); range(-4, 4, 2).forEach((u) => g.txt(u, 0, u, 'tk', 0, 16)); return R`$t = \frac{${x} - 50}{${s}/\sqrt{25}} = ${n(t)}$, $p$-value $${pv(p)}$`;
  }, 'Testing $H_0: \\mu = 50$ against $\\mu > 50$ with $n = 25$. A bigger gap raises $t$. Noisier data <b>lower</b> it. The test weighs one against the other.', 'Make $t = 2.5$.', (s) => (s.x - 50) / (s.s / 5) === 2.5),

  'diff-mean-dist': V(bare(-2.6, 9.6, -1.4, 6.6), [S('a', 1, 6, 2, 1, 'SD of mean 1'), S('b', 1, 6, 3, 1, 'SD of mean 2')], (g, { a, b }) => {
    const h = sqrt(a * a + b * b); g.poly([[0, 0], [a, 0], [a, b]], 'f m').seg(0, 0, a, 0, 'a thick').seg(a, 0, a, b, 'b thick').seg(0, 0, a, b, 'c thick').right(a, 0, -1, 1, 0.35).txt(a / 2, 0, a, 'a', 0, 20).txt(a, b / 2, b, 'b', 10, 4, 'start').txt(a / 2, b / 2, n(h), 'c', -12, -8, 'end'); return R`$\sqrt{${a}^2 + ${b}^2} = \sqrt{${a * a + b * b}} ${Number.isInteger(h) ? '=' : '\\approx'} ${n(h)}$, not $${a} + ${b} = ${a + b}$`;
  }, 'Standard deviations of independent samples combine like the legs of a <b>right triangle</b>. The result is longer than either leg but shorter than their sum.', 'Make the combined standard deviation exactly $5$.', (s) => s.a * s.a + s.b * s.b === 25),

  'ci-diff-mean': V(bare(-11, 19, -2.2, 8), [S('D', -4, 10, 4, 1, 'x̄₁ − x̄₂'), S('k', 10, 100, 20, 10, 'n in each group')], (g, { D, k }) => {
    const m = tStar(95, 2 * k - 2) * 10 * sqrt(2 / k), out = abs(D) > m; g.numline(-8, 16, 0, 4).seg(0, 0, 0, 6.6, 'm dash').txt(0, 6.6, 'no difference', 'm', 0, -6); interval(g, D - m, D + m, 3.4, out ? 'c' : 'a'); return R`$${D} \pm ${n(m)}$ gives $(${n(D - m)},\ ${n(D + m)})$${out ? ', which excludes $0$' : ''}`;
  }, 'Both groups have a standard deviation of $10$. With small groups the interval is wide, and even a real difference can be hidden inside it.', 'Keep the difference at $4$ and find samples large enough to exclude $0$.', (s) => s.D === 4 && 4 > tStar(95, 2 * s.k - 2) * 10 * sqrt(2 / s.k)),

  'ci-diff-mean-claim': V(bare(-7, 17, -2.2, 8), [S('c', 0, 12, 6, 1, 'center'), S('m', 1, 5, 4, 1, 'margin')], (g, { c, m }) => {
    g.rect(5, 0, 11.6, 6.4, 'f c flat').numline(-6, 16, 0, 2).seg(5, 0, 5, 6.4, 'c dash').txt(5, 6.4, 'more than 5', 'c', 6, -6, 'start').seg(0, 0, 0, 6.4, 'm dash').txt(0, 6.4, '0', 'm', 0, -6); interval(g, c - m, c + m, 3.2, 'a'); return R`$(${c - m},\ ${c + m})$: a difference is ${c - m > 0 ? 'supported' : 'not shown'}; "more than $5$" is ${c - m > 5 ? '<b>supported</b>' : 'not supported'}`;
  }, 'Two different questions. To show <b>some</b> difference, stay clear of $0$. To show a difference of <b>more than $5$</b>, stay clear of $5$.', 'Support the claim that the difference is more than $5$.', (s) => s.c - s.m > 5),

  'test-diff-mean-setup': V(bare(-0.4, 13, -1.6, 9), [S('a', 5, 50, 15, 5, 'n₁'), S('b', 5, 50, 40, 5, 'n₂'), S('s', 0, 1, 1, 1, 'sample 1 skewed')], (g, { a, b, s }) => {
    const sh = [[0.4, 0.8, 1, 0.8, 0.4, 0.15], [1, 0.6, 0.35, 0.2, 0.1, 0.12]]; [[a, sh[s], 'a'], [b, sh[0], 'b']].forEach(([k, f, c], q) => { f.forEach((v, i) => g.rect(q * 6.6 + i, 0, 0.92, v * (2 + k * 0.1), `f ${c}`)); g.txt(q * 6.6 + 3, 0, `n = ${k}`, c, 0, 20).txt(q * 6.6 + 3, 8.2, k >= 30 ? 'large enough' : q === 0 && s ? 'small and skewed' : 'no strong skew', c); }); g.seg(0, 0, 12.6, 0, 'm');
    return a >= 30 || !s ? 'Both samples pass, so the normality condition is <b>met</b>' : 'Sample 1 is small <b>and</b> skewed, so the condition is <b>not met</b>';
  }, 'Each sample is judged <b>on its own</b>. A skewed sample is fine once it has at least $30$ values. A small one needs a graph without strong skew or outliers.', 'Keep sample $1$ skewed and still meet the condition.', (s) => s.s === 1 && s.a >= 30),

  'test-diff-mean': V(bare(28, 82, -0.012, 0.115), [S('d', 0, 12, 3, 1, 'gap in means'), S('s', 4, 14, 12, 2, 'SD in each group')], (g, { d, s }) => {
    const t = d / (s * sqrt(2 / 30)), p = 2 * tTail(t, 58), f1 = (x) => pdf(x, 50, s), f2 = (x) => pdf(x, 50 + d, s); g.area(f1, 28, 82, 'f a flat').area(f2, 28, 82, 'f b flat').fn(f1).fn(f2, 'b').seg(28.5, 0, 81.5, 0, 'm').seg(50, 0, 50, f1(50), 'a dash').seg(50 + d, 0, 50 + d, f2(50 + d), 'b dash'); range(30, 80, 10).forEach((x) => g.txt(x, 0, x, 'tk', 0, 16)); return R`$n = 30$ each: $t = \frac{${d}}{${n(s * sqrt(2 / 30))}} \approx ${n(t)}$, $p$-value $${pv(p)}$`;
  }, 'The same gap looks convincing when the groups are tight and meaningless when they are spread out. The $t$ statistic is <b>signal divided by noise</b>.', 'Keep the gap at $3$ and get a $p$-value below $0.05$.', (s) => s.d === 3 && 2 * tTail(3 / (s.s * sqrt(2 / 30)), 58) < 0.05),

  scatterplots: V(bare(-0.6, 10.6, -0.8, 7.6), [S('d', -1, 1, 1, 1, 'direction'), S('e', 0, 3, 2, 1, 'scatter')], (g, { d, e }) => {
    g.seg(0, 0, 10.4, 0, 'm').seg(0, 0, 0, 7.4, 'm').txt(10.2, 0, 'x', 'm', 0, 16).txt(0, 7.2, 'y', 'm', -8, 4); noise(18, 26).forEach((z, i) => { const x = 0.7 + i * 0.36; dot(g, x, min(7.2, max(0.2, 3.7 + d * 0.55 * (x - 5.2) + z * (d ? [0.1, 0.35, 0.8, 1.4][e] : 1.2 + e * 0.1))), 'a', 5); }); return d ? `${['Very strong', 'Strong', 'Moderate', 'Weak'][e]}, <b>${d > 0 ? 'positive' : 'negative'}</b>, linear` : 'No clear association: $y$ does the same thing whatever $x$ is';
  }, '<b>Direction</b> is which way the cloud tilts. <b>Strength</b> is how closely the points follow the pattern. They are separate ideas.', 'Make a very strong negative association.', (s) => s.d === -1 && s.e === 0),

  correlation: V(bare(-3.6, 3.6, -3.1, 3.1), [S('r', -1, 1, 0.3, 0.1, 'r')], (g, { r }) => {
    g.seg(-3.5, 0, 3.5, 0, 'm dash').seg(0, -3, 0, 3, 'm dash'); CLOUD[0].forEach((x, i) => { const y = r * x + sqrt(max(0, 1 - r * r)) * CLOUD[1][i]; dot(g, x, y, x * y >= 0 ? 'a' : 'b', 5); }); return R`$r = ${n(r)}$ ${abs(r) > 0.95 ? (abs(r) > 0.999 ? '(a perfect line)' : '') : ''}and $r^2 = ${n(r * r)}$. Blue points push $r$ up, orange ones pull it down`;
  }, 'Axes cross at the two means. Points in the blue corners have $z_x z_y > 0$, and points in the orange corners have $z_x z_y < 0$. $r$ is their <b>average product</b>.', 'Show a strong negative correlation, $r = -0.8$.', (s) => abs(s.r + 0.8) < 1e-9),

  regression: V([-1.2, 16, -12, 128], [S('x', 0, 15, 12, 1, 'hours studied')], (g, { x }) => {
    g.rect(1, 0, 7, 128, 'f a flat'); noise(8, 16).forEach((z, i) => dot(g, 1 + i * 0.466, 42 + 5 * (1 + i * 0.466) + z * 4, 'm', 4)); g.seg(0, 42, 8, 82, 'a').seg(8, 82, 15.5, 119.5, 'a dash').seg(x, 0, x, 42 + 5 * x, 'b dash').pt(x, 42 + 5 * x, 'b').txt(4.5, 120, 'data', 'a'); const ok = x >= 1 && x <= 8; return R`$\hat{y} = 42 + 5(${x}) = ${42 + 5 * x}$ ${ok ? 'points: inside the data' : `points: <b>extrapolation</b>${42 + 5 * x > 100 ? ', and impossible on a $100$-point test' : ''}`}`;
  }, 'The line only knows about the shaded range. Past it, the formula still gives a number, but there is <b>no evidence</b> behind that number.', 'Predict the score for $6$ hours.', (s) => s.x === 6),

  residuals: V(bare(-0.8, 10.8, -4.6, 9.6), [S('i', 1, 9, 3, 1, 'point'), S('c', 0, 3, 0, 1, 'bend the data')], (g, { i, c }) => {
    const xs = range(1, 9), e = [0.5, -0.7, 0.8, -0.3, -0.8, 0.6, -0.4, 0.9, -0.6], raw = xs.map((x, j) => 4.5 + 0.4 * (x - 5) + e[j] * (1 - c * 0.22) + c * 0.11 * ((x - 5) ** 2 - 20 / 3)), my = mean(raw), b = sum(xs.map((x, j) => (x - 5) * (raw[j] - my))) / 60, f = (x) => my + b * (x - 5), res = raw.map((y, j) => y - f(xs[j])), j = i - 1;
    g.seg(0.2, f(0.2), 10, f(10), 'a').seg(i, f(i), i, raw[j], 'b thick').seg(0, -2.4, 10.4, -2.4, 'm').txt(5, -0.5, 'residual plot', 'm', 0, 6); xs.forEach((x, k) => { dot(g, x, raw[k], k === j ? 'b' : 'a', 5); dot(g, x, -2.4 + res[k] * 0.6, k === j ? 'b' : 'm', 4.5); }); g.seg(i, -2.4, i, -2.4 + res[j] * 0.6, 'b'); return R`Residual $= ${n(raw[j])} - ${n(f(i))} \approx ${n(rd(raw[j], 2) - rd(f(i), 2))}$. ${c >= 2 ? 'The residuals curve, so a line is <b>not</b> a good model' : 'The residuals are scattered, so a line fits'}`;
  }, 'The lower plot keeps only the leftovers. If the line captured the pattern, they look <b>random</b>. A curve there means the line missed something.', 'Bend the data until the residual plot shows a clear curve.', (s) => s.c === 3),

  'least-squares': V(bare(-1.2, 8, -0.4, 5.6), [S('b', 0, 1.4, 0.2, 0.1, 'slope'), S('k', -1, 1, -0.5, 0.5, 'shift up')], (g, { b, k }) => {
    const f = (x) => 3.2 + k + b * (x - 3); let t = 0; g.seg(0, 0, 7.6, 0, 'm').seg(0, 0, 0, 5.4, 'm'); LS.forEach(([x, y]) => { const r = y - f(x), w = (abs(r) * g.ky) / g.kx; t += r * r; g.rect(x, min(y, f(x)), w, abs(r), 'f b'); }); g.seg(0, f(0), 7.4, f(7.4), 'a'); LS.forEach(([x, y]) => dot(g, x, y, 'a')); g.pt(3, 3.2, 'c'); return R`$\hat{y} = ${n(3.2 + k - 3 * b)} + ${n(b)}x$. Total area of the squares: $${n(t)}$ ${t < 1.901 ? '(<b>the smallest possible</b>)' : ''}`;
  }, 'Each square is a squared residual. The least-squares line has the <b>smallest total area</b>, and it always passes through the green point $(\\bar{x}, \\bar{y})$.', 'Make the total area as small as possible.', (s) => abs(s.b - 0.7) < 1e-9 && s.k === 0)
};
