// Learn: an atlas of topics. Every topic is a tile showing its own picture,
// grey at first. Colour rises in quarters:
//   1/4  Explore: see it, read the rule, work two examples   key "<topic>:0"
//   2/4, 3/4, 4/4  Climb: adaptive practice, one line at a time   keys ":1" ":2" ":3"
// Finished topics come back for a quick check after 3, 7, 21 and 60 days.
import { initPage, animate, stagger, utils, reduced, $, $$, h, icon, esc, store, modal, segmented, setBar, countUp, sound, toast } from '../ui.js';
import { rich } from '../math.js';
import { COURSES, courseById, topicById, generate, fresh } from '../topics/index.js';
import { answerWidget, qHtml, answerHtml, stepsHtml, revealSteps, typeable, INPUT_TIPS } from '../problem.js';
import { visualFor, mountVisual, thumb } from '../visuals/index.js';
import { trackAnswer, trackDone, trackReview, flush } from '../track.js';

initPage('learn');

const DAY = 86_400_000, GAPS = [3, 7, 21, 60], CLIMB = 3;
const params = new URLSearchParams(location.search);
const wanted = topicById(params.get('topic') || '');
let course = wanted?.course || courseById(params.get('course')) || courseById(store.get('learn:course')) || courseById('alg1');

// ── Progress ─────────────────────────────────────────────────────────────
// { done: {key: true}, review: {topicId: {due, gap}}, at: {topicId: level} }
const prog = (c = course) => ({ done: {}, review: {}, at: {}, ...store.get(`learn:${c.id}`, {}) });
const saveProg = (p, c = course) => store.set(`learn:${c.id}`, p);
// Quarters filled, 0 to 4. Work saved by the old lesson path counts too.
const quarters = (t, p = prog(t.course)) => { for (let n = 3; n >= 0; n--) if (p.done[`${t.id}:${n}`]) return n + 1; return 0; };
const topicsIn = (c) => c.units.flatMap((u) => u.topics);
const dueTopics = (p = prog()) => topicsIn(course).filter((t) => quarters(t, p) === 4 && p.review[t.id]?.due <= Date.now()).sort((a, b) => p.review[a.id].due - p.review[b.id].due);

function mark(t, n) {
  const p = prog(t.course), key = `${t.id}:${n}`;
  if (p.done[key]) return;
  p.done[key] = true;
  trackDone(key);
  if (n === 3) schedule(p, t, GAPS[0]);
  saveProg(p, t.course);
}
function schedule(p, t, gap) {
  const due = Date.now() + gap * DAY;
  p.review[t.id] = { due, gap };
  trackReview(t.id, due, gap);
}

// ── The wall ─────────────────────────────────────────────────────────────
const frac = (q) => (q === 4 ? 'Done' : q ? `${q}/4` : 'New');
const pips = (q) => `<span class="pips" aria-hidden="true">${[1, 2, 3, 4].map((k) => `<i class="${k <= q ? 'on' : ''}"></i>`).join('')}</span>`;
const picture = (t, q) => `<span class="tile-pic" data-q="${q}">${thumb(t.id)}<span class="veil"></span></span>`;

