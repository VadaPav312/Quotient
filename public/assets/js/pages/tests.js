import { initPage, animate, stagger, reduced, $, $$, h, icon, esc, store, toast, confirmDialog, fmtTime, sound, countUp, segmented, setBar } from '../ui.js';
import { rich } from '../math.js';
import { COURSES, courseById, fresh } from '../topics/index.js';
import { trackTest, flush } from '../track.js';
import { answerWidget, qHtml, answerHtml, choiceHtml, stepsHtml } from '../problem.js';

initPage('tests');
const view = $('#view');

// Seconds per question by difficulty; calculus questions get extra time.
const SECS = { 1: 60, 2: 105, 3: 165 };
const COURSE_FACTOR = { alg1: 1, geo: 1, alg2: 1.1, precalc: 1.15, calcab: 1.25, calcbc: 1.3, stats: 1.3 };
const MIXES = {
  warmup: { label: 'Warm-up', w: [0.6, 0.35, 0.05], blurb: 'Mostly easy, a few medium.' },
  balanced: { label: 'Balanced', w: [0.3, 0.45, 0.25], blurb: 'Like a real unit test.' },
  challenge: { label: 'Challenge', w: [0.1, 0.35, 0.55], blurb: 'Heavy on hard problems.' }
};
const LENGTHS = [10, 15, 20, 30];

const allUnits = (id) => courseById(id).units.map((_, i) => i);
let cfg = store.get('tests:setup', null) || { course: 'alg1', units: allUnits('alg1'), n: 15, mix: 'balanced' };
cfg.units = cfg.units.filter((i) => i < courseById(cfg.course).units.length);

function counts(n, mix) {
  const w = MIXES[mix].w;
  const c = w.map((x) => Math.floor(x * n));
  while (c.reduce((a, b) => a + b, 0) < n) { const i = w.map((x, k) => x * n - c[k]).indexOf(Math.max(...w.map((x, k) => x * n - c[k]))); c[i]++; }
  return c; // [easy, medium, hard]
}
function timeFor(course, diffs) { return Math.round(diffs.reduce((s, d) => s + SECS[d], 0) * (COURSE_FACTOR[course] || 1) / 60) * 60; }

// Build a test: questions spread across chosen topics, sorted easy → hard.
function buildTest({ course, units, n, mix, title }) {
  const c = courseById(course);
  const topics = c.units.filter((_, i) => units.includes(i)).flatMap((u) => u.topics);
  const [e, m, hd] = counts(n, mix);
  const diffs = [...Array(e).fill(1), ...Array(m).fill(2), ...Array(hd).fill(3)];
  const seen = new Set();
  // rotate through shuffled topics so coverage is even
  const order = [...topics].sort(() => Math.random() - 0.5);
  const qs = diffs.map((d, i) => {
    const t = order[i % order.length];
    let p;
    for (let k = 0; k < 8; k++) { p = fresh(t, d); if (!seen.has(p.q)) break; }
    seen.add(p.q);
    return { topicId: t.id, topic: t.title, d, p };
  });
  qs.sort((a, b) => a.d - b.d);
  return { id: Date.now().toString(36), title: title || `${c.name} test`, course, n, mix, secs: timeFor(course, diffs), started: Date.now(), qs, answers: Array(n).fill(null), flags: Array(n).fill(false), cur: 0 };
}

