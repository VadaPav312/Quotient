// The sign-in step only. Firebase confirms who someone is, our server turns
// that into its own session, and then Firebase is signed out again. Nothing
// about the account is kept by Firebase in this browser.
import { initializeApp } from '../vendor/firebase-app.js';
import {
  initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, OAuthProvider,
  signInWithPopup, signInWithCredential, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut
} from '../vendor/firebase-auth.js';

import { inApp, tellApp } from './ui.js';

export function firebase(config) {
  const { emulator, microsoft, ...app } = config;
  const auth = initializeAuth(initializeApp(app), { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  if (emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
  const popup = (p) => { p.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, p); };
  return {
    // Google doesn't allow its sign-in inside an app's web view, so the iOS app
    // runs it in the system's sheet and hands back Google's signed token.
    google: async () => (inApp ? signInWithCredential(auth, GoogleAuthProvider.credential(await tellApp({ type: 'google' }))) : popup(new GoogleAuthProvider())),
    microsoft: () => popup(new OAuthProvider('microsoft.com')),
    password: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
    create: (email, pw) => createUserWithEmailAndPassword(auth, email, pw),
    reset: (email) => sendPasswordResetEmail(auth, email),
    verify: () => sendEmailVerification(auth.currentUser),
    get user() { return auth.currentUser; },
    async token(fresh = false) { if (fresh) await auth.currentUser.reload(); return auth.currentUser.getIdToken(fresh); },
    out: () => signOut(auth)
  };
}

const TEXT = {
  'invalid-credential': 'That email and password don\'t match. Check them, or reset your password.',
  'wrong-password': 'That email and password don\'t match. Check them, or reset your password.',
  'user-not-found': 'That email and password don\'t match. Check them, or reset your password.',
  'invalid-email': 'That email address doesn\'t look right.',
  'email-already-in-use': 'That email already has an account. Sign in instead, or use the Google button if that\'s how you started.',
  'weak-password': 'Use a longer password: at least 8 characters.',
  'password-does-not-meet-requirements': 'That password is too weak. Use at least 8 characters, with letters and numbers.',
  'too-many-requests': 'Too many tries. Wait a few minutes, or reset your password.',
  'user-disabled': 'This account has been turned off.',
  'popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'account-exists-with-different-credential': 'That email already has an account made another way. Sign in the way you did the first time.',
  'network-request-failed': 'Could not reach the sign-in service. Check your connection. Some school networks block it.',
  'operation-not-allowed': 'That way of signing in isn\'t turned on for this site yet.',
  'unauthorized-domain': 'This web address isn\'t approved for sign-in yet. The site owner has to add it in Firebase.',
  'admin-restricted-operation': 'New accounts are turned off right now.'
};
// A sentence for the person, or '' when they simply closed the window.
export function authError(e) {
  if (inApp && /cancelled/.test(e?.message || e)) return '';
  const code = String(e?.code || '').replace('auth/', '');
  if (/^(popup-closed-by-user|cancelled-popup-request|user-cancelled)$/.test(code)) return '';
  if (TEXT[code]) return TEXT[code];
  if (!code) return e?.message || 'Something went wrong. Try again.';
  console.warn('Sign-in failed:', code);
  return 'Sign-in didn\'t work. Try again in a moment.';
}
