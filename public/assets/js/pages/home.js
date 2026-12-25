import { initPage, animate, stagger, utils, spring, reduced, $, $$, icon, countUp, esc } from '../ui.js';
import { createDrawable, createTimeline } from '../../vendor/anime.js';
import { rich, tex } from '../math.js';
import { COURSES, TOPICS, BANK_SIZE, topicById, generate } from '../topics/index.js';

initPage('', { footer: true });
const SVGNS = 'http://www.w3.org/2000/svg';
const fx = (v, d = 2) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(d);

// ── Hero headline: split into characters and rise in ────────────────────
function splitChars(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((word) => {
          if (!word) return;
          if (/^\s+$/.test(word)) { frag.append(word); return; }
          const w = document.createElement('span');
          w.style.display = 'inline-block';
          w.style.whiteSpace = 'nowrap';
          [...word].forEach((ch) => { const s = document.createElement('span'); s.className = 'char'; s.textContent = ch; w.append(s); });
          frag.append(w);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
  };
  walk(el);
  return $$('.char', el);
}
const chars = splitChars($('#hero-title'));
if (!reduced) animate(chars, { y: ['0.6em', '0em'], opacity: [0, 1], rotate: [6, 0], duration: 900, delay: stagger(22, { start: 120 }), ease: 'outExpo' });

// Run a callback only while an element is on screen.
function whenVisible(el, on, off) {
  new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off && off()), { threshold: 0.15 }).observe(el);
}

// ── Hero stage: four animated scenes ─────────────────────────────────────
const W = 520, H = 300, X0 = -0.3, X1 = 7, Y0 = -1.25, Y1 = 3.05;
const px = (x) => ((x - X0) / (X1 - X0)) * W;
const py = (y) => H - ((y - Y0) / (Y1 - Y0)) * H;
const pathOf = (g, a = X0, b = X1, n = 160) => {
  let d = '';
  for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; const y = Math.max(-6, Math.min(9, g(x))); d += `${k ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`; }
  return d;
};
const st = { curve: $('#st-curve'), base: $('#st-base'), approx: $('#st-approx'), line: $('#st-line'), area: $('#st-area'), dots: $('#st-dots'), tex: $('#stage-tex'), read: $('#stage-read') };

(() => {
  let g = '';
  for (let x = 0; x <= 7; x++) g += `<line x1="${px(x)}" x2="${px(x)}" y1="0" y2="${H}" class="${x === 0 ? 'axis' : ''}"/>`;
  for (let y = -1; y <= 3; y++) g += `<line y1="${py(y)}" y2="${py(y)}" x1="0" x2="${W}" class="${y === 0 ? 'axis' : ''}"/>`;
  $('#st-grid').innerHTML = g;
})();

function dot(x, y, cls = '') {
  const c = document.createElementNS(SVGNS, 'circle');
  c.setAttribute('r', 5.5); c.setAttribute('cx', px(x)); c.setAttribute('cy', py(y)); c.setAttribute('class', `st-dot ${cls}`);
  st.dots.append(c);
  return c;
}
const moveDot = (c, x, y) => { c.setAttribute('cx', px(x)); c.setAttribute('cy', py(y)); };
const setTex = (src) => { st.tex.innerHTML = tex(src); };

