import { initPage, animate, stagger, utils, spring, reduced, $, $$, icon, countUp, esc } from '../ui.js';
import { createDrawable, createTimeline } from '../../vendor/anime.js';
import { rich, tex } from '../math.js';
import { COURSES, TOPICS, BANK_SIZE, courseById, topicById, generate } from '../topics/index.js';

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
const f = (x) => 0.9 * Math.sin(x) + 0.18 * x + 0.9;
const df = (x) => 0.9 * Math.cos(x) + 0.18;
const F = (x) => -0.9 * Math.cos(x) + 0.09 * x * x + 0.9 * x;
const pathOf = (g, a = X0, b = X1, n = 160) => {
  let d = '';
  for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; const y = Math.max(-6, Math.min(9, g(x))); d += `${k ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`; }
  return d;
};
const st = { curve: $('#st-curve'), base: $('#st-base'), approx: $('#st-approx'), line: $('#st-line'), area: $('#st-area'), rects: $('#st-rects'), dots: $('#st-dots'), tex: $('#stage-tex'), read: $('#stage-read') };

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
function setLine(x, y, m, half = 9) {
  const a = x - half, b = x + half;
  st.line.setAttribute('x1', px(a)); st.line.setAttribute('y1', py(y + m * (a - x)));
  st.line.setAttribute('x2', px(b)); st.line.setAttribute('y2', py(y + m * (b - x)));
}
const moveDot = (c, x, y) => { c.setAttribute('cx', px(x)); c.setAttribute('cy', py(y)); };
const setTex = (src) => { st.tex.innerHTML = tex(src); };

function clearStage() {
  st.rects.innerHTML = ''; st.dots.innerHTML = '';
  ['base', 'approx', 'area'].forEach((k) => st[k].setAttribute('d', ''));
  ['x1', 'x2'].forEach((a) => st.line.setAttribute(a, 0)); ['y1', 'y2'].forEach((a) => st.line.setAttribute(a, -10));
  st.curve.setAttribute('d', pathOf(f));
}

// Taylor polynomial of sin about π. t counts terms continuously: t = 2.4
// means two full terms plus 40% of the third, so the curve morphs smoothly.
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const tterm = (u, k) => (k % 2 ? 1 : -1) * u ** (2 * k + 1) / fact(2 * k + 1);
function taylor(x, t) {
  const u = x - Math.PI, whole = Math.floor(t), frac = t - whole;
  let s = 0;
  for (let k = 0; k < whole; k++) s += tterm(u, k);
  return s + frac * tterm(u, whole);
}

