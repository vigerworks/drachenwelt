// Drachenwelt – Offline-Speicher. Bei jedem Update VERSION hochzählen.
const VERSION='drachenwelt-1.2.0';
const FILES=['./','index.html','manifest.webmanifest','js/game.js','js/data.js','js/dragon.js','js/nature.js','js/util.js','vendor/three.module.min.js','vendor/qrcode.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 if(u.origin!==location.origin){e.respondWith(caches.open(VERSION+'-fonts').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok||n.type==='opaque')c.put(e.request,n.clone());return n}).catch(()=>r))));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
