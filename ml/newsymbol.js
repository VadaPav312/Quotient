// How well does the browser learn a symbol it has never seen, from 5 drawings?
//   node ml/newsymbol.js DATA_DIR [part] [parts]
// Runs the network's own training step on 16 symbols kept out of training, each
// time starting from the original network, then tests 40 new drawings of that
// symbol by other people and 200 drawings of the symbols it already knew.
import fs from 'fs';
import { InkNet } from '../public/assets/js/inknet.js';
const [dir, part = 0, parts = 1] = process.argv.slice(2);
const J = (f) => JSON.parse(fs.readFileSync(f)), info = J('public/assets/model/inknet.json'), b = fs.readFileSync('public/assets/model/inknet.bin'), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const pics = (s) => { const u = Buffer.from(s, 'base64'); return Array.from({ length: u.length / 1024 }, (_, i) => Float32Array.from(u.subarray(i * 1024, (i + 1) * 1024), (v) => v / 255)); };
const nov = J(`${dir}/novel.json`), N = pics(nov.x), par = J(`${dir}/parity.json`), base = new InkNet(info, bin);
const old = pics(par.x).slice(0, 200).map((x) => base.features(x)), top = (net, f) => { const { z } = net.scores(f); return z.indexOf(Math.max(...z)); };
const was = old.filter((f, i) => top(base, f) === par.y[i]).length;
for (let k = +part; k < nov.names.length; k += +parts) {
  const net = new InkNet(info, bin), mine = N.slice(k * nov.each, (k + 1) * nov.each), t = performance.now();
  await net.learn(mine.slice(0, 5).map((ink) => ({ label: '★', ink })));
  const ms = performance.now() - t, star = net.classes.indexOf('★');
  console.log(JSON.stringify({ name: nov.names[k], got: mine.slice(5).filter((x) => top(net, net.features(x)) === star).length, of: mine.length - 5, before: was, after: old.filter((f, i) => top(net, f) === par.y[i]).length, ms: Math.round(ms) }));
}
