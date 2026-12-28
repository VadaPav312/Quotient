// Handwriting for the demo, as strokes on a small grid (about 30 units tall).
export const GLYPH = {
  2: ['M2 8 q1 -8 9 -8 q8 0 8 8 q0 7 -17 17 h18'], x: ['M0 9 l13 16', 'M13 9 l-13 16'], '+': ['M8 8 v17', 'M0 16 h17'], '=': ['M0 12 h15', 'M0 20 h15'], '-': ['M0 16 h15'],
  1: ['M2 5 l5 -5 v25'], 0: ['M9 0 q-9 0 -9 12.5 q0 12.5 9 12.5 q9 0 9 -12.5 q0 -12.5 -9 -12.5'],
  3: ['M1 4 q3 -4 8 -4 q7 0 7 6 q0 5 -8 6 q9 0 9 7 q0 7 -9 7 q-6 0 -8 -4'], 5: ['M15 0 h-11 l-2 11 q4 -3 8 -2 q7 1 7 8 q0 8 -9 8 q-5 0 -8 -4'],
  6: ['M13 0 q-13 6 -13 17 q0 8 8 8 q7 0 7 -7 q0 -7 -7 -7 q-6 0 -8 6'], 8: ['M14 4 q-6 -6 -11 -1 q-4 5 5 9 q9 5 5 10 q-6 6 -11 0 q-3 -6 6 -10 q8 -4 6 -8'],
  9: ['M14 7 q-1 -7 -7 -7 q-7 0 -7 7 q0 6 7 6 q6 0 7 -6 v18'],
  4: ['M11 0 l-11 17 h17', 'M12 9 v16'], 7: ['M0 1 h15 l-9 24'],
  y: ['M0 9 q1 10 7 10 q5 0 7 -10', 'M14 9 q0 14 -2 19 q-3 5 -10 3'], s: ['M12 11 q-3 -3 -7 -2 q-6 2 -2 6 q8 3 8 6 q-1 5 -7 4 q-3 0 -5 -3'], i: ['M2 11 v14', 'M2 4 v1'], n: ['M0 10 v15', 'M0 15 q4 -6 8 -5 q4 1 4 6 v9'],
  '(': ['M7 -2 q-9 15 0 30'], ')': ['M0 -2 q9 15 0 30'], '★': ['M12 0 l7 25 l-19 -16 h24 l-19 16 z']
};
export const WIDTH = { 2: 20, x: 13, '+': 17, '=': 15, '-': 15, 1: 7, 0: 18, 3: 17, 4: 17, 7: 15, 5: 17, 6: 15, 8: 15, 9: 14, y: 14, s: 12, i: 4, n: 12, '(': 7, ')': 7, '★': 24 };
// "x^2" writes the 2 small and raised. Returns strokes of [x, y] points.
export function strokesOf(text, x, y, k) {
  const out = [];
  let up = false;
  for (const ch of text) {
    if (ch === ' ') { x += 10 * k; continue; }
    if (ch === '^') { up = true; continue; }
    const s = up ? k * 0.55 : k, oy = up ? y - 7 * k : y;
    for (const d of GLYPH[ch]) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
      const len = p.getTotalLength(), n = Math.max(6, Math.ceil(len / 1.6));
      out.push(Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength((len * i) / n); return [x + q.x * s, oy + q.y * s]; }));
    }
    x += (WIDTH[ch] + 9) * s; up = false;
  }
  return out;
}
