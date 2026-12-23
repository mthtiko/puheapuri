/* Nosta versionumeroa aina, kun jokin tiedosto muuttuu. */
var PREFIX = 'puheapuri-', CACHE = PREFIX + '5';
var FILES = ['./', './index.html', './style.css', './theme.js', './lang.js', './speech.js', './app.js', './manifest.webmanifest', './icons/180.png', './icons/192.png', './icons/512.png', './icons/maskable.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (u) { return new Request(u, { cache: 'reload' }); })); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || r.url.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(r.mode === 'navigate' ? './index.html' : r, { ignoreSearch: true });
  }).then(function (hit) { return hit || fetch(r); }));
});
