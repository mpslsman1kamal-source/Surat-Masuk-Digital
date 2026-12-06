/* Service worker — shell offline. Panggilan ke GAS/Google TIDAK pernah di-cache. */
const VER = 'smd-v1.0.0';
const SHELL = ['./', './index.html', './css/style.css', './js/config.js', './js/ui.js', './js/api.js', './js/app.js', './js/pages1.js', './js/pages2.js', './js/main.js', './manifest.json', './icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // GAS, Google, CDN → langsung jaringan
  e.respondWith(caches.open(VER).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;                      // stale-while-revalidate
  }));
});
