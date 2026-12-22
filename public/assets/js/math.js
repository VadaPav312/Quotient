// Math rendering (KaTeX) and answer checking (math.js).
// KaTeX and math.js are loaded as globals from the CDN by each page.
import { esc } from './ui.js';

const K = () => globalThis.katex;

export function tex(src, display = false) {
  if (!K()) return esc(src);
  try {
    return K().renderToString(String(src), { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
  } catch { return `<code>${esc(src)}</code>`; }
}

// Renders text with $inline$ and $$display$$ math. Untrusted text (from the
// AI, imports or other users' decks) is HTML-escaped first; generator output
// is trusted and may contain simple markup like <b>.
export function rich(text, { trusted = false } = {}) {
  const s = String(text ?? '');
  const out = [];
  let i = 0;
  const plain = (t) => {
    let x = trusted ? t : esc(t);
    if (!trusted) x = x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return x.replace(/\n/g, '<br>');
  };
  while (i < s.length) {
    const d = s.indexOf('$$', i);
    const sgl = findSingle(s, i);
    if (d !== -1 && (sgl === -1 || d <= sgl)) {
      const end = s.indexOf('$$', d + 2);
      if (end === -1) break;
      out.push(plain(s.slice(i, d)), tex(s.slice(d + 2, end), true));
      i = end + 2;
    } else if (sgl !== -1) {
      const end = findSingle(s, sgl + 1);
      if (end === -1) break;
      out.push(plain(s.slice(i, sgl)), tex(s.slice(sgl + 1, end)));
      i = end + 1;
    } else break;
  }
  out.push(plain(s.slice(i)));
  return out.join('');
}
function findSingle(s, from) {
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\') { i++; continue; }
    if (s[i] === '$' && s[i + 1] !== '$' && s[i - 1] !== '$') return i;
  }
  return -1;
}
export function renderInto(el, text, opts) { el.innerHTML = rich(text, opts); return el; }

// Strip LaTeX into something a human would type, for answer comparison.
export function texToPlain(t) {
  return String(t ?? '')
    .replace(/\$/g, '')
    .replace(/\\left|\\right|\\,|\\;|\\!|\\displaystyle/g, '')
    .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))')
    .replace(/\\sqrt\[(\d+)\]\{([^{}]*)\}/g, 'nthRoot($2,$1)')
    .replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi/g, 'pi')
    .replace(/\\infty/g, 'Infinity')
    .replace(/\\(sin|cos|tan|sec|csc|cot|ln|log|arcsin|arccos|arctan)/g, '$1')
    .replace(/\^\{([^{}]*)\}/g, '^($1)')
    .replace(/[{}]/g, '')
    .replace(/\\circ|°/g, '')
    .replace(/\\text\{?/g, '')
    .trim();
}

