import { initPage, animate, stagger, utils, spring, reduced, $, $$, h, icon, esc, store, modal, segmented, setBar, countUp, sound, shake, fmtTime, toast } from '../ui.js';
import { rich } from '../math.js';
import { COURSES, courseById, generate, fresh } from '../topics/index.js';
import { answerWidget, qHtml, answerHtml, stepsHtml, revealSteps, typeable, INPUT_TIPS } from '../problem.js';
import { visualFor, mountVisual } from '../visuals/index.js';

initPage('learn');

const params = new URLSearchParams(location.search);
let course = courseById(params.get('course')) || courseById(store.get('learn:course')) || courseById('alg1');

// ── Hearts: 5 max, one regenerates every 20 minutes ──────────────────────
const MAX_HEARTS = 5, REGEN_MS = 20 * 60 * 1000;
function hearts() {
  const s = store.get('hearts', { n: MAX_HEARTS, ts: Date.now() });
  if (s.n < MAX_HEARTS) {
    const gained = Math.floor((Date.now() - s.ts) / REGEN_MS);
    if (gained > 0) { s.n = Math.min(MAX_HEARTS, s.n + gained); s.ts += gained * REGEN_MS; store.set('hearts', s); }
  } else s.ts = Date.now();
  return s;
}
function setHearts(n) { const s = hearts(); if (s.n >= MAX_HEARTS && n < MAX_HEARTS) s.ts = Date.now(); s.n = Math.max(0, Math.min(MAX_HEARTS, n)); store.set('hearts', s); }

// ── Progress model ───────────────────────────────────────────────────────
const prog = () => store.get(`learn:${course.id}`, { done: {} });
const saveProg = (p) => store.set(`learn:${course.id}`, p);
function nodesOf(c) {
  const list = [];
  c.units.forEach((u, ui) => {
    u.topics.forEach((t) => [1, 2, 3].forEach((level) => list.push({ key: `${t.id}:${level}`, type: 'lesson', unit: ui, topic: t, level })));
    list.push({ key: `cp:${ui}`, type: 'checkpoint', unit: ui, topics: u.topics });
  });
  return list;
}
const isDone = (key) => !!prog().done[key];

