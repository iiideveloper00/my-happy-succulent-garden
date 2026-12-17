'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const site=process.argv.includes('--site');
async function one(b,w,h){
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 p.setDefaultTimeout(9500);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});
 let seed=G.openGarden(1800000000000);
 while(G.profile(seed.plants[0]).shape==='stones')seed=G.openGarden(1800000000000);
 const g=await attach(p,{seed,site,wall:false}),cdp=await p.context().newCDPSession(p);
 const shot=n=>snap(p,'first-'+(site?'site-':'')+n+'-'+w,false);
 const idle=async()=>{await p.waitForTimeout(220);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
 const tap=async a=>{await p.locator('[data-a="'+a+'"]:visible').first().tap();await idle()};
 const finger=async(type,point)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:point?[point]:[]});
 const mid=async el=>{const r=await p.locator(el).boundingBox();assert(r,el);return {x:r.x+r.width/2,y:r.y+r.height/2}};
 try{
  await g.open('?welcome');const at=Date.now();await g.enter();await p.locator('.seedTray').waitFor();await idle();
  const start=await mid('.seedPreview'),to=await mid('[data-slot="7"]');
  await finger('Start',start);
  for(let i=1;i<=8;i++)await finger('Move',{x:start.x+(to.x-start.x)*i/8,y:start.y+(to.y-start.y)*i/8});
  await finger('End');await idle();
  assert.equal(g.me.plants[0].slot,7);await shot('placed');
  await tap('guideWater');await finger('Start',await mid('#message [data-a=waterFine]'));
  await p.waitForTimeout(3050);await finger('End');await idle();
  assert(g.me.plants[0].dose.amount>=70&&g.me.plants[0].wet===1);await tap('waterFinish');
  await shot('name');await tap('guideName');await p.locator('#nick').fill('曉露');await tap('rename');
  await shot('reward');await tap('guideClaim');
  assert.equal(g.me.cash,154);assert.equal(g.me.plants[0].given,'曉露');
  assert.equal(await p.locator('#gardenGuide [data-a=guideClaim]').count(),0);
  assert(g.me.plants[0].gardenDiary.some(d=>d.text==='有了自己的名字'));const elapsed=Date.now()-at;
  await g.open('?welcome');assert.match(await p.locator('.gatePath.enter').innerText(),/繼續/);await g.enter();await idle();
  assert.equal(g.me.cash,154);assert.equal(g.me.plants[0].slot,7);
  assert.equal(g.calls.filter(x=>x.op==='claim').length,1);
  assert.deepEqual(errors,[]);await g.clean();console.log(JSON.stringify({w,h,elapsed,reward:g.me.cash-150,log:g.me.plants[0].gardenDiary.map(z=>z.text)}))
 }catch(e){await shot('fail');console.warn(await p.locator('body').innerText().then(s=>s.slice(-300)));throw e}finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await one(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
