// Who is signed in, read from the q_user cookie the server sets next to the
// real (unreadable) session cookie. For drawing the page only: the server
// checks the real session on every request.
function read() {
  const m = document.cookie.match(/(?:^|; )q_user=([^;]*)/);
  if (!m) return null;
  try { const u = JSON.parse(decodeURIComponent(m[1])); return u && typeof u.id === 'string' ? u : null; } catch { return null; }
}
export const me = globalThis.document?.cookie === undefined ? null : read(); // { id, name, role, keep } or null

// Each person gets their own drawer in this browser's storage, so two people
// sharing a computer never see each other's work.
const GUEST = 'quotient:';
const drawer = (id) => `quotient:u:${id}:`;
export const NS = me ? drawer(me.id) : GUEST;
const isGuestKey = (k) => k.startsWith(GUEST) && !k.startsWith('quotient:u:');
const keysWhere = (test) => Object.keys(localStorage).filter(test);

// Moves work done before signing in into the new account's drawer.
export const guestHasWork = () => keysWhere((k) => isGuestKey(k) && /:(learn:(?!course)|tests:history|fc:mine|whiteboard:pages)/.test(k)).length > 0;
export function claimGuestWork(id) {
  for (const k of keysWhere(isGuestKey)) {
    const to = drawer(id) + k.slice(GUEST.length);
    if (localStorage.getItem(to) == null) localStorage.setItem(to, localStorage.getItem(k));
    localStorage.removeItem(k);
  }
}
export const forgetDrawer = (id) => keysWhere((k) => k.startsWith(drawer(id))).forEach((k) => localStorage.removeItem(k));

export async function signOut({ everywhere = false } = {}) {
  const { flush } = await import('./track.js');
  await flush().catch(() => {});
  const res = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: everywhere ? 'logoutAll' : 'logout' }) });
  if (!res.ok) throw new Error('Could not sign out. Check your connection and try again.');
  if (me && !me.keep) forgetDrawer(me.id); // "stay signed in" was off: treat as a shared computer
  location.href = '/';
}