function clearStage() {
  st.dots.innerHTML = '';
  ['curve', 'base', 'approx', 'area'].forEach((k) => st[k].setAttribute('d', ''));
  ['x1', 'x2'].forEach((a) => st.line.setAttribute(a, 0)); ['y1', 'y2'].forEach((a) => st.line.setAttribute(a, -10));
}
const poly = (pts, close = '') => `M${pts.map(([x, y]) => `${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('L')}${close}`;

// One scene per core course.
const SCENES = [
  { dur: 6200, setup() { // Algebra 1: slope as rise over run
    setTex('y = mx + b,\\quad m = \\dfrac{\\text{rise}}{\\text{run}}');
    const b = 1, x1 = 1, x2 = 3;
    dot(0, b, 'hollow'); const p = dot(x1, b), q = dot(x2, b);
    return { from: { m: -0.6 }, to: { m: 0.6 }, ease: 'inOutSine', draw: ({ m }) => {
      const y = (x) => m * x + b;
      st.curve.setAttribute('d', pathOf(y, X0, X1, 1));
      st.base.setAttribute('d', poly([[x1, y(x1)], [x2, y(x1)], [x2, y(x2)]]));
      moveDot(p, x1, y(x1)); moveDot(q, x2, y(x2));
      st.read.innerHTML = `<span>rise <b>${fx(m * (x2 - x1))}</b>, run <b>${x2 - x1}</b></span><span class="${m >= 0 ? 'up' : 'down'}">slope <b>${fx(m)}</b></span>`;
    } };
  } },
  { dur: 6200, setup() { // Geometry: the Pythagorean theorem
    setTex('a^2 + b^2 = c^2');
    const x0 = 0.8, y0 = 0, b = 2;
    const p = dot(x0 + 1, y0); dot(x0, y0 + b);
    return { from: { a: 1 }, to: { a: 5 }, ease: 'inOutSine', draw: ({ a }) => {
      const tri = [[x0, y0], [x0 + a, y0], [x0, y0 + b]], s = 0.2;
      st.area.setAttribute('d', poly(tri, 'Z')); st.curve.setAttribute('d', poly(tri, 'Z'));
      st.base.setAttribute('d', poly([[x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s]]));
      moveDot(p, x0 + a, y0);
      st.read.innerHTML = `<span>a = <b>${fx(a)}</b>, b = <b>${fx(b)}</b></span><span>c = <b>${fx(Math.hypot(a, b))}</b></span>`;
    } };
  } },
  { dur: 7000, setup() { // Algebra 2: a parabola's vertex and zeros
    setTex('y = \\tfrac12(x - h)^2 + k');
    const v = dot(2, 1), r1 = dot(2, 0, 'hollow'), r2 = dot(2, 0, 'hollow');
    return { from: { t: 0 }, to: { t: 1 }, ease: 'inOutSine', draw: ({ t }) => {
      const h = 2 + 2.6 * t, k = 1 - 2 * t, w = k <= 0 ? Math.sqrt(-2 * k) : null;
      st.curve.setAttribute('d', pathOf((x) => 0.5 * (x - h) ** 2 + k));
      moveDot(v, h, k);
      [[r1, -1], [r2, 1]].forEach(([c, s]) => { c.style.opacity = w === null ? 0 : 1; if (w !== null) moveDot(c, h + s * w, 0); });
      st.read.innerHTML = `<span>vertex <b>(${fx(h)}, ${fx(k)})</b></span><span>${w === null ? 'no real zeros' : `zeros <b>${fx(h - w)}</b>, <b>${fx(h + w)}</b>`}</span>`;
    } };
  } },
  { dur: 7400, setup() { // Precalculus: the unit circle unrolls into a sine wave
    setTex('y = \\sin\\theta');
    const cx = 1.1, cy = 1, wx = 2.5, k = 0.68;
    const p = dot(cx + 1, cy), q = dot(wx, cy);
    const ring = poly(Array.from({ length: 73 }, (_, i) => [cx + Math.cos(i * Math.PI / 36), cy + Math.sin(i * Math.PI / 36)]), 'Z');
    return { from: { t: 0 }, to: { t: 2 * Math.PI }, ease: 'linear', draw: ({ t }) => {
      const x = cx + Math.cos(t), y = cy + Math.sin(t), X = wx + k * t;
      st.base.setAttribute('d', ring + poly([[cx, cy], [x, y]]));
      st.approx.setAttribute('d', pathOf((u) => cy + Math.sin((u - wx) / k), wx, X, 120));
      st.line.setAttribute('x1', px(x)); st.line.setAttribute('x2', px(X)); st.line.setAttribute('y1', py(y)); st.line.setAttribute('y2', py(y));
      moveDot(p, x, y); moveDot(q, X, y);
      st.read.innerHTML = `<span>θ = <b>${Math.round(t * 180 / Math.PI)}°</b></span><span>sin θ = <b>${fx(Math.sin(t))}</b></span>`;
    } };
  } }
];

const stage = { anim: null, bar: null, timer: null, running: false, token: 0, started: false };
const tabs = $$('#stage-tabs button');
function playScene(i) {
  const token = ++stage.token;
  stage.anim?.pause(); stage.bar?.pause(); clearTimeout(stage.timer);
  tabs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); utils.set($('i', b), { scaleX: 0 }); });
  clearStage();
  const sc = SCENES[i], cfg = sc.setup();
  const state = { ...cfg.from };
  if (reduced) { cfg.draw(cfg.to); utils.set($('i', tabs[i]), { scaleX: 1 }); return; }
  animate([st.tex, st.read], { opacity: [0, 1], y: [6, 0], duration: 500, ease: 'outExpo' });
  cfg.draw(state);
  stage.bar = animate($('i', tabs[i]), { scaleX: [0, 1], duration: sc.dur + 1700, ease: 'linear' });
  stage.anim = animate(state, {
    ...cfg.to, duration: sc.dur, delay: 500, ease: cfg.ease, onUpdate: () => cfg.draw(state),
    onComplete: () => {
      if (token !== stage.token) return;
      stage.timer = setTimeout(() => stage.running && token === stage.token && playScene((i + 1) % SCENES.length), 1200);
    }
  });
}
tabs.forEach((b, k) => b.addEventListener('click', () => { stage.running = true; stage.started = true; playScene(k); }));
whenVisible($('#stage'), () => {
  stage.running = true;
  if (!stage.started) { stage.started = true; playScene(0); } else { stage.anim?.play(); stage.bar?.play(); }
}, () => { stage.running = false; stage.anim?.pause(); stage.bar?.pause(); clearTimeout(stage.timer); });

// ── Stats count-up (computed from the real course data) ─────────────────
const statIO = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  statIO.disconnect();
  [['#st-courses', COURSES.length], ['#st-topics', TOPICS.length], ['#st-problems', TOPICS.length * BANK_SIZE]].forEach(([sel, v], i) => setTimeout(() => countUp($(sel), v, { duration: 1400 }), i * 90));
}), { threshold: 0.4 });
statIO.observe($('.stats'));

// ── Idea cards: cursor-driven mini graphs with an idle loop ──────────────
const IW = 240, IH = 150;
function ideaCard(card, cfg) {
  const svg = $('svg', card), read = $('[data-read]', card);
  const sx = (x) => 14 + ((x - cfg.x[0]) / (cfg.x[1] - cfg.x[0])) * (IW - 28);
  const sy = (y) => IH - 14 - ((y - cfg.y[0]) / (cfg.y[1] - cfg.y[0])) * (IH - 28);
  const path = (g, a = cfg.x[0], b = cfg.x[1], n = 90) => { let d = ''; for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; d += `${k ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(g(x)).toFixed(1)}`; } return d; };
  const ax = $('.ax', svg);
  const yAxis = cfg.y[0] < 0 && cfg.y[1] > 0 ? sy(0) : IH - 14;
  ax.innerHTML = `<line x1="0" x2="${IW}" y1="${yAxis}" y2="${yAxis}"/>${cfg.x[0] < 0 && cfg.x[1] > 0 ? `<line y1="0" y2="${IH}" x1="${sx(0)}" x2="${sx(0)}"/>` : ''}`;
  const ctx = { read, sx, sy, path, $: (s) => $(s, svg) };
  cfg.init?.(ctx);
  const state = { u: cfg.idle[0] };
  const draw = () => cfg.draw(ctx, state.u);
  draw();
  let idle = null, hovering = false;
  const startIdle = () => {
    if (reduced || hovering) return;
    idle?.pause();
    idle = animate(state, { u: [cfg.idle[0], cfg.idle[1]], duration: 2800, ease: 'inOutSine', loop: true, alternate: true, onUpdate: draw });
  };
  whenVisible(card, startIdle, () => idle?.pause());
  card.addEventListener('pointermove', (e) => {
    hovering = true; idle?.pause();
    const r = svg.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    animate(state, { u, duration: 380, ease: 'outExpo', onUpdate: draw });
  });
  card.addEventListener('pointerleave', () => { hovering = false; setTimeout(startIdle, 500); });
}
ideaCard($('[data-idea="systems"]'), {
  x: [0, 6], y: [0, 4], idle: [0.05, 0.95],
  init: ({ $: q, path }) => q('.c').setAttribute('d', path((x) => 3.5 - 0.5 * x, 0, 6, 1)),
  draw: ({ $: q, sx, sy, read }, u) => {
    // y = mx + 0.5 meets y = 3.5 - 0.5x at x = 3 / (m + 0.5)
    const m = 0.1 + 1.4 * u, x = 3 / (m + 0.5), y = m * x + 0.5, end = Math.min(6, 3.5 / m);
    const t = q('.tan');
    t.setAttribute('x1', sx(0)); t.setAttribute('y1', sy(0.5)); t.setAttribute('x2', sx(end)); t.setAttribute('y2', sy(m * end + 0.5));
    q('.pt').setAttribute('cx', sx(x)); q('.pt').setAttribute('cy', sy(y));
    read.innerHTML = `solution <b>(${fx(x)}, ${fx(y)})</b>`;
  }
});
ideaCard($('[data-idea="triangle"]'), {
  x: [0, 10], y: [0, 5.75], idle: [0.12, 0.88], // equal scales, so the angles look right
  draw: ({ $: q, sx, sy, read }, u) => {
    const L = 1, R = 9, x = 10 * u, y = 4.6;
    const d = `M${sx(L)} ${sy(0)}L${sx(R)} ${sy(0)}L${sx(x)} ${sy(y)}Z`;
    q('.fill').setAttribute('d', d); q('.c').setAttribute('d', d);
    q('.pt').setAttribute('cx', sx(x)); q('.pt').setAttribute('cy', sy(y));
    const deg = (r) => Math.round(r * 180 / Math.PI), A = deg(Math.atan2(y, x - L)), B = deg(Math.atan2(y, R - x));
    read.innerHTML = `${A}° + ${B}° + ${180 - A - B}° = <b>180°</b>`;
  }
});
ideaCard($('[data-idea="growth"]'), {
  x: [0, 4], y: [0, 16], idle: [0.05, 0.95],
  init: ({ $: q, path }) => q('.c').setAttribute('d', path((x) => 2 ** x)),
  draw: ({ $: q, sx, sy, read }, u) => {
    const x = 4 * u, y = 2 ** x, g = q('.guide');
    g.setAttribute('x1', sx(x)); g.setAttribute('x2', sx(x)); g.setAttribute('y1', sy(0)); g.setAttribute('y2', sy(y));
    q('.pt').setAttribute('cx', sx(x)); q('.pt').setAttribute('cy', sy(y));
    read.innerHTML = `2<sup>${fx(x, 1)}</sup> = <b>${fx(y, 1)}</b>`;
  }
});
ideaCard($('[data-idea="waves"]'), {
  x: [0, 360], y: [-1.3, 1.3], idle: [0, 1],
  draw: ({ $: q, path, read }, u) => {
    const b = 1 + 3 * u;
    q('.c').setAttribute('d', path((x) => Math.sin(b * x * Math.PI / 180), 0, 360, 140));
    read.innerHTML = `y = sin(${fx(b, 1)}x), period <b>${Math.round(360 / b)}°</b>`;
  }
});

// ── Unit map ──────────────────────────────────────────────────────────
$('#unit-grid').innerHTML = COURSES.map((c) => {
  return `<div class="unit-col" style="--c:${c.color}">
    <div class="unit-head" data-reveal><span class="course-swatch" style="background:${c.color}"></span><h3>${esc(c.name)}</h3><span class="faint">${c.units.length} units · ${c.units.reduce((s, u) => s + u.topics.length, 0)} topics</span></div>
    <ol class="unit-list"><span class="unit-rail"><i></i></span>
      ${c.units.map((u, i) => `<li class="unit-item" data-reveal>
        <span class="unit-n">${String(i + 1).padStart(2, '0')}</span>
        <div><h4>${esc(u.title)}</h4><div class="unit-topics">${u.topics.map((t) => `<a class="chip chip-outline" href="/practice?topic=${t.id}">${esc(t.title)}</a>`).join('')}</div></div>
      </li>`).join('')}
    </ol>
    <a class="btn btn-sm unit-go" href="/learn?course=${c.id}">Open ${esc(c.short)} ${icon('arrow')}</a>
  </div>`;
}).join('');
const rails = $$('.unit-rail i');
function railProgress() {
  rails.forEach((r) => {
    const box = r.parentElement.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.65 - box.top) / box.height));
    r.style.transform = `scaleY(${p})`;
  });
}

// ── Live solver: real course problems, solved step by step ─────────────
const DEMO = ['alg1.multi-step', 'geo.pythagorean', 'alg2.log-eq', 'precalc.trig-eq', 'alg1.systems', 'geo.circle-eq', 'alg2.radical-eq', 'precalc.law-sines-cosines', 'alg1.solve-quad', 'geo.similar', 'alg2.complex', 'calcab.power-rule', 'calcbc.geo-series'].filter(topicById);
let demoIndex = 0, solverOn = false, solverBusy = false, solverTimer = null;
function runSolver() {
  if (!solverOn) { solverBusy = false; return; }
  solverBusy = true;
  const topic = topicById(DEMO[demoIndex++ % DEMO.length]);
  const p = generate(topic, (Math.random() * 1e6) | 0, 2);
  const qEl = $('#solver-q'), list = $('#solver-steps'), ans = $('#solver-answer');
  $('#solver-topic').textContent = `${topic.course.short} · ${topic.title}`;
  $('#solver-swatch').style.background = topic.course.color;
  qEl.innerHTML = rich(p.q, { trusted: true });
  list.innerHTML = p.steps.slice(0, 4).map((s, i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><span>${rich(s, { trusted: true })}</span></li>`).join('');
  ans.innerHTML = `${icon('check')}<span>${rich(`$${p.a}$`, { trusted: true })}</span>`;
  utils.set(ans, { opacity: 0 });
  if (reduced) { utils.set([...list.children, ans], { opacity: 1 }); solverTimer = setTimeout(runSolver, 6000); return; }
  animate(qEl, { opacity: [0, 1], y: [8, 0], duration: 500, ease: 'outExpo' });
  const tl = createTimeline({ defaults: { ease: 'outExpo' } });
  tl.add($$('.solver-dots i'), { background: ['var(--line-2)', 'var(--ink)', 'var(--line-2)'], duration: 600, delay: stagger(120) }, 200)
    .add(list.children, { opacity: [0, 1], x: [-10, 0], duration: 600, delay: stagger(650) }, 700)
    .add(ans, { opacity: [0, 1], scale: [0.96, 1], duration: 600, ease: spring({ stiffness: 220, damping: 16 }) }, '+=250');
  tl.then(() => { solverTimer = setTimeout(() => {
    animate([qEl, list, ans], { opacity: 0, duration: 300, ease: 'inQuad', onComplete: () => { utils.set(list, { opacity: 1 }); runSolver(); } });
  }, 2600); });
}
whenVisible($('.solver'), () => { solverOn = true; if (!solverBusy) runSolver(); }, () => { solverOn = false; });

