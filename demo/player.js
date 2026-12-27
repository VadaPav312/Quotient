// Plays the demo: the real app runs in a frame, driven by a scripted cursor,
// in time with the narration.
import { TOPICS, generate } from '/assets/js/topics/index.js';
import { check, rich } from '/assets/js/math.js';
import { G_LOGO } from '/assets/js/logos.js';

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const stage = $('#stage'), win = $('#window'), frame = $('#app'), cursor = $('#cursor'), caption = $('#caption'), label = $('#label'), status = $('#status');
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
  win.classList.remove('on'); cursor.style.opacity = 0;
  await wait(250);
  await new Promise((r) => { frame.onload = r; frame.src = url; });
  // Hide scrollbars, and keep the AI's real answers for retakes.
  const st = D().createElement('style'); st.textContent = '*{scrollbar-width:none!important}'; D().head.append(st);
  const real = W().fetch.bind(W());
  W().fetch = async (path, opts) => {
    if (!/^\/api\/(ai|vision)$/.test(path)) return real(path, opts);
    const saved = FRESH ? null : await (await fetch(`/demo/ai/${id}`)).json();
    if (saved) { await wait(1200); return new Response(JSON.stringify(saved), { headers: { 'Content-Type': 'application/json' } }); }
    const res = await real(path, opts);
    if (res.ok) await fetch(`/demo/ai/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await res.clone().text() });
    return res;
  };
  await wait(150);
  win.classList.add('on'); cursor.style.opacity = 1;
  await wait(200);
}
const put = (k, v) => localStorage.setItem(`quotient:${k}`, JSON.stringify(v));

// Handwriting, as strokes on a small grid (about 30 units tall).
const GLYPH = {
  2: ['M2 8 q1 -8 9 -8 q8 0 8 8 q0 7 -17 17 h18'], x: ['M0 9 l13 16', 'M13 9 l-13 16'], '+': ['M8 8 v17', 'M0 16 h17'], '=': ['M0 12 h15', 'M0 20 h15'],
  1: ['M2 5 l5 -5 v25'], 0: ['M9 0 q-9 0 -9 12.5 q0 12.5 9 12.5 q9 0 9 -12.5 q0 -12.5 -9 -12.5'],
  6: ['M13 0 q-13 6 -13 17 q0 8 8 8 q7 0 7 -7 q0 -7 -7 -7 q-6 0 -8 6'], 8: ['M14 4 q-6 -6 -11 -1 q-4 5 5 9 q9 5 5 10 q-6 6 -11 0 q-3 -6 6 -10 q8 -4 6 -8']
};
const WIDTH = { 2: 20, x: 13, '+': 17, '=': 15, 1: 7, 0: 18, 6: 15, 8: 15 };
async function write(text, x, y, k, ms) {
  const cv = await find('#board');
  cv.setPointerCapture = () => {}; // scripted pointers can't be captured
  const strokes = [];
  for (const ch of text) {
    if (ch === ' ') { x += 10 * k; continue; }
    for (const d of GLYPH[ch]) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
      const len = p.getTotalLength(), n = Math.max(6, Math.ceil(len / 1.6));
      strokes.push(Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength((len * i) / n); return [x + q.x * k, y + q.y * k]; }));
    }
    x += (WIDTH[ch] + 9) * k;
  }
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
const card = (id) => async () => { win.classList.remove('on'); cursor.style.opacity = 0; await wait(250); $(id).classList.add('on'); };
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
    await until(0.6); $('#c-vision .race').classList.add('on');
    const [a, b] = document.querySelectorAll('.race i'), [x, y] = document.querySelectorAll('.race em');
    const slow = tween(4200, (t) => { a.style.width = `${t * 88}%`; });
    await wait(1700); await tween(1500, (t) => { b.style.marginLeft = '36%'; b.style.width = `${ease(t) * 34}%`; });
    y.classList.add('on'); await slow; x.classList.add('on');
  } },
  home: { async prepare() { localStorage.removeItem('quotient-tour'); await open('/', 'home'); await find('.tour'); await wait(350); }, async run(until) {
    // A first visit: the tour opens by itself.
    const next = '.tour [data-next]';
    await click(next, 450); await wait(200); await slide('.tour input', -7, 800); await wait(250);
    await click(next, 350); await wait(750); await click(next, 150); await wait(1500); await click('.tour-skip', 400); await wait(250);
    const page = D().scrollingElement;
    await scroll(page, 860, 800); const c = await find('.idea[data-idea="triangle"]'); const [x, y] = mid(c);
    for (const dx of [-90, 60]) { await moveTo(x + dx, y, 320); c.dispatchEvent(new (W().PointerEvent)('pointermove', { bubbles: true, clientX: cx, clientY: cy })); }
    const tools = $('.tools', D()).getBoundingClientRect().top; await scroll(page, tools - 70, 1000); await wait(300);
  } },
  learn: { prepare: () => open('/learn?course=alg1', 'learn'), async run(until) {
    await click('.next-card', 700);
    // Bring the sliders above the bottom bar, keeping the picture in view.
    const s1 = await find('.viz input[data-k="a"]'); await wait(300); await scroll($('#l-body', D()), s1.getBoundingClientRect().top - 590, 800); await until(0.27);
    await slide('.viz input[data-k="a"]', 5, 900); await slide('.viz input[data-k="b"]', -7, 1300);
    await until(0.66); await click('#l-check'); await until(0.79); await click('#l-check', 300); await wait(400);
    await click('.next-step', 500); await wait(600); await click('.next-step', 200).catch(() => {});
  } },
  practice: { prepare: () => open('/practice', 'practice'), async run(until) {
    await type('#chat-input', '5 problems like 3(x + 2) = 18', 50); await click('#send', 350);
    await find('.pcard .q-text', 60000); await wait(700); await until(0.5);
    const set = JSON.parse(localStorage.getItem('quotient:practice:set')).problems, first = await find('.pcard');
    const box = $('input', first);
    if (box) await type(box, set[0].answer.replace(/\$/g, ''), 90);
    else await click([...first.querySelectorAll('.choice')][Math.max(0, set[0].choices.findIndex((c) => c.trim() === set[0].answer.trim()))]);
    await click($('[data-a="check"]', first), 450); await until(0.74);
    const second = D().querySelectorAll('.pcard')[1]; await click($('[data-a="solve"]', second), 600);
    await wait(500); await scroll($('#work', D()), 260, 1300);
  } },
  whiteboard: { async prepare() { put('whiteboard:handoff', { q: 'Solve for $x$: $2x + 6 = 10$', trusted: false, a: '2' }); await open('/whiteboard', 'whiteboard'); }, async run(until) {
    await write('2x+6=10', 330, 190, 2.7, 2500); await write('2x=16', 330, 315, 2.7, 1700); await write('x=8', 330, 440, 2.7, 1000);
    await until(0.42); await click('#check', 600);
    const bad = await find('.wb-line.error', 90000); await wait(900); await until(0.7);
    await click(bad, 700);
  } },
  calculator: { prepare: () => { put('calc:view', { cx: 0, cy: 0, s: 60 }); put('calc:rows', [{ text: '' }, { text: 'a = 1', min: 0, max: 4 }, { text: 'b = 1', min: 0, max: 4 }]); return open('/calculator', 'calculator'); }, async run() {
    await type('.expr-input', 'y = a sin(b x)', 40);
    const [a, b] = D().querySelectorAll('.expr input[type=range]'); await slide(a, 3.2, 800); await slide(b, 2.6, 900);
  } },
  tests: { prepare: () => open('/tests', 'tests'), async run(until) {
    await hover('#sum-time', 500); await until(0.3); await click('#start', 400);
    await click('.run-main .choice, .run-main .input', 600); await hover('#timer', 500); await until(0.8); await hover('#submit', 500);
  } },
  flashcards: { prepare: () => open('/flashcards', 'flashcards'), async run(until) {
    await click('.deck-card:not(.deck-new)', 400); await click('.mode[href$="/flip"]', 350);
    const c = await find('.flip'); await click(c, 350); await wait(700); await until(0.62);
    W().location.hash = W().location.hash.replace('/flip', '/match'); await wait(500); await moveTo(620, 420, 700);
  } },
  import: { prepare: () => open('/import', 'import'), async run() {
    const page = D().scrollingElement, t = await find('#paste'); await scroll(page, Math.max(0, t.getBoundingClientRect().top - 330), 400);
    await type('#paste', '1. Solve 3x + 5 = 20\n2. Factor x² − 9\n3. Slope through (1, 2) and (3, 8)', 13);
    await click('#go-text', 450); page.scrollTop = 0; await find('.actions .action', 90000); await hover('.action[data-a="quiz"]', 450); await wait(250); await click('#tab [data-value="c"]', 400); await wait(500);
  } },
  signin: { async prepare() {
    $('#g-logo').innerHTML = G_LOGO;
    await open('/login', 'signin'); await find('[data-p="google"]');
  }, async run(until) {
    await hover('[data-p="google"]', 600); await wait(350); await hover('#email', 400); await until(0.45);
    await card('#c-signin')();
    for (const e of document.querySelectorAll('#c-signin .in')) { e.classList.add('on'); await wait(170); }
    await wait(1700);
  } },
  ai: { prepare: card('#c-ai'), async run(until) { await reveal('#c-ai', until, [0, 0.12, 0.32, 0.52, 0.72]); await until(1); await wait(2900); } },
  assign: { async prepare() { await fetch('/demo/as/teacher', { method: 'POST' }); await open(`/dashboard?t=1#/new/${room.class}`, 'assign'); }, async run(until) {
    const page = D().scrollingElement;
    await type('#b-title', 'Slope quiz', 35); await click('#b-kind [data-value="quiz"]', 350);
    await until(0.34); await click('[data-add="bank"]', 450); await find('.tree .unit'); await wait(250);
    await click([...D().querySelectorAll('.tree [data-unit]')][3], 400); await wait(200); await click('#p-go', 450); await find('.b-q');
    const y = page.scrollTop; page.scrollTop = 0; await wait(50); await scroll(page, Math.min(y || 300, 300), 500);
    await until(0.58); const up = await find('[data-add="sheet"]'); await scroll(page, up.getBoundingClientRect().top - 420, 500); await click(up, 350); await find('#w-drop'); await hover('#w-drop', 300);
    await until(0.75); await click('.modal [aria-label="Close"], .modal .modal-x', 300).catch(() => W().dispatchEvent(new (W().KeyboardEvent)('keydown', { key: 'Escape' })));
    const side = $('#b-side', D()); const show = async (sel) => { const e = await find(sel); await scroll(side, e.getBoundingClientRect().top - 380, 350); };
    await show('#b-limit'); await pick('#b-limit', '20', 300); await show('[data-v="show"]'); await pick('[data-v="show"]', 'score', 300);
    await until(0.96); await click('#b-go', 350); await wait(500);
  } },
  grade: { async prepare() { await fetch('/demo/as/teacher', { method: 'POST' }); await open(`/dashboard?t=2#/c/${room.class}`, 'grade'); await find('#tabs'); $('[data-tab="book"]', D()).click(); await find('.book'); const p = D().scrollingElement; p.scrollTop = $('#tabs', D()).getBoundingClientRect().top - 90; }, async run(until) {
    const rows = D().querySelectorAll('.book tbody tr'); await until(0.12);
    await moveTo(...mid(rows[1].children[1]), 700); await until(0.36); await moveTo(...mid(rows[rows.length - 1].children[1]), 1100);
    await until(0.46); W().location.hash = `#/a/${room.review}`; await click('[data-tab="questions"]', 450); await wait(200);
    const p = D().scrollingElement; await scroll(p, 420, 900); await until(0.72); await scroll(p, 420, 1200);
  } },
  phone: { async prepare() { await fetch('/demo/as/nobody', { method: 'POST' }); const v = $('#c-phone video'); v.src = '/demo/phone.mp4'; await new Promise((r) => { v.onloadeddata = v.onerror = r; }); v.currentTime = 0; v.defaultPlaybackRate = v.playbackRate = 1.65; await card('#c-phone')(); }, async run(until) {
    const v = $('#c-phone video'); v.play().catch(() => {});
    await Promise.all([0, 0.25, 0.45, 0.7, 0].map(async (f, i) => { await until(f); document.querySelectorAll('#c-phone .in')[i].classList.add('on'); }));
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
  stopped = false;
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
    document.querySelectorAll('.card-scene').forEach((c) => c.classList.remove('on'));
    await act.prepare();
    label.textContent = s.label || '';
    const buf = await ctx.decodeAudioData(clips[s.id].slice(0));
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(voiceOut); src.start();
    const t0 = performance.now(), timers = captions(s.say, buf.duration);
    playing = src;
    const until = async (f) => wait(Math.max(0, t0 + f * buf.duration * 1000 - performance.now()));
    await Promise.all([act.run(until).catch((e) => console.error(`[demo:${s.id}]`, e.message)), until(1)]);
    timers.forEach(clearTimeout);
    await until(1); await wait(s.id === 'close' ? 1200 : 120);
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
