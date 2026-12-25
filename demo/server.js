// Demo video page. Local only: mounted by server.js, never deployed to Vercel,
// and it refuses any request that doesn't come from this computer.
import express from 'express';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { guard } from '../lib/guard.js';
import { SCENES } from './script.js';

const run = promisify(execFile);
const DIR = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(DIR, '.cache');
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb'; // George
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const hasKey = () => !!process.env.ELEVENLABS_API_KEY;
const exists = (f) => fs.access(f).then(() => true, () => false);
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

// Returns the path of the narration clip, making it on first use only.
async function clip(text) {
  await fs.mkdir(CACHE, { recursive: true });
  const id = crypto.createHash('sha256').update(hasKey() ? `${VOICE}|${MODEL}|${text}` : `mac|${text}`).digest('hex').slice(0, 20);
  if (!hasKey()) {
    const out = path.join(CACHE, `${id}.m4a`), tmp = path.join(CACHE, `${id}.aiff`);
    if (await exists(out)) return out;
    await run('say', ['-o', tmp, text]);
    await run('afconvert', ['-f', 'm4af', '-d', 'aac', tmp, out]);
    return out;
  }
  const out = path.join(CACHE, `${id}.mp3`);
  if (await exists(out)) return out;
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: 0.45, similarity_boost: 0.8 } })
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
  res.sendFile(path.join(DIR, 'index.html'));
});
demo.get('/config', (req, res) => res.json({ voice: hasKey() ? 'elevenlabs' : 'mac', scenes: SCENES }));
demo.get('/player.js', (req, res) => res.sendFile(path.join(DIR, 'player.js')));
demo.get('/voice/:id', async (req, res) => {
  const scene = SCENES.find((s) => s.id === req.params.id);
  if (!scene) return res.status(404).end();
  try { res.sendFile(await clip(scene.say), { dotfiles: 'allow', headers: { 'Cache-Control': 'no-store' } }); }
  catch (e) { console.error('Demo voice:', e.message); res.status(502).json({ error: e.message }); }
});

// Real AI answers, kept after the first take so every retake looks the same.
const aiFile = (req) => (['practice', 'whiteboard', 'import'].includes(req.params.id) ? path.join(CACHE, `ai-${req.params.id}.json`) : null);
demo.get('/ai/:id', async (req, res) => {
  const f = aiFile(req);
  if (!f || !(await exists(f))) return res.json(null);
  res.type('json').send(await fs.readFile(f, 'utf8'));
});
demo.post('/ai/:id', express.json({ limit: '500kb' }), async (req, res) => {
  const f = aiFile(req), blocked = guard(req, 'deckWrite');
  if (!f || blocked) return res.status(blocked?.status || 404).end();
  await fs.mkdir(CACHE, { recursive: true });
  await fs.writeFile(f, JSON.stringify(req.body));
  res.json({ ok: true });
});
