// Adapter: wraps a handler as a Vercel serverless function.
import { guard, requestContext } from './guard.js';

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body) { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}

export function vercel(run, { methods = ['POST'], bucket = (m) => 'ai' } = {}) {
  return async function handler(req, res) {
    if (!methods.includes(req.method)) {
      res.setHeader('Allow', methods.join(', '));
      return res.status(405).json({ error: 'Method not allowed.' });
    }
    const blocked = guard(req, bucket(req.method));
    if (blocked) return res.status(blocked.status).json({ error: blocked.error });
    try {
      const body = req.method === 'GET' ? {} : await readJson(req);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(await run(req.method, req.query || {}, body, requestContext(req, res)));
    } catch (err) {
      if (!err.status) console.error(err);
      res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
    }
  };
}
