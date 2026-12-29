// Parkle 2 offline copy: the game page is fetched fresh when online (so updates arrive) and served
// from this cache when offline. Only this site's own files are kept; the leaderboard is never cached.
const CACHE='parkle2-v5';
const FILES=['./','./index.html','./murals.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:'no-store'}).then(r=>r.ok&&c.put(f,r))))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(/\/version\.json$/.test(new URL(r.url).pathname)){e.respondWith(fetch(r.url,{cache:'no-store'}));return} // version check: network only, never cached
 // always ask the server whether the file changed (a quick check), so a new version shows on the next open instead of up to 10 minutes later
 const nav=r.mode==='navigate'||/\/(index\.html)?$/.test(new URL(r.url).pathname);
 e.respondWith(fetch(r.url,{cache:nav?'no-store':'no-cache',credentials:'same-origin'}).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(nav?'./index.html':r,cp))}return res}).catch(()=>caches.match(nav?'./index.html':r).then(hit=>hit||caches.match('./index.html'))))});
