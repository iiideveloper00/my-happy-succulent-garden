'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),{returningHarness}=require('./market-memory.cjs');
const site=process.argv.includes('--site');
async function trade(b,w,h){
 const backend=returningHarness(),errors=[];
 async function make(){
  const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>{errors.push(e.message);console.warn(e.stack?.slice(0,220))});
  const g=await attach(p,{backend,site,wall:false});
  const shot=async n=>{
   await snap(p,'friends-'+(site?'site-':'')+n+'-'+w,false);
   const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside,.tradeReadout,.transaction')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));assert.deepEqual(wide,[])
  };
  const idle=async(ms=290)=>{await p.waitForTimeout(ms);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
  const tap=async (a,v)=>{const scope=await p.locator('#modal[open]').count()?'#modal ':'';await p.locator(scope+'[data-a="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().tap();await idle()};
  const ready=()=>p.locator('.quietGarden:visible').waitFor({state:'attached'});
  const shop=async()=>{await tap('quietMenu');await tap('friends');await p.locator('.marketTabs').waitFor()};
  return {p,g,tap,shot,idle,ready,shop}
 }
 const a=await make(),d=await make();
 try{
  await a.g.open('?friends');await a.tap('join','new');await a.tap('roomShare');
  const url=new URL(await a.p.locator('.roomLink').inputValue());assert.equal(url.search,'?welcome');assert.match(url.hash,/^#room=[0-9A-F]{10}$/);
  const room=url.hash.slice(6);const beginWrites=backend.stats.writes;
  await d.g.open(url.search+url.hash);await d.p.locator('[data-a=confirmRoom]').waitFor();await d.idle();await d.shot('invite');
  assert(!d.g.me);assert.equal(backend.stats.writes,beginWrites);assert.equal(d.g.calls.filter(c=>c.op==='peek').length,1);
  await d.tap('confirmRoom',room);await d.ready();assert.notEqual(a.g.me.no,d.g.me.no);
  await a.tap('board');await a.tap('pick');await a.tap('post',1);await a.tap('price','1,50');await a.shot('listing');
  const plant=G.accession(G.by(a.g.me,1));
  await a.tap('publish');assert(G.by(a.g.me,1).offer);
  await d.shop();await d.tap('inspect',0);await d.shot('detail');
  await d.tap('preview',0);await d.tap('orbit');await d.tap('inspect',0);
  await d.tap('confirm','0,0');await d.shot('price');
  assert.match(await d.p.locator('.transactionCost').innerText(),/100 金幣/);
  assert.equal(d.g.me.cash,150);
  await d.tap('inspect',0);assert.equal(d.g.me.cash,150);
  await d.tap('confirm','0,0');d.g.drop('take');await d.tap('take');
  await d.p.locator('[data-a=rejoin]').waitFor();await d.shot('lost');await d.tap('rejoin');await d.ready();
  assert.equal(d.g.calls.filter(c=>c.op==='take').length,1);
  assert.equal(d.g.me.cash,100);assert.equal(d.g.me.plants.length,6);
  const bought=d.g.me.plants.find(q=>G.accession(q)===plant);
  assert.equal(bought.trades,1);assert.equal(G.remaining(bought),2);
  await a.tap('friends');assert.equal(a.g.me.cash,200);assert.equal(a.g.me.plants.length,4);assert(!G.by(a.g.me,1));
  // Transfer the same plant in the opposite direction through the UI.
  await d.shop();await d.tap('pick');await d.tap('post',bought.id);
  await d.p.locator('#want').selectOption(String(G.species(G.by(a.g.me,2))));await d.tap('swap');await d.tap('publish');
  await a.tap('friends');await a.tap('inspect',0);
  assert.match(await a.p.locator('.tradeReadout').textContent(),/50 金幣/);
  await a.tap('confirm','0,2');await a.shot('swap');await a.tap('take');await d.tap('friends');
  const acquired=a.g.me.plants.find(q=>G.accession(q)===plant);
  assert.equal(acquired.trades,2);assert.equal(G.remaining(acquired),1);
  assert.equal(a.g.me.cash,200);assert.equal(d.g.me.cash,100);assert.equal(d.g.me.plants.length,6);
  assert.equal(new Set([...a.g.me.plants,...d.g.me.plants].map(G.accession)).size,10);
  assert.deepEqual(errors,[]);await a.g.clean();await d.g.clean();console.log({w,h,lostReceipt:true,cash:[a.g.me.cash,d.g.me.cash],remaining:G.remaining(acquired)})
 }catch(e){
  for(const [who,q] of [['a',a],['b',d]]){await q.shot('fail-'+who).catch(()=>{});console.warn(who,(await q.p.locator('body').innerText()).slice(-175))}
  throw e
 }finally{await d.p.close();await a.p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await trade(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
