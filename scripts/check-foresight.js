// Checks that Foresight in the browser gives PyTorch's answers, and that the
// forecast built from an account's log behaves.
import fs from 'fs';
import assert from 'assert/strict';
import { Foresight, outlook, readLog, upcoming } from '../public/assets/js/foresight.js';
import { files, target } from './sync-offline.js';
const at = (f) => new URL(`../${f}`, import.meta.url), b = fs.readFileSync(at('public/assets/model/foresight.bin'));
const net = new Foresight(JSON.parse(fs.readFileSync(at('public/assets/model/foresight.json'))), b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
let n = 0, worst = 0;
for (const c of JSON.parse(fs.readFileSync(at('scripts/foresight-check.json')))) {
  const p = net.forecast(c.past.map(([ok, topic, unit, ago]) => ({ ok, topic, unit, ago })), c.ask.map(([topic, unit, ahead]) => ({ topic, unit, ahead })));
  c.torch.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - p[i])); n++; });
}
assert(worst < 0.003, `JavaScript differs from PyTorch by ${worst}`);
const DAY = 864e5, now = Date.now(), unitOf = (t) => (t === 'gone' ? null : t[0]), log = [];
for (let i = 0; i < 30; i++) for (const [t, ok] of [['a1', 1], ['b1', i % 5 === 0], ['gone', 1]]) log.unshift(`${t}|${ok ? 1 : 0}|${now - (30 - i) * DAY}`);
const o = outlook(net, log, unitOf, now), get = (id) => o.find((t) => t.id === id);
assert.equal(o.length, 2); assert.equal(o[0].id, 'b1'); assert(get('b1').later < get('a1').later - 0.15, JSON.stringify(o));
assert(o.every((t) => t.path.every((v) => v > 0 && v < 1))); assert.equal(outlook(net, log.slice(0, 6), unitOf, now), null);
assert.equal(readLog(log)[0].at, now - 30 * DAY); assert.deepEqual(readLog(undefined), []);
// A topic not tried yet looks harder when the related ones went badly.
const soon = upcoming(net, log, unitOf, (u) => (u === 'a' || u === 'b' ? `${u}9` : null), now);
assert.deepEqual(soon.map((x) => x.id), ['b9', 'a9']); assert(soon[0].later < soon[1].later - 0.1, JSON.stringify(soon)); assert.equal(soon[0].from.id, 'b1');
assert.deepEqual(upcoming(net, log.slice(0, 6), unitOf, () => 'x', now), []); assert.deepEqual(upcoming(net, log, unitOf, () => undefined, now), []);
const t = performance.now(); outlook(net, log, unitOf, now);
assert.deepEqual(JSON.parse(fs.readFileSync(target)), files(), 'offline.json is out of date: run node scripts/sync-offline.js');
console.log(`foresight: ${n} forecasts match PyTorch (largest gap ${worst.toFixed(4)}), ${Math.round(performance.now() - t)} ms each, and offline.json is current`);
