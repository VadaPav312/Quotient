// The AI and flashcard-deck handlers. Each takes the ctx from lib/http.js.
import crypto from 'crypto';
import { HttpError, str, siteLimit } from './guard.js';
import { cerebras, gemini, parseJson } from './llm.js';
import * as P from './prompts.js';
import * as store from './store.js';

// Setup problems (missing key, no credit) are for the site's owner to read in
// the logs. Visitors to the live site get a plain message.
async function withAi(ctx, run) {
  // A teacher can pause AI help while a student has a quiz or test open.
  if (ctx.user && await store.one('EXISTS', `testing:${ctx.user.uid}`)) throw new HttpError(403, 'AI help is paused while you have a quiz or test open.');
  await siteLimit();
  try { return await run(); } catch (e) {
    if (process.env.VERCEL && [402, 503].includes(e.status)) { console.error('AI unavailable:', e.message); throw new HttpError(503, 'The AI helper is not available right now. Everything else still works.'); }
    throw e;
  }
}
export const ai = (ctx) => withAi(ctx, () => aiTask(ctx.body));
export const vision = (ctx) => withAi(ctx, () => visionTask(ctx.body));

// ── /api/ai (text, Cerebras) ────────────────────────────────────────────
async function aiTask(body) {
  const task = body?.task;
  if (task === 'practice') {
    const message = str(body.message, 4000, 'Message', { required: true });
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const msgs = [];
    for (const h of history) {
      if (!h || (h.role !== 'user' && h.role !== 'assistant')) continue;
      msgs.push({ role: h.role, content: str(h.content, 3000, 'History') });
    }
    const ctx = str(body.context, 4000, 'Context');
    const content = ctx ? `${message}\n\n[Problems currently on screen, for reference:]\n${ctx}` : message;
    msgs.push({ role: 'user', content });
    const out = parseJson(await cerebras({ system: P.PRACTICE_SYSTEM, messages: msgs, json: true, temperature: 0.5 }));
    return { reply: String(out.reply || ''), topic: String(out.topic || ''), problems: cleanProblems(out.problems, 10) };
  }
  if (task === 'solve') {
    const q = str(body.question, 3000, 'Question', { required: true });
    const a = str(body.answer, 500, 'Answer');
    const prompt = a ? `Problem: ${q}\nKnown correct answer: ${a}` : `Problem: ${q}`;
    const out = parseJson(await cerebras({ system: P.SOLVE_SYSTEM, messages: [{ role: 'user', content: prompt }], json: true, effort: 'medium' }));
    return { steps: strList(out.steps, 14), answer: String(out.answer || ''), tip: String(out.tip || '') };
  }
  if (task === 'import') {
    const text = str(body.text, 30000, 'Worksheet text', { required: true });
    const out = parseJson(await cerebras({ system: P.IMPORT_SYSTEM, messages: [{ role: 'user', content: text }], json: true, effort: 'medium' }));
    return cleanImport(out);
  }
  if (task === 'grade') {
    const q = str(body.question, 3000, 'Question', { required: true });
    const e = str(body.expected, 1000, 'Expected answer', { required: true });
    const g = str(body.given, 1000, 'Answer', { required: true });
    const out = parseJson(await cerebras({
      system: P.GRADE_SYSTEM,
      messages: [{ role: 'user', content: `Question: ${q}\nExpected answer: ${e}\nStudent answer: ${g}` }],
      json: true, temperature: 0
    }));
    return { correct: !!out.correct, feedback: String(out.feedback || '') };
  }
  throw new HttpError(400, 'Unknown AI task.');
}

// ── /api/vision (images, Gemini) ────────────────────────────────────────
const MAX_IMAGE_B64 = 1_800_000; // ~1.3 MB per image after base64

function readImage(im, i) {
  if (!im || typeof im.data !== 'string' || !/^image\/(png|jpeg|webp)$/.test(im.mime || '')) {
    throw new HttpError(400, `Image ${i + 1} is not a PNG, JPEG or WebP.`);
  }
  if (im.data.length > MAX_IMAGE_B64) throw new HttpError(413, `Image ${i + 1} is too large.`);
  return { mime: im.mime, data: im.data };
}

