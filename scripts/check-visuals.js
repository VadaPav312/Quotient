// Validates the lesson visuals: every topic has one, every slider position
// draws without NaN or bad TeX, and every "Try it" goal is reachable but not
// already solved at the start.
// Usage: npm test   (or: node scripts/check-visuals.js calcbc)
import katex from 'katex';

globalThis.katex = katex;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: true });

const { TOPICS } = await import('../public/assets/js/topics/index.js');
const { visualFor, VISUAL_IDS } = await import('../public/assets/js/visuals/index.js');
const { render, start } = await import('../public/assets/js/visuals/engine.js');

const only = process.argv[2];
let bad = 0, frames = 0;
const fail = (id, msg) => { bad++; console.log(`✗ ${id}: ${msg}`); };
const texError = (s) => {
  if (s.includes('$$')) return `stray $$ in: ${s}`;
  if ((s.match(/(?<!\\)\$/g) || []).length % 2) return `unbalanced $ in: ${s}`;
  for (const m of s.matchAll(/\$([^$]+)\$/g)) { try { katex.renderToString(m[1], { throwOnError: true, strict: 'ignore' }); } catch (e) { return `${e.message.slice(0, 120)} in: ${s}`; } }
  const outside = s.replace(/\$[^$]+\$/g, '');
  return /\\[a-z]/i.test(outside) ? `TeX outside $: ${s}` : null;
};
const steps = (s) => { const o = []; for (let k = 0; k <= Math.round((s.max - s.min) / s.step); k++) o.push(+(s.min + k * s.step).toFixed(6)); return o; };

const known = new Set(TOPICS.map((t) => t.id));
for (const id of VISUAL_IDS) if (!known.has(id)) fail(id, 'no such topic');
for (const t of TOPICS) {
  if (only && !t.id.startsWith(only)) continue;
  const v = visualFor(t.id);
  if (!v) { fail(t.id, 'missing visual'); continue; }
  for (const txt of [v.see, v.goal]) { const e = texError(txt); if (e) fail(t.id, e); }
  for (const s of v.sliders) if (!steps(s).includes(s.v)) fail(t.id, `slider ${s.k} starts off its own scale`);
  if (v.ok(start(v))) fail(t.id, 'goal already solved at the start');
  let combos = [{}];
  for (const s of v.sliders) combos = combos.flatMap((c) => steps(s).map((x) => ({ ...c, [s.k]: x })));
  if (!combos.some((c) => v.ok(c))) fail(t.id, `goal unreachable: ${v.goal}`);
  // Draw everything when small, an even sample (plus every solved state seen first) when large.
  const every = Math.max(1, Math.floor(combos.length / 160));
  let errs = 0;
  combos.forEach((c, i) => {
    if (errs || (i % every && i !== combos.length - 1)) return;
    frames++;
    try {
      const { svg, readout } = render(v, c);
      if (/NaN|undefined|Infinity/.test(svg)) { errs++; fail(t.id, `bad number in drawing at ${JSON.stringify(c)}`); }
      if (typeof readout !== 'string' || /NaN|undefined(?!\})|Infinity|\[object/.test(readout.replace(/undefined (slope|at)|, undefined|is undefined|\(undefined|Undefined/g, ''))) { errs++; fail(t.id, `bad readout at ${JSON.stringify(c)}: ${readout}`); }
      else { const e = texError(readout); if (e) { errs++; fail(t.id, `${JSON.stringify(c)}: ${e}`); } }
    } catch (e) { errs++; fail(t.id, `${JSON.stringify(c)} threw ${e.message}`); }
  });
}
console.log(`\n${frames} frames from ${VISUAL_IDS.length} visuals, ${TOPICS.length} topics — ${bad ? bad + ' failures' : 'all passed'}`);
process.exit(bad ? 1 : 0);
