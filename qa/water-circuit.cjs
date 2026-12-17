'use strict';
// A dense rack, real model updates and real pointer events. Only the motion
// preference is changed. There is no clock override or browser storage shared
// with another player. Counters measure unbalanced WebGL calls, not RAM usage.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {launch,snap}=require('./browser.cjs'),G=require('../src/model.js'),bench=require('./water-fixture.cjs');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const site=process.argv.includes('--site'),label=site?'dose-rack-site':'dose-rack-local';
const {html:file,attach}=require('./online-harness.cjs');
const report={html:hash(file),width:320,height:568,motion:'reduce',simulatedTouch:true,clock:'real elapsed',posts:0,issues:[],turns:[],pages:[],resources:[],shots:{}};
function fullRack(){
 const s=bench(G,1),t=s.epoch;const pool=[1,0,69,38,2,35,44,4,24];
 // A private fixture for an expanded online garden with adjacent occupied racks.
 s.roomOnly=true;s.cash=200;assert(G.trade(s,'expand',0,t));G.visit(s,0);
 assert.equal(G.capacity(s),100);
 for(let i=1;i<52;i++){
  const pos=i===51?1:i*G.N;if(i===1||i===50)assert(G.rent(s,pos));
  const sp=pool[i%pool.length],q=G.birth(s,G.flora[sp].kind,pos,0,'母株',4);
  Object.assign(q,{sp,site:2,paint:i%6,look:117530+i*313,ink:951271+i*811,angle:i%12,since:t,registeredAt:t,mix:i%3,shell:i%2})
 }
 for(const q of s.plants)assert.equal(G.wateringReason(s,q,t),'');
 assert.equal(G.zone(s,0).length,51);assert.equal(G.zone(s,1).length,1);assert(G.valid(s));return s
}
function measure(){
 const collection={},state=window.__graphicsAccounting={};
 for(const name of ['Buffer','Texture','Program','VertexArray','Framebuffer','Renderbuffer']){
  const api=WebGL2RenderingContext.prototype,make=api['create'+name],drop=api['delete'+name];
  if(!make||!drop)continue;
  const held=collection[name]=new WeakSet();state[name]=[0,0];
  api['create'+name]=function(...args){const obj=make.apply(this,args);if(obj){state[name][0]++;held.add(obj)}return obj};
  api['delete'+name]=function(obj){if(obj&&held.delete(obj))state[name][1]++;return drop.call(this,obj)}
 }
}
async function test(b){
 const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',reducedMotion:'reduce',serviceWorkers:'block'});
 const fixture=fullRack(),cdp=await p.context().newCDPSession(p);
 p.setDefaultTimeout(23000);p.setDefaultNavigationTimeout(65000);
 p.on('pageerror',e=>report.issues.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/WebGL|GL_INVALID|shader|three.js/i.test(m.text()))report.issues.push(m.text().slice(0,150))});
 const g=await attach(p,{seed:fixture,site});report.url=g.origin+'?start';
 const state=async()=>g.me;
 const item=(a,v)=>p.locator(`[data-a="${a}"]:visible${v!==undefined?'[data-v="'+v+'"]':''}`).first();
 const tap=async(a,v)=>{await item(a,v).tap();await p.waitForTimeout(75)};
 const idle=async()=>p.waitForFunction(()=>!document.querySelector('.wateringBusy'));
 const check=async()=>{
  const current=await state();assert(G.valid(current));assert.equal(fixture.cash,current.cash);assert.deepEqual(fixture.goods,current.goods);
  assert.deepEqual(current.plants.map(q=>[q.id,q.origin,q.ink,q.slot]),fixture.plants.map(q=>[q.id,q.origin,q.ink,q.slot]));
  assert.equal(current.plants.length,52);assert(current.plants.every(p=>!p.stress&&!p.rot));
  assert.equal(current.plants[50].wet,0);assert.equal(current.plants[51].wet,0);assert.deepEqual(report.issues,[]);
  return current
 };
 const sample=async(label)=>{
  const snap=await p.evaluate(async()=>{
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   return {counts:window.__graphicsAccounting,nodes:document.querySelectorAll('*').length,canvases:document.querySelectorAll('canvas').length}
  });
  const live=Object.fromEntries(Object.entries(snap.counts).map(([k,[created,destroyed]])=>[k,created-destroyed]));
  assert(live.Buffer>0&&live.Program>0&&live.Texture>0);report.resources.push({label,...snap,live})
 };
 const turn=async(expected)=>{
  const change={expected,time:await p.evaluate(()=>performance.now()),before:(await targets())[0].id};report.turns.push(change);
  await p.evaluate(()=>{
   window.__turnGuard?.abort();const controller=window.__turnGuard=new AbortController();
   window.__turnEvents=[];
   for(const k of ['pointerdown','pointerup','pointercancel','click']){
    document.addEventListener(k,function heard(e){
     const el=e.target.closest('[data-a]');
     window.__turnEvents.push([k,performance.now(),el?.dataset.a,el?.dataset.v,e.clientX,e.clientY,!!document.querySelector('.wateringBusy')]);
    },{capture:true,signal:controller.signal})
   }
  });
  try{
   await item('waterPage',1).tap();
   await p.locator('[data-water-id="'+expected+'"]').waitFor({timeout:7000})
  }finally{
   const proof=await p.evaluate(()=>({end:performance.now(),events:window.__turnEvents,first:+document.querySelector('[data-water-id]').dataset.waterId}));
   Object.assign(change,proof)
  }
  assert.equal(change.first,expected);// Mobile compatibility clicks may be omitted. Both genuine touch pointer
  // events and exactly one page change must be observed on the first try.
  const presses=change.events.filter(e=>e[0]!=='click');
  assert.deepEqual(presses.map(e=>e[0]),['pointerdown','pointerup']);
  assert(presses.every(e=>e[2]==='waterPage'&&e[3]==='1'&&!e[6]));
  assert(change.events.filter(e=>e[0]==='click').length<=1);
  console.log('turn',change.before,'to',expected,'ms from release',Math.round(change.end-presses.at(-1)[1]))
 };
 const shot=async key=>{
  const name=label+'-'+key;await snap(p,name,false);report.shots[key]=hash(fs.readFileSync(path.join(__dirname,name+'.png')))
 };
 const touch=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:q?[{x:q.x,y:q.y,id:8}]:[]});
 const targets=()=>p.locator('[data-water-id]').evaluateAll(ns=>ns.map(n=>{const b=n.getBoundingClientRect();return {id:+n.dataset.waterId,x:b.x+b.width/2,y:b.y+b.height/2,moist:n.dataset.moist}}));
 try{
  await p.addInitScript(measure);
  await g.open('?start');await g.enter();await p.locator('.quietGarden').waitFor();
  await tap('zones');await tap('zone',0);await tap('waterDesk','rack');
  await p.locator('[data-water-id="1"]').waitFor();assert.equal((await targets()).length,9);
  // Warm both sets of materials, then come back to exactly the same table.
  for(let n=0;n<4;n++){
   await tap('waterMode','basin');await tap('waterTarget',4);await p.locator('[data-water-state=lift]').waitFor();
   await tap('waterMode','can');await p.locator('[data-water-state=can]').waitFor();
   await tap('waterMode','hose');await p.locator('[data-water-state=table]').waitFor();
   assert((await check()).plants.every(q=>q.wet===0));
   await sample('return-'+(n+1))
  }
  for(const x of report.resources.slice(2)){
   const reference=report.resources[1];assert.equal(x.canvases,reference.canvases);assert.equal(x.nodes,reference.nodes);
   assert.deepEqual(x.live,reference.live)
  }
  const seen=[];
  for(let page=0;page<6;page++){
   const list=await targets(),rows=[];
   assert.deepEqual(list.map(e=>e.id),Array.from({length:page===5?5:9},(_,i)=>page*9+i+1));assert(list.every(p=>p.moist==='dry'));
   for(let i=0;i<list.length;i+=3){const part=list.slice(i,i+3);rows.push((i/3)%2?part.reverse():part)}
   const route=rows.flat();await touch('Start',route[0]);
   for(const pt of route.slice(1))await touch('Move',pt);
   // Deliberately cross the same row once more.
   for(const pt of [...rows.at(-1)].reverse())await touch('Move',pt);
   const marked=await p.locator('.markedForWater').evaluateAll(nodes=>nodes.map(e=>+e.dataset.waterId));
   assert.deepEqual(marked,list.map(t=>t.id));
   if(page===0||page===5)await shot('held-'+(page+1));
   await touch('End');await idle();await p.waitForTimeout(95);
   const current=await check(),wet=current.plants.filter(q=>q.wet===1);seen.push(...marked);
   assert.deepEqual(wet.map(q=>q.id),seen);
   assert(wet.every(q=>q.due>0&&q.log.filter(t=>t.startsWith('花灑 · ')).length===1));
   assert((await targets()).every(q=>q.moist==='done'));
   report.pages.push({page:page+1,marked,wetCount:wet.length});console.log('rack page',page+1,wet.length);
   if(page<5)await turn((page+1)*9+1)
  }
  await shot('fifty');await turn(1);await sample('end');await shot('first-again');
  assert.deepEqual(report.resources.at(-1).live,report.resources[1].live);
  const final=await check();assert.equal(final.plants.filter(q=>q.wet).length,50);
  await tap('waterBack');await p.locator('#rackNum').waitFor();assert.equal(await p.locator('#rackNum').inputValue(),'0');
  await g.open('?start');await g.enter();await p.locator('.quietGarden').waitFor();
  const back=await check();assert.deepEqual(back.plants.map(q=>q.due),final.plants.map(q=>q.due));report.reload=true;
  report.wet=back.plants.filter(q=>q.wet).map(q=>q.id);report.dry=back.plants.filter(q=>!q.wet).map(q=>q.id);
  await g.clean();const pours=g.calls.filter(x=>x.op==='act');
  assert.equal(pours.length,50);assert.equal(new Set(pours.map(x=>x.id)).size,50);
  assert(pours.every(x=>x.code===200&&x.action.startsWith('irrigate:hose:ms:')));report.commands=pours;
  assert.equal(report.posts,0);console.log('PASS',report.wet.length,'watered once, protected dry',report.dry,'steady WebGL count',report.resources.at(-1).live)
 }catch(e){await shot('issue');throw e}
 finally{await p.close()}
}
(async()=>{
 const b=await launch();
 try{await test(b)}finally{await b.close();fs.writeFileSync(path.join(__dirname,label+'.json'),JSON.stringify(report,null,2))}
})().catch(e=>{console.error(e);process.exitCode=1})
