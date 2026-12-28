// Does learning from the cloud AI's answers make offline reading better for one person?
//   node ml/personal.js DATA_DIR
// For each person the network never saw: it reads half their drawings, the ones it
// gets wrong are corrected (as the AI's reading would) using the site's own code, and
// then it's tested on the other half.
import fs from 'fs';
import { InkNet } from '../public/assets/js/inknet.js';
import { study } from '../public/assets/js/offcheck.js';
const dir = process.argv[2], J = (f) => JSON.parse(fs.readFileSync(f)), info = J('public/assets/model/inknet.json'), b = fs.readFileSync('public/assets/model/inknet.bin'), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const total = { people: 0, drawings: 0, before: 0, after: 0, better: 0, worse: 0, undone: 0, taught: 0 };
for (const w of J(`${dir}/writers.json`)) {
  const u = Buffer.from(w.x, 'base64'), ink = w.y.map((_, i) => Float32Array.from(u.subarray(i * 1024, (i + 1) * 1024), (v) => v / 255)), net = new InkNet(info, bin); net.version = 0;
  const order = w.y.map((_, i) => i).sort((a, c) => Math.sin(a * 12.9898) - Math.sin(c * 12.9898)), half = order.length >> 1, use = order.slice(0, half), test = order.slice(half);
  const feats = test.map((i) => net.features(ink[i])), right = () => test.filter((i, k) => { const { z } = net.scores(feats[k]); return z.indexOf(Math.max(...z)) === w.y[i]; }).length;
  const was = right(); let wrong = [];
  for (const i of use) {
    const r = net.read(ink[i]);
    if (r.label !== net.classes[w.y[i]]) wrong.push({ label: net.classes[w.y[i]], ink: ink[i] });
    if (wrong.length === 6 || (i === use.at(-1) && wrong.length)) { total.taught += wrong.length; if (!(await study(net, wrong))) total.undone++; wrong = []; }
  }
  const now = right();
  total.people++; total.drawings += test.length; total.before += was; total.after += now; total.better += now > was; total.worse += now < was;
}
console.log(JSON.stringify({ ...total, before_pct: +((100 * total.before) / total.drawings).toFixed(1), after_pct: +((100 * total.after) / total.drawings).toFixed(1) }));
