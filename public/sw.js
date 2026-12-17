const CACHE = 'filelab-__FILELAB_BUILD_VERSION__';
const ASSETS = /* __FILELAB_ASSETS__ */ [];
const assetPaths = new Set(ASSETS);

async function downloadAssets(cache, paths) {
    for (let index = 0; index < paths.length; index += 4) {
      const results = await Promise.allSettled(paths.slice(index, index + 4).map(async path => {
        const response = await fetch(new Request(path, { cache: 'reload' }));
        if (!response.ok || (path !== '/index.html' && response.headers.get('content-type')?.includes('text/html'))) {
          throw new Error(`Offline resource unavailable: ${path}`);
        }
        await cache.put(path, response);
      }));
      const failure = results.find(result => result.status === 'rejected');
      if (failure) throw failure.reason;
    }
}

async function prepareOffline() {
  const cache = await caches.open(CACHE);
  try {
    // Download the complete build before this worker can take control.
    await downloadAssets(cache, ASSETS);
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

self.addEventListener('install', event => event.waitUntil(prepareOffline()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith('filelab-') && key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // Keep the HTML and versioned chunks from the same build together.
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match('/index.html')) || fetch(request)));
    return;
  }
  if (url.search || !assetPaths.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(url.pathname);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && !response.headers.get('content-type')?.includes('text/html')) {
      await cache.put(url.pathname, response.clone());
    }
    return response;
  })());
});

self.addEventListener('message', event => {
  const repair = event.data?.type === 'FILELAB_PREPARE_OFFLINE';
  if (!repair && event.data?.type !== 'FILELAB_OFFLINE_STATUS') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const keys = new Set((await cache.keys()).map(request => new URL(request.url).pathname));
    const missing = ASSETS.filter(path => !keys.has(path));
    try {
      if (repair) await downloadAssets(cache, missing);
      event.ports[0]?.postMessage({ ready: ASSETS.length > 0 && (repair || missing.length === 0) });
    } catch {
      event.ports[0]?.postMessage({ ready: false });
    }
  })());
});
