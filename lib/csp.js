// Security headers for local dev (server.js) and production (vercel.json is
// generated to match: run `npm run sync-headers`).
//
// Scripts may only come from this site, from the exact library files we use on
// jsDelivr (pinned versions, and checked with integrity hashes in the pages),
// and from apis.google.com, which Firebase needs for the sign-in popup. Inline
// scripts are blocked, so injected markup can't run code.
// connect-src lists the libraries and fonts too: public/sw.js saves them for offline use.
const LIBS = ['katex@0.19.4/', 'mathjs@15.3.0/', 'pdfjs-dist@4.10.38/'].map((p) => `https://cdn.jsdelivr.net/npm/${p}`);
const lib = (...i) => i.map((k) => LIBS[k]).join(' ');

const csp = (extraConnect = '') => [
  "default-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com ${lib(0)}`,
  `font-src 'self' data: https://fonts.gstatic.com ${lib(0)}`,
  `script-src 'self' https://apis.google.com ${lib(0, 1, 2)}`,
  `worker-src 'self' blob: ${lib(2)}`,
  'frame-src https://*.firebaseapp.com',
  `connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://fonts.googleapis.com https://fonts.gstatic.com ${lib(0, 1, 2)}${extraConnect}`
].join('; ');

export const headers = ({ authEmulator = '' } = {}) => ({
  'Content-Security-Policy': authEmulator
    ? csp(` http://${authEmulator}`).replace('frame-src', `frame-src http://${authEmulator}`)
    : csp(),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // The sign-in popup has to be able to report back, so "allow-popups".
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), payment=(), usb=()'
});
