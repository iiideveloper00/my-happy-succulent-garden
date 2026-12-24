'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const {launch,attach,site}=require('./solo-browser.cjs');
const G=require('../src/model.js');
const forbidden=/好友房|好友市場|自由市場|拍賣場|拜訪好友|好友清單|多人連線|建立房間|親友專屬/;
async function walk(b,w,h){
 const g=await attach(b,w,h),{go,p,act,tap,state,shot}=g;
 const clean=async()=>{
  const check=await p.evaluate(()=>({text:document.body.innerText,width:document.documentElement.scrollWidth,inner:innerWidth,
   overflow:[...document.querySelectorAll('dialog[open],dialog[open]>.inside')].some(e=>e.scrollWidth>e.clientWidth+2)}));
  assert(!forbidden.test(check.text));assert(check.width<=check.inner+1);assert(!check.overflow);
  assert.deepEqual(g.errors,[]);assert.deepEqual(g.calls,[])
 };
 const enter=async()=>{await tap('.enter');await p.locator('[data-a=slot]:visible').first().waitFor()};
 const timings=[];
 try{
  await go('?welcome&cover=paddles');
  await p.waitForFunction(()=>document.querySelector('.hallPlant img')?.naturalWidth>1);
  await clean();await shot('home');
  await tap('.hallCup');await clean();
  assert.doesNotMatch(await p.locator('.cupPage').innerText(),/獎|金幣|遊戲幣|倍/);
  await shot('coffee');await tap('#cupBack');
  await enter();await p.waitForSelector('[data-a=selectSeed]');
  await clean();await shot('seed');
  await p.evaluate(()=>{
   const old=GardenDoor.post;
   window.stats=[];
   GardenDoor.post=async x=>{
    const start=performance.now(),out=await old(x);
    window.stats.push({op:x.op,t:Math.round(performance.now()-start)});return out
   }
  });
  await act('slot',7);await act('skipGuide');
  const one=await state();assert.equal(one.cash,150);assert.equal(one.plants.length,1);
  await act('shop');await act('order',1);await act('trayLocation','table');
  await clean();await shot('cart');await act('trayPay');await p.waitForTimeout(490);
  const bought=await state();assert.equal(bought.cash,50);assert.equal(bought.plants.length,5);
  await clean();await shot('table');
  assert(await p.evaluate(()=>{
   const guide=document.querySelector('.dayPrompt')?.getBoundingClientRect();
   return [...document.querySelectorAll('.cutTag button')].every(el=>{
    const r=el.getBoundingClientRect();
    return (!guide||r.top>=guide.bottom||r.left>=guide.right)&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })
  }),'garden hint covers a plant tool');
  if(await p.locator('[data-a=walkHide]:visible').count())await act('walkHide');
  await act('slot',0);
  const arrows=p.locator('#top .benchFlip button');
  await arrows.first().waitFor();await shot('flip');
  const ids=await arrows.evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.v)));
  assert.deepEqual(ids,[1,3]);
  await tap('#top .benchFlip button:last-child');
  assert.equal(await arrows.first().getAttribute('data-v'),'2');
  await tap('#top .benchFlip button:first-child');
  await act('quietMenu');await tap('dialog .benchFlip button:first-child');
  assert.equal((await state()).cash,50);
  await act('home');
  await act('move');await act('slot',7);await act('slot',10);
  const moved=await state();assert.equal(moved.plants[0].slot,10);assert.equal(moved.plants[0].origin,one.plants[0].origin);
  await tap('[data-tool=cut][data-v="2"]');
  await act('midCut');await act('sliceReview');
  const counts=await p.locator('.sliceCheck figcaption b').allInnerTexts();
  await shot('cut-before');
  await act('commitPart');await p.waitForTimeout(570);await shot('cut-after');
  const current=await state(),q=G.by(current,2),record=G.latestCut(q);
  assert.deepEqual(counts.map(s=>parseInt(s)),[record.below,record.above]);assert.equal(q.cut,1);
  await act('home');await act('quietMenu');await clean();await shot('menu');
  await act('quests');await act('claim');await act('close');assert.equal((await state()).cash,55);
  await act('shop');await act('shop','sale');await clean();await shot('sale');
  await act('records');await act('records','0,1');await clean();await act('trail');await clean();await act('close');
  await act('shop');await act('order',3);
  assert(await p.locator('[data-a=trayPay]').isDisabled());
  assert(await p.locator('#trayReceipt [data-a=quests]').isVisible());
  await clean();await shot('short');await act('quests');await act('close');
  timings.push(...await p.evaluate(()=>window.stats.filter(x=>x.op!=='join')));
  // A new tab may not update an old revision even after the first tab closes.
  const stale=await state();
  await act('move');await act('slot',10);await act('nudge','turn');await act('home');
  const other=await attach(b,w,h,p.context());await other.go('?welcome');
  const denied=await other.p.evaluate(async rev=>{
   try{await GardenDoor.post({op:'move',id:1,to:7,rev});return false}catch(e){return e.safe}
  },stale.rev);assert(denied);await other.p.close();
  await go('?welcome');assert.match(await p.locator('.enter').innerText(),/繼續/);await enter();
  const recovered=await state();assert.equal(recovered.cash,55);assert.equal(recovered.plants[0].slot,10);
  assert.equal(G.by(recovered,2).cut,1);await clean();await shot('resume');
  const keys=await p.evaluate(()=>Object.values(localStorage).join(''));
  assert(!/"cash":|"orders":|"plants":|"goods":/.test(keys));
  await go('?welcome');await tap('[data-door=recover]');await p.waitForSelector('[data-door=archive]');
  const download=p.waitForEvent('download');await tap('[data-door=archive]');const handle=await download;
  const data=await fs.readFile(await handle.path()),code=await p.locator('#backupSecret').inputValue();
  assert(!data.includes(Buffer.from('cash')));assert(code.length>35);
  const otherDevice=await attach(b,w,h);await otherDevice.go('?welcome');await otherDevice.tap('[data-door=recover]');
  const restore=async input=>{
   await otherDevice.p.locator('#saveAttachment').setInputFiles({name:'private.garden',mimeType:'application/octet-stream',buffer:input});
   await otherDevice.p.fill('#migrationPhrase',code);await otherDevice.tap('[data-door=restore]')
  };
  const damaged=Buffer.from(data);damaged[damaged.length-1]^=1;await restore(damaged);
  assert(!await otherDevice.p.evaluate(()=>GardenDoor.post({op:'info'}).then(r=>r.joined)));
  await restore(data);
  assert.equal((await otherDevice.state()).cash,55);
  await assert.rejects(otherDevice.p.evaluate(()=>GardenDoor.post({op:'restore'})));
  assert.deepEqual(otherDevice.errors,[]);assert.deepEqual(otherDevice.calls,[]);await otherDevice.p.close();
  console.log(JSON.stringify({w,h,site,timings,cash:55,pots:5,split:counts,backup:true,staleRejected:true,api:g.calls.length}))
 }catch(e){await g.debug();await shot('failed');throw e}
 finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await walk(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
