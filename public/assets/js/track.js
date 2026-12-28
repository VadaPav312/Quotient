// Saves learning progress to the signed-in student's account. Events wait in
// local storage until the server confirms them, so a dropped connection or a
// closed tab loses nothing. Guests' progress stays in the browser.
import { me, NS } from './session.js';

const Q = `${NS}sync:queue`, SENDING = `${NS}sync:sending`;
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const on = !!me && me.role === 'student';

function push(e) {
  if (!on) return;
  const q = read(Q) || { events: [], secs: 0 };
  if (q.events.length < 3000) q.events.push(e);
  write(Q, q);
  if (q.events.length >= 20) flush().catch(() => {});
}
// One answered question. sure: they said they were certain.
export const trackAnswer = (topic, ok, sure = false) => push({ k: 'a', t: topic, ok, sure, at: Date.now() });
export const trackDone = (key) => push({ k: 'l', key });
export const trackReview = (topic, due, gap) => push({ k: 'r', t: topic, due, gap });
export const trackTest = (t) => push({ k: 't', ...t });

// Active time: seconds with the page visible and touched in the last 2 minutes.
let lastTouch = Date.now(), secs = 0;
if (on) {
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(ev, () => { lastTouch = Date.now(); }, { passive: true });
  setInterval(() => { if (!document.hidden && Date.now() - lastTouch < 120_000) secs += 5; }, 5000);
  setInterval(() => flush().catch(() => {}), 60_000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true).catch(() => {}); });
  setTimeout(() => flush().catch(() => {}), 3000); // anything left from last time
}

let busy = null;
export function flush(leaving = false) {
  if (!on) return Promise.resolve();
  if (busy) return leaving ? busy : busy.then(() => flush());
  // One tab at a time, so two open tabs can't overwrite each other's batch.
  const run = navigator.locks
    ? navigator.locks.request('quotient-sync', { ifAvailable: true }, (lock) => (lock ? send(leaving) : null))
    : send(leaving);
  busy = Promise.resolve(run).finally(() => { busy = null; });
  return busy;
}
async function send(leaving) {
  // Finish the last unconfirmed batch first, with its old id, so it can't
  // count twice if the server did get it.
  let batch = read(SENDING);
  if (!batch) {
    const q = read(Q) || { events: [], secs: 0 };
    if (!q.events.length && secs < 30 && !(leaving && secs >= 10)) return;
    batch = { batch: crypto.randomUUID(), day: today(), events: q.events.slice(0, 200), secs: Math.min(1800, secs) };
    secs = 0;
    write(SENDING, batch);
    write(Q, { events: q.events.slice(200), secs: 0 });
  }
  const res = await fetch('/api/progress', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(batch) });
  // 400 means the server will never take it; drop it rather than block the rest.
  if (res.ok || res.status === 400) write(SENDING, null);
  if (res.ok && (read(Q)?.events.length || 0) >= 20) return send(leaving);
}

// Brings finished work from other devices into this one.
export async function pull() {
  const res = await fetch('/api/progress');
  if (!res.ok) throw new Error('Could not load your saved progress.');
  const p = await res.json();
  const by = {};
  for (const k of Object.keys(p.done)) (by[k.split(/[.:]/)[0]] ||= []).push(k.includes(':cp:') ? k.slice(k.indexOf(':') + 1) : k);
  for (const [id, r] of Object.entries(p.reviews)) (by[id.split('.')[0]] ||= []).push([id, r]);
  for (const [course, items] of Object.entries(by)) {
    const mine = read(`${NS}learn:${course}`) || { done: {} };
    mine.review ||= {};
    for (const it of items) {
      if (typeof it === 'string') mine.done[it] = true;
      else if (!mine.review[it[0]] || it[1][0] > mine.review[it[0]].due) mine.review[it[0]] = { due: it[1][0], gap: it[1][1] };
    }
    write(`${NS}learn:${course}`, mine);
  }
  if (p.tests.length) write(`${NS}tests:history`, p.tests.slice(0, 30).map(({ marks, ...t }) => t));
  return p;
}
// Sends work that was done before the account existed.
export function pushLocal() {
  for (const k of Object.keys(localStorage)) {
    const m = k.startsWith(NS) && k.slice(NS.length).match(/^learn:(\w+)$/);
    if (!m || m[1] === 'course') continue;
    const p = read(k);
    for (const key of Object.keys(p?.done || {})) push({ k: 'l', key: key.startsWith('cp:') ? `${m[1]}:${key}` : key });
    for (const [t, r] of Object.entries(p?.review || {})) push({ k: 'r', t, due: r.due, gap: r.gap });
  }
}
// Pull at most every 10 minutes, so switching computers just works. Right after
// guest work was claimed, merge first and then send everything up.
const claimed = `${NS}sync:push`;
if (on && (read(claimed) || Date.now() - (read(`${NS}sync:pulled`) || 0) > 600_000)) {
  pull().then(() => {
    write(`${NS}sync:pulled`, Date.now());
    if (read(claimed)) { write(claimed, null); pushLocal(); flush().catch(() => {}); }
    dispatchEvent(new Event('progress-pulled'));
  }).catch(() => {});
}
