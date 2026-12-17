'use strict';
// Deterministic test room only. The UI receives solely the server snapshots.
// Only an injected clock moves ahead. There is no production time command.
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),{returningHarness}=require('./market-memory.cjs');
const site=process.argv.includes('--site'),mixed=process.argv.includes('--buds');
async function leaves(browser,w,h){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 p.setDefaultTimeout(8000);const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,300))});
 const backend=returningHarness({random:Array(40).fill(mixed?6:203)}),g=await attach(p,{backend,site,wall:false});
 const report={w,h,steps:[]};
 const shot=async n=>{
  await snap(p,(mixed?'buds-':'leaves-')+(site?'site-':'')+n+'-'+w,false);
  const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside,dialog[open] .sprigBook,.potWelcome')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));assert.deepEqual(wide,[])
 };
 const idle=async(ms=235)=>{await p.waitForTimeout(ms);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
 const tap=async (a,v)=>{
  const scope=await p.locator('#modal[open]').count()?'#modal ':'';
  await p.locator(scope+'[data-a="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first().tap();await idle()
 };
 const home=async()=>{await g.open('?welcome');await g.enter();await idle()};
 const mom=()=>G.by(g.me,2);
 const next=async phase=>{
  assert(mom().due>g.now);backend.advance(mom().due-g.now+1);
  await home();assert.equal(mom().phase,phase);await tap('slot',6);report.steps.push(phase)
 };
 try{
  await home();const serial=G.accession(mom());await tap('quick',2);
  for(let i=0;i<6;i++){await tap('cyclePart',1);await tap('togglePart')}
  await shot('picker');await tap('seeBud');await p.locator('.baseMacro[data-base-kind=before]').waitFor();await shot('guide');await tap('close');
  await tap('commitPart');assert.equal(mom().phase,'dry');report.steps.push('dry');
  await shot('picked');await tap('growBook');await shot('base');assert.match(await p.locator('.growthPath').innerText(),/傷口/);
  const slip=mom().slip;assert.equal(slip.ids.length,6);report.broken=slip.broken.length;report.noBud=slip.noBud.length;report.ids=slip.ids;
  await tap('seeBud');await p.locator('.baseMacro').waitFor();await shot('zoom');
  if(mixed){
   assert.deepEqual(slip.noBud,[0]);assert.deepEqual(slip.broken,[3]);assert.deepEqual(mom().trayIds,[1,2,4,5]);
   await p.locator('[data-base-kind=noBud]').waitFor();await tap('seeBud','2,0,1');await p.locator('[data-base-kind=waiting]').waitFor();await shot('retained')
  }
  await tap('growBook');
  await next('tray');await tap('act','tray');assert.equal(mom().phase,'root');report.steps.push('root');
  await tap('growBook');await shot('waiting');assert.match(await p.locator('.growthPath').innerText(),/觀察發根/);
  await next('rooted');await tap('growBook');await shot('root');assert.match(await p.locator('.growthPath').innerText(),/等待出芽/);
  report.lost=mom().slip.lost.length;await next('bud');await tap('growBook');await shot('shoot');
  report.rootOnly=mom().slip.rootOnly.length;
  if(mixed){
   assert.deepEqual(mom().slip.rootOnly,[4]);assert.deepEqual(mom().slip.lost,[1]);assert.deepEqual(mom().trayIds,[2,5]);
   await tap('seeBud','2,0,4');await p.locator('[data-base-kind=rootOnly]').waitFor();await shot('only-roots');await tap('growBook')
  }
  const n=mom().trayIds.length;
  assert.equal(await p.locator('.sprigRow[data-sprig=bud]').count(),n);
  await tap('close');await tap('act','pot');
  await p.locator('.potWelcome').waitFor();await idle(580);await shot('newpots');
  const children=g.me.plants.filter(q=>q.parent===2);
  report.made=children.length;assert.equal(n,children.length);
  assert.equal(n+report.lost+report.broken+report.noBud+report.rootOnly,6);assert(n>0);
  assert(children.every(q=>q.ancestor===serial));assert.equal(new Set(children.map(G.accession)).size,n);
  await tap('familyBook',2);await p.locator('.plantTree').waitFor();assert.equal(await p.locator('.plantTree .twig').count(),n+1);
  await shot('family');await home();assert.equal(mom().offspring.length,n);
  assert.equal(g.me.plants.length,n+5);assert(mom().gardenDiary.some(e=>e.text==='看見新根'));
  assert(mom().gardenDiary.some(e=>e.text==='新芽準備上盆'));assert(mom().gardenDiary.some(e=>e.text.startsWith('分出 ')));
  assert.deepEqual(errors,[]);await g.clean();console.log(report)
 }catch(e){await shot('fail').catch(()=>{});console.warn((await p.locator('body').innerText()).slice(-270));throw e}
 finally{await p.close()}
}
(async()=>{const b=await launch();try{for(const [w,h] of [[320,568],[390,844]])await leaves(b,w,h)}finally{await b.close()}})().catch(e=>{console.error(e.message.slice(0,510));process.exitCode=1});
