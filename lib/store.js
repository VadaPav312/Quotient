// Tiny key-value store for the shared flashcard decks.
//
// Production: Upstash Redis over its REST API (free tier). Set either
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or the names Vercel's
//   Upstash integration creates: KV_REST_API_URL + KV_REST_API_TOKEN.
// Local dev without those: a JSON file in ./data (not shared with anyone).
import fs from 'fs/promises';
import path from 'path';
import { HttpError } from './guard.js';

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export const storeMode = URL_ && TOKEN ? 'upstash' : (process.env.VERCEL ? 'none' : 'file');

async function redis(commands) {
  const res = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(data)) {
    console.error('Upstash error', res.status, data);
    throw new HttpError(502, 'Cloud storage is unavailable right now.');
  }
  return data.map((d) => {
    if (d.error) throw new HttpError(502, 'Cloud storage error.');
    return d.result;
  });
}

// ── File fallback (local development only) ─────────────────────────────
const FILE = path.join(process.cwd(), 'data', 'decks.json');
let fileCache = null;
async function fileDb() {
  if (fileCache) return fileCache;
  try { fileCache = JSON.parse(await fs.readFile(FILE, 'utf8')); } catch { fileCache = { kv: {}, recent: {} }; }
  return fileCache;
}
async function fileSave() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(fileCache));
}

function ensure() {
  if (storeMode === 'none') {
    throw new HttpError(503, 'Cloud storage is not configured: add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.');
  }
}

export async function get(key) {
  ensure();
  if (storeMode === 'upstash') {
    const [v] = await redis([['GET', key]]);
    return v ? JSON.parse(v) : null;
  }
  const db = await fileDb();
  return db.kv[key] ?? null;
}

export async function mget(keys) {
  ensure();
  if (!keys.length) return [];
  if (storeMode === 'upstash') {
    const [vals] = await redis([['MGET', ...keys]]);
    return vals.map((v) => (v ? JSON.parse(v) : null));
  }
  const db = await fileDb();
  return keys.map((k) => db.kv[k] ?? null);
}

// entries: [[key, value]], index: { add?: [member, score], remove?: member }
export async function put(entries, index = {}) {
  ensure();
  if (storeMode === 'upstash') {
    const cmds = entries.map(([k, v]) => ['SET', k, JSON.stringify(v)]);
    if (index.add) cmds.push(['ZADD', 'decks:recent', String(index.add[1]), index.add[0]]);
    if (index.remove) cmds.push(['ZREM', 'decks:recent', index.remove]);
    await redis(cmds);
    return;
  }
  const db = await fileDb();
  for (const [k, v] of entries) db.kv[k] = v;
  if (index.add) db.recent[index.add[0]] = index.add[1];
  if (index.remove) delete db.recent[index.remove];
  await fileSave();
}

export async function del(keys, removeFromIndex) {
  ensure();
  if (storeMode === 'upstash') {
    await redis([['DEL', ...keys], ['ZREM', 'decks:recent', removeFromIndex]]);
    return;
  }
  const db = await fileDb();
  for (const k of keys) delete db.kv[k];
  delete db.recent[removeFromIndex];
  await fileSave();
}

export async function recent(limit) {
  ensure();
  if (storeMode === 'upstash') {
    const [ids] = await redis([['ZRANGE', 'decks:recent', '0', String(limit - 1), 'REV']]);
    return ids || [];
  }
  const db = await fileDb();
  return Object.entries(db.recent).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
}

export async function incr(key) {
  if (storeMode === 'upstash') { await redis([['INCR', key]]); return; }
  if (storeMode === 'file') {
    const db = await fileDb();
    db.kv[key] = (db.kv[key] || 0) + 1;
    await fileSave();
  }
}
