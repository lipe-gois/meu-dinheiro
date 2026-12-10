const CACHE_PREFIX = 'meu-dinheiro-offline-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const OFFLINE_PAGE = '/offline.html';
const OFFLINE_ICON = '/icons/meu-dinheiro-192.png';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([OFFLINE_PAGE, OFFLINE_ICON].map((path) =>
      new Request(path, { cache: 'reload', credentials: 'omit', redirect: 'error' }),
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.destination === 'image' && url.pathname === OFFLINE_ICON && !url.search) {
    event.respondWith(caches.match(OFFLINE_ICON, { cacheName: CACHE_NAME })
      .then((cached) => cached ?? fetch(request)));
    return;
  }

  // Auth callbacks, API calls and server actions stay with the browser.
  if (request.mode !== 'navigate' || /^\/(?:api|auth)(?:\/|$)/.test(url.pathname)) return;

  // Never store an HTML response that may contain account information.
  event.respondWith(fetch(request).catch(async () =>
    await caches.match(OFFLINE_PAGE, { cacheName: CACHE_NAME }) ?? Response.error(),
  ));
});
