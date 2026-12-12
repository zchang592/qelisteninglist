// The build injects an exact allowlist of public files under this app's scope.
const scope = self.registration.scope;
const cacheName = 'music-odyssey-shell-' + "3c2172495ab4fd83";
const allowed = ["art/ancient-medieval.webp","art/concert-hall-small.webp","art/concert-hall.webp","art/eighteenth-century.webp","art/nineteenth-century.webp","art/renaissance.webp","art/seventeenth-century.webp","art/twentieth-century.webp","assets/index-HnhQcmfU.css","assets/index-osoaepDg.js","assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","assets/inter-greek-wght-normal-CkhJZR-_.woff2","assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","assets/pdf-B75MOh95.js","assets/pdf.worker.min-CHqTWwVb.js","assets/pdf.worker.min-iDqQPrd3.mjs","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","mark.svg"].map((file) => new URL(file, scope).href);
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
