// Plays the demo: the real app runs in a frame, driven by a scripted cursor,
// in time with the narration.
import { TOPICS, generate } from '/assets/js/topics/index.js';
import { check, rich } from '/assets/js/math.js';
import { G_LOGO } from '/assets/js/logos.js';
import { GLYPH, WIDTH, strokesOf } from '/demo/glyphs.js';
import { loadNet, picture } from '/assets/js/inknet.js';
import { getForesight, outlook, upcoming } from '/assets/js/foresight.js';
import { unitKey, nextIn } from '/assets/js/report.js';

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const stage = $('#stage'), cursor = $('#cursor'), caption = $('#caption'), label = $('#label'), status = $('#status');
const windows = [...document.querySelectorAll('.window')];
let win = windows[0], frame = $('iframe', win);
const FRESH = new URLSearchParams(location.search).has('fresh'); // ?fresh asks the AI again
const START = new URLSearchParams(location.search).get('scene'), END = new URLSearchParams(location.search).get('to'); // ?scene=learn&to=practice plays a part

let scale = 1;
function fit() {
  scale = Math.min(innerWidth / 1600, innerHeight / 900);
  stage.style.transform = `scale(${scale}) translate(-50%, -50%)`;
}
addEventListener('resize', fit); fit();

// ── Setup ────────────────────────────────────────────────────────────────
const { voice, scenes, classroom } = await (await fetch('/demo/config')).json();
const clips = {};
let ctx, voiceOut;
try {
  for (const [i, s] of scenes.entries()) {
    status.textContent = `Getting the narration ready… ${i + 1} of ${scenes.length}`;
    const res = await fetch(`/demo/voice/${s.id}`);
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Narration failed.');
    clips[s.id] = await res.arrayBuffer();
  }
  status.textContent = voice === 'elevenlabs' ? 'Ready, with your ElevenLabs voice.' : 'Ready, with the built-in Mac voice. Add ELEVENLABS_API_KEY to .env and restart for a human voice.';
  if (!classroom) throw new Error('Stop this server and run "npm run demo" instead. It uses a made-up class, not your real data.');
  $('#rec').disabled = $('#play').disabled = false;
} catch (e) { status.textContent = e.message; }

// ── Sound ────────────────────────────────────────────────────────────────
function music(out) {
  // Four slow chords, very quiet, under the voice.
  const chords = [[220, 277.2, 329.6], [185, 220, 277.2], [146.8, 220, 293.7], [164.8, 207.7, 246.9]];
  const bus = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 900; bus.gain.value = 0.022; lp.connect(bus).connect(out);
  let k = 0, next = ctx.currentTime;
  const add = () => { while (next < ctx.currentTime + 8) {
    for (const f of chords[k % 4]) for (const detune of [-5, 5]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f; o.detune.value = detune;
      g.gain.setValueAtTime(0, next); g.gain.linearRampToValueAtTime(1, next + 1.6); g.gain.linearRampToValueAtTime(0, next + 6.4);
      o.connect(g).connect(lp); o.start(next); o.stop(next + 6.5);
    }
    k++; next += 5;
  } };
  add();
  const t = setInterval(add, 2000);
  return () => { clearInterval(t); bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5); };
}

// ── Driving the app ──────────────────────────────────────────────────────
const W = () => frame.contentWindow, D = () => frame.contentDocument;
let cx = 720, cy = 400;
const place = (x, y) => { cx = x; cy = y; cursor.style.transform = `translate(${x - 5}px, ${y - 3}px)`; };
place(cx, cy);
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
function tween(ms, fn) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(step); else done(); };
    step();
  });
}
async function find(sel, ms = 8000) {
  const end = performance.now() + ms;
  for (;;) {
    const e = typeof sel === 'string' ? $(sel, D()) : sel;
    if (e && e.getClientRects().length) return e;
    if (performance.now() > end) throw new Error(`Demo could not find ${sel}`);
    await wait(80);
  }
}
async function moveTo(x, y, ms = 650) {
  const x0 = cx, y0 = cy;
  await tween(ms, (t) => { const k = ease(t); place(x0 + (x - x0) * k, y0 + (y - y0) * k); });
}
const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
async function hover(sel, ms) { const e = await find(sel); await moveTo(...mid(e), ms); return e; }
function ripple() {
  const r = document.createElement('i'); r.className = 'ripple'; r.style.left = `${cx}px`; r.style.top = `${cy}px`;
  win.append(r); r.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => r.remove();
}
async function click(sel, ms) {
  const e = await hover(sel, ms);
  ripple();
  const o = { bubbles: true, clientX: cx, clientY: cy, pointerType: 'mouse' };
  e.dispatchEvent(new (W().PointerEvent)('pointerdown', o)); await wait(90);
  e.dispatchEvent(new (W().PointerEvent)('pointerup', o)); e.click();
  return e;
}
async function type(sel, text, per = 45) {
  const e = await click(sel); e.focus({ preventScroll: true });
  const base = e.value;
  for (let i = 1; i <= text.length; i++) { e.value = base + text.slice(0, i); e.dispatchEvent(new (W().Event)('input', { bubbles: true })); await wait(per); }
  return e;
}
async function slide(sel, to, ms = 1400) {
  const e = await find(sel), min = +e.min, max = +e.max, from = +e.value;
  const at = (v) => { const r = e.getBoundingClientRect(); return [r.left + 8 + ((v - min) / (max - min)) * (r.width - 16), r.top + r.height / 2]; };
  await moveTo(...at(from), 550);
  await tween(ms, (t) => { const v = from + (to - from) * ease(t); place(...at(v)); e.value = v; e.dispatchEvent(new (W().Event)('input', { bubbles: true })); });
}
async function pick(sel, value, ms = 450) { const e = await hover(sel, ms); ripple(); e.value = value; e.dispatchEvent(new (W().Event)('change', { bubbles: true })); await wait(250); }
async function scroll(el, by, ms = 1400) { const y = el.scrollTop; await tween(ms, (t) => { el.scrollTop = y + by * ease(t); }); }

