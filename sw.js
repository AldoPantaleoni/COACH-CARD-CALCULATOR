'use strict';
const PREFIX = 'coach-card-beta:' + new URL(self.registration.scope).pathname + ':';
const CACHE = PREFIX + '__BUILD_HASH__';
const ASSETS = __APP_ASSETS__.map(path => new URL(path, self.registration.scope).href);
const INDEX = new URL('./index.html', self.registration.scope).href;
const ROOT = new URL('./', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(ASSETS))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const address = url.href;
  if (!ASSETS.includes(address)) return;
  if (request.mode === 'navigate' && (address === ROOT || address === INDEX)) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) return response;
      return caches.open(CACHE).then(cache => cache.match(INDEX)).then(cached => cached || response);
    }).catch(() => caches.open(CACHE).then(cache => cache.match(INDEX))));
    return;
  }
  // Only application files are cached. Project data, backups and POSTs never enter this cache.
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(address);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(address, response.clone());
    return response;
  }));
});
