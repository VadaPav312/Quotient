import { initPage, animate, stagger, reduced, $, $$, h, icon, esc, toast, modal, confirmDialog } from '../ui.js';
import { rich } from '../math.js';
import { COURSES, courseById } from '../topics/index.js';
import { api } from '../api.js';

initPage('announcements');

const key = (d) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = key(new Date());
const fmtDay = (k, opts) => parse(k).toLocaleDateString(undefined, opts);
const ago = (t) => { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`; return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
const colorOf = (c) => courseById(c)?.color || 'var(--ink-3)';
const courseLabel = (c) => courseById(c)?.short || (c === 'other' ? 'Other' : 'General');

let data = { posts: [], hw: {}, editor: null, editorsConfigured: false, storage: 'file' };
let month = new Date(); month.setDate(1);
let selected = todayKey;

$('#prev').innerHTML = icon('chevron', 'icon-flip');
$('#next').innerHTML = icon('chevron');

async function load() {
  try { data = await api('/api/announce', { method: 'GET' }); }
  catch (e) { $('#notice').innerHTML = `<div class="card card-pad" style="margin-bottom:18px;color:var(--bad)">Couldn't load the board: ${esc(e.message)}</div>`; }
  renderAll();
}
async function act(action, payload) {
  const res = await api('/api/announce', { method: 'POST', body: { action, ...payload } });
  return res;
}
// Runs a change, then reloads the board. Signs the editor out locally if the session expired.
async function change(action, payload, okMsg) {
  try {
    await act(action, payload);
    if (okMsg) toast(okMsg, 'good');
    await load();
    return true;
  } catch (e) {
    if (/sign in/i.test(e.message)) { data.editor = null; renderAuth(); }
    toast(e.message, 'bad');
    return false;
  }
}

function renderAll() { renderAuth(); renderNotice(); renderCal(); renderDay(); renderWeek(); renderPosts(); }

// ── Auth ───────────────────────────────────────────────────────────────────
function renderAuth() {
  const el = $('#auth');
  el.innerHTML = data.editor
    ? `<span class="editor-chip"><span class="dot"></span>Editing as <b>${esc(data.editor)}</b><button class="btn btn-ghost btn-sm" id="logout">Sign out</button></span>`
    : `<button class="btn btn-sm" id="login">${icon('lock')}Editor sign in</button>`;
  $('#login')?.addEventListener('click', signIn);
  $('#logout')?.addEventListener('click', async () => { await act('logout').catch(() => {}); data.editor = null; renderAll(); toast('Signed out.'); });
  $('#post-btn').innerHTML = data.editor ? `<button class="btn btn-primary btn-sm" id="new-post">${icon('plus')}New</button>` : '';
  $('#new-post')?.addEventListener('click', () => editPost());
}
function renderNotice() {
  const n = $('#notice');
  if (n.textContent) return;
  if (data.storage === 'none') n.innerHTML = '<div class="card card-pad" style="margin-bottom:18px">Cloud storage isn\'t set up on this server, so the board can\'t be saved. Add the Upstash keys from the README.</div>';
}
function signIn() {
  if (!data.editorsConfigured) {
    modal({ title: 'No editor accounts yet', width: 440, body: '<p class="muted">The site owner needs to create editor accounts first by running <code>npm run add-editor</code> on the server (see the README).</p>' });
    return;
  }
  modal({
    title: 'Editor sign in', width: 420,
    body: `<form class="form" id="login-form" autocomplete="on">
      <p class="muted" style="font-size:14px">Only people with an editor account can change announcements and homework.</p>
      <label class="field"><span>Username</span><input class="input" name="username" autocomplete="username" required maxlength="40"></label>
      <label class="field"><span>Password</span><input class="input" name="password" type="password" autocomplete="current-password" required maxlength="200"></label>
      <div class="form-err" id="login-err"></div>
      <button class="btn btn-primary btn-block" type="submit">Sign in</button>
    </form>`,
    onMount: (wrap, close) => {
      const f = $('#login-form', wrap);
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = $('button[type=submit]', f); btn.disabled = true; btn.innerHTML = '<span class="loader"></span>Signing in';
        try {
          const r = await act('login', { username: f.username.value, password: f.password.value });
          data.editor = r.editor; close(true); renderAll(); toast(`Signed in as ${r.editor}.`, 'good');
        } catch (err) {
          $('#login-err', wrap).textContent = err.message; f.password.value = ''; f.password.focus();
          btn.disabled = false; btn.textContent = 'Sign in';
          if (!reduced) animate(f, { x: [0, -6, 6, -4, 4, 0], duration: 360 });
        }
      });
    }
  });
}

