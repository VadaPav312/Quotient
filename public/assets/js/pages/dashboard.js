// My progress (students) and My classes (teachers).
import { initPage, tellApp, $, $$, h, icon, esc, toast, modal, confirmDialog, copyText, store } from '../ui.js';
import { api } from '../api.js';
import { COURSES, courseById, topicById } from '../topics/index.js';
import { flush } from '../track.js';
import { report, pct, mins, plural, ago, level, topicName, unitKey, subjects, nextIn, NEEDS } from '../report.js';
import { getForesight, outlook, upcoming } from '../foresight.js';
import { dueText, pts, KINDS } from '../work.js';
import { downloadCsv } from '../csv.js';
import { assignmentsTab, gradebookTab, assignmentPage, studentWork } from './results.js';
import { builder } from './build.js';

initPage('dashboard');
const view = $('#view'), DAY = 864e5;
const get = (q = '') => api(`/api/classes${q}`, { method: 'GET' });
const post = (body) => api('/api/classes', { body });
const loading = () => { view.innerHTML = '<div class="empty"><span class="loader" aria-label="Loading"><i></i><i></i><i></i></span></div>'; };
const failed = (e, again) => { view.replaceChildren(h(`<div class="empty"><h3>Couldn't load this</h3><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn">Try again</button></p></div>`)); $('button', view).addEventListener('click', again); };
// Asks in a dialog, keeps it open with the reason if the server says no.
function ask({ title, fields, ok, width = 440, run }) {
  return modal({
    title, width, body: `<form class="stack">${fields}<p class="form-error" role="alert" hidden></p><button class="btn btn-primary btn-lg btn-block">${ok}</button></form>`,
    onMount: (el, close) => $('form', el).addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('button.btn-primary', el), err = $('.form-error', el);
      b.disabled = true; err.hidden = true;
      try { close(await run(el)); } catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; }
    })
  });
}

