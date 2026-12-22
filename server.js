// Local development server: serves /public and the same API handlers the
// Vercel functions use. Run with `npm start`, then open http://localhost:3000
import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
// Imported after dotenv so the store sees the env vars.
const { guard, requestContext } = await import('./lib/guard.js');
const { announce } = await import('./lib/announce.js');
const { editorsConfigured } = await import('./lib/auth.js');
const { ai, vision, decks } = await import('./lib/handlers.js');
const { HEADERS } = await import('./lib/csp.js');
const { storeMode } = await import('./lib/store.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use((req, res, next) => { for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v); next(); });

function route(run, bucket) {
  return async (req, res) => {
    const blocked = guard(req, bucket(req.method));
    if (blocked) return res.status(blocked.status).json({ error: blocked.error });
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json(await run(req.method, req.query, req.body || {}, requestContext(req, res)));
    } catch (err) {
      if (!err.status) console.error(err);
      res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
    }
  };
}

app.post('/api/ai', express.json({ limit: '200kb' }), route((m, q, b) => ai(b), () => 'ai'));
app.post('/api/vision', express.json({ limit: '12mb' }), route((m, q, b) => vision(b), () => 'vision'));
app.all('/api/decks', express.json({ limit: '600kb' }), route(decks, (m) => (m === 'GET' ? 'deckRead' : 'deckWrite')));

app.all('/api/announce', express.json({ limit: '64kb' }), route(announce, (m) => (m === 'GET' ? 'announceRead' : 'announceWrite')));

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  const ok = (k) => (process.env[k] ? 'set' : 'missing');
  console.log(`\nQuotient running at http://localhost:${PORT}`);
  console.log(`  CEREBRAS_API_KEY  ${ok('CEREBRAS_API_KEY')}  (AI practice, solutions, imports)`);
  console.log(`  GEMINI_API_KEY    ${ok('GEMINI_API_KEY')}  (whiteboard check, image/PDF scans)`);
  console.log(`  Editor accounts   ${editorsConfigured() ? 'set' : 'missing'}  (Announcements editing: run npm run add-editor)`);
  console.log(`  Deck storage      ${storeMode}${storeMode === 'file' ? ' (local only: add Upstash keys to share decks)' : ''}\n`);
});
