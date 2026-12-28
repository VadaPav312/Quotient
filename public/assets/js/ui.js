// Shared UI: nav, page transitions, motion helpers, toasts, modals, tabs,
// and local persistence. Every page imports this.
import { animate, stagger, spring as makeSpring, utils } from '../vendor/anime.js';
import { me, NS, signOut } from './session.js';

export { animate, stagger, utils, me };
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const spring = (o = {}) => makeSpring({ stiffness: 260, damping: 22, ...o });

// ── The iOS app shows these same pages (see ios/). It draws its own menu, and
// pages can ask it for things a phone does better. On the web this does nothing.
const phone = globalThis.webkit?.messageHandlers?.app;
export const inApp = !!phone && document.documentElement.classList.contains('in-app');
export const tellApp = (msg) => (inApp ? phone.postMessage(msg) : Promise.resolve(null));
if (inApp) tellApp({ type: 'user', id: me?.id || '' }).catch(() => {});

// ── Icons (24px grid, 1.6 stroke) ────────────────────────────────────────
const P = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  flame: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 .8-3.3 2-4.5.3 1.7 1.2 2.7 2.3 3C11 9 11 6 12 3z',
  bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6L13 3z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  play: 'M8 5.5v13l10.5-6.5L8 5.5z',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  flag: 'M6 21V4M6 4h11l-2 4 2 4H6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  upload: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  download: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  pen: 'M4 20l4-1L19 8l-3-3L5 16l-1 4zM14 7l3 3',
  marker: 'M15 4l5 5-9 9H6v-5l9-9zM4 21h7',
  eraser: 'M8 20h12M5.5 14.5 14 6l5 5-8.5 8.5H8.3L5.5 16.7a1.6 1.6 0 0 1 0-2.2z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  chevron: 'M9 6l6 6-6 6',
  chevronDown: 'M6 9l6 6 6-6',
  shuffle: 'M4 7h3c5 0 5 10 10 10h3M4 17h3c1.6 0 2.7-1 3.6-2.4M14 9.4C15 8 16 7 17 7h3M17 4l3 3-3 3M17 14l3 3-3 3',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  send: 'M5 12h13M12 5l7 7-7 7',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13',
  layers: 'M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  lightbulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  wand: 'M5 19 16 8M14 4v2M19 9h2M18 5l-1.5 1.5M10 4l.5 1.5M19 13l-1.5-.5',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',
  hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7c-2.5 0-4-1.2-5.4-3L2.8 15a1.5 1.5 0 0 1 2.3-2L8 15.5',
  square: 'M5 5h14v14H5z',
  circle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  line: 'M5 19 19 5',
  type: 'M5 6V4h14v2M12 4v16M9 20h6',
  file: 'M14 3H6v18h12V7l-4-4zM14 3v4h4',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5h.01',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  refresh: 'M20 11a8 8 0 0 0-14.7-4.4L4 8M4 4v4h4M4 13a8 8 0 0 0 14.7 4.4L20 16M20 20v-4h-4',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 13v4M8 21h8M9.5 17h5v4h-5z',
  chat: 'M4 5h16v11H9l-5 4V5z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
  users: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
  chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  logout: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  fn: 'M14 4h-1.5A2.5 2.5 0 0 0 10 6.5V20M7 10h6M14 13l5 6M19 13l-5 6',
  keypad: 'M5 3h14v18H5zM8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01'
};
export function icon(name, cls = '') {
  return `<svg class="${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name] || ''}"/></svg>`;
}

export const BRAND = 'Quotient';
const MARK = '<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="3.2" r="1.6"/><rect x="2" y="7.1" width="12" height="1.8" rx=".9"/><circle cx="8" cy="12.8" r="1.6"/></svg>';

// ── Escaping ─────────────────────────────────────────────────────────────
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// ── Local storage ────────────────────────────────────────────────────────
export const store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(NS + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch { /* quota */ } },
  del(key) { localStorage.removeItem(NS + key); }
};