// ── Path rendering ───────────────────────────────────────────────────────
const ZIG = [50, 34, 22, 34, 50, 66, 78, 66];
function renderPath() {
  store.set('learn:course', course.id);
  $('#course-title').textContent = course.name;
  document.documentElement.style.setProperty('--course', course.color);
  const nodes = nodesOf(course);
  const firstOpen = nodes.findIndex((n) => !isDone(n.key));
  const path = $('#path');
  path.innerHTML = course.units.map((u, ui) => {
    const unitNodes = nodes.map((n, i) => ({ ...n, i })).filter((n) => n.unit === ui);
    const unitLocked = unitNodes[0].i > firstOpen && firstOpen !== -1;
    return `
      <section class="unit${unitLocked ? ' locked' : ''}" data-unit="${ui}">
        <div class="unit-head" data-reveal>
          <div><p class="eyebrow">Unit ${ui + 1}</p><h2>${esc(u.title)}</h2></div>
          <div class="row">
            ${unitLocked ? `<button class="btn btn-sm" data-jump="${ui}">${icon('bolt')}Jump here</button>` : ''}
            <button class="btn btn-sm" data-guide="${ui}">${icon('book')}Guidebook</button>
          </div>
        </div>
        <div class="nodes">
          <svg class="path-svg"><path d=""/></svg>
          ${unitNodes.map((n, k) => {
            const state = isDone(n.key) ? 'done' : n.i === firstOpen ? 'open' : 'locked';
            const x = ZIG[k % ZIG.length];
            const ic = n.type === 'checkpoint' ? 'trophy' : state === 'done' ? 'check' : state === 'locked' ? 'lock' : n.level === 1 ? 'star' : n.level === 2 ? 'bolt' : 'flame';
            const label = n.type === 'checkpoint' ? 'Unit checkpoint' : (n.level === 1 ? n.topic.title : '');
            return `<div class="node-row">
              <button class="node ${state}${n.type === 'checkpoint' ? ' checkpoint' : ''}" style="left:${x}%" data-i="${n.i}" aria-label="${esc(n.type === 'checkpoint' ? `Unit ${ui + 1} checkpoint` : `${n.topic.title}, level ${n.level}`)}">
                ${state === 'open' ? '<span class="node-ring"></span><span class="start-tag">START</span>' : ''}
                ${icon(ic)}
                ${n.type === 'lesson' ? `<span class="lvl">${n.level}</span>` : ''}
              </button>
              ${label ? `<span class="node-label" style="${x > 50 ? `right:calc(${100 - x}% + 50px)` : `left:calc(${x}% + 50px)`}">${esc(label)}</span>` : ''}
            </div>`;
          }).join('')}
        </div>
      </section>`;
  }).join('');
  requestAnimationFrame(drawConnectors);
  animate($$('.node', path), { scale: [0.6, 1], opacity: [0, 1], delay: stagger(18), ease: spring({ stiffness: 240, damping: 15 }) });
  $$('.unit-head', path).forEach((el) => { el.style.opacity = 1; });
  const ring = $('.node-ring', path);
  if (ring && !reduced) animate(ring, { scale: [1, 1.18], opacity: [0.5, 0], duration: 1600, loop: true, ease: 'outQuad' });
  const tag = $('.start-tag', path);
  if (tag && !reduced) animate(tag, { y: [0, -5, 0], duration: 1600, loop: true, ease: 'inOutSine' });
  renderSide(nodes);
}
function drawConnectors() {
  $$('.nodes').forEach((wrap) => {
    const box = wrap.getBoundingClientRect();
    const pts = $$('.node', wrap).map((n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    let d = '';
    pts.forEach(([x, y], i) => {
      if (!i) { d = `M${x} ${y}`; return; }
      const [px, py] = pts[i - 1];
      const my = (py + y) / 2;
      d += ` C ${px} ${my}, ${x} ${my}, ${x} ${y}`;
    });
    $('path', wrap).setAttribute('d', d);
  });
}
window.addEventListener('resize', drawConnectors);

function renderSide(nodes) {
  const hs = hearts();
  $('#s-hearts').textContent = hs.n;
  $('#s-lessons').textContent = nodes.filter((n) => n.type !== 'checkpoint' && isDone(n.key)).length;
  $('#s-units').textContent = course.units.filter((_, ui) => nodes.filter((n) => n.unit === ui).every((n) => isDone(n.key))).length;
  $('#heart-tip').textContent = hs.n < MAX_HEARTS ? `Next heart in ${fmtTime((REGEN_MS - (Date.now() - hs.ts)) / 1000)}.` : 'Hearts are full.';
  const done = nodes.filter((n) => isDone(n.key)).length;
  $('#prog-text').textContent = `${Math.round((done / nodes.length) * 100)}%`;
  setBar($('#prog-bar'), done / nodes.length);
  $('#side-units').innerHTML = course.units.map((u, ui) => {
    const un = nodes.filter((n) => n.unit === ui);
    const d = un.filter((n) => isDone(n.key)).length;
    return `<button class="side-unit" data-scroll="${ui}"><span class="course-swatch" style="background:${d === un.length ? course.color : 'var(--line-2)'}"></span>${esc(u.title)}<span class="mini">${d}/${un.length}</span></button>`;
  }).join('');
}

// Course switcher
$('#course-seg').innerHTML = COURSES.map((c) => `<button data-value="${c.id}" class="${c.id === course.id ? 'on' : ''}">${c.short}</button>`).join('');
segmented($('#course-seg'), (id) => {
  course = courseById(id);
  history.replaceState(null, '', `?course=${id}`);
  animate('#path', { opacity: [1, 0], y: [0, 10], duration: 160, ease: 'inQuad', onComplete: () => { renderPath(); animate('#path', { opacity: [0, 1], y: [10, 0], duration: 500, ease: 'outExpo' }); } });
});

// Path interactions
$('#path').addEventListener('click', (e) => {
  const g = e.target.closest('[data-guide]');
  if (g) return openGuide(+g.dataset.guide);
  const j = e.target.closest('[data-jump]');
  if (j) return confirmJump(+j.dataset.jump);
  const n = e.target.closest('.node');
  if (n) return openNode(+n.dataset.i, n);
});
$('#side-units').addEventListener('click', (e) => {
  const b = e.target.closest('[data-scroll]');
  if (b) $(`.unit[data-unit="${b.dataset.scroll}"]`).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
});

function closePop() { const p = $('.node-pop'); if (p) p.remove(); }
document.addEventListener('click', (e) => { if (!e.target.closest('.node-pop, .node')) closePop(); });
function openNode(i, el) {
  closePop();
  const nodes = nodesOf(course);
  const n = nodes[i];
  const firstOpen = nodes.findIndex((x) => !isDone(x.key));
  const state = isDone(n.key) ? 'done' : i === firstOpen ? 'open' : 'locked';
  const title = n.type === 'checkpoint' ? `Unit ${n.unit + 1} checkpoint` : n.topic.title;
  const sub = n.type === 'checkpoint' ? '12 questions across the whole unit.' : `Level ${n.level} of 3 · ${['Learn the idea', 'Build fluency', 'Harder problems'][n.level - 1]}`;
  const hs = hearts();
  let action;
  if (state === 'locked') action = `<p>Finish the lessons before this to unlock it.</p><button class="btn btn-block" data-act="jump">${icon('bolt')}Take a jump test</button>`;
  else if (hs.n === 0) action = `<p>You're out of hearts. Next one in ${fmtTime((REGEN_MS - (Date.now() - hs.ts)) / 1000)}.</p><button class="btn btn-primary btn-block" data-act="review">Earn hearts with a review</button>`;
  else action = `<button class="btn btn-primary btn-block" data-act="start">${state === 'done' ? 'Practice again' : 'Start'}</button>`;
  const pop = h(`<div class="node-pop"><h4>${esc(title)}</h4><p>${sub}</p>${action}</div>`);
  const wrap = el.closest('.nodes');
  wrap.style.position = 'relative';
  wrap.append(pop);
  const rowTop = el.parentElement.offsetTop + el.offsetTop + el.offsetHeight + 14;
  const left = Math.min(Math.max(el.offsetLeft + el.offsetWidth / 2 - 140, 0), wrap.offsetWidth - 280);
  pop.style.top = `${rowTop}px`;
  pop.style.left = `${left}px`;
  animate(pop, { opacity: [0, 1], y: [-8, 0], scale: [0.97, 1], duration: 350, ease: 'outExpo' });
  pop.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (!a) return;
    closePop();
    if (a === 'start') startLesson(n.type === 'checkpoint' ? { kind: 'checkpoint', node: n } : { kind: 'lesson', node: n, again: state === 'done' });
    if (a === 'jump') confirmJump(n.unit, i);
    if (a === 'review') startLesson({ kind: 'review' });
  });
}

