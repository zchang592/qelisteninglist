// The build injects an exact allowlist of public files under this app's scope.
const scope = self.registration.scope;
const cacheName = 'music-odyssey-shell-' + VERSION;
const allowed = FILES.map((file) => new URL(file, scope).href);
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(allowed.map((url) => new Request(url, { cache: 'reload', credentials: 'omit' }))),
      ),
  );
});
self.addEventListener('message', (e) => {
  if (e.data === 'activate') self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('music-odyssey-shell-') && name !== cacheName) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const r = event.request;
  if (r.method !== 'GET' || !r.url.startsWith(scope) || r.headers.has('authorization')) return;
  const path = r.url.split('#')[0];
  const url = path === scope ? scope + 'index.html' : path;
  if (allowed.includes(url))
    event.respondWith(caches.open(cacheName).then(async (c) => (await c.match(url)) || fetch(r)));
});
