// Live class events: the teacher's big screen and the student's phone.
import { initPage, me, $, $$, h, icon, esc, toast, modal, sound, animate, reduced, confirmDialog, stagger } from '../ui.js';
import { api } from '../api.js';
import { rich, tex } from '../math.js';
import { choiceHtml, previewTex } from '../problem.js';
import { COURSES, topicById } from '../topics/index.js';
import { FAMILIES, question, diagnose, TITLES, texOf, toExpr } from '../mistakes.js';
import { whyCard } from '../why.js';
import qrcode from '../../vendor/qrcode.js';

initPage('live');
const view = $('#view'), params = new URLSearchParams(location.search);
const call = (action, body = {}) => api('/api/live', { body: { action, ...body } });
const KIND = {
  map: ['target', 'Mistake Map', 'Everyone answers. The class sorts itself by how they were thinking.'],
  race: ['bolt', 'Speed Race', 'Right and fast scores most. Leaderboard after every question.'],
  tug: ['users', 'Tug of War', 'Two teams. Every right answer pulls the rope.'],
  spot: ['eye', 'Spot the Slip', 'Is this line right, or is there a mistake hiding in it?'],
  poll: ['chart', 'Quick Poll', 'Ask anything. Watch the answers come in. No points.']
};
const math = (s) => { try { return tex(texOf(toExpr(s))); } catch { return esc(s); } };
const qHtml = (q) => rich(q.q, { trusted: q.bank });
const chHtml = (q, c) => (q.bank ? choiceHtml({}, c) : rich(c));
const card = (w) => { const d = w?.after && diagnose(w.before, w.after); return d ? whyCard(d) : null; };
let timer = 0, skew = 0; // skew: server clock minus this one
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms * (0.85 + Math.random() * 0.3)); };
const left = (g) => Math.max(0, g.ends - (Date.now() + skew));

// ── Joining ──────────────────────────────────────────────────────────────
const SEAT = 'quotient-live';
const seat = { get: () => { try { return JSON.parse(sessionStorage.getItem(SEAT)); } catch { return null; } }, set: (s) => { try { s ? sessionStorage.setItem(SEAT, JSON.stringify(s)) : sessionStorage.removeItem(SEAT); } catch { /* private mode */ } } };
function joinPage(code = '') {
  view.innerHTML = `<form class="live-join"><h1 class="display">Join in</h1><input class="input code-in" id="code" maxlength="7" placeholder="CODE" aria-label="Event code" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}"><input class="input" id="nick" maxlength="20" placeholder="Your name" aria-label="Your name" autocomplete="nickname" value="${esc(me?.role === 'student' ? me.name : '')}"><p class="form-error" role="alert" hidden></p><button class="btn btn-primary btn-lg">Join</button><p class="faint" style="text-align:center">No account needed.${me?.role === 'teacher' ? ' <a class="link" href="/live?host">Host an event</a>' : me ? '' : ' Teachers: <a class="link" href="/login?next=/live">sign in</a> to host.'}</p></form>`;
  $('form', view).addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('button', view), err = $('.form-error', view); b.disabled = true; err.hidden = true;
    try { const r = await call('join', { code: $('#code').value, name: $('#nick').value }); seat.set({ code: r.code, pid: r.pid, key: r.key }); play(r); } catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; }
  });
}

