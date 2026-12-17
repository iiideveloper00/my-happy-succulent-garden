'use strict';
// Generate a contact sheet from the same native 3D meshes as the species
// catalogue. Used only as a labelled reference when no GPU is available.
const {launch}=require('./browser.cjs'),{attach}=require('./online-harness.cjs'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await launch();
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const h=await attach(p);await h.open('?village');await p.waitForSelector('[data-a=learn]');
  const data=await p.evaluate(async()=>{
   const c=document.createElement('canvas'),v=new View(c),out=document.createElement('canvas');
   c.width=c.height=240;const size=176;
   out.width=size*10;out.height=size*Math.ceil(Garden.flora.length/10);
   const context=out.getContext('2d');
   for(const [sp,f] of Garden.flora.entries()){
    const q={sp,kind:f.kind,phase:'idle',look:94232+sp*576,ink:12011+sp*91,preview:true,heads:1,angle:0,pot:1,size:Math.min(5,Garden.limits[f.kind]),paint:sp%6,cut:0,wet:0,cycles:2,catalogueView:true};
    const img=new Image();img.src=v.portrait(q);await img.decode();
    context.drawImage(img,(sp%10)*size,Math.floor(sp/10)*size,size,size)
   }
   return out.toDataURL('image/webp',.89)
  });
  if(!data.startsWith('data:image/webp;'))throw Error('WebP not supported');
  const b=Buffer.from(data.split(',')[1],'base64');console.log('atlas bytes',b.length);
  fs.writeFileSync(path.join(__dirname,'../artwork/species.webp'),b)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