store.del('stats'); // XP and streaks were removed; clear what older versions saved.

// ── Nav ──────────────────────────────────────────────────────────────────
export const PAGES = [
  ['learn', 'Learn', '/learn'],
  ['practice', 'Practice', '/practice'],
  ['whiteboard', 'Whiteboard', '/whiteboard'],
  ['calculator', 'Calculator', '/calculator'],
  ['tests', 'Tests', '/tests'],
  ['flashcards', 'Flashcards', '/flashcards'],
  ['import', 'Import', '/import'],
  ['live', 'Live', '/live']
];

const initials = (name) => String(name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const avatar = (name) => `<span class="avatar" aria-hidden="true">${esc(initials(name))}</span>`;
const HOME = me?.role === 'teacher' ? 'My classes' : 'My work';
function accountHtml(active) {
  if (!me) return `<a class="btn btn-sm${active === 'login' ? ' btn-ghost' : ''}" href="/login">Sign in</a>`;
  return `<a class="btn btn-sm nav-home" href="/dashboard">${HOME}</a><div class="acct"><button class="acct-btn" aria-haspopup="true" aria-expanded="false" aria-label="Account menu for ${esc(me.name)}">${avatar(me.name)}</button>
    <div class="acct-menu" hidden><p class="acct-name">${esc(me.name)}<span>${me.role === 'teacher' ? 'Teacher' : 'Student'}</span></p>
      <a href="/dashboard">${icon('chart')}${HOME}</a><a href="/account">${icon('settings')}Account settings</a><button data-tour>${icon('target')}Take the tour</button><button data-signout>${icon('logout')}Sign out</button></div></div>`;
}
function wireAccount(nav) {
  const btn = $('.acct-btn', nav), menu = $('.acct-menu', nav);
  if (!btn) return;
  const show = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open && !reduced) animate(menu, { opacity: [0, 1], y: [-6, 0], duration: 220, ease: 'outExpo' }); };
  btn.addEventListener('click', () => show(menu.hidden));
  document.addEventListener('click', (e) => { if (!e.target.closest('.acct')) show(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { show(false); btn.focus(); } });
  $('[data-signout]', menu).addEventListener('click', () => signOut().catch((e) => toast(e.message, 'bad')));
}

export function mountNav(active) {
  const nav = h(`
    <header class="nav">
      <div class="nav-inner">
        <a class="brand" href="/" aria-label="${BRAND} home"><span class="brand-mark">${MARK}</span>${BRAND}</a>
        <nav class="nav-links" aria-label="Main">
          <span class="nav-pill"></span>
          ${PAGES.map(([id, label, href]) => `<a class="nav-link${id === active ? ' active' : ''}" href="${href}" data-id="${id}">${label}</a>`).join('')}
        </nav>
        <div class="nav-right">
          ${accountHtml(active)}
          <button class="btn btn-ghost btn-icon nav-menu-btn" aria-label="Menu" aria-expanded="false">${icon('menu')}</button>
        </div>
      </div>
    </header>`);
  document.body.prepend(nav);
  wireAccount(nav);

  // Hover pill that glides between links.
  const links = $('.nav-links', nav);
  const pill = $('.nav-pill', nav);
  const moveTo = (a, instant) => {
    if (!a) { animate(pill, { opacity: 0, duration: 200 }); return; }
    const params = { x: a.offsetLeft, width: a.offsetWidth, opacity: 1 };
    if (instant || reduced) { utils.set(pill, params); return; }
    animate(pill, { ...params, duration: 380, ease: 'outExpo' });
  };
  const current = $('.nav-link.active', nav);
  if (current) requestAnimationFrame(() => moveTo(current, true));
  links.addEventListener('pointerover', (e) => { const a = e.target.closest('.nav-link'); if (a) moveTo(a); });
  links.addEventListener('pointerleave', () => moveTo(current));

  // Mobile menu
  const btn = $('.nav-menu-btn', nav);
  btn.addEventListener('click', () => {
    let menu = $('.mobile-menu');
    if (menu) { menu.remove(); btn.setAttribute('aria-expanded', 'false'); return; }
    menu = h(`<div class="mobile-menu">${PAGES.map(([, l, href]) => `<a href="${href}">${l}</a>`).join('')}<a href="${me ? '/dashboard' : '/login'}">${me ? HOME : 'Sign in'}</a></div>`);
    document.body.append(menu);
    btn.setAttribute('aria-expanded', 'true');
    animate(menu.children, { opacity: [0, 1], y: [16, 0], delay: stagger(35), duration: 500, ease: 'outExpo' });
  });
}

