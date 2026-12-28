// See why it's wrong: type a line of maths, get the mistake as a moving picture.
import { initPage, $, h, esc, icon, animate, reduced } from '../ui.js';
import { tex } from '../math.js';
import { diagnose, toExpr, texOf } from '../mistakes.js';
import { whyCard } from '../why.js';

const q = new URLSearchParams(location.search), only = q.has('only'); // ?only shows just the picture, for the iPhone app
if (only) document.documentElement.classList.add('why-only');
initPage('why', { footer: !only });
const TRY = [['', '(x+3)^2 = x^2+9'], ['', '3(x+4) = 3x+4'], ['', '10-(x-3) = 10-x-3'], ['', '(2x+6)/2 = x+6'], ['', 'sqrt(x^2+9) = x+3'], ['', '1/2+1/3 = 2/5'], ['', 'x^3*x^4 = x^12'], ['x+5=12', 'x=17'], ['f(x)=sin(3x)', "f'(x)=cos(3x)"]];
const pretty = (s) => String(s).split('=').map((p) => { const m = p.trim().match(/^f('?)\(x\)$/); if (m) return `f${m[1]}(x)`; try { return texOf(toExpr(p)); } catch { return null; } });
const show = (s) => { const p = pretty(s); return p.includes(null) ? esc(s) : tex(p.join(' = ')); };
$('#view').innerHTML = `<div class="why-page"><section><h1 class="display">See <em>why</em> it's wrong</h1><p class="lede">Type a line of your work. If there's a mistake in it, you'll see what that mistake looks like, and you can move it.</p>
  <form class="why-form"><input class="input input-mono" id="before" placeholder="Line before (optional): x + 5 = 12" aria-label="The line before" autocomplete="off" spellcheck="false"><div class="row"><input class="input input-mono" id="after" placeholder="(x+3)^2 = x^2+9" aria-label="Your line" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn btn-primary btn-lg">Show me</button></div></form>
  <h2 style="font-size:16px;margin-top:28px">Mistakes almost everyone makes</h2><ul class="why-list">${TRY.map(([b, a], i) => `<li><button data-i="${i}">${b ? `${show(b)} <span class="faint">then</span> ` : ''}${show(a)}</button></li>`).join('')}</ul>
  <p class="tip" style="margin-top:20px">Working by hand? The <a class="link" href="/whiteboard">Whiteboard</a> finds these in your handwriting.</p></section><div id="out" aria-live="polite"></div></div>`;
function run(before, after) {
  const d = diagnose(before, after), card = d && whyCard(d), out = $('#out');
  out.replaceChildren(card || h(`<div class="card empty"><h3>${after ? 'No mistake found' : 'Type a line to start'}</h3><p>${after ? "Either that's right, or it's written in a way we can't read. Try a line with an equals sign, like 3(x+4) = 3x+4." : ''}</p></div>`));
  if (card && !reduced) animate(card, { opacity: [0, 1], y: [16, 0], duration: 500, ease: 'outExpo' });
}
const pick = (i) => { const [b, a] = TRY[i]; $('#before').value = b; $('#after').value = a; document.querySelectorAll('.why-list button').forEach((x, k) => x.classList.toggle('on', k === i)); run(b, a); };
$('.why-form').addEventListener('submit', (e) => { e.preventDefault(); document.querySelectorAll('.why-list button').forEach((x) => x.classList.remove('on')); run($('#before').value.trim(), $('#after').value.trim()); });
$('.why-list').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
if (q.get('after')) { $('#before').value = q.get('before') || ''; $('#after').value = q.get('after'); run(q.get('before'), q.get('after')); } else pick(0);
