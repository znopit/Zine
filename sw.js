// Network first, cache as the offline copy. Bump VERSION with each release.
const VERSION = 'zine-v1.1';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/parse.js', 'manifest.webmanifest',
  'fonts/InterTight.woff2', 'fonts/Inter.woff2', 'fonts/BagelFatOne.woff2',
  'img/grain.png', 'img/paper.png', 'img/zoi-head.webp', 'img/zoi-hands.webp', 'img/noa.webp', 'img/zip.webp', 'img/cat.webp', 'img/mandrake.webp',
  'img/moon.webp', 'img/hat.webp', 'img/star.webp', 'img/star-y.webp', 'img/envelope.webp', 'img/bagel.webp', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
