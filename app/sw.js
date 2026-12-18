// Lichte service worker: de app opent ook zonder netwerk (bijv. in een studio zonder wifi).
// HTML: eerst netwerk, dan cache. Bestanden met ?v=: uit de cache (nieuwe versie = nieuwe URL).
const V = '54';
const CACHE = 'timbrescope-' + V;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png?v=3', 'icon-192.png?v=3', 'icon-512.png',
  'app.css?v=' + V, 'i18n.js?v=' + V, 'app.js?v=' + V, 'library.js?v=' + V, 'analyse.js?v=' + V, 'tools.js?v=' + V, 'devices-ui.js?v=' + V,
  ...['en', 'de', 'fr', 'es', 'ja', 'pt'].map(l => 'lang/' + l + '.js?v=' + V)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('timbrescope-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate' || !u.search) {
    // netwerk eerst, zodat een update meteen zichtbaar is
    e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  })));
});
