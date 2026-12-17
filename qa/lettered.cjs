'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {run,fail}=require('./garden-path.cjs'),{returningHarness}=require('./market-memory.cjs');
run('print',()=>({backend:returningHarness({random:Array(90).fill(6)})}),async({p,w,h,g,tap,wait,home,shot})=>{
 const cdp=await p.context().newCDPSession(p);
 const font='NotoSerifTC-600-v37.woff2',requests=[],anything=[];
 p.on('request',r=>{
  if(r.url().endsWith(font))requests.push(r.url());
  if(r.method()==='POST')anything.push(r.postData())
 });
 const panel=async()=>{await tap('quietMenu');await tap('walkList')};
 const view=p.locator('.inkStudio canvas'),image=p.locator('.picturePrint img');
 const digest=async f=>f.evaluate(img=>{
  const raw=img.src;
  let n=0;for(let i=0;i<raw.length;i++)n=Math.imul(n^raw.charCodeAt(i),16777619)>>>0;
  return [img.naturalWidth,img.naturalHeight,n]
 });
 const fill=async(key,text)=>{await p.getByLabel(key,{exact:true}).fill(text);await wait(100)};
 async function drag(x1,y1,x2,y2){
  const bounds=await view.boundingBox();
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x:bounds.x+x*bounds.width,y:bounds.y+y*bounds.height,id:5,radiusX:2,radiusY:2}]});
  await touch('touchStart',x1,y1);
  for(let i=1;i<=5;i++){await touch('touchMove',x1+(x2-x1)*i/5,y1+(y2-y1)*i/5);await wait(33)}
  await touch('touchEnd');await wait()
 }
 await panel();await tap('walkGo','photo');await tap('pictureArea',6);await tap('pictureStill');await image.waitFor();
 const source=await digest(image);await shot('menu');
 assert.equal(requests.length,0);assert(source[0]>400&&source[1]>900);
 await tap('letterBegin');await p.locator('.letterPress[data-font=ready][data-ready]').waitFor({timeout:30000});
 assert.equal(requests.length,1);
 assert(await p.evaluate(()=>[...document.fonts].some(f=>f.family==='GardenLetter'&&f.status==='loaded')));
 await shot('begin');assert(await p.locator('[data-a=inkDone]').isDisabled());
 await fill('題字','窗邊的朧月\n留一點日光');await shot('hand');
 await tap('inkSize',1);await tap('inkFace',1);await tap('inkFace',0);await tap('inkBack');await tap('letterBegin');
 assert.equal(await p.locator('.inkLeaf textarea').inputValue(),'窗邊的朧月\n留一點日光');
 await tap('inkTab',2);await fill('署名','嘉禾小院');await fill('印文','小院之印');await tap('inkDate');await shot('sign');
 await tap('inkTab',1);await tap('inkPaper',1);await shot('vertical');
 await tap('inkTone',2);await tap('inkAlign',1);await tap('inkCrop');await tap('inkCrop');
 await tap('inkZoom');await shot('big');
 await drag(.46,.7,.46,.48);await tap('inkZoom');
 await tap('inkPaper',2);await tap('inkDirection',1);await tap('inkAlign',0);await tap('inkTab',2);
 await drag(.85,.93,.26,.88);await tap('inkZoom');await shot('free');await tap('inkZoom');
 await tap('inkDone');await image.waitFor();
 const layout=()=>p.locator('.picturePrint').evaluate(el=>el._print.layout);
 const printed=await digest(image),plan=await layout();
 assert.notEqual(source[2],printed[2]);assert.deepEqual(source.slice(0,2),printed.slice(0,2));
 assert(plan.sign&&plan.sign[0]<.5);assert(plan.vertical&&plan.face===0&&plan.date);
 assert.equal(plan.seal,'小院之印');assert.equal(plan.title,'窗邊的朧月\n留一點日光');
 await shot('done');
 const file=p.waitForEvent('download');await p.locator('.picturePrint a[download]').tap();const png=await file;
 assert.match(png.suggestedFilename(),/題字\.png$/);
 const target=path.join(__dirname,'lettered-'+w+'.png');await png.saveAs(target);
 const bytes=fs.readFileSync(target);
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),source[0]);
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),await image.evaluate(async el=>{
  const bytes=Uint8Array.from(atob(el.src.split(',')[1]),c=>c.charCodeAt(0));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('')
 }));
 await tap('letterRaw');assert.deepEqual(await digest(image),source);
 await tap('letterRaw');await tap('printSave');await p.locator('[data-a=printSave]:disabled').waitFor();
 await home();await panel();await tap('walkAlbum');await p.locator('.printIndex img[src]').waitFor();await tap('printOpen');
 assert.deepEqual(await layout(),plan);assert.deepEqual(await digest(image),printed);
 await tap('letterBegin');await p.locator('.letterPress[data-font=ready][data-ready]').waitFor({timeout:30000});
 await tap('inkTab',2);assert.equal(await p.getByLabel('署名',{exact:true}).inputValue(),'嘉禾小院');
 await tap('inkTab',0);await fill('題字','<b>第貳版</b>');assert.equal(await p.locator('.inkLeaf b').count(),0);
 await tap('inkPosition',2);await tap('inkTab',1);await tap('inkPaper',0);await tap('inkDone');
 assert.notEqual((await digest(image))[2],printed[2]);await tap('letterRaw');assert.deepEqual(await digest(image),source);
 await tap('letterRaw');await tap('printSave');await tap('walkAlbum');await p.locator('.printIndex img[src]').nth(1).waitFor();
 assert.equal(await p.locator('[data-a=printOpen]').count(),2);
 assert.equal(await p.locator('.printIndex button b').first().textContent(),'<b>第貳版</b>');
 assert.equal(await p.locator('.printIndex button b b').count(),0);await shot('both');
 await tap('printOpen');await tap('letterBegin');await fill('題字','葉脈的秘密，'.repeat(10));
 await tap('inkTab',1);await tap('inkPaper',1);await tap('inkTab',2);await fill('署名','十二字測試署名安全邊界好美');await tap('inkCorner');
 await p.setViewportSize({width:h,height:w});await wait(430);await shot('wide');
 await p.setViewportSize({width:w,height:h});await wait(200);await tap('inkDone');
 assert(!anything.some(x=>/小院之印|嘉禾小院|朧月|第貳版|葉脈的秘密|image\/png;base64/.test(x)));
 return {source,printed,bytes:bytes.length,requests:requests.length,sign:plan.sign}
}).catch(fail);