function renderWall(anim = true) {
  store.set('learn:course', course.id);
  document.documentElement.style.setProperty('--course', course.color);
  $('#course-title').textContent = course.name;
  const p = prog(), due = new Set(dueTopics(p).map((t) => t.id));
  $('#wall').innerHTML = course.units.map((u, ui) => {
    const full = u.topics.filter((t) => quarters(t, p) === 4).length;
    return `<section class="unit" data-unit="${ui}" aria-labelledby="u${ui}">
      <header class="unit-head">
        <span class="unit-no" aria-hidden="true">${ui + 1}</span>
        <div class="unit-name"><h2 id="u${ui}">${esc(u.title)}</h2><p class="faint">${full} of ${u.topics.length} finished</p></div>
        <button class="btn btn-sm btn-ghost" data-guide="${ui}">${icon('book')}Notes</button>
        <button class="btn btn-sm" data-mix="${ui}">${icon(p.done[`cp:${ui}`] ? 'check' : 'shuffle')}Mixed set</button>
      </header>
      <div class="tiles">${u.topics.map((t) => {
        const q = quarters(t, p), d = due.has(t.id);
        return `<button class="tile" data-t="${t.id}" aria-label="${esc(t.title)}, ${q} of 4 quarters${d ? ', due for a quick check' : ''}">
          ${picture(t, q)}
          <span class="tile-text"><span class="tile-name">${esc(t.title)}</span><span class="tile-meta">${pips(q)}<span>${d ? '<b class="due">Quick check due</b>' : frac(q)}</span></span></span>
        </button>`;
      }).join('')}</div>
    </section>`;
  }).join('');
  renderNext(p);
  renderSide(p);
  if (anim && !reduced) animate($$('.tile', $('.unit')), { opacity: [0, 1], y: [14, 0], delay: stagger(28), duration: 600, ease: 'outExpo' });
}

// What to do now: a topic already started, else the first new one.
function nextTopic(p = prog()) {
  const all = topicsIn(course), last = topicById(store.get('learn:last') || '');
  if (last && last.course === course && quarters(last, p) < 4) return last;
  return all.find((t) => { const q = quarters(t, p); return q > 0 && q < 4; }) || all.find((t) => !quarters(t, p)) || null;
}
function renderNext(p) {
  const t = nextTopic(p), due = dueTopics(p), all = topicsIn(course), full = all.filter((x) => quarters(x, p) === 4).length;
  const q = t ? quarters(t, p) : 0;
  $('#next').innerHTML = `
    ${t ? `<button class="next-card" data-t="${t.id}">${picture(t, q)}<span class="next-text"><span class="eyebrow">${q ? 'Carry on' : 'Start here'}</span><span class="next-name">${esc(t.title)}</span><span class="muted">${q ? `${q} of 4 quarters filled. Keep climbing.` : 'Begin with a picture you can move.'}</span><span class="next-go">${q ? 'Continue' : 'Open'}${icon('arrow')}</span></span></button>`
      : `<div class="next-card"><span class="next-text"><span class="eyebrow">All done</span><span class="next-name">Every topic in ${esc(course.name)} is finished.</span><span class="muted">Quick checks will keep it fresh.</span></span></div>`}
    <div class="next-side">
      <div class="next-stat"><span class="big-frac"><b id="n-full">${full}</b><i></i><b>${all.length}</b></span><span class="muted">topics finished<br>in ${esc(course.name)}</span></div>
      <div class="next-stat">${due.length ? `<button class="btn btn-primary btn-block" id="review-btn">${icon('clock')}Quick check: ${Math.min(5, due.length)} question${due.length > 1 ? 's' : ''}</button>` : `<span class="muted next-note">${full ? 'No quick checks due today. Finished topics come back after 3, 7, 21 and 60 days, so you don\'t forget them.' : 'Pick any tile to begin. Nothing is locked, so follow the order or jump to what your class is doing.'}</span>`}</div>
    </div>`;
  $('#review-btn')?.addEventListener('click', () => startReview());
}
function renderSide(p) {
  $('#side-units').innerHTML = course.units.map((u, ui) => {
    const got = u.topics.reduce((s, t) => s + quarters(t, p), 0), f = got / (u.topics.length * 4);
    return `<button class="side-unit" data-scroll="${ui}"><span class="side-fill" style="--f:${Math.round(f * 100)}%"></span><span>${esc(u.title)}</span></button>`;
  }).join('');
}

