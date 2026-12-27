// Turns a handler into a request handler that works the same on Vercel and in
// server.js (Express). A route is { run, bucket, auth }:
//   run(ctx)  returns the JSON to send
//   bucket    rate limit to apply (see guard.js)
//   auth      true: signed in; 'student' or 'teacher': signed in with that role
import { HttpError, clientIp, limit, sameOrigin } from './guard.js';
import { loadUser, hasSession, clearCookies } from './session.js';

async function readJson(req, max) {
  const type = String(req.headers['content-type'] || '');
  if (Number(req.headers['content-length'] || 0) > max) throw new HttpError(413, 'That is too large to send.');
  let raw = req.body; // Vercel has already read it; Express leaves the stream
  if (raw === undefined) {
    const chunks = [];
    let size = 0;
    for await (const c of req) { size += c.length; if (size > max) throw new HttpError(413, 'That is too large to send.'); chunks.push(c); }
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (raw == null || raw === '') return {};
  if (!type.startsWith('application/json')) throw new HttpError(415, 'Send JSON.');
  if (typeof raw === 'string') raw = JSON.parse(raw);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, 'Send a JSON object.');
  return raw;
}

export function endpoint(routes, { maxBytes = 200_000 } = {}) {
  return async function handler(req, res) {
    const send = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(data)); };
    res.setHeader('Cache-Control', 'no-store');
    const ctx = {
      req, method: req.method, query: req.query || {}, body: {}, user: null, ip: clientIp(req),
      secure: !!process.env.VERCEL || process.env.NODE_ENV === 'production',
      setCookie(c) { res.setHeader('Set-Cookie', [].concat(res.getHeader('Set-Cookie') || [], c)); }
    };
    try {
      const route = Object.hasOwn(routes, req.method) ? routes[req.method] : null;
      if (!route) { res.setHeader('Allow', Object.keys(routes).join(', ')); throw new HttpError(405, 'Method not allowed.'); }
      if (!sameOrigin(req)) throw new HttpError(403, 'Cross-origin requests are not allowed.');
      ctx.user = await loadUser(ctx);
      if (!ctx.user && hasSession(ctx)) clearCookies(ctx); // expired or revoked
      if (route.auth && !ctx.user) throw new HttpError(401, 'Sign in to do that.');
      if (typeof route.auth === 'string' && ctx.user.role !== route.auth) throw new HttpError(403, `Only a ${route.auth} account can do that.`);
      await limit(route.bucket, { ip: ctx.ip, uid: ctx.user?.uid });
      if (req.method !== 'GET') {
        try { ctx.body = await readJson(req, maxBytes); } catch (e) { throw e.status ? e : new HttpError(400, 'That request could not be read.'); }
      }
      send(200, await route.run(ctx));
    } catch (err) {
      if (!err.status) console.error(err);
      send(err.status || 500, { error: err.status ? err.message : 'Something went wrong on the server.' });
    }
  };
}
