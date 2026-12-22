// Vercel serverless function — /api/chat
// Proxies chat requests to Cerebras. Set CEREBRAS_API_KEY in the Vercel
// project's Environment Variables (Settings → Environment Variables).

import { guard, validateMessages } from '../lib/guard.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Abuse protection: same-origin + rate limit before we touch the paid key.
  const blocked = guard(req);
  if (blocked) return res.status(blocked.status).json({ error: blocked.error });

  try {
    const body = await readJson(req);
    const { messages } = body || {};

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
        messages,
        temperature: 0.1,
        max_tokens: 8000,
        reasoning_effort: 'low'
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Cerebras API Error Details:', data);
      return res.status(response.status).json({ error: data.error?.message || 'Cerebras API Error' });
    }

    res.json({ content: data.choices?.[0]?.message?.content ?? '' });
  } catch (error) {
    console.error('Server Internal Error:', error);
    res.status(500).json({ error: 'Failed to communicate with AI' });
  }
}

// Vercel parses JSON bodies automatically, but fall back to manual parsing
// so the function is robust regardless of runtime body handling.
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body) {
    try { return JSON.parse(req.body); } catch { /* fall through */ }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}
