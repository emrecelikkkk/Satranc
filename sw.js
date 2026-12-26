const CACHE="chess-evolution-v5";
const CORE=["./","./index.html","./style.css?v=5","./app.js?v=5","./manifest.webmanifest"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("chess-evolution-")&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith((async()=>{const cached=await caches.match(e.request);if(cached)return cached;try{const res=await fetch(e.request);if(res.ok){const u=new URL(e.request.url);if(u.origin===location.origin||u.hostname==="cdn.jsdelivr.net"){const c=await caches.open(CACHE);c.put(e.request,res.clone()).catch(()=>{})}}return res}catch(err){return caches.match("./index.html")}})())});
