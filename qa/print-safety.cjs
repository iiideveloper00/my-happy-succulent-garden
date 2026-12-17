'use strict';
const assert=require('node:assert/strict'),{run,fail}=require('./garden-path.cjs'),{returningHarness}=require('./market-memory.cjs');
run('safeprint',()=>({backend:returningHarness({random:Array(100).fill(6)})}),async({p,g,tap,home,wait,shot})=>{
 const start=g.me.cash;
 const camera=async()=>{await tap('quietMenu');await tap('walkList');await tap('walkGo','photo');await tap('pictureStill')};
 const face='**/artwork/NotoSerifTC-600-v37.woff2';
 await p.route(face,r=>r.abort());
 await camera();await tap('letterBegin');await p.locator('.letterPress[data-font=offline]').waitFor();
 await tap('inkTab',2);await p.getByLabel('印文',{exact:true}).fill('光');await wait();await shot('offline');
 await tap('inkDone');
 const layout=await p.locator('.picturePrint').evaluate(el=>el._print.layout);
 assert(!layout.title&&!layout.date&&!layout.name&&layout.seal==='光');assert.equal(layout.crop,false);
 await p.unroute(face);
 await tap('letterBegin');await p.locator('.letterPress[data-font=ready]').waitFor({timeout:30000});
 await tap('inkLine',1);await tap('inkTab',2);await p.getByLabel('署名',{exact:true}).fill('草木');
 await p.keyboard.press('Escape');await wait();await tap('letterBegin');await tap('inkTab',2);
 assert.equal(await p.getByLabel('署名',{exact:true}).inputValue(),'草木');
 await tap('inkDone');
 await p.evaluate(()=>{const fn=IDBFactory.prototype.open;window.restoreOpen=()=>{IDBFactory.prototype.open=fn};IDBFactory.prototype.open=()=>{throw Error('isolated storage failure')}});
 await tap('printSave');await p.getByText(/裝置未開放儲存/).waitFor();
 assert(await p.locator('.printLinks a[download]').isVisible());await shot('blocked');
 await p.evaluate(()=>{
  window.restoreOpen();const add=IDBObjectStore.prototype.add;
  // Exercise a rejected optional thumbnail, both successful retry and full quota.
  window.albumTrials=[];window.albumFull=true;
  window.restoreAdd=()=>IDBObjectStore.prototype.add=add;
  IDBObjectStore.prototype.add=function(record,...rest){
   if(this.name==='prints'){
    window.albumTrials.push(!!record.thumb);
    if(window.albumFull||record.thumb){
     // Roll back a real transaction and report the simulated storage limit.
     const tx=this.transaction;
     Object.defineProperty(tx,'error',{value:new DOMException('full','QuotaExceededError')});
     tx.abort();return
    }
   }
   return add.call(this,record,...rest)
  }
 });
 await tap('printSave');await p.getByText(/裝置空間不足/).waitFor();
 await p.evaluate(()=>window.albumFull=false);
 await tap('printSave');await p.getByText('已收藏 ✓').waitFor();
 assert.deepEqual(await p.evaluate(()=>window.albumTrials),[true,false,true,false]);
 await p.evaluate(()=>window.restoreAdd());
 const seed=await p.evaluate(async()=>{
  return await new Promise((resolve,reject)=>{
   const open=indexedDB.open('garden-prints',1);
   open.onerror=reject;
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('prints','readwrite'),s=tx.objectStore('prints'),list=s.getAll();let owner;
    list.onsuccess=()=>{
     const original=list.result[0];owner=original.owner;
     const t=original.time-50000,canvas=document.createElement('canvas');canvas.width=canvas.height=8;
     const png=canvas.toDataURL();
     for(let i=0;i<12;i++){
      const o=i===11?'other/99':owner,id=(t+i)+'-1234afcd';
      s.add({key:o+'/'+id,owner:o,id,png,time:t+i})
     }
    };
    tx.onabort=tx.onerror=reject;tx.oncomplete=()=>{db.close();resolve(owner)}
   }
  })
 });
 assert(seed);await home();await camera();await tap('printSave');await p.getByText(/相簿已滿/).waitFor();
 await tap('walkAlbum');await p.locator('.printIndex img[src]').nth(11).waitFor();
 assert.equal(await p.locator('[data-a=printOpen]').count(),12);
 await tap('printOpen');assert.equal(await p.locator('.picturePrint').evaluate(el=>el._print.layout.name),'草木');
 await tap('printDiscard');await tap('printRemove');await p.locator('.printIndex img[src]').nth(10).waitFor();
 assert.equal(await p.locator('[data-a=printOpen]').count(),11);await tap('close');await tap('pictureStill');
 // This original was captured just after midnight on leap day in Taipei,
 // but its album entry is created much later. Select by its real save time.
 await p.locator('.picturePrint').evaluate(el=>{el._print.draft.time=Date.UTC(2024,1,28,16,5)});
 await tap('printSave');
 await p.getByText('已收藏 ✓').waitFor();
 assert.equal(g.me.cash,start);
 await g.open('?start&prints');await g.enter();await p.locator('.printIndex img[src]').nth(11).waitFor();
 await tap('printOpen');await tap('letterBegin');await tap('inkTab',1);
 assert.equal(await p.locator('[data-a=inkCrop]').textContent(),'裁切取景');
 await tap('inkTab',2);await tap('inkDate');
 const caption=()=>p.locator('.inkStudio canvas').getAttribute('aria-label');
 assert((await caption()).endsWith('2024.02.29'));
 await tap('inkTab',1);await tap('inkPaper',1);
 assert((await caption()).endsWith('二〇二四年二月二十九日'));
 await g.open('?start&ideas');await g.enter();await p.locator('.walkCards').waitFor();
 await g.open('?start&photo');await g.enter();await p.locator('.photoDock').waitFor();
 return {deepLinks:3,fontFallback:true,onlySeal:true,cap:12,otherOwnerHidden:true,pricesUnchanged:true,taipeiLeapDay:true,quotaRetry:true}
},[[320,568]]).catch(fail);