$('#course-seg').innerHTML = COURSES.map((c) => `<button data-value="${c.id}" class="${c.id === course.id ? 'on' : ''}">${c.short}</button>`).join('');
const showTab = () => { const seg = $('#course-seg'), on = $('button.on', seg); seg.scrollLeft = on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2; };
requestAnimationFrame(showTab);
segmented($('#course-seg'), (id) => {
  course = courseById(id);
  history.replaceState(null, '', `?course=${id}`);
  showTab();
  scrollTo({ top: 0, behavior: 'instant' });
  renderWall();
});
$('main').addEventListener('click', (e) => {
  const hit = (sel) => e.target.closest(sel);
  if (hit('[data-guide]')) return openNotes(+hit('[data-guide]').dataset.guide);
  if (hit('[data-mix]')) return startMix(+hit('[data-mix]').dataset.mix);
  if (hit('[data-scroll]')) return $(`.unit[data-unit="${hit('[data-scroll]').dataset.scroll}"]`).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  if (hit('[data-t]')) return openTopic(topicById(hit('[data-t]').dataset.t));
});

const tipHtml = (t) => (t.tip ? `<div class="pitfall"><p class="eyebrow">Common mistake</p><div class="rich">${rich(t.tip, { trusted: true })}</div></div>` : '');
function addVisual(slot, topicId, opts) {
  const v = visualFor(topicId);
  if (v) mountVisual(slot, v, opts);
}

function openNotes(ui) {
  const u = course.units[ui];
  modal({
    title: `Notes: ${u.title}`, width: 660,
    body: u.topics.map((t) => {
      const ex = generate(t, 1, 1);
      return `<div class="guide-topic"><h4>${esc(t.title)}</h4><div data-viz="${t.id}"></div><div class="rich">${rich(t.summary, { trusted: true })}</div>
        ${tipHtml(t)}
        <div class="example"><p class="eyebrow">Example</p><div class="q-text rich">${qHtml(ex)}</div>${stepsHtml(ex)}</div></div>`;
    }).join(''),
    onMount: (el) => $$('[data-viz]', el).forEach((slot) => addVisual(slot, slot.dataset.viz, { compact: true }))
  });
}

