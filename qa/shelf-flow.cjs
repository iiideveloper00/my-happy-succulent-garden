'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),bench=require('./water-fixture.cjs');
const site=process.argv.includes('--site');
async function flow(b,w){
 const p=await b.newPage({viewport:{width:w,height:w===320?568:844},isMobile:true,hasTouch:true,locale:'zh-TW',timezoneId:'Asia/Taipei',serviceWorkers:'block'});
 const seed=bench(G,4,false);
 seed.cash=300;
 const g=await attach(p,{site,seed,wall:false}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});p.setDefaultTimeout(9000);
 const idle=async()=>{await p.waitForTimeout(190);await p.waitForFunction(()=>!document.querySelector('.syncing,.joining'))};
 const tap=async (k,v)=>{
  const parent=await p.locator('#modal[open]').count()?'#modal ':'';
  await p.locator(parent+'[data-a="'+k+'"]'+(v!=null?'[data-v="'+v+'"]':'')+':visible').first().tap();await idle()
 };
 const shot=async label=>{
  await snap(p,'rack-'+(site?'site-':'')+label+'-'+w,false);
  const over=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#modal[open] .inside,.basketBox,.trayFoot,.trayStep,.rackGrid,.rackMenu,.trayChoice')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className));
  assert.deepEqual(over,[])
 };
 try{
  await g.open('?welcome');await g.enter();await idle();await tap('shop');await tap('order',1);await tap('trayLocation','rack');
  await p.selectOption('#trayZone','2');await p.selectOption('#trayRack','1');
  await tap('trayMap');await tap('traySpot',2+G.N*53);await tap('traySpot',2+G.N*51);await shot('map');await tap('trayReturn');
  await tap('trayPay');await shot('after');
  assert.deepEqual(g.me.plants.slice(4).map(q=>q.slot),[53,51,50,52].map(n=>n*G.N+2));assert.equal(g.me.cash,180);
  await tap('close');await tap('shop');await tap('order',0);await tap('trayLocation','house');await tap('trayDelta',1);
  g.drop('orderBatch');await tap('trayPay');await p.locator('[data-a=rejoin]').waitFor();await shot('offline');
  assert.equal(g.me.cash,130);assert.equal(g.me.plants.length,10);await tap('rejoin');await p.locator('.quietGarden').waitFor();
  assert.equal(g.calls.filter(q=>q.op==='orderBatch').length,2);assert.equal(g.me.cash,130);
  await tap('zones');await tap('zone',2);await p.selectOption('#rackNum','1');await idle();await tap('seat',2+G.N*57);
  await shot('seat');await tap('trayPay');assert.equal(g.me.cash,130);assert.deepEqual(g.me.plants.slice(-2).map(q=>q.slot),[57,58].map(n=>n*G.N+2));
  await tap('close');await tap('shop');await tap('shop','pots');await tap('buy',1);await tap('trayDelta',1);await shot('empty');await tap('trayPay');
  assert.equal(g.me.stock[1],2);assert.equal(g.me.cash,70);await tap('close');
  await tap('shop');await tap('shop','supplies');await tap('supply',3);await tap('trayMax');await shot('material');await tap('trayPay');
  assert.equal(g.me.goods[3],10);assert.equal(g.me.cash,10);assert.equal(g.me.shelves.length,1);
  await g.clean();assert.deepEqual(errors,[]);console.log(w,'two batches on rack 2, one shelf fee, lost reply without duplicate, decorative pots, supply MAX OK')
 }catch(e){console.error(await p.locator('body').innerText().then(t=>t.slice(-240)));await snap(p,'rack-failure',false);throw e}
 finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const w of [320,390])await flow(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
