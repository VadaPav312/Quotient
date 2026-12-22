import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { guard, validateMessages } from './lib/guard.js';

dotenv.config();
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Security headers (mirrors vercel.json so local dev matches prod) ──
// CSP allows only the CDNs the app actually uses (MathJax/confetti on
// jsdelivr, Google Fonts) and same-origin API calls — everything else is
// blocked, which limits the blast radius of any injected markup.
const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "img-src 'self' data:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "connect-src 'self' https://cdn.jsdelivr.net"
].join('; ');

app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// The frontend is served from the same origin, so cross-origin API access is
// disabled — this stops other sites' scripts from calling our keyed proxy.
app.use(cors({ origin: false }));
app.use(express.json({ limit: '64kb' }));

// Serving static files from the root directory
// NOTE: If your HTML files are in a folder named 'public', change __dirname to path.join(__dirname, 'public')
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/api/chat', async (req, res) => {
  const blocked = guard(req);
  if (blocked) return res.status(blocked.status).json({ error: blocked.error });
  try {
    const { messages } = req.body;

    // Safety check for production: Ensure API key exists
    if (!process.env.CEREBRAS_API_KEY) {
      return res.status(500).json({ error: 'Server configuration error: CEREBRAS_API_KEY missing.' });
    }
    const invalid = validateMessages(messages);
    if (invalid) return res.status(400).json({ error: invalid });

    const response = await fetch('https://api.cerebras.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CEREBRAS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-oss-120b',
        messages: messages,
        temperature: 0.1,
        max_tokens: 8000,
        reasoning_effort: 'low',
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Cerebras API Error Details:', data);
      return res.status(response.status).json({
        error: data.error?.message || 'Cerebras API Error'
      });
    }

    res.json({ content: data.choices[0].message.content });
  } catch (error) {
    console.error('Server Internal Error:', error);
    res.status(500).json({ error: 'Failed to communicate with AI' });
  }
});

// ── Cerebras-powered Practice endpoint ──────────────────────────────
// General AI helper endpoint (kept for hints/explanations after the
// Practice Lab page was removed).
// explanations. Paste your key into .env as CEREBRAS_API_KEY.
const CEREBRAS_MODELS = new Set([
  'gpt-oss-120b',
  'zai-glm-4.7'
]);
const DEFAULT_CEREBRAS_MODEL = 'gpt-oss-120b';

app.post('/api/practice', async (req, res) => {
  const blocked = guard(req);
  if (blocked) return res.status(blocked.status).json({ error: blocked.error });
  try {
    const { messages, model, temperature, json, reasoning_effort } = req.body || {};

    if (!process.env.CEREBRAS_API_KEY) {
      return res.status(500).json({
        error: 'Cerebras API key missing. Add CEREBRAS_API_KEY to your .env file.'
      });
    }
    const invalid = validateMessages(messages);
    if (invalid) return res.status(400).json({ error: invalid });

    const chosenModel = CEREBRAS_MODELS.has(model) ? model : DEFAULT_CEREBRAS_MODEL;

    const payload = {
      model: chosenModel,
      messages,
      temperature: typeof temperature === 'number' ? temperature : 0.3,
      // gpt-oss-120b is a reasoning model — give room for reasoning + content.
      max_tokens: 8000,
      reasoning_effort: reasoning_effort || 'low'
    };
    // Ask for strict JSON when the caller wants structured problem sets.
    if (json) payload.response_format = { type: 'json_object' };

    const response = await fetch('https://api.cerebras.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CEREBRAS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Cerebras API Error Details:', data);
      return res.status(response.status).json({
        error: data.error?.message || 'Cerebras API Error'
      });
    }

    res.json({ content: data.choices?.[0]?.message?.content ?? '', model: chosenModel });
  } catch (error) {
    console.error('Practice Endpoint Error:', error);
    res.status(500).json({ error: 'Failed to communicate with Cerebras AI' });
  }
});

// IMPORTANT: Listen on 0.0.0.0 for external access on hosting platforms
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 MathAssist server is running!`);
  console.log(`🔗 Port: ${PORT}`);
  console.log(`🧠 Model: ${DEFAULT_CEREBRAS_MODEL} (Cerebras)`);
  console.log(`🔑 Cerebras key: ${process.env.CEREBRAS_API_KEY ? 'loaded' : 'MISSING — paste into .env'}\n`);
});