// ── Student ──────────────────────────────────────────────────────────────
async function student() {
  loading();
  let d;
  try { await flush().catch(() => {}); d = await api('/api/account', { method: 'GET' }); } catch (e) { return failed(e, student); }
  view.innerHTML = `<header class="page-head"><div><p class="eyebrow">My work</p><h1 class="display">${esc(d.user.name)}</h1></div>
    <button class="btn" id="join">${icon('plus')}Join a class</button></header>
    <div id="inv"></div><div id="live"></div><div id="todo"></div><h2 class="h-sec">My progress</h2><div id="mine"></div><div id="rep"></div>`;
  drawInvites(d.invites);
  api('/api/live', { body: { action: 'mine' } }).then(({ live }) => { $('#live').innerHTML = live.map((g) => `<div class="card invite"><p><b>${esc(g.title)} is live now.</b><br><span class="muted">Your teacher is waiting for you.</span></p><a class="btn btn-accent" href="/live?code=${esc(g.code)}">Join in</a></div>`).join(''); }).catch(() => {});
  drawWork(d.work, d.now, d.classes);
  $('#mine').innerHTML = d.classes.length ? `<ul class="my-classes">${d.classes.map((c) => `<li class="card"><span><b>${esc(c.name)}</b><small>${esc(c.teacher)}</small>${c.note ? `<small class="c-note">${esc(c.note)}</small>` : ''}</span><button class="btn btn-sm btn-ghost" data-leave="${esc(c.id)}">Leave</button></li>`).join('')}</ul>` : '';
  $('#rep').append(report(d.progress));
  $('#join').addEventListener('click', () => join());
  $('#mine').addEventListener('click', async (e) => {
    const id = e.target.closest('[data-leave]')?.dataset.leave;
    if (!id) return;
    const c = d.classes.find((x) => x.id === id);
    if (!await confirmDialog(`Leave ${c.name}?`, `${c.teacher} will no longer see your progress. You can join again with the class code.`, 'Leave class', true)) return;
    try { await post({ action: 'leave', id }); toast('You left the class.', 'good'); student(); } catch (x) { toast(x.message, 'bad'); }
  });
}
function drawInvites(list) {
  if (!list.length) return;
  $('#inv').innerHTML = list.map((v) => (v.hidden ? `<div class="card invite"><p><b>A teacher invited you to a class.</b><br><span class="muted">Confirm your email address first: open the link we emailed you, then sign out and in again.</span></p></div>`
    : `<div class="card invite"><p><b>${esc(v.teacher)} invited you to ${esc(v.name)}.</b></p><div class="row"><button class="btn btn-ghost" data-no="${esc(v.id)}">No thanks</button><button class="btn btn-primary" data-yes="${esc(v.id)}">See and join</button></div></div>`)).join('');
  $('#inv').addEventListener('click', async (e) => {
    const yes = e.target.closest('[data-yes]')?.dataset.yes, no = e.target.closest('[data-no]')?.dataset.no;
    if (yes) confirmJoin({ ...list.find((v) => v.id === yes), invite: yes });
    if (no) { try { await post({ action: 'decline', id: no }); student(); } catch (x) { toast(x.message, 'bad'); } }
  });
}
// Assigned work: what still needs doing first, then what's finished.
function drawWork(list, now, joined) {
  const el = $('#todo');
  tellApp({ type: 'due', items: list.filter((w) => w.due > now && !(w.opens > now) && ['new', 'open'].includes(w.status)).map(({ id, title, due }) => ({ id, title, due })) }).catch(() => {});
  if (!joined.length) return;
  const past = (w) => w.due && now > w.due, over = (w) => past(w) && !w.late;
  const isDone = (w) => ['done', 'review', 'excused'].includes(w.status) && !w.going;
  const todo = list.filter((w) => !isDone(w) && !over(w)).sort((a, b) => (a.due || 9e15) - (b.due || 9e15)), rest = list.filter((w) => !todo.includes(w));
  const row = (w) => {
    const soon = w.opens && now < w.opens, status = w.status === 'excused' ? '<span class="tag few">Excused</span>' : w.score && w.kind !== 'learn' ? `<b>${pts(w.score.p)}/${pts(w.score.m)}</b><small>${w.score.waiting ? 'not final yet' : pct(w.score.p, w.score.m)}</small>` : isDone(w) ? '<span class="tag few">Turned in</span>' : over(w) ? '<span class="tag low">Missed</span>' : w.kind === 'learn' && w.score ? `<b>${pct(w.score.p, w.score.m)}</b><small>done</small>` : '';
    return `<li><a class="card work-row s" href="/assignment?id=${encodeURIComponent(w.id)}"><span class="wr-main"><b>${esc(w.title)}</b><small>${KINDS[w.kind]}, ${esc(w.class)}</small></span><span class="wr-due ${past(w) && !isDone(w) && !over(w) ? 'late' : ''}">${soon ? `Opens ${new Date(w.opens).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}` : isDone(w) ? '' : dueText(w.due, now)}${w.limit && !isDone(w) ? `<small>${w.limit} minutes</small>` : ''}</span><span class="wr-num">${status}</span><span class="wr-flag">${isDone(w) || over(w) || soon ? '' : `<span class="go">${w.status === 'open' || w.going ? 'Keep going' : 'Start'}${icon('chevron')}</span>`}</span></a></li>`;
  };
  el.innerHTML = `<h2 class="h-sec">To do</h2>${todo.length ? `<ul class="work-list">${todo.map(row).join('')}</ul>` : '<div class="card empty small"><p>Nothing due. Nice.</p></div>'}${rest.length ? `<details class="how past" ${todo.length ? '' : 'open'}><summary>Finished and past (${rest.length})</summary><ul class="work-list">${rest.map(row).join('')}</ul></details>` : ''}`;
}
async function join(code = '') {
  const p = await ask({
    title: 'Join a class', ok: 'Next', fields: `<div class="field"><label for="code">Class code from your teacher</label><input class="input input-mono code-in" id="code" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC2DEF" value="${esc(code)}"></div>`,
    run: async (el) => { const c = $('#code', el).value; const { preview } = await post({ action: 'join', code: c }); return { ...preview, code: c }; }
  });
  if (p) confirmJoin(p);
}
async function confirmJoin(p) {
  const yes = await modal({
    title: `Join ${p.name}?`, width: 460,
    body: `<p><b>${esc(p.teacher)}</b> will be able to see:</p><ul class="plain"><li>your name and email</li><li>assignments you turn in, with your answers</li><li>how you do in Learn, Practice and Tests</li><li>when you were active and for how long</li></ul><p class="muted">They can't see your password, whiteboards, flashcards or AI chats. You can leave at any time.</p>`,
    actions: [{ label: 'Cancel', value: false, cls: 'btn-ghost' }, { label: 'Join class', value: true, cls: 'btn-primary' }]
  });
  if (!yes) return;
  try { const r = await post({ action: 'join', code: p.code, invite: p.invite, confirm: true }); toast(`You joined ${r.name}.`, 'good'); student(); } catch (e) { toast(e.message, 'bad'); }
}

