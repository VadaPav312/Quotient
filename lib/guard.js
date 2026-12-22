// Request guard shared by every API route.
//
// The AI routes spend paid API credits and the deck routes write to the cloud
// store, so a public deployment needs cheap, layered protection:
//   1. Same-origin enforcement: blocks other websites from calling our keys.
//   2. Per-bucket, per-IP rate limiting (best effort; on serverless this only
//      covers one warm instance, so also set spend caps in each provider).
//   3. Size caps, enforced by each handler.

const buckets = new Map(); // bucket -> Map(ip -> { count, reset })

export const LIMITS = {
  ai: { max: 30, windowMs: 60_000 },
  vision: { max: 12, windowMs: 60_000 },
  deckWrite: { max: 12, windowMs: 60_000 },
  deckRead: { max: 120, windowMs: 60_000 },
  announceRead: { max: 120, windowMs: 60_000 },
  announceWrite: { max: 40, windowMs: 60_000 },
  login: { max: 8, windowMs: 5 * 60_000 }
};

function clientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff) return xff.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function rateLimited(req, bucket) {
  const { max, windowMs } = LIMITS[bucket] || LIMITS.ai;
  if (!buckets.has(bucket)) buckets.set(bucket, new Map());
  const hits = buckets.get(bucket);
  const ip = clientIp(req);
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now > rec.reset) {
    hits.set(ip, { count: 1, reset: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
    return false;
  }
  rec.count++;
  return rec.count > max;
}

// Allowed unless an Origin/Referer header is present AND names another host.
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

// Returns null when allowed, otherwise { status, error }.
export function guard(req, bucket = 'ai') {
  if (!sameOrigin(req)) return { status: 403, error: 'Cross-origin requests are not allowed.' };
  if (rateLimited(req, bucket)) return { status: 429, error: 'Too many requests. Wait a moment and try again.' };
  return null;
}

// Per-request context handed to handlers that need cookies.
export function requestContext(req, res) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return {
    headers: req.headers,
    secure: proto === 'https' || !!req.socket?.encrypted,
    setCookie: (c) => res.setHeader('Set-Cookie', c),
    limit: (bucket) => { if (rateLimited(req, bucket)) throw new HttpError(429, 'Too many attempts. Wait a few minutes and try again.'); }
  };
}

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function str(v, max, name, { required = false } = {}) {
  if (v == null || v === '') {
    if (required) throw new HttpError(400, `${name} is required.`);
    return '';
  }
  if (typeof v !== 'string') throw new HttpError(400, `${name} must be text.`);
  if (v.length > max) throw new HttpError(400, `${name} is too long (max ${max} characters).`);
  return v;
}
