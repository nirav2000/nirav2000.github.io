const CACHE='sightread-studio-v3.0.3';
const FILES=['./','./index.html','./style.css?v=3.0.3','./core.mjs?v=3.0.3','./notation.mjs?v=3.0.3','./app.mjs?v=3.0.3','./midi.mjs?v=3.0.3','./cloud.mjs?v=3.0.3','./icon.svg','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sightread-studio-v3.')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r}).catch(()=>caches.match(e.request).then(r=>r||Response.error())))});
