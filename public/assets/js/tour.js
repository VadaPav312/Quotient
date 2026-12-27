// The one-minute tour. Guests get it on their first visit; a new student or
// teacher gets their own version right after signing up. Skippable, shown once,
// and always available again from the menu, the footer and Account settings.
import { me, inApp, icon, esc, $, $$, h, reduced, animate } from './ui.js';

// Outside the "quotient:" drawers, so signing in or out doesn't bring it back.
const SEEN = 'quotient-tour', NEW = 'quotient-tour-new';
const read = (k) => { try { return localStorage.getItem(k); } catch { return '1'; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage is off */ } };
export const tourForNewAccount = (uid) => { write(NEW, uid); write(SEEN, '1'); };

const GUEST_PAGES = new Set(['/', '/learn', '/practice', '/whiteboard', '/calculator', '/tests', '/flashcards', '/import']);
export function maybeTour() {
  const path = location.pathname.replace(/\.html$/, '').replace(/^\/index$/, '/').replace(/(.)\/$/, '$1');
  if (location.search || location.hash) return; // a shared link, an invite or a set topic: don't get in the way
  if (me) { if (read(NEW) !== me.id || !(path === '/dashboard' || GUEST_PAGES.has(path))) return; } else if (read(SEEN) || !GUEST_PAGES.has(path)) return;
  setTimeout(() => { if (!$('.modal-wrap, dialog[open]')) openTour(); }, reduced ? 0 : 700);
}

// ── Pictures ─────────────────────────────────────────────────────────────
const X = (v) => 200 + v * 15;
const line = `<svg viewBox="0 0 400 150" aria-hidden="true"><path class="ax" d="M${X(-12)} 110H${X(12)}"/>${Array.from({ length: 25 }, (_, i) => `<path class="ax" d="M${X(i - 12)} 105v10"/>`).join('')}${[-10, -5, 0, 5, 10].map((v) => `<text x="${X(v)}" y="134">${String(v).replace('-', '−')}</text>`).join('')}<path class="hop a"/><path class="hop b"/><circle r="6" cy="110"/></svg>`;
const hop = (a, b) => `M${X(a)} 110Q${(X(a) + X(b)) / 2} ${110 - Math.min(150, Math.abs(b - a) * 17)} ${X(b)} 110`;
const ink = (d, x, y) => `<path pathLength="1" transform="translate(${x} ${y})" d="${d}"/>`;
const G = { 2: 'M2 8q1-8 9-8q8 0 8 8q0 7-17 17h18', x: 'M0 9l13 16M13 9l-13 16', p: 'M8 8v17M0 16h17', e: 'M0 12h15M0 20h15', 1: 'M2 5l5-5v25', 0: 'M9 0q-9 0-9 12.5q0 12.5 9 12.5q9 0 9-12.5q0-12.5-9-12.5', 6: 'M13 0q-13 6-13 17q0 8 8 8q7 0 7-7q0-7-7-7q-6 0-8 6' };
const write2 = (s, y) => { let x = 96; return [...s].map((c) => { const o = ink(G[c], x, y); x += { 2: 28, x: 22, p: 26, e: 24, 1: 16, 0: 27, 6: 24 }[c]; return o; }).join(''); };

const learn = { title: 'Learn with pictures you can move', text: 'Every topic starts with a picture, not a paragraph. Drag the slider to add a negative number. That\'s how all 331 topics begin.',
  art: `<div class="t-learn">${line}<p class="t-read"></p><label><span>Add</span><input type="range" min="-9" max="7" value="4" aria-label="Number to add"></label></div>`,
  wire(el) {
    const i = $('input', el), draw = () => { const b = +i.value; $('.hop.a', el).setAttribute('d', hop(0, 3)); $('.hop.b', el).setAttribute('d', hop(3, 3 + b)); $('circle', el).setAttribute('cx', X(3 + b)); $('.t-read', el).textContent = `3 + ${b < 0 ? `(−${-b})` : b} = ${String(3 + b).replace('-', '−')}`; };
    i.addEventListener('input', draw); draw();
  } };
const practice = { title: 'Practice exactly what you\'re stuck on', text: 'Paste a homework problem and get new ones like it. Your answers are checked right away, with a hint or every step when you need it.',
  art: '<div class="t-prac"><p class="bub in">More like 3(x + 2) = 18</p><div class="mini in"><small>Problem 1</small><b>2(x + 4) = 16</b><span class="ans"><i>x = 4</i><em>Correct</em></span></div><div class="mini in"><small>Problem 2</small><b>4(x − 3) = 20</b><span class="ans"><i class="hint">Hint: divide both sides by 4</i></span></div></div>' };
