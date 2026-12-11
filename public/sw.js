const CACHE='filelab-v25-processing';
self.addEventListener('install', event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/icon.svg','/manifest.webmanifest','/launch.css','/launch.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate', event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('filelab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event=>{
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||url.search||! (req.mode==='navigate'||url.pathname.startsWith('/assets/')||url.pathname.startsWith('/engines/')||['/icon.svg','/manifest.webmanifest','/launch.css','/launch.js'].includes(url.pathname))) return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);if(req.mode==='navigate'){try {const res=await fetch(req);if(res.ok) await cache.put('/',res.clone());return res;}catch {return (await cache.match('/'))||Response.error();}}
  const cached=await cache.match(req);if(cached)return cached;const res=await fetch(req);if(res.ok&&!res.headers.get('content-type')?.includes('text/html'))await cache.put(req,res.clone());return res;})());
});