function openGuide(ui) {
  const u = course.units[ui];
  modal({
    title: `Unit ${ui + 1}: ${u.title}`, width: 640,
    body: u.topics.map((t) => {
      const ex = generate(t, 1, 1);
      return `<div class="guide-topic"><h4>${esc(t.title)}</h4><div data-viz="${t.id}"></div><div class="rich">${rich(t.summary, { trusted: true })}</div>
        ${tipHtml(t)}
        <div class="example"><p class="eyebrow">Example</p><div class="q-text rich">${qHtml(ex)}</div>${stepsHtml(ex)}</div></div>`;
    }).join(''),
    onMount: (el) => $$('[data-viz]', el).forEach((slot) => addVisual(slot, slot.dataset.viz, { compact: true }))
  });
}

async function confirmJump(ui, targetIndex) {
  const ok = await modal({
    title: `Jump to Unit ${ui + 1}?`, width: 440,
    body: `<p class="muted">Pass a 10-question test on everything before Unit ${ui + 1} to skip ahead. You can miss up to 3. Hearts aren't used.</p>`,
    actions: [{ label: 'Cancel', value: false, cls: 'btn-ghost' }, { label: 'Start jump test', value: true, cls: 'btn-primary' }]
  });
  if (ok) startLesson({ kind: 'jump', unit: ui, targetIndex });
}

// ── Lesson player ────────────────────────────────────────────────────────
const L = { el: $('#lesson'), body: $('#l-body'), foot: $('#l-foot'), check: $('#l-check'), skip: $('#l-skip'), bar: $('#l-bar'), hearts: $('#l-hearts') };
$('#l-close').innerHTML = icon('x');
let S = null; // current session

