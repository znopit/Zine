// Always ask GitHub for the newest copy first (bypassing its 10-minute cache);
// the cache is only the offline copy. Bump VERSION with each release.
const VERSION = 'zine-v3.3';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/parse.js', 'manifest.webmanifest',
  'fonts/InterTight.woff2', 'fonts/Inter.woff2',
  'img/grain.png', 'img/home.webp', 'img/eng-top.webp', 'img/gaz-top.webp', 'img/flip-bg.webp', 'img/tile.webp',
  'img/zip-cape.webp', 'img/shoe.webp', 'img/mandrake2.webp', 'img/eon2.webp', 'img/envelope.webp',
  'js/layers.js', 'img/sheet1.webp', 'img/sheet2.webp', 'img/eon.webp', 'img/leg1.webp', 'img/leg2.webp', 'img/tail.webp', 'img/blink-zoi.webp', 'img/blink-zoi2.webp', 'img/blink-jup.webp', 'img/blink-juno.webp', 'img/eyes-press.webp', 'img/yawn-zoi.webp',
  'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'no-cache' }).then(r => r.ok && c.put(f, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // pictures and fonts: straight from the offline copy (a new VERSION re-downloads them all on install)
  if (/\/(img|fonts)\//.test(new URL(req.url).pathname)) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => { if (n.ok) { const c = n.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return n; })));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
