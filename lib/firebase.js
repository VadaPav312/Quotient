// Checks Firebase ID tokens. Firebase runs the actual sign-in (Google,
// Microsoft, email and password, reset emails); we only need its signed proof
// of who the person is, so no service account or secret key is required.
import { createRemoteJWKSet, jwtVerify, decodeJwt } from 'jose';
import { HttpError } from './guard.js';

const env = (k) => (process.env[k] || '').trim();
const PROVIDERS = new Set(['password', 'google.com', 'microsoft.com']);

// Local testing without a Firebase project (npm run dev:auth). The emulator's
// tokens are unsigned, so this can never be switched on in production.
export const emulator = () => (process.env.VERCEL || process.env.NODE_ENV === 'production' ? '' : env('FIREBASE_AUTH_EMULATOR_HOST'));

// These three values are public by design: they name the project, nothing more.
export function publicConfig() {
  const projectId = env('FIREBASE_PROJECT_ID'), apiKey = env('FIREBASE_API_KEY');
  if (!projectId || !apiKey) return null;
  return { apiKey, projectId, authDomain: env('FIREBASE_AUTH_DOMAIN') || `${projectId}.firebaseapp.com`, ...(env('FIREBASE_MICROSOFT') === 'on' ? { microsoft: true } : {}), ...(emulator() ? { emulator: `http://${emulator()}` } : {}) };
}

let keys;
export async function verifyIdToken(token, { maxAge = 3600 } = {}) {
  const cfg = publicConfig();
  if (!cfg) throw new HttpError(503, 'Sign-in is not set up yet: add the FIREBASE_ keys.');
  const expect = { issuer: `https://securetoken.google.com/${cfg.projectId}`, audience: cfg.projectId };
  const now = Date.now() / 1000;
  let c;
  try {
    if (typeof token !== 'string' || token.length > 8000) throw new Error('bad token');
    if (emulator()) {
      c = decodeJwt(token);
      if (c.iss !== expect.issuer || c.aud !== expect.audience || !(c.exp > now)) throw new Error('bad emulator token');
    } else {
      keys ||= createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
      ({ payload: c } = await jwtVerify(token, keys, { ...expect, algorithms: ['RS256'], clockTolerance: 10 }));
    }
    if (typeof c.sub !== 'string' || !/^[\w-]{1,128}$/.test(c.sub)) throw new Error('bad subject');
  } catch (e) {
    console.warn('ID token rejected:', e.message);
    throw new HttpError(401, 'That sign-in could not be verified. Try again.');
  }
  const provider = c.firebase?.sign_in_provider;
  if (!PROVIDERS.has(provider)) throw new HttpError(403, 'That way of signing in is not supported.');
  if (!(c.auth_time <= now + 60) || now - c.auth_time > maxAge) throw new HttpError(401, 'For your security, sign in again to continue.');
  return { uid: c.sub, email: String(c.email || '').toLowerCase().slice(0, 254), emailVerified: c.email_verified === true, name: String(c.name || ''), provider };
}

export async function deleteFirebaseUser(idToken) {
  const cfg = publicConfig();
  const base = emulator() ? `http://${emulator()}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
  const res = await fetch(`${base}/v1/accounts:delete?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken })
  });
  if (!res.ok) throw new Error(`Firebase delete failed: ${res.status}`);
}
