// The teacher's side of assigned work: the list, the gradebook, one
// assignment's results, grading one student, and printing.
import { $, $$, h, icon, esc, toast, modal, confirmDialog, copyText, store } from '../ui.js';
import { api } from '../api.js';
import { topicById } from '../topics/index.js';
import { downloadCsv } from '../csv.js';
import { mins, plural, ago } from '../report.js';
import { KINDS, pts, points, percent, dateTime, dueText, kindChip, qText, choiceText, answerText, stepsText, givenText, markIcon, pagesHtml, loadPages } from '../work.js';

const get = (q) => api(`/api/assignments?${q}`, { method: 'GET' });
const post = (body) => api('/api/assignments', { body });
const byName = (a, b) => (last(a) < last(b) ? -1 : 1);
const last = (s) => s.name.split(' ').slice(-1)[0].toLowerCase() + s.name.toLowerCase();
const level = (p, m) => (p / m >= 0.8 ? 'strong' : p / m >= 0.6 ? 'ok' : 'low');
const dueOf = (a, g) => g?.due || a.due;

// One student's state on one assignment, in words.
function state(a, line, now, g) {
  const due = dueOf(a, g), past = due && now > due;
  if (line?.s === 'excused') return { t: 'Excused', c: 'few' };
  if (a.kind === 'learn') return { t: line ? `${pts(line.p)}/${pts(line.m)}` : past ? 'Missing' : 'Not started', c: line ? (line.s === 'done' ? 'strong' : past ? level(line.p, line.m) : 'few') : past ? 'low' : 'few', miss: !line && past, score: !!line };
  if (!line) return past ? { t: 'Missing', c: 'low', miss: true } : { t: a.opens && now < a.opens ? 'Not open' : 'Not started', c: 'few' };
  if (line.s === 'open') return { t: 'Working', c: 'few' };
  if (line.s === 'review') return { t: 'To grade', c: 'todo', todo: true };
  return { t: `${pts(line.p)}/${pts(line.m)}`, c: line.m ? level(line.p, line.m) : 'few', score: true };
}
const forStudent = (a, s) => !a.only || a.only.includes(s.uid);

// ── Class tabs ───────────────────────────────────────────────────────────
export function assignmentsTab(el, book, cid) {
  const { assignments: list, students, scores, now } = book;
  const row = (a) => {
    const who = students.filter((s) => forStudent(a, s)), lines = who.map((s) => scores[s.uid][a.id]).filter(Boolean), done = lines.filter((l) => ['done', 'review'].includes(l.s)), todo = lines.filter((l) => l.s === 'review').length, scored = lines.filter((l) => l.s === 'done');
    const avg = scored.length ? scored.reduce((x, l) => x + l.p / (l.m || 1), 0) / scored.length : null;
    return `<li><a class="card work-row" href="#/a/${a.id}"><span class="wr-main"><b>${esc(a.title)}</b><small>${KINDS[a.kind]}, ${a.kind === 'learn' ? plural(a.n, 'topic') : plural(a.n, 'question')}${a.only ? `, ${plural(who.length, 'student')}` : ''}</small></span>
      <span class="wr-due">${a.draft ? '<span class="tag few">Draft</span>' : a.opens && now < a.opens ? `Opens ${dateTime(a.opens)}` : dueText(a.due, now)}</span>
      <span class="wr-num">${a.draft ? '' : `<b>${done.length} of ${who.length}</b><small>${a.kind === 'learn' ? 'finished' : 'turned in'}</small>`}</span><span class="wr-num">${avg == null ? '' : `<b>${Math.round(avg * 100)}%</b><small>average</small>`}</span>
      <span class="wr-flag">${todo ? `<span class="tag todo">${todo} to grade</span>` : a.when === 'release' && !a.released && done.length ? '<span class="tag few">Not released</span>' : ''}</span></a></li>`;
  };
  el.innerHTML = `<div class="row row-between tab-head"><p class="muted">${list.length ? plural(list.length, 'assignment') : ''}</p><a class="btn btn-primary" href="#/new/${cid}">${icon('plus')}New assignment</a></div>
    ${list.length ? `<ul class="work-list">${list.map(row).join('')}</ul>` : '<div class="card empty"><h3>Nothing assigned yet</h3><p style="max-width:480px;margin:0 auto">Build homework, a quiz or a test from the problem bank, upload your own worksheet, or set topics to finish in Learn. Grading is done for you.</p></div>'}`;
}

