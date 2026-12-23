// Thin clients for the two AI providers.
//   Cerebras (text):  CEREBRAS_API_KEY  - problem generation, solutions, chat
//   Gemini (vision):  GEMINI_API_KEY    - whiteboard checking, worksheet scans
import { HttpError } from './guard.js';

const CEREBRAS_URL = 'https://api.cerebras.ai/v1/chat/completions';
const CEREBRAS_MODEL = 'gpt-oss-120b';
const CEREBRAS_TIMEOUT_MS = 15_000;

// When Cerebras is out of credits or rejects the key, retrying on every request
// only adds delay, so skip it for a while and go straight to Gemini.
const CEREBRAS_COOLDOWN_MS = 10 * 60_000;
let cerebrasDownUntil = 0;

// Text completion. Uses Cerebras; if Cerebras is missing, out of quota or down
// and a Gemini key exists, the same request is answered by Gemini instead.
export async function cerebras(opts) {
  const hasGemini = !!process.env.GEMINI_API_KEY;
  if (!hasGemini || (process.env.CEREBRAS_API_KEY && Date.now() >= cerebrasDownUntil)) {
    try {
      return await cerebrasOnly(opts);
    } catch (err) {
      if (!hasGemini || ![402, 429, 502, 503].includes(err.status)) throw err;
      console.warn('Cerebras unavailable, falling back to Gemini:', err.message);
    }
  }
  return gemini({ system: opts.system, messages: opts.messages, json: opts.json, temperature: opts.temperature ?? 0.3, effort: opts.effort });
}

async function cerebrasOnly({ system, messages, json = false, temperature = 0.3, effort = 'low' }) {
  const key = process.env.CEREBRAS_API_KEY;
  if (!key) throw new HttpError(503, 'AI is not configured: add CEREBRAS_API_KEY (or GEMINI_API_KEY) to your environment.');
  const signal = AbortSignal.timeout(CEREBRAS_TIMEOUT_MS);
  let payload = {
    model: process.env.CEREBRAS_MODEL || CEREBRAS_MODEL,
    messages: [{ role: 'system', content: system }, ...messages],
    temperature,
    max_tokens: 9000,
    reasoning_effort: effort
  };
  if (json) payload.response_format = { type: 'json_object' };

  // gpt-oss is a reasoning model: if it spends its whole budget thinking it
  // returns empty content, so retry once with more room.
  for (let attempt = 0; attempt < 2; attempt++) {
    let res, data;
    try {
      res = await fetch(CEREBRAS_URL, {
        method: 'POST',
        signal,
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      data = await res.json();
    } catch (err) {
      if (!res || signal.aborted) throw new HttpError(502, signal.aborted ? 'The AI took too long to answer. Try again.' : 'Could not reach the AI service. Try again.');
      data = {};
    }
    if (!res.ok) {
      console.error('Cerebras error', res.status, data);
      if (res.status === 402 || res.status === 401) cerebrasDownUntil = Date.now() + CEREBRAS_COOLDOWN_MS;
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

// Fastest first. Capacity is per model, so when one is overloaded the next
// usually still answers.
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
const HEDGE_MS = 8_000;     // no answer yet: also ask the next model
const DEADLINE_MS = 40_000; // plus Cerebras' 15s, stays under Vercel's 60s limit

// images: [{ mime: 'image/jpeg', data: '<base64>' }]
// Pass either `prompt` (one user turn) or `messages` ([{ role, content }]).
export async function gemini({ system, prompt, messages, images = [], json = true, temperature = 0.2, effort = 'low' }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new HttpError(503, 'Vision AI is not configured: add GEMINI_API_KEY to your environment.');
  const turns = messages || [{ role: 'user', content: prompt }];
  const contents = turns.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  contents.at(-1).parts.unshift(...images.map((im) => ({ inline_data: { mime_type: im.mime, data: im.data } })));
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { temperature, thinkingConfig: { thinkingLevel: effort }, ...(json ? { responseMimeType: 'application/json' } : {}) }
  });
  const models = [...new Set([process.env.GEMINI_MODEL, ...GEMINI_MODELS].filter(Boolean))];
  return firstAnswer(models, (model, signal) => askGemini(model, key, body, json, signal));
}

async function askGemini(model, key, body, json, signal) {
  const res = await fetch(`${GEMINI_BASE}${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(res.status === 429 ? 429 : 502, `${res.status} ${data.error?.message || 'error'}`);
  const text = (data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  if (!text.trim()) throw new HttpError(502, `empty answer (${data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason || 'no reason'})`);
  if (json) parseJson(text); // a cut-off or garbled answer counts as a failure, so another model is tried
  return text;
}

// Runs ask() on the first model, moving to the next as soon as one fails, or
// alongside it when it is slow. First good answer wins; the rest are cancelled.
function firstAnswer(models, ask) {
  return new Promise((resolve, reject) => {
    const ctrl = new AbortController();
    let next = 0, running = 0, done = false, hedge, limited = false;
    const finish = (fn, value) => {
      if (done) return;
      done = true;
      clearTimeout(hedge); clearTimeout(deadline);
      ctrl.abort();
      fn(value);
    };
    const deadline = setTimeout(() => finish(reject, new HttpError(504, 'The AI is taking too long right now. Try again in a minute.')), DEADLINE_MS);
    const start = () => {
      clearTimeout(hedge);
      if (done || next >= models.length) return;
      const model = models[next++];
      running++;
      hedge = setTimeout(start, HEDGE_MS);
      ask(model, ctrl.signal).then((text) => finish(resolve, text), (err) => {
        if (done) return;
        running--;
        if (err.status === 429) limited = true;
        console.warn(`Gemini ${model} failed:`, err.message);
        if (next < models.length) start();
        else if (!running) finish(reject, limited
          ? new HttpError(429, 'The AI has hit its usage limit. Wait a minute and try again.')
          : new HttpError(502, 'The AI is not available right now. Try again in a minute.'));
      });
    };
    start();
  });
}

// Models often forget to double the backslashes of LaTeX inside JSON. "\frac"
// is then read as a form feed + "rac", and "\sqrt" is not valid JSON at all.
// Double every backslash that starts a LaTeX command and keep real escapes.
const LATEX_N = 'n(?:eq|e|u|abla|ot|mid|eg|earrow|i|leq|geq|parallel|subseteq|exists|less|gtr|warrow|onumber|ewline)(?![a-zA-Z])';
const ESCAPES = new RegExp(String.raw`\\\\|\\["/]|\\u[0-9a-fA-F]{4}|\\[bfrt](?![a-zA-Z])|\\(?!${LATEX_N})n|\\`, 'g');
const fixLatex = (s) => s.replace(ESCAPES, (m) => (m === '\\' ? '\\\\' : m));

// Models sometimes wrap JSON in prose or code fences; pull out the object.
export function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  for (const t of [text, start >= 0 && end > start ? text.slice(start, end + 1) : '']) {
    if (!t) continue;
    try { return JSON.parse(fixLatex(t)); } catch { /* try the next form */ }
    try { return JSON.parse(t); } catch { /* try the next form */ }
  }
  throw new HttpError(502, 'The AI answer could not be read. Try again.');
}
