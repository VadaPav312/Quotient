// Checks our JavaScript neural network against PyTorch's answers for the same
// weights, and that it can still learn a new symbol without losing old ones.
import fs from 'fs';
import assert from 'assert/strict';
import { InkNet, picture } from '../public/assets/js/inknet.js';
const at = (p) => new URL(p, import.meta.url), J = (p) => JSON.parse(fs.readFileSync(at(p))), b = fs.readFileSync(at('../public/assets/model/inknet.bin'));
const fresh = () => new InkNet(J('../public/assets/model/inknet.json'), b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const net = fresh(), want = J('inknet-check.json'), u = Buffer.from(want.x, 'base64'), pics = want.torch.map((_, i) => Float32Array.from(u.subarray(i * 1024, (i + 1) * 1024), (v) => v / 255));
const best = (n, x) => { const { z } = n.scores(n.features(x)); return [z.indexOf(Math.max(...z)), z]; };
let same = 0;
pics.forEach((x, i) => { const [k, z] = best(net, x); same += k === want.torch[i]; if (want.logits[i]) want.logits[i].forEach((v, j) => assert.ok(Math.abs(v - z[j]) < 0.25, `picture ${i}, output ${j}: ${v} and ${z[j]}`)); });
assert.ok(same >= pics.length - 1, `${same} of ${pics.length} match PyTorch`);
const star = (k) => picture([[[0, 40], [100 + k, 38], [20, 100], [50, k], [80 - k, 100], [0, 40]]]);
await net.learn([0, 3, 6, 9, 12].map((k) => ({ label: 'star', ink: star(k) })));
assert.equal(net.read(star(5)).label, 'star');
const kept = pics.filter((x, i) => best(net, x)[0] === want.torch[i]).length;
assert.ok(kept >= pics.length - 5, `still reads ${kept} of ${pics.length}`);
const copy = fresh(); copy.restore(JSON.parse(JSON.stringify(net.save()))); assert.equal(copy.read(star(5)).label, 'star', 'survives a reload');
console.log(`${pics.length} network checks passed`);
