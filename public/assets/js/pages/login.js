// Sign in, create an account, reset a password, and first-time setup.
import { initPage, inApp, animate, reduced, $, $$, h, icon, esc, toast, modal } from '../ui.js';
import { api } from '../api.js';
import { guestHasWork, claimGuestWork } from '../session.js';
import { G_LOGO, M_LOGO } from '../logos.js';
import { tourForNewAccount } from '../tour.js';

initPage('login');
const box = $('#auth');
const params = new URLSearchParams(location.search);
// Only paths on this site, so a link can't send people somewhere else.
const next = (() => { try { const u = new URL(params.get('next') || '/dashboard', location.origin); return u.origin === location.origin && !u.pathname.startsWith('/login') ? u.pathname + u.search + u.hash : '/dashboard'; } catch { return '/dashboard'; } })();

let fb = null, authError = (e) => e.message, user = null, remember = inApp, email = '';

function show(html) {
  box.innerHTML = html;
  if (!reduced) animate(box.children, { opacity: [0, 1], y: [10, 0], duration: 420, ease: 'outExpo' });
  const first = $('input:not([type=checkbox]):not([type=radio])', box);
  if (first && matchMedia('(hover: hover)').matches) first.focus();
}
function problem(text) {
  const el = $('.form-error', box);
  if (!el) { if (text) toast(text, 'bad'); return; }
  el.textContent = text;
  el.hidden = !text;
}
// Runs fn once, with every button off and the error line cleared.
async function busy(btn, fn) {
  const all = $$('button', box), was = btn.innerHTML;
  all.forEach((b) => { b.disabled = true; });
  btn.innerHTML = '<span class="loader"><i></i><i></i><i></i></span>';
  problem('');
  try { await fn(); } catch (e) { problem(authError(e)); } finally { all.forEach((b) => { b.disabled = false; }); btn.innerHTML = was; }
}
const pwField = (label, auto) => `<div class="field"><label for="pw">${label}</label><div class="pw"><input class="input" id="pw" type="password" autocomplete="${auto}" required ${auto === 'new-password' ? 'minlength="8" aria-describedby="pw-tip"' : ''}><button type="button" class="btn btn-ghost btn-sm" data-peek aria-pressed="false">Show</button></div></div>`;
const google = !inApp || globalThis.quotientGoogle; // the app needs its own Google client ID
let microsoft = false; // shown once it's switched on (FIREBASE_MICROSOFT)
const others = () => google ? `<div class="providers"><button class="btn btn-lg" data-p="google">${G_LOGO}Continue with Google</button>${inApp || !microsoft ? '' : `<button class="btn btn-lg" data-p="microsoft">${M_LOGO}Continue with Microsoft</button>`}</div><div class="or"><span>or with email</span></div>` : '';

