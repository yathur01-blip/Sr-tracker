const CACHE_NAME = 'sr-tracker-cache-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './service-worker.js'
];

// Install: cache app shell
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(k => { if (k !== CACHE_NAME) return caches.delete(k); })
    ))
  );
  self.clients.claim();
});

// Fetch: network-first for navigation, cache-first for assets
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  // navigation requests -> try network then fallback to cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(resp => {
        // update cache
        caches.open(CACHE_NAME).then(cache => cache.put(req, resp.clone()));
        return resp;
      }).catch(()=> caches.match('./index.html'))
    );
    return;
  }

  // other requests: cache-first
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(resp => {
        // only cache GET responses
        if (req.method === 'GET' && resp && resp.status === 200) {
          caches.open(CACHE_NAME).then(cache => cache.put(req, resp.clone()));
        }
        return resp;
      });
    })
  );
});