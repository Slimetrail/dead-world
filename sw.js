'use strict';
var VERSION = '0.8.1';
var CACHE = 'dead-world-' + VERSION;
var FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'src/boot.js', 'src/splash-sharp.js', 'src/sim.js', 'src/chunks.js', 'src/raster.js', 'src/sprites.js', 'src/rooms.js', 'src/life.js', 'src/look.js', 'src/ticker-lines.js', 'src/ticker.js',
  'src/tutorial-lines.js', 'src/gestures.js', 'src/layout.js', 'src/app.js', 'src/startflow.js', 'src/pwa.js',
  'slimesplash/splash.js', 'slimesplash/splash.css', 'slimesplash/logo3-neon-chosen-v1.jpg', 'slimesplash/logo-sound-3-neon-glow.mp3',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];
self.addEventListener('install', function (e) {

  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('dead-world-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data && e.data.type === 'VERSION' && e.ports && e.ports[0]) e.ports[0].postMessage({ version: VERSION });
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\/version\.json$/.test(url.pathname)) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return c.match('index.html').then(function (h) { return h || fetch(req); });
      return fetch(req);
    });
  }));
});

