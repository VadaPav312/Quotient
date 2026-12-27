// Shared by the teacher's and the student's assignment screens.
import { esc, icon, $$ } from './ui.js';
import { rich } from './math.js';
import { choiceHtml } from './problem.js';

export const KINDS = { practice: 'Practice', homework: 'Homework', quiz: 'Quiz', test: 'Test', learn: 'Learn goal' };
export const pts = (n) => `${+Number(n).toFixed(2)}`;
export const points = (n) => `${pts(n)} ${Number(n) === 1 ? 'point' : 'points'}`;
export const percent = (p, m) => (m ? `${Math.round((100 * p) / m)}%` : '–');
export const dateTime = (t) => new Date(t).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export function dueText(due, now = Date.now()) {
  if (!due) return 'No due date';
  const days = Math.round((new Date(due).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5), time = new Date(due).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (now > due) return `Was due ${dateTime(due)}`;
  return days === 0 ? `Due today, ${time}` : days === 1 ? `Due tomorrow, ${time}` : `Due ${dateTime(due)}`;
}
export const kindChip = (k) => `<span class="chip">${KINDS[k]}</span>`;

const like = (x) => ({ src: x.src === 'bank' ? undefined : 'ai' });
export const qText = (x) => `<div class="q-text rich">${rich(x.q, { trusted: x.src === 'bank' })}</div>`;
export const choiceText = (x, t) => choiceHtml(like(x), t);
// The right answer as people read it. Teachers separate accepted answers with "|".
export const answerText = (x) => (x.src === 'bank' ? choiceHtml(like(x), x.answer) : rich(x.mode === 'input' ? String(x.answer).split('|').map((s) => s.trim()).filter(Boolean).join('  or  ') : x.answer));
export const stepsText = (x) => (x.steps?.length ? `<details class="how"><summary>Worked solution</summary><div class="steps">${x.steps.map((s) => `<div class="step">${rich(s, { trusted: x.src === 'bank' })}</div>`).join('')}</div></details>` : '');
// What the student answered.
export const givenText = (x) => {
  if (!String(x.given ?? '').trim()) return '<span class="faint">No answer</span>';
  if (x.mode !== 'choice') return x.mode === 'written' ? `<span class="wrote">${esc(x.given)}</span>` : `<span class="mono">${esc(x.given)}</span>`;
  const c = x.choices.find((o) => o.id === Number(x.given));
  return c ? choiceText(x, c.t) : '<span class="faint">No answer</span>';
};
export const markIcon = (mark, max) => (mark == null ? `<span class="mk wait">${icon('clock')}</span>` : mark >= max && max > 0 ? `<span class="mk good">${icon('check')}</span>` : mark > 0 ? `<span class="mk part">${icon('minus')}</span>` : max > 0 ? `<span class="mk bad">${icon('x')}</span>` : '');

// Worksheet pages load one by one, after the page is drawn.
const cache = new Map();
export async function loadPages(root, id) {
  for (const el of $$('[data-page]', root)) {
    const pid = el.dataset.page;
    try {
      if (!cache.has(pid)) cache.set(pid, fetch(`/api/assignments?id=${encodeURIComponent(id)}&page=${encodeURIComponent(pid)}`).then((r) => { if (!r.ok) throw new Error('missing'); return r.json(); }));
      const p = await cache.get(pid);
      el.innerHTML = `<img alt="Worksheet page ${esc(el.dataset.n)}" src="data:image/jpeg;base64,${p.data}">`;
    } catch { cache.delete(pid); el.innerHTML = '<p class="muted">This page could not be loaded. Refresh to try again.</p>'; }
  }
}
export const keepPage = (pid, data) => cache.set(pid, Promise.resolve({ data }));
export const pagesHtml = (pages) => pages.map((p, i) => `<div class="sheet" data-page="${esc(p)}" data-n="${i + 1}"><span class="loader"><i></i><i></i><i></i></span></div>`).join('');
