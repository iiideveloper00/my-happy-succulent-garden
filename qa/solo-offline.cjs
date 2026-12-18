'use strict';
// Exercise Chromium's real service worker and IndexedDB. No request mocks.
// The fixture server is loopback-only and cannot serve directories or APIs.
const assert=require('node:assert/strict');
const {launch,origin,site,files}=require('./solo-browser.cjs');
const {snap}=require('./browser.cjs');
const {allowed,createServer}=require('./solo-serve.cjs');
const requests=[];
const app=createServer(file=>requests.push(file));
async function exercise(){
 const base=site?origin:await new Promise(resolve=>app.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+app.address().port+'/')));
 const b=await launch();
 try{
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-TW',timezoneId:'Asia/Taipei'});
  const unexpected=[],errors=[];
  ctx.on('request',req=>{
   const u=new URL(req.url());
   if(req.method()!=='GET'||u.origin+'/'!==base||(!allowed.has(u.pathname.slice(1))&&u.pathname!=='/'))unexpected.push(u.pathname)
  });
  ctx.on('page',p=>{
   p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')console.log('browser',e.text().slice(0,120))});
   p.setDefaultTimeout(12000)
  });
  const page=await ctx.newPage();
  const save=(p,n)=>snap(p,'solo-'+(site?'site-':'')+'390-'+n,false);
  await page.goto(base+'?welcome');
  // Only this fresh QA profile carries an opaque prior-room marker.
  await page.evaluate(()=>localStorage.setItem('garden.last.v3.PUBLIC','{"joined":true,"at":123}'));
  await page.locator('.enter').tap();
  await page.locator('[data-door=localStart]').waitFor();
  await save(page,'legacy');
  assert(!(await page.evaluate(()=>GardenDoor.post({op:'info'}))).joined);
  await page.locator('[data-door=localStart]').tap();
  await page.locator('[data-slot="7"]').tap().catch(async e=>{console.log(errors,await page.evaluate(()=>[document.body.innerText.slice(-189),GardenDoor.entry]));await save(page,'offline-error');throw e});
  await page.waitForSelector('[data-a=skipGuide]');
  const one=await page.evaluate(()=>GardenDoor.post({op:'join'}).then(x=>x.me));
  assert.equal(one.plants[0].slot,7);assert.equal(one.cash,150);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:80000});
  assert.deepEqual(await page.evaluate(async()=>{
   const n=(await caches.keys()).find(k=>k.startsWith('succulent-garden-solo-'));
   const c=await caches.open(n);return (await c.keys()).map(r=>new URL(r.url).pathname.slice(1)).sort()
  }),[...files].sort());
  if(!site){await new Promise(resolve=>app.close(resolve));assert(files.every(f=>requests.includes(f)))}
  await page.close();await ctx.setOffline(true);
  const p=await ctx.newPage();
  const opened=await p.goto(base+'?welcome');assert(opened.fromServiceWorker());
  await p.locator('[data-door=recover]').tap();
  await p.waitForFunction(()=>document.querySelector('#offlineButton')?.textContent?.includes('已備妥'));
  await save(p,'offline-ok');
  await p.locator('.doorClose').tap();
  await p.locator('.enter').tap();
  await p.waitForSelector('[data-a=skipGuide]');await p.locator('[data-a=skipGuide]').tap();
  const state=()=>p.evaluate(()=>GardenDoor.post({op:'join'}).then(x=>x.me));
  const reloaded=await state();
  assert.equal(reloaded.plants[0].origin,one.plants[0].origin);assert.equal(reloaded.cash,150);
  assert.equal(await p.evaluate(()=>localStorage.getItem('garden.last.v3.PUBLIC')),'{"joined":true,"at":123}');
  await save(p,'offline-play');
  // Damage only ephemeral fixture data. A single failure recovers, two
  // failures must never silently replace the player with 150 fresh coins.
  const mutate=async k=>p.evaluate(async k=>{
   const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('tw.garden.local.v1');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
   let sealed=false,unexportable=false;
   const tx=db.transaction('beds','readwrite'),t=tx.objectStore('beds'),a=t.get(k),key=t.get('key');
   key.onsuccess=()=>{unexportable=!key.result.extractable&&key.result.algorithm.name==='AES-GCM'&&key.result.algorithm.length===256};
   a.onsuccess=()=>{const box=a.result,data=new Uint8Array(box.cipher);sealed=!new TextDecoder().decode(data).includes('"cash"');data[1]^=1;t.put(box,k)};
   return new Promise((resolve,reject)=>{tx.oncomplete=()=>{db.close();resolve(sealed&&unexportable)};tx.onabort=()=>reject(tx.error)})
  },k);
  assert(await mutate('current'));
  assert.equal((await state()).plants[0].origin,one.plants[0].origin);
  assert(await mutate('mirror'));
  const failed=await p.evaluate(async()=>{try{await GardenDoor.post({op:'join'});return ''}catch(e){return e.message}});
  assert.match(failed,/無法核對/);
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  console.log(JSON.stringify({site,assets:files.length,serverStopped:!site,offlineReopen:true,AES256:true,mirror:true,bothRejected:true,legacyPreserved:true,api:0}))
 }finally{await b.close();if(app.listening)app.close()}
}
exercise().catch(e=>{console.error(e);process.exitCode=1;if(app.listening)app.close()});
