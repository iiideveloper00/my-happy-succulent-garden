'use strict';
// Size and interaction checks with the desktop and emulated phone viewports.
// A narrow visual area exercises scrolling. It is not an iOS keyboard.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),G=require('../src/model');
const {launch,snap}=require('./browser.cjs'),{attach,hash,html}=require('./online-harness.cjs'),fixture=require('./water-fixture.cjs');
const site=process.argv.includes('--site'),label='ink-matrix-'+(site?'site':'local'),report={site,entry:hash(html),rows:[],errors:[]};
const sizes=[[320,568],[360,800],[375,812],[390,844],[393,852],[412,915],[430,932],[768,1024],[1366,768],[1920,1080]];
async function scenario(browser,mobile){
 const w=mobile?320:1366,h=mobile?568:768;
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:true,serviceWorkers:'block',
  locale:'zh-TW',timezoneId:'Asia/Taipei',deviceScaleFactor:mobile?2:1});
 p.on('pageerror',e=>report.errors.push(e.message.slice(0,140)));
 p.on('console',m=>{if(/Content Security Policy|subresource integrity/i.test(m.text()))report.errors.push(m.text().slice(0,120))});
 p.setDefaultTimeout(15000);
 const g=await attach(p,{site,seed:fixture(G,3,false),wall:false});
 const tick=async(ms=85)=>p.waitForTimeout(ms);
 const key=async(a,v)=>{
  const q=p.locator('[data-a="'+a+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')+':visible').first();
  if(mobile)await q.tap();else await q.click();
  await tick()
 };
 const resize=async(width,height)=>{await p.setViewportSize({width,height});await tick(210)};
 const bounds=async(row,panel)=>{
  const info=await p.evaluate(()=>{
   const modal=document.querySelector('#modal'),wrap=modal.querySelector('.inside'),ceiling=modal.getBoundingClientRect(),
    content=wrap.getBoundingClientRect(),frame=modal.querySelector('.inkStudio').getBoundingClientRect(),
    c=modal.querySelector('canvas'),r=c.getBoundingClientRect();
   const errors=[];
   if(ceiling.left<-.99||ceiling.top<-.99||ceiling.right>innerWidth+1||ceiling.bottom>innerHeight+1)errors.push('dialog');
   if(wrap.scrollWidth>wrap.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1)errors.push('overflow');
   if(r.width<60||r.height<50||r.left<frame.left||r.top<frame.top||r.right>frame.right+.5||r.bottom>frame.bottom+.5)errors.push('preview visibility');
   const buttons=[...modal.querySelectorAll('button,input,textarea')].filter(el=>el.offsetWidth);
   const span=[],tiny=[];
   for(const b of buttons){
    const a=b.getBoundingClientRect(),k=b.dataset.a||b.ariaLabel||b.tagName;
    if(a.left<ceiling.left-1||a.right>ceiling.right+1)errors.push('outside '+k);
    if(a.width<43.8||a.height<43.8)tiny.push([k,Math.floor(a.width),Math.floor(a.height)]);
    if(b.tagName==='BUTTON'&&b.scrollWidth>b.clientWidth+2)errors.push('clipped '+k);
    const visible=a.y>=content.y-.2||b.closest('.head');
    if(visible&&a.bottom<=ceiling.bottom+.5){
     const el=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);
     if(!b.contains(el))errors.push('obscured '+k)
    }
    for(const t of span)if(Math.min(t.r.right,a.right)-Math.max(t.r.left,a.left)>1&&Math.min(t.r.bottom,a.bottom)-Math.max(t.r.top,a.top)>1)errors.push('overlap '+k+' '+t.k);
    span.push({k,r:a})
   }
   return {controls:buttons.length,preview:[Math.round(r.width),Math.round(r.height)],scroll:Math.max(0,wrap.scrollHeight-wrap.clientHeight),errors,tiny}
  });
  row[panel]=info;
  if(info.errors.length||info.tiny.length)report.errors.push({w:row.w,h:row.h,panel,errors:info.errors,tiny:info.tiny})
 };
 const check=async(w,h,rotated=false)=>{
  const row={w,h,mobile,rotated};report.rows.push(row);
  await resize(w,h);
  await key('inkTab',0);await bounds(row,'write');
  await key('inkTab',1);await key('inkPaper',rotated?1:0);await bounds(row,'layout');
  await key('inkTab',2);await bounds(row,'sign');
  if([320,390,768,1366,568].includes(w))await snap(p,label+'-'+w,false);
  await key('inkZoom');await bounds(row,'large');await key('inkZoom');
  assert.equal(await p.locator('textarea').inputValue(),'窗下三兩盆');
  assert.equal(await p.getByLabel('署名',{exact:true}).inputValue(),'禾日');
  console.log(w,h,row.layout.preview.join('x'),row.sign.scroll,row.layout.tiny.length,report.errors.length)
 };
 try{
  await g.open('?start&photo');await g.enter();await key('pictureStill');await key('letterBegin');
  await p.locator('.letterPress[data-font=ready][data-ready]').waitFor({timeout:36000});
  await p.locator('.inkLeaf textarea').fill('窗下三兩盆');
  await key('inkTab',2);await p.getByLabel('署名',{exact:true}).fill('禾日');await p.getByLabel('印文',{exact:true}).fill('園居');
  for(const [w,h] of sizes.filter(([w])=>(w<900)===mobile)){
   await check(w,h);if(mobile)await check(h,w,true)
  }
  if(mobile){
   await resize(320,319);await key('inkTab',0);await p.locator('textarea').focus();
   await p.keyboard.insertText('。');await key('inkTab',2);await p.getByLabel('署名',{exact:true}).fill('初晴');
   await resize(w,h);await key('inkTab',0);await tick(280);
   assert.match(await p.locator('textarea').inputValue(),/。/);report.reducedViewport=true
  }
  await key('inkDone');await p.locator('.picturePrint [data-a=letterRaw]').waitFor();
  assert.equal(g.calls.filter(c=>!['session','join'].includes(c.op)).length,0);
  await g.clean()
 }catch(e){await snap(p,label+'-problem',false).catch(()=>{});throw e}
 finally{await p.close()}
}
(async()=>{
 const browser=await launch();
 try{await scenario(browser,true);await scenario(browser,false)}
 finally{await browser.close();fs.writeFileSync(path.join(__dirname,label+'.json'),JSON.stringify(report,null,2))}
 assert.equal(report.rows.length,18);assert.deepEqual(report.errors,[]);
 console.log('PASS ten sizes and eight rotated viewports')
})().catch(e=>{console.error(e.stack?.slice(0,530),JSON.stringify(report.errors.slice(0,2)).slice(0,430));process.exitCode=1});
