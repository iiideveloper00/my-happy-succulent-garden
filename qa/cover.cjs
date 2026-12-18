'use strict';
// Landing artwork and optional 3D study. Only static files may reach the
// hosted site. The room and anonymous cookie exist in this test only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {attach,hash,html}=require('./online-harness.cjs'),{returningHarness}=require('./market-memory.cjs');
const site=process.argv.includes('--site'),engine=process.argv.includes('--webkit')?'webkit':process.argv.includes('--edge')?'edge':'chrome';
const base='cover-'+engine+'-'+(site?'site':'local');
if(engine==='webkit'&&!process.env.PLAYWRIGHT_BROWSERS_PATH&&fs.existsSync(path.join(__dirname,'webkit-bin')))process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(__dirname,'webkit-bin');
let drivers;try{drivers=require('playwright')}catch{drivers=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))}
const catalog={moonstone:'桃美人',paws:'熊童子',windows:'玉露',paddles:'唐印',pearls:'佛珠',nightrose:'黑法師'};
const report={site,engine,html:hash(html),checks:[]};
async function run(b,width,height,returning){
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width,height},locale:'zh-TW',timezoneId:'Asia/Taipei',deviceScaleFactor:1,serviceWorkers:'block'});
 const row={width,height,returning,errors:[]};report.checks.push(row);
 const requests=[];
 p.on('pageerror',e=>row.errors.push(e.message.slice(0,130)));
 p.on('console',m=>{if(/Content Security Policy|subresource integrity/i.test(m.text()))row.errors.push(m.text().slice(0,115))});
 p.on('request',req=>requests.push(new URL(req.url()).pathname));
 p.setDefaultTimeout(site?27000:13000);
 const g=await attach(p,{site,wall:false,webkitMockJar:engine==='webkit',backend:returning?returningHarness({random:Array(90).fill(6)}):undefined});
 const hero=p.locator('.hallPlant'),entry=p.locator('.gatePath.enter'),sheet=p.locator('#doorSheet');
 const tap=s=>p.locator(s).first().tap();
 const shot=async id=>p.screenshot({path:path.join(__dirname,base+'-'+width+'-'+id+'.png')});
 const idle=async()=>{await p.waitForTimeout(260);await p.waitForFunction(()=>!document.querySelector('.syncing,.joining,.wateringBusy'))};
 const expectCover=async slug=>{
  await p.locator('.hallPlant[data-cover="'+slug+'"]:not([aria-busy]) img').waitFor();
  await hero.locator('img').evaluate(async img=>{await img.decode();await document.fonts.ready});
  assert.equal(await p.locator('#hallQuote').innerText(),catalog[slug]||'石蓮');
  assert.equal(await p.locator('#hallFolio i.selected').count(),catalog[slug]?1:0);
  assert.equal(await p.locator('.hallPlant img').count(),1);
  if(catalog[slug]){
   assert.equal(await hero.locator('img').evaluate(img=>img.naturalWidth),960);
   assert.equal(await p.evaluate(()=>localStorage.getItem('garden.cover.v1')),slug)
  }
  await p.waitForTimeout(245)
 };
 const swipe=async dir=>{
  const rect=await hero.boundingBox(),x=rect.x+rect.width*.5,y=rect.y+rect.height*.5;
  const end=x+dir*rect.width*.34;
  if(engine!=='webkit'){
   const d=await p.context().newCDPSession(p);
   const finger=(state,dest)=>d.send('Input.dispatchTouchEvent',{type:'touch'+state,touchPoints:dest?[{x:dest,y}]:[]});
   await finger('Start',x);
   for(let i=1;i<=7;i++)await finger('Move',x+(end-x)*i/7);
   await finger('End');await d.detach()
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:7});await p.mouse.up()
  }
 };
 const verify=async()=>{
  assert.equal(await p.locator('.calmPorch,.porchLabel,.showcaseExit').count(),0);
  assert.deepEqual(row.errors,[]);await g.clean()
 };
 try{
  await g.open('?welcome&cover=moonstone');await expectCover('moonstone');
  assert.deepEqual(requests.filter(x=>/cover-|rosette|\.js$|sounds\.json/.test(x)),['/artwork/cover-moonstone.webp']);
  assert.equal(g.calls.length,0);await shot('moonstone');
  await swipe(-1);await expectCover('paws');await shot('paws');
  await swipe(1);await expectCover('moonstone');
  row.swipe=engine==='webkit'?'mouse':'touch';
  await hero.focus();await p.keyboard.press('ArrowLeft');await expectCover('nightrose');await shot('nightrose');
  await p.keyboard.press('ArrowRight');await expectCover('moonstone');
  for(const slug of Object.keys(catalog).slice(1)){
   await tap('[data-flip="1"]');await expectCover(slug);await shot(slug)
  }
  await tap('[data-flip="1"]');await expectCover('moonstone');
  await tap('[data-flip="-1"]');await expectCover('nightrose');
  row.covers=Object.keys(catalog);await verify();
  await g.open('?welcome');await expectCover('moonstone');
  await g.open('?welcome&cover=paddles');await expectCover('paddles');
  assert.equal(g.calls.length,0);assert(!requests.some(n=>n.endsWith('.js')));
  if(returning){
   await tap('[data-door=modes]');await tap('[data-door=viewer]');
   const canvas=sheet.locator('canvas');
   await canvas.waitFor();assert.equal(await sheet.locator('.coverStudy b').innerText(),'唐印');
   await shot('study');
   const rect=await canvas.boundingBox();
   const original=hash(await canvas.screenshot());
   await p.mouse.move(rect.x+rect.width*.3,rect.y+rect.height*.5);await p.mouse.down();
   await p.mouse.move(rect.x+rect.width*.7,rect.y+rect.height*.5,{steps:5});await p.mouse.up();await p.waitForTimeout(330);
   assert.notEqual(hash(await canvas.screenshot()),original);
   await tap('[aria-label="下一株"]');assert.equal(await sheet.locator('.coverStudy b').innerText(),'佛珠');
   await tap('[aria-label="上一株"]');assert.equal(await sheet.locator('.coverStudy b').innerText(),'唐印');
   await tap('#doorSheet .doorClose');await expectCover('paddles');await shot('back');
   assert.equal(await hero.evaluate(el=>getComputedStyle(el).boxShadow),'none');
   await tap('[data-door=modes]');await tap('[data-door=viewer]');await canvas.waitFor();
   await tap('#doorSheet .doorClose');await expectCover('paddles');
   await verify();assert.equal(g.calls.length,0);row.readOnly3D=true
  }
  await hero.tap();
  const inside=()=>p.locator(returning?'.quietGarden':'.seedTray').first().waitFor();
  await inside();await idle();await verify();await shot('entered');
  assert.deepEqual(g.calls.map(o=>o.op),['session','join']);
  assert.equal(requests.filter(x=>x.endsWith('garden.js')).length,1);
  assert.equal(await hero.isVisible(),false);
  assert.equal(await p.evaluate(()=>location.search),'?start&market');
  const snapshot=()=>JSON.stringify([g.me.cash,g.me.plants.map(x=>[x.id,x.origin,x.slot,x.sp])]);
  const old=snapshot();
  if(!returning){assert.equal(g.me.plants.length,1);assert.equal(g.me.cash,150)}
  await g.open('?welcome&cover=pearls');await expectCover('pearls');
  assert.match(await entry.innerText(),/繼續/);await entry.tap();
  await inside();await idle();await verify();assert.equal(snapshot(),old);
  row.sameGarden=true;row.sessionJoins=g.calls.map(o=>o.op);
  assert.equal(g.calls.filter(o=>o.op==='join').length,2);
  assert(!g.calls.some(o=>!['join','session'].includes(o.op)));
  console.log(engine,width,'entry, six covers and swipe OK');
 }catch(e){await shot('issue').catch(()=>{});console.error(width,(await p.locator('body').innerText()).slice(-160),row.errors);throw e}
 finally{await p.close()}
}
async function faults(b){
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:412,height:740},locale:'zh-TW',serviceWorkers:'block'});
 const row={width:412,height:740,errors:[]};report.checks.push(row);
 p.on('pageerror',e=>row.errors.push(e.message.slice(0,114)));
 const g=await attach(p,{site,wall:false,webkitMockJar:engine==='webkit'});
 const hero=p.locator('.hallPlant'),idle=()=>p.locator('.hallPlant:not([aria-busy])').waitFor();
 const snap=id=>p.screenshot({path:path.join(__dirname,base+'-412-'+id+'.png')});
 try{
  await g.open('?welcome&cover=paddles');await idle();await snap('paddles');
  for(const [w,h] of [[320,480],[375,510],[360,628],[400,715],[412,740],[740,412],[568,320],[320,568],[390,844]]){
   await p.setViewportSize({width:w,height:h});await p.waitForTimeout(175);
   const layout=await p.evaluate(()=>{
    const r=s=>document.querySelector(s).getBoundingClientRect(),plant=r('.hallPlant'),word=r('.hallWordmark'),menu=r('.hallPaths');
    const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    const onScreen=[plant,word,menu].every(q=>q.height>0&&q.width>0&&q.top>=0&&q.left>=0&&q.right<=innerWidth+1&&q.bottom<=innerHeight+1);
    return onScreen&&!overlap(plant,word)&&!overlap(menu,word)&&!overlap(plant,menu)&&r('[data-flip]').width>=44
   });
   if(!layout)await snap('size-'+w+'x'+h);
   assert(layout,w+'x'+h+' cover, title and controls must fit and stay separate')
  }
  row.compact=true;await p.setViewportSize({width:412,height:740});
  await p.route('**/artwork/cover-paws.webp',r=>r.abort());
  await g.open('?welcome&cover=paws');
  await p.locator('.hallPlant[data-cover=rosette]').waitFor();
  await snap('fallback');
  await p.locator('[data-flip="1"]').tap();await idle();
  assert.equal(await hero.getAttribute('data-cover'),'windows');
  await p.locator('[data-flip="-1"]').tap();await idle();
  assert.equal(await hero.getAttribute('data-cover'),'windows');
  await p.locator('[data-flip="-1"]').tap();await idle();
  assert.equal(await hero.getAttribute('data-cover'),'moonstone');row.failedCover=true;
  await p.unroute('**/artwork/cover-paws.webp');
  await p.route('**/artwork/cover-paws.webp',async r=>{await p.waitForTimeout(430);await r.fallback().catch(()=>{})});
  await p.locator('[data-flip="1"]').tap();await p.locator('[data-flip="1"]').tap();await p.waitForTimeout(570);await idle();
  assert.equal(await hero.getAttribute('data-cover'),'windows');row.rapidTaps=true;
  await g.open('?resumeView=showcase');await idle();assert.equal(g.calls.length,0);
  assert.equal(await p.locator('.calmPorch,.showcaseExit').count(),0);row.legacyLink=true;
  await g.open('?village&topics');await p.locator('.villageHead').waitFor();
  await p.locator('[data-a=bed][data-v="1"]').tap();
  assert(await p.locator('[data-a=lesson][data-v=clinic]').isVisible());row.villageTopics=true;
  await p.addInitScript(()=>{
   const old=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(name,...args){return name.startsWith('webgl')?null:old.call(this,name,...args)}
  });
  await p.route('**/artwork/cover-nightrose.webp',r=>r.abort());
  await g.open('?welcome&cover=nightrose');await idle();
  assert.equal(await hero.getAttribute('data-cover'),'rosette');
  await p.locator('[data-door=modes]').tap();await p.locator('[data-door=viewer]').tap();
  await p.locator('#doorSheet [data-door=cancel]').last().tap();
  await hero.tap();await p.locator('#doorSheet [data-door=retry]').waitFor();
  assert.equal(g.calls.length,0);await snap('graphics');
  await p.locator('#doorSheet a[href="?welcome"]').tap();await p.waitForURL('**/?welcome');await idle();
  assert.equal(g.calls.length,0);await g.clean();row.noWebGL=true;assert.deepEqual(row.errors,[]);
  console.log(engine,'fallback, rapid requests, former routes and recovery OK')
 }catch(e){await snap('issue').catch(()=>{});console.error(row.errors);throw e}
 finally{await p.close()}
}
(async()=>{
 const b=engine==='webkit'?await drivers.webkit.launch({headless:true}):engine==='edge'?await drivers.chromium.launch({headless:true,channel:'msedge'}):await require('./browser.cjs').launch();
 report.version=b.version();
 try{await run(b,320,568,false);await run(b,390,844,true);await faults(b);report.passed=true}
 finally{fs.writeFileSync(path.join(__dirname,base+'.json'),JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,750));process.exitCode=1});
