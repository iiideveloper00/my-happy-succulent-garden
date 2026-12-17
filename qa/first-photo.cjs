'use strict';
// Test only a local stand-in for a file picker. No system share or
// external recipient is used even on devices with native share support.
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const site=process.argv.includes('--site');
async function run(){
 const b=await launch();
 try{for(const width of [320,390]){
  const p=await b.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,locale:'zh-TW',timezoneId:'Asia/Taipei',serviceWorkers:'block'});
  p.setDefaultTimeout(13000);
  try{
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
    window.fileProbes=[];
    Object.defineProperties(navigator,{
     canShare:{value:d=>d.files?.length===1},
     share:{value:async({files})=>{
      const file=files[0],data=await file.arrayBuffer();
      window.fileProbes.push([file.name,file.type,file.size,Array.from(new Uint8Array(data,0,8)).join(',')]);
      throw new DOMException('dismissed','AbortError')
     }}
    })
   });
   const seed=G.openGarden(1800000000000),g=await attach(p,{site,seed,wall:false});
   const press=async(a,n)=>{
    await p.locator('[data-a="'+a+'"]'+(n===undefined?'':'[data-v="'+n+'"]')+':visible').first().tap();
    await p.waitForTimeout(185)
   };
   const shot=name=>snap(p,'newshot-'+(site?'site-':'')+name+'-'+width,false);
   await g.open('?start&photo');assert.equal(g.calls.length,0);await g.enter();
   await p.locator('.seedPreview').waitFor();assert.equal(g.me.plants.length,1);assert.equal(g.me.plants[0].slot,-1);
   await press('slot',7);await p.locator('.photoDock').waitFor();await shot('garden');
   assert.equal(g.me.plants[0].slot,7);
   await press('pictureArea',7);await press('pictureStill');await press('letterBegin');
   await p.locator('.letterPress[data-font="ready"][data-ready]').waitFor({timeout:30000});
   await press('inkLine',2);await press('inkTab',2);await p.getByLabel('印文',{exact:true}).fill('初心');
   await press('inkDone');await shot('card');
   assert.deepEqual(await p.evaluate(()=>window.fileProbes),[]);
   assert(await p.evaluate(()=>Object.hasOwn(navigator,'share')&&Array.isArray(window.fileProbes)));
   await press('letterRaw');
   assert(await p.locator('.printShare').isHidden());
   assert(await p.locator('[data-a=printSave]').isHidden());
   assert(!/-題字\.png$/.test(await p.locator('.printLinks a').getAttribute('download')));
   await press('letterRaw');await p.locator('.printShare').tap();
   await p.waitForFunction(()=>window.fileProbes.length===1);
   const [[name,type,bytes,start]]=await p.evaluate(()=>window.fileProbes);
   assert.match(name,/-題字\.png$/);assert.equal(type,'image/png');assert(bytes>100000);
   assert.equal(start,'137,80,78,71,13,10,26,10');
   await press('printSave');await p.getByText('已收藏 ✓').waitFor();await press('close');await press('closeWalk');
   await p.locator('.quietGarden').waitFor();
   assert.equal(await p.locator('dialog:not([open]) .picturePrint').count(),0);
   await g.open('?start&prints');await g.enter();await p.locator('.printIndex img[src]').waitFor();
   assert.match(await p.locator('.printIndex b').textContent(),/慢慢長大/);
   const tile=p.locator('.printIndex img[src]').first();
   await tile.evaluate(i=>i.decode());
   assert(await tile.evaluate(i=>i.naturalWidth<=360&&i.naturalHeight<=480));
   await press('printOpen');const full=p.locator('.picturePrint img');await full.evaluate(i=>i.decode());
   assert.equal(await full.evaluate(i=>atob(i.src.split(',')[1]).length),bytes);
   await press('close');await p.waitForTimeout(250);assert.equal(await p.locator('.picturePrint').count(),0);
   assert.equal(g.me.cash,150);assert.equal(g.me.plants[0].slot,7);assert.equal(g.calls.filter(x=>x.op==='move').length,1);
   assert.deepEqual(errors,[]);await g.clean();console.log('first-photo',width,'one placement, local share file',bytes,'bytes, reload OK')
  }catch(e){await snap(p,'newshot-failed-'+width,false).catch(()=>{});throw e}
  finally{await p.close()}
 }}finally{await b.close()}
}
run().catch(e=>{console.error(e.stack?.slice(0,720));process.exitCode=1});