// ── Calendar ─────────────────────────────────────────────────────────────────
function renderCal() {
  $('#cal-title').textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const start = new Date(month); start.setDate(1 - month.getDay());
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = key(d), items = data.hw[k] || [];
    const out = d.getMonth() !== month.getMonth();
    if (i === 35 && out) break; // drop an all-next-month last row
    cells.push(`<button class="cell${out ? ' out' : ''}${k === todayKey ? ' today' : ''}${k === selected ? ' sel' : ''}${d.getDay() % 6 === 0 ? ' weekend' : ''}" data-k="${k}" aria-label="${esc(fmtDay(k, { weekday: 'long', month: 'long', day: 'numeric' }))}, ${items.length} assignments">
      <span class="num">${d.getDate()}</span>
      ${items.slice(0, 3).map((it) => `<span class="tag" style="--c:${colorOf(it.course)}">${esc(it.title)}</span>`).join('')}
      ${items.length > 3 ? `<span class="more">+${items.length - 3} more</span>` : ''}
    </button>`);
  }
  $('#grid').innerHTML = cells.join('');
}
$('#grid').addEventListener('click', (e) => {
  const c = e.target.closest('.cell'); if (!c) return;
  selectDay(c.dataset.k);
});
function selectDay(k, scroll) {
  selected = k;
  const d = parse(k);
  if (d.getMonth() !== month.getMonth() || d.getFullYear() !== month.getFullYear()) { month = new Date(d.getFullYear(), d.getMonth(), 1); }
  renderCal(); renderDay();
  if (!reduced) animate('#day', { opacity: [0.4, 1], y: [6, 0], duration: 350, ease: 'outExpo' });
  if (scroll) $('#day').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
}
const shiftMonth = (n) => {
  month = new Date(month.getFullYear(), month.getMonth() + n, 1);
  renderCal();
  if (!reduced) animate('#grid', { opacity: [0, 1], x: [n * 24, 0], duration: 400, ease: 'outExpo' });
};
$('#prev').addEventListener('click', () => shiftMonth(-1));
$('#next').addEventListener('click', () => shiftMonth(1));
$('#today').addEventListener('click', () => selectDay(todayKey));
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select') || $('.modal-wrap')) return;
  if (e.key === 'ArrowLeft' && e.shiftKey) shiftMonth(-1);
  if (e.key === 'ArrowRight' && e.shiftKey) shiftMonth(1);
});

function hwHtml(it, date) {
  return `<div class="hw" style="--c:${colorOf(it.course)}"><span class="bar-c"></span>
    <div><span class="chip"><span class="course-swatch" style="background:${colorOf(it.course)}"></span>${esc(courseLabel(it.course))}</span>
      <h4>${esc(it.title)}</h4>${it.details ? `<div class="det rich">${rich(it.details)}</div>` : ''}
      <div class="by">Posted by ${esc(it.editedBy || it.author)} · ${ago(it.updatedAt)}</div></div>
    ${data.editor ? `<div class="tools"><button class="btn btn-ghost btn-icon btn-sm" data-edit-hw="${esc(it.id)}" data-date="${date}" title="Edit">${icon('edit')}</button><button class="btn btn-ghost btn-icon btn-sm" data-del-hw="${esc(it.id)}" data-date="${date}" title="Delete">${icon('trash')}</button></div>` : '<span></span>'}
  </div>`;
}
function renderDay() {
  const items = data.hw[selected] || [];
  const isToday = selected === todayKey;
  $('#day').innerHTML = `<div class="day-head"><h3>${isToday ? 'Today · ' : ''}${esc(fmtDay(selected, { weekday: 'long', month: 'long', day: 'numeric' }))}</h3>
      ${data.editor ? `<button class="btn btn-sm" id="add-hw">${icon('plus')}Add homework</button>` : ''}</div>
    <div class="hw-list">${items.length ? items.map((it) => hwHtml(it, selected)).join('') : `<div class="empty-day">No homework posted for this day.</div>`}</div>`;
  $('#add-hw')?.addEventListener('click', () => editHw(null, selected));
}
function findHw(id, date) { return (data.hw[date] || []).find((x) => x.id === id); }
document.addEventListener('click', async (e) => {
  const ed = e.target.closest('[data-edit-hw]');
  if (ed) return editHw(findHw(ed.dataset.editHw, ed.dataset.date), ed.dataset.date);
  const del = e.target.closest('[data-del-hw]');
  if (del) {
    const it = findHw(del.dataset.delHw, del.dataset.date);
    if (it && await confirmDialog('Delete this assignment?', `"${it.title}" will be removed for everyone.`, 'Delete', true)) change('hw.delete', { id: it.id, date: del.dataset.date }, 'Assignment deleted.');
    return;
  }
  const ep = e.target.closest('[data-edit-post]');
  if (ep) return editPost(data.posts.find((p) => p.id === ep.dataset.editPost));
  const dp = e.target.closest('[data-del-post]');
  if (dp) {
    const p = data.posts.find((x) => x.id === dp.dataset.delPost);
    if (p && await confirmDialog('Delete this announcement?', `"${p.title}" will be removed for everyone.`, 'Delete', true)) change('post.delete', { id: p.id }, 'Announcement deleted.');
  }
});

