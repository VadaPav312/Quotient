// Thin clients for the two AI providers.
//   Cerebras (text):  CEREBRAS_API_KEY  - problem generation, solutions, chat
//   Gemini (vision):  GEMINI_API_KEY    - whiteboard checking, worksheet scans
import { HttpError } from './guard.js';

const CEREBRAS_URL = 'https://api.cerebras.ai/v1/chat/completions';
const CEREBRAS_MODELS = new Set(['gpt-oss-120b', 'zai-glm-4.7']);

// Text completion. Uses Cerebras; if Cerebras is missing, out of quota or down
// and a Gemini key exists, the same request is answered by Gemini instead.
export async function cerebras(opts) {
  try {
    return await cerebrasOnly(opts);
  } catch (err) {
    const retryable = err.status === 503 || err.status === 502 || err.status === 429 || err.status === 402;
    if (!retryable || !process.env.GEMINI_API_KEY) throw err;
    console.warn('Cerebras unavailable, falling back to Gemini:', err.message);
    const convo = opts.messages.map((m) => `${m.role === 'user' ? 'Student' : 'You'}: ${m.content}`).join('\n\n');
    return gemini({ system: opts.system, prompt: opts.messages.length > 1 ? `Conversation so far:\n\n${convo}\n\nReply to the student's last message.` : opts.messages[0].content, json: opts.json, temperature: opts.temperature ?? 0.3 });
  }
}

async function cerebrasOnly({ system, messages, json = false, temperature = 0.3, effort = 'low' }) {
  const key = process.env.CEREBRAS_API_KEY;
  if (!key) throw new HttpError(503, 'AI is not configured: add CEREBRAS_API_KEY (or GEMINI_API_KEY) to your environment.');
  const model = CEREBRAS_MODELS.has(process.env.CEREBRAS_MODEL) ? process.env.CEREBRAS_MODEL : 'gpt-oss-120b';
  let payload = {
    model,
    messages: [{ role: 'system', content: system }, ...messages],
    temperature,
    max_tokens: 9000,
    reasoning_effort: effort
  };
  if (json) payload.response_format = { type: 'json_object' };

  // gpt-oss is a reasoning model: if it spends its whole budget thinking it
  // returns empty content, so retry once with more room.
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(CEREBRAS_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('Cerebras error', res.status, data);
      if (res.status === 402) throw new HttpError(402, 'The Cerebras account is out of credits. Add billing at cloud.cerebras.ai, or set GEMINI_API_KEY as a backup.');
      if (res.status === 401) throw new HttpError(503, 'The Cerebras API key was rejected. Check CEREBRAS_API_KEY.');
      throw new HttpError(res.status === 429 ? 429 : 502, data.error?.message || data.message || 'The AI service returned an error.');
    }
    const content = data.choices?.[0]?.message?.content ?? '';
    if (content.trim()) return content;
    payload = { ...payload, max_tokens: 16000 };
  }
  throw new HttpError(502, 'The AI returned an empty answer. Try again.');
}

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';

// images: [{ mime: 'image/jpeg', data: '<base64>' }]
export async function gemini({ system, prompt, images = [], json = true, temperature = 0.2 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new HttpError(503, 'Vision AI is not configured: add GEMINI_API_KEY to your environment.');
  const models = [process.env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-2.5-flash'].filter(Boolean);
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{
      role: 'user',
      parts: [
        ...images.map((im) => ({ inline_data: { mime_type: im.mime, data: im.data } })),
        { text: prompt }
      ]
    }],
    generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) }
  };

  let lastErr;
  for (const model of [...new Set(models)]) {
    const res = await fetch(`${GEMINI_BASE}${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) { lastErr = data; continue; } // model alias not available: try next
    if (!res.ok) {
      console.error('Gemini error', res.status, data);
      throw new HttpError(res.status === 429 ? 429 : 502, data.error?.message || 'The vision AI returned an error.');
    }
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    if (!text.trim()) throw new HttpError(502, 'The vision AI returned an empty answer. Try a clearer image.');
    return text;
  }
  console.error('Gemini: no model available', lastErr);
  throw new HttpError(502, 'No Gemini model is available for this key. Set GEMINI_MODEL in your environment.');
}

// Models sometimes wrap JSON in prose or code fences; pull out the object.
export function parseJson(text) {
  try { return JSON.parse(text); } catch { /* fall through */ }
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) { try { return JSON.parse(fenced[1]); } catch { /* fall through */ } }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) { try { return JSON.parse(text.slice(start, end + 1)); } catch { /* fall through */ } }
  throw new HttpError(502, 'The AI answer could not be read. Try again.');
}