export function mountFooter() {
  document.body.append(h(`
    <footer class="footer"><div class="container footer-inner">
      <div class="row"><span class="brand-mark" style="width:20px;height:20px;border-radius:5px">${MARK}</span><span>${BRAND}: practice that shows its work.</span></div>
      <div class="row" style="gap:18px">${PAGES.map(([, l, href]) => `<a href="${href}">${l}</a>`).join('')}<a href="/why">See why</a><button class="link" data-tour>Take the tour</button><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
    </div></footer>`));
}

// ── Page transitions & entrance motion ───────────────────────────────────
export function initPage(active, { footer = false } = {}) {
  mountNav(active);
  if (footer) mountFooter();
  // Save the site for offline use once the page has settled.
  if ('serviceWorker' in navigator && isSecureContext) setTimeout(() => navigator.serviceWorker.register('/sw.js').catch(() => {}), 1500);
  addEventListener('offline', () => toast("You're offline. Lessons, practice and checking your work still work.", '', 5000));
  import('./tour.js').then((t) => t.maybeTour()).catch(() => {}); // first visit or new account
  document.addEventListener('click', (e) => { if (e.target.closest('[data-tour]')) import('./tour.js').then((t) => t.openTour()); });
  const main = $('main');

  // Entrance: anything marked data-reveal fades up, staggered in reading order,
  // and the rest reveal as they scroll into view.
  // Elements added later (client-rendered views) are picked up too.
  const io = reduced ? null : new IntersectionObserver((entries) => {
    const batch = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    if (!batch.length) return;
    batch.forEach((el) => io.unobserve(el));
    // CSS transitions on transform (hover cards) would lag behind each frame.
    batch.forEach((el) => { el.style.transition = 'none'; });
    animate(batch, { opacity: [0, 1], y: [18, 0], duration: 800, delay: stagger(60), ease: 'outExpo', onComplete: () => batch.forEach((el) => { el.style.transition = ''; }) });
  }, { rootMargin: '0px 0px -6% 0px' });
  const watch = (el) => {
    if (el.dataset.revealed) return;
    el.dataset.revealed = '1';
    if (reduced) el.style.opacity = 1; else io.observe(el);
  };
  $$('[data-reveal]').forEach(watch);
  new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches('[data-reveal]')) watch(n);
      n.querySelectorAll?.('[data-reveal]').forEach(watch);
    }
  }).observe(document.body, { childList: true, subtree: true });

  // Micro-interactions (pointer devices only, skipped for reduced motion).
  if (!reduced && matchMedia('(hover: hover)').matches) {
    // Magnetic buttons drift toward the cursor.
    document.addEventListener('pointermove', (e) => {
      const m = e.target.closest?.('.magnetic');
      if (!m) return;
      const r = m.getBoundingClientRect();
      animate(m, { x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 400, ease: 'outExpo' });
    });
    document.addEventListener('pointerout', (e) => {
      const m = e.target.closest?.('.magnetic');
      if (m && !m.contains(e.relatedTarget)) animate(m, { x: 0, y: 0, duration: 700, ease: spring({ stiffness: 180, damping: 11 }) });
    });
    // Hover cards tilt slightly in 3D.
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest?.('.card-hover, .idea, .deck-card');
      if (!c) return;
      const r = c.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(900px) rotateX(${(-dy * 3.5).toFixed(2)}deg) rotateY(${(dx * 4.5).toFixed(2)}deg) translateY(-2px)`;
    });
    document.addEventListener('pointerout', (e) => {
      const c = e.target.closest?.('.card-hover, .idea, .deck-card');
      if (c && !c.contains(e.relatedTarget)) c.style.transform = '';
    });
  }
  // Springy press on every button.
  if (!reduced) {
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest?.('.btn, .choice, .stage-tabs button');
      if (b && !b.disabled) animate(b, { scale: [1, 0.96], duration: 120, ease: 'outQuad' });
    });
    document.addEventListener('pointerup', () => {
      $$('.btn, .choice, .stage-tabs button').forEach((b) => { if (b.style.transform.includes('scale')) animate(b, { scale: 1, duration: 500, ease: spring({ stiffness: 300, damping: 12 }) }); });
    });
  }

  // Exit: fade the page before following internal links.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (reduced || !main) return;
    e.preventDefault();
    animate(main, { opacity: 0, y: -8, duration: 180, ease: 'inQuad', onComplete: () => { location.href = url.href; } });
  });
  // Restore after back/forward cache.
  window.addEventListener('pageshow', (e) => { if (e.persisted && main) utils.set(main, { opacity: 1, y: 0 }); });

  // Tactile press on every button.
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .choice');
    if (!b || b.disabled || reduced) return;
    animate(b, { scale: 0.965, duration: 90, ease: 'outQuad' });
    const up = () => { animate(b, { scale: 1, ease: spring() }); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointerup', up);
  });
}

// ── Toast ────────────────────────────────────────────────────────────────
export function toast(msg, type = 'info', ms = 2600) {
  let host = $('.toasts');
  if (!host) { host = h('<div class="toasts" role="status" aria-live="polite"></div>'); document.body.append(host); }
  const t = h(`<div class="toast ${type}"><span class="dot"></span><span>${esc(msg)}</span></div>`);
  host.append(t);
  animate(t, { opacity: [0, 1], y: [16, 0], scale: [0.96, 1], duration: 450, ease: 'outExpo' });
  setTimeout(() => animate(t, { opacity: 0, y: 8, duration: 250, ease: 'inQuad', onComplete: () => t.remove() }), ms);
}

// ── Modal ────────────────────────────────────────────────────────────────
export function modal({ title, body = '', actions = [], width = 520, onMount }) {
  return new Promise((resolve) => {
    const wrap = h(`
      <div class="modal-wrap" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-scrim"></div>
        <div class="modal" style="max-width:${width}px">
          <div class="modal-head"><h3>${esc(title)}</h3><button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close">${icon('x')}</button></div>
          <div class="modal-body">${body}</div>
          ${actions.length ? `<div class="modal-foot">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}
        </div>
      </div>`);
    document.body.append(wrap);
    const box = $('.modal', wrap);
    animate($('.modal-scrim', wrap), { opacity: [0, 1], duration: 250 });
    animate(box, { opacity: [0, 1], y: [24, 0], scale: [0.97, 1], duration: 500, ease: 'outExpo' });
    const close = (value) => {
      document.removeEventListener('keydown', onKey);
      animate($('.modal-scrim', wrap), { opacity: 0, duration: 200 });
      animate(box, { opacity: 0, y: 12, scale: 0.98, duration: 200, ease: 'inQuad', onComplete: () => wrap.remove() });
      resolve(value);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => {
      if (e.target.matches('.modal-scrim') || e.target.closest('[data-close]')) return close(null);
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const a = actions[+b.dataset.i];
      const v = a.value !== undefined ? a.value : (a.onClick ? a.onClick(wrap) : a.label);
      if (v !== false) close(v);
    });
    onMount?.(wrap, close);
    const first = $('input, textarea, select', box);
    if (first) setTimeout(() => first.focus(), 50);
  });
}
export const confirmDialog = (title, text, okLabel = 'Confirm', danger = false) =>
  modal({ title, body: `<p class="muted">${esc(text)}</p>`, width: 420, actions: [
    { label: 'Cancel', value: false, cls: 'btn-ghost' },
    { label: okLabel, value: true, cls: danger ? 'btn-bad' : 'btn-primary' }
  ] });

