'use strict';
// Hold back the isolated API response to distinguish local 3D feedback from a
// confirmed change. This does not speed up the game's clock or contact players.
const assert=require('node:assert/strict');
const {launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const {returningHarness}=require('./market-memory.cjs');
const site=process.argv.includes('--site'),G=require('../src/model');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const wait=1400;
async function check(b,w,h){
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 const errors=[],timings=[],events=[];
 p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  let at;
  window.feedback=[];
  window.addEventListener('pointerup',()=>{at=performance.now()},{capture:true});
  new MutationObserver(()=>{
   const action=document.getElementById('game')?.dataset.preview;if(!action||!at)return;
   const start=at;at=0;
   const row={action,projectedMs:Math.round(performance.now()-start)};
   window.feedback.push(row);
   requestAnimationFrame(()=>requestAnimationFrame(()=>{row.nextPaintMs=Math.round(performance.now()-start)}));
  }).observe(document,{attributes:true,attributeFilter:['data-preview','data-steps'],subtree:true})
 });
 const store=returningHarness(),real=store.post;
 let reject=false;
 store.post=async(x,...headers)=>{
  const acting=x.op==='move'||x.op==='adjust'||x.op==='act'&&x.action.startsWith('snip:');
  if(!acting)return real(x,...headers);
  events.push(x.op==='adjust'?x.action:x.op);await delay(wait);
  if(reject)return {code:409,json:{error:'位置改變，請重新核對'}};
  const result=await real(x,...headers);timings.push(result['Server-Timing']);return result
 };
 const g=await attach(p,{site,backend:store,wall:false});
 const action=(a,v)=>'[data-a="'+a+'"]'+(v===undefined?'':'[data-v="'+v+'"]')+':visible';
 const click=(a,v)=>p.locator(action(a,v)).first().tap();
 const tap=async(a,v)=>{await click(a,v);await p.waitForTimeout(120);await p.waitForFunction(()=>!document.querySelector('.syncing'))};
 const shot=async n=>snap(p,'reaction-'+(site?'site-':'')+w+'-'+n,false);
 try{
  await g.open('?welcome');await g.enter();await p.locator('.quietGarden').waitFor();await p.waitForTimeout(420);
  const q=()=>g.me.plants.find(x=>x.id===1);assert.equal(q().slot,7);
  const angle=q().angle;
  await tap('move');await tap('slot',7);
  await click('nudge','left');await p.waitForSelector('#game[data-preview=move]');
  for(const [i,dir] of ['up','turn','right'].entries()){
   await click('nudge',dir);await p.waitForSelector('#game[data-steps="'+(i+1)+'"]')
  }
  assert.equal(q().angle,angle);await p.waitForFunction(()=>!document.querySelector('.syncing'));
  assert.deepEqual([q().dx,q().dz,q().angle],[0,-1,(angle+1)%12]);
  await click('slot',4);
  await p.waitForSelector('#game[data-preview=move]',{timeout:2350});
  assert.equal(q().slot,7);await p.waitForTimeout(200);await shot('move-pending');
  await p.waitForFunction(()=>!document.querySelector('.syncing'));assert.equal(q().slot,4);await shot('moved');
  await p.locator('[data-tool=cut][data-v="1"]:visible,[data-a=quick].cut[data-v="1"]:visible').first().tap();
  await tap('midCut');await tap('sliceReview');
  const counts=await p.locator('.sliceCheck figcaption b').allInnerTexts();assert.equal(counts.length,2);
  await click('commitPart');
  await p.waitForSelector('#game[data-preview=split]',{timeout:2350});assert.equal(q().phase,'idle');
  await p.waitForTimeout(540);await shot('cut-pending');
  await p.waitForFunction(()=>!document.querySelector('.syncing'));await p.waitForTimeout(235);
  assert.equal(q().phase,'dry');const rec=G.latestCut(q());
  assert.deepEqual(counts.map(x=>parseInt(x)),[rec.below,rec.above]);await shot('cut-confirmed');
  assert.equal(q().cut,1);
  await tap('home');
  const before=JSON.stringify(q());reject=true;
  await tap('move');await tap('slot',4);await click('slot',7);await p.waitForSelector('#game[data-preview=move]');
  await p.locator('#saveIssue').waitFor();assert.equal(before,JSON.stringify(q()));
  assert.equal(await p.locator('#game[data-preview]').count(),0);
  await tap('rejoin');await p.locator('.quietGarden').waitFor();assert.equal(q().slot,4);assert.equal(q().cut,1);
  assert.deepEqual(events,['left','up,turn,right','move','act','move']);assert.deepEqual(errors,[]);await g.clean();
  const samples=await p.evaluate(()=>window.feedback);assert.deepEqual(samples.map(x=>x.action),['move','move','move','move','move','split','move']);
  assert(samples.every(x=>x.nextPaintMs<wait&&x.nextPaintMs>=0),JSON.stringify(samples));
  assert(timings.every(x=>x.includes('optimistic')));
  console.log(JSON.stringify({w,h,simulatedWaitMs:wait,events,samples,server:timings,cut:counts,rollback:true,liveWrites:0}))
 }catch(e){
  console.error(await p.evaluate(()=>({buttons:Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth).map(v=>v.dataset.a).slice(-25),modal:document.querySelector('dialog[open]')?.textContent.slice(0,65),samples:window.feedback})),errors,events);
  await shot('failed');throw e
 }finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await check(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