export function gradebookTab(el, book, c) {
  const { students, scores, now } = book, list = book.assignments.filter((a) => !a.draft).reverse();
  if (!list.length || !students.length) { el.innerHTML = `<div class="card empty"><h3>The gradebook is empty</h3><p>${students.length ? 'Scores show up here once you assign something.' : 'Add students to the class first.'}</p></div>`; return; }
  const zero = store.get('book:zero', true), names = [...students].sort(byName);
  const avgOf = (s) => {
    let p = 0, m = 0;
    for (const a of list) { if (!forStudent(a, s)) continue; const l = scores[s.uid][a.id], st = state(a, l, now); if (st.score && l.m && !(a.kind === 'learn' && l.s !== 'done' && !(a.due && now > a.due))) { p += l.p; m += l.m; } else if (st.miss && zero) m += a.pts; }
    return m ? (100 * p) / m : null;
  };
  const avgs = names.map(avgOf), real = avgs.filter((x) => x != null);
  el.innerHTML = `<div class="row row-between row-wrap tab-head"><label class="check"><input type="checkbox" id="zero" ${zero ? 'checked' : ''}><span>Count missing work as 0</span></label><button class="btn" id="book-csv">${icon('download')}Export grades</button></div>
    <div class="card table-wrap"><table class="table heat book"><thead><tr><th>Student</th><th class="num">Average</th>${list.map((a) => `<th><a href="#/a/${a.id}">${esc(a.title)}</a><small>${a.due ? new Date(a.due).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : KINDS[a.kind]}, ${pts(a.pts)} pts</small></th>`).join('')}</tr></thead>
    <tbody>${names.map((s, i) => `<tr><th scope="row"><a href="#/c/${c.id}/${s.uid}">${esc(s.name)}</a></th><td class="num"><b>${avgs[i] == null ? '–' : `${Math.round(avgs[i])}%`}</b></td>${list.map((a) => { if (!forStudent(a, s)) return '<td><span class="faint">–</span></td>'; const l = scores[s.uid][a.id], st = state(a, l, now); return `<td><a class="tag ${st.c}" href="#/a/${a.id}/${s.uid}">${st.t}</a>${l?.l ? '<small class="quiet">Late</small>' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="tip" style="margin-top:12px">Averages add up points earned over points possible.${real.length ? ` Class average: ${Math.round(real.reduce((x, y) => x + y, 0) / real.length)}%.` : ''} Work you still have to grade is left out.</p>`;
  $('#zero', el).addEventListener('change', (e) => { store.set('book:zero', e.target.checked); gradebookTab(el, book, c); });
  $('#book-csv', el).addEventListener('click', () => downloadCsv(`${c.name} grades`, [['Name', 'Email', 'Average %', ...list.map((a) => `${a.title} (${pts(a.pts)} pts)`)],
    ...names.map((s, i) => [s.name, s.email, avgs[i] == null ? '' : Math.round(avgs[i]), ...list.map((a) => { if (!forStudent(a, s)) return ''; const l = scores[s.uid][a.id], st = state(a, l, now); return st.score ? l.p : st.miss ? 'Missing' : st.t; })])]));
}

// ── One assignment ───────────────────────────────────────────────────────
let D = null, tab = 'students';
const asTeacher = (q, a) => (q.src === 'bank' ? { src: 'bank', q: q.p.q, choices: q.p.choices.map((t, id) => ({ id, t })), answer: q.p.a, right: q.p.choices.indexOf(q.p.key), steps: q.p.steps, mode: a.typed && q.p.ans && q.p.ans.type !== 'choice' ? 'input' : 'choice' }
  : { src: 'ai', q: q.q, choices: (q.choices || []).map((t, id) => ({ id, t })), answer: q.kind === 'choice' ? q.choices[q.correct] : q.answer, right: q.correct, steps: q.why ? [q.why] : [], mode: q.kind === 'typed' ? 'input' : q.kind });

export async function assignmentPage(view, id) {
  D = await get(`id=${encodeURIComponent(id)}`);
  const { a, class: c, students, now } = D, learn = a.kind === 'learn';
  students.sort(byName);
  const lines = students.map((s) => s.line).filter(Boolean), done = lines.filter((l) => l.s === 'done' || l.s === 'review'), todo = lines.filter((l) => l.s === 'review').length, scored = lines.filter((l) => l.s === 'done' || (learn && l.p != null));
  const late = lines.filter((l) => l.l).length, avg = scored.length ? scored.reduce((x, l) => x + l.p / (l.m || 1), 0) / scored.length : null;
  const canRelease = !learn && (done.length || a.released) && a.when === 'release' && a.show !== 'none';
  view.innerHTML = `<header class="page-head"><div><a class="back" href="#/c/${c.id}">${icon('chevron', 'icon-flip')}${esc(c.name)}</a><h1 class="display">${esc(a.title)}</h1><p class="muted">${KINDS[a.kind]}, ${points(a.pts)}. ${a.draft ? 'Draft: students can\'t see it.' : `${dueText(a.due, now)}.`}${a.limit ? ` ${a.limit} minutes.` : ''}${a.tries > 1 ? ` ${a.tries} tries.` : ''}</p></div>
    <div class="row row-wrap">${canRelease && !a.draft ? `<button class="btn ${a.released ? '' : 'btn-primary'}" id="rel">${icon(a.released ? 'lock' : 'eye')}${a.released ? 'Hide results again' : 'Release results'}</button>` : ''}<a class="btn" href="#/edit/${a.id}">${icon('edit')}Edit</a>${learn ? '' : `<button class="btn" id="print">${icon('file')}Print</button>`}<a class="btn" href="#/copy/${a.id}">${icon('copy')}Copy</a><button class="btn danger" id="del">${icon('trash')}Delete</button></div></header>
    ${students.length ? `<dl class="kpis card"><div class="kpi"><dd>${done.length}<small> of ${students.length}</small></dd><dt>${learn ? 'finished' : 'turned in'}</dt></div><div class="kpi"><dd>${avg == null ? '–' : `${Math.round(avg * 100)}%`}</dd><dt>average</dt></div><div class="kpi"><dd>${todo}</dd><dt>to grade</dt></div><div class="kpi"><dd>${late}</dd><dt>late</dt></div></dl>` : ''}
    ${learn ? '' : `<div class="seg" id="a-tabs" role="tablist">${[['students', 'Students'], ['questions', 'Questions']].map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>`}<div id="a-tab"></div>`;
  const again = () => assignmentPage(view, id).catch((e) => toast(e.message, 'bad'));
  const show = () => (learn ? learnTable() : tab === 'students' ? studentsTable(again) : questionsTab(again));
  $('#a-tabs')?.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (!t) return; tab = t.dataset.tab; $$('#a-tabs button').forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); }); show(); });
  $('#rel')?.addEventListener('click', async () => {
    if (!a.released && todo && !await confirmDialog('Release now?', `${plural(todo, 'student')} still ${todo === 1 ? 'has' : 'have'} answers for you to grade. Their score will say it is not final.`, 'Release')) return;
    try { await post({ action: 'release', id, on: !a.released }); toast(a.released ? 'Results are hidden.' : 'Students can see their results now.', 'good'); again(); } catch (e) { toast(e.message, 'bad'); }
  });
  $('#print')?.addEventListener('click', () => printSheet(a, c));
  $('#del').addEventListener('click', async () => {
    if (!await confirmDialog(`Delete ${a.title}?`, `This also deletes every student's answers and scores for it. This can't be undone.`, 'Delete', true)) return;
    try { await post({ action: 'remove', id }); toast('Deleted.', 'good'); location.hash = `#/c/${c.id}`; } catch (e) { toast(e.message, 'bad'); }
  });
  show();
}
const lineTry = (s) => (s.line?.k != null ? s.tries[s.line.k] : null);
function studentsTable(again) {
  const { a, students, now } = D, el = $('#a-tab');
  if (!students.length) { el.innerHTML = '<div class="card empty"><h3>No students yet</h3><p>Anyone who joins the class gets this assignment.</p></div>'; return; }
  const waiting = students.filter((s) => !s.line || s.line.s === 'open');
  el.innerHTML = `<div class="card table-wrap"><table class="table roster"><thead><tr><th>Student</th><th>Status</th><th class="num">Score</th><th>Turned in</th><th class="num">Time spent</th><th class="num">Left the page</th></tr></thead><tbody>${students.map((s) => {
    const st = state(a, s.line, now, s.g), t = lineTry(s), extra = [s.g?.due ? `due ${dateTime(s.g.due)}` : '', s.g?.time > 1 ? `${s.g.time}× time` : '', s.g?.more ? `+${s.g.more} tries` : ''].filter(Boolean).join(', ');
    return `<tr data-href="#/a/${a.id}/${s.uid}"><td><a href="#/a/${a.id}/${s.uid}">${esc(s.name)}</a>${extra ? `<small>${esc(extra)}</small>` : ''}</td><td><span class="tag ${st.score ? 'few' : st.c}">${st.score ? 'Turned in' : st.t}</span>${s.line?.l ? '<small class="quiet">Late</small>' : ''}</td><td class="num">${s.line?.p != null ? `<b>${percent(s.line.p, s.line.m)}</b><small>${pts(s.line.p)} of ${pts(s.line.m)}${s.line.s === 'review' ? ' so far' : ''}</small>` : '–'}</td><td>${t ? `${dateTime(t.end)}${t.auto ? '<small>Time ran out</small>' : ''}${s.line.n > 1 ? `<small>${s.line.n} tries</small>` : ''}` : '–'}</td><td class="num">${t ? mins((t.end - t.start) / 1000) : '–'}</td><td class="num">${t && ['quiz', 'test'].includes(a.kind) ? (t.away ? plural(t.away, 'time') : 'No') : '–'}</td></tr>`;
  }).join('')}</tbody></table></div>
  <div class="row row-between row-wrap" style="margin-top:12px"><p class="tip">Select a student to grade, comment, or give extra time.</p>${waiting.length ? `<button class="btn btn-sm" id="mails">${icon('copy')}Copy emails of the ${waiting.length} not done</button>` : ''}</div>`;
  $('#mails')?.addEventListener('click', () => copyText(waiting.map((s) => s.email).join(', ')));
  el.onclick = (e) => { const r = e.target.closest('[data-href]'); if (r && !e.target.closest('a') && !String(getSelection())) location.hash = r.dataset.href; };
}
function learnTable() {
  const { a, students, now } = D;
  $('#a-tab').innerHTML = students.length ? `<div class="card table-wrap"><table class="table heat"><thead><tr><th>Student</th><th class="num">Done</th>${a.topics.map((t) => `<th>${esc(topicById(t)?.title || t)}</th>`).join('')}</tr></thead><tbody>${students.map((s) => { const st = state(a, s.line, now, s.g); return `<tr><th scope="row"><a href="#/a/${a.id}/${s.uid}">${esc(s.name)}</a></th><td class="num">${s.line?.p != null ? percent(s.line.p, s.line.m) : `<span class="tag ${st.c}">${st.t}</span>`}</td>${s.quarters.map((q) => `<td><span class="tag ${q === 4 ? 'strong' : q ? 'ok' : 'few'}">${q} of 4</span></td>`).join('')}</tr>`; }).join('')}</tbody></table></div><p class="tip" style="margin-top:12px">This comes from each student's Learn page, which grades in their browser. Use a quiz or test when the score matters.</p>`
    : '<div class="card empty"><h3>No students yet</h3><p>Anyone who joins the class gets this goal.</p></div>';
}