const board = { title: 'Find the line that went wrong', text: 'Work a problem out by hand on the Whiteboard, then press Check my work. The AI reads your writing, boxes the mistake and tells you why.',
  art: `<svg class="t-board" viewBox="0 0 400 220" aria-hidden="true"><g class="ink">${write2('2xp6e10', 38)}${write2('2xe16', 98)}</g><rect class="box" x="84" y="86" width="146" height="50" rx="8"/><g class="note"><rect x="196" y="152" width="172" height="42" rx="10"/><text x="282" y="178">Subtract 6: 10 − 6 = 4</text></g></svg>` };
const tests = { title: 'Get ready for the real thing', text: 'Take a timed test, or a ready-made unit test, midterm or final, and get a full review at the end. There\'s a graphing calculator, too.',
  art: '<div class="t-two"><svg viewBox="0 0 160 160" aria-hidden="true"><circle class="ring0" cx="80" cy="80" r="58"/><circle class="ring" pathLength="1" cx="80" cy="80" r="58"/><text x="80" y="90">27:00</text></svg><svg viewBox="0 0 200 160" aria-hidden="true"><path class="ax" d="M0 80H200M100 10V150"/><path class="wave" pathLength="1" d="M0 80C17 10 33 10 50 80S83 150 100 80S133 10 150 80S183 150 200 80"/></svg></div>' };
const imports = { title: 'Bring your own worksheet', text: 'Import a photo, a PDF or pasted text and turn it into a quiz and flashcards. You can share a flashcard deck with a friend.',
  art: `<div class="t-imp"><div class="t-sheet in">${icon('file')}<i></i><i></i><i></i></div><span class="in">${icon('arrow')}</span><div class="stackc in"><b>Slope</b><b>y = mx + b</b><b>Rise over run</b></div></div>` };

const code = '<div class="t-code in"><small>Class code</small><b>K7M2QXP</b></div>';
const TOURS = {
  guest: [
    { title: 'Welcome to Quotient', text: 'High school math, made visible: seven full courses, from Algebra 1 to Calculus and AP Statistics. Here\'s a one-minute look around.', art: '<div class="t-hi"><img src="/assets/favicon.svg" alt="" width="84" height="84"><p><em>Math, made visible.</em></p></div>' },
    learn, practice, board, tests, imports,
    { title: 'Start now, sign in when you like', text: 'Everything you just saw works without an account. Sign in to keep your progress on every device and to join your teacher\'s class.', art: `<div class="t-end in">${icon('check')}<p>You're all set.</p></div>`, go: ['Start learning', '/learn'], alt: ['Create an account', '/login?new=1'] }
  ],
  student: [
    { title: 'Welcome, {name}', text: 'Your account is ready, and your progress is saved to it. Here\'s a one-minute look at what you can do.', art: '<div class="t-hi"><img src="/assets/favicon.svg" alt="" width="84" height="84"><p><em>Math, made visible.</em></p></div>' },
    learn, practice, board, tests, imports,
    { title: 'Your class and your work', text: 'Got a code from your teacher? Choose Join a class in My work. Homework, quizzes and due dates show up there, and so do your scores.', art: `<div class="t-class">${code}<div class="mini in"><small>To do</small><b>Slope homework</b><span class="ans"><i>Due tomorrow</i></span></div></div>`, go: ['Go to My work', '/dashboard'] }
  ],
  teacher: [
    { title: 'Welcome, {name}', text: 'Quotient gives your class lessons, practice and graded work in one place. Here\'s a one-minute look at your side of it.', art: '<div class="t-hi"><img src="/assets/favicon.svg" alt="" width="84" height="84"><p><em>Math, made visible.</em></p></div>' },
    { title: 'Bring in your students', text: 'Make a class and put its code on the board, or invite students by email address. You only see students who choose to join.', art: `<div class="t-class">${code}<div class="who in"><span>MC</span><span>JE</span><span>PN</span><span>+</span></div></div>` },
    { title: 'Assign work in minutes', text: 'Build homework, quizzes and tests from the problem bank, write your own questions, or upload a worksheet you already use.', art: `<div class="t-ways">${[['layers', 'Problem bank'], ['upload', 'Your worksheet'], ['edit', 'Your questions']].map(([i, t]) => `<div class="mini in">${icon(i)}<b>${t}</b></div>`).join('')}</div>` },
    { title: 'You decide what they see', text: 'Choose what students get back after they turn work in. You can also set due dates, time limits, retakes and extra time. Try it:',
      art: '<div class="t-see"><div class="opts" role="group" aria-label="What students see"><button type="button">Nothing</button><button type="button">Score only</button><button type="button" class="on">Answers</button></div><div class="mini"><small>What a student sees</small><b></b><span class="ans"></span></div></div>',
      wire(el) {
        const V = [['Turned in', '<i>Your teacher will share results.</i>'], ['4 of 5', '<i>80%</i>'], ['4 of 5', '<i class="no">Question 3: the answer is 5</i>']], b = $$('button', el);
        const set = (k) => { b.forEach((x, i) => { x.classList.toggle('on', i === k); x.setAttribute('aria-pressed', i === k); }); $('.mini b', el).textContent = V[k][0]; $('.ans', el).innerHTML = V[k][1]; };
        b.forEach((x, i) => x.addEventListener('click', () => set(i))); set(2);
      } },
    { title: 'See who needs help', text: 'Typed and multiple-choice answers are graded for you. The gradebook shows every score, the questions your class missed and the topics to reteach.',
      art: `<table class="t-book in" aria-hidden="true"><tbody>${[['Maya', '5/5', 'g', '4/5', 'g'], ['Jordan', '3/5', 'w', '1/5', 'b'], ['Priya', '4/5', 'g', '5/5', 'g'], ['Leo', '2/5', 'b', '3/5', 'w']].map((r) => `<tr><th>${r[0]}</th><td><span class="${r[2]}">${r[1]}</span></td><td><span class="${r[4]}">${r[3]}</span></td></tr>`).join('')}</tbody></table>` },
    { ...board, title: 'What your students get', text: 'Lessons built on moving pictures, unlimited practice, timed tests, and a whiteboard that finds the line that went wrong. You can use all of it, too.' },
    { title: 'Ready for your first class?', text: 'Name it, share the code, and you\'re set. You can open this tour again from Account settings.', art: code, go: ['Make a class', '/dashboard', '#new'] }
  ]
};

