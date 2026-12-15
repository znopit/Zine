// Always ask GitHub for the newest copy first (bypassing its 10-minute cache);
// the cache is only the offline copy. Bump VERSION with each release.
const VERSION = 'zine-v2';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/parse.js', 'manifest.webmanifest',
  'fonts/InterTight.woff2', 'fonts/Inter.woff2', 'fonts/BagelFatOne.woff2',
  'img/grain.png', 'img/paper.png', 'img/poster.webp', 'img/white-cat.webp', 'img/cat-hat.webp', 'img/paw.webp', 'img/eon.webp',
  'img/zip.webp', 'img/horseshoe.webp', 'img/mandrake.webp', 'img/moon.webp', 'img/star-y.webp',
  'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'no-cache' }).then(r => r.ok && c.put(f, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
