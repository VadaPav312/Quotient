/* Shared shell script for unit test pages that live in a subfolder
 * (e.g. tests/precalc/u1.html). Loads MathJax + confetti + the app modules
 * with root-relative ../ paths and exposes a tiny API:
 *
 *   <div id="ma-test-app" data-course="Precalculus" data-unit="1"></div>
 *   <div id="quiz-container"></div>
 *   <button id="submit-btn">…</button>
 *   <div id="unit-title"></div>
 *   <div id="test-id"></div>
 *
 * The page defines `const testBank = [ { id, title, questions:[{q,a,d}] }, … ]`
 * with 10 full-length versions; this shell picks a random version on load,
 * renders the questions, grades with the forgiving normalizer, and animates
 * the score exactly like the root-level templates.
 *
 * REQUIRED in each page's <head>, in this exact order:
 *   <script>window.MathJax = {…}</script>  (auto-injected by this file)
 *   <script src="../profile.js"></script>
 *   <script src="../math-format.js" defer></script>
 *   <script src="test-shell.js" defer></script>   ← last, so MA_FMT exists
 *   <link rel="stylesheet" href="../tests/shared-test.css">
 */
(function () {
  'use strict';
  const ROOT = '../'; // subfolder pages live one level deep

  // 1. MathJax config must exist BEFORE the MathJax script tag loads.
  window.MathJax = { tex: { inlineMath: [['$', '$']] } };

  // 2. Load fonts + MathJax + confetti. profile.js / math-format.js are loaded
  //    by the page itself (deferred, before this file) so their globals exist
  //    by the time this shell boots on DOMContentLoaded.
  document.addEventListener('DOMContentLoaded', function () {
    const app = document.getElementById('ma-test-app');
    const container = document.getElementById('quiz-container');
    const titleEl = document.getElementById('unit-title');
    const metaEl = document.getElementById('test-id');
    const submitBtn = document.getElementById('submit-btn');

    if (typeof testBank === 'undefined' || !Array.isArray(testBank) || testBank.length === 0) {
      if (container) container.innerHTML = "<p style='text-align:center; color:#94a3b8;'>No tests found — please populate the testBank array.</p>";
      return;
    }

    // Pick a random version, but allow ?v=2..10 deep-links (index = v-1).
    const params = new URLSearchParams(location.search);
    const vParam = parseInt(params.get('v'), 10);
    let versionIdx = (vParam >= 1 && vParam <= testBank.length) ? vParam - 1 : Math.floor(Math.random() * testBank.length);
    let currentTest = testBank[versionIdx];

    // Header: math-format.js has already initialized (its DOMContentLoaded
    // listener was registered first) and, thanks to this page's static
    // #ma-quit-test nav link, it rendered the Quit Test button with the right
    // ../tests.html path and hid the calculator. Nothing to do here other than
    // guarantee a fallback if it failed to load.
    document.body.classList.add('ma-test-mode');
    let header = document.querySelector('header');
    if (!header) {
      header = document.createElement('header');
      header.innerHTML = '<a class="logo" href="' + ROOT + 'index.html"><span class="logo-text">MathAssist</span></a>' +
        '<nav><a class="ma-quit-test" href="' + ROOT + 'tests.html">Quit Test</a></nav>';
      document.body.insertBefore(header, document.body.firstChild);
    }

    // Title + meta (show which version was drawn).
    const course = app ? app.dataset.course : '';
    const unitNo = app ? app.dataset.unit : '';
    if (titleEl) titleEl.textContent = currentTest.title || (course + ' Unit ' + unitNo + ' Test');
    function refreshMeta() {
      if (metaEl) metaEl.textContent = currentTest.id + ' · Version ' + (versionIdx + 1) + ' of ' + testBank.length +
        ' · ' + currentTest.questions.length + ' questions';
    }
    refreshMeta();

    // Version switch row.
    const switchRow = document.createElement('div');
    switchRow.style.cssText = 'display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:-1.2rem auto 2rem;';
    const label = document.createElement('span');
    label.textContent = 'Version:';
    label.style.cssText = 'align-self:center;color:#94a3b8;font-weight:700;font-size:.8rem;margin-right:4px;';
    switchRow.appendChild(label);
    testBank.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = String(i + 1);
      b.title = t.id;
      b.style.cssText = [
        'width:34px;height:34px;border-radius:10px;cursor:pointer;font-weight:800;font-size:.85rem;',
        'border:1px solid rgba(255,255,255,0.14);transition:all .2s ease;'
      ].join('');
      function paint() {
        if (i === versionIdx) {
          b.style.background = 'linear-gradient(135deg, #2dd4bf, #14b8a6)';
          b.style.color = '#020617';
          b.style.borderColor = 'transparent';
        } else {
          b.style.background = 'rgba(255,255,255,0.05)';
          b.style.color = '#e2e8f0';
        }
      }
      paint();
      b.addEventListener('click', function () {
        if (confirm('Switch to Version ' + (i + 1) + '? Unanswered work on this version will be lost.')) {
          versionIdx = i;
          currentTest = testBank[i];
          if (titleEl) titleEl.textContent = currentTest.title || (course + ' Unit ' + unitNo + ' Test');
          refreshMeta();
          render();
        }
      });
      switchRow.appendChild(b);
    });
    // A shuffle button for a random remake.
    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.textContent = '🎲 Random';
    shuffleBtn.style.cssText = 'padding:0 14px;height:34px;border-radius:10px;cursor:pointer;font-weight:700;font-size:.8rem;border:1px dashed rgba(245,158,11,.5);background:rgba(245,158,11,.08);color:#fbbf24;';
    shuffleBtn.addEventListener('click', function () {
      let next = versionIdx;
      while (next === versionIdx && testBank.length > 1) next = Math.floor(Math.random() * testBank.length);
      versionIdx = next; currentTest = testBank[next];
      if (titleEl) titleEl.textContent = currentTest.title || (course + ' Unit ' + unitNo + ' Test');
      refreshMeta();
      render();
      [...switchRow.querySelectorAll('button')].forEach((b, i) => { if (i < testBank.length) b.style.background = (i === versionIdx) ? 'linear-gradient(135deg,#2dd4bf,#14b8a6)' : 'rgba(255,255,255,0.05)'; });
    });
    switchRow.appendChild(shuffleBtn);
    (container.parentNode || document.body).insertBefore(switchRow, container);

    // Render the active version's questions.
    function render() {
      container.innerHTML = currentTest.questions.map(function (q, i) {
        const hint = (window.MA_FMT && MA_FMT.answerFormatHint) ? MA_FMT.answerFormatHint(q.a) : 'Type your answer below.';
        const math = (window.MA_FMT && MA_FMT.mathify) ? MA_FMT.mathify(q.q) : q.q;
        return '<div class="question-card" id="card-' + i + '">' +
          '<span class="difficulty ' + q.d + '">' + q.d + '</span>' +
          '<div class="q-text"><b>' + (i + 1) + '.</b> ' + math + '</div>' +
          '<div class="format-hint">' + hint + '</div>' +
          '<input type="text" id="ans-' + i + '" autocomplete="off" spellcheck="false" data-ma-format placeholder="Type plain (x^2, sqrt(2), 1/2) or LaTeX (\\frac{1}{2}) — preview below">' +
          '</div>';
      }).join('');
      if (window.MA_FMT && MA_FMT.autoAttach) MA_FMT.autoAttach(container);
      if (window.MathJax && window.MathJax.typeset) { try { window.MathJax.typeset([container]); } catch (e) {} }
    }
    render();

    function gradeTest() {
      let score = 0;
      const total = currentTest.questions.length;
      // Middle-ground answer normalizer: case/space-insensitive, LaTeX-aware,
      // fraction==decimal, strips a leading "x=" and stray multiplication dots,
      // while keeping algebraic structure ("2x" vs "4x" still grade correctly).
      function midNormalize(s) {
        let t = String(s == null ? '' : s).toLowerCase().trim();
        t = t.replace(/\$+/g, '');
        t = t.replace(/\\left|\\right|\\,|\\;|\\!|\\quad|\\qquad/g, '');
        t = t.replace(/\\sqrt\s*\{([^{}]+)\}/g, 'sqrt($1)');   // sqrt FIRST: nested braces break frac-splitting
        t = t.replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
        t = t.replace(/\\cdot|\*|·|×/g, '');          // drop mult-signs (2*c == 2c)
        t = t.replace(/\\div|÷/g, '/');
        t = t.replace(/\\pi|π/g, 'pi');
        t = t.replace(/\\le(q)?\b/g, '<=').replace(/\\ge(q)?\b/g, '>=').replace(/\\neq(q)?\b|≠/g, '!=');
        // named functions first (so \\ln → ln isn't eaten by the command-sweeper)
        t = t.replace(/\\(sin|cos|tan|sec|csc|cot|ln|log|sqrt)\b/g, '$1');
        t = t.replace(/≤/g, '<=').replace(/≥/g, '>=');
        t = t.replace(/\^\s*\{([^{}]+)\}/g, '^$1');
        t = t.replace(/\\[a-z]+/g, '');
        t = t.replace(/[{}]/g, '');
        t = t.replace(/√/g, 'sqrt');
        // canonicalize sqrt(N) semantically: sqrt(4) → 2, sqrt(3) stays sqrt3
        // (do this BEFORE dropping the function parens, so sqrt(3) still matches)
        t = t.replace(/sqrt\((\d+)\)/g, (m, n) => { const r = Math.sqrt(parseFloat(n)); return Number.isInteger(r) ? String(r) : 'sqrt' + n; });
        // tolerate ln x ↔ ln(x), sin x ↔ sin(x) — parens right after a
        // function-name word are removable for grading: "ln(x)+c" ↔ "lnx+c"
        t = t.replace(/\b(sin|cos|tan|sec|csc|cot|ln|log|sqrt)\(([^()]*)\)/g, '$1$2');
        t = t.replace(/\s+/g, '');                               // spaces gone AFTER >= forms kept
        t = t.replace(/^\+/, '');
        t = t.replace(/^[a-z]=/, '');
        // canonicalize a pure number/fraction to one decimal string
        const num = (function (s) {
          if (/^-?\d+(\.\d+)?$/.test(s) || /^-?\.\d+$/.test(s)) { const v = parseFloat(s); return isFinite(v) ? String(Math.round(v * 1e4) / 1e4) : null; }
          const m = s.match(/^(-?\d+)\/(-?\d+)$/);
          if (m) { const d = parseInt(m[2], 10); if (d === 0) return null; return String(Math.round(parseInt(m[1], 10) / d * 1e4) / 1e4); }
          return null;
        })(t);
        if (num !== null) t = num;
        return t;
      }
      const norm = midNormalize;
      currentTest.questions.forEach(function (q, i) {
        const input = document.getElementById('ans-' + i);
        const raw = input ? input.value : '';
        const userAns = norm(raw);
        const correctAns = norm(q.a);
        const card = document.getElementById('card-' + i);
        const isCorrect = userAns === correctAns;
        if (isCorrect) { score++; if (card) card.style.borderColor = 'var(--accent)'; }
        else if (card) card.style.borderColor = 'var(--error)';
        if (input) input.disabled = true;
        if (card && !card.querySelector('.answer-reveal')) {
          const shown = (window.MA_FMT && MA_FMT.mathify) ? MA_FMT.mathify(String(q.a)) : String(q.a);
          const reveal = document.createElement('div');
          reveal.className = 'answer-reveal';
          reveal.style.cssText = 'margin-top:14px;padding:10px 14px;border-radius:10px;font-weight:600;font-size:0.9rem;line-height:1.5;border:1px solid ' +
            (isCorrect ? 'rgba(45,212,191,0.35);background:rgba(45,212,191,0.10);color:var(--accent);'
                       : 'rgba(244,63,94,0.35);background:rgba(244,63,94,0.10);color:#fda4af;');
          reveal.innerHTML = isCorrect ? '<b>✓ Correct.</b> Answer: ' + shown : '<b>✗ Correct answer:</b> ' + shown;
          card.appendChild(reveal);
          if (window.MA_FMT && MA_FMT.typeset) MA_FMT.typeset(reveal);
          else if (window.MathJax && MathJax.typeset) { try { MathJax.typeset([reveal]); } catch (e) {} }
        }
      });
      const pct = Math.round((score / total) * 100);
      handleAnimations(pct, score, total);
    }
    if (submitBtn) submitBtn.addEventListener('click', gradeTest);

    function handleAnimations(score, num, total) {
      const scoreVal = document.getElementById('score-val');
      const feedbackMsg = document.getElementById('feedback-msg');
      const btn = document.getElementById('submit-btn');
      if (btn) btn.style.display = 'none';
      if (scoreVal) scoreVal.innerText = score + '%';
      if (feedbackMsg) {
        feedbackMsg.style.color = score === 100 ? 'var(--accent)' : score >= 80 ? 'var(--accent)' : score >= 60 ? 'var(--warning)' : 'var(--error)';
        feedbackMsg.innerText = score === 100 ? 'PERFECT! You\u2019ve mastered this unit! 🏆'
          : score >= 80 ? 'Awesome job! You\u2019re nearly there. 🌟'
          : score >= 60 ? 'Good effort. Review the marked red questions! 👍'
          : 'Don\u2019t give up! Review the foundations and try again. 💪';
      }
      if (typeof confetti === 'function' && score >= 80) {
        if (score === 100) {
          const end = Date.now() + 3000;
          (function frame() {
            confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#2dd4bf', '#ffffff'] });
            confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#2dd4bf', '#ffffff'] });
            if (Date.now() < end) requestAnimationFrame(frame);
          }());
        } else {
          confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        }
      }
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
  });
})();
