import { initPage, animate, stagger, reduced, $, $$, h, icon, esc, store, segmented, toast, sound, pop } from '../ui.js';
import { rich } from '../math.js';
import { COURSES, courseById, topicById, bank, fresh } from '../topics/index.js';
import { answerWidget, qHtml, answerHtml, stepsHtml, revealSteps, fromAi, typeable } from '../problem.js';
import { ai } from '../api.js';
import { trackAnswer } from '../track.js';

initPage('practice');

const log = $('#chat-log'), input = $('#chat-input'), body = $('#work-body');
$('#send').innerHTML = icon('send');
$('#chat-clear').innerHTML = icon('refresh');

// State ------------------------------------------------------------------
let mode = 'ai';
let history = store.get('practice:history', []); // [{role, content}]
let aiSet = store.get('practice:set', null); // {title, problems:[raw AI problems]}
let bankSel = store.get('practice:topic', { course: 'alg1', topic: 'alg1.multi-step', diff: 0 });
let score = { right: 0, tried: 0 };
let busy = false;

// Chat ---------------------------------------------------------------------
const SUGGEST = [
  'Multi-step equations, mixed difficulty',
  '5 problems like x² − 5x + 6 = 0 (factoring)',
  'Right triangle word problems with sine and cosine',
  'How do I solve a system by elimination? Give me some to try'
];
function renderLog() {
  log.innerHTML = '';
  if (!history.length) {
    log.append(h(`<div class="msg ai"><div class="who"><i></i>${'Quotient'}</div><div class="body">Paste a problem from your homework, or describe a topic. I'll write a fresh set like it, and I can walk through any solution step by step.</div></div>`));
    const s = h(`<div class="suggest"><p class="eyebrow">Try</p>${SUGGEST.map((t) => `<button type="button">${esc(t)}</button>`).join('')}</div>`);
    s.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { input.value = b.textContent; send(); } });
    log.append(s);
    return;
  }
  history.forEach((m) => log.append(msgEl(m)));
  log.scrollTop = log.scrollHeight;
}
function msgEl(m) {
  if (m.role === 'user') return h(`<div class="msg user">${esc(m.content)}</div>`);
  return h(`<div class="msg ai${m.error ? ' err' : ''}"><div class="who"><i></i>Quotient</div><div class="body rich">${rich(m.display ?? m.content)}</div>${m.count ? `<button class="made" data-show>${icon('layers')} ${m.count} problems · ${esc(m.topic || 'Practice set')}</button>` : ''}</div>`);
}
log.addEventListener('click', (e) => { if (e.target.closest('[data-show]')) setMode('ai'); });

