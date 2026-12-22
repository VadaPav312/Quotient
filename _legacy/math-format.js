/* MathAssist — Live Math Formatting & Shared Chrome
 * Adds:
 *   MA_FMT.attach(inputEl, options)  — live-rendered preview alongside input
 *   MA_FMT.toUnicode(str)            — convert x^2, sqrt(2), pi, theta -> x², √2, π, θ
 *   MA_FMT.toLatex(str)              — same but for MathJax rendering
 *
 *   MA_CHROME.injectHeader(opts)     — replace nav with a uniform top bar
 *   MA_CHROME.attachCalculatorButton() — small floating calculator that pops a calculator dialog
 *   MA_CHROME.setTestMode(bool)      — hides nav + calc during a test
 */
(function () {
  'use strict';

  // ── Unicode/LaTeX format helpers ─────────────────────────────
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', 'n': 'ⁿ', 'i': 'ⁱ' };
  const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', 'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ', 'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ' };
  const SYM = {
    pi: 'π', PI: 'π', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', sigma: 'σ',
    sqrt: '√', cbrt: '∛', infty: '∞', infinity: '∞', deg: '°', degree: '°',
    'leq': '≤', 'geq': '≥', 'neq': '≠', '~=': '≈', '!=': '≠',
    'times': '×', cdot: '·'
  };

  function unicodeSuper(str) {
    return str.split('').map(c => SUP[c] || c).join('');
  }
  function unicodeSub(str) {
    return str.split('').map(c => SUB[c] || c).join('');
  }

  function toUnicode(raw) {
    let s = String(raw || '');
    // word symbols (whole-word)
    Object.keys(SYM).forEach(k => {
      const safe = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = /^[a-z]+$/i.test(k)
        ? new RegExp('\\b' + safe + '\\b', 'g')
        : new RegExp(safe, 'g');
      s = s.replace(rx, SYM[k]);
    });
    // sqrt(...) -> √(…) and trim parens if balanced single arg
    s = s.replace(/sqrt\s*\(([^()]*)\)/gi, (_, inner) => '√(' + inner + ')');
    // x^{2}, x^(2), x^2, x^-2 → superscript
    s = s.replace(/\^{\s*([^{}]+?)\s*}/g, (_, p) => unicodeSuper(p));
    s = s.replace(/\^\(([^()]+?)\)/g, (_, p) => unicodeSuper(p));
    s = s.replace(/\^(-?\d+|[a-zA-Z])/g, (_, p) => unicodeSuper(p));
    // x_{2}, x_2 → subscript
    s = s.replace(/_{\s*([^{}]+?)\s*}/g, (_, p) => unicodeSub(p));
    s = s.replace(/_(\w)/g, (_, p) => unicodeSub(p));
    // fractions like 1/2 stay as 1/2 (kept readable). We won't auto-convert to ½.
    // *, /,  ÷ niceties
    s = s.replace(/\*/g, '·');
    return s;
  }

  function toLatex(raw) {
    let s = String(raw || '');
    s = s.replace(/sqrt\(([^()]+)\)/gi, '\\sqrt{$1}');
    s = s.replace(/\bpi\b/g, '\\pi');
    s = s.replace(/\btheta\b/g, '\\theta');
    s = s.replace(/\binfty\b/g, '\\infty');
    s = s.replace(/(\d+|[a-zA-Z])\/(\d+|[a-zA-Z])/g, '\\dfrac{$1}{$2}');
    s = s.replace(/\*/g, ' \\cdot ');
    return s;
  }

  // ── Live-typing safety: heal half-typed LaTeX ───────────────
  // While a learner is mid-keystroke (e.g. typed "x^" but not the exponent yet)
  // the expression is momentarily invalid LaTeX. Feeding that straight to
  // MathJax flashes a red "Missing argument" / "Misplaced &" error that ruins
  // the preview. This trims dangling operators and balances braces so the
  // preview stays calm until the expression is complete.
  function sanitizeIncompleteLatex(raw) {
    let s = String(raw || '');
    // Drop a trailing operator that still needs an operand.
    s = s.replace(/(\\(?:frac|dfrac|sqrt|cdot|times|div|pm|mp|le|ge|neq))\s*$/g, '');
    s = s.replace(/[\^_]\s*$/g, '');          // "x^" or "x_" with nothing after
    s = s.replace(/[+\-*/=<>^_]\s*$/g, '');   // any binary op left hanging
    // A sup/sub that opens a group but hasn't been filled yet → give it an
    // empty group so MathJax renders the base instead of erroring.
    // (handled generically by brace-balancing below)
    // Balance curly braces by appending the missing closers.
    let open = (s.match(/\{/g) || []).length;
    let close = (s.match(/\}/g) || []).length;
    while (close < open) { s += '}'; close++; }
    // A lone trailing backslash (start of a command) renders nothing useful.
    s = s.replace(/\\\s*$/g, '');
    return s;
  }

  // ── Answer-format hint ──────────────────────────────────────
  // Given the *expected answer string* for a question, return a short, human
  // readable instruction telling the learner exactly how to type their answer
  // so it matches the grader (which compares trimmed, lowercased, exact text).
  function answerFormatHint(answer) {
    const a = String(answer == null ? '' : answer).trim();
    if (!a) return 'Type your answer in the box below.';

    // Strip $...$ math delimiters if an answer was written in LaTeX.
    const core = a.replace(/^\$+|\$+$/g, '').trim();

    // Does the stored answer itself carry a variable assignment (e.g. "x=3",
    // "y = 2x+3")? If so the learner SHOULD write the variable.
    const assign = core.match(/^([a-z])\s*=/i);

    const isInt = /^-?\d+$/.test(core);
    const isDecimal = /^-?\d*\.\d+$/.test(core);
    const isFraction = /^-?\d+\s*\/\s*\d+$/.test(core);
    const hasRoot = /sqrt|√|\\sqrt/i.test(core);
    const hasPi = /pi|π|\\pi/i.test(core);
    const hasPower = /\^|\d[²³⁰¹⁴-⁹]/.test(core);
    // a variable letter that isn't part of a known function word
    const stripped = core.replace(/sqrt|sin|cos|tan|log|ln|pi/gi, '');
    const hasVariable = /[a-z]/i.test(stripped);

    // Case 1 — answer is a variable assignment: tell them to include it.
    if (assign) {
      return `Include the variable — write it like ${core.replace(/\s+/g, '')} (e.g. ${assign[1]}=5).`;
    }

    // Case 2 — a plain numeric answer (integer, decimal, or fraction).
    // Numbers never need "x =", and fractions/decimals are interchangeable.
    if (isInt) {
      return 'Just the number — no need to write "x =". No spaces, words, or units.';
    }
    if (isDecimal || isFraction) {
      return 'Just the value — no need to write "x =". A fraction (3/4) or a decimal (0.75) are both accepted.';
    }

    // Case 3 — an algebraic expression (contains a variable but no "=").
    if (hasVariable) {
      const bits = ['Enter the expression only — e.g. 4x or 2x+10. No need to write "x =", and spaces are ignored.'];
      if (hasPower) bits.push('Use ^ for exponents (type x^2).');
      if (hasRoot) bits.push('Write square roots as sqrt( ) — e.g. sqrt(2).');
      if (hasPi) bits.push("Type π as 'pi'.");
      return bits.join(' ');
    }

    // Case 4 — special numeric forms with no variable.
    if (hasRoot) return 'Write square roots as sqrt( ) — e.g. sqrt(2). No need to write "x =".';
    if (hasPi) return "Type π as the word 'pi' — e.g. 2pi. No need to write \"x =\".";
    if (hasPower) return 'Use ^ for exponents — e.g. type 2^5. No need to write "x =".';

    return 'Type your answer exactly as written. No need to write "x =".';
  }

  // Wrap an input with a live LaTeX-rendered preview underneath. Learners can
  // type plain notation (x^2, sqrt(2), 1/2, pi) OR raw LaTeX (\frac{1}{2}) and
  // see it rendered as proper math below the box.
  function attach(input, opts) {
    if (!input || input.dataset.mfAttached) return;
    input.dataset.mfAttached = '1';
    opts = opts || {};
    const preview = document.createElement('div');
    preview.className = 'ma-format-preview';
    preview.setAttribute('aria-live', 'polite');
    preview.style.cssText = `
      font-size: 0.95rem;
      color: var(--accent, #2dd4bf);
      margin-top: 6px; min-height: 20px; line-height: 1.5;
      opacity: 0.9;
    `;
    input.insertAdjacentElement('afterend', preview);
    let t = null;
    function looksLikeLatex(v) { return /\\[a-z]+|[{}^_]/i.test(v); }
    function update() {
      const v = input.value;
      if (!v) { preview.innerHTML = ''; return; }
      // If they already typed LaTeX, render it as-is; otherwise convert shorthand.
      // Use $...$ delimiters: enabled on every page (test pages only configure $).
      // sanitizeIncompleteLatex heals half-typed input so the preview never
      // flashes a "Missing argument" error between keystrokes.
      const latex = sanitizeIncompleteLatex((looksLikeLatex(v) ? v : toLatex(v)).replace(/\$/g, ''));
      if (!latex) { preview.innerHTML = ''; return; }
      preview.innerHTML = '$' + latex + '$';
      clearTimeout(t);
      t = setTimeout(() => {
        try {
          if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([preview]).catch(() => { preview.textContent = toUnicode(v); });
          } else if (window.MathJax && window.MathJax.typeset) {
            window.MathJax.typeset([preview]);
          } else {
            preview.textContent = toUnicode(v); // graceful fallback before MathJax loads
          }
        } catch (e) { preview.textContent = toUnicode(v); }
      }, 120);
    }
    input.addEventListener('input', update);
    input.addEventListener('change', update);
    update();
  }

  // Auto-attach to any [data-ma-format] input on the page
  function autoAttach(root) {
    (root || document).querySelectorAll('input[data-ma-format], textarea[data-ma-format]').forEach(el => attach(el));
  }

  // ── Answer normalizer (LaTeX-tolerant grading) ──────────────
  // Canonicalizes an answer so a learner can type EITHER plain notation
  // (1/2, sqrt(2), x^2) OR LaTeX (\frac{1}{2}, \sqrt{2}, x^{2}) and still be
  // graded correctly. Used by both the test pages and the practice page.
  function normalizeAnswer(s) {
    let t = String(s == null ? '' : s).toLowerCase().trim();
    t = t.replace(/\$+/g, '');                                   // strip $ delimiters
    t = t.replace(/\\left|\\right|\\,|\\;|\\!|\\ |\\quad|\\qquad/g, '');
    t = t.replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2'); // \frac{a}{b} -> a/b
    t = t.replace(/\\sqrt\s*\{([^{}]+)\}/g, 'sqrt($1)');         // \sqrt{x} -> sqrt(x)
    t = t.replace(/\\cdot|\\times|\\ast|·|×/g, '*');             // multiplication
    t = t.replace(/\\div|÷/g, '/');
    t = t.replace(/\\pi|π/g, 'pi');
    t = t.replace(/\\le(q)?\b/g, '<=').replace(/\\ge(q)?\b/g, '>=').replace(/\\neq\b/g, '!=');
    t = t.replace(/\^\s*\{([^{}]+)\}/g, '^$1');                  // x^{2} -> x^2
    t = t.replace(/\\[a-z]+/g, '');                              // drop any leftover commands
    t = t.replace(/[{}]/g, '');                                  // drop braces
    t = t.replace(/√/g, 'sqrt');
    t = t.replace(/\s+/g, '');                                   // ignore all spaces
    t = t.replace(/^\+/, '');                                    // leading + is noise
    t = t.replace(/\*/g, '');                                    // 2*x == 2x for grading
    // A learner may prefix a single-variable assignment ("x=4") even when the
    // stored answer is just the value ("4"). Strip a leading "<letter>=" so both
    // grade the same. Applied to both sides, so it never changes a real match.
    t = t.replace(/^[a-z]=/, '');
    // Fractions and decimals are interchangeable: canonicalize a pure numeric
    // answer to a single decimal string so "3/4", "0.75" and ".75" all match.
    const num = numericValue(t);
    if (num !== null) t = num;
    return t;
  }

  // Returns a canonical decimal string for a pure number or simple fraction,
  // or null if the text isn't a single numeric value. Rounding to 4 places
  // absorbs float noise while keeping every terminating fraction exact.
  function numericValue(t) {
    if (/^-?\d+(\.\d+)?$/.test(t) || /^-?\.\d+$/.test(t)) {
      return trimNum(parseFloat(t));
    }
    const m = t.match(/^(-?\d+)\/(-?\d+)$/);
    if (m) {
      const denom = parseInt(m[2], 10);
      if (denom === 0) return null;
      return trimNum(parseInt(m[1], 10) / denom);
    }
    return null;
  }
  function trimNum(v) {
    if (!isFinite(v)) return null;
    return String(Math.round(v * 1e4) / 1e4);
  }

  // ── Plain-text → LaTeX translator ───────────────────────────
  // Wraps bare math expressions in $...$ and converts non-LaTeX notation
  // (sqrt(), pi, a/b, *) into real LaTeX, so MathJax renders EVERY expression
  // even when an AI model forgets to use LaTeX. Existing $...$, $$...$$,
  // \(...\) and \[...\] spans are detected and left untouched.
  function mathify(raw) {
    const s = String(raw == null ? '' : raw);
    if (!s) return s;
    const protectedRe = /(\$\$[\s\S]*?\$\$|\$[^$\n]*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g;
    const isProtected = /^(?:\$\$[\s\S]*\$\$|\$[^$\n]*\$|\\\([\s\S]*\\\)|\\\[[\s\S]*\\\])$/;
    // Split on protected math, translating only the prose segments between them.
    return s.split(protectedRe).map(seg => {
      if (!seg) return seg;
      if (isProtected.test(seg)) return seg;
      return wrapBareMath(seg);
    }).join('');
  }

  // Find bare math runs in a plain-text segment and wrap each in $...$.
  function wrapBareMath(text) {
    // Normalize multi-char ASCII comparators to single Unicode operators.
    text = text.replace(/>=/g, '≥').replace(/<=/g, '≤').replace(/!=/g, '≠');
    // A run is: operand (op operand)+   |  sqrt(...)  |  power x^n  |  coef-var 2x
    const RUN = /[0-9A-Za-z.|()√π]+(?:\s*[-+*/=^<>≤≥≠]\s*[0-9A-Za-z.|()√π]+)+|sqrt\s*\([^()]*\)|[0-9A-Za-z]+\^[0-9A-Za-z().]+|\b\d+[A-Za-z]\b/g;
    return text.replace(RUN, (m) => {
      const lead = (m.match(/^\s+/) || [''])[0];
      const tail = (m.match(/\s+$/) || [''])[0];
      let core = m.trim();
      // Move trailing sentence punctuation outside the math span.
      let punct = '';
      const pm = core.match(/[.,;:!?]+$/);
      if (pm) { punct = pm[0]; core = core.slice(0, -punct.length); }
      if (!core) return m;
      // Hyphenated words ("y-intercept", "slope-intercept", "8-hour",
      // "Side-Side-Side", "cross-section") are prose, NOT subtraction. A 2+
      // letter run after each hyphen marks a word; genuine math subtraction uses
      // single-letter operands ("x-h", "f-g", "x-2"), which fail this test and
      // still render as math.
      if (/^[([]?[0-9A-Za-z]+(?:-[A-Za-z]{2,})+[)\]]?$/.test(core)) return m;
      // Require a genuine math signal so prose words are never wrapped.
      if (!/[-+*/=^<>≤≥≠]|sqrt|√|\^|\d\s*[A-Za-z]/.test(core)) return m;
      return lead + '$' + toLatex(core) + '$' + punct + tail;
    });
  }

  // ── MathJax auto-loader (LaTeX everywhere) ──────────────────
  // Ensures every page that includes this script renders LaTeX. Pages that
  // already declare their own MathJax config/script are left untouched.
  function ensureMathJax() {
    if (window.MathJax && (window.MathJax.typeset || window.MathJax.startup)) return;
    if (document.getElementById('MathJax-script')) return;
    window.MathJax = {
      tex: {
        inlineMath: [['$', '$'], ['\\(', '\\)']],
        displayMath: [['$$', '$$'], ['\\[', '\\]']]
      },
      svg: { fontCache: 'global' },
      options: { skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'] }
    };
    const s = document.createElement('script');
    s.id = 'MathJax-script';
    s.async = true;
    s.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js';
    document.head.appendChild(s);
  }

  // Typeset (re-render) LaTeX. Safe to call repeatedly; debounced.
  let _typesetTimer = null;
  function typeset(root) {
    clearTimeout(_typesetTimer);
    _typesetTimer = setTimeout(() => {
      try {
        if (window.MathJax && window.MathJax.typesetPromise) {
          window.MathJax.typesetPromise(root ? [root] : undefined).catch(() => {});
        } else if (window.MathJax && window.MathJax.typeset) {
          window.MathJax.typeset(root ? [root] : undefined);
        }
      } catch (e) { /* MathJax not ready yet */ }
    }, 60);
  }

  // ── Shared top-bar chrome ───────────────────────────────────
  let navHrefFix = false;
  const NAV_ITEMS = [
    { href: 'index.html', label: 'Home' },
    { href: 'learn.html', label: 'Learn' },
    { href: 'dashboard.html', label: 'Dashboard' },
    { href: 'library.html', label: 'Library' },
    { href: 'tests.html', label: 'Tests' },
    { href: 'settings.html', label: 'Settings' }
  ];

  function injectHeader(opts) {
    opts = opts || {};
    let header = document.querySelector('header');
    let isTestMode = !!opts.testMode || document.body.classList.contains('ma-test-mode');
    // Test pages (e.g. tests/precalc/u1.html) live under subfolders and carry an
    // id="ma-quit-test" nav link. Auto-enable test mode for them so their nav
    // collapses to a working Quit Test button and the calculator stays hidden,
    // without every template having to remember body.ma-test-mode.
    if (!isTestMode && header && header.querySelector('#ma-quit-test')) isTestMode = true;
    if (isTestMode) {
      document.body.classList.add('ma-test-mode');
      // Quit has to reach the hub from nested pages, so rewrite nested paths.
      navHrefFix = true;
    } else {
      navHrefFix = false;
    }

    // Some pages (the test templates) ship their own `header{position:fixed}` and
    // reserve space for it with `body{padding-top:80px}`. Our shared header is
    // sticky (in-flow), so that reserved padding would push the bar ~80px down the
    // page. Detect the pre-existing fixed header and drop the now-stale padding so
    // the bar sits flush at the top.
    if (header && getComputedStyle(header).position === 'fixed') {
      document.body.style.paddingTop = '0';
    }

    // If no header exists, build one.
    if (!header) {
      header = document.createElement('header');
      header.className = 'ma-shared-header';
      document.body.insertBefore(header, document.body.firstChild);
    }
    header.classList.add('ma-shared-header');

    // Locate or build logo + nav
    let logo = header.querySelector('.logo');
    if (!logo) {
      logo = document.createElement('a');
      logo.className = 'logo';
      logo.href = 'index.html';
      logo.innerHTML = '<div class="logo-icon"></div><span class="logo-text">MathAssist</span>';
      header.appendChild(logo);
    }

    let nav = header.querySelector('nav');
    if (!nav) {
      nav = document.createElement('nav');
      header.appendChild(nav);
    }
    nav.classList.add('ma-nav');

    if (isTestMode) {
      // Replace with Quit button only
      nav.innerHTML = '<a href="#" id="maQuitTestBtn" class="ma-quit-test">Quit Test</a>';
      const quit = nav.querySelector('#maQuitTestBtn');
      quit.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof opts.onQuit === 'function') opts.onQuit();
        else if (confirm('Quit this test? Your progress for this attempt will be lost.')) {
          document.body.classList.remove('ma-test-mode');
          location.href = navHrefFix ? '../tests.html' : 'tests.html';
        }
      });
    } else {
      const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
      nav.innerHTML = NAV_ITEMS.map(it => {
        const active = it.href.toLowerCase() === here ? ' aria-current="page"' : '';
        return `<a href="${navHrefFix ? '../' + it.href : it.href}" class="ma-nav-link" data-href="${it.href}"${active}>${it.label}</a>`;
      }).join('');
      // Append the auth slot
      const slot = document.createElement('span');
      slot.className = 'ma-auth-slot';
      nav.appendChild(slot);
      renderAuthSlot(slot);
    }

    injectChromeStyles();
    if (!isTestMode) attachCalculatorButton();
  }

  function renderAuthSlot(slot) {
    const u = (window.MA && window.MA.auth && window.MA.auth.isAuthenticated()) ? window.MA.user : null;
    if (!u) {
      slot.innerHTML = `<a href="login.html" class="ma-signin-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
        <span>Sign In</span>
      </a>`;
    } else {
      const p = u.profile;
      slot.innerHTML = `<a href="dashboard.html" class="ma-profile-pill" title="Open dashboard">
        <span class="ma-avatar" style="background:${p.avatar || '#2dd4bf'}">${(p.displayName || '?').charAt(0).toUpperCase()}</span>
        <span class="ma-profile-text">
          <span class="ma-profile-name">${escapeHtml(p.displayName || 'Learner')}</span>
          <span class="ma-profile-meta">Lv ${p.level || 1} · ${p.streak || 0}🔥</span>
        </span>
      </a>`;
    }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function injectChromeStyles() {
    if (document.getElementById('ma-chrome-styles')) return;
    const css = document.createElement('style');
    css.id = 'ma-chrome-styles';
    css.textContent = `
      .ma-shared-header {
        display: flex; align-items: center; justify-content: space-between;
        gap: 12px; padding: 12px 4vw;
        position: sticky; top: 0; z-index: 100;
        backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
        background: var(--nav-bg, rgba(15, 23, 42, 0.75));
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      }
      .ma-shared-header .logo { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; flex-shrink: 0; }
      .ma-shared-header .logo-icon {
        width: 28px; height: 28px; border-radius: 7px;
        background: linear-gradient(135deg, var(--accent, #2dd4bf), var(--accent-2, #f59e0b));
        box-shadow: 0 0 18px rgba(45,212,191,.3);
      }
      .ma-shared-header .logo-text {
        font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 1.25rem;
        background: linear-gradient(to right, #fff, #94a3b8);
        -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
      }
      .ma-shared-header nav.ma-nav {
        display: flex; align-items: center; gap: 8px;
        flex-wrap: wrap; justify-content: flex-end;
      }
      .ma-nav-link {
        padding: 9px 13px; border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.03);
        color: var(--text, #e2e8f0); text-decoration: none;
        font-weight: 600; font-size: 0.82rem;
        transition: all .22s ease;
        white-space: nowrap;
      }
      .ma-nav-link:hover {
        transform: translateY(-1px);
        border-color: rgba(45,212,191,.6);
        background: rgba(45,212,191,.08);
        color: var(--accent, #2dd4bf);
      }
      .ma-nav-link[aria-current="page"] {
        background: rgba(45,212,191,.12);
        border-color: rgba(45,212,191,.5);
        color: var(--accent, #2dd4bf);
      }
      /* Sign-In: pops out as the primary CTA */
      .ma-signin-btn {
        display: inline-flex; align-items: center; gap: 7px;
        padding: 9px 16px; border-radius: 12px;
        background: linear-gradient(135deg, var(--accent, #2dd4bf), #14b8a6);
        color: #020617; font-weight: 800; font-size: 0.86rem; text-decoration: none;
        border: none;
        box-shadow: 0 8px 20px rgba(45, 212, 191, 0.35), 0 0 0 0 rgba(45, 212, 191, 0.5);
        transition: transform .2s ease, box-shadow .2s ease;
        margin-left: 4px;
        animation: maSignInPulse 2.6s ease-in-out infinite;
      }
      .ma-signin-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(45, 212, 191, 0.55); }
      @keyframes maSignInPulse {
        0%, 100% { box-shadow: 0 8px 20px rgba(45, 212, 191, 0.35), 0 0 0 0 rgba(45, 212, 191, 0.4); }
        50% { box-shadow: 0 8px 20px rgba(45, 212, 191, 0.45), 0 0 0 8px rgba(45, 212, 191, 0); }
      }
      .ma-profile-pill {
        display: inline-flex; align-items: center; gap: 8px;
        padding: 5px 12px 5px 6px; border-radius: 14px;
        border: 1px solid rgba(255,255,255,.12);
        background: rgba(255,255,255,.04); color: var(--text, #e2e8f0);
        text-decoration: none; font-weight: 600; margin-left: 4px;
        transition: all .22s ease;
      }
      .ma-profile-pill:hover { border-color: var(--accent, #2dd4bf); transform: translateY(-1px); }
      .ma-avatar {
        width: 28px; height: 28px; border-radius: 50%;
        display: inline-flex; align-items: center; justify-content: center;
        color: #020617; font-weight: 800; font-size: 0.85rem; flex-shrink: 0;
      }
      .ma-profile-text { display: inline-flex; flex-direction: column; line-height: 1.05; }
      .ma-profile-name { font-size: 0.84rem; }
      .ma-profile-meta { font-size: 0.65rem; color: var(--muted, #94a3b8); font-weight: 600; }
      .ma-quit-test {
        padding: 10px 18px; border-radius: 12px;
        background: linear-gradient(135deg, #ef4444, #dc2626);
        color: #fff; font-weight: 800; font-size: 0.88rem; text-decoration: none;
        box-shadow: 0 6px 18px rgba(239, 68, 68, 0.35);
        border: none;
      }
      /* Calculator pop button */
      .ma-calc-fab {
        position: fixed; bottom: 18px; right: 18px; z-index: 90;
        width: 44px; height: 44px; border-radius: 14px;
        background: linear-gradient(135deg, rgba(17,26,50,.95), rgba(11,18,35,.95));
        border: 1px solid rgba(255,255,255,.14);
        backdrop-filter: blur(12px);
        display: flex; align-items: center; justify-content: center;
        color: var(--accent-2, #f59e0b); cursor: pointer;
        box-shadow: 0 12px 30px rgba(0,0,0,0.4);
        transition: transform .2s ease, box-shadow .2s ease;
      }
      .ma-calc-fab:hover { transform: translateY(-3px); border-color: var(--accent-2, #f59e0b); }
      .ma-calc-fab svg { width: 20px; height: 20px; }
      .ma-calc-dialog {
        position: fixed; right: 18px; bottom: 74px; z-index: 95;
        width: 320px; max-width: calc(100vw - 36px);
        background: linear-gradient(155deg, #111a32, #0b1223);
        border: 1px solid rgba(255,255,255,.14); border-radius: 16px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.55);
        padding: 14px; transform-origin: bottom right;
        animation: maCalcIn .22s cubic-bezier(.16,1,.3,1);
        display: none;
      }
      .ma-calc-dialog.show { display: block; }
      @keyframes maCalcIn { from { opacity: 0; transform: translateY(8px) scale(.96); } to { opacity: 1; transform: none; } }
      .ma-calc-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
      .ma-calc-title { font-family: 'Space Grotesk', sans-serif; font-weight: 700; color: #fff; font-size: 0.95rem; }
      .ma-calc-close { background: none; border: none; color: var(--muted, #94a3b8); cursor: pointer; font-size: 1.1rem; padding: 0 6px; }
      .ma-calc-display {
        background: rgba(0,0,0,.45); border-radius: 10px; padding: 10px 12px;
        min-height: 64px; display: flex; flex-direction: column; justify-content: flex-end;
        border: 1px solid rgba(255,255,255,.05); margin-bottom: 10px;
      }
      .ma-calc-display .expr { font-family: 'JetBrains Mono', monospace; color: var(--muted, #94a3b8); font-size: 0.78rem; min-height: 16px; word-break: break-all; }
      .ma-calc-display .res { font-family: 'Space Grotesk', sans-serif; color: #fff; font-size: 1.4rem; font-weight: 700; word-break: break-all; }
      .ma-calc-keys { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; }
      .ma-calc-keys button {
        padding: 9px 4px; border-radius: 8px; cursor: pointer;
        background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08);
        color: var(--text, #e2e8f0); font-weight: 700; font-size: 0.85rem;
        font-family: 'JetBrains Mono', monospace;
        transition: background .15s ease;
      }
      .ma-calc-keys button:hover { background: rgba(45,212,191,.1); border-color: var(--accent, #2dd4bf); }
      .ma-calc-keys button.fn { color: var(--accent-3, #8b5cf6); font-size: 0.7rem; }
      .ma-calc-keys button.op { color: var(--accent-2, #f59e0b); }
      .ma-calc-keys button.eq { background: linear-gradient(135deg, var(--accent, #2dd4bf), #14b8a6); color: #020617; border: none; }
      .ma-calc-keys button.del { color: #f87171; }
      .ma-format-preview { user-select: none; }
      /* Per-question "how to format your answer" hint */
      .format-hint {
        display: flex; align-items: flex-start; gap: 6px;
        margin-top: 12px; padding: 8px 12px;
        border-radius: 10px;
        background: rgba(245, 158, 11, 0.08);
        border: 1px solid rgba(245, 158, 11, 0.22);
        color: var(--accent-2, #f59e0b);
        font-size: 0.78rem; font-weight: 600; line-height: 1.45;
      }
      .format-hint::before { content: '✍️'; flex-shrink: 0; }
      body.ma-test-mode .ma-calc-fab,
      body.ma-test-mode .ma-calc-dialog { display: none !important; }
      @media (max-width: 720px) {
        .ma-shared-header { padding: 10px 4vw; }
        .ma-nav-link { font-size: 0.76rem; padding: 7px 10px; }
        .ma-signin-btn span { display: none; }
        .ma-profile-text { display: none; }
      }
      @media (max-width: 480px) {
        .ma-shared-header { flex-wrap: wrap; }
        .ma-shared-header nav.ma-nav { width: 100%; gap: 6px; }
      }
    `;
    document.head.appendChild(css);
  }

  // ── Floating calculator popup ───────────────────────────────
  let calcDialog = null, calcFab = null, calcState = { buf: '', ans: 0 };

  function safeEval(expr) {
    // Tiny safe recursive-descent evaluator (numbers, + - * / ^, parens, sin/cos/tan/log/ln/sqrt, pi, e)
    let i = 0; const s = String(expr || '').replace(/\s+/g, '');
    function peek() { return s[i]; }
    function ws() { while (s[i] === ' ') i++; }
    function expr1() { let v = term(); while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; } return v; }
    function term() { let v = unary(); while (s[i] === '*' || s[i] === '/') { const op = s[i++]; const r = unary(); v = op === '*' ? v * r : v / r; } return v; }
    function unary() { if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return pow(); }
    function pow() { let v = atom(); if (s[i] === '^') { i++; const r = unary(); return Math.pow(v, r); } return v; }
    function atom() {
      if (s[i] === '(') { i++; const v = expr1(); if (s[i] === ')') i++; return v; }
      if (/[0-9.]/.test(s[i])) { let n = ''; while (/[0-9.]/.test(s[i])) n += s[i++]; return parseFloat(n); }
      if (/[a-z]/i.test(s[i])) {
        let id = ''; while (/[a-z]/i.test(s[i])) id += s[i++].toLowerCase();
        if (id === 'pi') return Math.PI;
        if (id === 'e') return Math.E;
        if (id === 'ans') return calcState.ans;
        if (s[i] === '(') {
          i++; const a = expr1(); if (s[i] === ')') i++;
          switch (id) {
            case 'sin': return Math.sin(a); case 'cos': return Math.cos(a); case 'tan': return Math.tan(a);
            case 'log': return Math.log10(a); case 'ln': return Math.log(a);
            case 'sqrt': return Math.sqrt(a); case 'abs': return Math.abs(a);
            default: throw new Error('Unknown function: ' + id);
          }
        }
        throw new Error('Unknown: ' + id);
      }
      throw new Error('Unexpected: "' + (s[i] || 'end') + '"');
    }
    const v = expr1();
    if (i < s.length) throw new Error('Trailing input');
    return v;
  }

  function buildCalcDialog() {
    if (calcDialog) return calcDialog;
    calcDialog = document.createElement('div');
    calcDialog.className = 'ma-calc-dialog';
    calcDialog.innerHTML = `
      <div class="ma-calc-head">
        <span class="ma-calc-title">Calculator</span>
        <button class="ma-calc-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="ma-calc-display">
        <div class="expr"> </div>
        <div class="res">0</div>
      </div>
      <div class="ma-calc-keys">
        <button class="fn" data-k="sin(">sin</button>
        <button class="fn" data-k="cos(">cos</button>
        <button class="fn" data-k="tan(">tan</button>
        <button class="fn" data-k="log(">log</button>
        <button class="fn" data-k="ln(">ln</button>
        <button class="fn" data-k="sqrt(">√</button>
        <button class="fn" data-k="pi">π</button>
        <button class="fn" data-k="^">x^y</button>
        <button class="fn" data-k="(">(</button>
        <button class="fn" data-k=")">)</button>
        <button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button>
        <button class="op" data-k="/">÷</button>
        <button class="del" data-act="back">⌫</button>
        <button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button>
        <button class="op" data-k="*">×</button>
        <button class="del" data-act="clear">C</button>
        <button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button>
        <button class="op" data-k="-">−</button>
        <button class="fn" data-k="ans">Ans</button>
        <button data-k="0">0</button><button data-k=".">.</button>
        <button class="op" data-k="+">+</button>
        <button class="eq" data-act="eq" style="grid-column: span 2;">=</button>
      </div>
    `;
    document.body.appendChild(calcDialog);

    const exprEl = calcDialog.querySelector('.expr');
    const resEl = calcDialog.querySelector('.res');
    function setBuf(b) { calcState.buf = b; exprEl.textContent = toUnicode(b) || ' '; evalLive(); }
    function evalLive() {
      try {
        if (!calcState.buf) { resEl.textContent = '0'; return; }
        const v = safeEval(calcState.buf);
        if (Number.isFinite(v)) resEl.textContent = (Math.abs(v) > 1e15) ? v.toExponential(6) : parseFloat(v.toFixed(10)).toString();
      } catch (e) { /* keep last result */ }
    }
    calcDialog.querySelector('.ma-calc-keys').addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if (!btn) return;
      if (btn.dataset.act === 'eq') {
        try { const v = safeEval(calcState.buf); calcState.ans = v; setBuf(String(v)); }
        catch (err) { resEl.textContent = 'Error'; }
        return;
      }
      if (btn.dataset.act === 'back') { setBuf(calcState.buf.slice(0, -1)); return; }
      if (btn.dataset.act === 'clear') { setBuf(''); resEl.textContent = '0'; return; }
      const k = btn.dataset.k;
      if (k === 'ans') { setBuf(calcState.buf + calcState.ans); return; }
      setBuf(calcState.buf + k);
    });
    calcDialog.querySelector('.ma-calc-close').addEventListener('click', () => calcDialog.classList.remove('show'));
    return calcDialog;
  }

  function attachCalculatorButton() {
    if (document.body.classList.contains('ma-test-mode')) return;
    if (calcFab) return calcFab;
    calcFab = document.createElement('button');
    calcFab.type = 'button';
    calcFab.className = 'ma-calc-fab';
    calcFab.title = 'Open calculator';
    calcFab.setAttribute('aria-label', 'Open calculator');
    calcFab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="2" width="16" height="20" rx="3"/><line x1="8" y1="6" x2="16" y2="6"/><circle cx="8" cy="11" r=".8" fill="currentColor"/><circle cx="12" cy="11" r=".8" fill="currentColor"/><circle cx="16" cy="11" r=".8" fill="currentColor"/><circle cx="8" cy="15" r=".8" fill="currentColor"/><circle cx="12" cy="15" r=".8" fill="currentColor"/><circle cx="16" cy="15" r=".8" fill="currentColor"/><circle cx="8" cy="19" r=".8" fill="currentColor"/></svg>';
    document.body.appendChild(calcFab);
    calcFab.addEventListener('click', () => {
      const d = buildCalcDialog();
      d.classList.toggle('show');
    });
    return calcFab;
  }

  function setTestMode(on) {
    document.body.classList.toggle('ma-test-mode', !!on);
    if (on) {
      if (calcFab) calcFab.style.display = 'none';
      if (calcDialog) calcDialog.classList.remove('show');
    } else {
      if (calcFab) calcFab.style.display = '';
    }
  }

  // Auto-init on DOMContentLoaded so pages that include this script get the chrome
  function init() {
    ensureMathJax();
    autoAttach();
    if (document.body && !document.body.classList.contains('ma-no-shared-header')) {
      injectHeader({ testMode: document.body.classList.contains('ma-test-mode') });
    }
    typeset();
    // Re-scan whenever new [data-ma-format] inputs are inserted (e.g. test pages render after load).
    // CRITICAL: MathJax inserts its own <mjx-*> nodes when it typesets. If the
    // observer reacts to those, it calls typeset() again → MathJax inserts more
    // nodes → infinite loop that pins the CPU and eventually hangs the tab
    // ("error 11" / page timeout). We must ignore MathJax-generated output and
    // our own preview nodes so the observer never feeds itself.
    function isMathJaxNode(n) {
      const tag = n.tagName || '';
      if (/^MJX-/i.test(tag)) return true;                       // <mjx-container>, <mjx-assistive-mml>, …
      if (n.classList && (n.classList.contains('MathJax') || n.classList.contains('mjx-container'))) return true;
      if (n.closest && n.closest('mjx-container, .MathJax, mjx-assistive-mml, .ma-format-preview')) return true;
      return false;
    }
    try {
      const obs = new MutationObserver((mutations) => {
        let needsAttach = false, needsTypeset = false;
        for (const m of mutations) {
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;       // skip text nodes
            if (isMathJaxNode(n)) continue;        // skip MathJax's own output → no feedback loop
            needsTypeset = true;
            if (n.matches && n.matches('[data-ma-format]')) { needsAttach = true; }
            else if (n.querySelector && n.querySelector('[data-ma-format]')) { needsAttach = true; }
          }
        }
        if (needsAttach) autoAttach();
        if (needsTypeset) typeset();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    } catch (e) { /* no observer support */ }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Public API
  window.MA_FMT = { attach, autoAttach, toUnicode, toLatex, mathify, normalizeAnswer, answerFormatHint, ensureMathJax, typeset };
  window.MA_CHROME = { injectHeader, attachCalculatorButton, setTestMode, renderAuthSlot, NAV_ITEMS };
})();