// A new topic opens straight into its picture. A started one asks what to do.
async function openTopic(t) {
  store.set('learn:last', t.id);
  const p = prog(t.course), q = quarters(t, p);
  if (!q) return startExplore(t);
  const go = await modal({
    title: t.title, width: 520,
    body: `<div class="topic-sheet">${picture(t, q)}
      <ol class="quarter-list">${['Explore the picture and the rule', 'Climb past the first line', 'Climb past the second line', 'Reach the top'].map((s, k) => `<li class="${k < q ? 'on' : ''}">${k < q ? icon('check') : `<span>${k + 1}</span>`}${s}</li>`).join('')}</ol>
      ${q === 4 && p.review[t.id] ? `<p class="faint" style="font-size:13.5px">Next quick check: ${p.review[t.id].due <= Date.now() ? 'now' : new Date(p.review[t.id].due).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.</p>` : ''}</div>`,
    actions: [{ label: 'Look at it again', value: 'look', cls: 'btn-ghost' }, q === 4 ? { label: 'Practice', value: 'practice', cls: 'btn-primary' } : { label: q === 1 ? 'Start climbing' : 'Keep climbing', value: 'climb', cls: 'btn-primary' }]
  });
  if (go === 'look') startExplore(t);
  if (go === 'climb') startClimb(t);
  if (go === 'practice') startPractice(t);
}

// ── The player ───────────────────────────────────────────────────────────
const L = { el: $('#lesson'), body: $('#l-body'), foot: $('#l-foot'), go: $('#l-check'), sure: $('#l-sure'), skip: $('#l-skip'), bar: $('#l-bar'), tag: $('#l-tag') };
$('#l-close').innerHTML = icon('x');
let S = null, opener = null;

function open(state) {
  S = { start: Date.now(), log: [], ...state };
  if (L.el.hidden) {
    opener = document.activeElement;
    L.el.hidden = false;
    document.body.style.overflow = 'hidden';
    $('main').inert = true;
    if (!reduced) animate(L.el, { opacity: [0, 1], duration: 260, ease: 'outQuad' });
  }
  setBar(L.bar, 0);
}
function buttons({ go = 'Continue', skip = '', sure = false, disabled = false, tone = 'neutral' }) {
  L.go.textContent = sure ? 'I think so' : go;
  L.go.className = `btn btn-lg ${tone === 'good' ? 'btn-good' : tone === 'bad' ? 'btn-bad' : sure ? '' : 'btn-primary'}`;
  L.sure.hidden = !sure;
  L.go.disabled = L.sure.disabled = disabled;
  L.skip.hidden = !skip;
  L.skip.textContent = skip;
}
function foot(tone, html = '') {
  L.foot.classList.remove('good', 'bad');
  if (tone !== 'neutral') L.foot.classList.add(tone);
  const inner = $('.lesson-foot-inner', L.foot);
  $('.feedback', inner)?.remove();
  if (!html) return;
  const fb = h(html);
  inner.prepend(fb);
  if (!reduced) animate(fb, { opacity: [0, 1], y: [14, 0], duration: 420, ease: 'outExpo' });
}
function enterBody() {
  L.body.scrollTop = 0;
  if (!reduced) animate($('.lesson-inner', L.body), { opacity: [0, 1], x: [28, 0], duration: 480, ease: 'outExpo' });
}

// Explore: three pages about one topic.
function startExplore(t) {
  open({ kind: 'explore', topic: t });
  const pages = [seePage, rulePage, examplePage], names = ['See it', 'Say it', 'Work it'];
  let i = 0;
  L.tag.textContent = 'Explore';
  const show = () => {
    L.body.innerHTML = `<div class="lesson-inner"><div class="card concept">
      <div class="concept-top"><p class="eyebrow">${names[i]} · ${esc(t.course.short)}</p><span class="page-dots" aria-label="Part ${i + 1} of 3">${pages.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span></div>
      <h2>${esc(t.title)}</h2><div id="l-page"></div></div></div>`;
    pages[i]($('#l-page'), t);
    enterBody();
    foot('neutral');
    setBar(L.bar, (i + 1) / pages.length);
    const last = i === pages.length - 1;
    buttons({ go: last ? 'Start climbing' : 'Continue', skip: i ? 'Back' : '' });
    S.onSkip = () => { i--; show(); };
    S.onGo = () => {
      if (!last) { i++; show(); return; }
      mark(t, 0);
      if (quarters(t) === 4) startPractice(t); else startClimb(t);
    };
  };
  show();
}
function seePage(el, t) { addVisual(el, t.id, { title: t.title }); }
function rulePage(el, t) {
  el.innerHTML = `<div class="summary rich">${rich(t.summary, { trusted: true })}</div><div class="rule-viz"></div>${tipHtml(t)}`;
  addVisual($('.rule-viz', el), t.id, { title: t.title, compact: true });
}
function examplePage(el, t) {
  [generate(t, 3, 1), generate(t, 5, 2)].forEach((ex, i) => {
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

// Climb: the height goes up with right answers and the questions get harder
// with it. Crossing a line fills a quarter, and you can't fall below it again.
// Crossing also takes 4 right out of the last 5, so guessing doesn't get there.
function startClimb(t) {
  const p = prog(t.course), floor = Math.max(0, quarters(t, p) - 1);
  open({ kind: 'climb', topic: t, floor, from: floor, level: Math.max(floor, Math.min(floor + 0.99, p.at[t.id] || 0)), path: [], seen: new Set() });
  S.path.push({ y: S.level });
  L.tag.textContent = 'Climb';
  S.next = () => (S.level >= CLIMB ? climbDone() : ask(freshFor(t, Math.min(3, Math.floor(S.level) + 1)), t));
  S.graded = (ok, sure) => {
    const before = S.floor;
    S.level += ok ? (sure ? 0.5 : 0.34) : (sure ? -0.5 : -0.2);
    const steady = S.log.slice(-5).filter((x) => x.ok).length >= 4;
    S.level = Math.min(steady ? CLIMB : S.floor + 0.92, Math.max(S.floor, S.level));
    if (S.level > CLIMB - 0.02) S.level = CLIMB;
    S.held = ok && !steady && S.level === S.floor + 0.92;
    S.path.push({ y: S.level, ok });
    while (S.floor < Math.floor(S.level)) mark(t, ++S.floor);
    const now = prog(t.course);
    now.at[t.id] = +S.level.toFixed(2);
    saveProg(now, t.course);
    drawClimb(true);
    setBar(L.bar, S.level / CLIMB);
    return S.floor > before ? ['', 'Halfway full.', 'Three quarters full.', 'You reached the top.'][S.floor] : '';
  };
  S.next();
  setBar(L.bar, S.level / CLIMB);
}
function freshFor(t, d) {
  for (let k = 0; ; k++) { const p = fresh(t, d); if (!S.seen.has(p.q) || k > 12) { S.seen.add(p.q); return p; } }
}
function climbSvg(path) {
  const W = 640, H = 128, L0 = 8, R0 = 56, n = Math.max(10, path.length - 1), X = (i) => L0 + 6 + (i / n) * (W - L0 - R0 - 12), Y = (y) => H - 10 - (y / CLIMB) * (H - 24);
  const pts = path.map((p, i) => `${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`), end = path.length - 1;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your climb: height ${path[end].y.toFixed(1)} of ${CLIMB} after ${end} question${end === 1 ? '' : 's'}">
    ${[1, 2, 3].map((k) => `<line class="ledge${path[end].y >= k ? ' on' : ''}" x1="${L0}" x2="${W - R0}" y1="${Y(k)}" y2="${Y(k)}"/><text x="${W - R0 + 10}" y="${Y(k) + 4}" class="${path[end].y >= k ? 'on' : ''}">${['1/2', '3/4', 'Top'][k - 1]}</text>`).join('')}
    <line class="ground" x1="${L0}" x2="${W - R0}" y1="${Y(0)}" y2="${Y(0)}"/>
    ${end ? `<path class="fill" d="M${X(0).toFixed(1)} ${Y(0)}L${pts.join('L')}L${X(end).toFixed(1)} ${Y(0)}Z"/><path class="line" d="M${pts.join('L')}"/>` : ''}
    ${path.map((p, i) => (i && i !== end ? `<circle class="${p.ok ? 'ok' : 'no'}" cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3"/>` : '')).join('')}
    <circle class="you" cx="${X(end).toFixed(1)}" cy="${Y(path[end].y).toFixed(1)}" r="6.5"/></svg>`;
}
function drawClimb(moved) {
  const el = $('#l-climb');
  if (!el) return;
  el.innerHTML = climbSvg(S.path);
  if (!moved || reduced || S.path.length < 2) return;
  const c = $('.you', el), to = +c.getAttribute('cy'), was = el.dataset.y ? +el.dataset.y : to;
  el.dataset.y = to;
  animate(c, { cy: [was, to], r: [9, 6.5], duration: 520, ease: 'outExpo' });
}

// Practice on a finished topic: 6 harder questions, nothing at stake.
function startPractice(t) {
  runSet({ kind: 'practice', tag: 'Practice', topic: t, items: [2, 2, 3, 3, 2, 3].map((d) => ({ t, d })), done: () => {} });
}
// Quick check: one question for each topic that is due, up to 5.
function startReview() {
  runSet({ kind: 'review', tag: 'Quick check', items: dueTopics().slice(0, 5).map((t) => ({ t, d: 2 })), each: (t, ok) => {
    const p = prog(), was = p.review[t.id]?.gap || GAPS[0];
    schedule(p, t, ok ? GAPS[Math.min(GAPS.length - 1, GAPS.indexOf(was) + 1)] : GAPS[0]);
    saveProg(p);
  }, done: () => {} });
}
// Mixed set: 10 questions from the whole unit, shuffled together.
function startMix(ui) {
  const ts = course.units[ui].topics, items = Array.from({ length: 10 }, (_, k) => ({ t: ts[k % ts.length], d: k < 5 ? 2 : 3 }));
  for (let k = items.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [items[k], items[j]] = [items[j], items[k]]; }
  runSet({ kind: 'mix', tag: 'Mixed set', unit: ui, items, done: (right) => {
    if (right < 8) return;
    const p = prog(), key = `cp:${ui}`;
    if (!p.done[key]) { p.done[key] = true; saveProg(p); trackDone(`${course.id}:${key}`); }
    // Topics with every question right skip ahead to three quarters.
    for (const t of ts) { const own = S.log.filter((x) => x.t === t); if (own.length && own.every((x) => x.ok)) [0, 1, 2].forEach((n) => mark(t, n)); }
  } });
}
function runSet({ items, each, done, ...state }) {
  open({ ...state, seen: new Set(), total: items.length });
  L.tag.textContent = state.tag;
  let k = 0;
  S.next = () => { if (k < items.length) { const { t, d } = items[k++]; ask(freshFor(t, d), t); } else { done(S.log.filter((x) => x.ok).length); setDone(); } };
  S.graded = (ok) => { each?.(S.log.at(-1).t, ok); setBar(L.bar, k / items.length); return ''; };
  S.next();
}

// ── One question ─────────────────────────────────────────────────────────
function ask(p, t) {
  const n = S.log.length, climb = S.kind === 'climb';
  S.p = p; S.t = t; S.answered = false;
  const w = S.w = answerWidget(p, { mode: typeable(p) && n % 5 % 2 === 1 ? 'input' : 'mcq', onChange: (has) => { L.go.disabled = L.sure.disabled = !has; }, onSubmit: () => press(L.go) });
  L.body.innerHTML = `<div class="lesson-inner">
    ${climb ? `<div class="climb" id="l-climb"></div>` : ''}
    <div class="lesson-kicker"><span class="chip"><span class="course-swatch" style="background:${t.course.color}"></span>${esc(t.title)}</span>${climb ? `<span class="diff" data-d="${p.d}" title="Difficulty ${p.d} of 3"><i></i><i></i><i></i></span>` : `<span class="faint mono" style="font-size:13px">${n + 1} of ${S.total}</span>`}<button type="button" class="btn btn-sm btn-ghost see-link" id="l-see">${icon('eye')}See the picture</button></div>
    <div class="lesson-q rich">${qHtml(p)}</div>
    <div id="l-answer"></div>
    ${w.kind === 'input' ? `<p class="tip" style="margin-top:6px">${INPUT_TIPS}</p>` : ''}
    ${!n ? '<p class="tip sure-tip">Say how sure you are when you answer. Being sure counts for more, whether you are right or wrong.</p>' : ''}
    <div class="why-panel" id="l-why"></div><div class="why-panel" id="l-pic"></div>
  </div>`;
  $('#l-answer').append(w.el);
  if (climb) drawClimb();
  $('#l-see').addEventListener('click', (e) => { e.currentTarget.remove(); showPicture(t); });
  enterBody();
  foot('neutral');
  buttons({ sure: true, skip: 'I don\'t know', disabled: true });
  setTimeout(() => w.focus(), 60);
  S.onSkip = () => grade(false, true);
  S.onGo = () => grade(false);
  S.onSure = () => grade(true);
}
function showPicture(t, scroll = true) {
  const slot = $('#l-pic');
  if (!slot || slot.childElementCount) return;
  addVisual(slot, t.id, { title: t.title, compact: true });
  if (scroll) slot.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
}
function showWhy(scroll = true) {
  const panel = $('#l-why');
  if (!panel || panel.childElementCount) return;
  panel.innerHTML = `<div class="card card-pad"><p class="eyebrow" style="margin-bottom:8px">Solution</p>${stepsHtml(S.p)}</div>`;
  revealSteps(panel);
  $('#l-see')?.remove();
  $('#why-btn')?.remove();
  showPicture(S.t, false);
  if (scroll) panel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
}
function grade(sure, gaveUp = false) {
  if (S.answered) return;
  const ok = !gaveUp && S.w.grade().correct;
  S.answered = true;
  S.w.lock(ok);
  S.log.push({ t: S.t, ok, sure });
  trackAnswer(S.t.id, ok, sure);
  const news = S.graded(ok, sure);
  sound(ok ? (news ? 'done' : 'good') : 'bad');
  const title = ok ? (news || (S.held ? 'Right. Get 4 of your last 5 to cross the line.' : sure ? 'Right, and you knew it.' : 'Right. Trust that next time.')) : gaveUp ? 'No problem. Here it is.' : sure ? 'That one felt certain. Take a look.' : 'Not quite.';
  foot(ok ? 'good' : 'bad', `<div class="feedback" role="status"><span class="fb-icon">${icon(ok ? 'check' : 'x')}</span><div><h3>${title}</h3>${ok ? '' : `<div class="fb-detail">Answer: <span class="rich">${answerHtml(S.p)}</span></div>`}<button class="why-link" id="why-btn">${ok ? 'See the steps' : 'Show me why'}</button></div></div>`);
  $('#why-btn').addEventListener('click', () => showWhy());
  // Being sure and wrong is the most useful moment to look closer.
  if (!ok && (sure || gaveUp)) showWhy();
  buttons({ go: 'Continue', tone: ok ? 'good' : 'bad' });
  S.onGo = () => S.next();
  L.go.focus({ preventScroll: true });
}

// ── Finishing ────────────────────────────────────────────────────────────
function endScreen({ title, sub, art = '', again = '', onAgain, onGo, go = 'Back to the atlas' }) {
  S.finished = true;
  const right = S.log.filter((x) => x.ok).length, over = S.log.filter((x) => x.sure && !x.ok);
  L.body.innerHTML = `<div class="lesson-inner end">
    <h2>${esc(title)}</h2><p class="muted">${esc(sub)}</p>${art}
    ${S.log.length ? `<dl class="end-stats"><div><dt>Right</dt><dd><span data-v="${right}">0</span> of ${S.log.length}</dd></div><div><dt>Sure and right</dt><dd>${S.log.filter((x) => x.sure && x.ok).length}</dd></div><div><dt>Sure but wrong</dt><dd>${over.length}</dd></div></dl>` : ''}
    ${over.length ? `<p class="end-note">Look again at: ${[...new Set(over.map((x) => esc(x.t.title)))].join(', ')}. You felt sure there, so a small misunderstanding may be hiding.</p>` : ''}
  </div>`;
  enterBody();
  foot('neutral');
  buttons({ go, skip: again });
  setBar(L.bar, S.kind === 'climb' ? S.level / CLIMB : 1);
  $$('[data-v]', L.body).forEach((el) => countUp(el, +el.dataset.v));
  S.onSkip = onAgain;
  S.onGo = onGo || (() => close());
  flush().catch(() => {});
}
function climbDone() {
  const top = S.level >= CLIMB, t = S.topic, q = quarters(t), nx = top ? nextTopic() : null;
  endScreen({
    title: top ? 'You reached the top.' : q > S.from + 1 ? 'Good climb.' : 'Saved where you stopped.',
    sub: top ? `${t.title} is in full colour. It comes back for a quick check in 3 days.` : `${t.title} is ${['', 'a quarter', 'half', 'three quarters'][q]} full. Your height is saved.`,
    art: `<div class="end-art">${picture(t, S.from + 1)}<div class="climb">${climbSvg(S.path)}</div></div>`,
    again: top ? '' : 'Keep climbing', onAgain: () => startClimb(t),
    ...(nx ? { go: `Next: ${nx.title}`, onGo: () => openNext(nx) } : {})
  });
  requestAnimationFrame(() => requestAnimationFrame(() => { const pic = $('.end-art .tile-pic'); if (pic) pic.dataset.q = q; }));
  if (nx) { L.skip.hidden = false; L.skip.textContent = 'Back to the atlas'; S.onSkip = () => close(); }
}
function openNext(t) { store.set('learn:last', t.id); if (quarters(t)) startClimb(t); else startExplore(t); }
function setDone() {
  const right = S.log.filter((x) => x.ok).length, n = S.log.length;
  if (S.kind === 'mix') {
    const pass = right >= 8, ui = S.unit;
    return endScreen({ title: pass ? 'Unit set passed.' : `${right} of ${n}. You need 8.`, sub: pass ? `Topics you got fully right in ${course.units[ui].title} moved up.` : 'The topics you missed are the ones to open next.', again: 'New set', onAgain: () => startMix(ui) });
  }
  if (S.kind === 'review') return endScreen({ title: right === n ? 'Still fresh.' : 'Good to know.', sub: right === n ? 'These topics now wait longer before they come back.' : 'Topics you missed come back in 3 days.' });
  const t = S.topic;
  endScreen({ title: right === n ? 'All right.' : 'Good practice.', sub: t.title, again: 'More', onAgain: () => startPractice(t) });
}
function close() {
  const el = L.el;
  document.body.style.overflow = '';
  $('main').inert = false;
  S = null;
  const y = scrollY, id = opener?.dataset?.t;
  renderWall(false);
  scrollTo({ top: y, behavior: 'instant' });
  (id && $(`.tile[data-t="${id}"]`))?.focus({ preventScroll: true });
  if (reduced) { el.hidden = true; return; }
  animate(el, { opacity: 0, duration: 200, ease: 'inQuad', onComplete: () => { el.hidden = true; utils.set(el, { opacity: 1 }); } });
}
async function leave() {
  if (S?.finished || S?.kind === 'explore' || !S?.log.length) return close();
  if (S.kind === 'climb') return climbDone(); // nothing is lost, so just show where they got to
  if (await modal({ title: `Leave this ${S.tag.toLowerCase()}?`, width: 400, body: '<p class="muted">Your answers so far count, but the set won\'t be finished.</p>', actions: [{ label: 'Stay', value: false, cls: 'btn-primary' }, { label: 'Leave', value: true, cls: 'btn-ghost' }] })) close();
}

function press(btn) {
  if (!S || btn.disabled || btn.hidden) return;
  if (btn === L.go) S.onGo?.(); else if (btn === L.sure) S.onSure?.(); else S.onSkip?.();
}
[L.go, L.sure, L.skip].forEach((b) => b.addEventListener('click', () => press(b)));
$('#l-close').addEventListener('click', leave);
document.addEventListener('keydown', (e) => {
  if (L.el.hidden || $('.modal-wrap') || !S) return;
  if (e.key === 'Escape') return leave();
  if (e.key === 'Tab') return trap(e);
  if (e.key === 'Enter' && !e.target.closest?.('button, a, .viz') && !e.target.matches('input')) { e.preventDefault(); press(e.shiftKey ? L.sure : L.go); }
  if (/^[1-6]$/.test(e.key) && S.w?.kind === 'mcq' && !S.answered && !e.target.matches('input')) S.w.select(+e.key - 1);
});
function trap(e) { // keep Tab inside the player
  const f = $$('button, input, a[href]', L.el).filter((x) => !x.disabled && x.offsetParent);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
}

renderWall();
if (wanted) openTopic(wanted);
addEventListener('progress-pulled', () => { if (L.el.hidden) { renderWall(false); toast('Progress from your other devices is here.', 'good'); } });