function signIn(create = false) {
  document.title = `${create ? 'Create account' : 'Sign in'} · Quotient`;
  show(`<div><h1 class="display">${create ? 'Create your account' : 'Welcome back'}</h1><p class="muted">${create ? 'Your progress is saved and follows you to any computer.' : 'Sign in to pick up where you left off.'}</p></div>
    ${others()}
    <form class="stack" novalidate>
      <div class="field"><label for="email">Email</label><input class="input" id="email" type="email" autocomplete="email" required value="${esc(email)}"></div>
      ${pwField('Password', create ? 'new-password' : 'current-password')}
      ${create ? '<p class="tip" id="pw-tip">At least 8 characters. A few random words work well.</p>' : ''}
      <div class="row row-between"><label class="check"><input type="checkbox" id="remember" ${remember ? 'checked' : ''}><span>Keep me signed in</span></label>${create ? '' : '<button type="button" class="link" data-go="forgot">Forgot password?</button>'}</div>
      <p class="form-error" role="alert" hidden></p>
      <button class="btn btn-primary btn-lg btn-block" type="submit">${create ? 'Create account' : 'Sign in'}</button>
    </form>
    <p class="muted center">${create ? 'Already have an account? <button class="link" data-go="signin">Sign in</button>' : 'New here? <button class="link" data-go="create">Create an account</button>'}</p>
    ${inApp ? '' : '<p class="tip center">On a shared or school computer, leave "Keep me signed in" off.</p>'}`);
  $('form', box).addEventListener('submit', (e) => {
    e.preventDefault();
    const pw = $('#pw').value;
    email = $('#email').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { problem('Enter your email address.'); return $('#email').focus(); }
    if (!pw) { problem('Enter your password.'); return $('#pw').focus(); }
    if (create && pw.length < 8) { problem('Use at least 8 characters for your password.'); return $('#pw').focus(); }
    busy($('[type=submit]', box), async () => {
      if (create) { await fb.create(email, pw); await fb.verify().catch(() => {}); } else await fb.password(email, pw);
      await finish();
    });
  });
}
function forgot() {
  show(`<div><h1 class="display">Reset your password</h1><p class="muted">We'll email you a link to choose a new one.</p></div>
    <form class="stack" novalidate><div class="field"><label for="email">Email</label><input class="input" id="email" type="email" autocomplete="email" value="${esc(email)}"></div>
    <p class="form-error" role="alert" hidden></p><button class="btn btn-primary btn-lg btn-block" type="submit">Send the link</button></form>
    <p class="center"><button class="link" data-go="signin">Back to sign in</button></p>`);
  $('form', box).addEventListener('submit', (e) => {
    e.preventDefault();
    email = $('#email').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return problem('Enter your email address.');
    busy($('[type=submit]', box), async () => {
      // Never say whether the address has an account.
      await fb.reset(email).catch((err) => { if (err.code !== 'auth/user-not-found') throw err; });
      show(`<div><span class="big-icon">${icon('mail')}</span><h1 class="display">Check your email</h1><p class="muted">If <b>${esc(email)}</b> has an account with a password, a reset link is on its way. It can take a few minutes, and it may land in spam. School email systems sometimes block it.</p><p class="muted" style="margin-top:10px">If you signed up with Google${microsoft ? ' or Microsoft' : ''}, you have no password here. ${google ? 'Use that button instead.' : 'Sign in on the website instead.'}</p></div><button class="btn btn-lg btn-block" data-go="signin">Back to sign in</button>`);
    });
  });
}

// Firebase says yes → our server starts the session.
async function finish() {
  ({ user } = await api('/api/auth', { body: { action: 'login', idToken: await fb.token(), remember } }));
  if (!user.role) return setup();
  await done();
}
async function done() {
  await fb?.out().catch(() => {});
  if (user.role === 'student' && guestHasWork() && await modal({ title: 'Bring your work along?', width: 440, body: '<p class="muted">This browser has math work from before you signed in. If it\'s yours, add it to your account. If someone else uses this computer, leave it.</p>', actions: [{ label: 'It isn\'t mine', value: false, cls: 'btn-ghost' }, { label: 'Add it to my account', value: true, cls: 'btn-primary' }] })) {
    claimGuestWork(user.uid);
    localStorage.setItem(`quotient:u:${user.uid}:sync:push`, '1');
  }
  location.replace(next);
}

