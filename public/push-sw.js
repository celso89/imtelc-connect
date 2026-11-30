// Notificações push do IMTELC Connect (carregado pelo /sw.js)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'IMTELC Connect', body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some(w => w.focused && w.visibilityState === 'visible')) return; // já estás a ver a app
    await self.registration.showNotification(d.title || 'IMTELC Connect', {
      body: d.body || '', tag: d.tag || 'imtelc', renotify: true, vibrate: [200, 100, 200],
      icon: '/img/apple-touch-icon.png', badge: '/img/favicon.png', data: { url: d.url || '/' }
    });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.length) return wins[0].focus();
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || '/');
  })());
});