async function open(url, id) {
  // The old scene stays on screen while this one gets ready out of sight.
  cursor.style.opacity = 0;
  win = windows.find((w) => w !== win); frame = $('iframe', win); win.append(cursor); upNext = win;
  await new Promise((r) => { frame.onload = r; frame.src = url; });
  // Hide scrollbars, and keep the AI's real answers for retakes.
  const st = D().createElement('style'); st.textContent = '*{scrollbar-width:none!important}'; D().head.append(st);
  const real = W().fetch.bind(W());
  W().fetch = async (path, opts) => {
    if (!/^\/api\/(ai|vision)$/.test(path)) return real(path, opts);
    const saved = FRESH ? null : await (await fetch(`/demo/ai/${id}`)).json();
    if (saved) { await wait(800); return new Response(JSON.stringify(saved), { headers: { 'Content-Type': 'application/json' } }); }
    const res = await real(path, opts);
    if (res.ok) await fetch(`/demo/ai/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await res.clone().text() });
    return res;
  };
  await wait(350);
}
// Fades the scene that is ready in over the old one, then clears the old one.
let upNext = null;
async function swap() {
  if (!upNext) return;
  const next = upNext, old = [...document.querySelectorAll('.window.on, .card-scene.on')].filter((e) => e !== next);
  upNext = null; await wait(80);
  old.forEach((e) => { e.style.zIndex = 1; }); next.style.zIndex = 2; next.classList.add('on');
  if (next === win) cursor.style.opacity = 1;
  setTimeout(() => old.forEach((e) => {
    e.style.transition = 'none'; e.classList.remove('on'); e.getBoundingClientRect(); e.style.transition = '';
    const f = $('iframe', e); if (f) { f.onload = null; f.src = 'about:blank'; } $('video', e)?.pause();
  }), 500);
}
// Skips ahead in a phone recording by dissolving from the old picture to the new one.
async function jump(v, at) {
  const c = v.nextElementSibling; c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
  Object.assign(c.style, { left: `${v.offsetLeft}px`, top: `${v.offsetTop}px`, width: `${v.offsetWidth}px`, height: `${v.offsetHeight}px`, borderRadius: getComputedStyle(v).borderRadius, transition: 'none', opacity: 1 });
  await new Promise((r) => { v.onseeked = r; v.currentTime = at; setTimeout(r, 600); });
  c.getBoundingClientRect(); c.style.transition = 'opacity .35s'; c.style.opacity = 0;
}
const put = (k, v) => localStorage.setItem(`quotient:${k}`, JSON.stringify(v));

async function write(text, x, y, k, ms, on = '#board') {
  const cv = await find(on);
  cv.setPointerCapture = () => {}; // scripted pointers can't be captured
  const strokes = strokesOf(text, x, y, k);
  const box = cv.getBoundingClientRect();
  const fire = (name, [px, py]) => {
    place(px + box.left, py + box.top);
    const ev = new (W().PointerEvent)(name, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: cx, clientY: cy });
    // Chrome scales these wrongly for scripted events on high-density screens.
    Object.defineProperties(ev, { offsetX: { value: px }, offsetY: { value: py } });
    ev.getCoalescedEvents = () => [ev];
    cv.dispatchEvent(ev);
  };
  for (const s of strokes) {
    await moveTo(s[0][0] + box.left, s[0][1] + box.top, 70);
    fire('pointerdown', s[0]);
    let i = 0;
    await tween(ms / strokes.length - 70, (t) => { const to = Math.round(t * (s.length - 1)); while (i < to) fire('pointermove', s[++i]); });
    fire('pointerup', s[s.length - 1]);
  }
}

// ── Scenes ───────────────────────────────────────────────────────────────
// until(f) waits until the narration is a fraction f of the way through.
function paint(c, d, n, max) { // black → blue → orange
  c.width = c.height = n; const im = new ImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = Math.min(1, Math.max(0, d[i] / max)); im.data.set([v < 0.5 ? v * 88 : 44 + (v - 0.5) * 422, v < 0.5 ? v * 140 : 70 + (v - 0.5) * 340, v < 0.5 ? v * 490 : 245 - (v - 0.5) * 220, 255], i * 4); }
  c.getContext('2d').putImageData(im, 0, 0);
}
const card = (id) => async () => { cursor.style.opacity = 0; upNext = $(id); };
async function reveal(id, until, at) {
  const parts = [...document.querySelectorAll(`${id} .in`)];
  for (const [i, f] of at.entries()) { await until(f); parts[i].classList.add('on'); }
}
// Short questions, so each fits its tile.
let shown = 0;
function drawProblems(only) {
  const box = $('#gen');
  if (!box.children.length) box.innerHTML = '<div></div>'.repeat(12);
  for (let k = 0; k < (only || 12); k++) {
    let t, p;
    do { t = TOPICS[(Math.random() * TOPICS.length) | 0]; p = generate(t, (Math.random() * 1e6) | 0, 1); } while (p.q.length > 62 || /\\\\|begin|\$\$/.test(p.q));
    box.children[(shown++ * 5) % 12].innerHTML = `<small>${t.name || t.title}</small><p>${rich(p.q, { trusted: true })}</p>`;
  }
}
// The app's own checker, on four ways a student might answer.
function drawChecker() {
  const answer = '2x + 6', xs = [0.37, 1.09, 1.59], at = (e, x) => math.evaluate(e, { x });
  $('#chk').innerHTML = `<tr><th>student types</th>${xs.map((x) => `<th>x = ${x}</th>`).join('')}<th>answer: ${answer}</th></tr>` + ['2(x + 3)', '2x + 6', '6 + 2x', '2x + 3'].map((s) => {
    const ok = check(s, { type: 'expr', value: answer, vars: ['x'] });
    return `<tr style="opacity:0;transition:opacity .4s"><td>${rich(`$${s}$`)}</td>${xs.map((x) => { const v = at(s, x); return `<td class="${Math.abs(v - at(answer, x)) < 1e-6 ? '' : 'off'}">${v.toFixed(2)}</td>`; }).join('')}<td class="${ok ? 'yes' : 'no'}">${ok ? '✓ Correct' : '✗ Not equal'}</td></tr>`;
  }).join('');
}
// The whiteboard's ink with the boxes the AI returned for it.
async function drawVision() {
  const { steps } = await (await fetch('/demo/ai/whiteboard')).json();
  let ink = '';
  const lines = [['2x+6=10', 190], ['2x=16', 315], ['x=8', 440]];
  for (const [text, y] of lines) { let x = 330; for (const ch of text) { for (const d of GLYPH[ch]) ink += `<path transform="translate(${x} ${y}) scale(2.7)" style="stroke-width:1.3" d="${d}"/>`; x += (WIDTH[ch] + 9) * 2.7; } }
  const svg = $('#c-vision .ink');
  svg.innerHTML = `<g>${ink}</g>`; svg.style.opacity = 0;
  const b = svg.firstChild.getBBox(), pad = 33, f = { x: b.x - pad, y: b.y - pad, w: b.width + pad * 2, h: b.height + pad * 2 };
  svg.setAttribute('viewBox', `${f.x} ${f.y} ${f.w} ${f.h}`);
  svg.innerHTML += steps.filter((s) => s.box && s.status === 'error').map(({ box: [y0, x0, y1, x1] }) => `<rect style="opacity:0;transition:opacity .4s" rx="8" x="${f.x + (x0 / 1000) * f.w - 6}" y="${f.y + (y0 / 1000) * f.h - 5}" width="${((x1 - x0) / 1000) * f.w + 12}" height="${((y1 - y0) / 1000) * f.h + 10}"/>`).join('');
  svg.style.opacity = '';
  $('#c-vision .json').innerHTML = steps.map((s) => `{ "work": "${s.work}",\n  "status": ${s.status === 'error' ? '<b>"error"</b>' : '"ok"'},\n  "box": [${s.box.join(', ')}] }`).join(',\n');
}
// Moments in demo/.cache/xray.mp4, in seconds: page found, boxes appear, picture opens.
const XRAY = { from: 2.6, found: 6.5, tap: 13.6 };
const phoneCard = (title, points, note = '', id = '#c-phone') => { $(`${id} h2`).textContent = title; document.querySelectorAll(`${id} li`).forEach((e, i) => { e.textContent = points[i]; }); $(`${id} .src`).textContent = note; };
const ACTS = {
  open: { prepare: card('#c-open'), async run(until) { const [a, b, c] = $('#c-open').querySelectorAll('span'); a.classList.add('on'); await until(0.22); b.classList.add('on'); await until(0.45); c.classList.add('on'); } },
  stat: { prepare: card('#c-stat'), run: (until) => reveal('#c-stat', until, [0.17, 0.3, 0.7]) },
  built: { prepare: card('#c-built'), run: (until) => reveal('#c-built', until, [0, 0.27, 0.62, 0.8]) },
  engine: { async prepare() { drawProblems(); await card('#c-engine')(); }, async run(until) {
    let n = 0, live = true;
    // Real problems from the app's own generators, a few milliseconds per frame.
    const tick = () => {
      if (!live) return;
      const end = performance.now() + 4;
      while (performance.now() < end) { generate(TOPICS[n % TOPICS.length], n, 1 + (n % 3)); n++; }
      $('#gen-n').textContent = n.toLocaleString(); requestAnimationFrame(tick);
    };
    tick();
    const swap = setInterval(() => drawProblems(1), 330);
    await reveal('#c-engine', until, [0, 0.06, 0.38, 0.6, 0.86]);
    await until(1); live = false; clearInterval(swap);
  } },
  checker: { async prepare() { drawChecker(); await card('#c-checker')(); }, async run(until) {
    await reveal('#c-checker', until, [0, 0.08]);
    const rows = [...document.querySelectorAll('#chk tr')].slice(1);
    for (const [i, r] of rows.entries()) { await until(0.36 + i * 0.13); r.style.opacity = 1; }
  } },
  vision: { async prepare() { await drawVision(); await card('#c-vision')(); }, async run(until) {
    await reveal('#c-vision', until, [0, 0.03, 0.12]);
    await until(0.38); document.querySelectorAll('.ink rect').forEach((r) => { r.style.opacity = 1; });
    await until(0.45); $('#c-vision .race').classList.add('on');
    const [a, b] = document.querySelectorAll('.race i'), [x, y] = document.querySelectorAll('.race em');
    const slow = tween(2700, (t) => { a.style.width = `${t * 88}%`; });
    await wait(1000); await tween(1000, (t) => { b.style.marginLeft = '36%'; b.style.width = `${ease(t) * 34}%`; });
    y.classList.add('on'); await slow; x.classList.add('on');
  } },
  home: { async prepare() { localStorage.removeItem('quotient-tour'); await open('/', 'home'); await find('.tour'); await wait(350); }, async run(until) {
    // A first visit: the tour opens by itself.
    await click('.tour [data-next]', 300); await wait(150); await slide('.tour input', -7, 600).catch(() => {}); await click('.tour-skip', 250); await wait(200);
    const page = D().scrollingElement;
    await scroll(page, 860, 600); await until(0.66); await scroll(page, $('.tools', D()).getBoundingClientRect().top - 70, 1100);
  } },
  learn: { prepare: () => open('/learn?course=alg1', 'learn'), async run(until) {
    await click('.next-card', 700);
    // Bring the sliders above the bottom bar, keeping the picture in view.
    const s1 = await find('.viz input[data-k="a"]'); await wait(150); await scroll($('#l-body', D()), s1.getBoundingClientRect().top - 590, 450);
    await slide('.viz input[data-k="a"]', 5, 550); await slide('.viz input[data-k="b"]', -7, 800);
    await click('#l-check', 350); await wait(150); await click('#l-check', 150); await wait(200);
    await click('.next-step', 500); await wait(600); await click('.next-step', 200).catch(() => {});
  } },
  practice: { prepare: () => open('/practice', 'practice'), async run(until) {
    await type('#chat-input', '5 problems like 3(x + 2) = 18', 25); await click('#send', 300);
    await find('.pcard .q-text', 60000); await wait(700); await until(0.5);
    const set = JSON.parse(localStorage.getItem('quotient:practice:set')).problems, first = await find('.pcard');
    const box = $('input', first);
    if (box) await type(box, set[0].answer.replace(/\$/g, ''), 90);
    else await click([...first.querySelectorAll('.choice')][Math.max(0, set[0].choices.findIndex((c) => c.trim() === set[0].answer.trim()))]);
    await click($('[data-a="check"]', first), 450); await until(0.74);
    const second = D().querySelectorAll('.pcard')[1]; await click($('[data-a="solve"]', second), 600);
    await wait(300); await scroll($('#work', D()), 260, 900);
  } },
  whiteboard: { async prepare() { put('whiteboard:handoff', { q: 'Solve for $x$: $2x + 6 = 10$', trusted: false, a: '2' }); await open('/whiteboard', 'whiteboard'); }, async run(until) {
    await write('2x+6=10', 330, 190, 2.7, 1500); await write('2x=16', 330, 315, 2.7, 950); await write('x=8', 330, 440, 2.7, 550);
    await click('#check', 350);
    const bad = await find('.wb-line.error', 90000); await wait(500); await click(bad, 600);
  } },
  // Carries on from the whiteboard, with the results still open.
  why: { prepare: async () => {}, async run(until) {
    const pic = await find('.wb-why'), box = (() => { let e = pic.parentElement; while (e && e.scrollHeight <= e.clientHeight + 4) e = e.parentElement; return e || D().scrollingElement; })();
    await scroll(box, pic.getBoundingClientRect().top - box.getBoundingClientRect().top - 12, 900);
    await until(0.52); const r = await find('.wb-why input[type=range]'); await slide(r, 2, 2300);
    await until(0.84); await moveTo(cx - 40, cy + 60, 500);
  } },
  alive: { async prepare() {
    for (const k of Object.keys(localStorage)) if (k.includes('whiteboard')) localStorage.removeItem(k);
    await open('/whiteboard', 'alive');
  }, async run(until) {
    await write('y=2sin(x)', 330, 130, 2.4, 2600); await click('#alive', 500); await find('.wb-alive'); await until(0.72);
    const n = await hover('.al-nums button', 500), at = cx; ripple();
    const fire = (name) => n.dispatchEvent(new (W().PointerEvent)(name, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: cx, clientY: cy }));
    n.setPointerCapture = () => {}; fire('pointerdown');
    for (const to of [at + 42, at - 70, at]) { const from = cx; await tween(600, (t) => { place(from + (to - from) * ease(t), cy); fire('pointermove'); }); }
    fire('pointerup');
  } },
  // The connection really goes off when this is recorded by a browser that can do that
  // (it provides window.cutInternet). Otherwise the app's own requests are refused.
  offline: { async prepare() {
    for (const k of Object.keys(localStorage)) if (k.includes('whiteboard')) localStorage.removeItem(k);
    await open('/whiteboard', 'offline'); W().fetch('/assets/model/inknet.bin').catch(() => {});
  }, async run(until) {
    if (window.cutInternet) await window.cutInternet(true);
    else { Object.defineProperty(W().navigator, 'onLine', { get: () => false }); const real = W().fetch; W().fetch = (u, o) => (String(u).startsWith('/api/') ? Promise.reject(new TypeError('offline')) : real.call(W(), u, o)); W().dispatchEvent(new (W().Event)('offline')); }
    try {
      $('#wifi').classList.add('on'); setTimeout(() => $('.toasts', D())?.remove(), 1400); // it would sit under the caption
      await write('3(x+4)=27', 300, 170, 2.7, 1500); await write('3x+4=27', 300, 300, 2.7, 1100); await until(0.36);
      await click('#check', 350); const bad = await find('.wb-line.error', 15000); await until(0.5); await moveTo(...mid(await find('.wb-off')), 500); await until(0.66); await moveTo(...mid(bad), 500);
      const pic = await find('.wb-why'), box = $('#panel-body', D()); await until(0.76); await scroll(box, pic.getBoundingClientRect().top - box.getBoundingClientRect().top - 12, 800); await until(1);
    } finally { $('#wifi').classList.remove('on'); if (window.cutInternet) await window.cutInternet(false); }
  } },
  ahead: { async prepare() { await fetch('/demo/as/student', { method: 'POST' }); await open('/dashboard', 'ahead'); const c = await find('#ahead h2'), p = D().scrollingElement; p.scrollTop = c.getBoundingClientRect().top - 110; await wait(150); }, async run(until) {
    const rows = D().querySelectorAll('#ahead .weak li'), next = D().querySelector('#next + .weak li');
    await until(0.24); await moveTo(...mid($('.a-num', rows[0])), 600); await until(0.44); await moveTo(...mid(rows[1].querySelector('small')), 500);
    await until(0.6); await moveTo(...mid($('small', next)), 700); await until(0.78); await moveTo(...mid($('.a-num', next)), 500); await until(0.9); await hover($('.btn', next), 500);
  } },
  outlook: { async prepare() { await fetch('/demo/as/teacher', { method: 'POST' }); await open(`/dashboard?t=3#/c/${room.class}`, 'outlook'); await find('#tabs'); $('[data-tab="ahead"]', D()).click(); await find('#tab .table'); const p = D().scrollingElement; p.scrollTop = $('#tabs', D()).getBoundingClientRect().top - 90; }, async run(until) {
    const t = D().querySelectorAll('#tab tbody tr'); await until(0.15); await moveTo(...mid(t[0].children[2]), 600); await until(0.5); const p = D().scrollingElement; await scroll(p, p.scrollTop + 420, 900);
  } },
  // Both networks really run here, on the same code the app uses.
  inknet: { async prepare() {
    const net = await loadNet(), S = [...'3(x+4)'].map((c) => { const ink = picture(strokesOf(c, 0, 0, 3)); return { c, ink, r: net.read(ink, { maps: true }) }; });
    document.querySelectorAll('.net .g').forEach((g) => g.classList.remove('on')); $('.sum').textContent = '';
    $('#ink-maps').innerHTML = ['Strokes', 'Curves', 'Shapes'].map((t) => `<div><span>${t}</span>${'<canvas></canvas>'.repeat(7)}</div>`).join('');
    const show = (s) => {
      paint($('#ink-in'), s.ink, 32, 1); $('#ink-is').textContent = `${s.r.label}  ${Math.min(99.9, s.r.sure * 100).toFixed(1)}%`;
      [...$('#ink-maps').children].forEach((row, l) => { const m = s.r.maps[l], a = m.n * m.n, by = Array.from({ length: m.c }, (_, c) => m.d.subarray(c * a, (c + 1) * a)).sort((p, q) => Math.max(...q) - Math.max(...p)); row.querySelectorAll('canvas').forEach((c, k) => paint(c, by[k], m.n, Math.max(...by[k], 0.4))); });
    };
    room ||= {}; room.ink = { S, show }; show(S[0]); await card('#c-inknet')();
  }, async run(until) {
    const g = document.querySelectorAll('#c-inknet .g'), { S, show } = room.ink; reveal('#c-inknet', until, [0, 0.02, 0.06]);
    await until(0.27); g[0].classList.add('on'); await until(0.34); show(S[1]); await until(0.42); show(S[2]);
    await until(0.49); g[1].classList.add('on'); await until(0.53); show(S[3]); await until(0.6); show(S[4]); await until(0.66); show(S[5]);
    await until(0.7); g[2].classList.add('on'); for (const s of S) { $('.sum').textContent += s.r.label; await wait(300); } await until(1);
  } },
  foresight: { async prepare() {
    await fetch('/demo/as/student', { method: 'POST' });
    const p = await (await fetch('/api/progress')).json(), net = await getForesight(), next = upcoming(net, p.log, unitKey, nextIn(p.topics))[0], kin = outlook(net, p.log, unitKey).filter((t) => t.unit === next.unit).slice(0, 4), name = (id) => TOPICS.find((t) => t.id === id).title;
    $('#links').innerHTML = `<text class="s" x="0" y="20">Past topics</text><text class="s" x="640" y="20" text-anchor="end">Not started yet</text>${kin.map((t, i) => { const y = 78 + i * 98; return `<text x="0" y="${y}">${name(t.id)}</text><text class="s" x="0" y="${y + 25}">${t.c} of ${t.n} right</text><path pathLength="1" d="M242 ${y}C340 ${y} 340 225 418 225" stroke-width="${2 + 9 * (1 - t.c / t.n)}" stroke-opacity="${0.3 + 0.6 * (1 - t.c / t.n)}"/>`; }).join('')}<g class="out"><text class="big" x="640" y="232" text-anchor="end">${Math.round(next.later * 100)}%</text><text x="640" y="268" text-anchor="end">${name(next.id)}</text><text class="s" x="640" y="294" text-anchor="end">in a month</text></g>`;
    await card('#c-foresight')();
  }, async run(until) {
    const g = document.querySelectorAll('#c-foresight .g'), lines = document.querySelectorAll('#links path'), out = $('#links .out'); reveal('#c-foresight', until, [0, 0.02, 0.36]);
    // First what it does, in one sentence; then the code that does it.
    await until(0.15); lines.forEach((e) => e.classList.add('on')); await until(0.22); out.classList.add('on');
    await until(0.54); g[0].classList.add('on'); await until(0.62); g[1].classList.add('on');
    await until(0.75); g[2].classList.add('on'); out.classList.remove('on'); lines.forEach((e) => { e.style.transition = 'none'; e.classList.remove('on'); e.getBoundingClientRect(); e.style.transition = ''; e.classList.add('on'); });
    await until(0.86); out.classList.add('on'); await until(1);
  } },
  live: { async prepare() {
    await fetch('/demo/as/teacher', { method: 'POST' }); await open(`/live?class=${room.class}`, 'live'); (await find('#go')).click();
    const code = (await find('.big-code')).textContent.trim();
    // Students in the made-up class join and answer through the same API as a phone.
    const api = async (b) => { const r = await fetch('/api/live', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, ...b }) }); return r.json(); };
    const kid = $('#hand iframe');
    await new Promise((r) => { kid.onload = r; kid.src = `/live?code=${code}`; });
    const st = kid.contentDocument.createElement('style'); st.textContent = '*{scrollbar-width:none!important} .nav{display:none!important}'; kid.contentDocument.head.append(st);
    const K = () => kid.contentDocument, fill = (e, v) => { e.value = v; e.dispatchEvent(new kid.contentWindow.Event('input', { bubbles: true })); };
    const inKid = async (sel, ms = 9000) => { const end = performance.now() + ms; for (;;) { const e = $(sel, K()); if (e) return e; if (performance.now() > end) throw new Error(`Phone could not find ${sel}`); await wait(80); } };
    const kids = []; for (const name of ['Jordan', 'Priya', 'Leo', 'Ava']) kids.push(await api({ action: 'join', name }));
    room.live = { api, kids, K, fill, inKid };
  }, async run(until) {
    const { api, kids, fill, inKid } = room.live;
    fill(await inKid('#nick'), 'Maya'); (await inKid('.live-join button')).click();
    for (const name of ['Sam', 'Nora', 'Eli', 'Zoe', 'Omar']) { kids.push(await api({ action: 'join', name })); await wait(160); }
    await until(0.5); await click('#start', 400);
    // The class answers as soon as the three-second countdown ends.
    room.live.answered = (async () => {
      const q = await find('.live-q'); const n = +(/\+\s*(\d+)/.exec($('annotation', q)?.textContent || q.textContent) || [0, 3])[1];
      const slip = `x^2+${n * n}`, right = `x^2+${2 * n}x+${n * n}`, says = [slip, right, slip, right, slip, right, slip, right, `x^2+${n}x+${n * n}`];
      const mine = inKid('form .input').then(async (e) => { fill(e, slip); (await inKid('form .btn-primary')).click(); });
      for (const [i, k] of kids.entries()) { await wait(110); api({ action: 'answer', pid: k.pid, key: k.key, n: 0, v: says[i] }); }
      await mine; await wait(300);
    })();
  } },
  sort: { async prepare() {
    await room.live.answered; const stop = $('#stop', D()); if (stop) await click(stop, 300);
    await find('.grp:not(.ok):not(.odd)');
  }, async run(until) {
    const { K, inKid } = room.live;
    await until(0.08); await moveTo(...mid($('.grp:not(.ok):not(.odd)', D())), 700);
    await until(0.3); await click('#send', 500); $('#hand').classList.add('on');
    const pic = await inKid('.why'); await wait(400); const p = K().scrollingElement; await tween(900, (t) => { p.scrollTop = Math.max(0, pic.offsetTop - 24) * ease(t); });
    await until(0.75); $('[data-fix]', pic)?.click(); await until(1); await wait(300);
    $('#hand').classList.remove('on');
  } },
  xray: { async prepare() { phoneCard('X-ray your homework', ['Finds the page in every frame', 'Pins each mistake to the paper', 'Tap one to see why'], 'Recorded in the iPhone simulator, with a drawn page in place of a camera.', '#c-xray'); document.querySelectorAll('#c-xray .in').forEach((e) => e.classList.remove('on')); $('#c-xray video').defaultPlaybackRate = 1; await fetch('/demo/as/nobody', { method: 'POST' }); const v = $('#c-xray video'); v.src = '/demo/xray.mp4'; await new Promise((r) => { v.onloadeddata = v.onerror = r; }); v.playbackRate = 1; v.currentTime = XRAY.from; await new Promise((r) => { v.onseeked = r; setTimeout(r, 1500); }); await card('#c-xray')(); }, async run(until) {
    const v = $('#c-xray video'), on = (i) => document.querySelectorAll('#c-xray .in')[i].classList.add('on'); v.play().catch(() => {}); on(0); on(4); on(5);
    await until(0.18); on(1); await until(0.34); jump(v, XRAY.found); on(2); await until(0.6); on(3); await until(0.8); jump(v, XRAY.tap);
  } },
  calculator: { prepare: () => { put('calc:view', { cx: 0, cy: 0, s: 60 }); put('calc:rows', [{ text: '' }, { text: 'a = 1', min: 0, max: 4 }, { text: 'b = 1', min: 0, max: 4 }]); return open('/calculator', 'calculator'); }, async run() {
    await type('.expr-input', 'y = a sin(b x)', 20);
    const [a, b] = D().querySelectorAll('.expr input[type=range]'); await slide(a, 3.2, 500); await slide(b, 2.6, 500);
  } },
  tests: { prepare: () => open('/tests', 'tests'), async run(until) {
    await hover('#sum-time', 500); await until(0.3); await click('#start', 400);
    await click('.run-main .choice, .run-main .input', 600); await hover('#timer', 500); await until(0.8); await hover('#submit', 500);
  } },
  flashcards: { prepare: () => open('/flashcards', 'flashcards'), async run(until) {
    await click('.deck-card:not(.deck-new)', 400); await click('.mode[href$="/flip"]', 350);
    const c = await find('.flip'); await click(c, 250); await wait(450);
    W().location.hash = W().location.hash.replace('/flip', '/match'); await wait(700);
  } },
  import: { prepare: () => open('/import', 'import'), async run() {
    const page = D().scrollingElement, t = await find('#paste'); await scroll(page, Math.max(0, t.getBoundingClientRect().top - 330), 400);
    await type('#paste', '1. Solve 3x + 5 = 20\n2. Factor x² − 9\n3. Slope through (1, 2) and (3, 8)', 4);
    await click('#go-text', 450); page.scrollTop = 0; await find('.actions .action', 90000); await hover('.action[data-a="quiz"]', 450); await wait(250); await click('#tab [data-value="c"]', 300); await wait(250);
  } },
  signin: { async prepare() {
    $('#g-logo').innerHTML = G_LOGO;
    await open('/login', 'signin'); await find('[data-p="google"]');
  }, async run(until) {
    await hover('[data-p="google"]', 400); await until(0.3);
    await card('#c-signin')(); await swap();
    for (const e of document.querySelectorAll('#c-signin .in')) { e.classList.add('on'); await wait(80); }
    await wait(700);
  } },
  ai: { prepare: card('#c-ai'), async run(until) { await reveal('#c-ai', until, [0, 0.12, 0.32, 0.52, 0.72]); await until(1); } },
  assign: { async prepare() { await fetch('/demo/as/teacher', { method: 'POST' }); await open(`/dashboard?t=1#/new/${room.class}`, 'assign'); }, async run(until) {
    const page = D().scrollingElement;
    await type('#b-title', 'Slope quiz', 15); await click('#b-kind [data-value="quiz"]', 350);
    await click('[data-add="bank"]', 450); await find('.tree .unit'); await wait(250);
    await click([...D().querySelectorAll('.tree [data-unit]')][3], 400); await wait(200); await click('#p-go', 450); await find('.b-q');
    const y = page.scrollTop; page.scrollTop = 0; await wait(50); await scroll(page, Math.min(y || 300, 300), 500);
    const side = $('#b-side', D()); const show = async (sel) => { const e = await find(sel); await scroll(side, e.getBoundingClientRect().top - 380, 350); };
    await show('#b-limit'); await pick('#b-limit', '20', 300); 
    await click('#b-go', 300); await wait(250);
  } },
  grade: { async prepare() { await fetch('/demo/as/teacher', { method: 'POST' }); await open(`/dashboard?t=2#/c/${room.class}`, 'grade'); await find('#tabs'); $('[data-tab="book"]', D()).click(); await find('.book'); const p = D().scrollingElement; p.scrollTop = $('#tabs', D()).getBoundingClientRect().top - 90; }, async run(until) {
    const rows = D().querySelectorAll('.book tbody tr'); await until(0.12);
    await moveTo(...mid(rows[1].children[1]), 700); await moveTo(...mid(rows[rows.length - 1].children[1]), 700); W().location.hash = `#/a/${room.review}`; await click('[data-tab="questions"]', 450); await wait(200);
    const p = D().scrollingElement; await scroll(p, 420, 900);
  } },
  phone: { async prepare() { phoneCard('Quotient for iPhone', ['One account for web and phone', 'Homework, quizzes and tests', 'Reminders before work is due']); await fetch('/demo/as/nobody', { method: 'POST' }); const v = $('#c-phone video'); v.src = '/demo/phone.mp4'; await new Promise((r) => { v.onloadeddata = v.onerror = r; }); v.currentTime = 0; v.defaultPlaybackRate = v.playbackRate = 1.65; await card('#c-phone')(); }, async run(until) {
    const v = $('#c-phone video'); v.play().catch(() => {});
    await Promise.all([0, 0.2, 0.4, 0.65, 0, 0].map(async (f, i) => { await until(f); document.querySelectorAll('#c-phone .in')[i].classList.add('on'); }));
  } },
  close: { prepare: card('#c-close'), run: async () => {} }
};

