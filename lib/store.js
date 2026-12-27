// Database access. Every read and write goes through cmd(), which speaks Redis.
//
// Production: Upstash Redis over its REST API (free tier). Set either
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or the names Vercel's
//   Upstash integration creates: KV_REST_API_URL + KV_REST_API_TOKEN.
// Local dev without those (or with STORE=file): a small in-process copy of the
// same commands, saved to ./data/dev-store.json.
import fs from 'fs/promises';
import path from 'path';
import { HttpError } from './guard.js';

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export const storeMode = process.env.STORE === 'file' && !process.env.VERCEL ? 'file'
  : URL_ && TOKEN ? 'upstash' : (process.env.VERCEL ? 'none' : 'file');

// Runs commands in order and returns their results. atomic: all or nothing.
export async function cmd(commands, { atomic = false } = {}) {
  if (storeMode === 'none') {
    throw new HttpError(503, 'Cloud storage is not configured: add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.');
  }
  if (!commands.length) return [];
  const list = commands.map((c) => c.map((a) => String(a)));
  if (storeMode === 'file') return local(list);
  let res, data;
  try {
    res = await fetch(`${URL_}/${atomic ? 'multi-exec' : 'pipeline'}`, {
      method: 'POST',
      signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(list)
    });
    data = await res.json();
  } catch (e) {
    console.error('Upstash unreachable:', e.message);
    throw new HttpError(502, 'Cloud storage is unavailable right now.');
  }
  if (!res.ok || !Array.isArray(data)) {
    console.error('Upstash error', res.status, data?.error);
    throw new HttpError(502, 'Cloud storage is unavailable right now.');
  }
  return data.map((d) => {
    if (d.error) { console.error('Upstash command error', d.error); throw new HttpError(502, 'Cloud storage error.'); }
    return d.result;
  });
}
export const one = async (...command) => (await cmd([command]))[0];

// HGETALL comes back as a flat [field, value, ...] list.
export function asObject(r) {
  if (!Array.isArray(r)) return r || {};
  const o = {};
  for (let i = 0; i < r.length; i += 2) o[r[i]] = r[i + 1];
  return o;
}

// ── JSON helpers ────────────────────────────────────────────────────────
const parse = (v) => (v == null ? null : JSON.parse(v));
export const get = async (key) => parse(await one('GET', key));
export const mget = async (keys) => (keys.length ? (await one('MGET', ...keys)).map(parse) : []);

// entries: [[key, value]], index: { add?: [member, score], remove?: member }
export async function put(entries, index = {}) {
  const cmds = entries.map(([k, v]) => ['SET', k, JSON.stringify(v)]);
  if (index.add) cmds.push(['ZADD', 'decks:recent', index.add[1], index.add[0]]);
  if (index.remove) cmds.push(['ZREM', 'decks:recent', index.remove]);
  await cmd(cmds, { atomic: true });
}
export const del = (keys, removeFromIndex) => cmd([['DEL', ...keys], ['ZREM', 'decks:recent', removeFromIndex]]);
export const recent = async (limit) => (await one('ZRANGE', 'decks:recent', 0, limit - 1, 'REV')) || [];
export const incr = (key) => one('INCR', key);

// ── Local copy of the Redis commands the app uses (development and tests) ─
const FILE = process.env.STORE_FILE || path.join(process.cwd(), 'data', 'dev-store.json');
let db = null, saving = null;
async function local(commands) {
  if (!db) { try { db = JSON.parse(await fs.readFile(FILE, 'utf8')); } catch { db = { v: {}, exp: {} }; } }
  const out = commands.map(run);
  saving ||= setTimeout(async () => {
    saving = null;
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(db));
  }, 50);
  return out;
}
function run([name, key, ...a]) {
  const v = db.v;
  const live = (k) => { if (db.exp[k] && Date.now() > db.exp[k]) { delete v[k]; delete db.exp[k]; } return v[k]; };
  const cur = live(key);
  const make = (empty) => (cur === undefined ? (v[key] = empty) : cur);
  switch (name) {
    case 'GET': return cur ?? null;
    case 'MGET': return [key, ...a].map((k) => live(k) ?? null);
    case 'SET': {
      if (a.includes('NX') && cur !== undefined) return null;
      v[key] = a[0]; delete db.exp[key];
      const ex = a.indexOf('EX');
      if (ex > 0) db.exp[key] = Date.now() + Number(a[ex + 1]) * 1000;
      return 'OK';
    }
    case 'DEL': { let n = 0; for (const k of [key, ...a]) if (live(k) !== undefined) { delete v[k]; delete db.exp[k]; n++; } return n; }
    case 'INCR': return Number(v[key] = String(Number(cur || 0) + 1));
    case 'EXISTS': return [key, ...a].filter((k) => live(k) !== undefined).length;
    case 'PERSIST': delete db.exp[key]; return 1;
    case 'HGET': return cur?.[a[0]] ?? null;
    case 'HMGET': return a.map((f) => cur?.[f] ?? null);
    case 'EXPIRE': if (cur === undefined) return 0; db.exp[key] = Date.now() + Number(a[0]) * 1000; return 1;
    case 'HGETALL': return Object.entries(cur || {}).flat();
    case 'HLEN': return Object.keys(cur || {}).length;
    case 'HEXISTS': return cur && a[0] in cur ? 1 : 0;
    case 'HSET': { const h = make({}); for (let i = 0; i < a.length; i += 2) h[a[i]] = a[i + 1]; return a.length / 2; }
    case 'HSETNX': { const h = make({}); if (a[0] in h) return 0; h[a[0]] = a[1]; return 1; }
    case 'HINCRBY': { const h = make({}); return Number(h[a[0]] = String(Number(h[a[0]] || 0) + Number(a[1]))); }
    case 'HDEL': { let n = 0; if (cur) for (const f of a) if (f in cur) { delete cur[f]; n++; } return n; }
    case 'SADD': { const s = make([]); let n = 0; for (const m of a) if (!s.includes(m)) { s.push(m); n++; } return n; }
    case 'SREM': { if (!cur) return 0; const keep = cur.filter((m) => !a.includes(m)), n = cur.length - keep.length; v[key] = keep; return n; }
    case 'SMEMBERS': return [...(cur || [])];
    case 'SCARD': return (cur || []).length;
    case 'LPUSH': { const l = make([]); a.forEach((x) => l.unshift(x)); return l.length; }
    case 'LTRIM': if (cur) v[key] = cur.slice(Number(a[0]), Number(a[1]) + 1); return 'OK';
    case 'LRANGE': return (cur || []).slice(Number(a[0]), Number(a[1]) + 1);
    case 'ZADD': make({})[a[1]] = Number(a[0]); return 1;
    case 'ZREM': if (cur) delete cur[a[0]]; return 1;
    case 'ZRANGE': return Object.entries(cur || {}).sort((x, y) => y[1] - x[1]).slice(Number(a[0]), Number(a[1]) + 1).map(([m]) => m);
    default: throw new Error(`dev store: ${name} is not implemented`);
  }
}
