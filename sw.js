// Parkle 2: network-first navigation, a complete offline copy, and a cache
// namespace scoped to this game. Never cache version checks or external APIs.
const CACHE='parkle2-frames-crash-v1';
const FILES=['./','./index.html','./murals.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.svg'];
self.addEventListener('install',e=>{
 e.waitUntil((async()=>{const c=await caches.open(CACHE);
  // If a single required file fails, install fails and the existing worker
  // remains active with its previous coherent offline copy.
  try{await Promise.all(FILES.map(async f=>{const r=await fetch(f,{cache:'no-store'});if(!r.ok)throw Error('offline asset unavailable');await c.put(f,r)}))}
  catch(err){await caches.delete(CACHE);throw err}
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const ks=await caches.keys();await Promise.all(ks.filter(k=>k!==CACHE&&(k==='parkle2-v5'||k.startsWith('parkle2-frames-'))).map(k=>caches.delete(k)));await self.clients.claim()
})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(/\/version\.json$/.test(new URL(r.url).pathname)){e.respondWith(fetch(r.url,{cache:'no-store'}));return}
 const nav=r.mode==='navigate'||/\/(index\.html)?$/.test(new URL(r.url).pathname);
 e.respondWith((async()=>{try{const res=await fetch(r.url,{cache:nav?'no-store':'no-cache',credentials:'same-origin'});
  if(res.ok){try{const c=await caches.open(CACHE);await c.put(nav?'./index.html':r,res.clone())}catch(err){}}
  return res;
 }catch(err){const hit=await (await caches.open(CACHE)).match(nav?'./index.html':r);return hit||Response.error()}})());
});
