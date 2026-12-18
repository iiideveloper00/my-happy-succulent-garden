'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,attach,site}=require('./solo-browser.cjs');
async function care(b,w,h){
 const g=await attach(b,w,h),{go,p,tap,act,shot,state}=g,cdp=await p.context().newCDPSession(p);
 const wait=async()=>{await p.waitForTimeout(280);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
 const finger=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:point?[point]:[]});
 const mid=async el=>{const r=await p.locator(el).boundingBox();assert(r,el);return {x:r.x+r.width/2,y:r.y+r.height/2}};
 try{
  await go('?welcome');await tap('.enter');
  await p.locator('.seedTray').waitFor();await wait();
  const from=await mid('.seedPreview'),to=await mid('[data-slot="7"]');
  await finger('Start',from);
  for(let i=1;i<=8;i++)await finger('Move',{x:from.x+(to.x-from.x)*i/8,y:from.y+(to.y-from.y)*i/8});
  await finger('End');await wait();
  assert.equal((await state()).plants[0].slot,7);await shot('placed');
  await act('guideWater');await finger('Start',await mid('#message [data-a=waterFine]'));
  await p.waitForTimeout(3050);await finger('End');await wait();
  const first=(await state()).plants[0];assert(first.dose.amount>=70&&first.wet===1);
  await shot('watered');await act('waterFinish');
  await act('guideName');await p.locator('#nick').fill('曉露');await act('rename');
  await shot('reward');await act('guideClaim');
  const s=await state();assert.equal(s.cash,154);assert.equal(s.plants[0].given,'曉露');
  assert.equal(await p.locator('#gardenGuide [data-a=guideClaim]').count(),0);
  await act('shop');await act('order',1);await act('trayLocation','table');await act('trayPay');await wait();
  let live=await state();assert.equal(live.cash,54);
  for(let i=2;i<=5;i++){
   const receipt=await p.evaluate(({rev,id})=>GardenDoor.post({op:'act',action:'water',id,rev}),{rev:live.rev,id:i});
   live=receipt.me;
  }
  // Only QA advances time. No production button is used to skip a cycle.
  const deadline=Math.max(...live.plants.flatMap(q=>[q.arrivalAt||0,q.due||0]));
  assert(deadline>live.savedAt);
  await p.clock.setFixedTime(new Date(deadline+1000));await go('?welcome');await tap('.enter');
  await p.waitForSelector('[data-a=shop]:visible');await wait();
  let grown=await state();
  let sellable=grown.plants.find(q=>q.id!==1&&G.fixedQuote(q)>0);
  if(!sellable)sellable=grown.plants.find(q=>G.fixedQuote(q)>0);
  assert(sellable,JSON.stringify(grown.plants.map(q=>[q.id,q.cycles,q.grade,q.due,G.saleBlock(q)])));
  const {id}=sellable,price=G.fixedQuote(sellable);assert.equal(price,G.fixedPrices[G.grade(sellable)]);
  await act('shop');await act('shop','sale');await wait();await shot('ready');
  await act('ask',id);await shot('confirm');
  const summary=await p.locator('.soloBill').innerText();assert(summary.includes(String(price)));assert(summary.includes(String(price+54)));
  await act('shop','sale');assert.equal((await state()).cash,54);
  await act('ask',id);await act('sell',id);await wait();await shot('sold');
  const result=await state();assert.equal(result.cash,price+54);assert.equal(result.plants.length,4);assert(!G.by(result,id));
  const late=await p.evaluate(async x=>{try{await GardenDoor.post(x);return false}catch(e){return !!e.safe}},
    {op:'wholesale',id,seal:G.accession(sellable),price,rev:result.rev});
  assert(late);assert.equal((await state()).cash,54+price);
  await act('records');await shot('ledger');await act('trail');await shot('history');
  await go('?welcome');await tap('.enter');await p.waitForSelector('[data-a=shop]:visible');
  const reload=await state();assert.deepEqual(reload.sold,result.sold);assert.equal(reload.cash,result.cash);
  assert.deepEqual(g.errors,[]);assert.deepEqual(g.calls,[]);
  console.log(JSON.stringify({w,h,site,drag:true,water:first.dose.amount,name:'曉露',firstTask:s.cash,sale:price,duplicateRejected:late,cash:reload.cash,api:g.calls.length,qaTime:true}))
 }catch(e){await g.debug();await shot('care-error');throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await care(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