const courseOptions = (sel) => `<option value="">General</option>${COURSES.map((c) => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="other" ${sel === 'other' ? 'selected' : ''}>Other</option>`;
function formModal(title, fields, submitLabel, onSubmit) {
  return modal({
    title, width: 520,
    body: `<form class="form" id="f">${fields}<div class="form-err" id="f-err"></div><div class="row"><span class="spacer"></span><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit">${submitLabel}</button></div></form>`,
    onMount: (wrap, close) => {
      const f = $('#f', wrap);
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = $('button[type=submit]', f); btn.disabled = true;
        try { await onSubmit(f); close(true); }
        catch (err) { $('#f-err', wrap).textContent = err.message; btn.disabled = false; if (/sign in/i.test(err.message)) { data.editor = null; renderAll(); } }
      });
    }
  });
}
function editHw(it, date) {
  formModal(it ? 'Edit homework' : 'Add homework', `
    <div class="two"><label class="field"><span>Due date</span><input class="input" type="date" name="date" value="${date}" required></label>
    <label class="field"><span>Course</span><select class="select" name="course">${courseOptions(it?.course || '')}</select></label></div>
    <label class="field"><span>Assignment</span><input class="input" name="title" maxlength="140" required placeholder="e.g. Worksheet 4.2, problems 1–20 odd" value="${esc(it?.title || '')}"></label>
    <label class="field"><span>Details (optional)</span><textarea class="textarea" name="details" rows="3" maxlength="1500" placeholder="Links, page numbers, notes. Math works with $x^2$.">${esc(it?.details || '')}</textarea></label>`,
  it ? 'Save' : 'Add', async (f) => {
    const payload = { date: f.date.value, course: f.course.value, title: f.title.value, details: f.details.value };
    await act(it ? 'hw.update' : 'hw.create', it ? { ...payload, id: it.id, from: date } : payload);
    toast(it ? 'Homework updated.' : 'Homework added.', 'good');
    selected = payload.date;
    await load();
    selectDay(payload.date);
  });
}
function editPost(p) {
  formModal(p ? 'Edit announcement' : 'New announcement', `
    <label class="field"><span>Title</span><input class="input" name="title" maxlength="140" required value="${esc(p?.title || '')}" placeholder="e.g. Unit 3 test moved to Friday"></label>
    <label class="field"><span>Message</span><textarea class="textarea" name="body" rows="6" maxlength="4000" placeholder="Use **bold** and $math$.">${esc(p?.body || '')}</textarea></label>
    <label class="switch"><input type="checkbox" name="pinned" ${p?.pinned ? 'checked' : ''}><span class="track"></span>Pin to the top</label>`,
  p ? 'Save' : 'Post', async (f) => {
    const payload = { title: f.title.value, body: f.body.value, pinned: f.pinned.checked };
    await act(p ? 'post.update' : 'post.create', p ? { ...payload, id: p.id } : payload);
    toast(p ? 'Announcement updated.' : 'Announcement posted.', 'good');
    await load();
  });
}

// ── Side column ──────────────────────────────────────────────────────────────
function renderWeek() {
  const days = [];
  for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() + i); days.push(key(d)); }
  $('#week').innerHTML = days.map((k, i) => {
    const items = data.hw[k] || [];
    return `<button class="week-day" data-week="${k}"><div><div class="wd">${i === 0 ? 'Today' : i === 1 ? 'Tmrw' : esc(fmtDay(k, { weekday: 'short' }))}</div><div class="wn">${parse(k).getDate()}</div></div>
      ${items.length ? `<ul>${items.map((it) => `<li style="--c:${colorOf(it.course)}">${esc(it.title)}</li>`).join('')}</ul>` : '<div class="none">Nothing due</div>'}</button>`;
  }).join('');
}
$('#week').addEventListener('click', (e) => { const b = e.target.closest('[data-week]'); if (b) selectDay(b.dataset.week, true); });

function renderPosts() {
  const el = $('#posts');
  if (!data.posts.length) { el.innerHTML = `<div class="empty-day">No announcements yet.${data.editor ? ' Post the first one.' : ''}</div>`; return; }
  el.innerHTML = data.posts.map((p) => `<article class="card post${p.pinned ? ' pinned' : ''}">
    <div class="post-top"><div style="flex:1;min-width:0">${p.pinned ? `<span class="chip chip-accent" style="margin-bottom:6px">${icon('flag')}Pinned</span>` : ''}<h4>${esc(p.title)}</h4>
      <div class="meta">${esc(p.author)} · ${ago(p.createdAt)}${p.updatedAt - p.createdAt > 60000 ? ` · edited${p.editedBy && p.editedBy !== p.author ? ` by ${esc(p.editedBy)}` : ''}` : ''}</div></div>
      ${data.editor ? `<div class="tools"><button class="btn btn-ghost btn-icon btn-sm" data-edit-post="${esc(p.id)}" title="Edit">${icon('edit')}</button><button class="btn btn-ghost btn-icon btn-sm" data-del-post="${esc(p.id)}" title="Delete">${icon('trash')}</button></div>` : ''}</div>
    ${p.body ? `<div class="body rich">${rich(p.body)}</div>` : ''}
  </article>`).join('');
  if (!reduced) animate($$('.post', el), { opacity: [0, 1], y: [10, 0], delay: stagger(40), duration: 450, ease: 'outExpo' });
}

renderCal(); renderDay(); renderWeek();
load();
