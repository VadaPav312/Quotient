// Keeps Quotient working with no internet. Pages and code always come from the
// network when there is one, so nobody is stuck on an old version; the saved
// copy is only for when the network fails. Nothing from /api is ever saved.
const KEEP = 'quotient-1', FIXED = 'quotient-libs-1'; // FIXED: library files and fonts with a version in their address
const CDN = 'https://cdn.jsdelivr.net/npm/', LIBS = [`${CDN}katex@0.19.4/dist/katex.min.js`, `${CDN}mathjs@15.3.0/lib/browser/math.js`];
const SHEETS = [`${CDN}katex@0.19.4/dist/katex.min.css`, 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap'];
const fixed = (u) => u.origin === 'https://cdn.jsdelivr.net' || u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com';

async function save(cache, url) { const r = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (r.ok) await cache.put(url, r.clone()); return r; }
async function stock() {
  const [mine, libs] = await Promise.all([caches.open(KEEP), caches.open(FIXED)]);
  const list = await (await fetch('/assets/offline.json', { cache: 'no-cache' })).json(), jobs = list.map((u) => () => save(mine, u));
  for (const u of LIBS) if (!(await libs.match(u))) jobs.push(() => save(libs, u));
  for (const u of SHEETS) if (!(await libs.match(u))) jobs.push(async () => { // a style sheet, then the fonts it names
    const css = await (await save(libs, u)).text();
    await Promise.allSettled([...css.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g)].map((m) => save(libs, new URL(m[1], u).href)));
  });
  await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift());) await j().catch(() => {}); }));
}
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(stock().catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('quotient-') && ![KEEP, FIXED].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

const plain = (u) => u.origin + (u.pathname === '/' ? '/' : u.pathname.replace(/\.html$|\/$/, '')); // ?topic=… is the same page
self.addEventListener('fetch', (e) => {
  const { request: q } = e, u = new URL(q.url);
  if (q.method !== 'GET' || (u.origin === location.origin && u.pathname.startsWith('/api/'))) return;
  if (fixed(u)) { e.respondWith(caches.open(FIXED).then(async (c) => (await c.match(q.url)) || fetch(q).then((r) => { if (r.ok) c.put(q.url, r.clone()); return r; }))); return; }
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(q);
      if (r.ok && r.status === 200 && !r.redirected) { const copy = r.clone(); e.waitUntil(caches.open(KEEP).then((c) => c.put(plain(u), copy))); }
      return r;
    } catch (err) {
      const kept = await caches.match(plain(u));
      if (kept) return kept;
      throw err;
    }
  })());
});