// ═════════════════════════════════════════════════════════════════════════
//  Setup screen
// ═════════════════════════════════════════════════════════════════════════
function renderSetup() {
  stopTimer();
  const past = store.get('tests:history', []);
  view.innerHTML = `<div class="container tests">
    <p class="eyebrow" data-reveal>Timed tests</p>
    <h1 class="display" data-reveal>Test yourself.</h1>
    <p class="lead muted" style="max-width:620px" data-reveal>Questions run from easy to hard, and the clock is set from how hard they are. You get a full review with worked solutions at the end.</p>
    <div class="t-grid">
      <div>
        <p class="t-section-title">Course</p>
        <div class="course-pick" id="course-pick">${COURSES.map((c) => `<button data-course="${c.id}" class="${c.id === cfg.course ? 'on' : ''}"><span class="nm"><span class="course-swatch" style="background:${c.color}"></span>${esc(c.short)}</span><div class="sub">${esc(c.name)}</div></button>`).join('')}</div>
        <p class="t-section-title" style="margin-top:26px">Units</p>
        <div class="unit-pick" id="unit-pick"></div>
      </div>
      <div class="card summary-card">
        <div class="cfg-row"><div><div class="label">Questions</div></div><div class="seg" id="len-seg">${LENGTHS.map((n) => `<button data-value="${n}" class="${n === cfg.n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div class="cfg-row"><div><div class="label">Difficulty</div><div class="tip" id="mix-blurb"></div></div><div class="seg" id="mix-seg">${Object.entries(MIXES).map(([k, v]) => `<button data-value="${k}" class="${k === cfg.mix ? 'on' : ''}">${v.label}</button>`).join('')}</div></div>
        <div class="cfg-row" style="display:block">
          <p class="eyebrow">Time limit</p>
          <div class="summary-time" id="sum-time">0:00</div>
          <div class="mix-bar" id="mix-bar"></div>
          <div class="mix-legend" id="mix-legend"></div>
        </div>
        <button class="btn btn-primary btn-lg btn-block" id="start">${icon('play')}Start test</button>
      </div>
    </div>
    <div style="margin-top:56px" data-reveal>
      <p class="t-section-title">Ready-made tests</p>
      <div class="preset-list" id="presets"></div>
    </div>
    ${past.length ? `<div style="margin-top:48px" data-reveal><p class="t-section-title">Recent results</p><div class="past">${past.slice(0, 8).map((r) => `<div class="past-item"><span>${esc(r.title)}<span class="faint" style="margin-left:10px;font-size:12.5px">${new Date(r.at).toLocaleDateString()}</span></span><span class="faint mono" style="font-size:12.5px">${fmtTime(r.used)}</span><span class="score" style="color:${r.pct >= 80 ? 'var(--good)' : r.pct >= 60 ? 'var(--warn)' : 'var(--bad)'}">${r.pct}%</span></div>`).join('')}</div></div>` : ''}
  </div>`;
  renderUnits(); renderPresets(); updateSummary();
  $('#course-pick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-course]'); if (!b) return;
    cfg.course = b.dataset.course; cfg.units = allUnits(cfg.course);
    $$('#course-pick button').forEach((x) => x.classList.toggle('on', x === b));
    renderUnits(); renderPresets(); updateSummary();
  });
  segmented($('#len-seg'), (v) => { cfg.n = +v; updateSummary(); });
  segmented($('#mix-seg'), (v) => { cfg.mix = v; updateSummary(); });
  $('#start').addEventListener('click', () => {
    if (!cfg.units.length) { toast('Pick at least one unit.'); return; }
    start(buildTest(cfg));
  });
  if (!reduced) animate([...$$('.course-pick button'), ...$$('.summary-card')], { opacity: [0, 1], y: [12, 0], delay: stagger(35, { start: 150 }), duration: 600, ease: 'outExpo' });
}
function renderUnits() {
  const c = courseById(cfg.course);
  $('#unit-pick').innerHTML = c.units.map((u, i) => `<label><input type="checkbox" value="${i}" ${cfg.units.includes(i) ? 'checked' : ''}><span>Unit ${i + 1} · ${esc(u.title)}</span><span class="faint">${u.topics.map((t) => esc(t.title)).join(', ')}</span></label>`).join('');
  $('#unit-pick').onchange = () => { cfg.units = $$('#unit-pick input:checked').map((x) => +x.value); updateSummary(); };
}
function updateSummary() {
  store.set('tests:setup', cfg);
  const [e, m, hd] = counts(cfg.n, cfg.mix);
  const secs = timeFor(cfg.course, [...Array(e).fill(1), ...Array(m).fill(2), ...Array(hd).fill(3)]);
  const el = $('#sum-time');
  const from = el.dataset.v ? +el.dataset.v : secs;
  el.dataset.v = secs;
  countUp(el, secs, { duration: 600, format: (v) => `${Math.round(v / 60)} min` });
  if (from === secs) el.textContent = `${Math.round(secs / 60)} min`;
  $('#mix-blurb').textContent = MIXES[cfg.mix].blurb;
  $('#mix-bar').innerHTML = [[e, 'var(--good)'], [m, 'var(--warn)'], [hd, 'var(--bad)']].filter(([n]) => n).map(([n, c]) => `<i style="flex:${n};background:${c}"></i>`).join('');
  $('#mix-legend').innerHTML = `<span style="--c:var(--good)">${e} easy</span><span style="--c:var(--warn)">${m} medium</span><span style="--c:var(--bad)">${hd} hard</span>`;
  $('#start').disabled = !cfg.units.length;
}
function renderPresets() {
  const c = courseById(cfg.course);
  const all = c.units.map((_, i) => i), half = all.slice(0, Math.ceil(all.length / 2));
  const presets = [
    ...c.units.map((u, i) => ({ title: `Unit ${i + 1}: ${u.title}`, units: [i], n: 10, mix: 'balanced', tag: 'Unit test' })),
    { title: `${c.short} midterm`, units: half, n: 20, mix: 'balanced', tag: 'Midterm' },
    { title: `${c.short} final exam`, units: all, n: 30, mix: 'balanced', tag: 'Final' },
    { title: `${c.short} speed round`, units: all, n: 15, mix: 'warmup', tag: 'Speed' },
    { title: `${c.short} hard mode`, units: all, n: 15, mix: 'challenge', tag: 'Challenge' }
  ];
  $('#presets').innerHTML = presets.map((p, i) => {
    const [e, m, hd] = counts(p.n, p.mix);
    const mins = Math.round(timeFor(c.id, [...Array(e).fill(1), ...Array(m).fill(2), ...Array(hd).fill(3)]) / 60);
    return `<button class="preset" data-i="${i}"><span class="chip">${esc(p.tag)}</span><h4>${esc(p.title)}</h4><p>${p.n} questions · ${mins} min · ${MIXES[p.mix].label}</p></button>`;
  }).join('');
  $('#presets').onclick = (e) => { const b = e.target.closest('.preset'); if (b) { const p = presets[+b.dataset.i]; start(buildTest({ ...p, course: c.id })); } };
}

// ═════════════════════════════════════════════════════════════════════════
//  Test runner
// ═════════════════════════════════════════════════════════════════════════
let T = null, timer = 0, widget = null, warned = {};
const RING = 2 * Math.PI * 27;
function stopTimer() { clearInterval(timer); timer = 0; }
const remaining = () => Math.max(0, Math.round(T.secs - (Date.now() - T.started) / 1000));
function persist() { store.set('tests:active', T); }

function start(test) {
  T = test; warned = {};
  persist();
  window.scrollTo(0, 0);
  renderRunner();
  sound('tick');
}
function renderRunner() {
  const c = courseById(T.course);
  view.innerHTML = `<div class="runner">
    <div class="run-main" id="run-main"></div>
    <aside class="run-side">
      <div><p class="eyebrow">${esc(c.name)}</p><h3 style="font-size:17px;margin-top:4px">${esc(T.title)}</h3></div>
      <div class="timer" id="timer"><svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="27"/><circle class="ring" cx="32" cy="32" r="27" stroke-dasharray="${RING}" stroke-dashoffset="0"/></svg><div><div class="t" id="t-left">0:00</div><div class="faint" style="font-size:12.5px">remaining of ${Math.round(T.secs / 60)} min</div></div></div>
      <div><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="label">Questions</span><span class="faint mono" id="answered-count"></span></div><div class="navgrid" id="navgrid"></div></div>
      <div class="nav-legend"><span><i style="background:var(--ink);border-color:var(--ink)"></i>Answered</span><span><i style="background:var(--warn);border-radius:50%;border-color:var(--warn)"></i>Flagged</span><span><i></i>Blank</span></div>
      <div class="spacer"></div>
      <button class="btn btn-primary btn-block" id="submit">Submit test</button>
      <button class="btn btn-ghost btn-block btn-sm" id="quit">Quit without saving</button>
    </aside>
  </div>`;
  $('#navgrid').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) go(+b.dataset.q); });
  $('#submit').addEventListener('click', () => trySubmit());
  $('#quit').addEventListener('click', async () => {
    if (await confirmDialog('Quit this test?', 'Your answers will be discarded.', 'Quit test', true)) { store.del('tests:active'); T = null; renderSetup(); }
  });
  renderNav(); renderQuestion(0); tick();
  stopTimer(); timer = setInterval(tick, 1000);
  if (!reduced) animate('.run-side > *', { opacity: [0, 1], x: [12, 0], delay: stagger(40), duration: 500, ease: 'outExpo' });
}
function tick() {
  if (!T) return;
  const left = remaining();
  $('#t-left').textContent = fmtTime(left);
  $('.timer .ring').setAttribute('stroke-dashoffset', String(RING * (1 - left / T.secs)));
  const tm = $('#timer');
  tm.classList.toggle('warn', left <= T.secs * 0.2 && left > 60);
  tm.classList.toggle('danger', left <= 60);
  if (left <= 300 && left > 60 && !warned.five && T.secs > 600) { warned.five = true; toast('5 minutes left.', 'info'); }
  if (left <= 60 && !warned.one) { warned.one = true; toast('1 minute left.', 'bad'); sound('tick'); if (!reduced) animate(tm, { scale: [1, 1.06, 1], duration: 500 }); }
  if (left === 0) { stopTimer(); toast("Time's up. Submitting your test.", 'bad'); finish(); }
}
function saveCurrent() {
  if (!widget) return;
  const v = widget.value();
  T.answers[T.cur] = v || null;
  persist();
}
function renderNav() {
  $('#navgrid').innerHTML = T.qs.map((q, i) => `<button data-q="${i}" class="${T.answers[i] != null ? 'answered' : ''}${T.flags[i] ? ' flag' : ''}${i === T.cur ? ' cur' : ''}" title="Question ${i + 1} · ${['', 'Easy', 'Medium', 'Hard'][q.d]}">${i + 1}</button>`).join('');
  $('#answered-count').textContent = `${T.answers.filter((a) => a != null).length}/${T.n}`;
}
function go(i) {
  if (i < 0 || i >= T.n) return;
  saveCurrent();
  const dir = i > T.cur ? 1 : -1;
  T.cur = i; persist();
  renderNav(); renderQuestion(dir);
}
function renderQuestion(dir) {
  const q = T.qs[T.cur], p = q.p;
  widget = answerWidget(p, { mode: 'mcq', onChange: () => { saveCurrent(); renderNav(); } });
  const main = $('#run-main');
  main.innerHTML = `<div class="q-head"><span class="q-num">${T.cur + 1}</span><span class="faint">of ${T.n}</span><span class="spacer"></span><span class="diff" data-d="${q.d}"><i></i><i></i><i></i></span><span class="faint" style="font-size:12.5px">${['', 'Easy', 'Medium', 'Hard'][q.d]}</span></div>
    <div class="q-body rich">${qHtml(p)}</div>
    <div id="q-answer"></div>
    <div class="q-foot">
      <button class="btn btn-ghost" id="prev" ${T.cur === 0 ? 'disabled' : ''}>${icon('chevron', 'icon-flip')}Back</button>
      <button class="btn btn-ghost flag-btn${T.flags[T.cur] ? ' on' : ''}" id="flag">${icon('flag')}${T.flags[T.cur] ? 'Flagged' : 'Flag'}</button>
      <button class="btn btn-ghost btn-sm" id="clear-ans" ${T.answers[T.cur] == null ? 'hidden' : ''}>Clear answer</button>
      <span class="spacer"></span>
      ${T.cur < T.n - 1 ? `<button class="btn btn-primary" id="next">Next${icon('chevron')}</button>` : `<button class="btn btn-primary" id="finish">Review &amp; submit</button>`}
    </div>`;
  $('#q-answer').append(widget.el);
  // restore previous answer
  const prev = T.answers[T.cur];
  if (prev != null) { const idx = p.choices.indexOf(prev); if (idx >= 0) widget.select(idx); }
  $('#prev').addEventListener('click', () => go(T.cur - 1));
  $('#next')?.addEventListener('click', () => go(T.cur + 1));
  $('#finish')?.addEventListener('click', () => trySubmit());
  $('#flag').addEventListener('click', () => { T.flags[T.cur] = !T.flags[T.cur]; persist(); renderNav(); const b = $('#flag'); b.classList.toggle('on', T.flags[T.cur]); b.innerHTML = `${icon('flag')}${T.flags[T.cur] ? 'Flagged' : 'Flag'}`; });
  $('#clear-ans').addEventListener('click', () => { T.answers[T.cur] = null; persist(); renderNav(); renderQuestion(0); });
  widget.el.addEventListener('click', () => { $('#clear-ans').hidden = false; });
  if (!reduced && dir) animate(main, { opacity: [0, 1], x: [28 * dir, 0], duration: 420, ease: 'outExpo' });
  if (!reduced && dir === 0) animate(main, { opacity: [0, 1], duration: 300 });
}
document.addEventListener('keydown', (e) => {
  if (!T || !$('#run-main') || $('.modal-wrap') || e.target.matches('input, textarea')) return;
  if (e.key === 'ArrowRight') go(T.cur + 1);
  if (e.key === 'ArrowLeft') go(T.cur - 1);
  if (/^[1-4]$/.test(e.key) && widget) { widget.select(+e.key - 1); }
  if (e.key.toLowerCase() === 'f') $('#flag')?.click();
});

async function trySubmit() {
  saveCurrent();
  const blank = T.answers.filter((a) => a == null).length, flagged = T.flags.filter(Boolean).length;
  const msg = blank || flagged ? `${blank ? `${blank} question${blank > 1 ? 's are' : ' is'} unanswered` : ''}${blank && flagged ? ' and ' : ''}${flagged ? `${flagged} flagged` : ''}. Submit anyway?` : 'You answered every question.';
  if (await confirmDialog('Submit your test?', msg, 'Submit')) finish();
}

// ═════════════════════════════════════════════════════════════════════════
//  Results
// ═════════════════════════════════════════════════════════════════════════
function finish() {
  stopTimer();
  saveCurrent();
  const used = Math.min(T.secs, Math.round((Date.now() - T.started) / 1000));
  const marks = T.qs.map((q, i) => (T.answers[i] == null ? 'blank' : T.answers[i] === q.p.key ? 'right' : 'wrong'));
  const right = marks.filter((m) => m === 'right').length;
  const pct = Math.round((right / T.n) * 100);
  const hist = store.get('tests:history', []);
  hist.unshift({ title: T.title, course: T.course, pct, right, n: T.n, used, at: Date.now() });
  store.set('tests:history', hist.slice(0, 30));
  store.del('tests:active');
  trackTest({ title: T.title, course: T.course, used, at: Date.now(), marks: T.qs.map((q, i) => [q.topicId, marks[i] === 'right' ? 1 : 0]) });
  flush().catch(() => {});
  sound('done');
  renderResults({ ...T, marks, right, pct, used });
  T = null;
}
function renderResults(R) {
  const c = courseById(R.course);
  const grade = R.pct >= 90 ? 'A' : R.pct >= 80 ? 'B' : R.pct >= 70 ? 'C' : R.pct >= 60 ? 'D' : 'F';
  const color = R.pct >= 80 ? 'var(--good)' : R.pct >= 60 ? 'var(--warn)' : 'var(--bad)';
  const byTopic = {}, byDiff = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  R.qs.forEach((q, i) => { (byTopic[q.topic] ||= [0, 0])[1]++; if (R.marks[i] === 'right') byTopic[q.topic][0]++; byDiff[q.d][1]++; if (R.marks[i] === 'right') byDiff[q.d][0]++; });
  const weakest = Object.entries(byTopic).filter(([, [r, n]]) => r / n < 0.7).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  const RR = 2 * Math.PI * 88;
  view.innerHTML = `<div class="container results">
    <div class="res-top">
      <div class="score-ring"><svg viewBox="0 0 200 200"><circle class="track" cx="100" cy="100" r="88"/><circle class="ring" cx="100" cy="100" r="88" stroke="${color}" stroke-dasharray="${RR}" stroke-dashoffset="${RR}"/></svg>
        <div class="center"><div><div class="pct" id="pct">0%</div><div class="faint">Grade ${grade}</div></div></div></div>
      <div>
        <p class="eyebrow">${esc(c.name)} · Results</p>
        <h1 class="display" style="font-size:clamp(40px,5vw,60px);margin:6px 0 8px">${R.pct >= 90 ? 'Excellent work.' : R.pct >= 75 ? 'Solid result.' : R.pct >= 50 ? 'Getting there.' : 'Keep practicing.'}</h1>
        <p class="muted">${esc(R.title)}</p>
        <div class="res-stats">
          <div class="card res-stat"><div class="v">${R.right}/${R.n}</div><div class="k">correct</div></div>
          <div class="card res-stat"><div class="v">${fmtTime(R.used)}</div><div class="k">of ${Math.round(R.secs / 60)} min used</div></div>
          <div class="card res-stat"><div class="v">${fmtTime(R.used / R.n)}</div><div class="k">per question</div></div>
          <div class="card res-stat"><div class="v">${R.pct}%</div><div class="k">score</div></div>
        </div>
      </div>
    </div>
    <div class="breakdown">
      <div class="card card-pad"><p class="t-section-title">By topic</p>${Object.entries(byTopic).map(([t, [r, n]]) => `<div class="bd-row"><span>${esc(t)}</span><div class="bar ${r / n >= 0.8 ? 'bar-good' : ''}"><i data-f="${r / n}"></i></div><span class="mono">${r}/${n}</span></div>`).join('')}</div>
      <div class="card card-pad"><p class="t-section-title">By difficulty</p>${[1, 2, 3].filter((d) => byDiff[d][1]).map((d) => `<div class="bd-row"><span>${['', 'Easy', 'Medium', 'Hard'][d]}</span><div class="bar"><i data-f="${byDiff[d][0] / byDiff[d][1]}"></i></div><span class="mono">${byDiff[d][0]}/${byDiff[d][1]}</span></div>`).join('')}
        ${weakest.length ? `<p class="t-section-title" style="margin-top:20px">Practice next</p><div class="row row-wrap">${weakest.slice(0, 4).map(([t]) => { const id = R.qs.find((q) => q.topic === t).topicId; return `<a class="btn btn-sm" href="/practice?topic=${encodeURIComponent(id)}">${esc(t)}${icon('chevron')}</a>`; }).join('')}</div>` : ''}
      </div>
    </div>
    <div class="row" style="margin-top:28px"><button class="btn btn-primary" id="again">${icon('refresh')}New test</button><button class="btn" id="retry">Same settings again</button><span class="spacer"></span><button class="btn btn-ghost btn-sm" id="only-wrong">Show only missed</button></div>
    <div class="review" id="review">${R.qs.map((q, i) => {
      const m = R.marks[i], p = q.p;
      return `<div class="card rv ${m}" data-m="${m}">
        <div class="rv-top"><span class="rv-mark">${icon(m === 'right' ? 'check' : m === 'wrong' ? 'x' : 'minus')}</span><b>Question ${i + 1}</b><span class="faint">${esc(q.topic)} · ${['', 'Easy', 'Medium', 'Hard'][q.d]}</span></div>
        <div class="rich">${qHtml(p)}</div>
        <div class="rv-ans"><span>Your answer: <b class="rich">${R.answers[i] != null ? choiceHtml(p, R.answers[i]) : '—'}</b></span>${m !== 'right' ? `<span>Correct: <b class="rich">${answerHtml(p)}</b></span>` : ''}</div>
        <details ${m === 'wrong' ? '' : ''}><summary>Worked solution</summary><div style="margin-top:8px">${stepsHtml(p)}</div></details>
      </div>`;
    }).join('')}</div>
  </div>`;
  window.scrollTo(0, 0);
  const ring = $('.score-ring .ring');
  animate(ring, { strokeDashoffset: [RR, RR * (1 - R.pct / 100)], duration: reduced ? 0 : 1400, ease: 'outExpo' });
  countUp($('#pct'), R.pct, { duration: 1400, format: (v) => `${Math.round(v)}%` });
  setTimeout(() => $$('[data-f]').forEach((el, k) => setTimeout(() => setBar(el.parentElement, +el.dataset.f), k * 40)), 300);
  if (!reduced) animate([...$$('.res-stat'), ...$$('.breakdown .card')], { opacity: [0, 1], y: [14, 0], delay: stagger(60, { start: 200 }), duration: 600, ease: 'outExpo' });
  $('#again').addEventListener('click', renderSetup);
  $('#retry').addEventListener('click', () => start(buildTest({ course: R.course, units: [...new Set(R.qs.map((q) => courseById(R.course).units.findIndex((u) => u.topics.some((t) => t.id === q.topicId))))], n: R.n, mix: R.mix, title: R.title })));
  let only = false;
  $('#only-wrong').addEventListener('click', (e) => {
    only = !only; e.target.textContent = only ? 'Show all' : 'Show only missed';
    $$('.rv').forEach((el) => { el.hidden = only && el.dataset.m === 'right'; });
  });
}

// Resume an in-progress test after a reload.
const active = store.get('tests:active', null);
if (active && active.qs?.length) {
  T = active;
  if (remaining() <= 0) { toast('Your last test ran out of time and was submitted.'); finish(); }
  else { renderRunner(); toast('Picked up where you left off.'); }
} else renderSetup();
