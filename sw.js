const CACHE_NAME = 'kasirkita-pos-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.png',
  './css/style.css',
  './css/print.css',
  './js/icons.js',
  './js/utils.js',
  './js/store.js',
  './js/receipt.js',
  './js/views/dashboard.js',
  './js/views/pos.js',
  './js/views/orders.js',
  './js/views/products.js',
  './js/views/finance.js',
  './js/views/contacts.js',
  './js/views/reports.js',
  './js/views/settings.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.url.includes('/api/')) return;
  // Network-first so local updates appear immediately, fallback to cache when offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
