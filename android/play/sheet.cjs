'use strict';
// Compose store layouts using the game's original, local artwork and fonts.
// The phone PNGs are separate Android screen captures with no overlays or retouching.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {launch}=require('../../qa/browser.cjs');
const root=path.resolve(__dirname,'../..'),output=path.join(root,'output/play'),folder=path.join(output,'listing'),qa=path.join(output,'qa');
const relative='../../../artwork/';
const source=`<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8">
<style>
@font-face{font-family:Greenhouse;src:url('${relative}NotoSerifTC-600-ui.woff2');font-weight:600}
*{margin:0;box-sizing:border-box}html{background:transparent}
main{overflow:hidden;position:relative;isolation:isolate}
#icon{width:512px;height:512px;background:radial-gradient(ellipse 90% 90% at 36% 22%,#396456 0%,#1a4439 61%,#12352d)}
#icon img{position:absolute;top:4%;left:4%;width:92%}
#wide{width:1024px;height:500px;background:url('${relative}veranda.webp') center 53%/cover;color:#1d473d}
#wide:before{position:absolute;content:"";inset:0;background:radial-gradient(ellipse 450px 265px at 263px 212px,#fff5dc 0%,#fff4dcf7 35%,#fff5e5c7 55%,#fff2d339 80%,#f9e5c100 100%)}
.brand{position:absolute;left:55px;top:119px;width:404px;text-align:center;font:600 68px/1.5 Greenhouse,serif;letter-spacing:.06em;text-shadow:0 2px 6px #fff9ea}
.brand b{font:600 34px/1.2 Greenhouse,serif;display:flex;gap:26px;align-items:center;justify-content:center;letter-spacing:.18em}
.brand b:before,.brand b:after{content:"";width:65px;height:1.5px;background:#906e45}
.brand h1{font:inherit;white-space:nowrap;margin:7px 0 3px}
.brand svg{display:block;margin:0 auto}
.specimen{position:absolute;left:var(--x);bottom:var(--y);width:var(--w);height:var(--w);isolation:isolate}
.specimen:before{content:"";position:absolute;bottom:-6%;height:15%;width:104%;left:-2%;transform:skewX(18deg);background:radial-gradient(ellipse,#382314c7 8%,#39231675 39%,#25170800 70%);z-index:-1}
.specimen img{display:block;width:100%;filter:drop-shadow(3px 7px 7px #29180644)}
</style><body><main id="wide"><div class="brand"><b>我的</b><h1>開心多肉園</h1>
<svg width="118" height="42" viewBox="0 0 118 42" fill="none" stroke="#8b6340" stroke-width="2" stroke-linecap="round" aria-hidden="true">
<path d="M5 28Q30 36 55 27T113 28M59 26Q46 5 31 8Q37 24 59 26M59 26Q64 5 82 3Q79 19 59 26M60 26Q79 8 98 16Q81 27 60 26"/></svg></div>
<div class="specimen" style="--x:549px;--y:85px;--w:341px"><img alt="唐印" src="${relative}cover-paddles.webp"></div>
<div class="specimen" style="--x:788px;--y:49px;--w:190px"><img alt="玉露" src="${relative}cover-windows.webp"></div>
<div class="specimen" style="--x:432px;--y:43px;--w:217px"><img alt="桃蛋" src="${relative}cover-moonstone.webp"></div>
</main><main id="icon"><img alt="石蓮型多肉" src="${relative}rosette.webp"></main></body></html>`;
function png(file,w,h,kind){
 const b=fs.readFileSync(file);
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);
 assert.equal(b[24],8);assert.equal(b[25],kind);assert(b.length<=(w===512?1:8)*1024*1024);return b
}
async function draw(){
 fs.mkdirSync(folder,{recursive:true});fs.mkdirSync(qa,{recursive:true});
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width:1024,height:1012},deviceScaleFactor:1});
  const file=path.join(qa,'layout.html');fs.writeFileSync(file,source);
  await page.route(/^https?:/,route=>route.abort());
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(async()=>{
   await document.fonts.ready;
   await Promise.all([...document.images].map(i=>i.decode()));
   if(!document.fonts.check('600 68px Greenhouse','開心多肉園'))throw Error('Missing font')
  });
  for(const [id,name,w,h,kind] of [['wide','feature-1024x500.png',1024,500,2],['icon','icon-512.png',512,512,6]]){
   const target=path.join(folder,name);
   let data=await page.locator('#'+id).screenshot({omitBackground:id==='icon'});
   if(kind===6&&data[25]===2){
    const png64=await page.evaluate(async b=>{
     const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();
     const c=document.createElement('canvas');c.width=i.width;c.height=i.height;
     c.getContext('2d',{alpha:true}).drawImage(i,0,0);return c.toDataURL().split(',')[1]
    },data.toString('base64'));
    data=Buffer.from(png64,'base64')
   }
   fs.writeFileSync(target,data);
   console.log(name,png(target,w,h,kind).length,'bytes')
  }
 }finally{await browser.close()}
}
if(require.main===module)draw().catch(e=>{console.error(e);process.exitCode=1});
module.exports={png,draw};