// ── A player's phone ─────────────────────────────────────────────────────
let shown = '';
async function look() {
  const s = seat.get();
  try { const r = await call('look', s); if (!r.me) { seat.set(null); toast('Join the event again.'); return joinPage(s.code); } play(r); } catch (e) { if (/No live event/.test(e.message)) { seat.set(null); clearTimeout(timer); view.innerHTML = '<div class="say"><h2>This event is over</h2><p><a class="link" href="/live">Join another</a></p></div>'; return; } later(look, 2500); }
}
const say = (title, text = '', cls = '') => `<div class="say ${cls}"><h2>${title}</h2><p>${text}</p></div>`;
function play(g) {
  skew = g.now - Date.now();
  const soon = g.state === 'ask' && g.starts > Date.now() + skew, stamp = [g.state, g.n, !!g.mine, !!g.why, soon].join();
  later(look, soon ? 700 : g.state === 'ask' ? 1300 : 1700);
  if (g.state === 'end') clearTimeout(timer);
  if (stamp === shown) return;
  shown = stamp;
  const top = `<p class="me"><b>${esc(g.me.name)}</b><span>${g.kind === 'tug' ? `Team ${g.me.team === 'A' ? 'Blue' : 'Orange'}` : g.kind === 'poll' ? '' : `${g.me.score.toLocaleString()} points`}</span></p>`;
  view.innerHTML = `<div class="play">${top}<div id="p"></div></div>`;
  const p = $('#p');
  if (g.state === 'lobby') p.innerHTML = say("You're in", 'Watch the big screen. It starts soon.');
  else if (g.state === 'end') { seat.set(null); p.innerHTML = say(g.kind === 'poll' ? 'Thanks!' : g.kind === 'tug' ? ((g.teams[g.me.team] || 0) >= (g.teams[g.me.team === 'A' ? 'B' : 'A'] || 0) ? 'Your team won' : 'Good fight') : g.place === 1 ? 'You won!' : `You finished ${nth(g.place)}`, g.kind === 'poll' ? '' : `${g.me.score.toLocaleString()} points`, 'good'); } else if (soon) p.innerHTML = say('Get ready', `Question ${g.n + 1} of ${g.total}`);
  else if (g.state === 'ask') { if (g.mine) p.innerHTML = say('Locked in', 'Look up at the big screen.'); else ask(p, g); } else result(p, g);
  if (!reduced) animate(p.children, { opacity: [0, 1], y: [12, 0], duration: 380, delay: stagger(50), ease: 'outExpo' });
}
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
function ask(p, g) {
  const { q } = g, send = async (v) => {
    $$('button, input', p).forEach((b) => { b.disabled = true; });
    try { await call('answer', { ...seat.get(), n: g.n, v: String(v) }); sound('tick'); shown = ''; } catch (e) { toast(e.message, 'bad'); }
    look();
  };
  p.innerHTML = `<div class="live-q">${qHtml(q)}</div>${q.choices ? `<div class="choices">${q.choices.map((c, i) => `<button class="choice" data-i="${i}"><span class="key">${i + 1}</span><span class="rich">${chHtml(q, c)}</span></button>`).join('')}</div>`
    : `<form><input class="input input-mono" aria-label="Your answer" placeholder="Your answer" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="answer-preview" style="text-align:center;min-height:30px;margin-top:8px"></div><div class="keys">${['x', '^2', '^', '+', '-', '/', '(', ')'].map((k) => `<button type="button" data-k="${k}">${k === '^2' ? 'x²' : k}</button>`).join('')}</div><button class="btn btn-primary btn-lg btn-block">Send</button></form>`}`;
  p.addEventListener('click', (e) => { const c = e.target.closest('[data-i]'); if (c) send(c.dataset.i); const k = e.target.closest('[data-k]'); if (k) { const i = $('input', p), at = i.selectionStart ?? i.value.length; i.value = i.value.slice(0, at) + k.dataset.k + i.value.slice(i.selectionEnd ?? at); i.focus(); i.selectionStart = i.selectionEnd = at + k.dataset.k.length; i.dispatchEvent(new Event('input')); } });
  $('input', p)?.addEventListener('input', (e) => { $('.answer-preview', p).innerHTML = previewTex(e.target.value); });
  $('form', p)?.addEventListener('submit', (e) => { e.preventDefault(); const v = $('input', p).value.trim(); if (v) send(v); });
}
function result(p, g) {
  const m = g.mine, right = g.answer.show ? tex(g.answer.show) : g.answer.right >= 0 ? chHtml(g.q, g.q.choices[g.answer.right]) : '';
  if (g.kind === 'poll') { p.innerHTML = say(m ? 'Thanks' : 'Time ran out', 'See what everyone said on the big screen.'); return; }
  p.innerHTML = say(!m ? 'Time ran out' : m.ok ? 'Right!' : 'Not quite', m?.ok ? `+${m.pts} points` : `The answer is ${right}`, `${m?.ok ? 'good' : 'bad'} ${g.why ? 'short' : ''}`);
  if (m && !g.why) sound(m.ok ? 'good' : 'bad');
  const w = g.why && card(g.why);
  if (w) p.append(w);
}