// ── Tool tiles ───────────────────────────────────────────────────────────
// Each tile has one timeline that ends on the tile's resting picture. It plays
// when the tile scrolls into view and again on hover, never cutting itself off.
$('#fc-tex').innerHTML = tex('a^2 + b^2 = c^2');
const bouncy = spring({ stiffness: 260, damping: 14 });
const TILES = {
  't-learn': (tl, q, draws) => tl
    .add(draws, { draw: ['0 0', '0 1'], duration: 1100, ease: 'inOutQuad' }, 150)
    .add(q('.node'), { scale: [0, 1], ease: bouncy, delay: stagger(380) }, 0),
  't-practice': (tl, q) => tl
    .add(q('.bubble.me'), { y: [12, 0], opacity: [0, 1], duration: 500 }, 0)
    .add(q('.bubble.ai'), { y: [12, 0], opacity: [0, 1], duration: 500 }, 550)
    .add(q('.mini-cards span'), { y: [12, 0], opacity: [0, 1], duration: 500, delay: stagger(110) }, 950),
  't-board': (tl, q, draws) => tl
    .add(draws, { draw: ['0 0', '0 1'], duration: 220, delay: stagger(95), ease: 'inOutQuad' }, 0)
    .add(q('.flag'), { opacity: [0, 1], scale: [1.35, 1], duration: 500, ease: 'outBack' }, '+=150'),
  't-calc': (tl, q, draws) => tl
    .add(draws, { draw: ['0 0', '0 1'], duration: 1200, delay: stagger(350), ease: 'inOutQuad' }, 0),
  't-tests': (tl, q) => {
    // 16 minutes on the clock, resting with 12:00 (three quarters) left.
    const clock = { t: 960 }, text = q('.ring-text')[0];
    tl.add(q('.ring'), { strokeDashoffset: [0, 60], duration: 1600, ease: 'inOutQuad' }, 0)
      .add(clock, { t: [960, 720], duration: 1600, ease: 'inOutQuad', onUpdate: () => {
        const s = Math.round(clock.t);
        text.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      } }, 0);
  },
  't-cards': (tl, q) => tl
    .add(q('.fc1'), { rotateY: [0, 180], duration: 750, ease: 'inOutQuad' }, 150)
    .add(q('.fc1'), { rotateY: [180, 360], duration: 750, ease: 'inOutQuad' }, 1650),
  't-import': (tl, q) => tl
    .add(q('.scan'), { y: [0, 96], duration: 850, ease: 'inOutSine' }, 0)
    .add(q('.scan'), { y: [96, 0], duration: 850, ease: 'inOutSine' }, 850)
    .add(q('.doc-arrow'), { x: [-8, 0], opacity: [0, 1], duration: 400 }, 850)
    .add(q('.doc-out b'), { x: [-12, 0], opacity: [0, 1], duration: 500, delay: stagger(130) }, 1050)
};
if (!reduced) $$('.tool').forEach((card) => {
  const build = TILES[Object.keys(TILES).find((c) => card.classList.contains(c))];
  if (!build) return;
  const q = (sel) => $$(sel, card);
  let playing = false;
  const tl = createTimeline({ autoplay: false, defaults: { ease: 'outExpo' }, onComplete: () => { playing = false; } });
  build(tl, q, q('.draw').map((p) => createDrawable(p)[0]));
  const play = () => { if (!playing) { playing = true; tl.restart(); } };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); }, { threshold: 0.4 }).observe(card);
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(); });
});