// ── Teacher ──────────────────────────────────────────────────────────────
const courseOptions = (v = '') => `<option value="">Any course</option>${COURSES.map((c) => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}`;
const classFields = (c = {}) => `<div class="field"><label for="cn">Class name</label><input class="input" id="cn" maxlength="60" required placeholder="Period 3, Algebra 1" value="${esc(c.name || '')}"></div><div class="field"><label for="cc">Course</label><select class="select" id="cc">${courseOptions(c.course)}</select></div>`;
const joinLink = (c) => `${location.origin}/dashboard?join=${c.code}`;

async function classes() {
  loading();
  let list;
  try { ({ classes: list } = await get()); } catch (e) { return failed(e, classes); }
  view.innerHTML = `<header class="page-head"><div><p class="eyebrow">Teacher</p><h1 class="display">My classes</h1></div><button class="btn btn-primary" id="new">${icon('plus')}New class</button></header>
    ${list.length ? `<div class="class-grid">${list.map((c) => { const co = courseById(c.course); return `<a class="card class-card" href="#/c/${c.id}" style="--c:${co ? co.color : 'var(--ink)'}"><span class="faint">${co ? esc(co.name) : 'Any course'}</span><h2>${esc(c.name)}</h2><span class="row row-between"><span>${plural(c.students, 'student')}</span><span class="mono code-sm">${c.closed ? 'Closed' : c.code}</span></span></a>`; }).join('')}</div>`
      : `<div class="card empty"><h3>Make your first class</h3><p style="max-width:460px;margin:0 auto">You get a code to put on the board. Students sign in, type the code, and their work shows up here on your computer.</p></div>`}`;
  $('#new').addEventListener('click', async () => {
    const r = await ask({ title: 'New class', ok: 'Create class', fields: classFields(), run: (el) => post({ action: 'create', name: $('#cn', el).value, course: $('#cc', el).value }) });
    if (r) location.hash = `#/c/${r.class.id}`;
  });
}

let sort = { by: 'name', dir: 1 }, tab = 'work', open = null; // open: { class, students, invited, book }
const seen = (s) => s.last && Date.now() - s.last < 7 * DAY;
const COLS = [
  ['name', 'Student', (s) => s.name.split(' ').slice(-1)[0].toLowerCase() + s.name.toLowerCase()], ['last', 'Last active', (s) => s.last], ['week', 'This week', (s) => s.week[0]], ['time', 'Time', (s) => s.week[2]],
  ['right', 'Right, all time', (s) => (s.attempts ? s.correct / s.attempts : -1)], ['done', 'Topics finished', (s) => finished(s)], ['test', 'Test average', (s) => s.testAvg ?? -1]
];
const finished = (s, course = open?.class.course) => (course ? s.mastered[course] || 0 : Object.values(s.mastered).reduce((a, b) => a + b, 0));

