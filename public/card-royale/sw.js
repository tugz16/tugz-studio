/* Offline cache: every asset is local, so the whole app plays with no connection. */
var V = 'card-royale-v5';
var ASSETS = ['index.html', 'style.css', 'manifest.json', 'icon.svg', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png', 'img/chris-point.webp', 'img/chris-welcome.webp', 'img/chris-thumbs.webp', 'img/chris-celebrate.webp', 'img/chris-shrug.webp', 'img/chris-crossed.webp', 'img/chris-cards.webp', 'voice/manifest.json', 'js/host.js',
  'js/core.js', 'js/solitaire.js', 'js/poker.js', 'js/lucky.js', 'js/jackpot.js', 'js/app.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return c.addAll(ASSETS).then(function () { return fetch('voice/manifest.json'); }).then(function (r) { return r.json(); })
      .then(function (list) { return c.addAll(list.map(function (f) { return 'voice/' + f; })); }).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* network first (so updates arrive when online), cache fallback when offline */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone(); caches.open(V).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
