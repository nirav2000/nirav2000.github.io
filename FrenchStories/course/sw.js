const shell='frenchstories-shell-084-skool-classroom',paths=['./','./index.html','./app.js','./presentation.js','./style.css','./pangolin.woff2','./eb-garamond.woff2','./icon.svg','./cloud.js','./skool.html','./skool.js','./manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(shell).then(c=>c.addAll(paths)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!paths.some(p=>new URL(p,self.location).href===e.request.url))return
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok)await (await caches.open(shell)).put(e.request,r.clone());return r}).catch(()=>caches.open(shell).then(c=>c.match(e.request))))
})

