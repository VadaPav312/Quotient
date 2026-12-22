// Vercel serverless function — /api/practice
// Generates fresh practice problems / explanations via Cerebras.
// Set CEREBRAS_API_KEY in the Vercel project's Environment Variables.

import { guard, validateMessages } from '../lib/guard.js';

const CEREBRAS_MODELS = new Set(['gpt-oss-120b', 'zai-glm-4.7']);
const DEFAULT_CEREBRAS_MODEL = 'gpt-oss-120b';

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
    const { messages, model, temperature, json, reasoning_effort } = body || {};

    if (!process.env.CEREBRAS_API_KEY) {
      return res.status(500).json({ error: 'Cerebras API key missing. Add CEREBRAS_API_KEY to your environment variables.' });
    }
    const invalid = validateMessages(messages);
    if (invalid) return res.status(400).json({ error: invalid });

    const chosenModel = CEREBRAS_MODELS.has(model) ? model : DEFAULT_CEREBRAS_MODEL;

    const payload = {
      model: chosenModel,
      messages,
      temperature: typeof temperature === 'number' ? temperature : 0.3,
      // gpt-oss-120b is a REASONING model: it spends tokens on a hidden
      // "reasoning" trace before writing "content". A low cap left content
      // empty (finish_reason: "length"), which is why problems never appeared.
      // Keep reasoning light + give plenty of room for the JSON answer.
      max_tokens: 8000,
      reasoning_effort: reasoning_effort || 'low'
    };
    if (json) payload.response_format = { type: 'json_object' };

    const data = await callCerebras(payload);
    if (data.error) {
      console.error('Cerebras API Error Details:', data.error);
      return res.status(data.status || 502).json({ error: data.error });
    }

    res.json({ content: data.content, model: chosenModel });
  } catch (error) {
    console.error('Practice Endpoint Error:', error);
    res.status(500).json({ error: 'Failed to communicate with Cerebras AI' });
  }
}

// Calls Cerebras and extracts message content. If a reasoning model returns
// only a reasoning trace (empty content), retry once with a higher token
// budget so we always get a usable answer.
async function callCerebras(payload) {
  let attempt = 0;
  let lastData = null;
  while (attempt < 2) {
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
      return { error: data.error?.message || 'Cerebras API Error', status: response.status };
    }
    lastData = data;
    const content = data.choices?.[0]?.message?.content ?? '';
    if (content && content.trim()) return { content };
    // Empty content (model ran out of room on reasoning) → bump budget & retry.
    payload = { ...payload, max_tokens: Math.min((payload.max_tokens || 8000) + 6000, 16000) };
    attempt++;
  }
  const fallback = lastData?.choices?.[0]?.message?.content ?? '';
  return { content: fallback };
}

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
