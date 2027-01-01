// Red primero para la página (así llegan las fechas corregidas) y copia guardada si no hay conexión.
const V='imp-tx-1',F=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','fonts/lexend-500.woff2','fonts/lexend-700.woff2','fonts/atkinson-400.woff2','fonts/atkinson-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('imp-tx-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const page=async()=>{const c=await caches.open(V),old=await c.match('./');
 const net=fetch('./',{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put('./',r.clone());return r.ok?r:old||r});
 if(!old)return net;
 return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(r,3000,old))]).then(r=>r.clone())};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(e.request.mode==='navigate'?page():caches.open(V).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))});
