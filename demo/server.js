// Demo video page. Local only: mounted by server.js, never deployed to Vercel,
// and it refuses any request that doesn't come from this computer.
import express from 'express';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { sameOrigin } from '../lib/guard.js';
import { SCENES, SPEED } from './script.js';
import { makeClass } from './classroom.js';

const run = promisify(execFile);
const DIR = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(DIR, '.cache');
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb'; // George
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const hasKey = () => !!process.env.ELEVENLABS_API_KEY;
const exists = (f) => fs.access(f).then(() => true, () => false);
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

// Returns the path of the narration clip, making it on first use only.
async function clip({ say: text, speed = SPEED }) {
  await fs.mkdir(CACHE, { recursive: true });
  const id = crypto.createHash('sha256').update(hasKey() ? `${VOICE}|${MODEL}|${speed === 1 ? '' : `${speed}|`}${text}` : `mac|${speed}|${text}`).digest('hex').slice(0, 20);
  if (!hasKey()) {
    const out = path.join(CACHE, `${id}.m4a`), tmp = path.join(CACHE, `${id}.aiff`);
    if (await exists(out)) return out;
    await run('say', ['-r', String(Math.round(180 * speed)), '-o', tmp, text]);
    await run('afconvert', ['-f', 'm4af', '-d', 'aac', tmp, out]);
    return out;
  }
  const out = path.join(CACHE, `${id}.mp3`);
  if (await exists(out)) return out;
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: 0.45, similarity_boost: 0.8, speed } })
  });
  if (!res.ok) {
    const d = await res.json().catch(() => null);
    throw new Error(`ElevenLabs (${res.status}): ${d?.detail?.message || d?.detail || 'request failed'}`);
  }
  await fs.writeFile(out, Buffer.from(await res.arrayBuffer()));
  return out;
}

export const demo = express.Router();
demo.use((req, res, next) => (LOOPBACK.has(req.socket.remoteAddress) ? next() : res.status(404).end()));

// The demo runs on demo.localhost so its saved boards, chats and progress stay
// apart from the ones you have at localhost.
demo.get('/', (req, res) => {
  if (!/^demo\.localhost(:|$)/.test(req.headers.host || '')) return res.redirect(`http://demo.localhost:${req.socket.localPort}/demo`);
  // This page shows the app in a frame, which the site's own rules don't allow.
  res.setHeader('Content-Security-Policy', res.getHeader('Content-Security-Policy').replace('frame-src', "frame-src 'self'"));
  res.sendFile(path.join(DIR, 'index.html'));
});
demo.get('/config', (req, res) => res.json({ voice: hasKey() ? 'elevenlabs' : 'mac', scenes: SCENES, classroom: !!process.env.DEMO_CLASS }));
for (const f of ['player.js', 'glyphs.js']) demo.get(`/${f}`, (req, res) => res.sendFile(path.join(DIR, f)));
demo.get('/voice/:id', async (req, res) => {
  const scene = SCENES.find((s) => s.id === req.params.id);
  if (!scene) return res.status(404).end();
  try { res.sendFile(await clip(scene), { dotfiles: 'allow', headers: { 'Cache-Control': 'no-store' } }); }
  catch (e) { console.error('Demo voice:', e.message); res.status(502).json({ error: e.message }); }
});

// The teacher scenes use a made-up class, new for every take. Only npm run demo
// turns this on: it runs on pretend accounts and a throwaway file.
let room = null;
demo.post('/class', async (req, res) => {
  if (!process.env.DEMO_CLASS || !sameOrigin(req)) return res.status(404).end();
  try { room = await makeClass(`http://localhost:${req.socket.localPort}`); res.json({ class: room.class, review: room.review }); }
  catch (e) { console.error('Demo class:', e.message); res.status(500).json({ error: e.message }); }
});
demo.post('/as/:who', (req, res, next) => {
  if (!['teacher', 'student'].includes(req.params.who)) return next();
  if (!room || !sameOrigin(req)) return res.status(404).end();
  res.setHeader('Set-Cookie', room[req.params.who].split('; ').map((c) => `${c}; Path=/; SameSite=Lax`));
  res.json({ ok: true });
});
demo.post('/as/nobody', (req, res) => {
  if (room) res.setHeader('Set-Cookie', room.teacher.split('; ').map((c) => `${c.slice(0, c.indexOf('='))}=; Path=/; Max-Age=0`));
  res.json({ ok: true });
});
// Screen recordings of the iPhone app (see README).
for (const f of ['phone.mp4', 'xray.mp4']) demo.get(`/${f}`, (req, res) => res.sendFile(path.join(CACHE, f), { dotfiles: 'allow' }, (e) => { if (e && !res.headersSent) res.status(404).end(); }));

// Real AI answers, kept after the first take so every retake looks the same.
const aiFile = (req) => (['practice', 'whiteboard', 'import'].includes(req.params.id) ? path.join(CACHE, `ai-${req.params.id}.json`) : null);
demo.get('/ai/:id', async (req, res) => {
  const f = aiFile(req);
  if (!f || !(await exists(f))) return res.json(null);
  res.type('json').send(await fs.readFile(f, 'utf8'));
});
demo.post('/ai/:id', express.json({ limit: '500kb' }), async (req, res) => {
  const f = aiFile(req);
  if (!f || !sameOrigin(req)) return res.status(f ? 403 : 404).end();
  await fs.mkdir(CACHE, { recursive: true });
  await fs.writeFile(f, JSON.stringify(req.body));
  res.json({ ok: true });
});
