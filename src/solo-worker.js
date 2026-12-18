'use strict';
// Cache only the signed build's allowlist. Never cache player, order or API
// responses. Incomplete/offline upgrades must not evict the working shell.
const release=/* RELEASE */null;
const version='succulent-garden-solo-'+release.build;
const paths=Object.keys(release.digests);
const key=file=>new URL(file,self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 try{
  for(const path of paths){
   const url=key(path),integrity='sha256-'+release.digests[path];
   const response=await fetch(url,{credentials:'omit',cache:'no-cache',redirect:'error',integrity});
   if(!response.ok||response.type!=='basic')throw Error('Unverified asset');
   await cache.put(url,response)
  }
 }catch(e){await caches.delete(version);throw e}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys()){
  if(name!==version&&name.startsWith('succulent-garden-solo-'))await caches.delete(name)
 }
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 const port=event.ports[0];
 if(event.data!=='offline-check'||!port)return;
 event.waitUntil((async()=>{
  const cache=await caches.open(version);
  const found=new Set((await cache.keys()).map(r=>r.url));
  port.postMessage(paths.every(f=>found.has(key(f))))
 })())
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||req.headers.has('range'))return;
 const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
 if(!Object.hasOwn(release.digests,file))return;
 event.respondWith((async()=>{
  const cache=await caches.open(version);
  return await cache.match(key(file))||fetch(req)
 })())
});
