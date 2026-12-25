const C='games-6940b0dc',D='games-learn-7b707143',F=["./", "font.woff2", "icon.png", "manifest.webmanifest", "learn/icon.png", "garden/", "garden/icon.png", "garden/manifest.webmanifest", "robots/", "robots/icon.png", "robots/manifest.webmanifest"],M=["learn/", "learn/style.css", "learn/manifest.webmanifest", "learn/fonts/kuai.woff2", "learn/fonts/playpen.woff2", "learn/js/ai.js", "learn/js/app.js", "learn/js/art.js", "learn/js/audio-data.js", "learn/js/content.js", "learn/js/go.js", "learn/js/lessons.js", "learn/js/questions.js", "learn/js/render.js", "learn/js/speech.js", "learn/js/strokes-data.js", "learn/js/xiangqi.js", "learn/lib/hanzi-writer.min.js"];
const fresh=f=>new Request(f,{cache:'reload'});
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(fresh))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('games-')&&x!==C&&x!==D).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 页面打开后在后台补齐启蒙乐园；中途断网，下次打开接着补
self.addEventListener('message',e=>{if(e.data==='more')e.waitUntil(caches.open(D).then(async c=>{for(const f of M)if(!await c.match(f))await c.add(fresh(f)).catch(()=>{})}))});
// 先用本机缓存，网络慢或断网也能马上打开；有新版本时 sw.js 会变，下次打开生效
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