async function classPage(id) {
  loading();
  try { const [c, book] = await Promise.all([get(`?id=${encodeURIComponent(id)}`), api(`/api/assignments?class=${encodeURIComponent(id)}`, { method: 'GET' })]); open = { ...c, book }; } catch (e) { return failed(e, () => classPage(id)); }
  renderClass();
}
function renderClass() {
  const { class: c, students: ss } = open, co = courseById(c.course);
  const act = ss.filter(seen).length, wk = ss.reduce((a, s) => [a[0] + s.week[0], a[1] + s.week[1], a[2] + s.week[2]], [0, 0, 0]);
  view.innerHTML = `<header class="page-head"><div><a class="back" href="#/">${icon('chevron', 'icon-flip')}My classes</a><h1 class="display">${esc(c.name)}</h1><p class="muted">${co ? esc(co.name) : 'Any course'}, ${plural(ss.length, 'student')}</p></div>
      <div class="row row-wrap"><a class="btn btn-accent" href="/live?class=${encodeURIComponent(c.id)}">${icon('bolt')}Go live</a><button class="btn" id="refresh">${icon('refresh')}Refresh</button><button class="btn" id="edit">${icon('settings')}Settings</button></div></header>
    <section class="card code-card"><div><p class="muted">${c.closed ? 'This class is closed to new students.' : 'Students sign in, choose "Join a class" and enter'}</p>${c.closed ? '' : `<p class="code">${c.code}</p>`}</div>${c.closed ? '' : `<div class="row row-wrap"><button class="btn btn-primary" id="add">${icon('plus')}Add students</button><button class="btn" data-copy="${c.code}">${icon('copy')}Copy code</button><button class="btn" data-copy="${esc(joinLink(c))}">${icon('link')}Copy join link</button></div>`}</section>
    ${ss.length ? `<dl class="kpis card"><div class="kpi"><dd>${act}<small> of ${ss.length}</small></dd><dt>active this week</dt></div><div class="kpi"><dd>${wk[0].toLocaleString()}</dd><dt>questions this week</dt></div><div class="kpi"><dd>${pct(wk[1], wk[0])}</dd><dt>right this week</dt></div><div class="kpi"><dd>${mins(wk[2])}</dd><dt>active this week, all students</dt></div></dl>` : ''}
    <div class="seg" id="tabs" role="tablist">${[['work', 'Assignments'], ['book', 'Gradebook'], ['students', 'Students'], ['ahead', 'Looking ahead'], ['topics', 'Hardest topics'], ['grid', 'Topic grid']].map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div><div id="tab"></div>`;
  $('#refresh').addEventListener('click', () => classPage(c.id));
  $('#edit').addEventListener('click', () => editClass(c));
  $('#add')?.addEventListener('click', addStudents);
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(b.dataset.copy)));
  $('#tabs')?.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (!t) return; tab = t.dataset.tab; $$('#tabs button').forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); }); drawTab(); });
  drawTab();
}
function drawTab() {
  const el = $('#tab');
  el.onclick = null;
  if (tab === 'work') return assignmentsTab(el, open.book, open.class.id);
  if (tab === 'book') return gradebookTab(el, open.book, open.class);
  if (tab !== 'students' && !open.students.length) { el.innerHTML = '<div class="card empty"><h3>Waiting for students</h3><p>Topics show up here once students have joined and answered questions.</p></div>'; return; }
  ({ students: roster, ahead, topics: hardest, grid })[tab]();
}
// Emails from a list, a spreadsheet column or "Name <email>" lines.
async function addStudents() {
  const c = open.class;
  const r = await ask({
    title: 'Add students', ok: 'Invite', width: 500,
    fields: `<div class="field"><label for="em">Student email addresses</label><textarea class="textarea" id="em" rows="6" placeholder="maya@school.org&#10;jordan@school.org"></textarea><p class="tip">Paste a whole list if you like. When a student signs in with that address, your invitation is on their page. They join with one click, after seeing what you'll be able to see.</p></div>`,
    run: (el) => post({ action: 'invite', id: c.id, emails: $('#em', el).value.match(/[^\s,;<>"']+@[^\s,;<>"']+/g) || [] })
  });
  if (!r) return;
  tab = 'students';
  await classPage(c.id);
  const text = `Join ${c.name} on Quotient: go to ${location.origin}/login, sign in with this email address, and accept the invitation. Or use this link: ${joinLink(c)}`;
  modal({ title: r.added ? `${plural(r.added, 'student')} invited` : 'No one new to invite', width: 480, body: `${r.already ? `<p class="muted">${plural(r.already, 'student')} on your list already joined.</p>` : ''}${r.skipped.length ? `<p class="muted">Skipped, not an email address: ${esc(r.skipped.join(', '))}</p>` : ''}${r.added ? `<p>We don't send emails, so tell your students:</p><textarea class="textarea" rows="4" readonly aria-label="Message for students" style="margin-top:10px">${esc(text)}</textarea>` : ''}`, actions: r.added ? [{ label: 'Close', value: true, cls: 'btn-ghost' }, { label: 'Copy message', cls: 'btn-primary', onClick: () => { copyText(text); return true; } }] : [] });
}
function invitedHtml() {
  return open.invited.length ? `<section class="card panel" style="margin-top:14px"><header><h2>Invited, not joined yet</h2></header><ul class="inv-list">${open.invited.map((e) => `<li><span>${esc(e)}</span><button class="btn btn-ghost btn-sm" data-uninvite="${esc(e)}">Take back</button></li>`).join('')}</ul></section>` : '';
}

function roster() {
  if (!open.students.length) {
    $('#tab').innerHTML = `<div class="card empty"><h3>Waiting for students</h3><p>Add them by email, put the code on the board, or send the join link. They appear here as they join.</p></div>${invitedHtml()}`;
    $('#tab').onclick = takeBack;
    return;
  }
  const { class: c, students } = open, val = COLS.find((x) => x[0] === sort.by)[2];
  const list = [...students].sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || (a.name < b.name ? -1 : 1); });
  $('#tab').innerHTML = `<div class="row row-between tab-head"><p class="muted">${plural(students.length, 'student')}</p><button class="btn" id="csv">${icon('download')}Export</button></div><div class="card table-wrap"><table class="table roster"><thead><tr>${COLS.map(([k, l], i) => `<th class="${i > 1 ? 'num' : ''}" aria-sort="${k === sort.by ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${l}<span aria-hidden="true">${k === sort.by ? (sort.dir > 0 ? '↑' : '↓') : ''}</span></button></th>`).join('')}</tr></thead>
    <tbody>${list.map((s) => `<tr data-href="#/c/${c.id}/${s.uid}"><td><a href="#/c/${c.id}/${s.uid}">${esc(s.name)}</a><small>${esc(s.email)}${s.verified ? '' : ' <span title="This student has not opened the link in the confirmation email, so the address might not be theirs">(unconfirmed)</span>'}</small></td><td>${ago(s.last)}${seen(s) ? '' : `<small class="quiet">${s.last ? 'Quiet this week' : 'Not started'}</small>`}</td><td class="num">${s.week[0] || '–'}${s.week[3] ? `<small>${plural(s.week[3], 'day')}</small>` : ''}</td><td class="num">${s.week[2] ? mins(s.week[2]) : '–'}</td><td class="num">${s.attempts ? `<span class="tag ${level(s.correct, s.attempts)}">${pct(s.correct, s.attempts)}</span><small>of ${s.attempts.toLocaleString()}</small>` : '–'}</td><td class="num">${finished(s)}</td><td class="num">${s.testN ? `${s.testAvg}%` : '–'}${s.testN ? `<small>${plural(s.testN, 'test')}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
    <p class="tip" style="margin-top:12px">Answers are checked in the student's browser, so treat these numbers as practice. Quizzes, tests and homework you assign are graded on the server.</p>${invitedHtml()}`;
  $('#csv').addEventListener('click', exportCsv);
  $('#tab').onclick = (e) => {
    if (e.target.closest('[data-uninvite]')) return takeBack(e);
    const k = e.target.closest('[data-sort]')?.dataset.sort;
    if (k) { sort = { by: k, dir: k === sort.by ? -sort.dir : k === 'name' ? 1 : -1 }; roster(); return $(`[data-sort="${k}"]`).focus(); }
    const r = e.target.closest('[data-href]');
    if (r && !e.target.closest('a') && !String(getSelection())) location.hash = r.dataset.href;
  };
}
async function takeBack(e) {
  const email = e.target.closest('[data-uninvite]')?.dataset.uninvite;
  if (!email) return;
  try { await post({ action: 'uninvite', id: open.class.id, email }); open.invited = open.invited.filter((x) => x !== email); drawTab(); } catch (x) { toast(x.message, 'bad'); }
}
// Topics the class misses most: at least 2 students and 10 answers, so one
// student's bad day doesn't top the list.
function hardest() {
  const { class: c, students } = open, all = {};
  for (const s of students) for (const [id, [n, k, x]] of Object.entries(s.topics)) {
    if (!topicById(id) || (c.course && !id.startsWith(`${c.course}.`))) continue;
    const t = all[id] ||= { n: 0, c: 0, x: 0, who: 0, low: [] };
    t.n += n; t.c += k; t.x += x; t.who++;
    if (n >= 5 && k / n < 0.6) t.low.push(s.name);
  }
  const list = Object.entries(all).filter(([, t]) => t.n >= 10 && t.who >= Math.min(2, students.length)).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n).slice(0, 15);
  $('#tab').onclick = null;
  $('#tab').innerHTML = list.length ? `<div class="card table-wrap"><table class="table"><thead><tr><th>Topic</th><th>Class right</th><th class="num">Answers</th><th class="num">Sure but wrong</th><th>Under 60%</th></tr></thead><tbody>${list.map(([id, t]) => `<tr><td><a href="/learn?topic=${id}">${esc(topicName(id))}</a><small>${esc(topicById(id).course.short)}, ${plural(t.who, 'student')}</small></td><td><span class="meter"><span class="bar"><i style="width:${(100 * t.c) / t.n}%"></i></span><b>${pct(t.c, t.n)}</b></span></td><td class="num">${t.n}</td><td class="num">${t.x || '–'}</td><td>${t.low.length ? `<span title="${esc(t.low.join(', '))}">${esc(t.low.slice(0, 3).join(', '))}${t.low.length > 3 ? ` and ${t.low.length - 3} more` : ''}</span>` : '–'}</td></tr>`).join('')}</tbody></table></div><p class="tip" style="margin-top:12px">Lowest first. "Sure but wrong" counts answers where students said they were sure: good topics to talk through in class.</p>`
    : '<div class="card empty"><h3>Not enough answers yet</h3><p>A topic shows here after at least 10 answers from 2 students.</p></div>';
}
// Who is likely to need help a month from now, and with what.
async function ahead() {
  const el = $('#tab'), { class: c, students } = open, mine = open;
  el.innerHTML = '<div class="skeleton" style="height:180px"></div>';
  let net;
  try { net = await getForesight(); } catch { el.innerHTML = '<div class="card empty"><p>The forecast could not load. Refresh to try again.</p></div>'; return; }
  mine.ahead ||= students.map((s) => ({ s, topics: outlook(net, s.log, unitKey), soon: upcoming(net, s.log, unitKey, nextIn(s.topics)) })).filter((x) => x.topics);
  if (tab !== 'ahead' || mine !== open) return;
  const ok = (t) => !c.course || t.id.startsWith(`${c.course}.`), rows = mine.ahead.map((x) => ({ s: x.s, topics: x.topics.filter(ok), soon: x.soon.filter((t) => ok(t) && t.later < NEEDS).slice(0, 2) })).filter((x) => x.topics.length), all = {}, share = (v) => `${Math.round(v * 100)}%`, tag = (v) => `<span class="tag ${v < 0.6 ? 'low' : v < 0.8 ? 'ok' : 'strong'}">${share(v)}</span>`;
  if (!rows.length) { el.innerHTML = '<div class="card empty"><h3>Not enough answers yet</h3><p>Each student needs about 10 answers before there is something to forecast.</p></div>'; return; }
  for (const { s, topics } of rows) for (const t of topics) { const a = all[t.id] ||= { sum: 0, n: 0, low: [] }; a.sum += t.later; a.n++; if (t.later < NEEDS) a.low.push(s.name); }
  const topics = Object.entries(all).filter(([, a]) => a.low.length).sort((a, b) => b[1].low.length - a[1].low.length || a[1].sum / a[1].n - b[1].sum / b[1].n).slice(0, 8), mean = (x) => x.topics.reduce((a, t) => a + t.later, 0) / x.topics.length;
  el.innerHTML = `<p class="muted" style="margin-bottom:12px">What each student is likely to get right a month from now, going by their recent answers. These are estimates from our own model, to help you plan, not grades.</p>
    <div class="card table-wrap"><table class="table"><thead><tr><th>Topic to reteach</th><th class="num">In a month</th><th>Likely to need help</th></tr></thead><tbody>${topics.length ? topics.map(([id, a]) => `<tr><td><a href="/learn?topic=${id}">${esc(topicName(id))}</a></td><td class="num">${tag(a.sum / a.n)}</td><td>${a.low.length} of ${a.n}<small>${esc(a.low.slice(0, 4).join(', '))}${a.low.length > 4 ? ` and ${a.low.length - 4} more` : ''}</small></td></tr>`).join('') : '<tr><td colspan="3">Nothing stands out. The class is holding up well.</td></tr>'}</tbody></table></div>
    <div class="card table-wrap" style="margin-top:14px"><table class="table"><thead><tr><th>Student</th><th class="num">In a month</th><th>Go back to</th><th>Could be hard next</th><th>Weakest unit</th></tr></thead><tbody>${rows.sort((a, b) => mean(a) - mean(b)).map((x) => { const low = x.topics.filter((t) => t.later < NEEDS).slice(0, 3), u = subjects(x.topics)[0]; return `<tr><td><a href="#/c/${c.id}/${x.s.uid}">${esc(x.s.name)}</a></td><td class="num">${tag(mean(x))}</td><td>${low.length ? low.map((t) => `${esc(topicName(t.id))} <span class="faint">${share(t.later)}</span>`).join('<br>') : 'Nothing yet'}</td><td>${x.soon.length ? x.soon.map((t) => `${esc(topicName(t.id))} <span class="faint">${share(t.later)}</span>`).join('<br>') : '–'}</td><td>${u ? `${esc(u.title)} <span class="faint">${share(u.later)}</span>` : '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function grid() {
  const { class: c, students } = open, co = courseById(c.course) || courseById(store.get('grid:course')) || COURSES[0];
  const busiest = co.units.map((u, i) => [i, students.reduce((s, x) => s + u.topics.reduce((a, t) => a + (x.topics[t.id]?.[0] || 0), 0), 0)]).sort((a, b) => b[1] - a[1])[0][0];
  const ui = open.unit?.[co.id] ?? busiest, u = co.units[ui], names = [...students].sort((a, b) => (COLS[0][2](a) < COLS[0][2](b) ? -1 : 1));
  $('#tab').onclick = null;
  $('#tab').innerHTML = `<div class="row row-wrap grid-pick">${c.course ? '' : `<select class="select" id="g-course" aria-label="Course">${COURSES.map((x) => `<option value="${x.id}" ${x === co ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`}<select class="select" id="g-unit" aria-label="Unit">${co.units.map((x, i) => `<option value="${i}" ${i === ui ? 'selected' : ''}>Unit ${i + 1}: ${esc(x.title)}</option>`).join('')}</select><span class="legend"><span class="tag strong">80% and up</span><span class="tag ok">60 to 79%</span><span class="tag low">Under 60%</span><span class="tag few">Fewer than 4 answers</span></span></div>
    <div class="card table-wrap"><table class="table heat"><thead><tr><th>Student</th>${u.topics.map((t) => `<th>${esc(t.title)}</th>`).join('')}</tr></thead><tbody>${names.map((s) => `<tr><th scope="row"><a href="#/c/${c.id}/${s.uid}">${esc(s.name)}</a></th>${u.topics.map((t) => { const [n, k] = s.topics[t.id] || [0, 0]; return `<td>${n ? `<span class="tag ${level(k, n)}" title="${k} of ${n} right">${pct(k, n)}</span>` : '<span class="faint">–</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  $('#g-unit').addEventListener('change', (e) => { (open.unit ||= {})[co.id] = +e.target.value; grid(); });
  $('#g-course')?.addEventListener('change', (e) => { store.set('grid:course', e.target.value); grid(); });
}

function exportCsv() {
  const { class: c, students } = open;
  const rows = [['Name', 'Email', 'Last active', 'Questions this week', 'Right this week %', 'Minutes this week', 'Days active this week', 'Questions total', 'Right total %', 'Topics finished', 'Tests taken', 'Test average %'],
    ...students.map((s) => [s.name, s.email, s.last ? new Date(s.last).toISOString().slice(0, 10) : '', s.week[0], s.week[0] ? Math.round((100 * s.week[1]) / s.week[0]) : '', Math.round(s.week[2] / 60), s.week[3], s.attempts, s.attempts ? Math.round((100 * s.correct) / s.attempts) : '', finished(s), s.testN, s.testAvg ?? ''])];
  downloadCsv(`${c.name} progress`, rows);
}

async function editClass(c) {
  const r = await ask({
    title: 'Class settings', ok: 'Save',
    fields: `${classFields(c)}<div class="field"><label for="cnote">Note to the class (optional)</label><textarea class="textarea" id="cnote" rows="2" maxlength="500" placeholder="Bring a calculator on Friday.">${esc(c.note || '')}</textarea></div><label class="check"><input type="checkbox" id="closed" ${c.closed ? 'checked' : ''}><span>Stop new students from joining</span></label><div class="row row-wrap"><button type="button" class="btn btn-sm" data-do="code">${icon('refresh')}New code</button><button type="button" class="btn btn-sm danger" data-do="delete">${icon('trash')}Delete class</button></div>`,
    run: async (el) => {
      await post({ action: 'update', id: c.id, name: $('#cn', el).value, course: $('#cc', el).value, closed: $('#closed', el).checked, note: $('#cnote', el).value });
      return 'saved';
    }
  });
  if (r === 'saved') { toast('Saved.', 'good'); classPage(c.id); }
}
document.addEventListener('click', async (e) => {
  const what = e.target.closest('.modal [data-do]')?.dataset.do;
  if (!what || !open) return;
  const c = open.class;
  $('.modal [data-close]').click();
  try {
    if (what === 'code' && await confirmDialog('Make a new code?', 'The old code and join link stop working. Students already in the class stay.', 'New code')) { await post({ action: 'newCode', id: c.id }); toast('New code ready.', 'good'); classPage(c.id); }
    if (what === 'delete' && await confirmDialog(`Delete ${c.name}?`, 'This deletes its assignments, everything students turned in, and all grades. Students keep their accounts and their own practice. This can\'t be undone.', 'Delete class', true)) { await post({ action: 'delete', id: c.id }); toast('Class deleted.', 'good'); location.hash = '#/'; }
  } catch (x) { toast(x.message, 'bad'); }
});

async function studentPage(id, uid) {
  loading();
  let d;
  try { d = await get(`?id=${encodeURIComponent(id)}&student=${encodeURIComponent(uid)}`); } catch (e) { return failed(e, () => studentPage(id, uid)); }
  const { class: c, student: s, progress } = d;
  view.innerHTML = `<header class="page-head"><div><a class="back" href="#/c/${c.id}">${icon('chevron', 'icon-flip')}${esc(c.name)}</a><h1 class="display">${esc(s.name)}</h1><p class="muted">${esc(s.email)}${s.verified ? '' : ' (email not confirmed)'}. Joined ${ago(s.joinedAt).toLowerCase()}. Last active: ${ago(progress.last).toLowerCase()}.</p></div><button class="btn danger" id="remove">${icon('trash')}Remove from class</button></header>`;
  view.append(report(progress, { teacher: true, course: c.course }));
  $('#remove').addEventListener('click', async () => {
    if (!await confirmDialog(`Remove ${s.name}?`, 'You stop seeing their progress. They keep their account and work, and can rejoin with the class code.', 'Remove', true)) return;
    try { await post({ action: 'remove', id: c.id, student: s.uid }); toast('Removed.', 'good'); location.hash = `#/c/${c.id}`; } catch (e) { toast(e.message, 'bad'); }
  });
}

// ── Start ────────────────────────────────────────────────────────────────
function route() {
  const [, a, id, uid] = location.hash.split('/');
  scrollTo(0, 0);
  const show = async (fn) => { loading(); try { await fn(); } catch (e) { failed(e, route); } };
  if (a === 'new' && id) return show(() => builder(view, { cid: id }));
  if (a === 'edit' && id) return show(() => builder(view, { id }));
  if (a === 'copy' && id) return show(() => builder(view, { copy: id }));
  if (a === 'a' && uid) return show(() => studentWork(view, id, uid));
  if (a === 'a' && id) return show(() => assignmentPage(view, id));
  if (a === 'c' && uid) return studentPage(id, uid);
  if (a === 'c' && id) return classPage(id);
  return classes();
}
async function boot() {
  loading();
  let user;
  try { ({ user } = await api('/api/auth', { method: 'GET' })); } catch (e) { return failed(e, boot); }
  if (!user?.role) return location.replace(`/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`);
  const code = new URLSearchParams(location.search).get('join');
  if (code) history.replaceState(null, '', location.pathname + location.hash);
  if (user.role === 'teacher') { document.title = 'My classes · Quotient'; addEventListener('hashchange', route); route(); if (code) toast('Join links are for student accounts.'); return; }
  await student();
  if (code) join(code.slice(0, 9));
}
boot();
