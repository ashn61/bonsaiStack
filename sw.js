/* Denge Kulesi — hizmet işçisi: oyunu çevrimdışı oynanır kılar.
 * Strateji: önce ağ (her zaman güncel sürüm), ağ yoksa önbellek. */
'use strict';

const ONBELLEK_ADI = 'denge-kulesi-v8';
const KABUK_DOSYALARI = [
  './',
  'index.html',
  'style.css',
  'oyun.js',
  'matter.min.js',
  'manifest.webmanifest',
  'simge.svg',
  'simge-192.png',
  'simge-512.png'
];

self.addEventListener('install', function (olay) {
  olay.waitUntil(
    caches.open(ONBELLEK_ADI).then(function (onbellek) {
      return onbellek.addAll(KABUK_DOSYALARI);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (olay) {
  olay.waitUntil(
    caches.keys().then(function (adlar) {
      return Promise.all(adlar.map(function (ad) {
        return ad === ONBELLEK_ADI ? null : caches.delete(ad);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (olay) {
  const istek = olay.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  olay.respondWith(
    // no-cache: tarayıcının HTTP önbelleğini atlayıp sunucuya sorar, eski sürüm takılı kalmaz
    fetch(istek, { cache: 'no-cache' }).then(function (yanit) {
      if (yanit && yanit.ok) {
        const kopya = yanit.clone();
        caches.open(ONBELLEK_ADI).then(function (onbellek) {
          onbellek.put(istek, kopya);
        });
      }
      return yanit;
    }).catch(function () {
      return caches.match(istek, { ignoreSearch: true }).then(function (onbellekteki) {
        return onbellekteki || caches.match('index.html');
      });
    })
  );
});