function addMsg(m, animateIn = true) {
  $('.suggest', log)?.remove();
  if (history.length === 0) log.innerHTML = '';
  if (!m.transient) history.push(m);
  const el = msgEl(m);
  log.append(el);
  log.scrollTo({ top: log.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  if (animateIn && !reduced) animate(el, { opacity: [0, 1], y: [10, 0], duration: 400, ease: 'outExpo' });
  persist();
  return el;
}
function persist() {
  store.set('practice:history', history.slice(-30).map(({ role, content, display, count, topic, error }) => ({ role, content, display, count, topic, error })));
}

function typing() {
  const el = h(`<div class="msg ai"><div class="who"><i></i>Quotient</div><div class="body"><span class="dots"><i></i><i></i><i></i></span></div></div>`);
  log.append(el);
  log.scrollTop = log.scrollHeight;
  if (!reduced) animate($$('.dots i', el), { y: [0, -4, 0], opacity: [0.4, 1, 0.4], delay: stagger(140), duration: 900, loop: true, ease: 'inOutSine' });
  return el;
}

async function send() {
  const text = input.value.trim();
  if (!text || busy) return;
  busy = true;
  input.value = ''; autosize();
  addMsg({ role: 'user', content: text });
  const count = $('#opt-count').value, diff = $('#opt-diff').value;
  const prefs = `\n\n(Preferences: if making problems, make ${count}${diff ? `, difficulty: ${diff === 'easy' ? 'easier than the example' : diff === 'hard' ? 'harder than the example' : 'mixed easy to hard'}` : ''}.)`;
  const context = aiSet?.problems?.length ? aiSet.problems.map((p, i) => `${i + 1}. ${p.question}  [answer: ${p.answer}]`).join('\n') : '';
  const t = typing();
  showSkeleton();
  try {
    const res = await ai('practice', { message: text + prefs, history: history.slice(0, -1).slice(-8).map(({ role, content }) => ({ role, content })), context });
    t.remove();
    const n = res.problems.length;
    addMsg({ role: 'assistant', content: res.reply + (n ? `\n[Made ${n} problems: ${res.topic}]` : ''), display: res.reply || (n ? 'Here you go.' : ''), count: n, topic: res.topic });
    if (n) {
      aiSet = { title: res.topic || 'Practice set', problems: res.problems, at: Date.now() };
      store.set('practice:set', aiSet);
      setMode('ai', true);
    } else if (mode === 'ai') renderAi();
  } catch (e) {
    t.remove();
    addMsg({ role: 'assistant', content: e.message, error: true, transient: true });
    if (mode === 'ai') renderAi();
  } finally { busy = false; }
}

$('#composer').addEventListener('submit', (e) => { e.preventDefault(); send(); });
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
function autosize() { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 160)}px`; }
input.addEventListener('input', autosize);
$('#chat-clear').addEventListener('click', () => { history = []; persist(); renderLog(); });

// Problem cards --------------------------------------------------------------
function card(p, n, { onMore } = {}) {
  const w = answerWidget(p, { mode: typeable(p) ? 'input' : 'mcq', onSubmit: () => doCheck() });
  const el = h(`<article class="card pcard">
    <div class="pcard-top"><span class="pnum">${String(n).padStart(2, '0')}</span>${diffBadge(p.d)}<div class="spacer"></div></div>
    <div class="q-text rich">${qHtml(p)}</div>
    <div class="pcard-answer"></div>
    <div class="pcard-out"></div>
    <div class="pcard-actions">
      <button class="btn btn-sm btn-primary" data-a="check">${icon('check')}Check</button>
      <button class="btn btn-sm btn-ghost" data-a="hint">${icon('lightbulb')}Hint</button>
      <button class="btn btn-sm btn-ghost" data-a="solve">${icon('eye')}Show solution</button>
      ${onMore ? `<button class="btn btn-sm btn-ghost" data-a="more">${icon('shuffle')}Another like this</button>` : ''}
      <div class="spacer"></div>
      <a class="btn btn-sm btn-ghost" data-a="board" href="/whiteboard">${icon('pen')}Work it out</a>
    </div>
  </article>`);
  const out = $('.pcard-out', el);
  $('.pcard-answer', el).append(w.el);
  let done = false, peeked = false;
  function doCheck() {
    if (done) return;
    if (!w.hasValue()) { toast('Enter an answer first.'); w.focus(); return; }
    const r = w.grade();
    if (!r.correct && p.src === 'ai' && p.ans.type === 'text') return aiGrade(r.given);
    finish(r.correct);
  }
  function finish(correct, note = '') {
    done = true;
    w.lock(correct);
    if (!peeked) trackAnswer(p.topic || 'ai', correct); // after seeing the solution it proves nothing
    score.tried++; if (correct) score.right++;
    renderScore();
    sound(correct ? 'good' : 'bad');
    out.innerHTML = `<div class="result ${correct ? 'good' : 'bad'}">${icon(correct ? 'check' : 'x')}${correct ? 'Correct' : 'Not quite.'} ${correct ? '' : `<span style="font-weight:500;color:var(--ink-2)">Answer: <span class="rich">${answerHtml(p)}</span></span>`}</div>${note ? `<p class="tip" style="margin-top:8px">${esc(note)}</p>` : ''}`;
    if (correct) { el.classList.add('solved'); pop($('.result', out)); }
    $('[data-a="check"]', el).disabled = true;
    if (!correct) showSolution();
  }
  async function aiGrade(given) {
    const b = $('[data-a="check"]', el);
    b.disabled = true; b.innerHTML = '<span class="loader"></span>Checking';
    try {
      const r = await ai('grade', { question: p.q, expected: p.a, given });
      finish(r.correct, r.feedback);
    } catch (e) { toast(e.message, 'bad'); b.disabled = false; b.innerHTML = `${icon('check')}Check`; }
  }
  async function showSolution() {
    const btn = $('[data-a="solve"]', el);
    if (btn.disabled) return;
    btn.disabled = true;
    let steps = p.steps;
    let tipText = '';
    if (!steps?.length && p.src === 'ai') {
      btn.innerHTML = '<span class="loader"></span>Solving';
      try {
        const r = await ai('solve', { question: p.q, answer: p.a });
        steps = r.steps; tipText = r.tip; p.steps = steps;
      } catch (e) { toast(e.message, 'bad'); btn.disabled = false; btn.innerHTML = `${icon('eye')}Show solution`; return; }
    }
    btn.innerHTML = `${icon('eye')}Solution shown`;
    const sol = h(`<div class="sol"><p class="eyebrow">Step by step</p>${stepsHtml({ ...p, steps })}${tipText ? `<div class="hint-box" style="margin-top:10px">${icon('lightbulb')}<span class="rich">${rich(tipText)}</span></div>` : ''}<p class="tip" style="margin-top:6px">Answer: <span class="rich">${answerHtml(p)}</span></p></div>`);
    out.append(sol);
    revealSteps(sol);
  }
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'check') doCheck();
    if (a === 'hint') {
      const btn = e.target.closest('button'); btn.disabled = true;
      const hint = p.hint || (p.steps?.[0] ? `Start like this: ${p.steps[0]}` : 'Write down what you know and what you need to find.');
      const hb = h(`<div class="hint-box">${icon('lightbulb')}<span class="rich">${rich(hint, { trusted: p.src !== 'ai' })}</span></div>`);
      out.prepend(hb);
      animate(hb, { opacity: [0, 1], y: [-6, 0], duration: 350, ease: 'outExpo' });
    }
    if (a === 'solve') { if (!done) peeked = true; showSolution(); }
    if (a === 'more') onMore(el);
    if (a === 'board') {
      e.preventDefault();
      store.set('whiteboard:handoff', { q: p.q, trusted: p.src !== 'ai', a: p.a });
      location.href = '/whiteboard';
    }
  });
  return el;
}
const diffBadge = (d) => `<span class="diff" data-d="${d}" title="${['', 'Easy', 'Medium', 'Hard'][d]}"><i></i><i></i><i></i></span><span class="faint" style="font-size:12.5px">${['', 'Easy', 'Medium', 'Hard'][d] || ''}</span>`;

function renderScore() { $('#score').textContent = score.tried ? `${score.right}/${score.tried} correct` : ''; }
function staggerIn(nodes) {
  if (reduced) return;
  animate(nodes, { opacity: [0, 1], y: [16, 0], delay: stagger(60), duration: 600, ease: 'outExpo' });
}

function showSkeleton() {
  if (mode !== 'ai') return;
  body.innerHTML = `<div class="set-head"><div class="skeleton" style="width:260px;height:34px"></div></div><div class="pgrid">${[0, 1, 2].map(() => `<div class="card pcard"><div class="skeleton" style="width:90px;height:14px;margin-bottom:14px"></div><div class="skeleton" style="width:70%;height:20px;margin-bottom:10px"></div><div class="skeleton" style="width:40%;height:20px;margin-bottom:18px"></div><div class="skeleton" style="width:320px;height:42px"></div></div>`).join('')}</div>`;
}

function renderAi(animateIn = false) {
  score = { right: 0, tried: 0 }; renderScore();
  if (!aiSet?.problems?.length) {
    body.innerHTML = `<div class="empty-art">
      <div><h2>Your problems show up here.</h2><p>Tell the generator what you're working on. Every problem comes with a hint and a worked solution.</p>
      <div class="sample"><div>"Problems like <b>2(x−3) = 4x + 8</b>"</div><div>"Harder <b>factoring</b> problems"</div><div>"10 mixed <b>SOH-CAH-TOA</b> word problems"</div></div>
      <p style="margin-top:28px"><button class="btn" id="go-bank">${icon('book')}Or browse ${(COURSES.reduce((s, c) => s + c.units.reduce((a, u) => a + u.topics.length, 0), 0) * 14).toLocaleString()} prebuilt problems</button></p></div></div>`;
    $('#go-bank').addEventListener('click', () => setMode('bank'));
    return;
  }
  const probs = aiSet.problems.map(fromAi);
  body.innerHTML = `<div class="set-head"><h2>${esc(aiSet.title)}</h2><span class="faint">${probs.length} problems</span></div><div class="pgrid"></div>`;
  const grid = $('.pgrid', body);
  probs.forEach((p, i) => grid.append(card(p, i + 1)));
  const more = h(`<button class="btn btn-block" style="margin-top:16px">${icon('plus')}Make more like these</button>`);
  more.addEventListener('click', () => { input.value = 'Make more like these, a little harder.'; send(); });
  body.append(more);
  if (animateIn) staggerIn([$('.set-head', body), ...$$('.pcard', body)]);
}

// Bank -----------------------------------------------------------------------
const bc = $('#bank-course'), bt = $('#bank-topic');
bc.innerHTML = COURSES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
function fillTopics() {
  const c = courseById(bankSel.course) || COURSES[0];
  bt.innerHTML = c.units.map((u, ui) => `<optgroup label="Unit ${ui + 1} · ${esc(u.title)}">${u.topics.map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</optgroup>`).join('');
  if (!topicById(bankSel.topic) || topicById(bankSel.topic).course.id !== c.id) bankSel.topic = c.units[0].topics[0].id;
  bt.value = bankSel.topic;
  bc.value = c.id;
}
bc.addEventListener('change', () => { bankSel.course = bc.value; bankSel.topic = ''; fillTopics(); renderBank(true); });
bt.addEventListener('change', () => { bankSel.topic = bt.value; renderBank(true); });

function renderBank(animateIn = false) {
  store.set('practice:topic', bankSel);
  score = { right: 0, tried: 0 }; renderScore();
  const t = topicById(bankSel.topic);
  const list = bank(t);
  const shown = list.filter((p) => !bankSel.diff || p.d === bankSel.diff);
  body.innerHTML = `<div class="set-head"><div><p class="eyebrow">${esc(t.course.name)} · Unit ${t.unit + 1}</p><h2>${esc(t.title)}</h2></div><span class="faint">${list.length} problems</span></div>
    <div class="rich muted" style="margin:-4px 0 18px;max-width:720px">${rich(t.summary, { trusted: true })}</div>
    <div class="bank-filter"><div class="seg" id="diff-seg">${['All', 'Easy', 'Medium', 'Hard'].map((l, i) => `<button data-value="${i}" class="${bankSel.diff === i ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="pgrid"></div>`;
  segmented($('#diff-seg'), (v) => { bankSel.diff = +v; renderBank(true); });
  const grid = $('.pgrid', body);
  shown.forEach((p, i) => grid.append(card(p, list.indexOf(p) + 1, {
    onMore: (el) => {
      const np = fresh(t, p.d);
      const c = card(np, '+');
      el.after(c);
      staggerIn([c]);
    }
  })));
  if (animateIn) staggerIn([...$$('.pcard', body)].slice(0, 6));
}

// Mode switch ------------------------------------------------------------------
const seg = segmented($('#mode-seg'), (v) => setMode(v));
function setMode(m, animateIn = true) {
  mode = m;
  seg.set(m);
  $('#bank-picks').hidden = m !== 'bank';
  $('#work').scrollTop = 0;
  if (m === 'bank') { fillTopics(); renderBank(animateIn); } else renderAi(animateIn);
}

// Deep link: ?topic=alg1.slope opens the bank there.
const qp = new URLSearchParams(location.search);
if (qp.get('topic') && topicById(qp.get('topic'))) { const t = topicById(qp.get('topic')); bankSel = { course: t.course.id, topic: t.id, diff: 0 }; mode = 'bank'; }
if (qp.get('q')) input.value = qp.get('q');
renderLog();
setMode(mode, true);