// How the class did on each question, and fixing a wrong key.
function questionsTab(again) {
  const { a, students } = D, el = $('#a-tab');
  const work = students.map((s) => ({ s, t: lineTry(s) })).filter((x) => x.t);
  el.innerHTML = `${a.pages?.length ? `<section class="card panel"><div class="sheets-mini">${pagesHtml(a.pages)}</div></section>` : ''}<ol class="b-list">${a.qs.map((q, i) => {
    const x = asTeacher(q, a), marks = work.map((w) => w.t.marks[i]).filter((m) => m != null), full = marks.filter((m) => m >= q.pts).length, wrong = {};
    if (x.mode !== 'written' && !(a.vary && q.src === 'bank')) for (const w of work) { const g = String(w.t.given[i] || '').trim(); if (g && w.t.marks[i] < q.pts) wrong[g] = (wrong[g] || 0) + 1; }
    const top = Object.entries(wrong).sort((m, n) => n[1] - m[1]).slice(0, 3);
    return `<li class="card b-q"><div class="b-top"><span class="b-n">${i + 1}</span><span class="faint">${q.src === 'bank' ? esc(topicById(q.t)?.title || '') : ''}</span><span class="spacer"></span><span class="faint">${points(q.pts)}</span>${q.credit ? '<span class="tag few">Full credit for all</span>' : ''}</div>
      ${qText(x)}${x.mode === 'choice' ? `<ul class="opts">${x.choices.map((o) => `<li class="${o.id === x.right ? 'yes' : ''}">${o.id === x.right ? icon('check') : '<i></i>'}<span class="rich">${choiceText(x, o.t)}</span></li>`).join('')}</ul>` : `<p class="b-ans">${x.mode === 'written' ? 'You grade this one.' : 'Answer:'} <span class="rich">${x.answer ? answerText(x) : ''}</span></p>`}
      ${a.vary && q.src === 'bank' ? '<p class="tip">Each student has their own numbers, so this is only an example.</p>' : ''}${stepsText(x)}
      ${marks.length ? `<div class="q-stat"><span class="meter"><span class="bar"><i style="width:${(100 * full) / marks.length}%"></i></span><b>${percent(full, marks.length)}</b></span><span class="muted">${full} of ${marks.length} got full points</span></div>${top.length ? `<p class="b-ans">Common wrong answers: ${top.map(([g, n]) => `<span class="wrong">${givenText({ ...x, given: g })} <small>×${n}</small></span>`).join('')}</p>` : ''}` : ''}
      <div class="row row-wrap">${q.src === 'own' && x.mode !== 'written' ? `<button class="btn btn-sm" data-fix="${i}">${icon('edit')}Fix the answer</button>` : ''}<button class="btn btn-sm btn-ghost" data-credit="${i}">${q.credit ? 'Grade normally again' : 'Give everyone full points'}</button></div></li>`;
  }).join('')}</ol>`;
  loadPages(el, a.id);
  el.onclick = async (e) => {
    const c = e.target.closest('[data-credit]'), f = e.target.closest('[data-fix]');
    try {
      if (c) { const i = +c.dataset.credit; await post({ action: 'fix', id: a.id, i, credit: !a.qs[i].credit }); toast('Scores updated.', 'good'); again(); }
      if (f) {
        const i = +f.dataset.fix, q = a.qs[i];
        const ok = await modal({ title: `Question ${i + 1}: right answer`, width: 460, body: q.kind === 'choice' ? `<div class="stack">${q.choices.map((t, k) => `<label class="check"><input type="radio" name="fx" value="${k}" ${k === q.correct ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>` : `<div class="field"><label for="fx">Right answer. Use | between answers you'd accept.</label><input class="input input-mono" id="fx" maxlength="300" value="${esc(q.answer)}"></div>`,
          actions: [{ label: 'Cancel', value: false, cls: 'btn-ghost' }, { label: 'Save and regrade', cls: 'btn-primary', onClick: (w) => (q.kind === 'choice' ? { correct: +$('[name=fx]:checked', w).value } : { answer: $('#fx', w).value }) }] });
        if (ok) { await post({ action: 'fix', id: a.id, i, ...ok }); toast('Everyone was graded again.', 'good'); again(); }
      }
    } catch (x) { toast(x.message, 'bad'); }
  };
}

// ── One student's work ───────────────────────────────────────────────────
export async function studentWork(view, id, uid) {
  D = await get(`id=${encodeURIComponent(id)}`);
  const { a, class: c, now } = D, list = D.students.sort(byName), at = list.findIndex((s) => s.uid === uid), s = list[at];
  if (!s) throw new Error('That student does not have this assignment.');
  const learn = a.kind === 'learn', done = learn ? [] : s.tries.map((t, n) => ({ ...t, n })).filter((t) => t.end), open = !learn && s.tries.find((t) => !t.end), st = state(a, s.line, now, s.g);
  const nav = (i, label, ic) => (list[i] ? `<a class="btn btn-sm" href="#/a/${id}/${list[i].uid}" aria-label="${label}: ${esc(list[i].name)}">${ic === 'l' ? icon('chevron', 'icon-flip') : ''}${label}${ic === 'r' ? icon('chevron') : ''}</a>` : '');
  view.innerHTML = `<header class="page-head"><div><a class="back" href="#/a/${id}">${icon('chevron', 'icon-flip')}${esc(a.title)}</a><h1 class="display">${esc(s.name)}</h1><p class="muted">${st.score || st.todo ? `${pts(s.line.p)} of ${points(s.line.m)}${s.line.s === 'review' ? ' so far, with answers left to grade' : ''}${s.line.l ? `. Turned in late${a.penalty ? `, ${a.penalty}% taken off` : ''}` : ''}.` : `${st.t}.`}</p></div><div class="row">${nav(at - 1, 'Previous', 'l')}${nav(at + 1, 'Next', 'r')}</div></header>
    <div class="build"><div class="build-main" id="w-main"></div><aside class="card panel build-side" id="w-side">
      <section><h2>Comment</h2><textarea class="textarea" id="g-com" rows="4" maxlength="2000" aria-label="Comment for the student" placeholder="The student sees this with their results.">${esc(s.g?.comment || '')}</textarea></section>
      <section><h2>For this student only</h2><div class="field"><label for="g-due">Due date</label><input class="input" type="datetime-local" id="g-due" value="${s.g?.due ? new Date(s.g.due - new Date(s.g.due).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''}"></div>
        ${learn ? '' : `<div class="field"><label for="g-time">Time limit</label><select class="select" id="g-time" ${a.limit ? '' : 'disabled'}>${[1, 1.25, 1.5, 2, 3].map((n) => `<option value="${n}" ${n === (s.g?.time || 1) ? 'selected' : ''}>${n === 1 ? (a.limit ? `Normal, ${a.limit} minutes` : 'No limit set') : `${n}× (${Math.round(a.limit * n)} minutes)`}</option>`).join('')}</select></div><div class="field"><label for="g-more">Extra tries</label><select class="select" id="g-more">${[0, 1, 2, 3, 4, 5].map((n) => `<option ${n === (s.g?.more || 0) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`}
        <label class="check"><input type="checkbox" id="g-exc" ${s.g?.excused ? 'checked' : ''}><span>Excused: doesn't count</span></label></section>
      <div class="side-foot"><p class="form-error" role="alert" hidden></p><button class="btn btn-primary btn-lg btn-block" id="g-save">Save</button>${list[at + 1] ? '<button class="btn btn-block" id="g-next">Save and go to next</button>' : ''}</div></aside></div>`;
  const main = $('#w-main');
  if (learn) main.innerHTML = `<div class="card table-wrap"><table class="table"><thead><tr><th>Topic</th><th class="num">Filled in</th></tr></thead><tbody>${a.topics.map((t, i) => `<tr><td>${esc(topicById(t)?.title || t)}</td><td class="num">${s.quarters[i]} of 4</td></tr>`).join('')}</tbody></table></div>`;
  else if (!done.length) main.innerHTML = `<div class="card empty"><h3>${open ? 'Still working' : 'Nothing turned in'}</h3><p>${open ? `Started ${dateTime(open.start)}${open.deadline ? `, ends ${dateTime(open.deadline)}` : ''}.` : 'You can still leave a comment, move the due date or excuse this student.'}</p>${open ? '<p style="margin-top:16px"><button class="btn" id="close-try">Turn it in for them</button></p>' : ''}</div>`;
  else drawTry(s.line.k);
  $('#close-try')?.addEventListener('click', async () => { if (await confirmDialog('Turn this in now?', `${s.name} can't keep working on this try. Whatever is saved so far gets graded.`, 'Turn in')) { try { await post({ action: 'closeTry', id, student: uid }); studentWork(view, id, uid); } catch (e) { toast(e.message, 'bad'); } } });

  function drawTry(n) {
    const t = s.tries[n];
    main.innerHTML = `${done.length > 1 ? `<div class="seg" id="w-tries">${done.map((x) => `<button class="${x.n === n ? 'on' : ''}" data-n="${x.n}">Try ${x.n + 1}: ${pts(x.pts)}</button>`).join('')}</div>` : ''}<p class="muted w-facts">Turned in ${dateTime(t.end)} after ${mins((t.end - t.start) / 1000)}.${t.auto ? ' Time ran out.' : ''}${['quiz', 'test'].includes(a.kind) ? ` Left the page ${t.away ? plural(t.away, 'time') : '0 times'}.` : ''}${open ? ' Another try is open now.' : ''}</p>
      ${a.pages?.length ? `<details class="card panel how"><summary>Show the worksheet</summary><div class="sheets-mini">${pagesHtml(a.pages)}</div></details>` : ''}
      <ol class="b-list">${a.qs.map((q, i) => { const x = { ...asTeacher(t.own?.[i] ? { ...q, p: t.own[i] } : q, a), given: t.given[i] }, m = t.marks[i]; return `<li class="card b-q ${m == null ? 'needs' : ''}"><div class="b-top">${markIcon(m, q.pts)}<b>Question ${i + 1}</b><span class="spacer"></span><label class="b-pts"><input class="input" type="number" min="0" max="${q.pts * 2}" step="0.5" value="${m ?? ''}" data-k="${n}.${i}" data-was="${m ?? ''}" ${q.credit ? 'disabled' : ''} aria-label="Points for question ${i + 1}">of ${pts(q.pts)}</label></div>${qText(x)}<p class="b-ans">Student: <span class="rich">${givenText(x)}</span></p>${m == null || m < q.pts ? `<p class="b-ans">${x.mode === 'written' ? 'Sample answer' : 'Right answer'}: <span class="rich">${x.answer ? answerText(x) : '–'}</span></p>` : ''}</li>`; }).join('')}</ol>`;
    loadPages(main, id);
    $('#w-tries')?.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) drawTry(+b.dataset.n); });
  }
  const saveIt = async () => {
    const err = $('.form-error', $('#w-side')), points_ = {};
    for (const i of $$('[data-k]', main)) if (i.value !== i.dataset.was) points_[i.dataset.k] = i.value === '' ? null : Number(i.value);
    const v = $('#g-due').value;
    try {
      await post({ action: 'grade', id, student: uid, points: points_, comment: $('#g-com').value, due: v ? new Date(v).getTime() : null, excused: $('#g-exc').checked, ...(learn ? {} : { time: Number($('#g-time').value), more: Number($('#g-more').value) }) });
      toast('Saved.', 'good'); return true;
    } catch (e) { err.textContent = e.message; err.hidden = false; return false; }
  };
  $('#g-save').addEventListener('click', async () => { if (await saveIt()) studentWork(view, id, uid); });
  $('#g-next')?.addEventListener('click', async () => { if (await saveIt()) location.hash = `#/a/${id}/${list[at + 1].uid}`; });
}