// ── The window ───────────────────────────────────────────────────────────
let css;
const styles = () => (css ||= new Promise((done) => { const l = h('<link rel="stylesheet" href="/assets/css/tour.css">'); l.onload = l.onerror = done; document.head.append(l); }));

export async function openTour() {
  if ($('.tour')) return;
  await styles();
  write(SEEN, '1'); write(NEW, null);
  const steps = TOURS[me?.role] || TOURS.guest, name = esc(String(me?.name || '').trim());
  const box = h(`<dialog class="tour" aria-labelledby="tour-t"><div class="tour-art"></div><button class="btn btn-ghost btn-sm tour-skip" type="button">Skip</button>
    <div class="tour-text"><p class="eyebrow" aria-live="polite"></p><h2 id="tour-t" tabindex="-1"></h2><p class="muted"></p></div>
    <div class="tour-foot"><div class="dots" aria-hidden="true">${steps.map(() => '<i></i>').join('')}</div><button class="btn" type="button" data-back>Back</button><a class="btn" data-alt></a><button class="btn btn-primary" type="button" data-next></button></div></dialog>`);
  document.body.append(box);
  let at = 0;
  const close = () => { box.close(); };
  const show = (k, focus = true) => {
    at = k;
    const s = steps[k], art = $('.tour-art', box), last = k === steps.length - 1, alt = $('[data-alt]', box);
    art.innerHTML = s.art; s.wire?.(art);
    $$('.in', art).forEach((e, i) => e.style.setProperty('--d', `${0.12 + i * 0.16}s`));
    $('.eyebrow', box).textContent = `${k + 1} of ${steps.length}`;
    $('h2', box).innerHTML = s.title.replace('{name}', name); $('.muted', box).textContent = s.text;
    $$('.dots i', box).forEach((d, i) => d.classList.toggle('on', i <= k));
    $('[data-back]', box).hidden = !k; $('.tour-skip', box).hidden = last;
    alt.hidden = !s.alt; if (s.alt) { alt.textContent = s.alt[0]; alt.href = s.alt[1]; }
    $('[data-next]', box).textContent = last ? s.go[0] : k ? 'Next' : 'Show me around';
    if (!reduced) animate($$('.tour-text > *', box), { opacity: [0, 1], y: [8, 0], duration: 420, ease: 'outExpo' });
    if (focus) $('h2', box).focus({ preventScroll: true });
  };
  const next = () => {
    if (at < steps.length - 1) return show(at + 1);
    const [, url, press] = steps[at].go;
    close();
    if (location.pathname !== url) location.href = url; else if (press) $(press)?.click();
  };
  $('[data-next]', box).addEventListener('click', next);
  $('[data-back]', box).addEventListener('click', () => show(at - 1));
  $('.tour-skip', box).addEventListener('click', close);
  // Keep keys from reaching the page's own shortcuts underneath.
  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowRight' && at < steps.length - 1) show(at + 1);
    if (e.key === 'ArrowLeft' && at) show(at - 1);
  });
  box.addEventListener('close', () => box.remove());
  show(0, false);
  box.showModal();
  $('[data-next]', box).focus({ preventScroll: true });
}
