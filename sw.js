// Code (html/css/js) is always fetched fresh first, so a new version arrives on the next open; the cache is only the offline copy.
// Pictures and fonts live in a separate cache that survives new versions, keyed by ?a=<art version>, so an update
// downloads only a few small files instead of every picture. Bump VERSION with each release; bump ART_V (app.js + app.css) when the art changes.
const VERSION = 'zine-v5.2';
const ART = 'zine-art';
const CORE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/parse.js', 'js/layers.js', 'js/lesson.js', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(f => fetch(f, { cache: 'no-cache' }).then(r => r.ok && c.put(f, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== ART).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const isArt = url => /\/(img|fonts)\//.test(url.pathname);
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (isArt(url)) {
    e.respondWith(caches.open(ART).then(c => c.match(req).then(r => r || fetch(req).then(n => { if (n.ok) c.put(req, n.clone()); return n; }))));
    return;
  }
  // code: ask the network first, but if it hasn't answered in 1.2 s, open from the offline copy (the fresh one is still saved for next time)
  const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; });
  const cached = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.respondWith(new Promise(resolve => {
    let done = false; const give = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => cached().then(give), 1200);
    net.then(r => { clearTimeout(t); give(r); }).catch(() => { clearTimeout(t); cached().then(r => r ? give(r) : resolve(Response.error())); });
  }));
  e.waitUntil(net.catch(() => {}));
});
// the page hands over every picture it may need (both colour modes), so the app also works offline;
// copies from older art versions are thrown away
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'art') return;
  const want = new Set(e.data.urls.map(u => new URL(u, self.registration.scope).href));
  e.waitUntil(caches.open(ART).then(async c => {
    for (const k of await c.keys()) { const u = new URL(k.url); if (u.searchParams.get('a') && u.searchParams.get('a') !== e.data.v) await c.delete(k); }
    for (const u of want) { if (!(await c.match(u))) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) {} } }
  }));
});
