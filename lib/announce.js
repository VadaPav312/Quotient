// Announcements board + daily homework calendar.
// Anyone can read. Only signed-in editors (see lib/auth.js) can change it.
import crypto from 'crypto';
import * as store from './store.js';
import { HttpError, str } from './guard.js';
import { currentEditor, login, logout, editorsConfigured } from './auth.js';

const KEY = 'announce:v1';
const COURSES = new Set(['', 'alg1', 'geo', 'alg2', 'precalc', 'calcab', 'calcbc', 'other']);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const newId = () => crypto.randomBytes(6).toString('base64url');

async function load() {
  const d = await store.get(KEY);
  return { posts: Array.isArray(d?.posts) ? d.posts : [], hw: d?.hw && typeof d.hw === 'object' ? d.hw : {} };
}
async function save(d) {
  // Keep the board small: newest 200 posts, homework from the last 400 days.
  d.posts = d.posts.slice(0, 200);
  const cutoff = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
  for (const day of Object.keys(d.hw)) if (day < cutoff || !d.hw[day].length) delete d.hw[day];
  await store.put([[KEY, d]]);
}

function postInput(b) {
  const title = str(b.title, 140, 'Title', { required: true }).trim();
  if (!title) throw new HttpError(400, 'Title is required.');
  return { title, body: str(b.body, 4000, 'Message').trim(), pinned: b.pinned === true };
}
function hwInput(b) {
  const date = String(b.date || '');
  if (!DATE.test(date) || Number.isNaN(Date.parse(date))) throw new HttpError(400, 'Pick a valid date.');
  const title = str(b.title, 140, 'Assignment', { required: true }).trim();
  if (!title) throw new HttpError(400, 'Assignment is required.');
  return { date, title, details: str(b.details, 1500, 'Details').trim(), course: COURSES.has(b.course) ? b.course : '' };
}

export async function announce(method, query, body, ctx) {
  const editor = currentEditor(ctx);

  if (method === 'GET') {
    const d = await load();
    const posts = [...d.posts].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));
    return { posts, hw: d.hw, editor, editorsConfigured: editorsConfigured(), storage: store.storeMode };
  }

  const action = body?.action;
  if (action === 'login') { ctx.limit('login'); return { editor: login(ctx, body.username, body.password) }; }
  if (action === 'logout') { logout(ctx); return { editor: null }; }

  if (!editor) throw new HttpError(401, 'Sign in as an editor to make changes.');
  const d = await load();
  const now = Date.now();

  if (action === 'post.create') {
    const p = { id: newId(), ...postInput(body), author: editor, createdAt: now, updatedAt: now };
    d.posts.unshift(p);
    await save(d);
    return { post: p };
  }
  if (action === 'post.update' || action === 'post.delete') {
    const i = d.posts.findIndex((p) => p.id === body.id);
    if (i < 0) throw new HttpError(404, 'That announcement no longer exists.');
    if (action === 'post.delete') d.posts.splice(i, 1);
    else d.posts[i] = { ...d.posts[i], ...postInput(body), updatedAt: now, editedBy: editor };
    await save(d);
    return { ok: true };
  }

  if (action === 'hw.create') {
    const { date, ...item } = hwInput(body);
    const list = (d.hw[date] ||= []);
    if (list.length >= 30) throw new HttpError(400, 'That day already has 30 assignments.');
    const it = { id: newId(), ...item, author: editor, updatedAt: now };
    list.push(it);
    await save(d);
    return { item: it, date };
  }
  if (action === 'hw.update' || action === 'hw.delete') {
    const from = String(body.from || body.date || '');
    const list = d.hw[from] || [];
    const i = list.findIndex((x) => x.id === body.id);
    if (i < 0) throw new HttpError(404, 'That assignment no longer exists.');
    if (action === 'hw.delete') list.splice(i, 1);
    else {
      const { date, ...item } = hwInput(body);
      const next = { ...list[i], ...item, updatedAt: now, editedBy: editor };
      if (date === from) list[i] = next; // same day: keep its place
      else { list.splice(i, 1); (d.hw[date] ||= []).push(next); }
    }
    await save(d);
    return { ok: true };
  }

  throw new HttpError(400, 'Unknown action.');
}
