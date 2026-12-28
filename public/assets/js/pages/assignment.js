// One assignment, as a student: read about it, do it, see the results.
import { initPage, $, $$, h, icon, esc, toast, confirmDialog, store, fmtTime, me } from '../ui.js';
import { api } from '../api.js';
import { answerWidget } from '../problem.js';
import { rich } from '../math.js';
import { topicById } from '../topics/index.js';
import { flush } from '../track.js';
import { KINDS, pts, points, percent, dateTime, dueText, qText, answerText, stepsText, givenText, markIcon, pagesHtml, loadPages } from '../work.js';

initPage('assignment');
const view = $('#view'), id = new URLSearchParams(location.search).get('id') || '';
const url = `/api/assignments?id=${encodeURIComponent(id)}`, BACKUP = `asg:${id}`;
const post = (body) => api('/api/assignments', { body: { id, ...body } });
const back = `<a class="back" href="/dashboard">${icon('chevron', 'icon-flip')}My work</a>`;
let D, W = null; // W: the try being worked on

async function load(which) {
  try { D = await api(url + (which == null ? '' : `&try=${which}`), { method: 'GET' }); } catch (e) {
    view.replaceChildren(h(`<div class="empty"><h3>Couldn't open this</h3><p>${esc(e.message)}</p><p style="margin-top:16px"><a class="btn" href="/dashboard">My work</a></p></div>`));
    return;
  }
  document.title = `${D.a.title} · Quotient`;
  // The server pauses the AI during a quiz or test; this pauses checking on the device too.
  if (D.open && D.a.noai) store.set('ai-paused', D.open.deadline || Date.now() + 3 * 3600_000); else if (watched()) store.del('ai-paused');
  if (D.open) work(); else if (D.a.kind === 'learn') learn(); else if (D.tries.length) results(); else intro();
}
const head = (sub) => `<header class="page-head"><div>${back}<p class="eyebrow">${KINDS[D.a.kind]}, ${esc(D.a.class)}</p><h1 class="display">${esc(D.a.title)}</h1><p class="muted">${sub}</p></div></header>`;
const watched = () => ['quiz', 'test'].includes(D.a.kind);
const LATER = { submit: 'right after you turn it in', due: 'after the due date', release: 'when your teacher releases them', never: '' };

function intro() {
  const a = D.a, soon = a.opens && D.now < a.opens;
  const rows = [['Questions', `${a.n}, worth ${points(a.pts)}`], ['Due', a.due ? `${dateTime(a.due)}${a.late ? (a.penalty ? `. Late work loses ${a.penalty}%.` : '. Late work is accepted.') : ''}` : 'No due date'], ['Time limit', a.limit ? `${a.limit} minutes, starting when you press Start. It keeps running if you close the page.` : 'None'], ['Tries', a.tries > 1 ? `${a.tries}. Your ${a.keep === 'last' ? 'last' : 'best'} one counts.` : '1'], ['Results', D.later === 'never' ? 'Your teacher will share them.' : `You see them ${LATER[D.later]}.`]];
  view.innerHTML = `${head(`From ${esc(a.teacher)}`)}<div class="card panel intro">${a.note ? `<p class="note-in">${esc(a.note)}</p>` : ''}<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${watched() ? `<p class="notice">${icon('eye')}Your teacher can see how many times you leave this page while you work.${a.noai ? ' AI help on this site is paused until you turn it in.' : ''}</p>` : ''}
    ${D.excused ? '<p class="notice">You\'re excused from this one.</p>' : soon ? `<p class="notice">${icon('clock')}Opens ${dateTime(a.opens)}.</p>` : D.closed ? '<p class="notice">The due date has passed and late work is not accepted. Ask your teacher if you need more time.</p>' : D.canStart ? '<button class="btn btn-primary btn-lg" id="start">Start</button>' : ''}</div>`;
  $('#start')?.addEventListener('click', start);
}
async function start(e) {
  e.currentTarget.disabled = true;
  try { await post({ action: 'start' }); await load(); scrollTo(0, 0); } catch (x) { toast(x.message, 'bad'); load(); }
}

