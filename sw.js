const CACHE='exterior-pro-preview-v5';
const PREFIX='exterior-pro-preview-';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./catalog-data.json','./catalog-core.mjs','./catalog-csv.mjs'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 const url=new URL(e.request.url), scope=new URL(self.registration.scope);
 const shell=e.request.mode==='navigate'||['index.html','manifest.webmanifest','catalog-data.json','catalog-core.mjs','catalog-csv.mjs'].some(p=>url.pathname===new URL(p,scope).pathname);
 if(!shell)return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(e.request);
   if(response.ok&&response.type==='basic'){
    try{await cache.put(e.request.mode==='navigate'?'./index.html':e.request,response.clone());}catch{}
   }
   return response;
  }catch{
   return await cache.match(e.request)|| (e.request.mode==='navigate'?await cache.match('./index.html'):null)||Response.error();
  }
 })());
});
