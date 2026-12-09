// Service worker: juego sin conexión. Estrategia: cache primero y actualización en segundo plano (stale-while-revalidate) para todo lo del mismo origen.
// Mensajes: {t:'precache',urls:[...]} → descarga y guarda cada URL y responde con progreso a todos los clientes.
const V='sp-v1',RT='sp-run';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(['./','./index.html','./main.js','./scene.js','./fx.js','./settings.js','./extras.js','./i18n.js','./manifest.webmanifest']).catch(()=>{})).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==RT).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.has('range'))return;
  e.respondWith((async()=>{const c=await caches.open(RT);const hit=await c.match(r,{ignoreSearch:false})||await caches.match(r);
    const net=fetch(r).then(res=>{if(res&&res.ok&&res.status===200)c.put(r,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}const res=await net;return res||new Response('Sin conexión y sin copia guardada',{status:503});})());});
self.addEventListener('message',e=>{const m=e.data||{};if(m.t!=='precache')return;e.waitUntil((async()=>{const c=await caches.open(RT);let done=0,fail=0;const tell=async x=>{for(const cl of await self.clients.matchAll())cl.postMessage(x);};
  const q=[...m.urls];const worker=async()=>{while(q.length){const u=q.shift();try{if(!(await c.match(u))){const res=await fetch(u);if(res.ok)await c.put(u,res);else fail++;}}catch(_){fail++;}done++;if(done%20===0)await tell({t:'pc',done,total:m.urls.length,fail});}};
  await Promise.all([worker(),worker(),worker(),worker()]);await tell({t:'pc',done:m.urls.length,total:m.urls.length,fail,end:true});})());});
