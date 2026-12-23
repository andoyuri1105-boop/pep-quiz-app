const C="pep400-v10",F=["./","./index.html","./data.js","./question-updates.js","./manifest.json"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(url=>new Request(url,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("pep400-")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return;
 // A single versioned app shell avoids mixing old HTML with new question data.
 e.respondWith(caches.open(C).then(async c=>(await c.match(e.request))||fetch(e.request)));
});
