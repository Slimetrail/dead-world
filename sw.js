'use strict';
var VERSION = '0.9.0';
var CACHE = 'dead-world-' + VERSION;
var FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'src/boot.js', 'src/splash-sharp.js', 'src/data-table.js', 'src/rng.js', 'src/rules-clock.js', 'src/rules-staffing.js', 'src/rules-power.js', 'src/rules-break.js', 'src/rules-tired.js', 'src/rules-grime.js', 'src/rules-food.js', 'src/rules-health.js', 'src/rules-storage.js', 'src/rules-mission.js', 'src/rules-world.js', 'src/rules-tribunal.js', 'src/rules-morale.js', 'src/rules-rooms.js', 'src/rules-research.js', 'src/rules-exile.js', 'src/rules-gear.js', 'src/rules-misc.js', 'src/names-data.js', 'src/rules-names.js', 'src/rules-actions.js', 'src/base-grid.js', 'src/camera.js', 'src/light.js', 'src/scenes.js', 'src/page-base.js', 'src/credits-data.js', 'src/credits.js', 'src/sound-flow.js', 'src/autostart.js', 'sound/dw-scr-credits_bed.ogg', 'sound/dw-scr-menu_loop.ogg', 'sound/dw-scr-logo_c.ogg', 'src/chunks.js', 'src/raster.js', 'src/sprites.js', 'src/rooms.js', 'src/life.js', 'src/look.js', 'src/ticker-lines.js', 'src/ticker.js',
  'src/panel-data.js', 'src/tutorial-lines.js', 'src/gestures.js', 'src/layout.js', 'src/app.js', 'src/startflow.js', 'src/pwa.js',
  'slimesplash/splash.js', 'slimesplash/splash.css', 'slimesplash/logo3-neon-chosen-v1.jpg', 'slimesplash/logo-sound-3-neon-glow.mp3',
  'roomart-r3/roomart-r3-atlas.js', 'roomart-r3/dw-roomart-r3.js', 'roomart-r3/roomart-r3-overview.js', 'roomart-r3/roomart-r3-normal.js', 'roomart-r3/roomart-r3-close.js',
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