function buildQueue(opts) {
  const q = [];
  const pick = (t, d) => ({ topic: t, p: fresh(t, d) });
  if (opts.kind === 'lesson') {
    const t = opts.node.topic, lv = opts.node.level;
    const diffs = lv === 1 ? [1, 1, 1, 1, 2, 1, 2, 2] : lv === 2 ? [1, 2, 2, 1, 2, 2, 3, 2] : [2, 3, 2, 3, 3, 2, 3, 3];
    diffs.forEach((d) => q.push(pick(t, d)));
  } else if (opts.kind === 'checkpoint') {
    const ts = opts.node.topics;
    for (let k = 0; k < 12; k++) q.push(pick(ts[k % ts.length], k < 4 ? 2 : k < 9 ? 2 + (k % 2) : 3));
  } else if (opts.kind === 'jump') {
    const ts = course.units.slice(0, opts.unit).flatMap((u) => u.topics);
    for (let k = 0; k < 10; k++) q.push(pick(ts[Math.floor((k / 10) * ts.length + Math.random() * (ts.length / 10))] || ts[ts.length - 1], k < 5 ? 2 : 3));
  } else { // review: completed topics, or the first unit
    const done = Object.keys(prog().done).map((k) => k.split(':')[0]).filter((k) => !k.startsWith('cp'));
    const pool = course.units.flatMap((u) => u.topics).filter((t) => done.includes(t.id));
    const ts = pool.length ? pool : course.units[0].topics;
    for (let k = 0; k < 6; k++) q.push(pick(ts[Math.floor(Math.random() * ts.length)], 1 + (k % 2)));
  }
  // Mix answer modes: type when the answer is typeable, roughly 40% of the time.
  q.forEach((item, k) => { item.mode = typeable(item.p) && (k % 5 === 1 || k % 5 === 3) ? 'input' : 'mcq'; });
  return q;
}

function startLesson(opts) {
  const usesHearts = opts.kind === 'lesson' || opts.kind === 'checkpoint';
  if (usesHearts && hearts().n === 0) { toast('Out of hearts. Try a review to earn them back.', 'bad'); return; }
  S = { ...opts, queue: buildQueue(opts), total: 0, correct: 0, mistakes: 0, combo: 0, best: 0, start: Date.now(), lives: opts.kind === 'jump' ? 3 : null, usesHearts, answered: false };
  S.total = S.queue.length;
  L.el.hidden = false;
  document.body.style.overflow = 'hidden';
  animate(L.el, { opacity: [0, 1], duration: 300, ease: 'outQuad' });
  updateHead();
  setBar(L.bar, 0);
  if (opts.kind === 'lesson') teach(opts.node.topic, opts.node.level === 1 && !opts.again);
  else nextQuestion();
}

function updateHead() {
  const n = S.lives != null ? S.lives : S.usesHearts ? hearts().n : '∞';
  L.hearts.innerHTML = `${icon('heart')}<span>${n}</span>`;
}

const tipHtml = (t) => (t.tip ? `<div class="pitfall"><p class="eyebrow">Common mistake</p><div class="rich">${rich(t.tip, { trusted: true })}</div></div>` : '');

function addVisual(slot, topicId, opts) {
  const v = visualFor(topicId);
  if (v) mountVisual(slot, v, opts);
}

