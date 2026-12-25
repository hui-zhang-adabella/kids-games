const C='games-91abf6ff',F=["./", "font.woff2", "icon.png", "manifest.webmanifest", "garden/", "garden/icon.png", "garden/manifest.webmanifest", "robots/", "robots/icon.png", "robots/manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('games-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 先用本机缓存，网络慢或断网也能马上打开；有新版本时 sw.js 会变，下次打开生效
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
