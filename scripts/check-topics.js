// Validates every topic generator: 300 draws per difficulty per topic.
//  - problem renders in KaTeX without errors
//  - 4 unique choices that include the answer
//  - the canonical typed answer passes the app's own checker
//  - no NaN/undefined/Infinity leaks into text
// Usage: npm test   (or: node scripts/check-topics.js alg1)
import katex from 'katex';
import * as mathjs from 'mathjs';

globalThis.katex = katex;
globalThis.math = mathjs;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: true });

const { TOPICS, generate, bank } = await import('../public/assets/js/topics/index.js');
const { check, texToPlain } = await import('../public/assets/js/math.js');

const only = process.argv[2];
const N = Number(process.argv[3] || 300);
let failures = 0, count = 0;
const summary = new Map();
const fail = (t, p, msg) => {
  failures++;
  const key = `${t.id} d${p?.d}: ${msg.replace(/\(.*$/, '').slice(0, 60)}`;
  summary.set(key, (summary.get(key) || 0) + 1);
  if (process.env.VERBOSE && failures <= 60) console.log(`✗ ${t.id} d${p?.d} seed ${p?.seed}: ${msg}\n   q: ${p?.q}\n   a: ${p?.a} | input: ${p?.input} | choices: ${JSON.stringify(p?.choices)}`);
};

function texErrors(str) {
  const errs = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let m;
  while ((m = re.exec(str))) {
    try { katex.renderToString(m[1] || m[2], { throwOnError: true, strict: 'ignore' }); } catch (e) { errs.push(e.message.slice(0, 120)); }
  }
  return errs;
}

for (const t of TOPICS) {
  if (only && !t.id.startsWith(only)) continue;
  if (!t.summary || texErrors(t.summary).length) fail(t, null, 'summary missing or bad TeX');
  bank(t);
  for (const d of [1, 2, 3]) {
    for (let s = 0; s < N; s++) {
      let p;
      try { p = generate(t, s, d); } catch (e) { fail(t, { d, seed: s }, 'threw ' + e.message); continue; }
      count++;
      const blob = [p.q, p.a, ...(p.choices || []), ...p.steps, p.hint].join(' ');
      if (/NaN|undefined|Infinity(?!\})|\[object/.test(blob.replace(/\\infty/g, '').replace(/\\text\{undefined\}/g, ''))) { fail(t, p, 'NaN/undefined in text'); continue; }
      const te = texErrors(blob);
      if (te.length) { fail(t, p, 'TeX: ' + te[0]); continue; }
      if (!Array.isArray(p.choices) || p.choices.length !== 4 || new Set(p.choices).size !== 4) { fail(t, p, 'choices not 4 unique'); continue; }
      if (!p.key) { fail(t, p, 'answer not among choices'); continue; }
      if (!p.steps.length) { fail(t, p, 'no steps'); continue; }
      if (p.ans.type !== 'choice') {
        if (!check(p.input, p.ans)) { fail(t, p, `checker rejects canonical input (${p.ans.type}: ${JSON.stringify(p.ans.value)})`); continue; }
        // a wrong choice must not pass the checker (catches loose specs)
        for (const wrong of p.choices.filter((c) => c !== p.key)) {
          const plain = texToPlain(wrong.replace(/\\text\{ or \}/g, ',').replace(/,\\ /g, ','));
          if (check(plain, p.ans)) { fail(t, p, `wrong choice is equivalent to the answer: ${wrong}`); break; }
        }
      }
    }
  }
}
for (const [k, v] of [...summary].sort((a, b) => b[1] - a[1])) console.log(`${String(v).padStart(5)}  ${k}`);
console.log(`\n${count} problems from ${TOPICS.filter((t) => !only || t.id.startsWith(only)).length} topics — ${failures ? failures + ' failures' : 'all passed'}`);
process.exit(failures ? 1 : 0);
