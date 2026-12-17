'use strict';
const {launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),G=require('../src/model.js'),bench=require('./water-fixture.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rows=[],site=process.argv.includes('--site');
async function check(b,w,h){
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'zh-TW',timezoneId:'Asia/Taipei',serviceWorkers:'block'});
 p.setDefaultTimeout(12500);
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 const seed=bench(G,6,false),ill=seed.plants[5];
 ill.rot=1;ill.stress=2;seed.goods=[0,0,0,0];
 assert(G.timed(seed,ill,'clinic:see:3',Date.now()));assert(G.timed(seed,ill,'clinic:hold',Date.now()));assert(G.valid(seed));
 const g=await attach(p,{seed,site}),cdp=await p.context().newCDPSession(p);
 const report={w,h,site};rows.push(report);
 const a=(k,v)=>p.locator('[data-a="'+k+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first();
 const settled=async()=>{await p.waitForTimeout(165);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
 const tap=async(k,v)=>{await a(k,v).tap();await settled()};
 const shot=async name=>{
  const over=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside,#wetNote,#wetHint')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.id,e.scrollWidth,e.clientWidth]));
  assert.deepEqual(over,[]);assert.deepEqual(errors,[]);await snap(p,'care-'+(site?'site-':'')+name+'-'+w,false)
 };
 const touch=async(el,ms)=>{
  const box=await el.boundingBox();assert(box);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  await p.waitForTimeout(ms);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settled()
 };
 try{
  await g.open('?start&water');await g.enter();await p.locator('.wetNav').waitFor();
  await touch(a('waterTarget',1),820);assert(g.me.plants[0].dose.amount>=15);report.hose=g.me.plants[0].dose.amount;
  await tap('waterMode','can');await tap('waterTarget',2);
  await touch(p.locator('#message [data-a=waterFine]'),3370);
  report.can=g.me.plants[1].dose.amount;assert(report.can>=70&&report.can<105);await shot('can');
  await tap('waterMeter');assert.match(await p.locator('#wetNote').textContent(),/格/);await tap('waterMeter');
  await tap('waterGrid');await tap('waterMode','basin');await tap('waterTarget',3);await shot('assist');
  await tap('waterLower');assert(g.me.plants[2].liftAt);await shot('countdown');
  // Fold the tab while the isolated room advances beyond its own deadline.
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'});g.store.advance(16000);await cdp.send('Page.setWebLifecycleState',{state:'active'});
  await g.open('?start&water');await g.enter();await p.locator('.wetNav').waitFor();
  const auto=g.me.plants[2];assert.equal(auto.dose.amount,85);assert(!auto.liftAt&&!auto.dipAt&&!auto.floodDue);report.auto=auto.dose.amount;
  await tap('waterMode','basin');await tap('waterTarget',4);await tap('waterAssist');await tap('waterLower');
  assert(!g.me.plants[3].liftAt&&g.me.plants[3].dipAt);
  await g.open('?welcome');await g.enter();await p.waitForSelector('[data-water-state=bath]');
  g.store.advance(21000);await tap('waterRaise');assert(g.me.plants[3].floodDue);
  await shot('pool');await tap('waterDrain');await shot('drained');assert(!g.me.plants[3].floodDue);report.drained=true;
  await tap('waterGrid');await tap('waterMode','basin');await tap('waterTarget',5);
  if(await a('waterAssist').getAttribute('aria-pressed')==='false')await tap('waterAssist');
  g.drop('act');await tap('waterLower');await a('rejoin').waitFor();assert(g.me.plants[4].liftAt);await tap('rejoin');await p.waitForSelector('[data-water-state=bath]');
  assert.equal(g.calls.filter(c=>c.id===5&&c.action==='irrigate:basin:auto').length,1);
  await tap('waterRaise');assert(g.me.plants[4].dose.amount<85);report.early=g.me.plants[4].dose.amount;
  await tap('waterFinish');await tap('slot',5);
  if(!await a('prepareCare').isVisible()){await tap('quietMenu');await p.locator('#modal [data-a=clinic][data-v="6"]').tap();await settled()}
  if(!await a('prepareCare').isVisible())await tap('lens',3);
  await tap('prepareCare');await shot('soil');await tap('careKitAsk');await shot('total');await tap('careKitBuy');
  assert.equal(g.me.cash,65);assert.deepEqual(g.me.goods,[0,9,9,0]);assert.equal(g.me.plants[5].exam.phase,'watch');
  report.kit={coins:g.me.cash,goods:g.me.goods};await g.clean();assert.deepEqual(errors,[]);
  console.log('PASS',JSON.stringify(report))
 }catch(e){
  await snap(p,'care-fail-'+w,false);console.error(errors,await p.locator('body').innerText().then(t=>t.slice(0,300)),g.calls.slice(-5));throw e
 }finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await check(b,w,h)}finally{await b.close()}
 fs.writeFileSync(path.join(__dirname,'care-'+(site?'site':'local')+'.json'),JSON.stringify(rows,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