// ── Making an event ──────────────────────────────────────────────────────
function builder() {
  let kind = 'map', qs = [];
  const secs = () => Number($('#secs').value), cls = params.get('class');
  view.innerHTML = `<header class="page-head"><h1 class="display">Go live</h1><a class="btn btn-ghost" href="/live?join">Join one instead</a></header><div class="live-kinds">${Object.entries(KIND).map(([k, [i, t, s]]) => `<button data-kind="${k}" class="${k === kind ? 'on' : ''}">${icon(i)}<b>${t}</b><span>${s}</span></button>`).join('')}</div>
    <div class="live-build"><section class="card" id="src"></section><aside class="card stack"><div class="field"><label for="title">Name</label><input class="input" id="title" maxlength="80" value="Mistake Map"></div><div class="field"><label for="secs">Time per question</label><select class="select" id="secs">${[15, 20, 30, 45, 60, 90, 120].map((s) => `<option value="${s}" ${s === 45 ? 'selected' : ''}>${s} seconds</option>`).join('')}</select></div><h3 id="qn" style="font-size:16px"></h3><ul class="live-qs"></ul><button class="btn btn-accent btn-lg btn-block" id="go">Open the room</button></aside></div>`;
  const list = () => { $('#qn').textContent = `${qs.length} ${qs.length === 1 ? 'question' : 'questions'}`; $('.live-qs').innerHTML = qs.map((q, i) => `<li><span class="rich">${q.t ? esc(topicById(q.t).title) : rich(q.q)}</span><button class="btn btn-ghost btn-icon btn-sm" data-drop="${i}" aria-label="Remove">${icon('x')}</button></li>`).join(''); $('#go').disabled = !qs.length; };
  const fromFamily = (id) => {
    const q = question(id);
    if (kind !== 'spot') return { ...q, bugs: q.bugs.map((b) => ({ ...b, title: TITLES[b.id] })) };
    const b = q.bugs[Math.floor(Math.random() * q.bugs.length)], bad = Math.random() < 0.6, line = (a, c) => (a.includes('=') ? `${a.startsWith('f') ? `f(x) = ${texOf(toExpr(a.split('=')[1]))}` : a.split('=').map((x) => texOf(toExpr(x))).join(' = ')} \\;\\Rightarrow\\; ${c.replace(/^(x|f'\(x\))=.*/, '$1')} = ${texOf(toExpr(c.split('=')[1]))}` : `${texOf(toExpr(a))} = ${texOf(toExpr(c))}`);
    const ok = b.before.includes('=') ? `${b.after.split('=')[0]}=${q.answer}` : q.answer;
    return { q: `$${line(b.before, bad ? b.after : ok)}$`, choices: ['This is right', "There's a mistake"], right: bad ? 1 : 0, why: bad ? { before: b.before, after: b.after } : null };
  };
  const source = () => {
    const fam = `<h2 style="font-size:19px;margin-bottom:4px">Questions that reveal how students think</h2><p class="muted" style="margin-bottom:14px">New numbers every time. Quotient knows the wrong answers each of these tends to cause.</p><div class="fams">${Object.entries(FAMILIES).map(([id, [n]], i) => `<label><input type="checkbox" value="${id}" ${[0, 2, 6].includes(i) ? 'checked' : ''}>${n}</label>`).join('')}</div><button class="btn btn-primary" id="mk" style="margin-top:16px">${icon('plus')}Add these</button>`;
    const bank = kind === 'race' || kind === 'tug' ? `<hr style="border:0;border-top:1px solid var(--line);margin:24px 0"><h2 style="font-size:19px;margin-bottom:12px">Or any topic from a course</h2><div class="row row-wrap"><select class="select" id="topic" aria-label="Topic" style="flex:1;min-width:200px">${COURSES.map((c) => `<optgroup label="${esc(c.name)}">${c.units.flatMap((u) => u.topics).map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</optgroup>`).join('')}</select><button class="btn" id="mk-t">${icon('plus')}Add 5</button></div>` : '';
    const own = kind === 'spot' ? '' : `${kind === 'poll' ? '' : '<hr style="border:0;border-top:1px solid var(--line);margin:24px 0">'}<h2 style="font-size:19px;margin-bottom:12px">${kind === 'poll' ? 'Your question' : 'Or write your own'}</h2><div class="stack"><input class="input" id="own-q" maxlength="500" placeholder="${kind === 'poll' ? 'How ready do you feel for the test?' : 'Solve 2x + 6 = 10. Use $...$ for math.'}" aria-label="Question">${kind === 'poll' ? '<textarea class="textarea" id="own-c" rows="4" aria-label="Choices, one per line" placeholder="One choice per line">Ready\nAlmost there\nI need help</textarea>' : '<input class="input" id="own-a" maxlength="200" placeholder="Right answer, like 2" aria-label="Right answer">'}<button class="btn" id="mk-o" style="justify-self:start;width:max-content">${icon('plus')}Add question</button></div>`;
    $('#src').innerHTML = (kind === 'poll' ? '' : fam) + bank + own; list();
  };
  $('.live-kinds').addEventListener('click', (e) => { const b = e.target.closest('[data-kind]'); if (!b) return; const was = KIND[kind][1]; kind = b.dataset.kind; if ($('#title').value === was) $('#title').value = KIND[kind][1]; qs = []; $$('.live-kinds button').forEach((x) => x.classList.toggle('on', x === b)); source(); });
  view.addEventListener('click', (e) => {
    const room = 20 - qs.length, add = (l) => { if (l.length > room) toast('An event can have up to 20 questions.'); qs.push(...l.slice(0, room)); list(); };
    if (e.target.closest('#mk')) { const ids = $$('.fams :checked').map((i) => i.value); if (!ids.length) return toast('Pick at least one.'); add(ids.map(fromFamily)); }
    if (e.target.closest('#mk-t')) add([1, 1, 2, 2, 3].map((d) => ({ t: $('#topic').value, seed: Math.floor(Math.random() * 1e6), d })));
    if (e.target.closest('#mk-o')) { const q = $('#own-q').value.trim(); if (!q) return toast('Type a question first.'); if (kind === 'poll') { const choices = $('#own-c').value.split('\n').map((s) => s.trim()).filter(Boolean); if (choices.length < 2) return toast('Add at least two choices.'); add([{ q, choices }]); } else { const answer = $('#own-a').value.trim(); if (!answer) return toast('Type the right answer.'); add([{ q, answer }]); } $('#own-q').value = ''; }
    const d = e.target.closest('[data-drop]'); if (d) { qs.splice(+d.dataset.drop, 1); list(); }
  });
  $('#go').addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    try { const g = await call('create', { kind, title: $('#title').value, class: cls || undefined, qs: qs.map((q) => ({ ...q, secs: secs() })) }); history.replaceState(null, '', `/live?host=${g.code}`); hosting(g); } catch (x) { toast(x.message, 'bad'); $('#go').disabled = false; }
  });
  source();
  qs = ['square', 'distribute', 'fractions'].map(fromFamily); list();
}

