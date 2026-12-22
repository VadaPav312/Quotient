// Shared request guard for the LLM proxy endpoints (/api/practice, /api/chat).
//
// These endpoints call Cerebras with a SECRET server-side key, so a public
// deployment must not let just anyone burn credits or use it as a free LLM.
// This module provides three cheap, layered protections:
//   1. Same-origin enforcement — blocks browser-based abuse from other sites.
//   2. Input validation + size caps — bounds token cost per request.
//   3. Best-effort in-memory rate limiting — throttles bursts per IP.
//
// Note: in-memory rate limiting on serverless only covers a single warm
// instance, so also cap usage at the Cerebras dashboard and/or enable Vercel's
// firewall for hard guarantees. See README "Security".

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;       // requests per IP per minute
const hits = new Map();          // ip -> { count, reset }

const MAX_MESSAGES = 16;
const MAX_MSG_CHARS = 6000;      // per message
const MAX_TOTAL_CHARS = 16000;   // whole conversation
const ROLES = new Set(['system', 'user', 'assistant']);

function clientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff) return xff.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function rateLimited(req) {
  const ip = clientIp(req);
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now > rec.reset) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    // Opportunistic cleanup so the map can't grow without bound.
    if (hits.size > 5000) { for (const [k, v] of hits) if (now > v.reset) hits.delete(k); }
    return false;
  }
  rec.count++;
  return rec.count > MAX_PER_WINDOW;
}

// True unless an Origin/Referer header is present AND points at another host.
// A missing Origin/Referer (native clients) is allowed — the size caps and
// rate limiter still apply — but cross-site browser calls are rejected.
function sameOrigin(req) {
  const host = req.headers.host;
  if (!host) return true;
  const hostOf = (val) => { try { return new URL(val).host; } catch { return null; } };
  const origin = hostOf(req.headers.origin);
  if (origin !== null) return origin === host;
  const referer = hostOf(req.headers.referer);
  if (referer !== null) return referer === host;
  return true;
}

// Returns an error string if the messages payload is malformed or too large.
export function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return 'messages array is required.';
  if (messages.length > MAX_MESSAGES) return 'Too many messages in one request.';
  let total = 0;
  for (const m of messages) {
    if (!m || typeof m !== 'object') return 'Invalid message format.';
    if (!ROLES.has(m.role)) return 'Invalid message role.';
    if (typeof m.content !== 'string') return 'Invalid message content.';
    if (m.content.length > MAX_MSG_CHARS) return 'A message is too long.';
    total += m.content.length;
  }
  if (total > MAX_TOTAL_CHARS) return 'Request payload is too large.';
  return null;
}

// Gatekeeper run before any request reaches Cerebras.
// Returns null when allowed, otherwise { status, error }.
export function guard(req) {
  if (!sameOrigin(req)) return { status: 403, error: 'Forbidden: cross-origin requests are not allowed.' };
  if (rateLimited(req)) return { status: 429, error: 'Too many requests — please slow down and try again shortly.' };
  return null;
}
