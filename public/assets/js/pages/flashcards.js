import { initPage, animate, stagger, utils, reduced, $, $$, h, icon, esc, store, toast, modal, confirmDialog, segmented, copyText, sound, fmtTime, shake, spring } from '../ui.js';
import { rich, check, normalize } from '../math.js';
import { COURSES, courseById } from '../topics/index.js';
import { api } from '../api.js';
import { me } from '../session.js';
import { PREMADE, premadeById, premadeMeta } from '../premade.js';

initPage('flashcards');
const view = $('#view');

// ── Local records ────────────────────────────────────────────────────────
// mine: [{ id, editKey, title, count, at, local? }]  (editKey proves ownership;
// decks from the signed-in account use the session instead)
const mine = () => store.get('fc:mine', []);
const setMine = (l) => store.set('fc:mine', l);
const ownKey = (id) => mine().find((d) => d.id === id)?.editKey;
const cacheDeck = (d) => store.set(`fc:deck:${d.id}`, d);
const cached = (id) => store.get(`fc:deck:${id}`, null);
const progress = (id) => store.get(`fc:prog:${id}`, { known: [] });
const setProgress = (id, p) => store.set(`fc:prog:${id}`, p);
let storageMode = null;

// Card text is user content: always rendered untrusted. A face that is one
// formula renders display-size so fractions stay readable.
const R = (s) => { const t = String(s ?? '').trim(); const m = t.match(/^\$([^$]+)\$$/); return rich(m ? `$\\displaystyle ${m[1]}$` : t); };
const courseChip = (id) => { const c = courseById(id); return c ? `<span class="chip"><span class="course-swatch" style="background:${c.color}"></span>${esc(c.short)}</span>` : '<span class="chip">General</span>'; };

async function loadDeck(id) {
  const pre = premadeById(id); if (pre) return pre;
  if (id.startsWith('local-')) { const d = cached(id); if (!d) throw new Error('This deck only existed on another device.'); return d; }
  try { const { deck } = await api(`/api/decks?id=${encodeURIComponent(id)}`, { method: 'GET' }); cacheDeck(deck); return deck; }
  catch (e) { const d = cached(id); if (d) { toast('Offline copy: the cloud version could not be loaded.'); return d; } throw e; }
}