// ── The teacher's screen ─────────────────────────────────────────────────
let G = null, drawn = '', acting = false;
const act = async (d, more = {}) => { if (acting) return; acting = true; try { hosting(await call('host', { code: G.code, do: d, ...more })); } catch (e) { toast(e.message, 'bad'); } acting = false; };
async function watch() { if (acting) return later(watch, 500); try { const g = await call('host', { code: G.code, do: 'look' }); if (!acting) hosting(g); } catch (e) { if (/No live event/.test(e.message)) { clearTimeout(timer); toast(e.message); return builder(); } later(watch, 2500); } }
function hosting(g) {
  G = g; skew = g.now - Date.now();
  if (g.state !== 'end') later(watch, g.state === 'show' ? 4000 : 1100); else clearTimeout(timer);
  const stamp = `${g.state}${g.qi}${g.sent}`, fresh = stamp !== drawn;
  drawn = stamp;
  ({ lobby, ask: asking, show: showing, end: ending })[g.state](g, fresh);
}
const foot = (html) => `<div class="live-foot">${html}</div>`;
function lobby(g, fresh) {
  if (fresh) {
    const url = `${location.origin}/live?code=${g.code}`, qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    view.innerHTML = `<div class="lobby"><div class="qr">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><div><p class="where">Scan, or go to <b>${esc(location.host)}/live</b> and enter</p><p class="big-code">${g.code}</p><h1 class="display" style="font-size:44px">${esc(g.title)}</h1><div class="crowd" aria-live="polite"></div><div class="row row-wrap"><button class="btn btn-accent btn-lg" id="start">Start</button><button class="btn" id="bots">${icon('plus')}Add practice players</button></div><p class="faint" style="margin-top:10px;font-size:13.5px">Practice players are made up, for trying this out. Click a name to remove it.</p></div></div>`;
    $('#start').addEventListener('click', () => (G.players.length ? act('next') : toast('Wait for someone to join first.')));
    $('#bots').addEventListener('click', () => act('bots'));
    $('.crowd').addEventListener('click', async (e) => { const b = e.target.closest('[data-p]'); if (b && await confirmDialog(`Remove ${b.textContent}?`, 'They can join again with the code.', 'Remove', true)) act('kick', { id: b.dataset.p }); });
  }
  const c = $('.crowd'), have = new Set($$('[data-p]', c).map((b) => b.dataset.p));
  $$('[data-p]', c).forEach((b) => { if (!g.players.some((p) => p.id === b.dataset.p)) b.remove(); });
  for (const p of g.players) if (!have.has(p.id)) { const b = h(`<button data-p="${esc(p.id)}" class="${g.kind === 'tug' ? p.team : ''} ${p.bot ? 'bot' : ''}">${esc(p.name)}</button>`); c.append(b); if (!reduced) animate(b, { scale: [0.6, 1], opacity: [0, 1], duration: 450, ease: 'outBack' }); }
  if (!g.players.length) c.innerHTML = '<span class="faint">Waiting for people…</span>'; else $('.faint', c)?.remove();
}
let tick = 0;
function asking(g, fresh) {
  const q = g.qs[g.qi];
  if (fresh) {
    view.innerHTML = `<div class="live-bar"><span class="faint">${g.qi + 1} of ${g.qs.length}</span><div class="time"><i></i></div><span class="count"></span></div><div class="live-q">${qHtml(q)}</div>${g.kind === 'tug' ? rope(g) : ''}<div class="slot"></div><p class="live-n"></p>${foot('<button class="btn btn-lg" id="stop">Show answers</button>')}`;
    $('#stop').addEventListener('click', () => act('show'));
    cancelAnimationFrame(tick);
    const run = () => {
      if (G !== null && G.state === 'ask' && G.qi === g.qi && $('.live-bar .count')) {
        const now = Date.now() + skew, ms = left(G), wait = G.started - now;
        $('.live-bar .count').textContent = wait > 0 ? Math.ceil(wait / 1000) : Math.ceil(ms / 1000);
        $('.time i').style.width = `${Math.min(100, (ms / (q.secs * 1000)) * 100)}%`; $('.time').classList.toggle('low', ms < 6000);
        if (ms <= 0 && !acting) act('show'); else tick = requestAnimationFrame(run);
      }
    };
    run();
  }
  if (q.choices) $('.slot').innerHTML = bars(g, g.kind === 'poll'); // votes stay hidden until the end, except in a poll
  $('.live-n').innerHTML = `${g.answers.length}<small>of ${g.players.length} answered</small>`;
  if (g.kind === 'tug') pull(g);
  if (g.players.length && g.answers.length >= g.players.length && !acting) act('show');
}
function bars(g, counts) {
  const q = g.qs[g.qi], n = q.choices.map((_, i) => g.answers.filter((a) => Number(a.v) === i).length), max = Math.max(1, ...n);
  return `<div class="live-choices">${q.choices.map((c, i) => `<div class="${counts && i === q.right ? 'yes' : ''}"><i style="width:${counts ? (n[i] / max) * 100 : 0}%"></i><span class="rich">${chHtml(q, c)}</span>${counts ? `<b>${n[i]}</b>` : ''}</div>`).join('')}</div>`;
}
function rope() {
  const man = (x, c) => `<g transform="translate(${x} 60)" stroke="${c}" stroke-width="6" stroke-linecap="round" fill="none"><circle cx="0" cy="0" r="11" fill="${c}" stroke="none"/><path d="M0 16V52M0 26L${x < 500 ? 34 : -34} 40M0 52l-14 34M0 52l16 32"/></g>`;
  return `<div class="rope"><svg viewBox="0 0 1000 210"><path d="M500 30V190" stroke="var(--ink-4)" stroke-width="3" stroke-dasharray="7 8"/><g class="pull"><path d="M150 100H850" stroke="#a5753b" stroke-width="9" stroke-linecap="round"/><path d="M500 78v44" stroke="var(--bad)" stroke-width="9"/>${[130, 205, 280].map((x) => man(x, 'var(--accent)')).join('')}${[720, 795, 870].map((x) => man(x, '#e07a10')).join('')}</g><text class="team" x="20" y="205" fill="var(--accent)" data-t="A"></text><text class="team" x="980" y="205" text-anchor="end" fill="#c2650a" data-t="B"></text></svg></div>`;
}
function pull(g) {
  const size = (t) => Math.max(1, g.players.filter((p) => p.team === t).length), a = Number(g.teams.A || 0), b = Number(g.teams.B || 0), lead = b / size('B') - a / size('A');
  $('.pull').style.transform = `translateX(${Math.max(-230, Math.min(230, lead * 150))}px)`;
  $('[data-t="A"]').textContent = `Blue ${a}`; $('[data-t="B"]').textContent = `Orange ${b}`;
}
const leaders = (g, n = 5) => [...g.players].sort((a, b) => b.score - a.score).slice(0, n);
function showing(g, fresh) {
  if (!fresh) return;
  cancelAnimationFrame(tick);
  const q = g.qs[g.qi], last = g.qi + 1 >= g.qs.length;
  let body, groups = [];
  if (q.choices) body = (g.kind === 'tug' ? rope(g) : '') + bars(g, true) + (g.kind === 'race' ? `<h2 class="display" style="font-size:34px;text-align:center;margin:34px 0 14px">Leaderboard</h2>${boardHtml(g)}` : '');
  else {
    const by = new Map();
    for (const a of g.answers) { const k = a.ok ? 'ok' : a.bug >= 0 ? a.bug : 'odd'; if (!by.has(k)) by.set(k, []); by.get(k).push(a); }
    groups = [...by].sort((a, b) => (a[0] === 'ok' ? -1 : b[0] === 'ok' ? 1 : a[0] === 'odd' ? 1 : b[0] === 'odd' ? -1 : b[1].length - a[1].length));
    body = (g.kind === 'tug' ? rope(g) : '') + (groups.length ? `<div class="groups">${groups.map(([k, l]) => { const b = q.bugs[k]; return `<div class="grp ${k === 'ok' ? 'ok' : k === 'odd' ? 'odd' : ''}"><p class="n">${l.length}</p><h3>${k === 'ok' ? 'Got it' : k === 'odd' ? 'Something else' : esc(b.title)}</h3><p class="ans">${k === 'ok' ? (q.show ? tex(q.show) : math(q.answer)) : k === 'odd' ? [...new Set(l.map((a) => a.v))].slice(0, 4).map((v) => `<code>${esc(v)}</code>`).join(', ') : math(b.value)}</p><p class="who">${l.map((a) => `<span>${esc(a.name)}</span>`).join('')}</p>${b ? `<button class="btn btn-sm" data-why="${k}">${icon('eye')}See why it's wrong</button>` : ''}</div>`; }).join('')}</div>` : '<div class="card empty"><h3>No answers this time</h3></div>') + (g.kind === 'race' ? `<h2 class="display" style="font-size:34px;text-align:center;margin:34px 0 14px">Leaderboard</h2>${boardHtml(g)}` : '');
  }
  const can = groups.some(([k]) => typeof k === 'number') || (q.why && g.answers.some((a) => !a.ok));
  view.innerHTML = `<div class="live-q" style="padding-top:0">${qHtml(q)}</div>${body}${foot(`${can ? `<button class="btn btn-lg ${g.sent ? '' : 'btn-accent'}" id="send" ${g.sent ? 'disabled' : ''}>${icon(g.sent ? 'check' : 'send')}${g.sent ? 'Sent to their phones' : 'Send everyone their picture'}</button>` : ''}${q.why?.after ? `<button class="btn btn-lg" data-why="q">${icon('eye')}See why it's wrong</button>` : ''}<button class="btn btn-primary btn-lg" id="next">${last ? 'Finish' : 'Next question'}</button>`)}`;
  if (g.kind === 'tug') pull(g);
  $('#next').addEventListener('click', () => act('next')); $('#send')?.addEventListener('click', () => act('send'));
  view.onclick = (e) => { const b = e.target.closest('[data-why]'); if (!b) return; const w = b.dataset.why === 'q' ? q.why : q.bugs[+b.dataset.why], c = card(w); if (c) modal({ title: g.title, width: 640, onMount: (el) => $('.modal-body', el).append(c) }); };
  if (!reduced) animate($$('.grp, .live-choices > div, .board li', view), { opacity: [0, 1], y: [22, 0], delay: stagger(80), duration: 600, ease: 'outExpo' });
}
const boardHtml = (g, n) => `<ol class="board">${leaders(g, n).map((p, i) => `<li><span>${i + 1}</span><span>${esc(p.name)}</span><b>${p.score.toLocaleString()}</b></li>`).join('')}</ol>`;
function ending(g, fresh) {
  if (!fresh) return;
  view.onclick = null;
  const [a, b, c] = leaders(g, 3), step = (p, i) => (p ? `<div class="p${i}"><b>${esc(p.name)}</b><span>${p.score.toLocaleString()}</span></div>` : ''), ta = Number(g.teams.A || 0) / Math.max(1, g.players.filter((p) => p.team === 'A').length), tb = Number(g.teams.B || 0) / Math.max(1, g.players.filter((p) => p.team === 'B').length);
  view.innerHTML = `<h1 class="display" style="text-align:center">${g.kind === 'tug' ? (ta === tb ? "It's a tie" : `Team ${ta > tb ? 'Blue' : 'Orange'} wins`) : g.kind === 'poll' ? 'Thanks, everyone' : 'Nice work'}</h1>${g.kind === 'poll' || g.kind === 'tug' ? '<div style="height:30px"></div>' : `<div class="podium">${step(b, 2)}${step(a, 1)}${step(c, 3)}</div>`}
    ${g.mistakes?.length ? `<section class="card" style="padding:24px;max-width:820px;margin:0 auto"><h2 class="display" style="font-size:36px;margin-bottom:4px">What to go over next</h2><p class="muted">The thinking behind the wrong answers, most common first.</p><ul class="live-qs" style="margin-top:12px">${g.mistakes.map((m, i) => `<li><span><b>${esc(m.title)}</b> <span class="faint">${m.n} ${m.n === 1 ? 'answer' : 'answers'}</span></span><button class="btn btn-sm" data-m="${i}">${icon('eye')}Picture</button></li>`).join('')}</ul></section>` : ''}
    ${g.kind === 'poll' ? '' : `<section style="max-width:820px;margin:18px auto 0"><ul class="live-qs">${g.rounds.map((r) => `<li><span class="rich">${qHtml(r)}</span><b class="mono">${r.n ? Math.round((100 * r.ok) / r.n) : 0}%</b></li>`).join('')}</ul></section>`}${foot('<a class="btn btn-primary btn-lg" href="/live?host">Host another</a>')}`;
  $$('[data-m]').forEach((b) => b.addEventListener('click', () => { const el = card(g.mistakes[+b.dataset.m]); if (el) modal({ title: 'See why it\'s wrong', width: 640, onMount: (w) => $('.modal-body', w).append(el) }); }));
  sound('done');
}

// ── Start ────────────────────────────────────────────────────────────────
const code = params.get('code'), hosted = params.get('host');
if (hosted && me) { G = { code: hosted }; watch(); } else if (seat.get() && (!code || seat.get().code === code.toUpperCase())) look();
else if (me?.role === 'teacher' && !code && !params.has('join')) builder();
else joinPage(code || '');
