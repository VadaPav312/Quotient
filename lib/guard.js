// Protection shared by every API route: origin checks, client address and
// rate limits. The AI routes spend real money, so they are also counted in the
// database, where the count holds across every server instance.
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

// min = per minute, day = per day (kept in the database). Signed-in people are
// counted one by one. Guests are counted by address, and a whole school often
// shares one, so the guest numbers have to leave room for a class.
export const LIMITS = {
  ai: { user: { min: 20, day: 300 }, guest: { min: 40, day: 400 } },
  vision: { user: { min: 12, day: 120 }, guest: { min: 16, day: 160 } },
  auth: { user: { min: 30 }, guest: { min: 90 } },
  join: { user: { min: 10, day: 60 }, guest: { min: 10 } },
  invite: { user: { min: 10, day: 60 }, guest: { min: 1 } },
  deckRead: { user: { min: 120 }, guest: { min: 400 } },
  deckWrite: { user: { min: 12, day: 100 }, guest: { min: 12, day: 60 } },
  read: { user: { min: 90 }, guest: { min: 200 } },
  write: { user: { min: 40 }, guest: { min: 40 } },
  work: { user: { min: 90 }, guest: { min: 40 } },
  // Live events ask for news every second or two, and a whole room shares one address.
  live: { user: { min: 150 }, guest: { min: 6000 } },
  liveHost: { user: { min: 20, day: 100 }, guest: { min: 1 } }
};

// The address the platform reports. X-Forwarded-For can be forged by the
// client except where the host overwrites it, as Vercel does.
export function clientIp(req) {
  if (process.env.VERCEL) {
    const h = req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'];
    if (h) return String(h).split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

const windows = new Map(); // key -> { n, reset }
function overMinute(key, max) {
  const now = Date.now(), w = windows.get(key);
  if (!w || now > w.reset) {
    if (windows.size > 10_000) for (const [k, v] of windows) if (now > v.reset) windows.delete(k);
    windows.set(key, { n: 1, reset: now + 60_000 });
    return false;
  }
  return ++w.n > max;
}

const SLOW = 'Too many requests. Wait a moment and try again.';
export async function limit(bucket, { ip, uid }) {
  const rule = LIMITS[bucket][uid ? 'user' : 'guest'];
  const who = uid ? `u:${uid}` : `ip:${ip}`;
  if (overMinute(`${bucket}:${who}`, rule.min)) throw new HttpError(429, SLOW);
  if (rule.day && await overDay(`${bucket}:${who}`, rule.day)) {
    throw new HttpError(429, uid ? "You've reached today's limit for this. It resets tomorrow." : "Today's limit for guests on this network is used up. Sign in to get your own.");
  }
}

// One total for the whole site, so a flood of accounts still can't run up a bill.
export async function siteLimit() {
  const max = Number(process.env.AI_DAILY_LIMIT ?? 3000);
  if (!(max > 0)) throw new HttpError(503, 'The AI helper is turned off right now.');
  if (await overDay('ai:site', max)) throw new HttpError(429, 'The AI helper has reached its limit for today. Everything else still works.');
}
async function overDay(id, max) {
  const { cmd, storeMode } = await import('./store.js');
  if (storeMode === 'none') return false;
  const key = `rl:${new Date().toISOString().slice(0, 10)}:${id}`;
  try {
    const [n] = await cmd([['INCR', key], ['EXPIRE', key, 90_000]]);
    return n > max;
  } catch { return false; } // storage hiccup: the per-minute limit still applies
}

// Blocks other websites from using our API with a visitor's cookies.
export function sameOrigin(req) {
  const site = req.headers['sec-fetch-site'];
  if (site === 'cross-site' || site === 'same-site') return false;
  const host = req.headers.host;
  const hostOf = (v) => { try { return new URL(v).host; } catch { return null; } };
  for (const h of ['origin', 'referer']) {
    if (req.headers[h]) return hostOf(req.headers[h]) === host;
  }
  return true;
}
