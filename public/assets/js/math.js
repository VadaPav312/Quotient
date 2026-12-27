// Math rendering (KaTeX). Answer checking lives in check.js, which the server
// uses too. KaTeX and math.js are loaded as globals from the CDN by each page.
import { esc } from './ui.js';
export * from './check.js';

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
    if (!trusted) x = x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\\\$/g, '&#36;');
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
