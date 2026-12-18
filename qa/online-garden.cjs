'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {launch,snap,file}=require('./browser.cjs'),{attach,html,hash}=require('./online-harness.cjs'),G=require('../src/model.js'),bench=require('./water-fixture.cjs');
const site=process.argv.includes('--site'),edge=process.argv.includes('--edge'),name=site?'site':edge?'edge':'local';
if(edge){
 const app=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(f=>fs.existsSync(f));
 assert(app);process.env.CHROME_PATH=app
}
const proof={name,html:hash(html),liveWrites:0,rows:[]};
async function verify(b,width,height){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
 const row={width,height,errors:[],shots:{},links:[]};proof.rows.push(row);
 p.on('pageerror',e=>row.errors.push(e.message));p.setDefaultTimeout(13000);
 const old=bench(G,8,false);assert(G.account(old,'封存測試',8010));assert(G.valid(old));
 const g=await attach(p,{site,legacy:JSON.stringify(old)}),prefix='connected-'+name+'-'+width;
 const select=(a,v)=>p.locator(`[data-a="${a}"]:visible`+(v==null?'':`[data-v="${v}"]`)).first();
 const tap=async(a,v)=>{await select(a,v).tap();await p.waitForTimeout(160);await p.waitForFunction(()=>!document.querySelector('.syncing,.wateringBusy'))};
 const check=async()=>{
  const check=await p.evaluate(()=>({
   old:document.querySelectorAll('[data-a=leave],[data-a=export],[data-a=load],input#import,a[href="?start"]').length,
   single:document.body.innerText.includes('單機'),over:document.documentElement.scrollWidth-innerWidth,
   side:document.querySelector('dialog[open] .inside')?.scrollWidth-document.querySelector('dialog[open] .inside')?.clientWidth||0
  }));
  assert(!check.old&&!check.single&&check.over<=1&&check.side<=1,JSON.stringify(check));assert.deepEqual(row.errors,[]);
  await g.clean()
 };
 const shot=async label=>{const f=prefix+'-'+label;await snap(p,f,false);row.shots[label]=hash(fs.readFileSync(path.join(__dirname,f+'.png')));await check()};
 const gate=async suffix=>{
  const before=g.calls.length;await g.open(suffix);await p.locator('.gatePath.enter').waitFor();await check();
  assert.equal(g.calls.length,before);assert.equal(await select('lobby').count(),1);
  assert.deepEqual(await p.locator('.gatePath').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),['進入正式連線園','新手村']);
  row.links.push(suffix||'/')
 };
 try{
  await gate('');await shot('door');
  for(const suffix of ['?welcome','?audio','?neighbor','?tw','?start','?start&market'])await gate(suffix);
  g.fail('session');await tap('connectGarden');await select('rejoin').waitFor();await shot('disconnected');
  assert(!g.me);assert.equal(g.store.stats.writes,0);assert.equal(await p.locator('.quietGarden,.seedTray').count(),0);
  await tap('rejoin');await p.locator('.seedTray').waitFor();await shot('arrival');
  const first=g.me.plants[0];assert.equal(g.me.plants.length,1);assert.equal(first.slot,-1);assert.equal(g.me.cash,150);assert(g.me.roomOnly);
  assert(g.me.land.every(q=>!q.base&&!q.decor&&!q.plan));
  await tap('slot',7);assert.equal(g.me.plants[0].slot,7);await shot('garden');
  await tap('slot',7);await tap('nameCard');await p.locator('#nick').fill('朝露');await tap('rename');assert.equal(g.me.plants[0].given,'朝露');
  await tap('home');await tap('quietMenu');await shot('menu');await tap('info');await shot('help');await tap('close');
  await tap('quietMenu');await tap('friends');await p.locator('.socialLedger').waitFor();await shot('friends');
  assert.equal(await select('pick').count(),0);await tap('close');await tap('shop');await p.locator('.marketTabs').waitFor();
  await tap('closedMarket');assert.equal(await p.locator('.marketPause h3').innerText(),'尚未開放，敬請期待');await shot('market');
  await tap('auction');await shot('auction');await tap('records');await shot('registry');await tap('close');
  await gate('?start&water');await g.enter();await p.locator('[data-water-id="1"]').waitFor();
  assert.equal(g.me.plants[0].origin,first.origin);assert.equal(g.me.plants[0].given,'朝露');await shot('water');
  g.drop('act');await tap('waterTarget',1);await select('rejoin').waitFor();assert.equal(g.me.plants[0].wet,1);const due=g.me.plants[0].due;
  await tap('rejoin');await p.locator('.quietGarden').waitFor();assert.equal(g.me.plants[0].due,due);assert.equal(g.calls.filter(q=>q.op==='act').length,1);row.lostReply=true;
  await gate('?atlas');await g.enter();await p.locator('dialog[open]').waitFor();await shot('atlas');
  await gate('?start&market');await tap('lobby');await p.locator('#code').waitFor();await shot('room');
  await tap('join','new');await p.locator('.seedTray').waitFor();assert.equal(g.me.plants.length,1);assert.equal(g.me.cash,150);
  assert(!g.me.plants[0].given);assert.notEqual(g.me.plants[0].origin,first.origin);row.separateRoom=true;
  await gate('?start');await g.enter();await p.locator('.quietGarden').waitFor();assert.equal(g.me.plants[0].origin,first.origin);
  assert.equal(g.me.plants[0].given,'朝露');assert.equal(g.me.plants[0].due,due);row.rejoined=true;
  const before=g.calls.length;await g.open('?village');await select('learn').waitFor();await shot('tutorial');await tap('learn');await shot('lesson');
  assert.equal(g.calls.length,before);row.isolatedTutorial=true;
  await g.open('?village&topics');await p.locator('#lessonList').waitFor();await check();
  assert.equal(await select('start').getAttribute('href'),'?start&market');await tap('start');await p.locator('.gatePath.enter').waitFor();await check();assert.equal(g.calls.length,before);
  row.untouchedLegacy=true;row.ops=g.calls.map(x=>[x.op,x.code||0]);assert.deepEqual(row.errors,[]);
  console.log('PASS',name,width,row.links.length,'entrances, server save, old storage isolated, reconnect, room, tutorial')
 }catch(error){console.error(row.errors,await p.locator('body').innerText().then(s=>s.slice(0,300)).catch(()=>''));await snap(p,prefix+'-issue',false);throw error}
 finally{await p.close()}
}
(async()=>{
 assert(!html.includes('單機花園'));assert(!html.includes('單機拍賣'));assert(!html.includes('回單機'));
 const b=await launch();
 try{
  if(!site){
   const p=await b.newPage({viewport:{width:320,height:568}});await p.goto(file+'?start&water');
   await p.locator('.gatePath.enter').waitFor();assert.equal(await p.locator('.quietGarden,.seedTray,.wetNav').count(),0);
   assert.equal(await p.locator('.gatePath.enter').getAttribute('href'),'https://yaya-succulent-island-test-1214.vercel.app/?start&market');
   await p.close();proof.deviceCopy='link-only'
  }
  for(const [w,h] of [[320,568],[390,844]])await verify(b,w,h)
 }finally{await b.close();fs.writeFileSync(path.join(__dirname,'connected-'+name+'.json'),JSON.stringify(proof,null,2))}
})().catch(e=>{console.error(e);process.exitCode=1});
