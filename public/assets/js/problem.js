// Problem widget shared by Learn, Practice and Tests.
// Works with generator problems (trusted TeX) and AI/imported problems
// (untrusted text with $...$ math), normalized by fromAi().
import { esc, icon, $, $$, animate, stagger, reduced, shake, h } from './ui.js';
import { rich, tex, check, normalize, specFromAi } from './math.js';

// Display helpers ---------------------------------------------------------
export const qHtml = (p) => rich(p.q, { trusted: p.src !== 'ai' });
// A generator answer that is one \text{...} group is a sentence: shown as normal
// text so it can wrap (KaTeX would keep it on one line).
function sentence(c) {
  if (!c?.startsWith('\\text{') || !c.endsWith('}')) return null;
  const s = c.slice(6, -1);
  let depth = 0;
  for (const ch of s) { if (ch === '{') depth++; if (ch === '}' && --depth < 0) return null; }
  return s;
}
const show = (c) => { const s = sentence(c); return s == null ? tex(c) : rich(s, { trusted: true }); };
export const choiceHtml = (p, c) => (p.src === 'ai' ? rich(c) : show(c));
export const answerHtml = (p) => (p.src === 'ai' ? rich(p.a) : show(p.a));
export const stepsHtml = (p) => `<div class="steps">${p.steps.map((s) => `<div class="step">${rich(s, { trusted: p.src !== 'ai' })}</div>`).join('')}</div>`;

// AI / import problem → app problem shape.
export function fromAi(p, i = 0) {
  const spec = specFromAi(p);
  let choices = p.choices && p.choices.length >= 2 ? p.choices : null;
  let key = choices ? choices.find((c) => c.trim() === p.answer.trim()) || choices.find((c) => stripTex(c) === stripTex(p.answer)) : null;
  if (choices && !key) { choices = [...choices, p.answer]; key = p.answer; }
  return {
    src: 'ai', id: `ai-${Date.now()}-${i}`,
    q: p.question, a: p.answer, ans: spec.type === 'choice' ? { type: 'choice' } : spec,
    choices, key, steps: p.steps || [], hint: p.hint || '', d: p.difficulty || 2
  };
}
const stripTex = (s) => String(s).replace(/\$|\\[a-z]+|[{}\s]/gi, '').toLowerCase();

// Whether this problem can be answered by typing (else multiple choice only).
export const typeable = (p) => p.ans && p.ans.type !== 'choice';

// Live KaTeX preview of what a student typed, via math.js → TeX.
export function previewTex(input) {
  const s = normalize(input);
  if (!s) return '';
  try {
    const parts = s.split(/,(?![^(]*\))/).map((part) => globalThis.math.parse(part.trim()).toTex({ parenthesis: 'auto', implicit: 'hide' }));
    return tex(parts.join(',\\ ').replace(/\\cdot/g, '\\,'));
  } catch { return `<span class="faint">${esc(input)}</span>`; }
}

// Answer widget -------------------------------------------------------------
// mode: 'mcq' | 'input' | 'auto' (input when typeable, else mcq)
// Returns { el, value(), grade() → {correct, given}, lock(correct), focus() }
export function answerWidget(p, { mode = 'auto', onChange, onSubmit } = {}) {
  const useInput = mode === 'input' ? typeable(p) : mode === 'auto' ? typeable(p) && !p.choices?.length : false;
  const useMcq = !useInput && p.choices?.length;
  let selected = null;
  let el;
  if (useMcq) {
    el = h(`<div class="choices ${p.choices.length === 4 && p.choices.every((c) => c.length < 40) ? 'choices-2' : ''}">
      ${p.choices.map((c, i) => `<button type="button" class="choice" data-i="${i}"><span class="key">${i + 1}</span><span class="rich">${choiceHtml(p, c)}</span></button>`).join('')}
    </div>`);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.choice');
      if (!b || b.disabled) return;
      $$('.choice', el).forEach((x) => x.classList.toggle('selected', x === b));
      selected = +b.dataset.i;
      onChange?.(true);
    });
  } else {
    el = h(`<div class="answer-input">
      <input class="input input-mono" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer, e.g. ${placeholderFor(p)}">
      <div class="answer-preview"></div>
    </div>`);
    const input = $('input', el), prev = $('.answer-preview', el);
    input.addEventListener('input', () => { prev.innerHTML = previewTex(input.value); onChange?.(!!input.value.trim()); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit?.(); } });
  }
  const api = {
    el,
    kind: useMcq ? 'mcq' : 'input',
    hasValue: () => (useMcq ? selected != null : !!$('input', el).value.trim()),
    value: () => (useMcq ? (selected != null ? p.choices[selected] : '') : $('input', el).value),
    select(i) { const b = $$('.choice', el)[i]; if (b && !b.disabled) b.click(); },
    focus() { if (!useMcq) $('input', el).focus(); },
    grade() {
      const given = api.value();
      const correct = useMcq ? given === p.key : check(given, p.ans);
      return { correct, given };
    },
    lock(correct) {
      if (useMcq) {
        $$('.choice', el).forEach((b) => {
          b.disabled = true;
          const c = p.choices[+b.dataset.i];
          if (c === p.key) b.classList.add('correct');
          else if (+b.dataset.i === selected) b.classList.add('wrong');
        });
        const target = $('.choice.correct', el);
        if (target && !reduced) animate(target, { scale: [1, 1.03, 1], duration: 380, ease: 'outQuad' });
      } else {
        const input = $('input', el);
        input.disabled = true;
        input.classList.add(correct ? 'is-good' : 'is-bad');
      }
      if (!correct) shake(el);
    }
  };
  return api;
}

function placeholderFor(p) {
  const t = p.ans?.type;
  if (t === 'set') return '2, -3';
  if (t === 'tuple') return '(4, -1)';
  if (t === 'expr') return p.ans.constant ? 'x^3/3 + C' : '3x^2 - 2x';
  if (t === 'complex') return '3 - 2i';
  return '3/4 or sqrt(2) or 2pi';
}

// Typing help shown under inputs.
export const INPUT_TIPS = 'Use ^ for powers, sqrt( ) for roots, pi for π, / for fractions. Separate multiple answers with commas.';

// Steps reveal with stagger.
export function revealSteps(container) {
  if (reduced) return;
  animate($$('.step', container), { opacity: [0, 1], x: [-8, 0], delay: stagger(70), duration: 500, ease: 'outExpo' });
}
export { icon };
