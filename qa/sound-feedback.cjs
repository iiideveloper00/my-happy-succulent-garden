'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),bench=require('./water-fixture.cjs');
const site=process.argv.includes('--site');
async function sound(b){
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 const calls=[],errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('sounds.json'))calls.push(r.url())});
 p.setDefaultTimeout(12600);
 const g=await attach(p,{seed:bench(G,4,false),site,wall:false}),cdp=await p.context().newCDPSession(p);
 await p.addInitScript(()=>{
  const target=AudioParam.prototype.setTargetAtTime;
  window.gains=[];AudioParam.prototype.setTargetAtTime=function(v,...extra){window.gains.push(v);return target.apply(this,[v,...extra])}
 });
 const tap=async(a,v)=>{
  const inside=await p.locator('#modal[open]').count()?'#modal ':'';
  await p.locator(inside+'[data-a="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().tap();await p.waitForTimeout(350)
 };
 const sample=async sel=>{
  const r=await p.locator(sel).boundingBox();assert(r);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
  await p.waitForTimeout(1020);const level=await p.evaluate(()=>GardenSound.status().flow);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(910);
  const after=await p.evaluate(()=>GardenSound.status().flow);assert.equal(after,0);return level
 };
 try{
  await g.open('?audio');await g.enter();await p.locator('.soundBox').waitFor();
  assert.equal(calls.length,0);await tap('master');
  await p.waitForFunction(()=>GardenSound.status().beds.includes('porch'));assert.equal(calls.length,1);
  await tap('voiceSample');await p.waitForFunction(()=>GardenSound.status().speaking);await p.waitForFunction(()=>!GardenSound.status().speaking);
  const gains=await p.evaluate(()=>window.gains);
  assert(gains.some(n=>Math.abs(n-.08)<.00001));assert(gains.some(n=>Math.abs(n-.44)<.00001));
  await tap('close');await tap('waterDesk');await p.locator('.wetNav').waitFor();
  const hose=await sample('[data-water-id="1"]');await tap('waterMode','can');await tap('waterTarget',2);
  const can=await sample('#message [data-a=waterFine]');
  assert(hose>can&&can>0,'audio gains '+hose+' '+can);assert.equal(calls.length,1);
  await g.open('?audio');await g.enter();await p.locator('.soundBox').waitFor();
  assert.equal(await p.locator('[data-a=master]').getAttribute('aria-pressed'),'true');
  await tap('master');const off=await p.evaluate(()=>GardenSound.status());
  assert(!off.enabled&&!off.beds.length&&!off.speaking&&!off.fx&&!off.flow);
  await g.open('?welcome');await p.locator('.hallTop [data-door=options]').tap();
  await p.locator('[data-opt=quality]').selectOption('low');await p.locator('[data-opt=still]').check();await p.locator('#doorSheet [data-door=cancel]').first().tap();
  await g.enter();assert(await p.evaluate(()=>GardenDoor.reduced()&&GardenDoor.quality()==='low'&&!GardenSound.status().enabled));
  const requests=calls.length;
  await tap('waterDesk');await p.locator('.wetNav').waitFor();const muted=await sample('[data-water-id="3"]');
  assert.equal(muted,0);assert.equal(calls.length,requests);assert.deepEqual(errors,[]);await g.clean();
  console.log(JSON.stringify({hose,can,muted,ducking:true,quality:'low',reduced:true}))
 }catch(e){await snap(p,'soundcheck-fail',false);console.warn((await p.locator('body').innerText()).slice(-240),errors);throw e}finally{await p.close()}
}
(async()=>{const b=await launch();try{await sound(b)}finally{await b.close()}})().catch(e=>{console.error(e.message.slice(0,570));process.exitCode=1});
