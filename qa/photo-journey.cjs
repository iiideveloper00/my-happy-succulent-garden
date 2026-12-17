'use strict';
// Real rendered pictures, 12 opt-in writes and one explicit removal.
// The OS share sheet isn't opened, and no visit to the public API is made.
const assert=require('node:assert/strict');
const {run,fail}=require('./garden-path.cjs'),{returningHarness}=require('./market-memory.cjs');
run('folio',()=>({backend:returningHarness({random:Array(75).fill(6)})}),async({p,g,tap,wait,shot,home})=>{
 const cdp=await p.context().newCDPSession(p);
 const photo=p.locator('.picturePrint'),title=p.locator('.inkLeaf textarea');
 const initial=g.me.cash,originals=g.me.plants.map(q=>q.origin);
 const eventNames=[],contents=[];
 p.on('request',r=>{if(r.method()==='POST')contents.push(r.postData());else eventNames.push(new URL(r.url()).pathname)});
 async function album(n){
  const before=Date.now();
  await tap('walkAlbum');
  const tiles=p.locator('.printIndex img[src]');
  await tiles.nth(n-1).waitFor({timeout:24000});
  await tiles.evaluateAll(imgs=>Promise.all(imgs.map(el=>el.decode())));
  const ms=Date.now()-before;
  assert.equal(await tiles.count(),n);
  return ms
 }
 async function compose(n){
  await tap('letterBegin');
  await p.locator('.letterPress[data-font=ready][data-ready]').waitFor({timeout:30000});
  if(n===0){
   await title.focus();
   await cdp.send('Input.imeSetComposition',{text:'ㄉㄨㄛ',selectionStart:3,selectionEnd:3});
   await cdp.send('Input.insertText',{text:'多肉小記'});
   await p.keyboard.press('Enter');await cdp.send('Input.insertText',{text:'一株一景'});
   assert.equal(await title.inputValue(),'多肉小記\n一株一景')
  }else await title.fill('窗邊手記 · '+String(n+1).padStart(2,'0'));
  await tap('inkTab',1);await tap('inkPaper',n%3);
  await tap('inkTab',2);await p.getByLabel('署名',{exact:true}).fill('夏日手記');
  await p.getByLabel('印文',{exact:true}).fill(['禾','小暑','日光裡','窗下有光'][n%4]);await wait(100);
  if(n===0)await shot('plant');
  await tap('inkDone');await photo.waitFor();await tap('printSave');
  await p.getByText('已收藏 ✓').waitFor()
 }
 await tap('slot',6);await tap('quietMenu');await tap('exhibit');
 await p.locator('[data-a=specimenStill]').waitFor();
 for(let i=0;i<12;i++){
  await tap('angle',['side','top','macro'][i%3]);await wait(540);
  await tap('specimenStill');await compose(i);
  if(i===0){
   assert.equal(await photo.evaluate(el=>el._print.layout.title),'多肉小記\n一株一景');
   await shot('first')
  }
  if(i!==11){await tap('close');assert.equal(await p.locator('dialog:not([open]) .picturePrint').count(),0)}
 }
 const firstMs=await album(12);await shot('collection');
 const grid=async()=>p.locator('.printIndex img[src]').evaluateAll(imgs=>{
  const sizes=imgs.map(i=>[i.naturalWidth,i.naturalHeight,i.src.length]);
  return {maxW:Math.max(...sizes.map(s=>s[0])),maxH:Math.max(...sizes.map(s=>s[1])),
   pixels:sizes.reduce((n,[w,h])=>n+w*h,0),chars:sizes.reduce((n,s)=>n+s[2],0)}
 });
 const preview=await grid();
 assert(preview.maxW<=360&&preview.maxH<=480&&preview.pixels>300000);
 const keys=()=>p.locator('[data-a=printOpen]').evaluateAll(b=>b.map(el=>el.dataset.v));
 const saved=await keys();assert.equal(new Set(saved).size,12);
 await tap('printOpen',saved[11]);await tap('letterBegin');
 assert.equal(await title.inputValue(),'多肉小記\n一株一景');
 await title.fill('第十三張');await tap('inkDone');await tap('printSave');
 await p.getByText(/相簿已滿/).waitFor();await shot('limit');await album(12);assert.deepEqual(await keys(),saved);
 await tap('close');await wait(200);await cdp.send('HeapProfiler.collectGarbage');
 const closedImages=await p.locator('dialog:not([open]) img').count();
 assert.equal(closedImages,0);
 // Simulate a prior album without any thumbnail fields, then reload.
 const snapshots=await p.evaluate(async()=>{
  const db=await new Promise((ok,no)=>{const r=indexedDB.open('garden-prints');r.onsuccess=()=>ok(r.result);r.onerror=no});
  try{return await new Promise((ok,no)=>{
   const t=db.transaction('prints','readwrite'),list=t.objectStore('prints'),r=list.openCursor();let n=0;
   r.onsuccess=()=>{
    const c=r.result;if(!c)return;
    const item=c.value;if(item.thumb){delete item.thumb;c.update(item);n++}c.continue()
   };t.oncomplete=()=>ok(n);t.onabort=t.onerror=no
  })}finally{db.close()}
 });
 assert.equal(snapshots,12);
 await home();await tap('quietMenu');await tap('album');
 const nextMs=await album(12);assert.deepEqual(await keys(),saved);
 const legacy=await grid();assert(legacy.maxW<=360&&legacy.maxH<=480);
 await tap('printOpen',saved[11]);assert((await photo.locator('img').evaluate(i=>i.naturalWidth))>360);
 assert.equal(await photo.evaluate(el=>el._print.layout.title),'多肉小記\n一株一景');
 await album(12);
 await tap('printOpen',saved[2]);await tap('printDiscard');await tap('printRemove');
 await p.locator('.printIndex img[src]').nth(10).waitFor();assert.equal((await keys()).length,11);
 await tap('close');await tap('slot',6);await tap('quietMenu');await tap('exhibit');await tap('printShow');
 await p.locator('img.shot').evaluate(el=>el.decode());await tap('letterOld');
 await title.fill('我的收藏');await tap('inkDone');await tap('printSave');await album(12);
 const final=await keys();assert(!final.includes(saved[2]));assert.equal(new Set(final).size,12);
 await tap('printOpen',final[0]);assert.equal(await photo.evaluate(el=>el._print.layout.crop),false);
 const height=await photo.locator('img').evaluate(e=>e.naturalHeight);
 assert(height>=1020+340,'the entire source card fits above the new caption');
 await tap('letterRaw');assert.deepEqual(await photo.locator('img').evaluate(e=>[e.naturalWidth,e.naturalHeight]),[800,1020]);
 await tap('letterRaw');await shot('specimen');
 assert.equal(g.me.cash,initial);assert.deepEqual(g.me.plants.map(q=>q.origin),originals);
 assert(!contents.some(s=>/多肉小記|第十三張|夏日手記|我的收藏|image\/png;base64/.test(s)));
 const storage=await p.evaluate(async()=>Math.round((await navigator.storage.estimate()).usage/1024));
 return {twelveRealPhotos:true,imeComposition:true,firstMs,nextMs,preview,legacy,closedImages,originKiB:storage,fonts:eventNames.filter(s=>s.endsWith('600-v37.woff2')).length}
},[[390,844]]).catch(fail);