const SCENES = [
  { dur: 6200, setup() { // Limits: secant → tangent
    setTex('f\'(a) = \\lim_{h\\to 0}\\dfrac{f(a+h)-f(a)}{h}');
    const a = 1.2;
    dot(a, f(a)); const q = dot(a + 3, f(a + 3), 'hollow');
    st.line.classList.add('sec');
    return { from: { h: 3.2 }, to: { h: 0.002 }, ease: 'inOutCubic', draw: ({ h }) => {
      const m = (f(a + h) - f(a)) / h;
      moveDot(q, a + h, f(a + h)); setLine(a, f(a), m);
      st.read.innerHTML = `<span>h = <b>${fx(h)}</b></span><span>slope <b>${fx(m, 3)}</b></span>`;
    } };
  } },
  { dur: 7000, setup() { // Derivatives: tangent slides and traces f'
    setTex('\\dfrac{dy}{dx}\\ \\text{is the slope of the tangent}');
    const p = dot(0.3, f(0.3));
    st.line.classList.remove('sec');
    return { from: { t: 0.3 }, to: { t: 6.6 }, ease: 'inOutSine', draw: ({ t }) => {
      moveDot(p, t, f(t)); setLine(t, f(t), df(t), 1.3);
      st.approx.setAttribute('d', pathOf(df, 0.3, t, 120));
      const m = df(t);
      st.read.innerHTML = `<span>x = <b>${fx(t)}</b></span><span class="${m >= 0 ? 'up' : 'down'}">f′(x) <b>${fx(m)}</b></span><span class="faint">dashed: f′</span>`;
    } };
  } },
  { dur: 7200, setup() { // Integrals: Riemann sums
    setTex('\\int_{0.5}^{6.2} f(x)\\,dx = \\lim_{n\\to\\infty}\\sum_{i=1}^{n} f(x_i)\\,\\Delta x');
    const a = 0.5, b = 6.2, exact = F(b) - F(a);
    let lastN = 0;
    return { from: { k: 0 }, to: { k: 5.99 }, ease: 'linear', draw: ({ k }) => {
      const n = 4 * 2 ** Math.floor(k);
      if (n === lastN) return;
      lastN = n;
      const dx = (b - a) / n; let sum = 0, html = '';
      for (let i = 0; i < n; i++) {
        const x = a + i * dx, y = f(x + dx / 2); sum += y * dx;
        html += `<rect x="${px(x)}" y="${py(y)}" width="${Math.max(0.6, px(x + dx) - px(x) - (n > 64 ? 0 : 1))}" height="${py(0) - py(y)}"/>`;
      }
      st.rects.innerHTML = html;
      if (!reduced) animate(st.rects.children, { scaleY: [0, 1], duration: 520, delay: stagger(Math.min(24, 380 / n)), ease: 'outExpo' });
      st.read.innerHTML = `<span>n = <b>${n}</b></span><span>Σ <b>${fx(sum, 3)}</b></span><span class="faint">exact ${fx(exact, 3)}</span>`;
    } };
  } },
  { dur: 7400, setup() { // Series: Taylor polynomials hug sin x
    setTex('\\sin x = \\sum_{n=0}^{\\infty} \\dfrac{(-1)^{n+1}(x-\\pi)^{2n+1}}{(2n+1)!}');
    st.curve.setAttribute('d', pathOf(Math.sin));
    return { from: { t: 1 }, to: { t: 7 }, ease: 'inOutSine', draw: ({ t }) => {
      st.approx.setAttribute('d', pathOf((x) => taylor(x, t), X0, X1, 220));
      const terms = Math.max(1, Math.round(t));
      st.read.innerHTML = `<span>degree <b>${2 * terms - 1}</b></span><span class="faint">Taylor polynomial at π</span>`;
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
  st.approx.classList.toggle('deriv', i === 1);
  const sc = SCENES[i], cfg = sc.setup();
  const state = { ...cfg.from };
  if (reduced) { cfg.draw(cfg.to); utils.set($('i', tabs[i]), { scaleX: 1 }); return; }
  if (i === 0 || i === 3) animate(createDrawable(st.curve), { draw: ['0 0', '0 1'], duration: 900, ease: 'inOutQuart' });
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
const calcTopics = TOPICS.filter((t) => t.course.id.startsWith('calc')).length;
const statIO = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  statIO.disconnect();
  [['#st-calc-topics', calcTopics], ['#st-topics', TOPICS.length], ['#st-problems', TOPICS.length * BANK_SIZE]].forEach(([sel, v], i) => setTimeout(() => countUp($(sel), v, { duration: 1400 }), i * 90));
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
ideaCard($('[data-idea="limit"]'), {
  x: [-0.6, 2.6], y: [0, 3.8], idle: [0.05, 0.49],
  init: ({ $: q, path, sx, sy }) => {
    q('.c').setAttribute('d', path((x) => x + 1));
    q('.hole').setAttribute('cx', sx(1)); q('.hole').setAttribute('cy', sy(2));
    const g = q('.guide'); g.setAttribute('x1', sx(1)); g.setAttribute('x2', sx(1)); g.setAttribute('y1', sy(0)); g.setAttribute('y2', sy(2));
  },
  draw: ({ $: q, sx, sy, read }, u) => {
    const x = u < 0.5 ? -0.5 + (u / 0.5) * 1.49 : 2.5 - ((1 - u) / 0.5) * 1.49;
    q('.pt').setAttribute('cx', sx(x)); q('.pt').setAttribute('cy', sy(x + 1));
    read.innerHTML = `x = ${fx(x, 3)}, f(x) = <b>${fx(x + 1, 3)}</b> → 2`;
  }
});
ideaCard($('[data-idea="deriv"]'), {
  x: [-2.3, 2.3], y: [-1.9, 1.9], idle: [0.08, 0.92],
  init: ({ $: q, path }) => q('.c').setAttribute('d', path((x) => x ** 3 / 3 - x)),
  draw: ({ $: q, sx, sy, read }, u) => {
    const x = -2.1 + 4.2 * u, y = x ** 3 / 3 - x, m = x * x - 1, w = 0.75;
    const t = q('.tan');
    t.setAttribute('x1', sx(x - w)); t.setAttribute('y1', sy(y - m * w)); t.setAttribute('x2', sx(x + w)); t.setAttribute('y2', sy(y + m * w));
    t.classList.toggle('neg', m < 0);
    q('.pt').setAttribute('cx', sx(x)); q('.pt').setAttribute('cy', sy(y));
    read.innerHTML = `slope = <b>${fx(m)}</b>`;
  }
});
ideaCard($('[data-idea="integral"]'), {
  x: [0, 4.2], y: [0, 2.4], idle: [0.06, 0.97],
  init: ({ $: q, path }) => q('.c').setAttribute('d', path((x) => 1 + 0.5 * Math.sin(2 * x) + 0.15 * x)),
  draw: ({ $: q, sx, sy, path, read }, u) => {
    const g = (x) => 1 + 0.5 * Math.sin(2 * x) + 0.15 * x, G = (x) => x - 0.25 * Math.cos(2 * x) + 0.075 * x * x;
    const b = 0.05 + 4.1 * u;
    q('.fill').setAttribute('d', `${path(g, 0, b, 60)}L${sx(b)} ${sy(0)}L${sx(0)} ${sy(0)}Z`);
    const e = q('.edge'); e.setAttribute('x1', sx(b)); e.setAttribute('x2', sx(b)); e.setAttribute('y1', sy(0)); e.setAttribute('y2', sy(g(b)));
    read.innerHTML = `area to x = ${fx(b, 1)}: <b>${fx(G(b) - G(0))}</b>`;
  }
});
ideaCard($('[data-idea="series"]'), {
  x: [0, 1], y: [0, 1.15], idle: [0, 1],
  init: ({ $: q, sy }) => { const l = q('.one'); l.setAttribute('x1', 10); l.setAttribute('x2', IW - 10); l.setAttribute('y1', sy(1)); l.setAttribute('y2', sy(1)); },
  draw: ({ $: q, sy, read }, u) => {
    const n = 1 + Math.round(u * 11), bw = (IW - 40) / 12;
    let html = '';
    for (let k = 1; k <= n; k++) { const s = 1 - 2 ** -k; html += `<rect x="${20 + (k - 1) * bw}" y="${sy(s)}" width="${bw - 4}" height="${sy(0) - sy(s)}" rx="3"/>`; }
    q('.bars').innerHTML = html;
    read.innerHTML = `½ + ¼ + … (${n} terms) = <b>${fx(1 - 2 ** -n, 4)}</b>`;
  }
});

// ── AP unit map ──────────────────────────────────────────────────────────
$('#ap-grid').innerHTML = ['precalc', 'calcab', 'calcbc'].map((id) => {
  const c = courseById(id);
  return `<div class="ap-col" style="--c:${c.color}">
    <div class="ap-head" data-reveal><span class="course-swatch" style="background:${c.color}"></span><h3>${esc(c.name)}</h3><span class="faint">${c.units.length} units · ${c.units.reduce((s, u) => s + u.topics.length, 0)} topics</span></div>
    <ol class="ap-units"><span class="ap-rail"><i></i></span>
      ${c.units.map((u, i) => `<li class="ap-unit" data-reveal>
        <span class="ap-n">${String(i + 1).padStart(2, '0')}</span>
        <div><h4>${esc(u.title)}</h4><div class="ap-topics">${u.topics.map((t) => `<a class="chip chip-outline" href="/practice?topic=${t.id}">${esc(t.title)}</a>`).join('')}</div></div>
      </li>`).join('')}
    </ol>
    <a class="btn btn-sm ap-go" href="/learn?course=${id}">Open ${esc(c.short)} ${icon('arrow')}</a>
  </div>`;
}).join('');
const rails = $$('.ap-rail i');
function railProgress() {
  rails.forEach((r) => {
    const box = r.parentElement.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.65 - box.top) / box.height));
    r.style.transform = `scaleY(${p})`;
  });
}

// ── Live solver: real calculus problems, solved step by step ─────────────
const DEMO = ['calcab.chain-rule', 'calcab.limits', 'calcab.definite', 'calcbc.lhopital', 'calcab.implicit', 'calcbc.parts', 'calcab.u-sub', 'calcbc.geo-series', 'calcab.tangent', 'calcbc.maclaurin', 'calcab.extrema'].filter(topicById);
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

// ── Bento hover animations ───────────────────────────────────────────────
$('#fc-tex').innerHTML = tex('\\int x^2\\,dx');
$('#mini-cal').innerHTML = Array.from({ length: 21 }, (_, i) => `<i class="${[2, 4, 8, 9, 13, 16].includes(i) ? 'on' : ''}${i === 9 ? ' today' : ''}"></i>`).join('');
$$('.tool').forEach((card) => {
  const draws = $$('.draw', card).map((p) => createDrawable(p)[0]);
  if (draws.length && !reduced) utils.set(draws, { draw: '0 1' });
  card.addEventListener('mouseenter', () => {
    if (reduced) return;
    if (draws.length) animate(draws, { draw: ['0 0', '0 1'], duration: 1100, delay: stagger(120), ease: 'inOutQuart' });
    if (card.classList.contains('t-learn')) animate($$('.node', card), { scale: [0.6, 1], duration: 700, delay: stagger(90), ease: spring({ stiffness: 260, damping: 12 }) });
    if (card.classList.contains('t-board')) animate($('.flag', card), { opacity: [0, 1], scale: [1.3, 1], duration: 500, delay: 1000, ease: 'outBack' });
    if (card.classList.contains('t-tests')) {
      const o = { t: 720 };
      animate($('.ring', card), { strokeDashoffset: [239, 0], duration: 1400, ease: 'inOutQuad' });
      animate(o, { t: 0, duration: 1400, ease: 'inOutQuad', onUpdate: () => { $('.ring-text', card).textContent = `${Math.floor(o.t / 60)}:${String(Math.floor(o.t % 60)).padStart(2, '0')}`; } });
    }
    if (card.classList.contains('t-cards')) animate($('.fc1', card), { rotateY: [0, 180, 360], duration: 1200, ease: 'inOutQuart' });
    if (card.classList.contains('t-import')) {
      animate($('.scan', card), { top: ['10px', '110px', '10px'], duration: 1600, ease: 'inOutSine' });
      animate($$('.doc-out b', card), { x: [-10, 0], opacity: [0, 1], delay: stagger(120, { start: 700 }), duration: 500, ease: 'outExpo' });
    }
    if (card.classList.contains('t-practice')) animate($$('.bubble, .mini-cards span', card), { y: [10, 0], opacity: [0, 1], delay: stagger(110), duration: 500, ease: 'outExpo' });
    if (card.classList.contains('t-ann')) animate($$('.mini-cal i', card), { scale: [0.4, 1], opacity: [0, 1], delay: stagger(22, { grid: [7, 3], from: 9 }), duration: 500, ease: 'outBack' });
  });
});

// ── Course list ──────────────────────────────────────────────────────────
$('#course-list').innerHTML = COURSES.map((c, i) => `
  <a class="course-row${c.id.startsWith('calc') ? ' is-calc' : ''}" href="/learn?course=${c.id}">
    <span class="course-num">${String(i + 1).padStart(2, '0')}</span>
    <h3><span class="course-swatch" style="background:${c.color}"></span>${c.name}${c.id.startsWith('calc') || c.id === 'precalc' ? '<span class="chip chip-accent">AP</span>' : ''}</h3>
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
const finArea = (b) => { let s = 0; for (let x = 0; x < b; x += 5) s += (FH - fg(x)) * 5; return s / 1000; };
function finale() {
  const box = $('#finale').getBoundingClientRect();
  const p = reduced ? 1 : Math.max(0, Math.min(1, (innerHeight - box.top) / box.height));
  const b = Math.max(5, Math.round((p * FW) / 5) * 5);
  $('#fin-area').setAttribute('d', `${finPath(0, b)}L${b} ${FH}L0 ${FH}Z`);
  const e = $('#fin-edge'); e.setAttribute('x1', b); e.setAttribute('x2', b); e.setAttribute('y1', fg(b)); e.setAttribute('y2', FH);
  $('#fin-read').textContent = p >= 1 ? `∫ total accumulated: ${finArea(FW).toFixed(1)}` : `∫₀ˣ f(t) dt = ${finArea(b).toFixed(1)}`;
}

let ticking = false;
const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; railProgress(); finale(); }); };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();
