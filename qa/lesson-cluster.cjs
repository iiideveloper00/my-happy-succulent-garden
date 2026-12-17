const {launch,snap}=require('./browser.cjs'),assert=require('node:assert/strict'),G=require('../src/model');
(async()=>{
 const browser=await launch();try{
 for(const width of [320,390]){
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width,height:width===320?568:844}});
  page.setDefaultTimeout(4200);const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  // Deterministic offspring are confined to this local lesson. Never seed a room.
  await page.addInitScript(()=>crypto.getRandomValues=a=>{a.fill(3);return a});
  const get=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),G.key+'.cluster');
  const tap=async(a,v)=>page.locator(`${await page.locator('dialog[open]').count()?'dialog ':''}[data-a="${a}"]:visible${v===undefined?'':`[data-v="${v}"]`}`).first().tap();
  const shot=async name=>{await page.waitForTimeout(200);await snap(page,'colony-'+name+'-'+width,false);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)};
  try{
   const h=await require('./online-harness.cjs').attach(page,{site:process.argv.includes('--site')});await h.open('?cluster');await page.waitForSelector('[data-a="pickHeads"]');
   await shot('start');await tap('pickHeads');
   await tap('head',2);await tap('head',4);await tap('head',0);await tap('head',2);await tap('head',1);
   await shot('choose');assert.equal((await get()).plants[0].heads,5);
   await tap('commitHeads');let state=await get();
   assert.deepEqual(state.plants[0].headOrder,[2,3]);assert.deepEqual(state.plants[0].separated,[4,0,1]);assert(G.valid(state));
   for(const a of ['clock','tray','clock'])await tap('act',a);
   assert.equal((await get()).plants[0].batch,3);await shot('ready');
   await tap('act','potOne');await tap('close');await page.reload();await page.waitForSelector('[data-v="potOne"]');
   state=await get();assert.equal(state.plants[0].batch,2);assert.deepEqual(state.goods,[7,7,7,0]);assert.equal(state.plants.at(-1).branchFrom,4);
   await tap('act','pot');await tap('close');state=await get();
   assert.equal(state.plants[0].phase,'idle');assert.equal(state.plants[0].heads,2);
   assert.deepEqual(state.plants.slice(-3).map(q=>q.branchFrom),[4,0,1]);
   assert.deepEqual(state.goods,[5,5,5,0]);assert(G.valid(state));
   await tap('pickHeads');assert.equal(await page.locator('.headTarget').count(),2);await tap('head',2);await shot('again');await tap('abortPart');
   assert.equal(await page.locator('[data-a=shop]').count(),0);
   state=await get();assert.equal(state.cash,150);assert.deepEqual(state.goods,[5,5,5,0]);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),G.key),null);
   assert.equal(h.calls.length,0);assert.deepEqual(errors,[]);console.log(width,'chosen paths [4,0,1], retained [2,3], three potted over reload, village supplies only')
  }catch(e){await snap(page,'colony-fail-'+width,false);console.log((await page.locator('body').innerText()).slice(-180));throw e}
  await page.close();
 }
 }finally{await browser.close()}
})()
