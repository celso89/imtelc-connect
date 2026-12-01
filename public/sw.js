const CACHE = 'imtelc-v5';
const SHELL = ['/', '/img/logo.png', '/img/icon-192.png', '/manifest.webmanifest', '/base.css', '/connect.css'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('imtelc-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || /^\/(api|socket\.io)(\/|$)/.test(u.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try { const r = await fetch(e.request); if (r.ok && r.type === 'basic') await cache.put(e.request,r.clone()).catch(() => {}); return r; }
    catch { return await cache.match(e.request) || (e.request.mode === 'navigate' && await cache.match('/')) || Response.error(); }
  })());
});