// [ymin, xmin, ymax, xmax] on a 0-1000 grid, or null if the model left it out.
function readBox(b) {
  const v = Array.isArray(b) ? b.flat().map((n) => (typeof n === 'string' && n.trim() ? Number(n) : n)) : [];
  return v.length === 4 && v.every(Number.isFinite) && v[2] > v[0] && v[3] > v[1] ? v : null;
}

async function visionTask(body) {
  const task = body?.task;
  if (task === 'whiteboard') {
    const image = readImage(body.image, 0);
    const problem = str(body.problem, 1000, 'Problem');
    const prompt = problem
      ? `The student is solving: ${problem}\nCheck the work on the whiteboard.`
      : 'Figure out what problem the student is solving from the board, then check the work.';
    const out = parseJson(await gemini({ system: P.WHITEBOARD_SYSTEM, prompt, images: [image] }));
    const steps = Array.isArray(out.steps) ? out.steps.slice(0, 30).map((s) => ({
      work: String(s?.work || ''),
      status: ['ok', 'error', 'warning'].includes(s?.status) ? s.status : 'ok',
      comment: String(s?.comment || ''),
      box: readBox(s?.box_2d ?? s?.box ?? s?.bbox)
    })) : [];
    return {
      problem: String(out.problem || ''),
      verdict: ['correct', 'mistakes', 'incomplete', 'unreadable'].includes(out.verdict) ? out.verdict : 'mistakes',
      summary: String(out.summary || ''),
      correctAnswer: String(out.correct_answer || ''),
      steps
    };
  }
  if (task === 'read') { // one handwritten equation, for the live graph
    const out = parseJson(await gemini({ system: P.READ_SYSTEM, prompt: 'Read this equation.', images: [readImage(body.image, 0)] }));
    return { tex: String(out.latex || '').slice(0, 300) };
  }
  if (task === 'import') {
    if (!Array.isArray(body.images) || !body.images.length) throw new HttpError(400, 'Add at least one image.');
    if (body.images.length > 6) throw new HttpError(400, 'At most 6 pages per import.');
    const images = body.images.map(readImage);
    const out = parseJson(await gemini({ system: P.IMPORT_SYSTEM, prompt: P.VISION_IMPORT_PROMPT, images }));
    return cleanImport(out);
  }
  throw new HttpError(400, 'Unknown vision task.');
}

