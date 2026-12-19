/* Garage: eigener Cache, berührt keine anderen Apps derselben Domain. */
const V="garage-v2";
const SHELL=["index.html","crypto.js","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("garage-")&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  const scope=new URL(self.registration.scope).pathname;if(!u.pathname.startsWith(scope))return;
  const isEnc=u.pathname.endsWith("app.enc");
  e.respondWith(fetch(r,isEnc?{cache:"no-store"}:undefined).then(res=>{
    if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res;
  }).catch(()=>caches.open(V).then(c=>c.match(r)).then(m=>m||(r.mode==="navigate"?caches.match("index.html"):Response.error()))));
});
