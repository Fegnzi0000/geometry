const version='geometry-web-0.8.0';
const root=new URL('./',self.registration.scope);
const html=new URL('index.html',root).href;
const marker=new URL('__cache_complete__',root).href;
const known=new Set(['index.html','ui.css?v=080','app.mjs?v=080','core.mjs?v=080','data.mjs?v=080','growth.mjs?v=080','combat.mjs?v=080','inspector.mjs?v=080','enemy-config.mjs?v=080','wave.mjs?v=080','hostiles.mjs?v=080'].map(n=>new URL(n,root).href));
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url),nav=e.request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL(html).pathname)&&url.origin===root.origin;
 if(e.request.method!=='GET'||!(nav||known.has(url.href)))return;
 e.respondWith((async()=>{
  const cache=await caches.open(version);
  // Only offline-reopen a complete release. Assets are individually reused during interrupted first loads.
  if(nav){
   // Try the origin once so an online refresh sees a new version; no polling during play.
   const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),2300);
   try{const live=await fetch(e.request,{signal:ctrl.signal,cache:'no-store'});if(live.ok)return live;}
   catch(_error){}finally{clearTimeout(timer);}
   if(await cache.match(marker)){const entry=await cache.match(html);if(entry)return entry;}
   return new Response('Connect once to load Geometry / 请先联网加载几何',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
  if(!nav){const file=await cache.match(url.href);if(file)return file;}
  return fetch(e.request);
 })());
});
