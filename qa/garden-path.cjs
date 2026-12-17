'use strict';
const assert=require('node:assert/strict'),G=require('../src/model.js'),{launch,snap}=require('./browser.cjs'),{attach}=require('./online-harness.cjs');
const site=process.argv.includes('--site');
async function run(label,prepare,test,widths=[[320,568],[390,844]]){
 const browser=await launch();
 try{for(const [w,h] of widths){
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.warn(e.stack?.slice(0,360))});p.setDefaultTimeout(9000);
  const g=await attach(p,{site,wall:false,...prepare(w,h)});
  const wait=async(ms=150)=>{await p.waitForTimeout(ms);await p.waitForFunction(()=>!document.querySelector('.syncing,.joining,.wateringBusy'))};
  const home=async()=>{await g.open('?welcome');await g.enter();await wait()};
  const tap=async(a,n)=>{
   const scope=(await p.locator('#modal[open]').count())?'#modal ':'';
   await p.locator(scope+'[data-a="'+a+'"]'+(n!==undefined?'[data-v="'+n+'"]':'')+':visible').first().tap();
   await wait()
  };
  const shot=async k=>{
   await snap(p,label+'-'+(site?'site-':'')+k+'-'+w,false);
   const wide=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open] .inside,.sunPanel,.sunOffer,.sunCount,.sunTotal,.strollList,.handDesk,.playTray,.playFoot,.sunClock,.dayPrompt,.recessDock')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
   assert.deepEqual(wide,[])
  };
  try{
   await home();const result=await test({p,w,h,g,tap,wait,shot,home,G});
   assert.deepEqual(errors,[]);await g.clean();console.log(label,w,JSON.stringify(result))
  }catch(e){await shot('fail').catch(()=>{});console.warn((await p.locator('body').innerText()).slice(-380));throw e}
  finally{await p.close()}
 }}finally{await browser.close()}
}
module.exports={run,fail(e){console.error(e.stack?.slice(0,1150)||e);process.exitCode=1}};