function captions(text, seconds) {
  // Split into short readable pieces, timed by length.
  const parts = text.match(/[^.?!]+[.?!]+/g).flatMap((s) => (s.length > 95 ? s.split(/(?<=,)\s(?=[^,]{25,}$)/) : [s])).map((s) => s.trim());
  const total = parts.reduce((n, p) => n + p.length + 8, 0);
  let t = 0;
  return parts.map((p) => { const id = setTimeout(() => { caption.textContent = p.replace(/(\w)-(\w)/g, '$1\u2011$2'); }, t * 1000); t += ((p.length + 8) / total) * seconds; return id; });
}

let stopped = false, room = null;
async function playAll() {
  stopped = false; upNext = null; document.querySelectorAll('.window, .card-scene').forEach((e) => e.classList.remove('on'));
  localStorage.clear(); // demo.localhost only: never your own data
  localStorage.setItem('quotient-tour', '1'); // only the home scene shows the first-visit tour
  await fetch('/demo/as/nobody', { method: 'POST' });
  const began = performance.now();
  const stopMusic = $('#music').checked ? music(voiceOut) : null;
  const from = Math.max(0, scenes.findIndex((s) => s.id === START));
  for (const s of scenes.slice(from, END ? scenes.findIndex((s) => s.id === END) + 1 : undefined)) {
    if (stopped) break;
    const act = ACTS[s.id];
    caption.textContent = ''; label.textContent = '';
    await act.prepare(); await swap();
    label.textContent = s.label || '';
    const buf = await ctx.decodeAudioData(clips[s.id].slice(0));
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(voiceOut); src.start();
    const t0 = performance.now(), timers = captions(s.say, buf.duration);
    playing = src;
    const until = async (f) => wait(Math.max(0, t0 + f * buf.duration * 1000 - performance.now()));
    await Promise.all([act.run(until).catch((e) => console.error(`[demo:${s.id}]`, e.message)), until(1)]);
    timers.forEach(clearTimeout);
    await until(1); await wait(s.id === 'close' ? 700 : 120);
    console.info(`[demo] ${s.id} voice ${buf.duration.toFixed(1)} scene ${((performance.now() - t0) / 1000).toFixed(1)} total ${((performance.now() - began) / 1000).toFixed(1)}`);
  }
  stopMusic?.();
  await wait(stopped ? 0 : 300);
}
let playing = null;
addEventListener('keydown', (e) => { if (e.key === 'Escape') { stopped = true; try { playing?.stop(); } catch { /* not started */ } } });

