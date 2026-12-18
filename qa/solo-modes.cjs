'use strict';
const assert=require('node:assert/strict'),{launch,attach,site}=require('./solo-browser.cjs');
async function exercise(b,w,h){
 const g=await attach(b,w,h),{p,go,act,tap,shot,state}=g;
 const clean=async()=>{
  assert.deepEqual(g.errors,[]);assert.deepEqual(g.calls,[]);
  const r=await p.evaluate(()=>({width:document.documentElement.scrollWidth,inner:innerWidth,text:document.body.innerText}));
  assert(r.width<=r.inner+1);assert.doesNotMatch(r.text,/好友房|親友專屬|房號|自由市場|玩家市場|拍賣場|交易市場/)
 };
 try{
  await p.addInitScript(()=>{
   if(!location.search.includes('noGPU'))return;
   const old=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(...args){return String(args[0]).includes('webgl')?null:old.apply(this,args)}
  });
  await go('?welcome&noGPU');await tap('.enter');await clean();
  await p.waitForSelector('[data-door=twod]');await shot('no-webgl');
  await tap('[data-door=twod]');
  await p.locator('[data-lite=put]').tap();await p.locator('[data-lite=slot][data-n="7"]').tap();
  await p.waitForSelector('.litePot');const before=await state();
  assert.equal(before.cash,150);assert.equal(before.plants[0].slot,7);
  await clean();await shot('light');
  await go('?welcome');await tap('.hallPlant');
  await p.waitForSelector('[data-a=shop]');
  const restored=await state();assert.equal(restored.plants[0].origin,before.plants[0].origin);assert.equal(restored.plants[0].slot,7);
  await go('?village');await p.waitForSelector('[data-a=learn][data-v=hello]');
  await clean();await shot('village');await act('learn','hello');
  await p.waitForSelector('[data-a=learn][data-v=fresh]');await act('learn','fresh');
  await go('?village&lite');await p.waitForSelector('[data-lite=pick]');await clean();await shot('light-lesson');
  await p.locator('[data-lite=pick]').tap();await p.waitForSelector('[data-lite=take]');
  await go('?village');await p.waitForSelector('[data-a=learn][data-v=take]');
  const history=[];
  for(let i=0;i<50;i++){
   await p.waitForTimeout(240);
   const stage=await p.locator('.newVillage').getAttribute('data-stage');history.push(stage);
   assert.equal(await p.locator('[data-a=shop]:visible').count(),0);
   if(stage==='finish')break;
   const command=p.locator('#vPanel [data-a=learn]:visible').first();
   if(await command.count()){
    if(stage==='choice'){await shot('branches');await act('learn',w===320?'split':'choice')}
    else await command.tap()
   }
   await p.waitForFunction(v=>document.querySelector('.newVillage')?.dataset.stage!==v,stage);
  }
  assert.equal(history.at(-1),'finish');
  assert.equal(history.includes('split'),w===320);
  await clean();await shot('village-end');
  await tap('#vPanel a[data-a=start]');await p.waitForSelector('[data-a=shop]');
  const after=await state();assert.equal(after.cash,150);assert.equal(after.plants.length,1);
  assert.equal(after.plants[0].origin,before.plants[0].origin);await clean();
  console.log(JSON.stringify({w,h,site,light:true,lessonCompleted:true,branch:w===320?'divide':'cluster',cash:150,api:0}))
 }catch(e){await g.debug();await shot('mode-error');throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await exercise(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
