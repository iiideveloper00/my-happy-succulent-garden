'use strict';
const assert=require('node:assert/strict'),{launch,attach,site}=require('./solo-browser.cjs');
async function check(b,w,h){
 const g=await attach(b,w,h),{p,go,act,shot,state}=g;
 const noSlide=async()=>{
  const size=await p.evaluate(()=>Math.max(document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('dialog[open],dialog[open] .inside,.weatherBox')).map(c=>c.scrollWidth-c.clientWidth)));
  assert(size<3,'overflow '+size)
 };
 const day=8640000;
 try{
  await go('?start');await act('slot',7);await act('skipGuide');
  const first=await state();
  await act('time');await noSlide();await act('climateMap');await act('environment',7);
  await act('propose','cover');await act('propose','tie');await noSlide();await shot('rack');
  assert.equal((await state()).cash,150);await act('applyEnvironment',7);
  const r=await state();assert.equal(r.cash,122);assert(r.land[7].plan.cover&&r.land[7].plan.tie);
  await act('time');await act('environment',7);await act('propose','cover');await act('applyEnvironment',7);
  assert.equal((await state()).cash,122);
  // This QA clock only lets us test the existing weather schedule on demand.
  const onDay=async d=>{
   await p.clock.setFixedTime(new Date(first.epoch+(d-1)*day));await go('?start');
   await p.waitForSelector('[data-a=time]:visible');await p.waitForTimeout(480)
  };
  await onDay(4);await shot('rain');await act('time');await noSlide();await shot('weather');
  assert.match(await p.locator('.skyPanel').innerText(),/連雨/);
  await act('areaRescue',7);assert((await state()).land[7].indoor);
  await onDay(6);await act('time');await noSlide();await shot('storm-warning');
  assert.match(await p.locator('.skyPanel').innerText(),/颱風將至/);
  await onDay(7);await act('time');assert.match(await p.locator('.skyPanel').innerText(),/強風和雨/);
  const q=await state();assert(!q.plants[0].tipped);assert(q.land[7].indoor);assert.equal(q.cash,122);
  await act('environment',7);await act('propose','place-2');await act('propose','hours-up');await act('propose','start-up');
  await noSlide();await shot('lamps');await act('applyEnvironment',7);
  const end=await state();assert.equal(end.cash,87);
  assert.equal(end.land[7].plan.start,8);assert.equal(end.land[7].plan.hours,14);
  await go('?start');await p.waitForSelector('[data-a=time]:visible');
  assert.deepEqual((await state()).land[7].plan,end.land[7].plan);assert.equal((await state()).cash,87);
  assert.deepEqual(g.errors,[]);assert.deepEqual(g.calls,[]);
  console.log(JSON.stringify({w,h,site,shelf:true,forecast:true,storm:true,rescue:true,lamp:true,qaTime:true,balance:87,api:0}))
 }catch(e){await g.debug();await shot('weather-error');throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await check(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