// ── Paper copy ───────────────────────────────────────────────────────────
export async function printSheet(a, c, go = () => print()) {
  const how = await modal({ title: 'Print', width: 420, body: '<p class="muted">Prints on paper, or choose "Save as PDF" in the print window.</p><label class="check" style="margin-top:12px"><input type="checkbox" id="pr-key" checked><span>Add an answer key on its own page</span></label>', actions: [{ label: 'Cancel', value: false, cls: 'btn-ghost' }, { label: 'Print', cls: 'btn-primary', onClick: (w) => ({ key: $('#pr-key', w).checked }) }] });
  if (!how) return;
  $('.print-sheet')?.remove();
  const xs = a.qs.map((q) => asTeacher(q, a));
  const el = h(`<div class="print-sheet"><header><h1>${esc(a.title)}</h1><p>${esc(c.name)}</p><p class="pr-name">Name <i></i> Date <i></i></p>${a.note ? `<p>${esc(a.note)}</p>` : ''}</header>${pagesHtml(a.pages || [])}
    <ol>${xs.map((x, i) => `<li>${qText(x)}<small>(${points(a.qs[i].pts)})</small>${x.mode === 'choice' ? `<ol type="A">${x.choices.map((o) => `<li class="rich">${choiceText(x, o.t)}</li>`).join('')}</ol>` : `<div class="pr-space ${x.mode}"></div>`}</li>`).join('')}</ol>
    ${how.key ? `<section class="pr-key"><h2>Answer key: ${esc(a.title)}</h2><ol>${xs.map((x) => `<li>${x.mode === 'choice' ? `<b>${'ABCDEF'[x.right]}</b> ` : ''}<span class="rich">${x.answer ? answerText(x) : 'Written answer'}</span></li>`).join('')}</ol></section>` : ''}</div>`);
  document.body.append(el);
  await loadPages(el, a.id);
  await Promise.all($$('img', el).map((i) => i.decode().catch(() => {})));
  go();
}
