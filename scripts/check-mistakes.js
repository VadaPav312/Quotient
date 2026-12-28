// Checks the mistake engine: known slips are named, correct work is left alone,
// and every question it writes has a right answer and mistakes it recognises.
import { create, all } from 'mathjs';
import assert from 'assert/strict';
globalThis.math = create(all, {});
const { diagnose, diagnoseWork, question, FAMILIES, toExpr } = await import('../public/assets/js/mistakes.js');
const { check } = await import('../public/assets/js/check.js');

let n = 0;
const is = (before, after, id) => { const d = diagnose(before, after); assert.equal(d?.id ?? null, id, `${before || '(alone)'}  →  ${after}`); n++; };
is('', '(x+3)^2 = x^2+9', 'square');
is('(x+3)^{2}', 'x^{2}+9', 'square');
is('', String.raw`\left(2x+5\right)^2 = 4x^2 + 25`, 'square');
is('', '(x-4)^2 = x^2-16', 'square');
is('', '(x-4)^2 = x^2+16', 'square');
is('', '(3+4)^2 = 25', 'square');
is('', '3(x+4) = 3x+4', 'distribute');
is('2(x+3)=16', '2x+3=16', 'distribute');
is('', '10-(x-3) = 10-x-3', 'negative');
is('', '-2(x-5) = -2x-10', 'negative');
is('', '10-2(x-3) = 10-2x-6', 'negative');
is('', String.raw`\frac{2x+6}{2} = x+6`, 'cancel');
is('', String.raw`\frac{x+3}{x} = 3`, 'cancel');
is('', String.raw`\frac{x+3}{x+5} = \frac{3}{5}`, 'cancel');
is('', String.raw`\sqrt{x^2+9} = x+3`, 'root');
is('', 'sqrt(9+16) = 7', 'root');
is('', String.raw`\frac{1}{2}+\frac{1}{3} = \frac{2}{5}`, 'fractions');
is('', String.raw`x^3 \cdot x^4 = x^{12}`, 'powers');
is('', '(x^3)^4 = x^7', 'powers');
is(String.raw`f(x)=\sin(3x)`, String.raw`f'(x)=\cos(3x)`, 'chain');
is('', String.raw`\frac{d}{dx}(2x+1)^5 = 5(2x+1)^4`, 'chain');
is('y = e^{4x}', String.raw`\frac{dy}{dx} = e^{4x}`, 'chain');
is('x+5=12', 'x=17', 'move');
is('3x=12', 'x=9', 'undo');
is('x+4=12', 'x=3', 'undo');
is('2x+6=10', '2x=10', 'oneside');
is('2x+6=10', 'x=7', 'balance');
is('', 'x^2+x = x^3', 'graph');
// Correct work and things it can't read
for (const [a, b] of [['', '(x+3)^2 = x^2+6x+9'], ['2x+6=10', '2x=4'], ['2x=4', 'x=2'], ['x^2=9', 'x=3'], ['f(x)=\\sin(3x)', "f'(x)=3\\cos(3x)"], ['', 'hello there'], ['', '\\int x dx = 3'], ['', ''], [null, null], ['3(x+4)', '3x+12'], ['', '((((']]) is(a, b, null);

const w = diagnoseWork('Solve $2(x+3)=16$', [{ work: '2(x+3)=16', status: 'ok' }, { work: '2x+3=16', status: 'error' }, { work: '2x=13', status: 'ok' }]);
assert.equal(w.line, 1); assert.equal(w.d.id, 'distribute');
assert.equal(diagnoseWork('', [{ work: '(x+3)^2', status: 'ok' }, { work: 'x^2+9', status: 'ok' }, { work: 'x^2+9=25', status: 'error' }]).line, 1, 'finds the slip above the marked line');
assert.equal(toExpr('2\\sin^2 x'), '2*(sin(x)^2)');

for (const id of Object.keys(FAMILIES)) for (let i = 0; i < 40; i++) {
  const q = question(id), spec = { type: q.type, value: q.answer };
  assert.ok(check(q.answer, spec), `${id}: its own answer`);
  assert.ok(q.bugs.length, `${id}: has mistakes`);
  assert.doesNotMatch(q.show, /NaN|undefined|Infinity/);
  for (const b of q.bugs) {
    assert.ok(!check(b.value, spec), `${id}: ${b.value} is wrong for ${q.q}`);
    assert.ok(check(b.value, { type: q.type, value: b.value }), `${id}: ${b.value} can be typed`);
    const d = diagnose(b.before, b.after);
    assert.equal(d?.id, b.id, `${id}: ${b.before} → ${b.after}`);
  }
  n++;
}
console.log(`${n} mistake checks passed`);
