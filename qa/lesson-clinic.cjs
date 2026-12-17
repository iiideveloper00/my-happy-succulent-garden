const {launch,snap}=require('./browser.cjs'),G=require('../src/model'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const file=fs.readFileSync(path.join(__dirname,'../index.html')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const site=process.argv.includes('--site');
const name='clinic-'+(site?'site':'local'),report={html:sha(file),liveWrites:0,rows:[]};
(async()=>{
 const browser=await launch();try{
 for(const [width,height] of [[320,568],[390,844]]){
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width,height}});
  const errors=[];page.setDefaultTimeout(13000);page.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack?.slice(0,225))});
  const row={width,height,errors,shots:{}};report.rows.push(row);
  const h=await require('./online-harness.cjs').attach(page,{site});
  const get=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key+'.clinic')),G.key);
  const element=async(a,v)=>page.locator(`${await page.locator('dialog[open]').count()?'dialog ':''}[data-a="${a}"]:visible${v===undefined?'':`[data-v="${v}"]`}`).first();
  const tap=async(...args)=>(await element(...args)).tap();
  const action=v=>tap('careAct',v);
  const shot=async name=>{
   await page.waitForTimeout(220);const tag='clinic-'+(site?'site':'local')+'-'+width+'-'+name;
   await snap(page,tag,false);row.shots[name]=sha(fs.readFileSync(path.join(__dirname,tag+'.png')));
   assert.equal(await page.locator('[data-a=carePack]:visible,[data-a=shop]:visible,[data-a=friends]:not([aria-label="新手村主題"]):visible,[data-a=supply]:visible').count(),0);
   const sizes=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside')].map(el=>el.scrollWidth-el.clientWidth));
   assert(Math.max(...sizes)<3,name+': horizontal overflow '+sizes);
  };
  try{
   await h.open('?clinic');await page.waitForSelector('.careMenu');await shot('cases');
   const start=await get();assert(G.valid(start));
   const data=[[1,'meal',1],[2,'shield',1],[3,'ants',0],[4,'soilBug',3],[5,'root',3],[6,'heart',2]];
   for(const [id,kind,part] of data){
    await tap('clinic',id);await action('see:0');
    if(kind==='ants'){
     await shot(kind);await tap('lens',1);await action('see:1');await tap('lens',3);await action('see:3');
     assert((await page.locator('.careTip').innerText()).includes('未見介殼'));
     await action('close');
    }else{
     await tap('lens',part);await action('see:'+part);await shot(kind);await action('hold');
     if(['meal','shield'].includes(kind)){
      await page.locator('.carePin').first().tap();
      if(id===1){
       await page.reload();await page.waitForSelector('.carePin');assert.equal(await page.locator('.carePin').count(),2);
       const d=await get();assert(d.plants[0].exam.isolate);assert.equal(d.plants[0].exam.removed,1);
      }
      await page.locator('.carePin').first().tap();await page.locator('.careMain').tap()
     }else if(part===3){
      await tap('prepareCare');await shot(kind+'-kit');await action('replace')
     }else await action('heart');
     assert.equal((await get()).plants[id-1].exam.phase,'watch');
     await action('later');await action('see:'+part);if(id===5)await shot('renew');await action('close')
    }
    const s=await get();assert(G.valid(s));assert(!s.plants[id-1].exam);assert.equal(s.plants[id-1].lastExam.kind,kind);
    if(id<6)await tap('time')
   }
   assert.equal(h.calls.length,0);const end=await get();row.stock=end.goods;row.kinds=end.plants.map(q=>q.lastExam.kind);assert.deepEqual(end.goods,[7,6,6,0]);assert.equal(end.plants.length,6);
   assert.deepEqual(errors,[]);assert.equal(await page.evaluate(key=>localStorage.getItem(key),G.key),null);
   console.log(width,'six inspections completed, ants alone cost nothing, reload after one pest, isolated + rechecked, materials exactly once',end.goods)
  }catch(e){await snap(page,'clinic-failed-'+width,false);throw e}
  finally{await page.close()}
 }
 }finally{await browser.close();fs.writeFileSync(path.join(__dirname,name+'.json'),JSON.stringify(report,null,2))}
})()
