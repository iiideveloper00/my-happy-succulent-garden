'use strict';
// Cache only the signed build's allowlist. Never cache player, order or API
// responses. Incomplete/offline upgrades must not evict the working shell.
const release={"digests":{"artwork/NotoSerifTC-600-ui.woff2":"WijcMwOAUx2ayUhClBscsO8R8XTjPVy2suQzgNaB0Cw=","artwork/NotoSerifTC-600-v37.woff2":"k18ksVJbzlFAJbaCwvcnTgVeemQv8RPApwkpmMepg/k=","artwork/bower.webp":"EVYqaT8PEQwm9cnwzj/YUU+Ba6rDqWApWlihH6s7JH8=","artwork/coffee.webp":"nIONoLXUIFMIrdjWbWzT2hQ55fd4M2PyDGqPx7C982s=","artwork/cover-moonstone.webp":"nSvqPbP9LVCTEpkTwkiNdvg66Ch4eVGvbVJT+lX6h3k=","artwork/cover-nightrose.webp":"fVb1T9BbERX/7PMKegx4x+L2Xxeoh/a0Mdx3B1MZhJw=","artwork/cover-paddles.webp":"Qi2IIuww/3w0MOOTSGb4mRN28x0ob0z2zWmBtYPQX0U=","artwork/cover-paws.webp":"SA2z5UbWL53shobSRqIlqdOCyg2FJyEP4GDdLfWU8wk=","artwork/cover-pearls.webp":"i0AINRUvU45iDmoKKfQh9gIK55pqop9WIQRrxuV21gA=","artwork/cover-windows.webp":"p9KloBWGGBYvRP0DQuu2+App+3X+kPYfYs+jodIqFkk=","artwork/rosette.webp":"+RhcJLeLUdi2SL6xsdhKKTjpZCEeqF0ysC5YUTMwsa4=","artwork/species.webp":"+AYw7TsH8GmRwqehDVP9tLmFwB+cPxaltJNIHHxJBxs=","artwork/timber.webp":"mi5QHPwzKy6pUH8WpTFKVR/NabMSwFm8SOgAexytikM=","artwork/veranda.webp":"xhJtdnEmZxVdfXGPp5gPJaUmTLDhtZSDyI6eHKts5OQ=","care.js":"sDdZnibdUE4TxQFK0tQ+dmRI89TgPcomMIjLFAOHn0Y=","garden.js":"8icjvy6FONQcTFOm03KaIbCNeX6aarNKM+Rxl9ufank=","index.html":"BIfB5llmAVTW9NT0GXaudG7zKWqlDwtbvZPf9q4BYrg=","music/out/sounds.json":"hqUIUoeYyJb5JN00FArnIMeyryRhzj/dmRt2yKILTeQ=","keeper.js":"+Cd3yZLt3mqGwIYr3VyQ4PXfKw7GFl3zls9KSVjGtDo="},"build":"5129023b26d23dd6"};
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