// ── Answer checking ──────────────────────────────────────────────────────
// Normalizes what students type: unicode symbols, "x =" prefixes, implicit
// multiplication, degrees, "sqrt3", etc.
export function normalize(input) {
  let s = String(input ?? '').trim();
  s = s.replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/')
    .replace(/π/g, 'pi').replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([0-9a-z.]+)/gi, 'sqrt($1)')
    .replace(/∞/g, 'Infinity').replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/°/g, '').replace(/\bdegrees?\b/gi, '')
    .replace(/\bsqrt\s*(\d+(\.\d+)?)/gi, 'sqrt($1)')
    .replace(/\bln\b/g, 'log')
    .replace(/\+\s*c\b/gi, '') // trailing +C on antiderivatives
    .replace(/\binfinity\b/gi, 'Infinity')
    .replace(/\$/g, '');
  if (/\\/.test(s)) s = texToPlain(s);
  // Drop a leading "y =", "x =", "f(x) =", "dy/dx =", "f'(x) =" etc.
  s = s.replace(/^\s*(?:[a-z](?:'+)?(?:\([a-z]\))?|dy\/dx|d\/dx\s*\[.*?\])\s*=\s*/i, '');
  return s.trim();
}

const M = () => globalThis.math;
function evalNum(s, scope = {}) {
  const v = M().evaluate(s, scope);
  if (typeof v === 'number') return v;
  if (v && typeof v.re === 'number') return Math.abs(v.im) < 1e-9 ? v.re : NaN; // complex
  if (v && typeof v.toNumber === 'function') return v.toNumber();
  return NaN;
}
const close = (a, b, tol = 1e-6) => Number.isFinite(a) && Number.isFinite(b)
  ? Math.abs(a - b) <= tol * Math.max(1, Math.abs(b))
  : a === b;

// Split on commas that are not inside parentheses: "sqrt(2), nthRoot(8,3)".
function splitTop(s) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}
function stripOuter(s) {
  s = s.trim();
  if (!/^[([].*[)\]]$/.test(s)) return s;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(' || s[i] === '[') depth++;
    if (s[i] === ')' || s[i] === ']') depth--;
    if (depth === 0 && i < s.length - 1) return s; // outer parens close early: not a wrapper
  }
  return s.slice(1, -1);
}
function splitList(s) {
  return splitTop(s.replace(/\bor\b|\band\b|;/gi, ',')).map((t) => t.trim()).filter(Boolean)
    .map((t) => t.replace(/^[a-z]\s*=\s*/i, ''));
}

// spec: { type: 'num'|'expr'|'set'|'tuple'|'text'|'complex', value, vars?, constant?, tol? }
export function check(input, spec) {
  const raw = String(input ?? '').trim();
  if (!raw) return false;
  const s = normalize(raw);
  try {
    switch (spec.type) {
      case 'num': {
        const target = typeof spec.value === 'number' ? spec.value : evalNum(normalize(String(spec.value)));
        // Accept rounded decimals: compare at the precision the student used.
        const v = evalNum(s);
        if (spec.atol != null) return Math.abs(v - target) <= spec.atol;
        if (spec.rtol != null) return Math.abs(v - target) <= spec.rtol * Math.abs(target);
        if (close(v, target, spec.tol ?? 1e-6)) return true;
        const dec = (s.match(/\.(\d+)$/) || [])[1];
        if (dec && /^-?\d*\.\d+$/.test(s)) return Math.abs(v - target) <= 0.5 * 10 ** -dec.length + 1e-9 && dec.length >= 2;
        return false;
      }
      case 'complex': {
        const a = M().complex(M().evaluate(s));
        const b = M().complex(M().evaluate(normalize(String(spec.value))));
        return close(a.re, b.re) && close(a.im, b.im);
      }
      case 'set': {
        const want = (Array.isArray(spec.value) ? spec.value : splitList(String(spec.value))).map((x) => typeof x === 'number' ? x : evalNum(normalize(String(x))));
        const got = splitList(s).map((x) => evalNum(x));
        if (got.length !== want.length) return false;
        const left = [...want];
        return got.every((g) => { const k = left.findIndex((w) => close(g, w)); if (k === -1) return false; left.splice(k, 1); return true; });
      }
      case 'tuple': {
        const want = Array.isArray(spec.value) ? spec.value : splitTop(stripOuter(String(spec.value))).map((x) => evalNum(normalize(x)));
        const got = splitTop(stripOuter(s)).map((x) => evalNum(x.trim()));
        return got.length === want.length && got.every((g, i) => close(g, want[i]));
      }
      case 'expr': {
        const vars = spec.vars || guessVars(String(spec.value));
        const target = normalize(String(spec.value));
        let diff0 = null;
        for (let k = 0; k < 7; k++) {
          const scope = {};
          vars.forEach((v, j) => { scope[v] = 0.37 + 0.61 * k + 0.23 * j + (k % 2 ? 0.11 : 0); });
          const a = evalNum(s, scope);
          const b = evalNum(target, scope);
          if (!Number.isFinite(b)) continue;
          if (!Number.isFinite(a)) return false;
          if (spec.constant) { // antiderivative: may differ by a constant
            const d = a - b;
            if (diff0 === null) diff0 = d; else if (!close(d, diff0, 1e-5)) return false;
          } else if (!close(a, b, 1e-6)) return false;
        }
        return true;
      }
      case 'text':
      default:
        return canon(raw) === canon(String(spec.value)) || (spec.alts || []).some((a) => canon(raw) === canon(a));
    }
  } catch {
    return false;
  }
}
const canon = (s) => String(s).toLowerCase().replace(/\$|\\text\{|\}|\s+|\\,/g, '').replace(/[−–]/g, '-');
function guessVars(expr) {
  const names = new Set((expr.match(/\b[a-z]\b/gi) || []).filter((v) => v !== 'e' && v !== 'i'));
  return names.size ? [...names] : ['x'];
}

// Converts AI-format problems ({type,value,...}) to the app's check spec.
export function specFromAi(p) {
  const map = { number: 'num', expression: 'expr', set: 'set', text: 'text', choice: 'choice' };
  const type = map[p.type] || 'text';
  if (type === 'set' && /^\s*\(.*\)\s*$/.test(p.value)) return { type: 'tuple', value: p.value };
  if (type === 'expr' && /∫|integral|antiderivative/i.test(p.question)) return { type, value: p.value, constant: true };
  return { type, value: p.value || p.answer };
}
