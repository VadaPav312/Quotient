// The assignment builder: new, edit and copy.
import { $, $$, h, icon, esc, toast, modal, confirmDialog, store, segmented } from '../ui.js';
import { api, ai, vision } from '../api.js';
import { COURSES, courseById, topicById, generate } from '../topics/index.js';
import { rich } from '../math.js';
import { toPages, isPdf } from '../files.js';
import { KINDS, pts, points, qText, answerText, pagesHtml, loadPages, keepPage } from '../work.js';

const post = (body) => api('/api/assignments', { body });
const DRAFT = 'build:draft', MAX_Q = 60, MAX_PAGES = 8;
const PRESET = {
  practice: { tries: 5, late: true, limit: 0, shuffle: false, vary: true, hints: true, noai: false, show: 'answers', when: 'submit' },
  homework: { tries: 1, late: true, limit: 0, shuffle: false, vary: false, hints: false, noai: false, show: 'answers', when: 'due' },
  quiz: { tries: 1, late: false, limit: 20, shuffle: true, vary: false, hints: false, noai: true, show: 'answers', when: 'release' },
  test: { tries: 1, late: false, limit: 45, shuffle: true, vary: true, hints: false, noai: true, show: 'answers', when: 'release' },
  learn: { tries: 1, late: true, limit: 0 }
};
const ABOUT = {
  practice: 'Several tries, hints on, answers shown right after.', homework: 'One try, answers shown after the due date.',
  quiz: 'Timed, one try. Results stay hidden until you release them.', test: 'Timed, and each student gets different numbers. Results stay hidden until you release them.',
  learn: 'Students finish topics in Learn. Progress is tracked for you.'
};
const night = (days) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(23, 59, 0, 0); return d.getTime(); };
const local = (t) => { if (!t) return ''; const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const seed = () => Math.floor(Math.random() * 1e9);
const fresh = (cid) => ({ title: '', note: '', kind: 'homework', classes: [cid], only: null, opens: null, due: night(3), penalty: 0, keep: 'best', typed: false, topics: [], qs: [], pages: [], ...PRESET.homework });

let S, view, ctx; // S: what is being built; ctx: { classes, students, editing, started, course }
const save = () => { if (!ctx.editing) store.set(DRAFT, S); };
const probOf = (q) => { q.p ||= generate(topicById(q.t), q.seed, q.d); return q.p; };
const sumPts = () => S.qs.reduce((a, q) => a + (Number(q.pts) || 0), 0);

export async function builder(el, { cid, id, copy }) {
  view = el;
  const src = id || copy, one = src ? await api(`/api/assignments?id=${encodeURIComponent(src)}`, { method: 'GET' }) : null;
  cid ||= one.a.cid;
  const [{ classes }, { class: c, students }] = await Promise.all([api('/api/classes', { method: 'GET' }), api(`/api/classes?id=${encodeURIComponent(cid)}`, { method: 'GET' })]);
  ctx = { classes, students, cid, editing: id || null, started: !!id && one.students.some((s) => s.tries?.length), course: c.course || store.get('build:course') || 'alg1', wasDraft: one?.a.draft };
  const old = one ? null : store.get(DRAFT);
  if (one) S = { ...fresh(cid), ...one.a, classes: [cid], ...(copy ? { title: `${one.a.title} (copy)`.slice(0, 100), only: null, opens: null, due: one.a.due ? night(3) : null } : {}) };
  else S = old && (old.qs?.length || old.title || old.topics?.length) ? { ...old, classes: [cid], only: null } : fresh(cid);
  draw();
  if (!one && old && S.title + S.qs.length !== '0') toast('Picked up where you left off.');
}

function draw() {
  view.innerHTML = `<header class="page-head"><div><a class="back" href="${ctx.editing ? `#/a/${ctx.editing}` : `#/c/${ctx.cid}`}">${icon('chevron', 'icon-flip')}Back</a><h1 class="display">${ctx.editing ? 'Edit assignment' : 'New assignment'}</h1></div>${ctx.editing ? '' : '<button class="btn btn-ghost" id="over">Start over</button>'}</header>
    <div class="build"><div class="build-main">
      <section class="card panel"><div class="field"><label for="b-title">Title</label><input class="input" id="b-title" maxlength="100" placeholder="Unit 3 homework" value="${esc(S.title)}"></div>
        ${ctx.editing && (S.kind === 'learn' || ctx.started) ? '' : `<div><p class="label">Type</p><div class="seg kinds" id="b-kind">${Object.entries(KINDS).filter(([k]) => !ctx.editing || k !== 'learn').map(([k, l]) => `<button type="button" data-value="${k}" class="${k === S.kind ? 'on' : ''}">${l}</button>`).join('')}</div><p class="tip" id="b-about">${ABOUT[S.kind]}</p></div>`}
        <div class="field"><label for="b-note">Instructions (optional)</label><textarea class="textarea" id="b-note" maxlength="2000" rows="2" placeholder="Show your work on paper. No calculator.">${esc(S.note)}</textarea></div></section>
      <div id="b-body"></div>
    </div>
    <aside class="card panel build-side" id="b-side"></aside></div>`;
  $('#b-title').addEventListener('input', (e) => { S.title = e.target.value; save(); });
  $('#b-note').addEventListener('input', (e) => { S.note = e.target.value; save(); });
  $('#over')?.addEventListener('click', async () => { if (await confirmDialog('Start over?', 'This clears everything on this page.', 'Clear', true)) { store.del(DRAFT); S = fresh(ctx.cid); draw(); } });
  if ($('#b-kind')) segmented($('#b-kind'), (k) => { S.kind = k; Object.assign(S, PRESET[k]); if (!S.due && S.when === 'due') S.due = night(3); $('#b-about').textContent = ABOUT[k]; save(); body(); side(); });
  body(); side();
}

// ── Questions ────────────────────────────────────────────────────────────
function body() {
  const el = $('#b-body');
  if (S.kind === 'learn') { learnBody(el); return; }
  el.innerHTML = `${S.pages.length ? `<section class="card panel"><header class="row row-between"><div><h2>Your worksheet</h2><p class="muted">Students see these pages next to the questions.</p></div>${ctx.started ? '' : `<button class="btn btn-sm danger" id="b-unpage">${icon('trash')}Remove</button>`}</header><div class="sheets-mini">${pagesHtml(S.pages)}</div></section>` : ''}
    <section class="b-qs"><header class="row row-between"><h2>${S.qs.length ? `${S.qs.length} ${S.qs.length === 1 ? 'question' : 'questions'}, <span id="b-sum">${points(sumPts())}</span>` : 'Questions'}</h2></header>
    ${ctx.started ? `<p class="notice">${icon('lock')}Students have started, so the questions are fixed. You can still change dates and rules here, and correct an answer from the Questions tab.</p>` : ''}
    <ol class="b-list">${S.qs.map((q, i) => cardHtml(q, i)).join('')}</ol>
    ${ctx.started ? '' : `<div class="adders">${[['bank', 'layers', 'Problem bank', 'Pick topics and get ready-made questions.'], ['sheet', 'upload', 'Upload a worksheet', 'A PDF or photos, with your answer key.'], ['own', 'edit', 'Write a question', 'Typed, multiple choice or written.']].map(([k, ic, t, d]) => `<button type="button" class="adder" data-add="${k}">${icon(ic)}<b>${t}</b><span>${d}</span></button>`).join('')}</div>`}</section>`;
  if (S.pages.length) loadPages(el, ctx.editing || S.id || 'x');
  $('#b-unpage')?.addEventListener('click', () => { S.pages = []; save(); body(); });
  $$('[data-add]', el).forEach((b) => b.addEventListener('click', () => {
    if (S.qs.length >= MAX_Q) return toast(`An assignment can have up to ${MAX_Q} questions.`, 'bad');
    if (b.dataset.add === 'own') { S.qs.push({ src: 'own', kind: 'typed', q: '', answer: '', choices: ['', '', '', ''], correct: 0, why: '', pts: 1 }); save(); body(); $$('.b-q').at(-1).querySelector('textarea').focus(); }
    else if (b.dataset.add === 'bank') pickBank(); else pickSheet();
  }));
  wireCards(el);
}
const DIFF = ['', 'Easy', 'Medium', 'Hard'];
function cardHtml(q, i) {
  const tools = ctx.started ? '' : `${q.src === 'bank' ? `<button type="button" class="btn btn-ghost btn-sm" data-do="swap" title="Same topic, different numbers">${icon('shuffle')}New numbers</button>` : ''}<button type="button" class="btn btn-ghost btn-icon btn-sm up" data-do="up" aria-label="Move question ${i + 1} up" ${i ? '' : 'disabled'}>${icon('chevron')}</button><button type="button" class="btn btn-ghost btn-icon btn-sm down" data-do="down" aria-label="Move question ${i + 1} down" ${i < S.qs.length - 1 ? '' : 'disabled'}>${icon('chevron')}</button><button type="button" class="btn btn-ghost btn-icon btn-sm" data-do="del" aria-label="Delete question ${i + 1}">${icon('trash')}</button>`;
  const head = `<div class="b-top"><span class="b-n">${i + 1}</span><span class="faint">${q.src === 'bank' ? `${esc(topicById(q.t).title)}, ${DIFF[q.d].toLowerCase()}` : ''}</span><span class="spacer"></span><label class="b-pts"><input class="input" type="number" min="0" max="100" step="0.5" value="${q.pts}" data-f="pts" aria-label="Points for question ${i + 1}" ${ctx.started ? 'disabled' : ''}>pts</label>${tools}</div>`;
  if (q.src === 'bank') { const p = probOf(q); return `<li class="card b-q" data-i="${i}">${head}${qText({ src: 'bank', q: p.q })}<p class="b-ans">Answer: <span class="rich">${answerText({ src: 'bank', answer: p.a })}</span></p></li>`; }
  if (ctx.started) return `<li class="card b-q" data-i="${i}">${head}${qText({ q: q.q })}<p class="b-ans">${q.kind === 'written' ? 'Written answer' : `Answer: ${esc(q.kind === 'choice' ? q.choices[q.correct] : q.answer)}`}</p></li>`;
  return `<li class="card b-q" data-i="${i}">${head}
    <div class="field"><label for="q${i}">Question</label><textarea class="textarea" id="q${i}" data-f="q" rows="2" maxlength="3000" placeholder="Solve $3x + 5 = 20$">${esc(q.q)}</textarea><div class="b-prev q-text rich" data-prev>${/\$/.test(q.q) ? rich(q.q) : ''}</div></div>
    <div class="field"><label for="k${i}">Students answer by</label><select class="select" id="k${i}" data-f="kind">${[['typed', 'Typing an answer (graded for you)'], ['choice', 'Multiple choice (graded for you)'], ['written', 'Writing or explaining (you grade it)']].map(([v, l]) => `<option value="${v}" ${v === q.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${q.kind === 'typed' ? `<div class="field"><label for="a${i}">Right answer</label><input class="input input-mono" id="a${i}" data-f="answer" maxlength="300" value="${esc(q.answer)}" placeholder="5   or   x^2 + 1   or   2, -3"><p class="tip">Equal answers count too: 0.5 and 1/2, or 2x+3 and 3+2x. Put | between different answers you'd accept.</p></div>`
    : q.kind === 'choice' ? `<fieldset class="b-choices"><legend class="label">Choices. Mark the right one.</legend>${q.choices.map((c, k) => `<div class="row"><input type="radio" name="r${i}" value="${k}" data-f="correct" ${k === q.correct ? 'checked' : ''} aria-label="Choice ${k + 1} is right"><input class="input" data-f="choice" data-k="${k}" maxlength="500" value="${esc(c)}" placeholder="Choice ${k + 1}" aria-label="Choice ${k + 1}">${q.choices.length > 2 ? `<button type="button" class="btn btn-ghost btn-icon btn-sm" data-do="unchoice" data-k="${k}" aria-label="Remove choice ${k + 1}">${icon('x')}</button>` : ''}</div>`).join('')}${q.choices.length < 6 ? `<button type="button" class="btn btn-sm btn-ghost" data-do="choice">${icon('plus')}Add a choice</button>` : ''}</fieldset>`
    : `<div class="field"><label for="a${i}">Sample answer (optional, for you while grading and in released answers)</label><textarea class="textarea" id="a${i}" data-f="answer" rows="2" maxlength="1000">${esc(q.answer)}</textarea></div>`}
    <details class="how" ${q.why ? 'open' : ''}><summary>Explanation (optional)</summary><textarea class="textarea" data-f="why" rows="2" maxlength="3000" aria-label="Explanation" placeholder="Shown with the answer, when you allow answers.">${esc(q.why)}</textarea></details></li>`;
}
function wireCards(el) {
  const list = $('.b-list', el);
  if (!list) return;
  const at = (e) => S.qs[+e.target.closest('.b-q')?.dataset.i];
  list.addEventListener('input', (e) => {
    const f = e.target.dataset.f, q = at(e);
    if (!f || !q) return;
    if (f === 'pts') { q.pts = Math.max(0, Math.min(100, Number(e.target.value) || 0)); $('#b-sum').textContent = points(sumPts()); }
    else if (f === 'choice') q.choices[+e.target.dataset.k] = e.target.value;
    else if (f === 'correct') q.correct = +e.target.value;
    else if (f === 'kind') { q.kind = e.target.value; if (q.kind === 'choice' && !(q.choices?.length >= 2)) { q.choices = ['', '', '', '']; q.correct = 0; } save(); return body(); }
    else { q[f] = e.target.value; if (f === 'q') $('[data-prev]', e.target.parentElement).innerHTML = /\$/.test(q.q) ? rich(q.q) : ''; }
    save();
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]'); if (!b) return;
    const i = +b.closest('.b-q').dataset.i, q = S.qs[i], d = b.dataset.do;
    if (d === 'swap') { q.seed = seed(); delete q.p; }
    if (d === 'del') S.qs.splice(i, 1);
    if (d === 'up' || d === 'down') { const j = i + (d === 'up' ? -1 : 1); [S.qs[i], S.qs[j]] = [S.qs[j], S.qs[i]]; }
    if (d === 'choice') q.choices.push('');
    if (d === 'unchoice') { const k = +b.dataset.k; q.choices.splice(k, 1); if (q.correct > k || q.correct >= q.choices.length) q.correct = Math.max(0, q.correct - 1); }
    save(); body();
    $(`.b-q[data-i="${d === 'up' ? i - 1 : d === 'down' ? i + 1 : Math.min(i, S.qs.length - 1)}"] [data-do="${d}"]`)?.focus();
  });
}

// Topic checkboxes grouped by unit, used by the problem bank and Learn goals.
function topicTree(cid, picked) {
  return courseById(cid).units.map((u, i) => { const n = u.topics.filter((t) => picked.has(t.id)).length; return `<details class="unit" ${n && n < u.topics.length ? 'open' : ''}><summary><input type="checkbox" data-unit="${i}" ${n === u.topics.length ? 'checked' : ''} aria-label="All of unit ${i + 1}"><span>Unit ${i + 1}: ${esc(u.title)}</span><small>${n ? `${n} of ${u.topics.length}` : u.topics.length}</small></summary><div>${u.topics.map((t) => `<label class="check"><input type="checkbox" value="${t.id}" ${picked.has(t.id) ? 'checked' : ''}><span>${esc(t.title)}</span></label>`).join('')}</div></details>`; }).join('');
}
function wireTree(root, getCourse, picked, onChange) {
  root.addEventListener('click', (e) => { if (e.target.matches('[data-unit]')) e.stopPropagation(); });
  root.addEventListener('change', (e) => {
    const x = e.target, us = courseById(getCourse()).units;
    if (x.dataset.unit != null) us[+x.dataset.unit].topics.forEach((t) => (x.checked ? picked.add(t.id) : picked.delete(t.id)));
    else if (x.checked) picked.add(x.value); else picked.delete(x.value);
    $$('.unit', root).forEach((el, i) => { const ts = us[i].topics, n = ts.filter((t) => picked.has(t.id)).length; $('[data-unit]', el).checked = n === ts.length; $('[data-unit]', el).indeterminate = n > 0 && n < ts.length; $('small', el).textContent = n ? `${n} of ${ts.length}` : ts.length; $$('label input', el).forEach((c) => { c.checked = picked.has(c.value); }); });
    onChange?.();
  });
}
const courseSelect = (id, v) => `<select class="select" id="${id}" aria-label="Course">${COURSES.map((c) => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`;

function learnBody(el) {
  const picked = new Set(S.topics);
  if (S.topics[0]) ctx.course = S.topics[0].split('.')[0];
  el.innerHTML = `<section class="card panel"><header><h2>Topics to finish in Learn</h2><p class="muted" id="l-n"></p></header>${courseSelect('l-c', ctx.course)}<div class="tree" id="l-t">${topicTree(ctx.course, picked)}</div></section>`;
  const count = () => { $('#l-n').textContent = picked.size ? `${picked.size} picked. Each topic is worth 4 points, one for each quarter a student fills in.` : 'Pick the topics. A student finishes one by reaching the top of its climb.'; };
  count();
  wireTree($('#l-t'), () => ctx.course, picked, () => { S.topics = [...picked].slice(0, 40); if (picked.size > 40) toast('Up to 40 topics fit in one goal.'); save(); count(); });
  $('#l-c').addEventListener('change', (e) => { ctx.course = e.target.value; store.set('build:course', ctx.course); $('#l-t').innerHTML = topicTree(ctx.course, picked); });
}

const MIX = { easy: [0.7, 0.3, 0], mixed: [0.3, 0.45, 0.25], hard: [0, 0.4, 0.6] };
async function pickBank() {
  let course = ctx.course, mix = 'mixed';
  const picked = new Set();
  await modal({
    title: 'Add from the problem bank', width: 640,
    body: `<div class="stack"><div class="field"><label for="p-c">Course</label>${courseSelect('p-c', course)}</div><div class="tree" id="p-t">${topicTree(course, picked)}</div>
      <div class="row row-wrap pick-foot"><label class="b-pts">How many<input class="input" id="p-n" type="number" min="1" max="${MAX_Q - S.qs.length}" value="${Math.min(10, MAX_Q - S.qs.length)}"></label><div class="seg" id="p-m">${[['easy', 'Easier'], ['mixed', 'Mixed'], ['hard', 'Harder']].map(([k, l]) => `<button type="button" data-value="${k}" class="${k === mix ? 'on' : ''}">${l}</button>`).join('')}</div><span class="spacer"></span><button class="btn btn-primary" id="p-go" disabled>Pick topics first</button></div></div>`,
    onMount: (el, close) => {
      const go = $('#p-go', el), num = () => Math.max(1, Math.min(MAX_Q - S.qs.length, Math.round(Number($('#p-n', el).value)) || 1));
      const label = () => { go.disabled = !picked.size; go.textContent = picked.size ? `Add ${num()} ${num() === 1 ? 'question' : 'questions'}` : 'Pick topics first'; };
      segmented($('#p-m', el), (v) => { mix = v; });
      $('#p-n', el).addEventListener('input', label);
      wireTree($('#p-t', el), () => course, picked, label);
      $('#p-c', el).addEventListener('change', (e) => { course = ctx.course = e.target.value; store.set('build:course', course); $('#p-t', el).innerHTML = topicTree(course, picked); });
      go.addEventListener('click', () => {
        const n = num(), w = MIX[mix], easy = Math.round(w[0] * n), hard = Math.round(w[2] * n), order = [...picked].sort(() => Math.random() - 0.5), seen = new Set(S.qs.map((q) => q.p?.q));
        const add = Array.from({ length: n }, (_, i) => {
          const q = { src: 'bank', t: order[i % order.length], d: i < easy ? 1 : i >= n - hard ? 3 : 2, pts: 1 };
          for (let k = 0; k < 8; k++) { q.seed = seed(); delete q.p; if (!seen.has(probOf(q).q)) break; }
          seen.add(q.p.q);
          return q;
        });
        S.qs.push(...add); save(); close(true); body();
      });
    }
  });
}

// ── Worksheets ───────────────────────────────────────────────────────────
// One answer per line. A single letter A to E is multiple choice; "?" is a
// question the teacher grades.
export function readKey(text) {
  const lines = text.split('\n').map((l) => l.trim().replace(/^\(?\d{1,3}\s*(?:[):]|\.(?!\d))\s*/, '').trim()).filter(Boolean);
  const letters = lines.some((l) => /^e$/i.test(l)) ? 5 : 4;
  return lines.map((l, i) => {
    const base = { src: 'own', q: `Question ${i + 1}`, why: '', pts: 1, choices: [], correct: 0, answer: '' };
    if (/^[a-e]$/i.test(l)) return { ...base, kind: 'choice', choices: [...'ABCDE'].slice(0, letters), correct: 'abcde'.indexOf(l.toLowerCase()) };
    if (l === '?' || /^written$/i.test(l)) return { ...base, kind: 'written' };
    return { ...base, kind: 'typed', answer: l.slice(0, 300) };
  });
}
const strip = (t) => String(t || '').replace(/\$/g, '').trim();
function fromImport(p) {
  const o = { src: 'own', q: p.question, why: (p.steps || []).join('\n'), pts: 1, choices: ['', '', '', ''], correct: 0, answer: '' };
  if (p.type === 'choice' && p.choices.length >= 2) {
    const k = p.choices.findIndex((c) => strip(c) === strip(p.answer));
    return { ...o, kind: 'choice', choices: k < 0 ? [...p.choices.slice(0, 5), p.answer] : p.choices, correct: k < 0 ? Math.min(5, p.choices.length) : k };
  }
  const a = strip(p.value || p.answer);
  return p.type === 'text' && a.length > 40 ? { ...o, kind: 'written', answer: p.answer } : { ...o, kind: 'typed', answer: a };
}
async function pickSheet() {
  let files = [], busy = false;
  await modal({
    title: 'Upload a worksheet', width: 600,
    body: `<div class="stack"><label class="drop-sm" id="w-drop"><input type="file" id="w-file" accept="application/pdf,image/*" multiple>${icon('upload')}<b>Choose a PDF or photos</b><span class="muted" id="w-names">Up to ${MAX_PAGES} pages. You can drop files here too.</span></label>
      <div id="w-next" class="stack" hidden><div class="seg" id="w-how"><button type="button" class="on" data-value="same">Use it as it is</button><button type="button" data-value="ai">Split into questions with AI</button></div>
        <div id="w-same" class="stack"><p class="muted">Students see your pages and type their answers beside them. Enter the answer key, one answer per line:</p><textarea class="textarea input-mono" id="w-key" rows="7" aria-label="Answer key" placeholder="1. 5&#10;2. x^2 + 1&#10;3. B&#10;4. ?"></textarea><p class="tip">A letter from A to E makes a multiple choice question. A ? means students write an answer and you grade it.</p></div>
        <div id="w-ai" class="stack" hidden><p class="muted">AI reads the first 6 pages and writes out each question with an answer. It can make mistakes, so check every answer before you assign it.</p></div>
        <p class="form-error" role="alert" hidden></p><button class="btn btn-primary btn-lg btn-block" id="w-go">Add worksheet</button></div></div>`,
    onMount: (el, close) => {
      let how = 'same';
      const err = $('.form-error', el), go = $('#w-go', el), drop = $('#w-drop', el);
      const take = (list) => { files = [...list].filter((f) => isPdf(f) || f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)); const big = files.find((f) => f.size > 20 * 1048576); if (big) { files = []; toast(`${big.name} is over 20 MB.`, 'bad'); } if (!files.length) return; $('#w-names', el).textContent = files.map((f) => f.name).join(', '); $('#w-next', el).hidden = false; };
      $('#w-file', el).addEventListener('change', (e) => take(e.target.files));
      for (const ev of ['dragenter', 'dragover', 'dragleave', 'drop']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.toggle('over', ev === 'dragenter' || ev === 'dragover'); if (ev === 'drop') take(e.dataTransfer.files); });
      segmented($('#w-how', el), (v) => { how = v; $('#w-same', el).hidden = v !== 'same'; $('#w-ai', el).hidden = v === 'same'; go.textContent = v === 'same' ? 'Add worksheet' : 'Read with AI'; err.hidden = true; });
      go.addEventListener('click', async () => {
        if (busy) return;
        err.hidden = true;
        const key = how === 'same' ? readKey($('#w-key', el).value) : [];
        const fail = (m) => { err.textContent = m; err.hidden = false; };
        if (how === 'same' && !key.length) return fail('Enter the answer key, one answer per line.');
        if (S.qs.length + key.length > MAX_Q) return fail(`An assignment can have up to ${MAX_Q} questions.`);
        busy = true; go.disabled = true;
        const label = go.textContent, say = (t) => { go.innerHTML = `<span class="loader"><i></i><i></i><i></i></span>${esc(t)}`; };
        try {
          say('Reading the pages');
          if (how === 'same') {
            const room = MAX_PAGES - S.pages.length;
            if (room < 1) throw new Error(`An assignment can have up to ${MAX_PAGES} pages.`);
            const { pages, left } = await toPages(files, room, { maxSide: 1500, maxChars: 680_000 }), ids = [];
            for (const [i, p] of pages.entries()) { say(`Uploading page ${i + 1} of ${pages.length}`); const { id } = await post({ action: 'page', data: p.data }); keepPage(id, p.data); ids.push(id); }
            S.pages.push(...ids);
            const start = S.qs.length;
            key.forEach((q, i) => { q.q = `Question ${start + i + 1}`; });
            S.qs.push(...key);
            if (left) toast(`Only the first ${MAX_PAGES} pages were added.`);
          } else {
            const { pages } = await toPages(files, 6);
            say('AI is reading it. This can take a minute.');
            const r = await vision('import', { images: pages.map(({ mime, data }) => ({ mime, data })) });
            if (!r.problems.length) throw new Error("No math questions were found. Try a clearer photo, or use the worksheet as it is.");
            if (!S.title) { S.title = r.title.slice(0, 100); $('#b-title').value = S.title; }
            S.qs.push(...r.problems.map(fromImport).slice(0, MAX_Q - S.qs.length));
            toast('Check every answer before you assign this.', 'info', 5000);
          }
          save(); close(true); body();
        } catch (x) { fail(x.message); go.disabled = false; go.textContent = label; busy = false; }
      });
    }
  });
}

// ── Settings ─────────────────────────────────────────────────────────────
const opt = (list, v) => list.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('');
const tick = (k, label, tip, off) => `<label class="check top"><input type="checkbox" data-s="${k}" ${S[k] ? 'checked' : ''} ${off ? 'disabled' : ''}><span>${label}${tip ? `<small>${tip}</small>` : ''}</span></label>`;
function side() {
  const learn = S.kind === 'learn', lock = ctx.started, multi = S.classes.length > 1;
  $('#b-side').innerHTML = `
    <section><h2>Who</h2>${ctx.editing ? '' : ctx.classes.length > 1 ? `<div class="stack tight">${ctx.classes.map((c) => `<label class="check"><input type="checkbox" data-class="${c.id}" ${S.classes.includes(c.id) ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}</div>` : `<p class="muted">${esc(ctx.classes[0]?.name || '')}</p>`}
      ${!multi && ctx.students.length ? `<select class="select" id="b-who" aria-label="Which students">${opt([['all', 'Everyone in the class'], ['some', 'Only some students']], S.only ? 'some' : 'all')}</select>${S.only ? `<div class="stack tight pick-students">${ctx.students.map((s) => `<label class="check"><input type="checkbox" data-uid="${esc(s.uid)}" ${S.only.includes(s.uid) ? 'checked' : ''}><span>${esc(s.name)}</span></label>`).join('')}</div>` : ''}` : ''}</section>
    <section><h2>When</h2><div class="field"><label for="b-opens">Opens (optional)</label><input class="input" type="datetime-local" id="b-opens" data-date="opens" value="${local(S.opens)}"></div><div class="field"><label for="b-due">Due</label><input class="input" type="datetime-local" id="b-due" data-date="due" value="${local(S.due)}"></div>
      ${tick('late', 'Accept late work')}${S.late && !learn ? `<label class="b-pts">Take off<input class="input" type="number" min="0" max="100" data-n="penalty" value="${S.penalty}">% when late</label>` : ''}</section>
    ${learn ? '' : `<section><h2>Rules</h2><div class="field"><label for="b-limit">Time limit</label><select class="select" id="b-limit" data-n="limit">${opt([[0, 'None'], ...[...new Set([5, 10, 15, 20, 30, 45, 50, 60, 75, 90, 120, 180, S.limit])].filter(Boolean).sort((a, b) => a - b).map((n) => [n, `${n} minutes`])], S.limit)}</select></div>
      <div class="field"><label for="b-tries">Tries</label><select class="select" id="b-tries" data-n="tries">${opt([...new Set([1, 2, 3, 5, 10, S.tries])].sort((a, b) => a - b).map((n) => [n, n === 1 ? '1 try' : `${n} tries`]), S.tries)}</select></div>
      ${S.tries > 1 ? `<div class="field"><label for="b-keep">Score that counts</label><select class="select" id="b-keep" data-v="keep">${opt([['best', 'Best try'], ['last', 'Last try']], S.keep)}</select></div>` : ''}
      ${tick('shuffle', 'Mix up the order', 'Questions and choices, different for each student.', lock)}${tick('vary', 'Different numbers for each student', 'Problem bank questions only.', lock)}${tick('typed', 'No multiple choice where possible', 'Problem bank questions ask for a typed answer.', lock)}${tick('hints', 'Allow hints', 'Problem bank questions only.')}${tick('noai', 'Pause AI help while they work', "Turns off this site's AI tools for a student with this open.")}</section>
    <section><h2>What students see after</h2><select class="select" data-v="show" aria-label="What students see">${opt([['answers', 'Score, answers and solutions'], ['marks', 'Score and which were right'], ['score', 'Score only'], ['none', 'Nothing']], S.show)}</select>
      ${S.show === 'none' ? '' : `<select class="select" data-v="when" aria-label="When students see it">${opt([['submit', 'Right after turning it in'], ['due', 'After the due date'], ['release', 'When I release it']], S.when)}</select>`}
      ${S.show === 'answers' && S.tries > 1 && !S.vary && S.when === 'submit' ? '<p class="tip">Answers wait until a student has used every try.</p>' : ''}</section>`}
    <div class="side-foot"><p class="form-error" role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" id="b-go">${ctx.editing && !ctx.wasDraft ? 'Save changes' : 'Assign'}</button>${ctx.started ? '' : `<button class="btn btn-block" id="b-draft">${ctx.editing && !ctx.wasDraft ? 'Take back to draft' : 'Save as draft'}</button>`}</div>`;
  const el = $('#b-side'), again = () => { save(); side(); };
  el.onchange = (e) => {
    const x = e.target, d = x.dataset;
    if (d.class) { S.classes = $$('[data-class]:checked', el).map((c) => c.dataset.class); if (S.classes.length > 1) S.only = null; again(); }
    else if (x.id === 'b-who') { S.only = x.value === 'some' ? [] : null; again(); }
    else if (d.uid) { S.only = $$('[data-uid]:checked', el).map((c) => c.dataset.uid); save(); }
    else if (d.date) { S[d.date] = x.value ? new Date(x.value).getTime() : null; save(); }
    else if (d.n) { S[d.n] = Number(x.value) || 0; if (d.n === 'tries') again(); else save(); }
    else if (d.v) { S[d.v] = x.value; again(); }
    else if (d.s) { S[d.s] = x.checked; again(); $(`[data-s="${d.s}"]`)?.focus(); }
  };
  $('#b-go').addEventListener('click', () => submit(false));
  $('#b-draft')?.addEventListener('click', () => submit(true));
}
async function submit(draft) {
  const err = $('#b-side .form-error'), go = $$('#b-go, #b-draft');
  const fail = (m) => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
  err.hidden = true;
  if (!S.title.trim()) { $('#b-title').focus(); return fail('Give it a title.'); }
  if (S.only && !S.only.length) return fail('Pick at least one student, or choose everyone.');
  if (!draft && S.due && S.due < Date.now() && !ctx.editing) return fail('The due date is in the past.');
  go.forEach((b) => { b.disabled = true; });
  try {
    const { ids } = await post({ ...S, action: 'assign', id: ctx.editing || undefined, draft, qs: S.qs.map(({ p, credit, ...q }) => q) });
    if (!ctx.editing) store.del(DRAFT);
    toast(draft ? 'Saved as a draft. Students can\'t see it.' : ctx.editing && !ctx.wasDraft ? 'Saved.' : ids.length > 1 ? `Assigned to ${ids.length} classes.` : 'Assigned.', 'good');
    location.hash = `#/a/${ids[0]}`;
  } catch (e) { fail(e.message); go.forEach((b) => { b.disabled = false; }); }
}
