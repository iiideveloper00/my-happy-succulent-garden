'use strict';
// A real-time, isolated Chromium run. The browser's WebGL allocation calls
// are observed, not replaced with fake render results. Physical GPU memory
// is not available from this test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch,snap}=require('./browser.cjs'),{attach,hash,html}=require('./online-harness.cjs'),G=require('../src/model.js'),bench=require('./water-fixture.cjs');
const short=process.argv.includes('--short'),site=process.argv.includes('--site');
const album=process.argv.includes('--album'),cards=album||process.argv.includes('--postcards');
const file=path.join(__dirname,album?(short?'album-probe.json':'album-endurance.json'):cards?(short?'ink-probe.json':'ink-endurance.json'):(short?'endurance-probe.json':'endurance-with-cart.json'));
const data={hash:hash(html),game:hash(fs.readFileSync(path.join(__dirname,'..','garden.js'))),postcards:0,duration:short?50:1800,site,errors:[],cycles:0,checks:[]};
if(album)data.album={opens:0,removed:0,peak:0,maxTilePixels:0};
const save=()=>fs.writeFileSync(file,JSON.stringify(data,null,1));
async function run(){
 const b=await launch(),p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-TW',timezoneId:'Asia/Taipei',serviceWorkers:'block'});
 data.browser=b.version();p.setDefaultTimeout(12000);
 p.on('pageerror',e=>data.errors.push(e.message));p.on('crash',()=>data.errors.push('crash'));
 const g=await attach(p,{seed:bench(G,3,false),site}),cdp=await p.context().newCDPSession(p);
 await cdp.send('Performance.enable');
 await p.addInitScript(()=>{
  const counters={};window.liveGL=counters;
  for(const T of [window.WebGLRenderingContext,window.WebGL2RenderingContext].filter(Boolean)){
   const p=T.prototype;
   for(const t of ['Buffer','Shader','Program','Texture','Framebuffer','Renderbuffer','VertexArray']){
    if(!p['create'+t])continue;
    counters[t]??=0;
    for(const [prefix,d] of [['create',1],['delete',-1]]){
     const k=prefix+t,original=p[k];
     p[k]=function(...args){const r=original.apply(this,args);if(d>0?r:args[0])counters[t]+=d;return r}
    }
   }
  }
  window.addEventListener('webglcontextlost',()=>counters.lost=(counters.lost||0)+1,true)
 });
 const tap=async(name,scope='')=>{
  const target=p.locator(scope+'[data-a="'+name+'"]:visible').first();
  await target.tap();await p.waitForTimeout(160)
 };
 // This browser context starts with a new empty album and an isolated
 // account. Remove only the oldest photo of the test when reaching 12.
 async function checkAlbum(){
  const saved=data.album,photo=p.locator('.picturePrint img');
  const full=async()=>photo.evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight,i.src.length]});
  const expected=await full();
  await tap('printSave','#modal ');await p.getByText('已收藏 ✓').waitFor();
  await tap('walkAlbum','#modal ');
  const list=p.locator('.printIndex [data-a="printOpen"]'),items=p.locator('.printIndex img[src]');
  const n=data.postcards+1-saved.removed;
  await items.nth(n-1).waitFor();assert.equal(await list.count(),n);
  const peak=await items.evaluateAll(async imgs=>{
   await Promise.all(imgs.map(i=>i.decode()));
   return Math.max(...imgs.map(i=>i.naturalWidth*i.naturalHeight))
  });
  assert(peak<=360*480);saved.maxTilePixels=Math.max(peak,saved.maxTilePixels);saved.peak=Math.max(saved.peak,n);
  if(n===12){
   await list.last().tap();await p.locator('.picturePrint').waitFor();await tap('printDiscard','#modal ');await tap('printRemove','#modal ');
   await items.nth(10).waitFor();assert.equal(await list.count(),11);saved.removed++
  }
  await list.first().tap();await photo.waitFor();assert.deepEqual(await full(),expected);saved.opens++
 }
 try{
  await g.open('?welcome');await g.enter();await p.locator('.quietGarden').waitFor();const t0=performance.now();
  const read=async()=>{
   await cdp.send('HeapProfiler.collectGarbage');
   const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(r=>[r.name,r.value]));
   const current=await p.evaluate(()=>({...window.liveGL,canvases:document.querySelectorAll('canvas').length,
    closedPanel:document.querySelector('#modal:not([open]) .inside')?.firstElementChild?.className||'',
    hiddenPrints:document.querySelectorAll('dialog:not([open]) :is(.picturePrint,.printRoll,.letterPress)').length}));
   if(album)assert.equal(current.hiddenPrints,0);
   const row={elapsed:Math.round((performance.now()-t0)/1000),round:data.cycles,jsMiB:+(metrics.JSHeapUsedSize/1048576).toFixed(2),nodes:metrics.Nodes,listeners:metrics.JSEventListeners,...current};
   data.checks.push(row);save();console.log(JSON.stringify(row));assert(!row.lost);assert.deepEqual(data.errors,[])
  };
  await read();let next=0;
  while(performance.now()-t0<data.duration*1000){
   const start=performance.now();
   await tap('slot','#spots .planted[data-slot="0"]');await p.locator('.quietStudio').waitFor();
   await tap('quietMenu');await tap('sheet','#modal ');await p.locator('.plantDrawer').waitFor();
   await tap('close','#modal ');await tap('home','.quietStudio ');
   await p.locator('.quietGarden').waitFor();await tap('waterDesk','#tools ');
   await p.locator('.wetNav').waitFor();await tap('waterBack','.wetNav ');
   await p.locator('.quietGarden').waitFor();await tap('quietMenu');await tap('shelf','#modal ');await p.waitForTimeout(380);await tap('close','#modal ');
   await p.locator('.quietGarden').waitFor();await tap('shop','.quietGarden ');await tap('order','#modal ');
   await tap('trayMax','#modal ');await tap('trayLocation','#modal [data-v="rack"]');
   await tap('trayMap','#modal ');await tap('trayReturn','#modal ');await tap('close','#modal ');
   await p.locator('.quietGarden').waitFor();
   if(cards&&data.cycles%3===0){
    await tap('quietMenu');await tap('walkList','#modal ');await tap('walkGo','#modal [data-v="dish"]');
    await p.locator('.dishPoint').first().waitFor();await tap('dishTab','.playTray ');await tap('fibreAll','.playTray ');
    await tap('artShot','.artHead ');await tap('letterBegin','#modal ');
    await p.locator('.letterPress[data-font=ready][data-ready]').waitFor();
    await p.locator('.inkLeaf textarea').fill('小窗日記');await tap('inkTab','#modal [data-v="2"]');
    await p.locator('.inkLeaf input').first().fill('晴日');await tap('inkDone','#modal ');
    await p.locator('.picturePrint [data-a=letterRaw]').waitFor();
    if(album)await checkAlbum();
    await tap('close','#modal ');
    if(album)assert.equal(await p.locator('.picturePrint,.printRoll,.letterPress').count(),0);
    await tap('artExit','.artHead ');await tap('artDiscard','#modal ');
    await p.locator('.quietGarden').waitFor();data.postcards++;save()
   }
   data.cycles++;
   if(data.cycles===1||data.cycles===4||performance.now()>=next){
    await read();next=performance.now()+(short?10000:160000)
   }
   const pause=short||data.cycles<4?150:Math.max(250,19500-(performance.now()-start));
   await p.waitForTimeout(Math.max(0,Math.min(pause,data.duration*1000-(performance.now()-t0))))
  }
  await read();await g.clean();assert.equal(g.me.plants.length,3);
  assert.equal(g.calls.filter(e=>!['session','join'].includes(e.op)).length,0);
  const start=data.checks.find(r=>r.round>=4),last=data.checks.at(-1);
  if(start)data.change={jsMiB:+(last.jsMiB-start.jsMiB).toFixed(2),buffers:last.Buffer-start.Buffer,textures:last.Texture-start.Texture,listeners:last.listeners-start.listeners};
  if(album){
   assert.equal(data.album.opens,data.postcards);
   if(!short)assert.equal(data.album.peak,12)
  }
  assert(last.elapsed>=data.duration);data.finished=true;save();console.log(JSON.stringify(data.change))
 }catch(e){data.errors.push(e.message.split('\n')[0]);save();await snap(p,'endurance-issue',false).catch(()=>{});throw e}
 finally{await b.close()}
}
run().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1});