// A topic opens with its picture. New topics then get the rule next to the
// same picture, and worked examples that open one step at a time.
function teach(topic, isNew) {
  const pages = isNew ? [seePage, rulePage, examplePage] : [seePage];
  let i = 0;
  const show = () => {
    L.body.innerHTML = `<div class="lesson-inner"><div class="card concept">
      <div class="concept-top"><p class="eyebrow">${isNew ? ['See it', 'Say it', 'Do it together'][i] : 'Picture it first'} · ${esc(topic.course.short)}</p>${isNew ? `<span class="page-dots" aria-label="Part ${i + 1} of 3">${pages.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>
      <h2>${esc(topic.title)}</h2><div id="l-page"></div></div></div>`;
    pages[i]($('#l-page'), topic);
    enterBody();
    setFoot('neutral');
    const last = i === pages.length - 1;
    L.check.disabled = false;
    L.check.textContent = last ? 'Start practice' : 'Continue';
    L.skip.hidden = isNew && i === 0;
    L.skip.textContent = isNew ? 'Back' : 'Skip';
    S.onSkip = isNew ? () => { i--; show(); } : () => nextQuestion();
    S.onPrimary = last ? () => nextQuestion() : () => { i++; show(); };
  };
  show();
}
function seePage(el, topic) { addVisual(el, topic.id, { title: topic.title }); }
function rulePage(el, topic) {
  el.innerHTML = `<div class="summary rich">${rich(topic.summary, { trusted: true })}</div><div class="rule-viz"></div>${tipHtml(topic)}`;
  addVisual($('.rule-viz', el), topic.id, { title: topic.title, compact: true });
}
function examplePage(el, topic) {
  [generate(topic, 3, 1), generate(topic, 5, 2)].forEach((ex, i) => {
    const box = h(`<div class="example"><p class="eyebrow">Worked example ${i + 1} · ${i ? 'a step up' : 'warm-up'}</p><div class="q-text rich">${qHtml(ex)}</div>${stepsHtml(ex)}<button type="button" class="btn btn-sm next-step"></button></div>`);
    const steps = $$('.step', box), btn = $('.next-step', box);
    let shown = 0;
    const label = () => { btn.textContent = shown ? `Next step (${shown} of ${steps.length})` : 'Think first, then show step 1'; };
    steps.forEach((s) => { s.hidden = true; });
    label();
    btn.addEventListener('click', () => {
      const s = steps[shown++];
      s.hidden = false;
      if (!reduced) animate(s, { opacity: [0, 1], y: [8, 0], duration: 380, ease: 'outExpo' });
      if (shown === steps.length) btn.remove(); else label();
    });
    el.append(box);
  });
}
// The topic's picture under a question, on request or after a mistake.
function showPicture(topic, scroll = true) {
  const slot = $('#l-pic');
  if (!slot || slot.childElementCount) return;
  addVisual(slot, topic.id, { title: topic.title, compact: true });
  if (scroll) slot.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
}

function enterBody() {
  L.body.scrollTop = 0;
  if (!reduced) animate(L.body.firstElementChild, { opacity: [0, 1], x: [36, 0], duration: 520, ease: 'outExpo' });
}

function setFoot(state, html = '') {
  L.foot.classList.remove('good', 'bad');
  if (state !== 'neutral') L.foot.classList.add(state);
  const inner = $('.lesson-foot-inner', L.foot);
  $('.feedback', inner)?.remove();
  if (html) {
    const fb = h(html);
    inner.prepend(fb);
    if (!reduced) animate(fb, { opacity: [0, 1], y: [14, 0], duration: 420, ease: 'outExpo' });
  }
  L.check.className = `btn btn-lg ${state === 'good' ? 'btn-good' : state === 'bad' ? 'btn-bad' : 'btn-primary'}`;
}

function nextQuestion() {
  if (!S.queue.length) return finish(true);
  const item = S.queue[0];
  S.answered = false;
  S.onSkip = null;
  const p = item.p;
  const w = answerWidget(p, { mode: item.mode, onChange: (has) => { L.check.disabled = !has; }, onSubmit: () => primary() });
  S.widget = w;
  L.body.innerHTML = `<div class="lesson-inner">
      <div class="lesson-kicker"><span class="chip"><span class="course-swatch" style="background:${item.topic.course.color}"></span>${esc(item.topic.title)}</span>${item.retry ? '<span class="chip chip-warn">Try again</span>' : ''}${S.combo >= 3 ? `<span class="combo">${S.combo} IN A ROW</span>` : ''}${S.usesHearts && S.kind === 'lesson' ? `<button type="button" class="btn btn-sm btn-ghost see-link" id="l-see">${icon('eye')}See the picture</button>` : ''}</div>
      <div class="lesson-q rich">${qHtml(p)}</div>
      <div id="l-answer"></div>
      ${w.kind === 'input' ? `<p class="tip" style="margin-top:6px">${INPUT_TIPS}</p>` : ''}
      <div class="why-panel" id="l-why"></div>
      <div class="why-panel" id="l-pic"></div>
    </div>`;
  $('#l-answer').append(w.el);
  $('#l-see')?.addEventListener('click', (e) => { e.currentTarget.remove(); showPicture(item.topic); });
  enterBody();
  if (!reduced && w.kind === 'mcq') animate($$('.choice', w.el), { opacity: [0, 1], y: [10, 0], delay: stagger(50, { start: 120 }), duration: 450, ease: 'outExpo' });
  setTimeout(() => w.focus(), 60);
  setFoot('neutral');
  L.skip.hidden = false;
  L.skip.textContent = w.kind === 'input' ? "I don't know" : 'Skip';
  L.check.textContent = 'Check';
  L.check.disabled = true;
  S.onPrimary = () => grade(false);
}

function grade(skipped) {
  if (S.answered) return;
  S.answered = true;
  const item = S.queue.shift();
  const p = item.p;
  const res = skipped ? { correct: false } : S.widget.grade();
  S.widget.lock(res.correct);
  L.skip.hidden = true;
  if (res.correct) {
    S.correct++; S.combo++; S.best = Math.max(S.best, S.combo);
    sound('good');
    const praise = ['Nice!', 'Correct!', 'Great work!', 'Exactly.', 'You got it!'][Math.floor(Math.random() * 5)];
    setFoot('good', `<div class="feedback"><span class="fb-icon">${icon('check')}</span><div><h3>${S.combo >= 3 ? `${S.combo} in a row!` : praise}</h3><div class="fb-detail rich">${p.d === 3 ? 'That was a hard one.' : ''}</div></div></div>`);
  } else {
    S.mistakes++; S.combo = 0;
    sound('bad');
    if (S.lives != null) S.lives--;
    else if (S.usesHearts) setHearts(hearts().n - 1);
    updateHead();
    shake(L.hearts);
    // Missed questions return at the end as a fresh problem of the same kind.
    if (S.kind !== 'jump') { S.queue.push({ ...item, p: fresh(item.topic, item.p.d), retry: true }); S.total++; }
    setFoot('bad', `<div class="feedback"><span class="fb-icon">${icon('x')}</span><div><h3>${skipped ? 'Here\'s the answer' : 'Not quite'}</h3><div class="fb-detail">Correct answer: <span class="rich">${answerHtml(p)}</span></div><button class="why-link" id="why-btn">Show me why</button></div></div>`);
    $('#why-btn').addEventListener('click', () => {
      const panel = $('#l-why');
      panel.innerHTML = `<div class="card card-pad"><p class="eyebrow" style="margin-bottom:8px">Solution</p>${stepsHtml(p)}</div>`;
      revealSteps(panel);
      $('#l-see')?.remove();
      showPicture(item.topic, false);
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      $('#why-btn').remove();
    });
  }
  setBar(L.bar, S.correct / S.total);
  if (!reduced) animate($('i', L.bar), { scaleY: [1.5, 1], duration: 400, ease: 'outQuad' });
  L.check.textContent = 'Continue';
  L.check.disabled = false;
  S.onPrimary = () => {
    if (S.lives != null && S.lives < 0) return finish(false);
    if (S.usesHearts && hearts().n === 0) return finish(false);
    nextQuestion();
  };
}

function primary() { if (!L.check.disabled && S?.onPrimary) S.onPrimary(); }
L.check.addEventListener('click', primary);
L.skip.addEventListener('click', () => (S?.onSkip ? S.onSkip() : grade(true)));
$('#l-close').addEventListener('click', async () => {
  if (S?.finished) return closeLesson();
  const quit = await modal({ title: 'Quit this lesson?', width: 400, body: '<p class="muted">Your progress in this lesson will be lost.</p>', actions: [{ label: 'Keep going', value: false, cls: 'btn-primary' }, { label: 'Quit', value: true, cls: 'btn-ghost' }] });
  if (quit) closeLesson();
});
document.addEventListener('keydown', (e) => {
  if (L.el.hidden || $('.modal-wrap') || (e.key === 'Enter' && e.target.closest?.('.viz, .next-step, .see-link'))) return;
  if (e.key === 'Enter' && !(e.target.matches('input') && S.onPrimary && !S.answered && S.widget?.kind === 'input')) { e.preventDefault(); primary(); }
  if (/^[1-6]$/.test(e.key) && S?.widget?.kind === 'mcq' && !S.answered && !e.target.matches('input')) S.widget.select(+e.key - 1);
});

function finish(passed) {
  S.finished = true;
  const secs = (Date.now() - S.start) / 1000;
  const acc = Math.round((S.correct / Math.max(1, S.correct + S.mistakes)) * 100);
  let title, sub;
  const p = prog();
  if (passed) {
    if (S.kind === 'lesson') { p.done[S.node.key] = true; title = S.mistakes === 0 ? 'Flawless.' : 'Lesson complete!'; sub = `${S.node.topic.title} · Level ${S.node.level}`; }
    if (S.kind === 'checkpoint') { p.done[S.node.key] = true; title = 'Unit complete!'; sub = `${course.units[S.node.unit].title} mastered`; }
    if (S.kind === 'jump') {
      nodesOf(course).forEach((n) => { if (n.unit < S.unit) p.done[n.key] = true; });
      title = 'Jumped ahead!'; sub = `Unit ${S.unit + 1} is unlocked`;
    }
    if (S.kind === 'review') { setHearts(MAX_HEARTS); title = 'Hearts refilled!'; sub = 'Review complete'; }
    saveProg(p);
    sound('done');
  } else {
    title = S.kind === 'jump' ? 'Not this time' : 'Out of hearts';
    sub = S.kind === 'jump' ? 'You missed more than 3. Keep working through the path.' : 'Do a quick review to refill your hearts, or wait for them to regenerate.';
  }
  L.skip.hidden = true;
  setFoot('neutral');
  L.body.innerHTML = `<div class="lesson-inner done-screen">
      <div class="burst"><div class="medal" style="${passed ? '' : 'background:var(--ink-3)'}">${icon(passed ? (S.kind === 'checkpoint' ? 'trophy' : 'star') : 'heart')}</div></div>
      <h2>${esc(title)}</h2><p class="muted">${esc(sub)}</p>
      <div class="done-stats">
        <div class="done-stat" style="border-color:var(--warn)"><div class="lbl" style="background:var(--warn)">Correct</div><div class="val" data-v="${S.correct}">0</div></div>
        <div class="done-stat" style="border-color:var(--good)"><div class="lbl" style="background:var(--good)">Accuracy</div><div class="val" data-v="${acc}" data-s="%">0</div></div>
        <div class="done-stat" style="border-color:var(--accent)"><div class="lbl" style="background:var(--accent)">Time</div><div class="val">${fmtTime(secs)}</div></div>
      </div>
    </div>`;
  enterBody();
  $$('.val[data-v]', L.body).forEach((el) => countUp(el, +el.dataset.v, { format: (v) => `${Math.round(v)}${el.dataset.s || ''}` }));
  if (passed && !reduced) {
    const burst = $('.burst', L.body);
    const colors = ['var(--c-alg1)', 'var(--c-geo)', 'var(--c-alg2)', 'var(--c-precalc)', 'var(--c-calcab)', 'var(--warn)'];
    for (let k = 0; k < 26; k++) {
      const piece = h(`<span class="piece" style="background:${colors[k % colors.length]}"></span>`);
      burst.append(piece);
      const ang = (k / 26) * Math.PI * 2, dist = 90 + Math.random() * 90;
      animate(piece, { x: [0, Math.cos(ang) * dist], y: [0, Math.sin(ang) * dist * 0.7], rotate: [0, Math.random() * 540], opacity: [1, 0], scale: [1, 0.4], duration: 1100 + Math.random() * 500, ease: 'outExpo' });
    }
    animate($('.medal', L.body), { scale: [0.3, 1], rotate: [-25, 0], ease: spring({ stiffness: 180, damping: 11 }) });
  }
  L.check.textContent = passed ? 'Continue' : (S.kind === 'jump' ? 'Back to path' : 'Review for hearts');
  L.check.disabled = false;
  S.onPrimary = () => {
    if (!passed && S.kind !== 'jump') { closeLesson(false); startLesson({ kind: 'review' }); return; }
    closeLesson();
  };
}

function closeLesson(rerender = true) {
  animate(L.el, { opacity: 0, duration: 220, ease: 'inQuad', onComplete: () => { L.el.hidden = true; utils.set(L.el, { opacity: 1 }); } });
  document.body.style.overflow = '';
  S = null;
  if (rerender) { renderPath(); const open = $('.node.open'); if (open) open.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); }
}

renderPath();
setInterval(() => renderSide(nodesOf(course)), 30000);
