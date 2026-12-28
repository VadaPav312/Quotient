// Checks offline checking: right working passes, slips are caught on the right
// line, and anything unclear is left as "not sure" instead of called wrong.
import { create, all } from 'mathjs';
import assert from 'assert/strict';
globalThis.math = create(all, {});
const { checkLines, tokens } = await import('../public/assets/js/offcheck.js');
let n = 0;
const run = (problem, ...tex) => checkLines(problem, tex.map((t) => ({ tex: t, sure: 0.95, box: [0, 0, 1, 1] })));
const good = (p, ...t) => { const r = run(p, ...t); assert.equal(r.verdict, 'correct', JSON.stringify([p, t, r.steps])); n++; };
const bad = (line, answer, p, ...t) => { const r = run(p, ...t); assert.equal(r.steps.findIndex((s) => s.status === 'error'), line, JSON.stringify([p, t, r.steps])); if (answer) assert.equal(r.correctAnswer, answer); n++; };
const is = (v, p, ...t) => { const r = run(p, ...t); assert.equal(r.verdict, v, JSON.stringify([p, t, r.steps])); assert(r.steps.every((s) => s.status !== 'error')); n++; };

good('', '2x+6=10', '2x=4', 'x=2'); good('Solve $3x - 5 = 16$', '3x=21', 'x=7'); good('', 'x^{2}-5x+6=0', '(x-2)(x-3)=0', 'x=2, x=3');
good('', 'x^{2}=9', 'x=\\pm 3'); good('', '(x+3)^{2}', '=x^{2}+6x+9'); good('', '(x+3)^{2}=x^{2}+6x+9'); good('Expand $(x-4)(x+4)$', 'x^{2}-16');
good('', '\\frac{x}{3}=5', 'x=15'); good('', '\\frac{1}{2}+\\frac{1}{3}', '\\frac{5}{6}'); good('', '-2x<8', 'x>-4'); good('', '3x+1\\ge 10', '3x\\ge 9', 'x\\ge 3');
good('', '5y=20', 'y=4'); good('', '3(x+4)=27', 'x+4=9', 'x=5'); good('', 'f(x)=\\sin(3x)', "f'(x)=3\\cos(3x)"); good('', '9+16=25'); is('incomplete', '', '2x+2y=8', 'x+y=4');
bad(2, 'x = 2', '', '2x+6=10', '2x=4', 'x=4'); bad(1, 'x = 7', '', 'x+5=12', 'x=17'); bad(1, 'x^{2} + 6x + 9', '', '(x+3)^{2}', 'x^{2}+9'); bad(0, '', '', '(x+3)^{2}=x^{2}+9');
bad(1, 'x > -4', '', '-2x<8', 'x<-4'); bad(1, '', '', 'f(x)=\\sin(3x)', "f'(x)=\\cos(3x)"); bad(1, '\\frac{5}{6}', '', '\\frac{1}{2}+\\frac{1}{3}', '\\frac{2}{5}'); bad(0, '', '', '9+16=26');
bad(0, 'x = 7', 'Solve $3x - 5 = 16$', '3x=11', 'x=\\frac{11}{3}'); bad(1, 'x = 5', '', '3(x+4)=27', '3x+4=27');
is('incomplete', '', '2x+6=10', '2x=4'); is('incomplete', '', 'x^{2}=9', 'x=3'); is('incomplete', '', '2x+6=10', '\\int x', 'x=2'); is('unreadable', '', '\\int x'); is('incomplete', '', 'y=2x+1');
// Only the first slip is blamed; later lines that follow from it are fine.
assert.deepEqual(run('', '2x+6=10', '2x=16', 'x=8').steps.map((s) => s.status), ['ok', 'error', 'ok']); n++;
// A shaky reading is never called a mistake.
assert.deepEqual(checkLines('', [{ tex: 'x+5=12', sure: 0.9 }, { tex: 'x=17', sure: 0.3 }]).steps.map((s) => s.status), ['ok', 'warning']); n++;
assert.deepEqual(tokens('\\frac{x+1}{2} = \\sin(3x)^{2}'), ['x', '+', '1', '2', '=', 's', 'i', 'n', '(', '3', 'x', ')', '2']); n++;

// Made-up equations solved step by step: right working always passes, one changed number never does.
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
for (let i = 0; i < 400; i++) {
  const a = int(2, 9), x = int(-9, 9), b = int(1, 12), c = a * x + b, w = [`${a}x+${b}=${c}`, `${a}x=${c - b}`, `x=${x}`]; good('', ...w);
  const k = int(1, 2), wrong = [...w]; wrong[k] = k === 1 ? `${a}x=${c - b + int(1, 5)}` : `x=${x + int(1, 5)}`; bad(k, `x = ${x}`, '', ...wrong);
}
console.log(`offline checker: ${n} checks passed`);
