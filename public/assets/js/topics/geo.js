import { P, mc, mcNum, fr, frp, num, paren, radical, radTex, radp, reduce, gcd, sgn, lin } from './kit.js';

const T = (id, title, summary, gen) => ({ id: `geo.${id}`, title, summary, gen });
const piTex = (k) => (k === 1 ? '\\pi' : `${num(k)}\\pi`);
const piIn = (k) => `${num(k)}pi`;
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29], [9, 40, 41]];

export default {
  id: 'geo', name: 'Geometry', short: 'Geo', color: 'var(--c-geo)',
  blurb: 'Coordinates, angles, right triangles, similarity, area, circles and volume.',
  units: [
    { title: 'Coordinate Geometry', topics: [
      T('distance', 'Distance Formula',
        'The distance between $(x_1,y_1)$ and $(x_2,y_2)$ is $d = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$. It is the Pythagorean theorem on the coordinate plane.',
        (r, d) => {
          let dx, dy;
          if (d === 1) { const [a, b] = r.pick(TRIPLES.slice(0, 5)); [dx, dy] = r.bool() ? [a, b] : [b, a]; dx *= r.sign(); dy *= r.sign(); }
          else { dx = r.nz(-7, 7); dy = r.nz(-7, 7); }
          const x1 = r.i(-6, 6), y1 = r.i(-6, 6), x2 = x1 + dx, y2 = y1 + dy, S = dx * dx + dy * dy;
          const [k, m] = radical(S);
          const t = radTex(k, m);
          if (d === 3) {
            // missing coordinate given distance
            const [a, b, c] = r.pick(TRIPLES.slice(0, 4));
            const X1 = r.i(-5, 5), Y1 = r.i(-5, 5), X2 = X1 + a, Y2 = Y1 + b;
            return P({ d, q: `The distance from $(${X1}, ${Y1})$ to $(${X2}, y)$ is $${c}$, and $y > ${Y1}$. Find $y$.`, a: `${Y2}`, ans: { type: 'num', value: Y2 },
              choices: mcNum(r, Y2, [Y1 - b, Y1 + c, Y2 + a]),
              hint: 'Plug into the distance formula and solve for the unknown.',
              steps: [`$${c}^2 = (${X2} - ${paren(X1)})^2 + (y - ${paren(Y1)})^2$.`, `$${c * c} = ${a * a} + (y - ${paren(Y1)})^2$, so $(y - ${paren(Y1)})^2 = ${b * b}$.`, `$y - ${paren(Y1)} = ${b}$ (positive since $y > ${Y1}$), so $y = ${Y2}$.`] });
          }
          return P({ d, q: `Find the distance between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.${m > 1 ? ' Give an exact answer.' : ''}`, a: t, ans: { type: 'num', value: Math.sqrt(S) }, input: radp(k, m),
            choices: mc(r, t, [String(Math.abs(dx) + Math.abs(dy)), radTex(...radical(Math.abs(dx * dx - dy * dy) || 2)), radTex(...radical(S + 2 * Math.abs(dx * dy)))], (j) => radTex(...radical(S + j))),
            hint: 'Square the change in x and the change in y, add, then take the square root.',
            steps: [`$\\Delta x = ${dx}$, $\\Delta y = ${dy}$.`, `$d = \\sqrt{${paren(dx)}^2 + ${paren(dy)}^2} = \\sqrt{${S}}$.`, ...(m > 1 && k > 1 ? [`Simplify: $\\sqrt{${S}} = ${t}$.`] : m === 1 ? [`$\\sqrt{${S}} = ${k}$.`] : [])] });
        }),
      T('midpoint', 'Midpoint Formula',
        'The midpoint of $(x_1,y_1)$ and $(x_2,y_2)$ is $\\left(\\dfrac{x_1+x_2}{2}, \\dfrac{y_1+y_2}{2}\\right)$: average the coordinates.',
        (r, d) => {
          if (d === 3) {
            const mx = r.i(-6, 6), my = r.i(-6, 6), x1 = r.i(-8, 8), y1 = r.i(-8, 8), x2 = 2 * mx - x1, y2 = 2 * my - y1;
            return P({ d, q: `$M(${mx}, ${my})$ is the midpoint of $\\overline{AB}$ with $A(${x1}, ${y1})$. Find $B$.`, a: `(${x2}, ${y2})`, ans: { type: 'tuple', value: [x2, y2] },
              choices: mc(r, `(${x2}, ${y2})`, [`(${(mx + x1) / 2}, ${(my + y1) / 2})`, `(${mx - x1}, ${my - y1})`, `(${x1 - 2 * mx}, ${y1 - 2 * my})`], (k) => `(${x2 + k}, ${y2})`),
              hint: 'The midpoint is the average, so 2·M − A = B.',
              steps: [`$\\dfrac{${x1} + x}{2} = ${mx} \\Rightarrow x = 2(${mx}) - ${paren(x1)} = ${x2}$.`, `$\\dfrac{${y1} + y}{2} = ${my} \\Rightarrow y = 2(${my}) - ${paren(y1)} = ${y2}$.`, `$B = (${x2}, ${y2})$.`] });
          }
          const x1 = r.i(-9, 9), y1 = r.i(-9, 9);
          let x2 = r.i(-9, 9), y2 = r.i(-9, 9);
          if (d === 1) { if ((x1 + x2) % 2) x2++; if ((y1 + y2) % 2) y2++; }
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          const show = (v) => (Number.isInteger(v) ? String(v) : num(v));
          const ansTex = `(${show(mx)}, ${show(my)})`;
          return P({ d, q: `Find the midpoint of $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`, a: ansTex, ans: { type: 'tuple', value: [mx, my] },
            choices: mc(r, ansTex, [`(${show((x2 - x1) / 2)}, ${show((y2 - y1) / 2)})`, `(${x1 + x2}, ${y1 + y2})`, `(${show(my)}, ${show(mx)})`], (k) => `(${show(mx + k)}, ${show(my)})`),
            hint: 'Add the x-coordinates and divide by 2; do the same for y.',
            steps: [`$x = \\dfrac{${x1} + ${paren(x2)}}{2} = ${show(mx)}$.`, `$y = \\dfrac{${y1} + ${paren(y2)}}{2} = ${show(my)}$.`] });
        }),
      T('transform', 'Transformations',
        'Translation $(x,y)\\to(x+a, y+b)$. Reflect over the $x$-axis: $(x,-y)$; $y$-axis: $(-x,y)$; line $y=x$: $(y,x)$. Rotate $90°$ counterclockwise about the origin: $(-y,x)$; $180°$: $(-x,-y)$; $270°$: $(y,-x)$.',
        (r, d) => {
          const x = r.nz(-8, 8), y = r.nz(-8, 8);
          const moves = {
            refx: ['reflected over the $x$-axis', (p) => [p[0], -p[1]], '$(x, y) \\to (x, -y)$'],
            refy: ['reflected over the $y$-axis', (p) => [-p[0], p[1]], '$(x, y) \\to (-x, y)$'],
            refyx: ['reflected over the line $y = x$', (p) => [p[1], p[0]], '$(x, y) \\to (y, x)$'],
            r90: ['rotated $90°$ counterclockwise about the origin', (p) => [-p[1], p[0]], '$(x, y) \\to (-y, x)$'],
            r180: ['rotated $180°$ about the origin', (p) => [-p[0], -p[1]], '$(x, y) \\to (-x, -y)$'],
            r270: ['rotated $270°$ counterclockwise about the origin', (p) => [p[1], -p[0]], '$(x, y) \\to (y, -x)$']
          };
          let desc, res, steps;
          if (d === 1) {
            const a = r.nz(-6, 6), b = r.nz(-6, 6);
            desc = `translated by $(x, y) \\to (x ${a < 0 ? '-' : '+'} ${Math.abs(a)}, y ${b < 0 ? '-' : '+'} ${Math.abs(b)})$`;
            res = [x + a, y + b];
            steps = [`Add $${a}$ to $x$: $${x} + ${paren(a)} = ${res[0]}$.`, `Add $${b}$ to $y$: $${y} + ${paren(b)} = ${res[1]}$.`];
          } else if (d === 2) {
            const k = r.pick(Object.keys(moves)); const [t, f, rule] = moves[k];
            desc = t; res = f([x, y]); steps = [`Rule: ${rule}.`, `$(${x}, ${y}) \\to (${res[0]}, ${res[1]})$.`];
          } else {
            const k1 = r.pick(['refx', 'refy', 'refyx']), k2 = r.pick(['r90', 'r180', 'r270']), a = r.nz(-5, 5);
            const mid = moves[k1][1]([x, y]);
            res = moves[k2][1]([mid[0] + a, mid[1]]);
            desc = `${moves[k1][0]}, then translated ${Math.abs(a)} unit${Math.abs(a) > 1 ? 's' : ''} ${a > 0 ? 'right' : 'left'}, then ${moves[k2][0]}`;
            steps = [`${moves[k1][2]}: $(${mid[0]}, ${mid[1]})$.`, `Translate: $(${mid[0] + a}, ${mid[1]})$.`, `${moves[k2][2]}: $(${res[0]}, ${res[1]})$.`];
          }
          const t = `(${res[0]}, ${res[1]})`;
          return P({ d, q: `The point $(${x}, ${y})$ is ${desc}. Find the image.`, a: t, ans: { type: 'tuple', value: res },
            choices: mc(r, t, [`(${-res[0]}, ${res[1]})`, `(${res[1]}, ${res[0]})`, `(${res[0]}, ${-res[1]})`, `(${-res[0]}, ${-res[1]})`], (k) => `(${res[0] + k}, ${res[1]})`),
            hint: 'Apply the coordinate rule for each move in order.', steps });
        })
    ] },
    { title: 'Angles & Lines', topics: [
      T('angle-pairs', 'Angle Pairs',
        '<b>Complementary</b> angles add to $90°$; <b>supplementary</b> add to $180°$; <b>vertical</b> angles (opposite at an intersection) are equal; a <b>linear pair</b> is supplementary.',
        (r, d) => {
          const kinds = [['complementary', 90], ['supplementary', 180]];
          if (d === 1) {
            const [name, total] = r.pick(kinds), a = r.i(10, total - 10), v = total - a;
            return P({ d, q: `Two angles are ${name}. One measures $${a}°$. Find the other.`, a: `${v}°`, ans: { type: 'num', value: v }, input: String(v),
              choices: mc(r, `${v}°`, [`${(total === 90 ? 180 : 90) - a}°`, `${a}°`, `${v + 10}°`].filter((s) => !s.startsWith('-')), (k) => `${v + 5 * k}°`),
              hint: `${name[0].toUpperCase() + name.slice(1)} angles add to $${total}°$.`, steps: [`$${total}° - ${a}° = ${v}°$.`] });
          }
          if (d === 2) {
            const x = r.i(4, 20), a = r.i(2, 5), b = r.i(-10, 20), c = r.i(1, 4);
            const vertical = r.bool();
            if (vertical) {
              let e; let cc = c; if (cc === a) cc = a + 1; e = a * x + b - cc * x;
              const ang = a * x + b;
              return P({ d, q: `Two vertical angles measure $(${lin(a, b)})°$ and $(${lin(cc, e)})°$. Find $x$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
                choices: mcNum(r, x, [x + 2, Math.round((180 - b - e) / (a + cc)), ang]), hint: 'Vertical angles are equal.',
                steps: [`Set them equal: $${lin(a, b)} = ${lin(cc, e)}$.`, `$${a - cc}x = ${e - b}$, so $x = ${x}$.`, `(Each angle is $${ang}°$.)`] });
            }
            const total = 180; const e = total - (a + c) * x - b;
            if (a * x + b <= 0 || c * x + e <= 0) return null;
            return P({ d, q: `Two angles form a linear pair. They measure $(${lin(a, b)})°$ and $(${lin(c, e)})°$. Find $x$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [Math.round((90 - b - e) / (a + c)), x + 3, (b + e) / (a + c)].filter(Number.isInteger)), hint: 'A linear pair adds to 180°.',
              steps: [`$${lin(a, b)} + ${lin(c, e)} = 180$.`, `$${a + c}x${sgn(b + e)} = 180$, so $${a + c}x = ${180 - b - e}$.`, `$x = ${x}$.`] });
          }
          const [name, total] = r.pick(kinds), k = r.i(2, 4), off = r.i(-10, 20);
          // angle = k*other + off, sum = total
          const other = (total - off) / (k + 1);
          if (!Number.isInteger(other) || other <= 0) return null;
          const big = k * other + off;
          return P({ d, q: `Two angles are ${name}. One angle is ${off === 0 ? '' : `${Math.abs(off)}° ${off > 0 ? 'more' : 'less'} than `}${k} times the other. Find the smaller angle.`,
            a: `${Math.min(other, big)}°`, ans: { type: 'num', value: Math.min(other, big) }, input: String(Math.min(other, big)),
            choices: mc(r, `${Math.min(other, big)}°`, [`${Math.max(other, big)}°`, `${Math.round(total / (k + 1))}°`, `${Math.min(other, big) + 5}°`], (j) => `${Math.min(other, big) + 3 * j}°`),
            hint: 'Let x be the other angle and write an equation for the sum.',
            steps: [`Let the other angle be $x$. Then $x + (${k}x${sgn(off)}) = ${total}$.`, `$${k + 1}x = ${total - off}$, so $x = ${other}$.`, `The angles are $${other}°$ and $${big}°$; the smaller is $${Math.min(other, big)}°$.`] });
        }),
      T('parallel', 'Parallel Lines & Transversals',
        'When a transversal crosses parallel lines: <b>corresponding</b>, <b>alternate interior</b> and <b>alternate exterior</b> angles are equal; <b>same-side interior</b> angles are supplementary.',
        (r, d) => {
          const equalKinds = ['corresponding', 'alternate interior', 'alternate exterior'];
          if (d === 1) {
            const a = r.i(35, 145), kind = r.pick([...equalKinds, 'same-side interior']);
            const v = kind === 'same-side interior' ? 180 - a : a;
            return P({ d, q: `Two parallel lines are cut by a transversal. One angle is $${a}°$. Find the measure of its ${kind} angle.`, a: `${v}°`, ans: { type: 'num', value: v }, input: String(v),
              choices: mc(r, `${v}°`, [`${180 - v}°`, `${90 - (a % 90)}°`, `${v + 10}°`], (k) => `${v - 5 * k}°`),
              hint: kind === 'same-side interior' ? 'Same-side interior angles add to 180°.' : `${kind[0].toUpperCase() + kind.slice(1)} angles are congruent.`,
              steps: [kind === 'same-side interior' ? `Same-side interior angles are supplementary: $180° - ${a}° = ${v}°$.` : `${kind[0].toUpperCase() + kind.slice(1)} angles are equal, so it is $${a}°$.`] });
          }
          const x = r.i(5, 25), a = r.i(2, 6), b = r.i(-15, 25);
          const supp = d === 3 || r.bool(0.4);
          let c = r.i(1, 5); if (c === a && !supp) c = a + 1;
          const e = supp ? 180 - (a + c) * x - b : a * x + b - c * x;
          if (a * x + b <= 0 || c * x + e <= 0 || a * x + b >= 180) return null;
          const kind = supp ? 'same-side interior' : r.pick(equalKinds);
          return P({ d, q: `Parallel lines are cut by a transversal. A pair of ${kind} angles measure $(${lin(a, b)})°$ and $(${lin(c, e)})°$. Find $x$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
            choices: mcNum(r, x, supp ? [(b - e) / (c - a) || x + 2, x + 5, a * x + b] : [Math.round((180 - b - e) / (a + c)), x + 4, a * x + b]),
            hint: supp ? 'These angles are supplementary.' : 'These angles are congruent: set them equal.',
            steps: supp
              ? [`Same-side interior angles add to $180°$: $${lin(a, b)} + ${lin(c, e)} = 180$.`, `$${a + c}x${sgn(b + e)} = 180$, so $x = ${x}$.`]
              : [`${kind[0].toUpperCase() + kind.slice(1)} angles are equal: $${lin(a, b)} = ${lin(c, e)}$.`, `$${a - c}x = ${e - b}$, so $x = ${x}$.`] });
        }),
      T('triangle-angles', 'Triangle Angle Sum',
        'The angles of a triangle add to $180°$. An <b>exterior angle</b> equals the sum of the two remote interior angles.',
        (r, d) => {
          if (d === 1) {
            const a = r.i(25, 90), b = r.i(20, 150 - a), c = 180 - a - b;
            return P({ d, q: `A triangle has angles $${a}°$ and $${b}°$. Find the third angle.`, a: `${c}°`, ans: { type: 'num', value: c }, input: String(c),
              choices: mc(r, `${c}°`, [`${360 - a - b}°`, `${Math.abs(a - b)}°`, `${c + 10}°`], (k) => `${c + 4 * k}°`), hint: 'Subtract both from 180°.',
              steps: [`$180° - ${a}° - ${b}° = ${c}°$.`] });
          }
          const x = r.i(5, 20);
          if (d === 2) {
            const a = r.i(1, 4), b = r.i(0, 20), c = r.i(1, 4), e = r.i(-10, 20);
            const third = 180 - (a * x + b) - (c * x + e);
            if (third <= 5 || c * x + e <= 0) return null;
            return P({ d, q: `A triangle has angles $(${lin(a, b)})°$, $(${lin(c, e)})°$ and $${third}°$. Find $x$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
              choices: mcNum(r, x, [Math.round((180 - b - e) / (a + c)), x + 3, Math.round((360 - b - e - third) / (a + c))]), hint: 'Add all three angles and set the sum to 180.',
              steps: [`$${lin(a, b)} + ${lin(c, e)} + ${third} = 180$.`, `$${a + c}x + ${b + e + third} = 180$.`, `$${a + c}x = ${180 - b - e - third}$, so $x = ${x}$.`] });
          }
          const a = r.i(1, 3), b = r.i(5, 25), c = r.i(1, 3), e = r.i(5, 25), f = r.i(1, 4) + a + c;
          const ext = (a + c) * x + b + e, g = ext - f * x;
          if (f === a + c) return null;
          // exterior (f x + g) = (a x + b) + (c x + e)
          return P({ d, q: `An exterior angle of a triangle measures $(${lin(f, g)})°$. The two remote interior angles measure $(${lin(a, b)})°$ and $(${lin(c, e)})°$. Find $x$.`, a: `x = ${x}`, ans: { type: 'num', value: x },
            choices: mcNum(r, x, [x + 2, Math.round((180 - b - e - g) / (a + c + f)), Math.round(ext / f)]), hint: 'Exterior angle = sum of the two remote interior angles.',
            steps: [`$${lin(f, g)} = (${lin(a, b)}) + (${lin(c, e)})$.`, `$${lin(f, g)} = ${lin(a + c, b + e)}$.`, `$${f - a - c}x = ${b + e - g}$, so $x = ${x}$.`] });
        })
    ] },
    { title: 'Right Triangles', topics: [
      T('pythagorean', 'Pythagorean Theorem',
        'In a right triangle with legs $a$, $b$ and hypotenuse $c$ (opposite the right angle): $a^2 + b^2 = c^2$.',
        (r, d) => {
          if (d === 1) {
            const [a, b, c] = r.pick(TRIPLES);
            return P({ d, q: `A right triangle has legs $${a}$ and $${b}$. Find the hypotenuse.`, a: `${c}`, ans: { type: 'num', value: c },
              choices: mcNum(r, c, [a + b, Math.abs(b - a) + c - 1, Math.round(Math.sqrt(b * b - a * a)) || c + 2]), hint: 'c² = a² + b²',
              steps: [`$c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`, `$c = \\sqrt{${c * c}} = ${c}$.`] });
          }
          if (d === 2) {
            const [a, b, c] = r.pick(TRIPLES);
            return P({ d, q: `A right triangle has hypotenuse $${c}$ and one leg $${a}$. Find the other leg.`, a: `${b}`, ans: { type: 'num', value: b },
              choices: mcNum(r, b, [Math.round(Math.sqrt(a * a + c * c)), c - a, b + 1]), hint: 'Subtract: b² = c² − a².',
              steps: [`$b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`, `$b = ${b}$.`] });
          }
          const a = r.i(2, 12), b = r.i(2, 12), hyp = r.bool();
          let S = hyp ? a * a + b * b : (Math.max(a, b) + 1) ** 2 - Math.min(a, b) ** 2;
          const leg = Math.min(a, b), H = Math.max(a, b) + 1;
          const [k, m] = radical(S);
          if (m === 1) return null;
          const t = radTex(k, m);
          return P({ d, q: hyp ? `A right triangle has legs $${a}$ and $${b}$. Find the exact length of the hypotenuse.` : `A right triangle has hypotenuse $${H}$ and a leg of $${leg}$. Find the exact length of the other leg.`,
            a: t, ans: { type: 'num', value: Math.sqrt(S) }, input: radp(k, m),
            choices: mc(r, t, [radTex(...radical(hyp ? Math.abs(a * a - b * b) || 3 : H * H + leg * leg)), String(hyp ? a + b : H - leg), radTex(...radical(S + 1))], (j) => radTex(...radical(S + j + 1))),
            hint: 'Use a² + b² = c², then simplify the square root.',
            steps: hyp
              ? [`$c^2 = ${a * a} + ${b * b} = ${S}$.`, `$c = \\sqrt{${S}}${k > 1 ? ` = ${t}` : ''}$.`]
              : [`$b^2 = ${H}^2 - ${leg}^2 = ${H * H} - ${leg * leg} = ${S}$.`, `$b = \\sqrt{${S}}${k > 1 ? ` = ${t}` : ''}$.`] });
        }),
      T('special-right', 'Special Right Triangles',
        '<b>45-45-90</b>: legs $x$, hypotenuse $x\\sqrt2$. <b>30-60-90</b>: short leg $x$ (opposite $30°$), long leg $x\\sqrt3$, hypotenuse $2x$.',
        (r, d) => {
          const x = r.i(2, 12);
          const opts = [
            () => ({ q: `In a 45-45-90 triangle, each leg is $${x}$. Find the hypotenuse.`, t: radTex(x, 2), v: x * Math.SQRT2, inp: `${x}*sqrt(2)`, w: [radTex(x, 3), String(2 * x), radTex(2 * x, 2)], s: [`Hypotenuse $= \\text{leg} \\cdot \\sqrt2 = ${x}\\sqrt{2}$.`] }),
            () => ({ q: `In a 30-60-90 triangle, the short leg is $${x}$. Find the hypotenuse.`, t: String(2 * x), v: 2 * x, inp: String(2 * x), w: [radTex(x, 3), radTex(x, 2), String(3 * x)], s: [`Hypotenuse $= 2 \\cdot \\text{short leg} = ${2 * x}$.`] }),
            () => ({ q: `In a 30-60-90 triangle, the short leg is $${x}$. Find the long leg.`, t: radTex(x, 3), v: x * Math.sqrt(3), inp: `${x}*sqrt(3)`, w: [String(2 * x), radTex(x, 2), radTex(2 * x, 3)], s: [`Long leg $= \\text{short leg} \\cdot \\sqrt3 = ${x}\\sqrt{3}$.`] }),
            () => ({ q: `In a 30-60-90 triangle, the hypotenuse is $${2 * x}$. Find the long leg.`, t: radTex(x, 3), v: x * Math.sqrt(3), inp: `${x}*sqrt(3)`, w: [String(x), radTex(2 * x, 3), radTex(x, 2)], s: [`Short leg $= ${2 * x} \\div 2 = ${x}$.`, `Long leg $= ${x}\\sqrt{3}$.`] })
          ];
          const hard = [
            () => ({ q: `In a 45-45-90 triangle, the hypotenuse is $${x}$. Find the length of a leg.`, t: x % 2 === 0 ? radTex(x / 2, 2) : `\\frac{${x}\\sqrt{2}}{2}`, v: x / Math.SQRT2, inp: `${x}/sqrt(2)`, w: [radTex(x, 2), String(x / 2 % 1 ? `\\frac{${x}}{2}` : x / 2), `\\frac{${x}\\sqrt{3}}{2}`], s: [`Leg $= \\dfrac{\\text{hyp}}{\\sqrt2} = \\dfrac{${x}}{\\sqrt2}$.`, `Rationalize: $\\dfrac{${x}\\sqrt2}{2}${x % 2 === 0 ? ` = ${radTex(x / 2, 2)}` : ''}$.`] }),
            () => ({ q: `In a 30-60-90 triangle, the long leg is $${3 * x}$. Find the short leg.`, t: radTex(x, 3), v: x * Math.sqrt(3), inp: `${x}*sqrt(3)`, w: [String(x), radTex(3 * x, 3), radTex(2 * x, 3)], s: [`Short leg $= \\dfrac{\\text{long leg}}{\\sqrt3} = \\dfrac{${3 * x}}{\\sqrt3}$.`, `Rationalize: $\\dfrac{${3 * x}\\sqrt3}{3} = ${x}\\sqrt{3}$.`] })
          ];
          const o = (d === 3 ? r.pick(hard) : d === 1 ? r.pick(opts.slice(0, 2)) : r.pick(opts))();
          return P({ d, q: o.q, a: o.t, ans: { type: 'num', value: o.v }, input: o.inp, choices: mc(r, o.t, o.w, (k) => radTex(x + k, 2)), hint: 'Use the side ratios 1 : 1 : √2 and 1 : √3 : 2.', steps: o.s });
        }),
      T('trig-ratios', 'Right Triangle Trig',
        '<b>SOH CAH TOA</b>: $\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}}$, $\\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}}$, $\\tan\\theta = \\frac{\\text{opp}}{\\text{adj}}$. Use inverse trig ($\\sin^{-1}$, etc.) to find an angle. Calculator in degree mode.',
        (r, d) => {
          if (d === 1) {
            const [a, b, c] = r.pick(TRIPLES);
            const fn = r.pick(['sin', 'cos', 'tan']);
            const [n, dd] = fn === 'sin' ? [a, c] : fn === 'cos' ? [b, c] : [a, b];
            const t = fr(n, dd);
            return P({ d, q: `A right triangle has legs $${a}$ (opposite $\\theta$) and $${b}$ (adjacent to $\\theta$), and hypotenuse $${c}$. Find $\\${fn}\\theta$.`, a: t, ans: { type: 'num', value: n / dd }, input: frp(n, dd),
              choices: mc(r, t, [fr(a, c), fr(b, c), fr(a, b), fr(b, a)]), hint: 'SOH CAH TOA.',
              steps: [`$\\${fn}\\theta = \\dfrac{\\text{${fn === 'sin' ? 'opp' : fn === 'cos' ? 'adj' : 'opp'}}}{\\text{${fn === 'tan' ? 'adj' : 'hyp'}}} = \\dfrac{${n}}{${dd}}${fr(n, dd) !== `\\frac{${n}}{${dd}}` ? ` = ${t}` : ''}$.`] });
          }
          if (d === 2) {
            const ang = r.i(15, 75), side = r.i(5, 30), fn = r.pick(['sin', 'cos', 'tan']);
            const rad = (ang * Math.PI) / 180;
            const known = fn === 'tan' ? 'adjacent leg' : 'hypotenuse';
            const want = fn === 'cos' ? 'adjacent leg' : 'opposite leg';
            const v = Math.round(side * Math[fn](rad) * 10) / 10;
            return P({ d, q: `In a right triangle, one acute angle is $${ang}°$ and the ${known} is $${side}$. Find the ${want}, to the nearest tenth.`, a: num(v, 1), ans: { type: 'num', value: v, atol: 0.051 }, input: num(v, 1),
              choices: mcNum(r, v, [Math.round(side / Math[fn](rad) * 10) / 10, Math.round(side * Math[fn === 'sin' ? 'cos' : 'sin'](rad) * 10) / 10, Math.round((v + 1.7) * 10) / 10], (x) => num(x, 1)),
              hint: `Which ratio connects the ${want} and the ${known}?`,
              steps: [`$\\${fn}(${ang}°) = \\dfrac{\\text{${want.split(' ')[0]}}}{\\text{${known.split(' ')[0]}}}$.`, `$\\text{${want.split(' ')[0]}} = ${side}\\${fn}(${ang}°) \\approx ${num(v, 1)}$.`] });
          }
          const a = r.i(3, 20), b = r.i(3, 20), fn = r.pick(['tan', 'sin']);
          const hyp = Math.max(a, b) + r.i(1, 8);
          const ratio = fn === 'tan' ? a / b : Math.min(a, b) / hyp;
          const deg = Math.round((fn === 'tan' ? Math.atan(ratio) : Math.asin(ratio)) * 1800 / Math.PI) / 10;
          return P({ d, q: fn === 'tan' ? `A right triangle has legs $${a}$ (opposite $\\theta$) and $${b}$ (adjacent). Find $\\theta$ to the nearest tenth of a degree.` : `A right triangle has hypotenuse $${hyp}$ and the side opposite $\\theta$ is $${Math.min(a, b)}$. Find $\\theta$ to the nearest tenth of a degree.`,
            a: `${num(deg, 1)}°`, ans: { type: 'num', value: deg, atol: 0.051 }, input: num(deg, 1),
            choices: mc(r, `${num(deg, 1)}°`, [`${num(Math.round((90 - deg) * 10) / 10, 1)}°`, `${num(Math.round(ratio * 573) / 10, 1)}°`, `${num(Math.round((deg + 6.3) * 10) / 10, 1)}°`], (k) => `${num(deg + k * 2.1, 1)}°`),
            hint: 'Use an inverse trig function.',
            steps: [`$\\${fn}\\theta = ${fn === 'tan' ? `\\dfrac{${a}}{${b}}` : `\\dfrac{${Math.min(a, b)}}{${hyp}}`}$.`, `$\\theta = \\${fn}^{-1}\\left(${fn === 'tan' ? `\\dfrac{${a}}{${b}}` : `\\dfrac{${Math.min(a, b)}}{${hyp}}`}\\right) \\approx ${num(deg, 1)}°$.`] });
        })
    ] },
    { title: 'Polygons & Similarity', topics: [
      T('polygons', 'Polygon Angles',
        'Interior angles of an $n$-gon add to $(n-2)\\cdot180°$. Each interior angle of a regular $n$-gon is $\\frac{(n-2)180°}{n}$. Exterior angles always add to $360°$.',
        (r, d) => {
          const names = { 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 12: 'dodecagon', 15: '15-gon', 18: '18-gon', 20: '20-gon' };
          const n = r.pick(Object.keys(names).map(Number)), S = (n - 2) * 180;
          if (d === 1) return P({ d, q: `Find the sum of the interior angles of a ${names[n]}.`, a: `${S}°`, ans: { type: 'num', value: S }, input: String(S),
            choices: mc(r, `${S}°`, [`${n * 180}°`, `${(n - 1) * 180}°`, `360°`], (k) => `${S + 180 * k}°`), hint: '(n − 2) · 180°',
            steps: [`A ${names[n]} has $n = ${n}$ sides.`, `$(${n} - 2) \\cdot 180° = ${S}°$.`] });
          if (d === 2) { const e = S / n; return P({ d, q: `Find the measure of each interior angle of a regular ${names[n]}.`, a: `${num(e)}°`, ans: { type: 'num', value: e }, input: num(e),
            choices: mc(r, `${num(e)}°`, [`${num(360 / n)}°`, `${S}°`, `${num(180 - e / 2)}°`], (k) => `${num(e + 4 * k)}°`), hint: 'Find the total, then divide by the number of angles.',
            steps: [`Sum: $(${n} - 2) \\cdot 180° = ${S}°$.`, `Each: $${S}° \\div ${n} = ${num(e)}°$.`] }); }
          const ext = 360 / n;
          return P({ d, q: `Each exterior angle of a regular polygon measures $${num(ext)}°$. How many sides does it have?`, a: `${n}`, ans: { type: 'num', value: n },
            choices: mcNum(r, n, [Math.round(180 / ext), n + 2, Math.round(360 / (180 - ext))]), hint: 'Exterior angles add to 360°.',
            steps: [`$n = \\dfrac{360°}{${num(ext)}°} = ${n}$.`] });
        }),
      T('similar', 'Similar Triangles',
        'Similar figures have equal angles and <b>proportional</b> sides. Set up a proportion with corresponding sides and cross-multiply. Areas scale by $k^2$.',
        (r, d) => {
          const k = r.pick([2, 3, 4, 1.5, 2.5]), a = r.i(2, 9) * 2, b = r.i(2, 9) * 2;
          if (d === 1) {
            const A = a * k;
            return P({ d, q: `$\\triangle ABC \\sim \\triangle DEF$. $AB = ${a}$, $DE = ${num(A)}$, and $BC = ${b}$. Find $EF$.`, a: num(b * k), ans: { type: 'num', value: b * k },
              choices: mcNum(r, b * k, [b / k, b + (A - a), a * k + 1]), hint: 'Find the scale factor DE/AB.',
              steps: [`Scale factor $= \\dfrac{DE}{AB} = \\dfrac{${num(A)}}{${a}} = ${num(k)}$.`, `$EF = ${num(k)} \\cdot ${b} = ${num(b * k)}$.`] });
          }
          if (d === 2) {
            const x = r.i(2, 9), m = r.i(2, 4), sm = r.i(2, 6), big = sm * m, other = r.i(2, 8);
            // sm/big = other/(x*m)... keep: sm/big = x/(x*m)
            const X = other * m;
            return P({ d, q: `Two similar triangles have corresponding sides $${sm}$ and $${big}$. A side of the smaller triangle is $${other}$; find the corresponding side $x$ of the larger.`, a: `${X}`, ans: { type: 'num', value: X },
              choices: mcNum(r, X, [other + (big - sm), Math.round(other * sm / big * 10) / 10, X + m]), hint: `Set up $\\frac{${sm}}{${big}} = \\frac{${other}}{x}$.`,
              steps: [`$\\dfrac{${sm}}{${big}} = \\dfrac{${other}}{x}$.`, `Cross-multiply: $${sm}x = ${big * other}$.`, `$x = ${X}$.`] });
          }
          const s1 = r.i(2, 6), s2 = s1 * r.i(2, 3), A1 = r.i(3, 15) * 2, A2 = A1 * (s2 / s1) ** 2;
          return P({ d, q: `Two similar polygons have corresponding sides $${s1}$ and $${s2}$. The smaller has area $${A1}$. Find the area of the larger.`, a: `${A2}`, ans: { type: 'num', value: A2 },
            choices: mcNum(r, A2, [A1 * s2 / s1, A1 + (s2 - s1), A1 * (s2 / s1) ** 3]), hint: 'Area scales by the square of the scale factor.',
            steps: [`Scale factor $k = \\dfrac{${s2}}{${s1}} = ${s2 / s1}$.`, `Areas scale by $k^2 = ${(s2 / s1) ** 2}$.`, `$${A1} \\cdot ${(s2 / s1) ** 2} = ${A2}$.`] });
        }),
      T('area', 'Area of Polygons',
        'Triangle $\\frac12bh$. Parallelogram $bh$. Trapezoid $\\frac12(b_1+b_2)h$. Height is always <b>perpendicular</b> to the base.',
        (r, d) => {
          if (d === 1) {
            const b = r.i(3, 20), hh = r.i(2, 16) * 2 / 2, tri = r.bool();
            const A = tri ? (b * hh) / 2 : b * hh;
            return P({ d, q: `Find the area of a ${tri ? 'triangle' : 'parallelogram'} with base $${b}$ and height $${hh}$.`, a: num(A), ans: { type: 'num', value: A },
              choices: mcNum(r, A, [tri ? b * hh : b * hh / 2, 2 * (b + hh), b + hh]), hint: tri ? 'A = ½bh' : 'A = bh',
              steps: [tri ? `$A = \\tfrac12(${b})(${hh}) = ${num(A)}$.` : `$A = (${b})(${hh}) = ${A}$.`] });
          }
          if (d === 2) {
            const b1 = r.i(3, 15), b2 = b1 + r.i(2, 10), hh = r.i(2, 12), A = ((b1 + b2) * hh) / 2;
            return P({ d, q: `Find the area of a trapezoid with bases $${b1}$ and $${b2}$ and height $${hh}$.`, a: num(A), ans: { type: 'num', value: A },
              choices: mcNum(r, A, [(b1 + b2) * hh, b1 * b2 * hh / 2, (b2 - b1) * hh / 2]), hint: 'Average the bases, times the height.',
              steps: [`$A = \\tfrac12(${b1} + ${b2})(${hh})$.`, `$= \\tfrac12(${b1 + b2})(${hh}) = ${num(A)}$.`] });
          }
          const [a, b, c] = r.pick(TRIPLES.slice(0, 6)), A = (a * b) / 2;
          return P({ d, q: `A right triangle has hypotenuse $${c}$ and one leg $${a}$. Find its area.`, a: num(A), ans: { type: 'num', value: A },
            choices: mcNum(r, A, [(a * c) / 2, a * b, (c * b) / 2]), hint: 'Find the missing leg first; the legs are base and height.',
            steps: [`Other leg: $\\sqrt{${c}^2 - ${a}^2} = ${b}$.`, `$A = \\tfrac12(${a})(${b}) = ${num(A)}$.`] });
        })
    ] },
    { title: 'Circles & Solids', topics: [
      T('circles', 'Circumference & Area',
        'Circumference $C = 2\\pi r = \\pi d$. Area $A = \\pi r^2$. Watch whether you are given the radius or the diameter.',
        (r, d) => {
          const rad = r.i(2, 15);
          if (d === 1) {
            const area = r.bool();
            const k = area ? rad * rad : 2 * rad;
            return P({ d, q: `Find the ${area ? 'area' : 'circumference'} of a circle with radius $${rad}$. Leave your answer in terms of $\\pi$.`, a: piTex(k), ans: { type: 'num', value: k * Math.PI }, input: piIn(k),
              choices: mc(r, piTex(k), [piTex(area ? 2 * rad : rad * rad), piTex(area ? 4 * rad * rad : rad), piTex(k + 2)], (j) => piTex(k + j * 3)), hint: area ? 'A = πr²' : 'C = 2πr',
              steps: [area ? `$A = \\pi(${rad})^2 = ${piTex(k)}$.` : `$C = 2\\pi(${rad}) = ${piTex(k)}$.`] });
          }
          if (d === 2) {
            const D = 2 * rad;
            return P({ d, q: `A circle has diameter $${D}$. Find its area in terms of $\\pi$.`, a: piTex(rad * rad), ans: { type: 'num', value: rad * rad * Math.PI }, input: piIn(rad * rad),
              choices: mc(r, piTex(rad * rad), [piTex(D * D), piTex(D), piTex(2 * rad * rad)], (j) => piTex(rad * rad + j)), hint: 'Halve the diameter to get the radius.',
              steps: [`$r = ${D} \\div 2 = ${rad}$.`, `$A = \\pi(${rad})^2 = ${piTex(rad * rad)}$.`] });
          }
          const C = 2 * rad;
          return P({ d, q: `A circle has circumference $${piTex(C)}$. Find its area in terms of $\\pi$.`, a: piTex(rad * rad), ans: { type: 'num', value: rad * rad * Math.PI }, input: piIn(rad * rad),
            choices: mc(r, piTex(rad * rad), [piTex(C * C), piTex(C * C / 4 * 4 / 2), piTex(4 * rad * rad)], (j) => piTex(rad * rad + j)), hint: 'Use C = 2πr to find r first.',
            steps: [`$2\\pi r = ${piTex(C)}$, so $r = ${rad}$.`, `$A = \\pi(${rad})^2 = ${piTex(rad * rad)}$.`] });
        }),
      T('arcs', 'Arc Length & Sector Area',
        'A central angle $\\theta$ (degrees) takes the fraction $\\frac{\\theta}{360}$ of the circle. Arc length $= \\frac{\\theta}{360}\\cdot 2\\pi r$; sector area $= \\frac{\\theta}{360}\\cdot \\pi r^2$. In radians: $s = r\\theta$, $A = \\tfrac12 r^2\\theta$.',
        (r, d) => {
          const ang = r.pick([30, 45, 60, 72, 90, 120, 135, 150, 180, 240, 270, 300]), rad = r.pick([3, 4, 6, 8, 9, 10, 12, 15, 18]);
          const sector = d >= 2 && r.bool(d === 3 ? 0.8 : 0.5);
          const k = sector ? (ang / 360) * rad * rad : (ang / 360) * 2 * rad;
          const [n, dd] = reduce(sector ? ang * rad * rad : ang * 2 * rad, 360);
          const t = dd === 1 ? piTex(n) : `\\frac{${n === 1 ? '' : n}\\pi}{${dd}}`;
          const tw = (x) => { const [a, b] = reduce(Math.round(x * 360), 360); return b === 1 ? piTex(a) : `\\frac{${a === 1 ? '' : a}\\pi}{${b}}`; };
          return P({ d, q: `A circle has radius $${rad}$. Find the ${sector ? 'area of the sector' : 'length of the arc'} with central angle $${ang}°$, in terms of $\\pi$.`, a: t, ans: { type: 'num', value: k * Math.PI }, input: `${n}pi/${dd}`,
            choices: mc(r, t, [tw(sector ? (ang / 360) * 2 * rad : (ang / 360) * rad * rad), tw(sector ? (ang / 180) * rad * rad : (ang / 180) * 2 * rad), tw(k * 2 + 1)], (j) => tw(k + j)),
            hint: `What fraction of the full circle is $${ang}°$?`,
            steps: [`Fraction of the circle: $\\dfrac{${ang}}{360} = ${fr(ang, 360)}$.`, sector ? `Full area: $\\pi(${rad})^2 = ${piTex(rad * rad)}$.` : `Full circumference: $2\\pi(${rad}) = ${piTex(2 * rad)}$.`, `$${fr(ang, 360)} \\cdot ${piTex(sector ? rad * rad : 2 * rad)} = ${t}$.`] });
        }),
      T('volume', 'Volume of Solids',
        'Prism and cylinder: $V = Bh$ (cylinder $\\pi r^2h$). Pyramid and cone: $V = \\tfrac13Bh$ (cone $\\tfrac13\\pi r^2h$). Sphere: $V = \\tfrac43\\pi r^3$.',
        (r, d) => {
          const rad = r.i(2, 9), hh = r.i(2, 12) * 3;
          const kinds = d === 1 ? ['prism', 'cylinder'] : d === 2 ? ['cone', 'pyramid'] : ['sphere', 'cone-d'];
          const kind = r.pick(kinds);
          if (kind === 'prism' || kind === 'pyramid') {
            const l = r.i(2, 12), w = r.i(2, 12), V = kind === 'prism' ? l * w * hh : (l * w * hh) / 3;
            return P({ d, q: `Find the volume of a rectangular ${kind} with base $${l} \\times ${w}$ and height $${hh}$.`, a: num(V), ans: { type: 'num', value: V },
              choices: mcNum(r, V, [kind === 'prism' ? V / 3 : V * 3, 2 * (l * w + l * hh + w * hh), l * w + hh]), hint: kind === 'prism' ? 'V = Bh' : 'V = ⅓Bh',
              steps: [`$B = ${l} \\cdot ${w} = ${l * w}$.`, kind === 'prism' ? `$V = ${l * w} \\cdot ${hh} = ${V}$.` : `$V = \\tfrac13 \\cdot ${l * w} \\cdot ${hh} = ${num(V)}$.`] });
          }
          let k, q, steps;
          if (kind === 'cylinder') { k = rad * rad * hh; q = `a cylinder with radius $${rad}$ and height $${hh}$`; steps = [`$V = \\pi r^2 h = \\pi(${rad})^2(${hh}) = ${piTex(k)}$.`]; }
          else if (kind === 'cone') { k = (rad * rad * hh) / 3; q = `a cone with radius $${rad}$ and height $${hh}$`; steps = [`$V = \\tfrac13\\pi r^2 h = \\tfrac13\\pi(${rad})^2(${hh}) = ${piTex(k)}$.`]; }
          else if (kind === 'cone-d') { k = (rad * rad * hh) / 3; q = `a cone with diameter $${2 * rad}$ and height $${hh}$`; steps = [`$r = ${rad}$.`, `$V = \\tfrac13\\pi(${rad})^2(${hh}) = ${piTex(k)}$.`]; }
          else { const R = r.pick([3, 6, 9, 12]); k = (4 * R ** 3) / 3; q = `a sphere with radius $${R}$`; steps = [`$V = \\tfrac43\\pi r^3 = \\tfrac43\\pi(${R})^3 = \\tfrac43\\pi(${R ** 3}) = ${piTex(k)}$.`]; }
          return P({ d, q: `Find the volume of ${q}, in terms of $\\pi$.`, a: piTex(k), ans: { type: 'num', value: k * Math.PI }, input: piIn(k),
            choices: mc(r, piTex(k), [piTex(k * 3), piTex(kind === 'cylinder' ? k / 3 : k * 2), piTex(k / 2 + 1)], (j) => piTex(k + j * 6)),
            hint: 'Find the base area, then use the right formula.', steps });
        })
    ] }
  ]
};