// ── Play and record ──────────────────────────────────────────────────────
async function go(record) {
  ctx ||= new AudioContext(); await ctx.resume();
  voiceOut ||= (() => { const g = ctx.createGain(); g.gain.value = 0.85; g.connect(ctx.destination); return g; })();
  let rec = null, stream = null; const chunks = [];
  if (record) {
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
    } catch { status.textContent = 'Recording was cancelled. Try again, or use Just play.'; return; }
    const [track] = stream.getVideoTracks();
    if (globalThis.CropTarget && track.cropTo) try { await track.cropTo(await CropTarget.fromElement(stage)); } catch { /* another tab or window was picked */ }
    const mime = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
    // The narration and music are recorded directly, so sharing audio isn't needed.
    const sound = ctx.createMediaStreamDestination(); voiceOut.connect(sound);
    rec = new MediaRecorder(new MediaStream([track, ...sound.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: 14e6, audioBitsPerSecond: 192e3 });
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    track.addEventListener('ended', () => { stopped = true; });
  } else document.documentElement.requestFullscreen?.().catch(() => {});
  $('#setup').hidden = true;
  room = await (await fetch('/demo/class', { method: 'POST' })).json();
  const count = $('#count'); count.hidden = false;
  for (const n of [3, 2, 1]) { count.textContent = n; await wait(800); }
  document.documentElement.style.cursor = 'none';
  count.hidden = true;
  if (rec) { await wait(250); rec.start(1000); }
  await playAll();
  if (rec) {
    if (rec.state !== 'inactive') await new Promise((r) => { rec.onstop = r; rec.stop(); });
    stream.getTracks().forEach((t) => t.stop());
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
    a.download = `quotient-demo.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
    a.click();
    status.textContent = `Saved ${a.download} to your Downloads folder.`;
  } else if (document.fullscreenElement) await document.exitFullscreen();
  document.documentElement.style.cursor = '';
  $('#setup').hidden = false;
  document.body.dataset.done = '1';
}
$('#rec').addEventListener('click', () => go(true));
$('#play').addEventListener('click', () => go(false));
