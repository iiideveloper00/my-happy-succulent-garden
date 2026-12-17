'use strict';
const assert=require('node:assert/strict'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const site=process.argv.includes('--site');
async function exercise(b,w){
 const options={viewport:{width:w,height:w===320?568:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'};
 const p=await b.newPage(options);
 p.setDefaultTimeout(12500);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});
 const g=await attach(p,{site,wall:false});
 const tap=async sel=>{await p.locator(sel+':visible').first().tap();await p.waitForTimeout(190)};
 const wait=sel=>p.locator(sel+':visible').first().waitFor();
 const shot=name=>snap(p,'fault-'+(site?'site-':'')+name+'-'+w,false);
 const lose=async()=>{
  const lost=await p.evaluate(()=>{
   const c=document.getElementById('view');
   const gl=c?.getContext('webgl2')||c?.getContext('webgl');
   if(!gl||gl.isContextLost())return false;
   const ext=gl.getExtension('WEBGL_lose_context');if(!ext)return false;
   ext.loseContext();return true
  });assert(lost);
  await wait('#doorSheet[open] [data-door=retry]');assert.match(await p.locator('#doorSheet').innerText(),/畫面暫時中斷/)
 };
 try{
  await g.open('?welcome');
  await p.route('**/garden.js*',r=>r.abort('internetdisconnected'),{times:1});
  await tap('.gatePath.enter');await wait('#doorSheet[open]');assert.equal(g.calls.length,0);
  assert.match(await p.locator('#doorSheet').innerText(),/沒有載完/);await shot('load');
  await tap('[data-door=retry]');await wait('.quietArrival');const first=g.me.plants[0].origin;
  await lose();await shot('lost');await tap('[data-door=retry]');await wait('.quietArrival');assert.equal(g.me.plants[0].origin,first);
  await g.open('?friends');await tap('[data-a=join][data-v=new]');await wait('.quietArrival');
  const friend=g.me.plants[0].origin;assert.notEqual(first,friend);const member=g.me.no,room=await p.evaluate(()=>localStorage['yaya.room']);
  assert.match(room,/^[0-9A-F]{10}$/);await lose();await tap('[data-door=twod]');await wait('.litePot');
  assert.equal(g.me.plants[0].origin,friend);assert.equal(g.me.no,member);
  assert.equal(new URL(p.url()).hash,'#room='+room);
  const q=await b.newPage(options),guest=await attach(q,{site,wall:false,backend:g.store});
  try{
   await guest.open('?welcome&resumeView=room&lite=1#room='+room);
   await q.locator('[data-lite=approve]').waitFor();assert(!guest.me);assert.equal(guest.calls.filter(c=>c.op==='join').length,0);
   await q.locator('[data-lite=approve]').tap();await q.locator('.litePot').waitFor();assert.notEqual(guest.me.no,member);
   await guest.clean()
  }finally{await q.close()}
  const last=g.calls.length;
  await g.open('?village');await wait('.villageStrip');await lose();await tap('[data-door=twod]');await wait('[data-lite=hello]');
  assert.equal(g.calls.length,last);await g.clean();assert.deepEqual(errors,[]);
  console.log(w,'aborted script; real WEBGL_lose_context in garden, friend room and village; 3D reload and 2D fallback; unknown invite preview OK')
 }catch(e){
  console.warn(await p.locator('body').innerText().then(t=>t.slice(-220)).catch(()=>''));await shot('error');throw e
 }finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const w of [320,390])await exercise(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