// ── Working ──────────────────────────────────────────────────────────────
function work() {
  const a = D.a, o = D.open, kept = store.get(BACKUP);
  // Answers this browser couldn't send last time win over the saved copy.
  const given = kept?.n === o.n ? kept.given : [...o.given];
  W = { n: o.n, given: Array.from({ length: o.qs.length }, (_, i) => given[i] || ''), away: Math.max(o.away || 0, kept?.n === o.n ? kept.away || 0 : 0), end: o.deadline, skew: Date.now() - D.now, dirty: kept?.n === o.n, timer: 0, sending: null, done: false };
  view.innerHTML = `<div class="do-bar"><div class="container do-in"><b class="do-title">${esc(a.title)}</b><span class="do-state" id="state" role="status">Saved</span><span class="spacer"></span><span class="faint" id="count"></span>${o.deadline ? `<span class="do-time" id="time" role="timer"></span>` : ''}<button class="btn btn-primary btn-sm" id="in">Turn in</button></div></div>
    ${a.note ? `<p class="card note-in">${esc(a.note)}</p>` : ''}
    <div class="${a.pages.length ? 'with-sheet' : 'no-sheet'}">${a.pages.length ? `<div class="sheets">${pagesHtml(a.pages)}</div>` : ''}<ol class="b-list" id="qs"></ol></div>
    <div class="do-end"><button class="btn btn-primary btn-lg" id="in2">Turn in</button></div>`;
  o.qs.forEach((x, k) => $('#qs').append(question(x, k)));
  loadPages(view, id);
  count(); tick();
  if (o.deadline) W.clock = setInterval(tick, 500);
  if (W.dirty) queue(100);
  $$('#in, #in2').forEach((b) => b.addEventListener('click', () => turnIn()));
}
function question(x, k) {
  const el = h(`<li class="card b-q"><div class="b-top"><span class="b-n">${k + 1}</span><span class="spacer"></span><span class="faint">${points(x.pts)}</span></div>${qText(x)}<div class="ans"></div>${x.hint ? `<details class="how"><summary>Hint</summary><p class="rich">${rich(x.hint, { trusted: true })}</p></details>` : ''}</li>`), box = $('.ans', el), was = W.given[x.i];
  const set = (v) => { if (W.given[x.i] === v) return; W.given[x.i] = v; W.dirty = true; backup(); count(); queue(); };
  if (x.mode === 'written') {
    box.innerHTML = `<textarea class="textarea" rows="5" maxlength="5000" aria-label="Your answer to question ${k + 1}" placeholder="Write your answer"></textarea>`;
    $('textarea', box).value = was; $('textarea', box).addEventListener('input', (e) => set(e.target.value));
    return el;
  }
  const w = answerWidget({ src: x.src === 'bank' ? undefined : 'ai', choices: x.choices.map((c) => c.t), ans: { type: x.like || 'num' } }, { mode: x.mode === 'choice' ? 'mcq' : 'input', onChange: () => { if (w.kind === 'mcq') { const b = $('.choice.selected', w.el); set(b ? String(x.choices[+b.dataset.i].id) : ''); } else set(w.value().trim()); } });
  box.append(w.el);
  if (w.kind === 'mcq') { const i = x.choices.findIndex((c) => String(c.id) === was); if (i >= 0) $$('.choice', w.el)[i].click(); }
  else { const i = $('input', w.el); i.setAttribute('aria-label', `Your answer to question ${k + 1}`); i.maxLength = 300; if (!x.like) i.placeholder = 'Type your answer'; if (was) { i.value = was; i.dispatchEvent(new Event('input')); } }
  return el;
}
const answered = () => W.given.filter((g) => g.trim()).length;
const count = () => { $('#count').textContent = `${answered()} of ${W.given.length} answered`; };
const backup = () => store.set(BACKUP, { n: W.n, given: W.given, away: W.away });
const say = (t, bad) => { const el = $('#state'); if (el) { el.textContent = t; el.classList.toggle('bad', !!bad); } };
function queue(ms = 1500) { clearTimeout(W.timer); say('Saving…'); W.timer = setTimeout(send, ms); }
function send() {
  if (!W || W.done || !W.dirty) return W?.sending;
  if (W.sending) return W.sending.then(send);
  W.dirty = false;
  const w = W;
  w.sending = post({ action: 'save', n: w.n, given: w.given, away: w.away }).then(() => { if (!w.dirty) { store.del(BACKUP); say('Saved'); } }, (e) => {
    if (/already turned in|Time is up/.test(e.message)) { if (!w.done) { w.done = true; clearInterval(w.clock); store.del(BACKUP); toast(e.message); load(); } return; }
    w.dirty = true; say('Not saved. Trying again…', true); w.timer = setTimeout(send, 5000);
  }).finally(() => { w.sending = null; });
  return w.sending;
}
function tick() {
  if (!W?.end || W.done) return;
  const left = (W.end - (Date.now() - W.skew)) / 1000, el = $('#time');
  el.textContent = left > 86400 ? '' : fmtTime(left); el.classList.toggle('low', left < 60);
  if (left < 300 && left > 60 && !W.warned) { W.warned = 1; if (D.a.limit > 10) toast('5 minutes left.'); }
  if (left <= 0) { toast("Time's up. Turning in your work."); turnIn(true); }
}
async function turnIn(auto = false) {
  if (!W || W.done) return;
  const blank = W.given.length - answered();
  if (!auto && !await confirmDialog('Turn it in?', blank ? `${blank} ${blank === 1 ? 'question has' : 'questions have'} no answer yet.` : 'You answered every question.', 'Turn in')) return;
  if (!W || W.done) return;
  W.done = true; clearTimeout(W.timer);
  $$('#in, #in2').forEach((b) => { b.disabled = true; });
  say('Turning in…');
  for (let k = 0; ; k++) {
    try { await W.sending; await post({ action: 'submit', n: W.n, given: W.given, away: W.away, auto }); break; } catch (e) {
      if (k === 3) { W.done = false; say('Not turned in', true); $$('#in, #in2').forEach((b) => { b.disabled = false; }); return toast(`${e.message} Your answers are still here. Try again.`, 'bad', 6000); }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  clearInterval(W.clock); W = null; store.del(BACKUP);
  await load(); scrollTo(0, 0);
}
document.addEventListener('visibilitychange', () => {
  if (!W || W.done || !document.hidden) return;
  if (watched()) { W.away++; W.dirty = true; }
  if (W.dirty) { backup(); clearTimeout(W.timer); W.dirty = false; const w = W; fetch('/api/assignments', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'save', n: w.n, given: w.given, away: w.away }) }).then((r) => { if (r.ok && !w.dirty) { store.del(BACKUP); say('Saved'); } else w.dirty = true; }).catch(() => { w.dirty = true; }); }
});
addEventListener('online', () => { if (W?.dirty) queue(100); });

