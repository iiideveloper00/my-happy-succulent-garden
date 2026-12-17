'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),bench=require('./water-fixture.cjs');
const site=process.argv.includes('--site');
async function check(browser,width){
 const height=width===320?568:844;
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});p.setDefaultTimeout(8000);
 const seed=bench(G,4,false),g=await attach(p,{site,seed,wall:false});
 const wait=async()=>{await p.waitForTimeout(180);await p.waitForFunction(()=>!document.querySelector('.syncing,.joining'))};
 const tap=async (a,n)=>{
  const main=await p.locator('#modal[open]').count()?'#modal ':'';
  await p.locator(main+'[data-a="'+a+'"]'+(n!=null?'[data-v="'+n+'"]':'')+':visible').first().tap();await wait()
 };
 const shot=async k=>{
  await snap(p,'batch-'+(site?'site-':'')+k+'-'+width,false);
  const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside,.basketBox,.trayTabs,.trayMoney,.trayFoot,.trayStep,.trayProduct,.trayMap')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));assert.deepEqual(wide,[])
 };
 const qty=()=>p.locator('#trayQty').inputValue();
 const max=()=>p.locator('.maxBtn b').textContent();
 try{
  await g.open('?welcome');await g.enter();await wait();
  await tap('shop');await tap('atlas');await p.fill('#findPlant','唐印');await tap('findPlant');await tap('plantInfo',69);await tap('species',69);await tap('order',1);
  assert.equal(await qty(),'4');await tap('trayDelta',-1);assert.equal(await qty(),'3');await tap('trayDelta',1);
  await tap('trayMax');assert.equal(await qty(),'6');await shot('max');
  await tap('trayLocation','rack');assert.equal(await max(),'5');assert(await p.locator('[data-a=trayPay]').isDisabled());
  await tap('trayMax');assert.equal(await qty(),'5');await shot('fee');
  await tap('trayLocation','house');await p.fill('#trayQty','6');await tap('trayPay');
  assert.equal(g.me.plants.length,10);assert.equal(g.me.cash,0);assert.equal(g.me.plants.filter(q=>q.sp===69&&q.slot<0).length,6);
  await shot('arrived');await tap('batchRecent');await tap('trayChoose');await tap('trayMany',0);
  for(const n of [7,5,9])await tap('trayToggle',n);
  await shot('choose');await tap('trayReturn');await tap('trayMap');
  for(const n of [13,7,16])await tap('traySpot',n);
  await shot('table');await tap('trayReturn');await shot('free');await tap('trayPay');
  assert.deepEqual([7,5,9].map(i=>G.by(g.me,i).slot),[13,7,16]);assert.equal(g.me.cash,0);
  await shot('garden');await tap('nursery');await shot('room');await tap('batchMove');await tap('trayLocation','rack');
  assert(await p.locator('[data-a=trayPay]').isDisabled());await tap('trayLocation','table');await tap('trayPay');
  assert.equal(g.me.plants.filter(q=>q.slot<0).length,0);assert.equal(new Set(g.me.plants.map(q=>q.slot)).size,10);
  assert.equal(g.calls.filter(c=>c.op==='orderBatch').length,3);
  const ids=g.me.plants.map(q=>[G.accession(q),q.slot]);
  await g.open('?welcome');await g.enter();await wait();assert.equal(g.me.cash,0);assert.deepEqual(g.me.plants.map(q=>[G.accession(q),q.slot]),ids);
  await g.clean();assert.deepEqual(errors,[]);
  console.log('唐印',width,'MAX 6, new shelf 5, 0 balance, six placed in two groups with three hand-picked destinations, reload OK');
 }catch(e){console.warn(await p.locator('body').innerText().then(t=>t.slice(-270)));await snap(p,'batch-error',false);throw e}
 finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const w of [320,390])await check(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
