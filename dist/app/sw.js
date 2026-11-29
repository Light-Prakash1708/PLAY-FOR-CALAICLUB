// Service worker for the installed / repeat-visit game.
// The whole game lives inside index.html, so the page is fetched NETWORK-FIRST: anyone online always
// gets the latest deploy, and the cached copy is only used offline. Icons and the manifest are cache-first.
// 6ed0fdc87569 is replaced with a hash of the build, so every deploy ships a byte-different worker and the
// browser installs it straight away.
const BUILD = '6ed0fdc87569';
const CACHE = 'sky-strike-' + BUILD;
const LEGACY = 'sky-strike-v2-0';          // the old cache-first worker that kept serving stale versions
const SHELL = ['./', './index.html', './manifest.webmanifest', './assets/icons/icon-192.png', './assets/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const fromLegacy = keys.includes(LEGACY);
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
    // pages opened under the old worker never learn about updates on their own: reload them once, now
    if (fromLegacy) {
      const wins = await self.clients.matchAll({ type: 'window' });
      for (const w of wins) { try { w.navigate(w.url); } catch (_) {} }
    }
  })());
});

const isPage = (req, url) => req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html');

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // never touch other sites (peer server, APIs)
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) return;   // always live
  if (isPage(req, url)) {
    // network first; fall back to the cached page only when offline (or the network hangs for 6 s)
    e.respondWith((async () => {
      try {
        const res = await Promise.race([fetch(req, { cache: 'no-store' }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))]);
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); }
        return res;
      } catch (_) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
