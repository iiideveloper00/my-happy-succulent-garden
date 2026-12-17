'use strict';
const {launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),{marketHarness}=require('./market-memory.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const qa=[],failures=[];
async function boot(b,width,backend,disabled=true){
 const p=await b.newPage({viewport:{width,height:width===320?568:844},isMobile:true,hasTouch:true,locale:'zh-TW',timezoneId:'Asia/Taipei'});
 p.setDefaultTimeout(10000);p.on('pageerror',err=>failures.push(err.message));
 if(disabled)await p.addInitScript(()=>{
  const base=HTMLCanvasElement.prototype.getContext;window.enableGraphics=false;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
   if(!window.enableGraphics&&String(kind).includes('webgl'))return null;
   return base.apply(this,[kind,...args])
  }
 });
 const h=await attach(p,{backend,wall:false});
 const wait=async sel=>p.locator(sel).first().waitFor({state:'visible'});
 const tap=async sel=>{await p.locator(sel+':visible').first().tap();await p.waitForTimeout(120);await p.waitForFunction(()=>!document.querySelector('.syncing'))};
 return {p,h,tap,wait,click:k=>tap('[data-a="'+k+'"]'),door:k=>tap('[data-door="'+k+'"]')}
}
async function hint(page){return page.locator('body').innerText().then(t=>t.replace(/SG1-[^ ]+/g,'[private]').slice(0,260))}
async function basic(b,width){
 const backend=marketHarness(),{p,h,tap,wait,door,click}=await boot(b,width,backend);
 const a=k=>tap('[data-lite="'+k+'"]');
 const shot=label=>snap(p,'spring-'+label+'-'+width,false);
 try{
  await h.open('?welcome');await door('garden');await wait('#doorSheet[open]');assert.equal(backend.stats.writes,0);await shot('graphics');
  await door('retry');await wait('#doorSheet[open]');assert.equal(h.calls.length,0);
  await tap('#doorSheet a[href="?welcome"]');await wait('#entryHall');await door('room');await door('twod');await wait('#liteCode');
  assert.equal(h.calls.length,0);
  await h.open('?village');await wait('#doorSheet[open]');await door('twod');await wait('[data-lite=hello]');await a('hello');
  await wait('[data-lite=fresh]');
  assert.deepEqual(await p.locator('.liteMain').evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]),['rgb(33, 78, 66)','rgb(255, 248, 235)']);
  assert.equal(await p.locator('.liteArea header button').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  await shot('lite-tutorial');assert.equal(h.calls.length,0);
  await h.open('?welcome');await door('garden');await door('twod');await wait('[data-lite=put]');
  const original=h.me.plants[0].origin;assert.equal(h.me.cash,150);
  const list=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname));
  assert(list.includes('/care.js')&&!list.includes('/garden.js')&&!list.includes('/music/out/sounds.json'));
  await a('put');await tap('[data-lite=slot][data-n="7"]');await wait('[data-lite=water]');await a('water');
  assert.equal(h.me.plants[0].slot,7);assert.equal(h.me.plants[0].wet,1);await shot('lite');
  await a('protect');await a('rescue');await wait('#ownRescue');
  const code=await p.locator('#ownRescue').inputValue();assert(code.startsWith('SG1-PUBLIC-'));
  await door('cancel');
  assert(!await p.evaluate(c=>JSON.stringify(localStorage).includes(c)||JSON.stringify(sessionStorage).includes(c),code));
  const next=await boot(b,width,backend,false);
  try{
   await next.h.open('?welcome');await next.door('recover');await next.p.locator('#rescueText').fill(code);await next.door('claim');await next.wait('[data-door=resumeSaved]');
   await next.door('resumeSaved');await next.wait('.quietGarden');
   assert.equal(next.h.me.no,1);assert.equal(next.h.me.plants[0].origin,original);assert.equal(next.h.me.plants[0].wet,1);
   assert.equal(next.h.me.plants[0].slot,7);assert(!next.h.me.plants[0].inTray);
   await next.click('quietMenu');await next.click('protection');await next.wait('.protectGarden');
   await snap(next.p,'spring-keeper-'+width,false);
   await a('reload');await wait('[data-lite=reload]');assert.match(await hint(p),/其他裝置/);
   const before=backend.stats.writes;await h.open('?welcome');await door('garden');
   await p.evaluate(()=>window.enableGraphics=true);await door('retry');await wait('#saveIssue');
   assert.equal(backend.stats.writes,before);
   await next.h.clean();await h.clean();
   qa.push({width,manualMode:true,rendererRecovery:true,tutorial2D:true,remainsRoomOne:true,transfer:true,oldSessionDenied:true,noSilentStarter:true})
  }finally{await next.p.close()}
 }catch(e){console.error(await hint(p),failures);throw e}finally{await p.close()}
}
async function passkey(b){
 const backend=marketHarness(),{p,h,click,door,wait,tap}=await boot(b,390,backend,false);
 const dev=await p.context().newCDPSession(p);
 try{
  await dev.send('WebAuthn.enable');
  await dev.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await h.open('?welcome');await h.enter();await wait('.seedTray');const uid=h.me.plants[0].origin;
  await click('quietMenu');await click('protection');await click('bindStart');await wait('[data-a=unbindAsk]');
  assert.equal(h.calls.filter(c=>c.op==='bindKey').at(-1).code,200);
  backend.advance(1000);await p.context().clearCookies();
  await h.open('?welcome');await door('recover');await tap('#doorSheet summary');await door('authenticate');await wait('[data-door=resumeSaved]');await door('resumeSaved');await wait('.seedTray');
  assert.equal(h.me.no,1);assert.equal(h.me.plants[0].origin,uid);assert.equal(h.me.cash,150);
  await click('quietMenu');await click('protection');await click('unbindAsk');await click('unbindNow');await wait('[data-a=bindStart]');
  await h.clean();qa.push({simulatedAuthenticator:'CTAP2 platform UV',verifiedPasskey:true,unbind:true});
 }catch(e){console.error(await hint(p),h.calls.map(c=>[c.op,c.code]),failures);throw e}
 finally{await dev.send('WebAuthn.disable');await p.close()}
}
(async()=>{
 const b=await launch();try{
  if(!process.argv.includes('--auth'))for(const w of [320,390])await basic(b,w);
  await passkey(b);
  assert.deepEqual(failures,[]);console.log(JSON.stringify(qa));fs.writeFileSync(path.join(__dirname,'recovery-audit.json'),JSON.stringify(qa,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
