'use strict';
// Windows Playwright WebKit and Microsoft Edge compatibility checks.
// This does not exercise the OS keyboard or a physical iOS device.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),crypto=require('node:crypto');
const {attach,hash,html}=require('./online-harness.cjs'),{returningHarness}=require('./market-memory.cjs');
const engine=process.argv.includes('--edge')?'edge':'webkit',site=process.argv.includes('--site');
const filename='photo-'+engine+'-'+(site?'site':'local');
if(engine==='webkit'&&!process.env.PLAYWRIGHT_BROWSERS_PATH&&fs.existsSync(path.join(__dirname,'webkit-bin')))process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(__dirname,'webkit-bin');
let drivers;try{drivers=require('playwright')}catch{drivers=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))}
const report={engine,site,html:hash(html),views:[]};
async function exercise(browser,width,height){
 const p=await browser.newPage({isMobile:true,hasTouch:true,locale:'zh-TW',timezoneId:'Asia/Taipei',deviceScaleFactor:2,viewport:{width,height},serviceWorkers:'block',acceptDownloads:true});
 const row={width,height,errors:[]},id=filename+'-'+width;report.views.push(row);
 p.on('pageerror',e=>row.errors.push(e.message.slice(0,132)));
 p.on('console',m=>{if(/Content Security Policy|subresource integrity/i.test(m.text()))row.errors.push(m.text().slice(0,100))});
 p.setDefaultTimeout(14500);
 const g=await attach(p,{site,wall:false,webkitMockJar:engine==='webkit',backend:returningHarness({random:Array(90).fill(6)})});
 const pause=async(ms=210)=>{await p.waitForTimeout(ms);await p.waitForFunction(()=>!document.querySelector('.syncing,.joining,.wateringBusy'))};
 const tap=async(a,v)=>{
  const prefix=await p.locator('dialog[open]').count()?'dialog[open] ':'';
  await p.locator(prefix+'[data-a="'+a+'"]'+(v===undefined?'':'[data-v="'+v+'"]')+':visible').first().tap();
  await pause()
 };
 const image=p.locator('.picturePrint img');
 const shot=stage=>p.screenshot({path:path.join(__dirname,id+'-'+stage+'.png'),fullPage:false});
 try{
  await g.open('?start&photo');assert.equal(g.calls.length,0);
  await g.enter();await p.locator('.photoDock').waitFor();await pause(310);
  await tap('pictureArea',6);await tap('pictureStill');await image.waitFor();await image.evaluate(el=>el.decode());
  const raw=await image.evaluate(el=>[el.naturalWidth,el.naturalHeight,el.src.length]);
  assert(raw[0]>400&&raw[1]>800);row.source=raw.slice(0,2);
  await tap('letterBegin');await p.locator('.letterPress[data-font="ready"][data-ready]').waitFor({timeout:30000});
  await p.locator('textarea').fill('山色入窗\n又添一葉');await tap('inkTab',1);await tap('inkPaper',1);
  await tap('inkAlign',1);await tap('inkTab',2);
  await p.getByLabel('署名',{exact:true}).fill('日青');await p.getByLabel('印文',{exact:true}).fill('靜觀');await tap('inkDate');
  await pause(300);await shot('signature');
  const preview=p.locator('.inkStudio canvas');
  row.date=(await preview.getAttribute('aria-label')).split('，').at(-1);
  assert.match(row.date,/^[〇一二三四五六七八九]{4}年[一二三四五六七八九十]{1,2}月[一二三四五六七八九十]{1,3}日$/);
  assert(await p.locator('#modal .inside').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await p.setViewportSize({width:height,height:width});await pause(370);await shot('rotate');
  assert(await p.locator('#modal .inside').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await p.setViewportSize({width,height});await pause(390);
  await tap('inkDone');await image.evaluate(el=>el.decode());
  row.output=await image.evaluate(el=>[el.naturalWidth,el.naturalHeight]);
  const href=await p.locator('.printLinks a').getAttribute('href'),expected=Buffer.from(href.split(',')[1],'base64');
  assert.equal(expected.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const download=p.waitForEvent('download',{timeout:10000});
  await p.locator('.printLinks a').tap();
  const file=await download;
  const stored=fs.readFileSync(await file.path());assert(stored.equals(expected));row.bytes=stored.length;
  fs.writeFileSync(path.join(__dirname,id+'-print.png'),stored);
  row.digest=crypto.createHash('sha256').update(stored).digest('hex');
  await tap('printSave');await p.getByText('已收藏 ✓').waitFor();
  await g.open('?start&prints');await g.enter();await p.locator('.printIndex img[src]').waitFor();
  row.thumbnail=await p.locator('.printIndex img[src]').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]});
  assert(row.thumbnail[0]<=360&&row.thumbnail[1]<=480);
  await tap('printOpen');await image.evaluate(el=>el.decode());
  assert.equal((await image.getAttribute('src'))===href,true);
  await tap('letterRaw');assert.equal(await image.evaluate(el=>el.src.length),raw[2]);await tap('letterRaw');await tap('letterBegin');
  assert.equal(await p.locator('textarea').inputValue(),'山色入窗\n又添一葉');await tap('inkTab',2);
  assert.equal(await p.getByLabel('署名',{exact:true}).inputValue(),'日青');
  assert.equal(await p.getByLabel('印文',{exact:true}).inputValue(),'靜觀');
  assert((await preview.getAttribute('aria-label')).endsWith(row.date));
  await tap('inkTab',1);await tap('inkPaper',0);
  assert.match(await preview.getAttribute('aria-label'),/\d{4}\.\d{2}\.\d{2}$/);
  await tap('inkBack');await tap('close');
  assert.equal(await p.locator('dialog:not([open]) .picturePrint').count(),0);await g.clean();
  assert.equal(g.calls.filter(c=>!['session','join'].includes(c.op)).length,0);assert.deepEqual(row.errors,[]);
  row.passed=true;console.log(engine,report.browser,width,'OK',row.bytes)
 }catch(err){
  await shot('issue').catch(()=>{});
  console.error((await p.locator('body').innerText()).slice(-190),row.errors.slice(0,3));throw err
 }finally{await p.close()}
}
(async()=>{
 const b=engine==='webkit'?await drivers.webkit.launch({headless:true}):await drivers.chromium.launch({headless:true,channel:'msedge'});
 report.browser=b.version();
 try{for(const [w,h] of [[320,568],[390,844]])await exercise(b,w,h)}
 finally{fs.writeFileSync(path.join(__dirname,filename+'.json'),JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,600));process.exitCode=1});
