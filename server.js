// Local development server: serves /public and the same API handlers the
// Vercel functions use. Run with `npm run dev`, then open http://localhost:3000
import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ quiet: true });
// Imported after dotenv so they see the env vars.
const { headers } = await import('./lib/csp.js');
const { emulator, publicConfig } = await import('./lib/firebase.js');
const { storeMode } = await import('./lib/store.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');

const HEADERS = headers({ authEmulator: emulator() });
app.use((req, res, next) => { for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v); next(); });

// api/<name>.js → /api/<name>, exactly as on Vercel.
for (const f of fs.readdirSync(path.join(__dirname, 'api'))) {
  const { default: handler } = await import(`./api/${f}`);
  app.all(`/api/${path.basename(f, '.js')}`, handler);
}
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// The demo video page (npm run demo, then /demo). Local only.
if (fs.existsSync(path.join(__dirname, 'demo'))) app.use('/demo', (await import('./demo/server.js')).demo);

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  const ok = (k) => (process.env[k] ? 'set' : 'missing');
  console.log(`\nQuotient running at http://localhost:${PORT}`);
  console.log(`  Sign-in           ${emulator() ? `test mode (Firebase emulator at ${emulator()})` : publicConfig() ? `Firebase project ${publicConfig().projectId}` : 'off: add the FIREBASE_ keys, or use npm run dev:auth to try it'}`);
  console.log(`  Storage           ${storeMode}${storeMode === 'file' ? ' (data/dev-store.json, this computer only)' : ''}`);
  console.log(`  CEREBRAS_API_KEY  ${ok('CEREBRAS_API_KEY')}  (AI practice, solutions, imports)`);
  console.log(`  GEMINI_API_KEY    ${ok('GEMINI_API_KEY')}  (whiteboard check, image/PDF scans)`);
  console.log(process.env.DEMO_CLASS ? `  Demo video        http://localhost:${PORT}/demo  (ElevenLabs voice: ${ok('ELEVENLABS_API_KEY')})\n` : '  Demo video        npm run demo\n');
});