function setup(role = '') {
  document.title = 'Set up your account · Quotient';
  show(`<div><h1 class="display">One last thing</h1><p class="muted">Tell us who you are, so you see the right page.</p></div>
    <form class="stack" novalidate>
      <fieldset class="roles"><legend class="label">I am a</legend>
        ${[['student', 'Student', 'Learn, practice and see how you\'re doing.'], ['teacher', 'Teacher', 'Make classes and see how your students are doing.']].map(([v, l, d]) => `<label class="role"><input type="radio" name="role" value="${v}" ${v === role ? 'checked' : ''}><span><b>${l}</b><small>${d}</small></span></label>`).join('')}
      </fieldset>
      <div class="field"><label for="name">Your name</label><input class="input" id="name" autocomplete="name" maxlength="60" value="${esc(user.name)}"><p class="tip" id="name-tip">Your teacher sees this if you join a class.</p></div>
      <label class="check top"><input type="checkbox" id="agree"><span>I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>, and I'm 13 or older, or my school or parent said I may use this.</span></label>
      <p class="form-error" role="alert" hidden></p>
      <button class="btn btn-primary btn-lg btn-block" type="submit">Finish</button>
    </form>
    <p class="tip center">Signed in as ${esc(user.email)}. <button class="link" id="other">Use a different account</button></p>`);
  const tip = () => { const r = $('[name=role]:checked', box)?.value; $('#name-tip').textContent = r === 'teacher' ? 'Students see this when they join your class, for example "Ms. Rivera".' : 'Your teacher sees this if you join a class.'; };
  $('.roles', box).addEventListener('change', tip);
  tip();
  $('#other').addEventListener('click', async () => { await api('/api/auth', { body: { action: 'logout' } }).catch(() => {}); location.reload(); });
  $('form', box).addEventListener('submit', (e) => {
    e.preventDefault();
    const r = $('[name=role]:checked', box)?.value, name = $('#name').value.trim();
    if (!r) return problem('Choose student or teacher.');
    if (name.length < 2) { problem('Enter your name.'); return $('#name').focus(); }
    if (!$('#agree').checked) return problem('Please tick the box to agree before you continue.');
    if (r === 'teacher' && !user.verified) return verify(name);
    busy($('[type=submit]', box), () => saveSetup(r, name));
  });
}
async function saveSetup(role, name) {
  ({ user } = await api('/api/account', { body: { action: 'setup', role, name, agree: true } }));
  tourForNewAccount(user.uid);
  await done();
}
// Teachers can see student work, so their email has to be real.
function verify(name) {
  show(`<div><span class="big-icon">${icon('mail')}</span><h1 class="display">Confirm your email</h1><p class="muted">Teachers can see student work, so we check that your email is yours. Open the link we sent to <b>${esc(user.email)}</b>, then come back to this page.</p></div>
    <p class="form-error" role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" id="ok">I opened the link</button>
    <button class="btn btn-lg btn-block" id="again">Send it again</button>
    <p class="tip center">Nothing there? Look in spam. If your school blocks it, ${google ? `sign in with Google${microsoft ? ' or Microsoft' : ''} instead` : 'use a personal email instead'}. <button class="link" id="back">Go back</button></p>`);
  $('#back').addEventListener('click', () => setup('teacher'));
  const signedIn = () => { if (fb.user) return true; toast('Sign in once more to finish.'); email = user.email; signIn(); return false; };
  $('#again').addEventListener('click', (e) => { if (signedIn()) busy(e.currentTarget, async () => { await fb.verify(); toast('Sent. It can take a few minutes.', 'good'); }); });
  $('#ok').addEventListener('click', (e) => {
    if (signedIn()) busy(e.currentTarget, async () => {
      ({ user } = await api('/api/auth', { body: { action: 'login', idToken: await fb.token(true), remember } }));
      if (!user.verified) return problem('Not confirmed yet. Open the link in the email first.');
      await saveSetup('teacher', name);
    });
  });
}

box.addEventListener('change', (e) => { if (e.target.id === 'remember') remember = e.target.checked; });
box.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]')?.dataset.go, p = e.target.closest('[data-p]'), peek = e.target.closest('[data-peek]');
  if ($('#email') && go) email = $('#email').value.trim();
  if (go === 'signin') signIn();
  if (go === 'create') signIn(true);
  if (go === 'forgot') forgot();
  if (p) busy(p, async () => { await fb[p.dataset.p](); await finish(); });
  if (peek) { const i = $('#pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; peek.textContent = on ? 'Hide' : 'Show'; peek.setAttribute('aria-pressed', on); }
});

async function boot() {
  let info;
  try { info = await api('/api/auth', { method: 'GET' }); } catch (e) {
    show(`<div><h1 class="display">Can't connect</h1><p class="muted">${esc(e.message)}</p></div><button class="btn btn-lg btn-block" id="retry">Try again</button>`);
    return $('#retry').addEventListener('click', boot);
  }
  user = info.user;
  if (user?.role) return location.replace(next);
  if (!info.config) return show(`<div><h1 class="display">Accounts are coming soon</h1><p class="muted">Sign-in isn't set up on this site yet. Everything else works without an account, and your progress is saved in this browser.</p></div><a class="btn btn-primary btn-lg btn-block" href="/learn">Go to Learn</a>`);
  // Loaded only here, so other pages never wait for it.
  const mod = await import('../firebase.js');
  authError = mod.authError;
  microsoft = !!info.config.microsoft;
  fb ||= mod.firebase(info.config);
  if (user) setup(); else signIn(params.has('new'));
}
boot();
