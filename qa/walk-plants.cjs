'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),bench=require('./water-fixture.cjs');
const site=process.argv.includes('--site');
async function walk(b,w,h){
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 p.setDefaultTimeout(7200);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.warn(e.stack?.slice(0,240))});
 const seed=bench(G,16,true);seed.plants[1].given='一朵水蜜桃';seed.plants[3].keepSafe=true;
 const parent=seed.plants[6],child=G.birth(seed,parent.kind,-1,parent.id,'帶根分株',1);child.sp=parent.sp;
 assert(G.valid(seed));
 const g=await attach(p,{seed,site,wall:false}),cdp=await p.context().newCDPSession(p);
 const shot=async n=>{
  await snap(p,'walk-'+(site?'site-':'')+n+'-'+w,false);
  const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside,.potCard,.drawerControl')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));assert.deepEqual(wide,[])
 };
 const idle=async(ms=290)=>{await p.waitForTimeout(ms);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
 const tap=async (a,v)=>{await p.locator('[data-a="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().tap();await idle()};
 const slide=async (sel,dx,dy)=>{
  const r=await p.locator(sel).boundingBox();assert(r,sel);
  const x=r.x+r.width/2,y=r.y+r.height/2;
  for(let i=0;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:x+i/6*dx,y:y+i/6*dy}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await idle()
 };
 try{
  await g.open('?welcome');await g.enter();await tap('quietMenu');await tap('shelf','all');await idle(950);await shot('cards');
  await p.locator('.spec[data-v="7"]').evaluate(e=>e.scrollIntoView({block:'center'}));await idle();
  const top=()=>p.locator('#modal .inside').evaluate(e=>e.scrollTop),offset=await top();assert(offset>50);
  await tap('sheet',7);await shot('inspect');
  await slide('.specHero',-80,1);
  const entry=()=>p.locator('.leafTabs [data-a=panel]').first().getAttribute('data-v');
  assert.equal(await entry(),'8,inspect');
  await tap('adjacentPlant','7,inspect');assert.equal(await entry(),'7,inspect');
  await slide('[data-a=plantExpand]',0,-58);assert(await p.locator('.plantTall').count());
  await slide('[data-a=plantExpand]',0,64);assert.equal(await p.locator('.plantTall').count(),0);
  await slide('[data-a=plantExpand]',0,65);assert(await p.locator('#modal .patrol').count());
  assert(Math.abs(offset-await top())<3,'scroll position');
  await tap('sheet',7);await p.goBack();await idle();assert(await p.locator('.patrol:visible').count());
  assert(Math.abs(offset-await top())<3,'browser back');
  await p.locator('#potSearch').fill('一朵水蜜桃');await tap('potQuery','');
  assert.equal(await p.locator('.spec').count(),1);await tap('sheet',2);await tap('close');
  assert.equal(await p.locator('#potSearch').inputValue(),'一朵水蜜桃');await tap('potQuery','reset');
  await tap('sheet',7);await tap('panel','7,story');await shot('diary');
  const frames=G.by(g.me,7).records.length;
  for(let i=0;i<frames;i++)await tap('reel','-1');
  assert.match(await p.locator('.gardenReel figcaption').innerText(),/初見/);
  await tap('reelPlay');await idle(1250*frames);assert.match(await p.locator('.gardenReel figcaption').innerText(),/今天/);
  await tap('familyBook',7);await p.locator('.plantTree').waitFor();await idle();
  await shot('family');assert.equal(await p.locator('.plantTree .twig').count(),2);
  await p.locator('.plantTree .twig[data-v="17,story"]').tap();await idle();
  assert.equal(await p.locator('.gardenReel').getAttribute('data-reel'),'17');
  await tap('familyBook',17);assert.match(await p.locator('.plantTree').innerText(),/親株/);
  await tap('panel','7,story');await tap('close');await p.locator('#potSearch').waitFor();
  const dry=await p.locator('[data-health=drink] [data-a=patrolJump]').first().getAttribute('data-v');
  await tap('patrolJump',dry);await p.locator('#message [data-a=waterFine]').waitFor();await shot('direct');
  assert.equal(g.calls.filter(k=>k.op==='act').length,0);
  assert.deepEqual(errors,[]);await g.clean();console.log({w,h,offset,dry})
 }catch(e){await shot('fail').catch(()=>{});console.warn((await p.locator('body').innerText()).slice(-350));throw e}finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await walk(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