// ── Router ──────────────────────────────────────────────────────────────
const routes = [
  [/^#?\/?$/, () => renderHome('discover')],
  [/^#\/mine$/, () => renderHome('mine')],
  [/^#\/new$/, () => renderEditor(null)],
  [/^#\/edit\/([\w-]+)$/, (m) => renderEditor(m[1])],
  [/^#\/deck\/([\w-]+)$/, (m) => renderDeck(m[1])],
  [/^#\/deck\/([\w-]+)\/(flip|learn|match|test)$/, (m) => renderStudy(m[1], m[2])]
];
let leaving = null;
async function route() {
  leaving?.(); leaving = null;
  const hash = location.hash || '#/';
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { window.scrollTo(0, 0); await fn(m); return; }
  }
  renderHome('discover');
}
window.addEventListener('hashchange', route);
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
function enterView() { if (!reduced) animate(view.firstElementChild, { opacity: [0, 1], y: [10, 0], duration: 500, ease: 'outExpo' }); }

// ═════════════════════════════════════════════════════════════════════════
//  Home: discover + my decks
// ═════════════════════════════════════════════════════════════════════════
let filter = { q: '', course: '' };
async function renderHome(tab) {
  view.innerHTML = `<div class="container fc-page">
    <div class="fc-hero">
      <div><p class="eyebrow">Flashcards</p><h1 class="display">Study sets, shared.</h1>
        <p class="lead muted" style="max-width:560px">Make a deck in a minute, study it four ways, and send the link or code to anyone. No account needed.</p></div>
      <form class="code-open" id="code-form"><input class="input" id="code" placeholder="Deck code" maxlength="12" autocomplete="off" aria-label="Deck code"><button class="btn">Open</button></form>
    </div>
    <div class="fc-tabs">
      <div class="seg" id="tab-seg"><button data-value="discover" class="${tab === 'discover' ? 'on' : ''}">Discover</button><button data-value="mine" class="${tab === 'mine' ? 'on' : ''}">My decks <span class="faint" style="margin-left:4px">${mine().length || ''}</span></button></div>
      ${tab === 'discover' ? `<label class="fc-search">${icon('search')}<input class="input" id="q" placeholder="Search decks" value="${esc(filter.q)}"></label>
      <select class="select" id="course-f" style="width:auto"><option value="">All courses</option>${COURSES.map((c) => `<option value="${c.id}" ${filter.course === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="other" ${filter.course === 'other' ? 'selected' : ''}>Other</option></select>` : ''}
      <span class="spacer"></span>
      <a class="btn btn-primary" href="#/new">${icon('plus')}New deck</a>
    </div>
    <div id="notes"></div>
    <div class="deck-grid" id="grid">${Array(6).fill('<div class="skeleton" style="height:170px;border-radius:16px"></div>').join('')}</div>
  </div>`;
  enterView();
  segmented($('#tab-seg'), (v) => go(v === 'mine' ? '#/mine' : '#/'));
  $('#code-form').addEventListener('submit', (e) => { e.preventDefault(); const c = $('#code').value.trim().toLowerCase().replace(/[^a-z0-9-]/g, ''); if (c) go(`#/deck/${c}`); });
  if (tab === 'mine') return renderMine();
  let t;
  $('#q').addEventListener('input', (e) => { filter.q = e.target.value; clearTimeout(t); t = setTimeout(loadDiscover, 250); });
  $('#course-f').addEventListener('change', (e) => { filter.course = e.target.value; loadDiscover(); });
  loadDiscover();
}
async function loadDiscover() {
  try {
    const qs = new URLSearchParams({ q: filter.q, course: filter.course });
    const res = await api(`/api/decks?${qs}`, { method: 'GET' });
    storageMode = res.storage;
    renderNotes();
    renderGrid(res.decks);
  } catch (e) {
    renderGrid([], e.message);
  }
}
function matches(m) {
  if (filter.course && m.course !== filter.course) return false;
  const q = filter.q.toLowerCase().trim();
  return !q || `${m.title} ${m.description} ${(m.preview || []).join(' ')}`.toLowerCase().includes(q);
}
function renderGrid(community, error) {
  const grid = $('#grid');
  const featured = PREMADE.map(premadeMeta).filter(matches);
  const head = (t, extra = '') => `<p class="eyebrow" style="grid-column:1/-1;margin-top:${extra}">${t}</p>`;
  let html = '';
  if (featured.length) html += head('Made by Quotient', '0') + featured.map(deckCard).join('');
  html += head('Community decks', featured.length ? '18px' : '0');
  if (error) html += `<div class="empty" style="grid-column:1/-1;padding:30px">Couldn't load community decks: ${esc(error)}</div>`;
  else if (!community.length) html += `<div class="empty" style="grid-column:1/-1;padding:30px">${filter.q || filter.course ? 'No community decks match that.' : 'No community decks yet. Be the first to make one.'}</div>`;
  else html += community.map(deckCard).join('');
  grid.innerHTML = html;
  staggerCards();
}
function renderNotes() {
  const n = $('#notes'); if (!n) return;
  if (storageMode === 'none') n.innerHTML = `<div class="note-bar">${icon('globe')}<span>Cloud sharing isn't set up on this server yet, so new decks are saved only in this browser. (Site owner: add the Upstash keys described in the README.)</span></div>`;
  else if (storageMode === 'file') n.innerHTML = `<div class="note-bar" style="background:var(--sunken);color:var(--ink-2)">${icon('globe')}<span>Running locally: decks are shared with anyone using this server. Add Upstash keys to share across the internet.</span></div>`;
}
function deckCard(d) {
  return `<a class="deck-card" href="#/deck/${esc(d.id)}">
    <div class="row">${courseChip(d.course)}<span class="spacer"></span><span class="faint mono" style="font-size:12px">${d.count} cards</span></div>
    <h3>${esc(d.title)}</h3>
    <div class="pv rich">${(d.preview || []).map((p) => R(p)).join(' · ')}</div>
    <div class="foot">${d.premade ? '<span class="chip chip-accent">Quotient</span>' : d.author ? `<span>${esc(d.author)}</span>` : '<span>Anonymous</span>'}${d.views ? `<span>· ${d.views} views</span>` : ''}${d.local ? '<span class="chip chip-warn">This device only</span>' : ''}</div>
  </a>`;
}
function staggerCards() { if (!reduced) animate($$('#grid > *'), { opacity: [0, 1], y: [14, 0], delay: stagger(40), duration: 500, ease: 'outExpo' }); }
function renderMine() {
  const list = mine();
  const grid = $('#grid');
  grid.innerHTML = `<a class="deck-card deck-new" href="#/new">${icon('plus')}New deck</a>` + list.map((d) => {
    const full = cached(d.id);
    return deckCard({ id: d.id, title: d.title, count: d.count, course: full?.course, preview: full?.cards?.slice(0, 3).map((c) => c.front), author: full?.author, local: d.local });
  }).join('');
  if (!list.length) grid.insertAdjacentHTML('beforeend', '<div class="empty" style="grid-column:2/-1;text-align:left;padding:30px">Decks you create show up here. Only this browser can edit them, so keep it handy.</div>');
  staggerCards();
}

// ═════════════════════════════════════════════════════════════════════════
//  Deck overview
// ═════════════════════════════════════════════════════════════════════════
async function renderDeck(id) {
  view.innerHTML = `<div class="container fc-page"><div class="skeleton" style="height:60px;width:50%;margin-bottom:20px"></div><div class="skeleton" style="height:120px"></div></div>`;
  let d;
  try { d = await loadDeck(id); } catch (e) {
    view.innerHTML = `<div class="container fc-page"><div class="empty"><h2 class="display" style="font-size:40px;color:var(--ink)">Deck not found</h2><p>${esc(e.message)}</p><p style="margin-top:18px"><a class="btn" href="#/">Back to decks</a></p></div></div>`;
    return;
  }
  const own = !!ownKey(id);
  const prog = progress(id);
  const known = prog.known.filter((k) => k < d.cards.length).length;
  const link = `${location.origin}/flashcards#/deck/${d.id}`;
  view.innerHTML = `<div class="container fc-page">
    <a class="btn btn-ghost btn-sm" href="#/" style="margin-bottom:14px">${icon('chevron', 'icon-flip')}All decks</a>
    <div class="deck-head">
      <div><div class="row">${courseChip(d.course)}<span class="faint" style="font-size:13px">${d.cards.length} cards${d.author ? ` · by ${esc(d.author)}` : ''}</span></div>
        <h1 class="display" style="margin-top:10px">${esc(d.title)}</h1>
        ${d.description ? `<p class="muted" style="max-width:640px;margin-top:6px">${esc(d.description)}</p>` : ''}</div>
      <div class="row">${own ? `<a class="btn" href="#/edit/${esc(d.id)}">${icon('edit')}Edit</a><button class="btn btn-ghost btn-icon" id="del" title="Delete deck">${icon('trash')}</button>` : `<button class="btn" id="copy-deck">${icon('copy')}Make a copy</button>`}</div>
    </div>
    <div class="modes">
      <a class="mode" href="#/deck/${esc(d.id)}/flip"><div class="mi">${icon('layers')}</div><h4>Flashcards</h4><p>Flip through and sort what you know.</p></a>
      <a class="mode" href="#/deck/${esc(d.id)}/learn"><div class="mi">${icon('target')}</div><h4>Learn</h4><p>Multiple choice, then write it.</p></a>
      <a class="mode" href="#/deck/${esc(d.id)}/match"><div class="mi">${icon('grid')}</div><h4>Match</h4><p>Race the clock to pair them.</p></a>
      <a class="mode" href="#/deck/${esc(d.id)}/test"><div class="mi">${icon('check')}</div><h4>Test</h4><p>Mixed questions, graded.</p></a>
    </div>
    ${id.startsWith('local-') ? `<div class="note-bar">${icon('globe')}<span>This deck is saved only in this browser because cloud storage isn't set up, so it can't be shared yet.</span></div>` : `
    <div class="share-box"><span class="faint" style="font-size:13px">Share code</span><span class="share-code">${esc(d.id)}</span><span class="spacer"></span>
      <button class="btn btn-sm" id="copy-link">${icon('link')}Copy link</button><button class="btn btn-sm btn-ghost" id="copy-code">${icon('copy')}Copy code</button></div>`}
    <div class="row" style="justify-content:space-between;margin-top:34px"><h3 style="font-size:18px">Cards</h3>
      <div class="prog-mini"><span>Known <b>${known}</b></span><span>Still learning <b>${d.cards.length - known}</b></span>${known ? '<button class="btn btn-ghost btn-sm" id="reset-prog">Reset</button>' : ''}</div></div>
    <div class="term-list">${d.cards.map((c, i) => `<div class="term"><div class="rich">${R(c.front)}${prog.known.includes(i) ? ' <span class="chip chip-good star">Known</span>' : ''}</div><div class="rich">${R(c.back)}</div></div>`).join('')}</div>
  </div>`;
  enterView();
  if (!reduced) animate($$('.mode'), { opacity: [0, 1], y: [12, 0], delay: stagger(50, { start: 120 }), duration: 500, ease: 'outExpo' });
  $('#copy-link')?.addEventListener('click', async () => { await copyText(link); toast('Link copied.', 'good'); });
  $('#copy-code')?.addEventListener('click', async () => { await copyText(d.id); toast('Code copied.', 'good'); });
  $('#reset-prog')?.addEventListener('click', () => { setProgress(id, { known: [] }); renderDeck(id); });
  $('#copy-deck')?.addEventListener('click', () => { store.set('fc:draft', { title: `${d.title} (copy)`, description: d.description, course: d.course, cards: d.cards }); go('#/new'); });
  $('#del')?.addEventListener('click', async () => {
    if (!(await confirmDialog('Delete this deck?', 'It will be removed for everyone who has the link. This cannot be undone.', 'Delete deck', true))) return;
    try {
      if (!id.startsWith('local-')) await api(`/api/decks?id=${encodeURIComponent(id)}`, { method: 'DELETE', body: { editKey: ownKey(id) } });
      setMine(mine().filter((x) => x.id !== id)); store.del(`fc:deck:${id}`); store.del(`fc:prog:${id}`);
      toast('Deck deleted.'); go('#/mine');
    } catch (e) { toast(e.message, 'bad'); }
  });
}

// ═════════════════════════════════════════════════════════════════════════
//  Editor
// ═════════════════════════════════════════════════════════════════════════
async function renderEditor(id) {
  let d;
  if (id) {
    if (!ownKey(id)) { toast('Only the creator can edit this deck.', 'bad'); go(`#/deck/${id}`); return; }
    try { d = await loadDeck(id); } catch (e) { toast(e.message, 'bad'); go('#/mine'); return; }
  } else {
    d = store.get('fc:draft', null) || { title: '', description: '', course: '', cards: [{ front: '', back: '' }, { front: '', back: '' }, { front: '', back: '' }] };
    store.del('fc:draft');
  }
  const author = store.get('fc:author', '');
  view.innerHTML = `<div class="container fc-page" style="max-width:980px">
    <a class="btn btn-ghost btn-sm" href="${id ? `#/deck/${esc(id)}` : '#/'}" style="margin-bottom:14px">${icon('chevron', 'icon-flip')}Back</a>
    <p class="eyebrow">${id ? 'Edit deck' : 'New deck'}</p>
    <div class="editor-meta">
      <label class="field full"><span>Title</span><input class="input" id="e-title" maxlength="120" placeholder="e.g. Unit circle values" value="${esc(d.title)}"></label>
      <label class="field full"><span>Description (optional)</span><input class="input" id="e-desc" maxlength="500" placeholder="What's in this deck?" value="${esc(d.description || '')}"></label>
      <label class="field"><span>Your name (optional, shown publicly)</span><input class="input" id="e-author" maxlength="40" placeholder="Anonymous" value="${esc(d.author ?? author)}"></label>
      <label class="field"><span>Course</span><select class="select" id="e-course"><option value="">General</option>${COURSES.map((c) => `<option value="${c.id}" ${d.course === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="other" ${d.course === 'other' ? 'selected' : ''}>Other</option></select></label>
      <div class="field"><span>Visibility</span><div class="row" style="height:42px"><label class="switch"><input type="checkbox" id="e-listed" ${d.listed !== false ? 'checked' : ''}><span class="track"></span>Show in Discover</label></div></div>
    </div>
    <div class="row" style="margin-top:26px;justify-content:space-between"><h3 style="font-size:17px">Cards <span class="faint" id="e-count"></span></h3>
      <div class="row"><button class="btn btn-sm" id="bulk">${icon('upload')}Paste a list</button><a class="btn btn-sm btn-ghost" href="/import">${icon('scan')}Import a worksheet</a></div></div>
    <p class="tip" style="margin-top:6px">Write math between dollar signs, like <code>$\\frac{1}{2}$</code> or <code>$x^2$</code>.</p>
    <div class="erows" id="erows"></div>
    <button class="btn btn-block" id="add-row" style="margin-top:10px">${icon('plus')}Add card</button>
    <div class="editor-bar"><span class="faint" style="font-size:13px" id="e-status"></span><span class="spacer"></span><a class="btn btn-ghost" href="${id ? `#/deck/${esc(id)}` : '#/'}">Cancel</a><button class="btn btn-primary" id="save">${id ? 'Save changes' : 'Create deck'}</button></div>
  </div>`;
  enterView();
  const rowsEl = $('#erows');
  const addRowEl = (c = { front: '', back: '' }, animateIn = false) => {
    const el = h(`<div class="erow"><span class="n"></span>
      <div class="ecol"><textarea class="textarea" rows="1" data-side="front" maxlength="1000" placeholder="Term">${esc(c.front)}</textarea><div class="pv rich"></div></div>
      <div class="ecol"><textarea class="textarea" rows="1" data-side="back" maxlength="1000" placeholder="Definition">${esc(c.back)}</textarea><div class="pv rich"></div></div>
      <button class="del" title="Delete card" aria-label="Delete card">${icon('trash')}</button></div>`);
    rowsEl.append(el);
    $$('textarea', el).forEach(preview);
    if (animateIn && !reduced) animate(el, { opacity: [0, 1], y: [10, 0], duration: 400, ease: 'outExpo' });
    renumber();
    return el;
  };
  const preview = (ta) => { const pv = ta.nextElementSibling; pv.innerHTML = ta.value.includes('$') ? R(ta.value) : ''; };
  const renumber = () => { $$('.erow', rowsEl).forEach((r, i) => { $('.n', r).textContent = i + 1; }); const n = collect().length; $('#e-count').textContent = `· ${n}`; };
  const collect = () => $$('.erow', rowsEl).map((r) => ({ front: $('[data-side=front]', r).value.trim(), back: $('[data-side=back]', r).value.trim() })).filter((c) => c.front || c.back);
  d.cards.forEach((c) => addRowEl(c));
  rowsEl.addEventListener('input', (e) => { if (e.target.matches('textarea')) { preview(e.target); renumber(); dirty = true; } });
  rowsEl.addEventListener('click', (e) => {
    const del = e.target.closest('.del'); if (!del) return;
    const row = del.closest('.erow');
    const done = () => { row.remove(); renumber(); };
    if (reduced) done(); else animate(row, { opacity: 0, x: -10, duration: 160, onComplete: done });
  });
  rowsEl.addEventListener('keydown', (e) => {
    // Tab out of the last definition adds a card, like Quizlet
    if (e.key === 'Tab' && !e.shiftKey && e.target.matches('[data-side=back]') && e.target.closest('.erow') === rowsEl.lastElementChild) {
      e.preventDefault(); const el = addRowEl(undefined, true); $('textarea', el).focus();
    }
  });
  $('#add-row').addEventListener('click', () => { const el = addRowEl(undefined, true); $('textarea', el).focus(); });
  $('#bulk').addEventListener('click', async () => {
    const text = await modal({
      title: 'Paste a list', width: 560,
      body: `<p class="muted" style="font-size:14px;margin-bottom:10px">One card per line. Separate term and definition with a tab, " - ", " : " or a comma.</p><textarea class="textarea" id="bulk-text" rows="10" placeholder="sin(30°) - 1/2&#10;cos(60°) - 1/2&#10;tan(45°) - 1"></textarea>`,
      actions: [{ label: 'Cancel', value: false, cls: 'btn-ghost' }, { label: 'Add cards', cls: 'btn-primary', onClick: (w) => $('#bulk-text', w).value }]
    });
    if (!text) return;
    const cards = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = l.split(/\t| - | — | : /);
      if (m.length >= 2) return { front: m[0].trim(), back: m.slice(1).join(' - ').trim() };
      const k = l.indexOf(',');
      return k > 0 ? { front: l.slice(0, k).trim(), back: l.slice(k + 1).trim() } : { front: l, back: '' };
    });
    // replace empty rows first
    $$('.erow', rowsEl).forEach((r) => { if (!$('[data-side=front]', r).value.trim() && !$('[data-side=back]', r).value.trim()) r.remove(); });
    cards.forEach((c) => addRowEl(c, true));
    toast(`Added ${cards.length} cards.`, 'good');
  });
  let dirty = false;
  $('#save').addEventListener('click', async () => {
    const cards = collect();
    const title = $('#e-title').value.trim();
    if (!title) { toast('Give your deck a title.'); $('#e-title').focus(); shake($('#e-title')); return; }
    if (cards.length < 2) { toast('Add at least 2 cards.'); return; }
    const bad = cards.findIndex((c) => !c.front || !c.back);
    if (bad >= 0) { toast(`Card ${bad + 1} needs both a term and a definition.`); shake($$('.erow', rowsEl).filter((r) => $('[data-side=front]', r).value.trim() || $('[data-side=back]', r).value.trim())[bad]); return; }
    const payload = { title, description: $('#e-desc').value.trim(), author: $('#e-author').value.trim(), course: $('#e-course').value, listed: $('#e-listed').checked, cards };
    store.set('fc:author', payload.author);
    const btn = $('#save'); btn.disabled = true; btn.innerHTML = '<span class="loader"></span>Saving';
    try {
      let newId = id;
      if (id && !id.startsWith('local-')) await api(`/api/decks?id=${encodeURIComponent(id)}`, { method: 'PUT', body: { ...payload, editKey: ownKey(id) } });
      else if (!id) {
        try { const r = await api('/api/decks', { method: 'POST', body: payload }); newId = r.id; setMine([{ id: r.id, editKey: r.editKey, title, count: cards.length, at: Date.now() }, ...mine()]); }
        catch (e) {
          if (!/not configured/i.test(e.message)) throw e;
          newId = `local-${Date.now().toString(36)}`;
          setMine([{ id: newId, editKey: 'local', title, count: cards.length, at: Date.now(), local: true }, ...mine()]);
          toast('Saved in this browser only: cloud sharing is not set up.');
        }
      }
      cacheDeck({ ...(cached(newId) || {}), id: newId, ...payload });
      setMine(mine().map((m) => (m.id === newId ? { ...m, title, count: cards.length } : m)));
      dirty = false;
      sound('good');
      toast(id ? 'Saved.' : 'Deck created. Share the code with anyone.', 'good');
      go(`#/deck/${newId}`);
    } catch (e) { toast(e.message, 'bad'); btn.disabled = false; btn.textContent = id ? 'Save changes' : 'Create deck'; }
  });
  const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', warn);
  leaving = () => window.removeEventListener('beforeunload', warn);
}

// ═════════════════════════════════════════════════════════════════════════
//  Study modes
// ═════════════════════════════════════════════════════════════════════════
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function studyShell(d, mode, inner) {
  view.innerHTML = `<div class="study">
    <div class="study-top"><a class="btn btn-ghost btn-icon" href="#/deck/${esc(d.id)}" title="Back to deck">${icon('x')}</a>
      <div class="bar bar-good" id="s-bar"><i></i></div><span class="faint mono" id="s-count" style="font-size:13px"></span></div>
    <p class="eyebrow" style="margin-bottom:12px">${esc(d.title)} · ${mode}</p>
    <div id="s-body">${inner}</div>
  </div>`;
}
const setProg = (k, n) => { const i = $('#s-bar i'); if (i) animate(i, { width: `${(k / n) * 100}%`, duration: 500, ease: 'outExpo' }); $('#s-count').textContent = `${Math.min(k, n)}/${n}`; };

async function renderStudy(id, mode) {
  let d;
  try { d = await loadDeck(id); } catch (e) { toast(e.message, 'bad'); go('#/'); return; }
  ({ flip: studyFlip, learn: studyLearn, match: studyMatch, test: studyTest })[mode](d);
}

// Flip ------------------------------------------------------------------
function studyFlip(d, subset) {
  const prog = progress(d.id);
  let order = subset || d.cards.map((_, i) => i);
  let shuffled = store.get('fc:shuffle', false);
  if (shuffled) order = shuffle(order);
  let k = 0, flipped = false, known = [], learning = [];
  studyShell(d, 'Flashcards', `
    <div class="flip-wrap"><div class="flip" id="card"><div class="flip-face front"><span class="side">Term</span><div class="rich" id="f-front"></div><span class="hint-k">Click or press space to flip</span></div><div class="flip-face back"><span class="side">Definition</span><div class="rich" id="f-back"></div></div></div></div>
    <div class="flip-actions">
      <button class="btn btn-lg know-bad" id="no">${icon('x')}Still learning</button>
      <button class="btn btn-ghost btn-icon ${shuffled ? 'on' : ''}" id="shuf" title="Shuffle">${icon('shuffle')}</button>
      <button class="btn btn-lg know-good" id="yes">${icon('check')}Know it</button>
    </div>
    <div class="counter-pills"><span class="cp-bad" id="c-bad">0</span><span class="faint" style="font-family:var(--font)">← / → to sort · space to flip</span><span class="cp-good" id="c-good">0</span></div>`);
  const card = $('#card');
  function show(dir = 0) {
    if (k >= order.length) return done();
    const c = d.cards[order[k]];
    flipped = false;
    utils.set(card, { rotateY: 0 });
    $('#f-front').innerHTML = R(c.front); $('#f-back').innerHTML = R(c.back);
    setProg(k, order.length);
    if (!reduced) animate(card, { opacity: [0, 1], x: [dir * 60, 0], rotate: [dir * 3, 0], duration: 450, ease: 'outExpo' });
  }
  function flip() {
    flipped = !flipped;
    if (reduced) utils.set(card, { rotateY: flipped ? 180 : 0 });
    else animate(card, { rotateY: flipped ? 180 : 0, duration: 650, ease: spring({ stiffness: 120, damping: 14 }) });
  }
  function sort(isKnown) {
    if (k >= order.length) return;
    const idx = order[k];
    (isKnown ? known : learning).push(idx);
    $('#c-good').textContent = known.length; $('#c-bad').textContent = learning.length;
    const kn = new Set(prog.known); if (isKnown) kn.add(idx); else kn.delete(idx);
    prog.known = [...kn]; setProgress(d.id, prog);
    const dir = isKnown ? 1 : -1;
    k++;
    if (reduced) return show(0);
    animate(card, { x: dir * 240, rotate: dir * 8, opacity: 0, duration: 260, ease: 'inQuad', onComplete: () => show(-dir * 0.6) });
  }
  function done() {
    setProg(order.length, order.length);
        sound('done');
    $('#s-body').innerHTML = `<div class="summary-big"><p class="eyebrow">Round complete</p><h2>${known.length === order.length ? 'You know them all.' : `${known.length} of ${order.length} known.`}</h2>
      <div class="row" style="justify-content:center;margin-top:24px">${learning.length ? `<button class="btn btn-primary" id="again-l">Study the ${learning.length} still learning</button>` : ''}<button class="btn" id="again-all">Restart all</button><a class="btn btn-ghost" href="#/deck/${esc(d.id)}/learn">Try Learn mode</a></div></div>`;
    enterView();
    $('#again-l')?.addEventListener('click', () => studyFlip(d, learning));
    $('#again-all').addEventListener('click', () => studyFlip(d));
  }
  card.addEventListener('click', flip);
  $('#yes').addEventListener('click', () => sort(true));
  $('#no').addEventListener('click', () => sort(false));
  $('#shuf').addEventListener('click', () => { store.set('fc:shuffle', !shuffled); studyFlip(d, subset); });
  const onKey = (e) => {
    if (e.target.matches('input, textarea') || $('.modal-wrap')) return;
    if (e.code === 'Space') { e.preventDefault(); flip(); }
    if (e.key === 'ArrowRight') sort(true);
    if (e.key === 'ArrowLeft') sort(false);
  };
  document.addEventListener('keydown', onKey);
  leaving = () => document.removeEventListener('keydown', onKey);
  show(0);
}

// Learn: MCQ first, then written. Two correct in a row = mastered. ---------------
function answerMatches(given, expected) {
  const a = normalize(given).toLowerCase().replace(/[\s.,;!?'"]+/g, ' ').trim();
  const b = normalize(expected.replace(/\$/g, '')).toLowerCase().replace(/\\[a-z]+/g, '').replace(/[{}]/g, '').replace(/[\s.,;!?'"]+/g, ' ').trim();
  if (!a) return false;
  if (a === b) return true;
  try { if (check(given, { type: 'expr', value: expected.replace(/\$/g, '') })) return true; } catch { /* not math */ }
  try { if (check(given, { type: 'num', value: expected.replace(/\$/g, ''), tol: 1e-6 })) return true; } catch { /* not numeric */ }
  return b.length > 5 && lev(a, b) <= Math.floor(b.length / 8) + 1;
}
function lev(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
function mcqFor(d, idx) {
  const others = shuffle(d.cards.map((c, i) => i).filter((i) => i !== idx && d.cards[i].back !== d.cards[idx].back)).slice(0, 3);
  return shuffle([idx, ...others]);
}
function studyLearn(d) {
  const n = d.cards.length;
  const level = Array(n).fill(0); // 0 new, 1 got MCQ, 2 mastered
  let queue = shuffle(d.cards.map((_, i) => i)), answered = false, total = 0, right = 0;
  studyShell(d, 'Learn', '<div class="card learn-card" id="lc"></div>');
  const lc = $('#lc');
  function next() {
    setProg(level.filter((l) => l === 2).length, n);
    queue = queue.filter((i) => level[i] < 2);
    if (!queue.length) return finish();
    const idx = queue[0];
    answered = false;
    const c = d.cards[idx];
    const written = level[idx] === 1 || n < 4;
    lc.innerHTML = `<div class="row"><span class="chip ${written ? 'chip-accent' : ''}">${written ? 'Write the answer' : 'Choose the answer'}</span><span class="spacer"></span><span class="faint" style="font-size:12.5px">Term</span></div>
      <div class="prompt rich">${R(c.front)}</div>
      ${written ? `<div class="row"><input class="input" id="w-in" autocomplete="off" placeholder="Type the definition"><button class="btn btn-primary" id="w-go">Check</button></div><button class="btn btn-ghost btn-sm" id="w-skip" style="margin-top:8px">Don't know</button>`
        : `<div class="choices choices-2">${mcqFor(d, idx).map((j, k) => `<button class="choice" data-j="${j}"><span class="key">${k + 1}</span><span class="rich">${R(d.cards[j].back)}</span></button>`).join('')}</div>`}
      <div class="learn-fb" id="fb"></div>`;
    if (!reduced) animate(lc, { opacity: [0, 1], x: [24, 0], duration: 400, ease: 'outExpo' });
    if (written) { const inp = $('#w-in'); inp.focus(); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (answered) next(); else grade(inp.value); } }); $('#w-go').addEventListener('click', () => grade(inp.value)); $('#w-skip').addEventListener('click', () => grade('')); }
    else lc.querySelector('.choices').addEventListener('click', (e) => { const b = e.target.closest('.choice'); if (b && !answered) grade(+b.dataset.j); });
  }
  function grade(ans) {
    if (answered) return; answered = true;
    const idx = queue[0], c = d.cards[idx];
    const ok = typeof ans === 'number' ? d.cards[ans].back === c.back : answerMatches(ans, c.back);
    total++; if (ok) right++;
    if (typeof ans === 'number') {
      $$('.choice', lc).forEach((b) => { b.disabled = true; const j = +b.dataset.j; if (d.cards[j].back === c.back) b.classList.add('correct'); else if (j === ans) b.classList.add('wrong'); });
    } else { $('#w-in').disabled = true; $('#w-in').classList.add(ok ? 'is-good' : 'is-bad'); }
    sound(ok ? 'good' : 'bad');
    if (ok) { level[idx]++; queue.push(queue.shift()); }
    else { level[idx] = 0; queue.splice(Math.min(3, queue.length), 0, queue.shift()); }
    $('#fb').innerHTML = `<div class="result ${ok ? 'good' : 'bad'}" style="display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:10px;background:var(--${ok ? 'good' : 'bad'}-soft);color:var(--${ok ? 'good' : 'bad'});font-weight:600;font-size:14px">${icon(ok ? 'check' : 'x')}${ok ? (level[idx] === 2 ? 'Mastered!' : 'Correct') : 'Not quite'}</div>
      ${!ok ? `<p style="margin-top:10px;font-size:14.5px">Answer: <span class="rich">${R(c.back)}</span></p>${typeof ans === 'string' && ans ? '<button class="btn btn-ghost btn-sm" id="override" style="margin-top:6px">I was right</button>' : ''}` : ''}
      <div class="row" style="margin-top:14px"><span class="spacer"></span><button class="btn btn-primary" id="cont">Continue</button></div>`;
    $('#cont').addEventListener('click', next); $('#cont').focus();
    $('#override')?.addEventListener('click', () => { level[idx] = 1; right++; next(); });
  }
  function finish() {
    setProg(n, n); sound('done');
    const prog = progress(d.id); prog.known = d.cards.map((_, i) => i); setProgress(d.id, prog);
    $('#s-body').innerHTML = `<div class="summary-big"><p class="eyebrow">All ${n} mastered</p><h2>Nice work.</h2><p class="muted">${right} of ${total} answers correct along the way.</p>
      <div class="row" style="justify-content:center;margin-top:24px"><button class="btn btn-primary" id="again">Learn again</button><a class="btn" href="#/deck/${esc(d.id)}/test">Take a test</a></div></div>`;
    enterView();
    $('#again').addEventListener('click', () => studyLearn(d));
  }
  const onKey = (e) => { if (/^[1-4]$/.test(e.key) && !answered && !e.target.matches('input')) $$('.choice', lc)[+e.key - 1]?.click(); else if (e.key === 'Enter' && answered && !e.target.matches('input, button')) next(); };
  document.addEventListener('keydown', onKey);
  leaving = () => document.removeEventListener('keydown', onKey);
  next();
}

// Match -----------------------------------------------------------------------
function studyMatch(d) {
  const pairs = shuffle(d.cards.map((c, i) => i)).slice(0, Math.min(6, d.cards.length));
  const tiles = shuffle(pairs.flatMap((i) => [{ i, side: 'front' }, { i, side: 'back' }]));
  const best = store.get(`fc:best:${d.id}`, null);
  studyShell(d, 'Match', `<div class="row" style="margin-bottom:14px"><span class="match-time" id="mt">0.0s</span><span class="spacer"></span>${best ? `<span class="faint" style="font-size:13px">Best ${best.toFixed(1)}s</span>` : ''}</div>
    <div class="match-grid" id="mg">${tiles.map((t, k) => `<button class="tile rich" data-k="${k}">${R(d.cards[t.i][t.side])}</button>`).join('')}</div>`);
  const t0 = performance.now(); let raf, sel = null, left = pairs.length, penalty = 0;
  const tick = () => { $('#mt').textContent = `${((performance.now() - t0) / 1000 + penalty).toFixed(1)}s`; raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  leaving = () => cancelAnimationFrame(raf);
  setProg(0, pairs.length);
  if (!reduced) animate($$('.tile'), { opacity: [0, 1], scale: [0.9, 1], delay: stagger(30), duration: 400, ease: 'outBack' });
  $('#mg').addEventListener('click', (e) => {
    const b = e.target.closest('.tile'); if (!b || b.classList.contains('gone')) return;
    const t = tiles[+b.dataset.k];
    if (!sel) { sel = { b, t }; b.classList.add('sel'); return; }
    if (sel.b === b) { b.classList.remove('sel'); sel = null; return; }
    const a = sel; sel = null;
    const f = a.t.side === 'front' ? a.t : t, bk = a.t.side === 'front' ? t : a.t;
    if (a.t.side !== t.side && d.cards[f.i].back === d.cards[bk.i].back) {
      sound('good'); left--;
      setProg(pairs.length - left, pairs.length);
      [a.b, b].forEach((x) => { x.classList.remove('sel'); x.classList.add('sel'); });
      animate([a.b, b], { scale: [1, 1.05, 0], opacity: [1, 0], duration: 380, ease: 'inBack', onComplete: () => { a.b.classList.add('gone'); b.classList.add('gone'); if (!left) win(); } });
    } else {
      sound('bad'); penalty += 1;
      a.b.classList.remove('sel');
      [a.b, b].forEach((x) => { x.classList.add('bad'); shake(x); setTimeout(() => x.classList.remove('bad'), 450); });
      toast('+1s penalty');
    }
  });
  function win() {
    cancelAnimationFrame(raf);
    const time = (performance.now() - t0) / 1000 + penalty;
    const record = !best || time < best;
    if (record) store.set(`fc:best:${d.id}`, time);
    sound('done');
    $('#s-body').innerHTML = `<div class="summary-big"><p class="eyebrow">${record ? 'New best time' : 'Matched'}</p><h2>${time.toFixed(1)} seconds</h2>${!record ? `<p class="muted">Your best is ${best.toFixed(1)}s.</p>` : ''}
      <div class="row" style="justify-content:center;margin-top:24px"><button class="btn btn-primary" id="again">Play again</button><a class="btn" href="#/deck/${esc(d.id)}">Back to deck</a></div></div>`;
    enterView();
    $('#again').addEventListener('click', () => studyMatch(d));
  }
}

// Test ----------------------------------------------------------------------------
function studyTest(d) {
  const n = Math.min(d.cards.length, 12);
  const pick = shuffle(d.cards.map((_, i) => i)).slice(0, n);
  const qs = pick.map((idx, k) => {
    const type = d.cards.length >= 4 ? ['mcq', 'tf', 'written'][k % 3] : k % 2 ? 'tf' : 'written';
    if (type === 'tf') { const truth = Math.random() < 0.5; const other = pick.find((j) => j !== idx && d.cards[j].back !== d.cards[idx].back) ?? idx; return { type, idx, shown: truth ? idx : other, truth: truth || other === idx }; }
    if (type === 'mcq') return { type, idx, opts: mcqFor(d, idx) };
    return { type, idx };
  });
  studyShell(d, 'Test', `<div class="col" style="display:flex;flex-direction:column;gap:12px" id="tq">${qs.map((q, k) => {
    const c = d.cards[q.idx];
    let body = '';
    if (q.type === 'mcq') body = `<div class="choices choices-2">${q.opts.map((j, m) => `<button class="choice" data-j="${j}"><span class="key">${m + 1}</span><span class="rich">${R(d.cards[j].back)}</span></button>`).join('')}</div>`;
    if (q.type === 'tf') body = `<p class="faint" style="font-size:13px;margin-bottom:6px">Is this the right definition?</p><div class="rich" style="font-size:16px;margin-bottom:12px;padding:12px 14px;border-radius:10px;background:var(--surface-2)">${R(d.cards[q.shown].back)}</div><div class="tf"><button class="choice" data-tf="1">True</button><button class="choice" data-tf="0">False</button></div>`;
    if (q.type === 'written') body = `<input class="input" data-w placeholder="Type the definition" autocomplete="off">`;
    return `<div class="card test-q" data-k="${k}"><span class="faint mono" style="font-size:12px">${k + 1} of ${n}</span><div class="prompt rich">${R(c.front)}</div>${body}</div>`;
  }).join('')}</div><button class="btn btn-primary btn-lg btn-block" id="t-submit" style="margin-top:16px">Submit test</button>`);
  setProg(0, n);
  const answers = Array(n).fill(null);
  const sync = () => setProg(answers.filter((a) => a !== null && a !== '').length, n);
  $('#tq').addEventListener('click', (e) => {
    const b = e.target.closest('.choice'); if (!b || b.disabled) return;
    const card = b.closest('.test-q'), k = +card.dataset.k;
    $$('.choice', card).forEach((x) => x.classList.toggle('selected', x === b));
    answers[k] = b.dataset.j !== undefined ? +b.dataset.j : b.dataset.tf === '1';
    sync();
  });
  $('#tq').addEventListener('input', (e) => { if (e.target.matches('[data-w]')) { answers[+e.target.closest('.test-q').dataset.k] = e.target.value; sync(); } });
  $('#t-submit').addEventListener('click', () => {
    let score = 0;
    qs.forEach((q, k) => {
      const card = $(`.test-q[data-k="${k}"]`), c = d.cards[q.idx], a = answers[k];
      let ok = false;
      if (q.type === 'mcq') { ok = a != null && d.cards[a].back === c.back; $$('.choice', card).forEach((b) => { b.disabled = true; const j = +b.dataset.j; if (d.cards[j].back === c.back) b.classList.add('correct'); else if (j === a) b.classList.add('wrong'); }); }
      if (q.type === 'tf') { ok = a === q.truth; $$('.choice', card).forEach((b) => { b.disabled = true; const v = b.dataset.tf === '1'; if (v === q.truth) b.classList.add('correct'); else if (v === a) b.classList.add('wrong'); }); }
      if (q.type === 'written') { ok = answerMatches(a || '', c.back); const inp = $('[data-w]', card); inp.disabled = true; inp.classList.add(ok ? 'is-good' : 'is-bad'); }
      if (ok) score++;
      if (!ok) card.insertAdjacentHTML('beforeend', `<p style="margin-top:10px;font-size:14px;color:var(--ink-2)">Answer: <span class="rich">${R(c.back)}</span></p>`);
      card.style.borderColor = ok ? 'color-mix(in srgb, var(--good) 45%, var(--line))' : 'color-mix(in srgb, var(--bad) 45%, var(--line))';
    });
    const pct = Math.round((score / n) * 100);
    sound('done');
    const sum = h(`<div class="card card-pad" style="text-align:center;margin-bottom:16px"><p class="eyebrow">Your score</p><div style="font-family:var(--serif);font-size:64px;line-height:1.1">${pct}%</div><p class="muted">${score} of ${n} correct</p><div class="row" style="justify-content:center;margin-top:14px"><button class="btn btn-primary" id="again">New test</button><a class="btn" href="#/deck/${esc(d.id)}/learn">Study with Learn</a></div></div>`);
    $('#s-body').prepend(sum);
    $('#t-submit').remove();
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (!reduced) animate(sum, { opacity: [0, 1], scale: [0.96, 1], duration: 500, ease: 'outExpo' });
    $('#again').addEventListener('click', () => studyTest(d));
  });
}

// Decks made while signed in follow the account to other computers. The server
// checks ownership by session, so these entries need no edit key of their own.
if (me) {
  api('/api/decks?mine=1', { method: 'GET' }).then(({ decks }) => {
    const have = new Set(mine().map((d) => d.id)), more = decks.filter((d) => !have.has(d.id));
    if (!more.length) return;
    setMine([...mine(), ...more.map((d) => ({ id: d.id, editKey: 'account', title: d.title, count: d.count, at: d.updatedAt }))]);
    if (/^(#\/?(mine)?)?$/.test(location.hash)) route();
  }).catch(() => {});
}
route();