// ── Segmented control with a sliding pill ────────────────────────────────
export function segmented(el, onChange) {
  let pill = $('.seg-pill', el);
  if (!pill) { pill = h('<span class="seg-pill"></span>'); el.prepend(pill); }
  const place = (btn, instant) => {
    const params = { x: btn.offsetLeft - 3, width: btn.offsetWidth };
    if (instant || reduced) utils.set(pill, params);
    else animate(pill, { ...params, duration: 420, ease: 'outExpo' });
  };
  const select = (btn, fire = true, instant = false) => {
    $$('button', el).forEach((b) => b.classList.toggle('on', b === btn));
    place(btn, instant);
    if (fire) onChange?.(btn.dataset.value, btn);
  };
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.classList.contains('on')) select(b); });
  const initial = $('button.on', el) || $('button', el);
  requestAnimationFrame(() => select(initial, false, true));
  new ResizeObserver(() => { const on = $('button.on', el); if (on) place(on, true); }).observe(el);
  return { set: (value, fire = false) => { const b = $(`button[data-value="${value}"]`, el); if (b) select(b, fire); } };
}

// ── Misc motion helpers ──────────────────────────────────────────────────
export function enter(targets, opts = {}) {
  if (reduced) { utils.set(targets, { opacity: 1 }); return; }
  return animate(targets, { opacity: [0, 1], y: [opts.y ?? 14, 0], duration: opts.duration ?? 650, delay: stagger(opts.stagger ?? 45, { start: opts.delay ?? 0 }), ease: 'outExpo' });
}
export function shake(el) {
  if (reduced) return;
  animate(el, { x: [0, -8, 7, -5, 3, 0], duration: 420, ease: 'outQuad' });
}
export function pop(el) {
  if (reduced) return;
  animate(el, { scale: [0.85, 1], opacity: [0, 1], ease: spring({ stiffness: 320, damping: 16 }) });
}
export function countUp(el, to, { duration = 900, format = (v) => Math.round(v).toLocaleString() } = {}) {
  const o = { v: 0 };
  if (reduced) { el.textContent = format(to); return; }
  animate(o, { v: to, duration, ease: 'outExpo', onUpdate: () => { el.textContent = format(o.v); } });
}
export function setBar(barEl, frac) {
  const i = barEl.querySelector('i');
  const w = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  if (reduced) i.style.width = w; else animate(i, { width: w, duration: 600, ease: 'outExpo' });
}

// ── Sound: tiny synthesized blips (no audio files) ───────────────────────
let actx;
export function sound(kind) {
  if (inApp && (kind === 'good' || kind === 'bad')) tellApp({ type: 'feel', ok: kind === 'good' }).catch(() => {});
  if (store.get('muted', false)) return;
  try {
    actx = actx || new AudioContext();
    const notes = { good: [660, 880], bad: [220, 180], done: [523, 659, 784, 1047], tick: [1200] }[kind] || [440];
    notes.forEach((f, i) => {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = kind === 'bad' ? 'triangle' : 'sine';
      o.frequency.value = f;
      const t = actx.currentTime + i * 0.085;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kind === 'tick' ? 0.03 : 0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + 0.18);
    });
  } catch { /* audio not available */ }
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
export function copyText(text) {
  return navigator.clipboard.writeText(text).then(() => toast('Copied', 'good'), () => toast('Could not copy', 'bad'));
}
