'use strict';
// CSS-viewport coverage. This deliberately does NOT label emulation as a device test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),G=require('../src/model.js');
const {launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),bench=require('./water-fixture.cjs');
const site=process.argv.includes('--site'),quick=process.argv.includes('--quick');
const sizes=[[320,568],[360,800],[375,812],[390,844],[393,852],[412,915],[430,932],[768,1024],[1366,768],[1920,1080]];
const rows=[],problems=[];
async function run(browser,width,height){
 const mobile=width<900,viewport={width,height},errors=[];
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:true,deviceScaleFactor:1,locale:'zh-TW',timezoneId:'Asia/Taipei',serviceWorkers:'block'});
 p.setDefaultTimeout(14000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Content Security Policy|subresource integrity/i.test(m.text()))errors.push(m.text().slice(0,90))});
 const g=await attach(p,{site,seed:bench(G,3,false),wall:false}),id=(site?'site-':'')+width;
 const row={width,height,errors};rows.push(row);
 const shot=async(name)=>{if([320,390,768,1366,1920].includes(width))await snap(p,'size-'+id+'-'+name,false)};
 const bounds=async(phase,selector)=>{
  const result=await p.evaluate(({phase,selector})=>{
   const fail=[],tiny=[],rects=[];
   const ww=innerWidth,hh=innerHeight;
   const inside=(el,x,y)=>el.contains(document.elementFromPoint(x,y));
   const name=el=>el.dataset.a||el.dataset.door||el.getAttribute('aria-label')||el.className||el.tagName;
   const round=n=>Math.round(n);
   for(const e of document.querySelectorAll(selector)){
    const r=e.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(e).visibility==='hidden')continue;
    const k=name(e);
    if(r.width<43.85||r.height<43.85)tiny.push([k,round(r.width),round(r.height)]);
    if(r.top<-.6||r.left<-.6||r.right>ww+.6||r.bottom>hh+.6)fail.push([k,'cut',round(r.x),round(r.y),round(r.right),round(r.bottom)]);
    else if(!inside(e,r.x+r.width/2,r.y+r.height/2))fail.push([k,'blocked by',name(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]);
    rects.push([k,r])
   }
   for(const [i,[key,a]] of rects.entries())for(const [k,b] of rects.slice(i+1)){
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)fail.push([key,'overlap',k])
   }
   if(document.documentElement.scrollWidth>ww+1)fail.push(['horizontal',document.documentElement.scrollWidth,ww]);
   if(phase.startsWith('home')){
    for(const el of document.querySelectorAll('#spots .cutTag button,#spots .spot.planted,#spots .markerLens')){
     const rc=el.getBoundingClientRect();
     if(!rc.width||!rc.height)continue;
     const pt=document.elementFromPoint(rc.left+rc.width/2,rc.top+rc.height/2);
     if(!pt||!el.contains(pt))fail.push([name(el),el.dataset.v||'', 'blocked by',pt?.closest('button')?.dataset.a||pt?.tagName])
    }
    const controls=document.querySelector('.quietNav').getBoundingClientRect(),dock=document.querySelector('#tools .bar').getBoundingClientRect();
    return {fail,tiny,n:rects.length,openHeight:Math.round((dock.top-controls.bottom)/hh*100)}
   }
   return {fail,tiny,n:rects.length}
  },{phase,selector});
  row[phase]=result;
  if(result.fail.length||result.n<5)problems.push([width,phase,result])
 };
 const size=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(400)};
 const load=async()=>p.evaluate(()=>performance.getEntriesByType('resource').map(z=>({url:new URL(z.name).pathname,bytes:z.encodedBodySize,decoded:z.decodedBodySize})));
 try{
  const gate='#entryHall .hallTop button,#entryHall .hallPlant,#entryHall .hallPaths :is(a,button)';
  const inGame='.quietNav .coinPill,.quietNav .quietMore,#tools .tool';
  await g.open('?welcome');await p.evaluate(()=>Promise.all([document.fonts.ready,document.querySelector('.hallPlant img').decode()]));
  row.entryMs=Math.round(await p.evaluate(()=>performance.now()));
  row.entry=await load();assert.equal(g.calls.length,0);assert(!row.entry.some(z=>/\.(js|json)$/.test(z.url)));
  await bounds('cover',gate);await shot('cover');
  if(mobile&&[320,390,768].includes(width)){
   await size(height,width);await bounds('coverRotate',gate);await shot('cover-rotate');await size(width,height)
  }
  const start=Date.now();await g.enter();await p.locator('.quietGarden').waitFor();row.openMs=Date.now()-start;await p.waitForTimeout(460);
  row.resources=await load();assert(!row.resources.some(z=>z.url.endsWith('sounds.json')||z.url.endsWith('care.js')));
  await bounds('home',inGame);await shot('garden');
  if(mobile){
   await size(height,width);await bounds('homeRotate',inGame);await shot('garden-rotate');
   await size(width,height);await bounds('homeRestored',inGame)
  }
  await p.locator('.quietMore').tap();await p.locator('#modal .foldMenu').waitFor();await p.waitForTimeout(280);await shot('menu');
  const widthOK=await p.locator('#modal .inside').evaluate(e=>e.scrollWidth<=e.clientWidth+1);
  if(!widthOK)problems.push([width,'menuWidth']);
  await p.locator('#modal [data-a=close]').tap();await p.locator('#modal').waitFor({state:'hidden'});
  assert.equal(g.me.plants.length,3);assert.equal(g.calls.filter(c=>!['session','join'].includes(c.op)).length,0);
  await g.clean();if(errors.length)problems.push([width,errors]);console.log(width,row.entryMs,row.openMs,row.home.openHeight,row.home.tiny,row.cover.tiny)
 }finally{await p.close()}
}
(async()=>{
 const browser=await launch();
 try{
  for(const [w,h] of sizes)if(!quick||[320,390,768,1366].includes(w))await run(browser,w,h)
 }finally{
  await browser.close();
  fs.writeFileSync(path.join(__dirname,'matrix-'+(site?'site':'local')+'.json'),JSON.stringify({rows,problems},null,2));
  console.log(JSON.stringify(problems).slice(0,1400))
 }
 assert.equal(problems.length,0)
})().catch(e=>{console.error(e.message);process.exitCode=1});
