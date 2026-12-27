// A student's progress report. The student sees it on their dashboard and the
// teacher sees the same one, so there are no hidden measurements.
import { $, $$, h, icon, esc, reduced, animate, stagger } from './ui.js';
import { COURSES, courseById, topicById } from './topics/index.js';

const DAY = 864e5;
export const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '–');
export const mins = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : `${Math.round(s / 60)} min`);
export const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
export function ago(t) {
  if (!t) return 'Not yet';
  const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY + 0.5);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 14 ? `${d} days ago` : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const quarters = (done, id) => { for (let n = 3; n >= 0; n--) if (done[`${id}:${n}`]) return n + 1; return 0; };

// Status by share right. Always shown with its number, never by colour alone.
export const level = (c, n) => (n < 4 ? 'few' : c / n >= 0.8 ? 'strong' : c / n >= 0.6 ? 'ok' : 'low');
export const topicName = (id) => (id === 'ai' ? 'AI practice' : topicById(id)?.title || id);

// Topics that need work: enough answers to mean something, and under 70% right.
export const weakTopics = (topics) => Object.entries(topics).filter(([id, [n, c]]) => id !== 'ai' && n >= 5 && c / n < 0.7 && topicById(id)).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]);

const WEEKS = 5;
function days(p) {
  const now = new Date(), out = [];
  for (let i = WEEKS * 7 - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i), [n = 0, c = 0, s = 0] = p.days[key(d)] || []; out.push({ d, n, c, s }); }
  return out;
}
const nice = (m) => { const s = [4, 10, 20, 40, 60, 100, 200, 400, 1000, 2000, 5000].find((x) => x >= m); return s || Math.ceil(m / 5000) * 5000; };
function activityChart(p) {
  // Drawn at the size it will show, so the labels stay readable on phones.
  const data = days(p), W = Math.max(300, Math.min(1154, innerWidth - 92)), H = 200, L = 34, B = 24, T = 10, top = nice(Math.max(1, ...data.map((x) => x.n))), bw = (W - L) / data.length, y = (v) => T + (H - T - B) * (1 - v / top);
  const day = (d, o) => d.toLocaleDateString(undefined, o);
  return `<figure class="chart" data-chart><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Questions answered each day for the last ${WEEKS} weeks. The table below has the numbers.">
    ${[0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W}" y1="${y(top * f)}" y2="${y(top * f)}" class="${f ? 'g' : 'base'}"/><text x="${L - 8}" y="${y(top * f) + 4}" text-anchor="end">${top * f}</text>`).join('')}
    ${data.map((x, i) => `${x.n ? `<path class="bar-m" d="M${L + i * bw + 2} ${y(0)}V${y(x.n) + 3}q0 -3 3 -3h${bw - 10}q3 0 3 3V${y(0)}Z"/>` : ''}${i % (W < 500 ? 14 : 7) === 0 ? `<text x="${L + i * bw + 2}" y="${H - 6}">${day(x.d, { month: 'short', day: 'numeric' })}</text>` : ''}<rect class="hit" x="${L + i * bw}" y="0" width="${bw}" height="${H - B}" data-i="${i}"/>`).join('')}
  </svg><div class="tipbox" hidden></div>
  <details><summary>Show as a table</summary><div class="table-wrap"><table class="table"><thead><tr><th>Day</th><th class="num">Questions</th><th class="num">Right</th><th class="num">Time</th></tr></thead><tbody>${data.filter((x) => x.n || x.s >= 60).reverse().map((x) => `<tr><td>${day(x.d, { weekday: 'short', month: 'short', day: 'numeric' })}</td><td class="num">${x.n}</td><td class="num">${pct(x.c, x.n)}</td><td class="num">${mins(x.s)}</td></tr>`).join('') || '<tr><td colspan="4">No activity in this period.</td></tr>'}</tbody></table></div></details></figure>`;
}
function wireChart(root, p) {
  const fig = $('[data-chart]', root), tip = $('.tipbox', fig), data = days(p);
  const svg = $('svg', fig);
  svg.addEventListener('pointermove', (e) => {
    const i = e.target.dataset?.i;
    if (i == null) { tip.hidden = true; return; }
    const x = data[i], f = fig.getBoundingClientRect(), b = e.target.getBoundingClientRect();
    tip.innerHTML = `<b>${plural(x.n, 'question')}</b><span>${x.d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>${x.n ? `<span>${pct(x.c, x.n)} right${x.s >= 60 ? `, ${mins(x.s)}` : ''}</span>` : ''}`;
    tip.hidden = false;
    tip.style.left = `${Math.max(0, Math.min(f.width - tip.offsetWidth, b.left - f.left + b.width / 2 - tip.offsetWidth / 2))}px`;
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; });
}

const stat = (v, k) => `<div class="kpi"><dd>${v}</dd><dt>${k}</dt></div>`;

export function report(p, { teacher = false, course = '' } = {}) {
  const week = days(p).slice(-7), sum = (k) => week.reduce((s, x) => s + x[k], 0);
  const active = week.filter((x) => x.n || x.s > 60).length;
  const who = teacher ? 'They' : 'You';
  if (!p.attempts && !Object.keys(p.done).length && !p.tests.length) {
    return h(`<div class="card empty"><h3>${teacher ? 'No work yet' : 'Nothing here yet'}</h3><p>${teacher ? 'Numbers appear here once this student answers questions while signed in.' : 'Answer a few questions and your progress shows up here.'}</p>${teacher ? '' : '<p style="margin-top:16px"><a class="btn btn-primary" href="/learn">Start learning</a></p>'}</div>`);
  }
  const weak = weakTopics(p.topics).slice(0, 6);
  const sure = Object.entries(p.topics).filter(([id, t]) => t[2] >= 2 && topicById(id)).sort((a, b) => b[1][2] - a[1][2]).slice(0, 5);
  const used = COURSES.map((c) => {
    const ts = c.units.flatMap((u) => u.topics), q = ts.map((t) => quarters(p.done, t.id)), seen = ts.filter((t) => p.topics[t.id]).length;
    return { c, n: ts.length, full: q.filter((x) => x === 4).length, part: q.reduce((a, b) => a + b, 0) / (4 * ts.length), any: seen || q.some(Boolean) };
  }).filter((x) => x.any).sort((a, b) => (b.c.id === course) - (a.c.id === course) || b.part - a.part);
  const due = Object.entries(p.reviews).filter(([id, [d]]) => d <= Date.now() && topicById(id)).length;

  const el = h(`<div class="report">
    <dl class="kpis card">${stat(sum('n').toLocaleString(), 'questions this week')}${stat(pct(sum('c'), sum('n')), 'right this week')}${stat(mins(sum('s')), 'active this week')}${stat(`${active}<small> of 7</small>`, 'days active')}</dl>
    <section class="card panel wide"><header><h2>Activity</h2><p class="muted">Questions answered each day.${p.attempts ? ` ${plural(p.attempts, 'question')} in total, ${pct(p.correct, p.attempts)} right.` : ''}</p></header>${activityChart(p)}</section>
    <div class="col"><section class="card panel"><header><h2>Courses</h2><p class="muted">Share of each course filled in.</p></header>${used.length ? `<ul class="courses">${used.map((x) => `<li><a ${teacher ? '' : `href="/learn?course=${x.c.id}"`}><span class="row row-between"><b>${esc(x.c.name)}</b><span class="faint">${x.full} of ${x.n} topics finished</span></span><span class="bar" style="--c:${x.c.color}"><i style="width:${(x.part * 100).toFixed(1)}%"></i></span></a></li>`).join('')}</ul>` : '<p class="muted">No course started yet.</p>'}
      ${due ? `<p class="note">${icon('clock')}${teacher ? `${plural(due, 'finished topic')} due for a quick check.` : `<span>${plural(due, 'finished topic')} due for a <a href="/learn">quick check</a>.</span>`}</p>` : ''}</section>
    ${sure.length ? `<section class="card panel"><header><h2>Sure, but wrong</h2><p class="muted">${who} said "I'm sure" and missed it. These often hide a small misunderstanding.</p></header><ul class="weak">${sure.map(([id, t]) => `<li><span><b>${esc(topicName(id))}</b><small>${esc(topicById(id).course.short)}</small></span><span class="faint">${plural(t[2], 'time')}</span>${teacher ? '' : `<a class="btn btn-sm" href="/learn?topic=${id}">Open</a>`}</li>`).join('')}</ul></section>` : ''}</div>
    <div class="col"><section class="card panel"><header><h2>Work on these</h2><p class="muted">Topics under 70% right, after at least 5 questions.</p></header>${weak.length ? `<ul class="weak">${weak.map(([id, [n, c]]) => `<li><span><b>${esc(topicName(id))}</b><small>${esc(topicById(id).course.short)}, ${c} of ${n} right</small></span><span class="tag ${level(c, n)}">${pct(c, n)}</span>${teacher ? '' : `<a class="btn btn-sm" href="/learn?topic=${id}">Open</a>`}</li>`).join('')}</ul>` : '<p class="muted">Nothing stands out. Keep going.</p>'}</section>
    <section class="card panel"><header><h2>Tests</h2><p class="muted">${p.testN ? `${plural(p.testN, 'test')} taken, ${p.testAvg}% on average.` : 'No tests yet.'}</p></header>${p.tests.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Test</th><th>When</th><th class="num">Time</th><th class="num">Score</th></tr></thead><tbody>${p.tests.slice(0, 10).map((t) => `<tr><td>${esc(t.title)}<small>${esc(courseById(t.course)?.short || '')}</small></td><td>${ago(t.at)}</td><td class="num">${mins(t.used)}</td><td class="num">${t.right}/${t.n} <b>${t.pct}%</b></td></tr>`).join('')}</tbody></table></div>` : teacher ? '' : '<a class="btn" href="/tests">Take a test</a>'}</section></div>
    <section class="card panel wide"><header><h2>Every topic</h2><p class="muted">All topics with answers so far.</p></header><details><summary>Show ${plural(Object.keys(p.topics).length, 'topic')}</summary><div class="table-wrap"><table class="table"><thead><tr><th>Topic</th><th class="num">Answered</th><th class="num">Right</th><th>Filled in</th></tr></thead><tbody>${Object.entries(p.topics).sort((a, b) => b[1][0] - a[1][0]).map(([id, [n, c]]) => `<tr><td>${esc(topicName(id))}<small>${esc(topicById(id)?.course.short || '')}</small></td><td class="num">${n}</td><td class="num"><span class="tag ${level(c, n)}">${pct(c, n)}</span></td><td>${id === 'ai' ? '–' : `${quarters(p.done, id)} of 4`}</td></tr>`).join('')}</tbody></table></div></details></section>
  </div>`);
  wireChart(el, p);
  if (!reduced) requestAnimationFrame(() => animate($$('.card', el), { opacity: [0, 1], y: [12, 0], delay: stagger(45), duration: 550, ease: 'outExpo' }));
  return el;
}