// ── Course list ──────────────────────────────────────────────────────────
$('#course-list').innerHTML = COURSES.map((c, i) => `
  <a class="course-row" href="/learn?course=${c.id}">
    <span class="course-num">${String(i + 1).padStart(2, '0')}</span>
    <h3><span class="course-swatch" style="background:${c.color}"></span>${c.name}${c.id.startsWith('calc') ? '<span class="chip chip-accent">AP</span>' : ''}</h3>
    <div class="course-units"><b>${c.units.length} units · ${c.units.reduce((s, u) => s + u.topics.length, 0)} topics.</b> ${esc(c.blurb || '')}</div>
    <span class="course-go">${icon('arrow')}</span>
  </a>`).join('');
const rows = $$('.course-row');
const io = new IntersectionObserver((es) => {
  const vis = es.filter((e) => e.isIntersecting).map((e) => e.target);
  vis.forEach((v) => io.unobserve(v));
  if (vis.length) animate(vis, { opacity: [0, 1], y: [18, 0], delay: stagger(70), duration: 800, ease: 'outExpo' });
}, { rootMargin: '0px 0px -8% 0px' });
rows.forEach((r) => (reduced ? (r.style.opacity = 1) : io.observe(r)));

// ── Finale: area under the curve fills as you scroll ─────────────────────
const FW = 1000, FH = 260;
const fg = (x) => 180 - 40 * Math.sin(x / 140) - 18 * Math.sin(x / 47 + 1) - x * 0.03;
const finPath = (a, b) => { let d = ''; for (let x = a; x <= b; x += 5) d += `${x === a ? 'M' : 'L'}${x} ${fg(x).toFixed(1)}`; return d; };
$('#fin-curve').setAttribute('d', finPath(0, FW));
function finale() {
  const box = $('#finale').getBoundingClientRect();
  const p = reduced ? 1 : Math.max(0, Math.min(1, (innerHeight - box.top) / box.height));
  const b = Math.max(5, Math.round((p * FW) / 5) * 5);
  $('#fin-area').setAttribute('d', `${finPath(0, b)}L${b} ${FH}L0 ${FH}Z`);
  const e = $('#fin-edge'); e.setAttribute('x1', b); e.setAttribute('x2', b); e.setAttribute('y1', fg(b)); e.setAttribute('y2', FH);
  $('#fin-read').textContent = `x = ${(b / 100).toFixed(1)}, f(x) = ${((FH - fg(b)) / 100).toFixed(2)}`;
}

let ticking = false;
const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; railProgress(); finale(); }); };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();
