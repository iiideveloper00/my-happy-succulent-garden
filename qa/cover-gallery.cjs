'use strict';
// Capture six live 320 x 568 viewports without redrawing or cropping the artwork.
const assert=require('node:assert/strict'),path=require('node:path');
const {launch}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const site=process.argv.includes('--site'),slugs=['moonstone','paws','windows','paddles','pearls','nightrose'];
(async()=>{
 const b=await launch();
 try{
  const p=await b.newPage({viewport:{width:992,height:1160},deviceScaleFactor:1,hasTouch:true,locale:'zh-TW',serviceWorkers:'block',reducedMotion:'reduce'});
  const g=await attach(p,{site,wall:false});
  const errors=[],fetched=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>fetched.push(new URL(req.url()).pathname));
  const shell='<!doctype html><meta charset="utf-8"><style>body{margin:8px;display:grid;grid-template-columns:repeat(3,320px);gap:8px;background:#17372c}iframe{border:none;width:320px;height:568px}</style>'+
    slugs.map(s=>'<iframe id="'+s+'" title="'+s+'" src="/?welcome&amp;cover='+s+'"></iframe>').join('');
  const screen=g.origin+'cover-test-only';
  await p.route(screen,r=>r.fulfill({contentType:'text/html',body:shell}));
  await p.goto(screen,{waitUntil:'load',timeout:60000});
  const labels=[];
  for(const slug of slugs){
   const frame=p.frameLocator('#'+slug);
   const photo=frame.locator('.hallPlant[data-cover="'+slug+'"] img');
   await photo.waitFor();
   await photo.evaluate(async el=>{await el.decode();await document.fonts.ready});
   labels.push(await frame.locator('#hallQuote').innerText());
   const hero=await photo.boundingBox();assert(hero.width>170&&hero.height>170)
  }
  assert.equal(new Set(labels).size,6);assert.equal(g.calls.length,0);assert.deepEqual(errors,[]);
  assert(!fetched.some(z=>/\.(js|json)$/.test(z)));
  await g.clean();
  await p.screenshot({path:path.join(__dirname,'cover-'+(site?'site':'local')+'-gallery.png')});
  console.log(labels.join('、'),'6 distinct frames, 0 garden requests')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,280));process.exitCode=1});
