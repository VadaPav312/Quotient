// Account settings: name, password, sessions, a copy of your data, deletion.
import { initPage, $, h, icon, esc, toast, modal, confirmDialog } from '../ui.js';
import { api } from '../api.js';
import { signOut, forgetDrawer } from '../session.js';

initPage('account');
const view = $('#view');
const WAYS = { 'google.com': 'Google', 'microsoft.com': 'Microsoft', password: 'Email and password' };
let user, config, fb, mod;
const firebase = async () => { mod ||= await import('../firebase.js'); return (fb ||= mod.firebase(config)); };
async function press(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) { const t = mod ? mod.authError(e) : e.message; if (t) toast(t, 'bad', 5000); } finally { btn.disabled = false; }
}

function render() {
  view.innerHTML = `<header class="page-head"><h1 class="display">Account</h1></header>
  <section class="card setting"><h2>Your name</h2><p class="muted">${user.role === 'teacher' ? 'Students see this when they join your class.' : 'Teachers of classes you join see this.'}</p><form class="row row-wrap" id="f-name"><input class="input" id="name" aria-label="Your name" maxlength="60" autocomplete="name" value="${esc(user.name)}"><button class="btn btn-primary">Save</button></form></section>
  <section class="card setting"><h2>Signing in</h2><dl class="facts"><div><dt>Email</dt><dd>${esc(user.email)}${user.verified ? '' : ' <span class="chip chip-warn">Not confirmed</span>'}</dd></div><div><dt>Method</dt><dd>${WAYS[user.provider] || esc(user.provider)}</dd></div><div><dt>Account type</dt><dd>${user.role === 'teacher' ? 'Teacher' : 'Student'}</dd></div></dl>
    <div class="row row-wrap">${user.provider === 'password' ? `<button class="btn" id="pw">${icon('mail')}Email me a password link</button>` : ''}<button class="btn" id="all">${icon('logout')}Sign out everywhere</button></div><p class="tip">Used a school or library computer? "Sign out everywhere" ends every open session, including this one.</p></section>
  <section class="card setting"><h2>Tour</h2><p class="muted">A one-minute look at what Quotient can do.</p><button class="btn" data-tour>Take the tour</button></section>
  <section class="card setting"><h2>Your data</h2><p class="muted">Get a copy of everything we store about you, as a JSON file.</p><button class="btn" id="export">${icon('download')}Download my data</button></section>
  <section class="card setting"><h2>Delete account</h2><p class="muted">${user.role === 'teacher' ? 'Deletes your account, your classes and your shared decks. Students keep their own work.' : 'Deletes your account, progress, test results and shared decks, and removes you from your classes.'} This can't be undone.</p><button class="btn danger" id="del">${icon('trash')}Delete my account</button></section>`;
  $('#f-name').addEventListener('submit', (e) => { e.preventDefault(); press($('button', e.target), async () => { ({ user } = await api('/api/account', { body: { action: 'profile', name: $('#name').value } })); toast('Saved.', 'good'); $('.acct-name')?.firstChild.replaceWith(user.name); }); });
  $('#pw')?.addEventListener('click', (e) => press(e.currentTarget, async () => { await (await firebase()).reset(user.email); toast('Sent. Check your email for the link.', 'good', 4000); }));
  $('#all').addEventListener('click', async (e) => { const b = e.currentTarget; if (await confirmDialog('Sign out everywhere?', 'Every computer and phone signed in to this account will be signed out.', 'Sign out')) press(b, () => signOut({ everywhere: true })); });
  $('#export').addEventListener('click', (e) => press(e.currentTarget, async () => {
    const d = await api('/api/account?export=1', { method: 'GET' });
    const url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    h(`<a href="${url}" download="quotient-data.json"></a>`).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }));
  $('#del').addEventListener('click', remove);
}

// Deleting asks for a fresh sign-in, so an unlocked laptop isn't enough.
async function remove() {
  const byPw = user.provider === 'password';
  const f = await firebase().catch((e) => { toast(e.message, 'bad'); });
  if (!f) return;
  await modal({
    title: 'Delete your account?', width: 460,
    body: `<form class="stack"><p class="muted">To make sure it's you, ${byPw ? 'enter your password' : `sign in with ${WAYS[user.provider]} once more`}. Then everything is deleted for good.</p>${byPw ? '<div class="field"><label for="dpw">Password</label><input class="input" type="password" id="dpw" autocomplete="current-password"></div>' : ''}<p class="form-error" role="alert" hidden></p><button class="btn btn-bad btn-lg btn-block">Delete everything</button></form>`,
    onMount: (el) => $('form', el).addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('.btn-bad', el), err = $('.form-error', el);
      b.disabled = true; err.hidden = true;
      try {
        await (byPw ? f.password(user.email, $('#dpw', el).value) : user.provider === 'google.com' ? f.google() : f.microsoft());
        await api('/api/account', { method: 'DELETE', body: { idToken: await f.token() } });
        forgetDrawer(user.uid);
        location.replace('/');
      } catch (x) { err.textContent = mod.authError(x); err.hidden = !err.textContent; b.disabled = false; }
    })
  });
}

async function boot() {
  try { ({ user, config } = await api('/api/auth', { method: 'GET' })); } catch (e) { view.innerHTML = `<div class="empty"><h3>Couldn't load your account</h3><p>${esc(e.message)}</p></div>`; return; }
  if (!user?.role) return location.replace('/login?next=/account');
  render();
}
boot();