// ── Results ──────────────────────────────────────────────────────────────
function results() {
  const a = D.a, r = D.review, t = r ? D.tries.find((x) => x.n === r.n) : null;
  const why = D.visible !== 'none' ? '' : D.later === 'never' ? 'Your teacher will share the results.' : `You'll see your results ${LATER[D.later]}.`;
  view.innerHTML = `${head(`Turned in ${dateTime(D.tries.at(-1).end)}${D.tries.at(-1).late ? ', late' : ''}.`)}
    <section class="card panel intro">${a.score ? `<p class="big-score">${percent(a.score.p, a.score.m)}<small>${pts(a.score.p)} of ${points(a.score.m)}</small></p>${a.score.waiting ? `<p class="notice">${icon('clock')}Not final. Your teacher still has answers to grade.</p>` : ''}${a.wasLate && a.penalty ? `<p class="muted">${a.penalty}% was taken off because it was late.</p>` : ''}` : `<h2>${D.excused ? "You're excused from this one." : 'Turned in.'}</h2><p class="muted">${why}</p>`}
      ${D.comment ? `<blockquote class="note-in"><b>${esc(a.teacher)}</b><br>${esc(D.comment)}</blockquote>` : ''}
      ${D.canStart ? `<div class="row row-wrap"><button class="btn btn-primary" id="start">${icon('refresh')}Try again</button><span class="muted">${D.tries.length} of ${a.tries} tries used. ${a.keep === 'last' ? 'Your last try counts.' : 'Your best try counts.'}</span></div>` : ''}</section>
    ${r ? `${D.tries.length > 1 ? `<div class="seg" id="tries">${D.tries.map((x) => `<button data-n="${x.n}" class="${x.n === r.n ? 'on' : ''}">Try ${x.n + 1}: ${pts(x.pts)}</button>`).join('')}</div>` : ''}${t?.auto ? '<p class="muted">Time ran out on this try.</p>' : ''}
    <div class="${a.pages.length ? 'with-sheet' : 'no-sheet'}">${a.pages.length ? `<div class="sheets">${pagesHtml(a.pages)}</div>` : ''}<ol class="b-list">${r.qs.map((x, k) => `<li class="card b-q"><div class="b-top">${markIcon(x.mark, x.pts)}<b>Question ${k + 1}</b><span class="spacer"></span><span class="faint">${x.mark == null ? 'Not graded yet' : `${pts(x.mark)} of ${pts(x.pts)}`}</span></div>${qText(x)}<p class="b-ans">Your answer: <span class="rich">${givenText(x)}</span></p>${x.answer && (x.mark == null || x.mark < x.pts) ? `<p class="b-ans">${x.mode === 'written' ? 'Sample answer' : 'Right answer'}: <span class="rich">${answerText(x)}</span></p>` : ''}${stepsText(x)}</li>`).join('')}</ol></div>` : ''}`;
  loadPages(view, id);
  $('#start')?.addEventListener('click', start);
  $('#tries')?.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) load(b.dataset.n); });
}
function learn() {
  const a = D.a;
  view.innerHTML = `${head(`From ${esc(a.teacher)}. ${dueText(a.due, D.now)}.`)}<section class="card panel intro">${a.note ? `<p class="note-in">${esc(a.note)}</p>` : ''}${D.comment ? `<blockquote class="note-in">${esc(D.comment)}</blockquote>` : ''}<p class="muted">Finish each topic in Learn by reaching the top of its climb.</p>
    <ul class="weak">${a.topics.map((t, i) => `<li><span><b>${esc(topicById(t)?.title || t)}</b><small>${D.quarters[i]} of 4 filled in</small></span><a class="btn btn-sm ${D.quarters[i] === 4 ? '' : 'btn-primary'}" href="/learn?topic=${encodeURIComponent(t)}">${D.quarters[i] === 4 ? 'Done' : D.quarters[i] ? 'Keep going' : 'Start'}</a></li>`).join('')}</ul></section>`;
}

if (!me) location.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
else if (me.role !== 'student') view.replaceChildren(h('<div class="empty"><h3>This page is for students</h3><p><a class="btn" href="/dashboard" style="margin-top:14px">My classes</a></p></div>'));
else flush().catch(() => {}).then(() => load());