// ── /api/decks (shared flashcards) ──────────────────────────────────────
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const newId = () => Array.from(crypto.randomBytes(7), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
const hashKey = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');
const COURSES = new Set(['', 'alg1', 'geo', 'alg2', 'precalc', 'calcab', 'calcbc', 'stats', 'other']);

function validDeck(body) {
  const title = str(body.title, 120, 'Title', { required: true }).trim();
  if (!title) throw new HttpError(400, 'Title is required.');
  const description = str(body.description, 500, 'Description').trim();
  const author = str(body.author, 40, 'Name').trim();
  const course = COURSES.has(body.course) ? body.course : '';
  const listed = body.listed !== false;
  if (!Array.isArray(body.cards)) throw new HttpError(400, 'Cards are required.');
  const cards = body.cards
    .map((c) => ({ front: str(c?.front, 1000, 'Card front').trim(), back: str(c?.back, 1000, 'Card back').trim() }))
    .filter((c) => c.front || c.back);
  if (cards.length < 2) throw new HttpError(400, 'A deck needs at least 2 cards.');
  if (cards.length > 500) throw new HttpError(400, 'A deck can have at most 500 cards.');
  return { title, description, author, course, listed, cards };
}

const metaOf = (d) => ({
  id: d.id, title: d.title, description: d.description, author: d.author, course: d.course,
  count: d.cards.length, createdAt: d.createdAt, updatedAt: d.updatedAt,
  preview: d.cards.slice(0, 3).map((c) => c.front)
});

export async function decks({ method, query, body, user }) {
  const id = typeof query.id === 'string' ? query.id.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) : '';

  if (method === 'GET' && id) {
    const deck = await store.get(`deck:${id}`);
    if (!deck) throw new HttpError(404, 'No deck with that code.');
    store.incr(`deckviews:${id}`).catch(() => {});
    const { keyHash, owner, ...pub } = deck;
    return { deck: pub, own: !!user && owner === user.uid };
  }

  if (method === 'GET' && query.mine) {
    if (!user) throw new HttpError(401, 'Sign in to see your decks.');
    const ids = await store.one('SMEMBERS', `userdecks:${user.uid}`);
    const list = (await store.mget(ids.map((i) => `deckmeta:${i}`))).filter(Boolean);
    return { decks: list.sort((a, b) => b.updatedAt - a.updatedAt) };
  }

  if (method === 'GET') {
    const ids = await store.recent(300);
    const [metas, views] = await Promise.all([
      store.mget(ids.map((i) => `deckmeta:${i}`)),
      store.mget(ids.map((i) => `deckviews:${i}`))
    ]);
    const q = typeof query.q === 'string' ? query.q.toLowerCase().trim().slice(0, 80) : '';
    const course = typeof query.course === 'string' ? query.course : '';
    let list = metas.map((m, i) => m && { ...m, views: Number(views[i]) || 0 }).filter(Boolean);
    if (course) list = list.filter((m) => m.course === course);
    if (q) list = list.filter((m) => `${m.title} ${m.description} ${m.author} ${(m.preview || []).join(' ')}`.toLowerCase().includes(q));
    return { decks: list.slice(0, 120), storage: store.storeMode };
  }

  if (method === 'POST') {
    const d = validDeck(body || {});
    const editKey = crypto.randomBytes(18).toString('hex');
    const now = Date.now();
    const deck = { id: newId(), ...d, createdAt: now, updatedAt: now, keyHash: hashKey(editKey), ...(user ? { owner: user.uid } : {}) };
    if (user) await store.one('SADD', `userdecks:${user.uid}`, deck.id);
    await store.put(
      [[`deck:${deck.id}`, deck], [`deckmeta:${deck.id}`, metaOf(deck)]],
      deck.listed ? { add: [deck.id, now] } : {}
    );
    return { id: deck.id, editKey };
  }

  if ((method === 'PUT' || method === 'DELETE') && id) {
    const existing = await store.get(`deck:${id}`);
    if (!existing) throw new HttpError(404, 'No deck with that code.');
    const key = body.editKey;
    const owns = user && existing.owner === user.uid;
    if (!owns && (!key || hashKey(key) !== existing.keyHash)) throw new HttpError(403, 'Only the creator of this deck can change it.');
    if (method === 'DELETE') {
      await store.del([`deck:${id}`, `deckmeta:${id}`, `deckviews:${id}`], id);
      if (existing.owner) await store.one('SREM', `userdecks:${existing.owner}`, id);
      return { ok: true };
    }
    const d = validDeck(body);
    const deck = { ...existing, ...d, updatedAt: Date.now() };
    await store.put(
      [[`deck:${id}`, deck], [`deckmeta:${id}`, metaOf(deck)]],
      deck.listed ? { add: [id, deck.createdAt] } : { remove: id }
    );
    return { id };
  }

  throw new HttpError(405, 'Method not allowed.');
}

// ── Output cleaning: never trust model JSON shape ───────────────────────
function strList(v, max) {
  return Array.isArray(v) ? v.slice(0, max).map((s) => String(s ?? '')).filter(Boolean) : [];
}

const TYPES = new Set(['number', 'expression', 'set', 'choice', 'text']);
function cleanProblems(list, max) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, max).map((p) => {
    if (!p || !p.question) return null;
    let type = TYPES.has(p.answer_type) ? p.answer_type : 'text';
    let choices = strList(p.choices, 6);
    if (type === 'choice' && choices.length < 2) type = 'text';
    if (type !== 'choice') choices = [];
    return {
      question: String(p.question),
      answer: String(p.answer ?? ''),
      type,
      value: String(p.answer_value ?? ''),
      choices,
      hint: String(p.hint || ''),
      steps: strList(p.steps, 14),
      difficulty: [1, 2, 3].includes(Number(p.difficulty)) ? Number(p.difficulty) : 2
    };
  }).filter(Boolean);
}

function cleanImport(out) {
  return {
    title: String(out?.title || 'Imported worksheet').slice(0, 120),
    problems: cleanProblems(out?.problems, 60),
    cards: Array.isArray(out?.cards)
      ? out.cards.slice(0, 200).map((c) => ({ front: String(c?.front || ''), back: String(c?.back || '') })).filter((c) => c.front && c.back)
      : []
  };
}
