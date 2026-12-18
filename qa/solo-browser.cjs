'use strict';
const path=require('node:path'),fs=require('node:fs');
const {launch,snap}=require('./browser.cjs');
const base=path.join(__dirname,'..');
const files=fs.readFileSync(path.join(base,'android/assets.txt'),'utf8').trim().split(/\s+/);
const site=process.argv.includes('--site');
const origin=site?'https://yaya-succulent-island-test-1214.vercel.app/':'https://garden.test/';
async function attach(b,w=390,h=844,context){
 const opts={viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'};
 const ctx=context||await b.newContext(opts),p=await ctx.newPage(),errors=[],calls=[];
 p.setDefaultTimeout(8200);
 p.on('pageerror',e=>{errors.push(e.stack);console.error('JS',e.stack.slice(0,380))});
 p.on('console',e=>{if(e.type()==='error')console.error('browser',e.text().slice(0,155))});
 await p.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url()),file=url.pathname.slice(1)||'index.html';
  if(req.method()==='GET'&&url.origin+'/'===origin&&files.includes(file))
    return site?r.continue():r.fulfill({path:path.join(base,file)});
  if(!url.pathname.endsWith('favicon.ico'))calls.push(req.method()+' '+url.pathname);
  return r.abort()
 });
 const shot=x=>snap(p,'solo-'+(site?'site-':'')+w+'-'+x,false);
 const go=async q=>p.goto(origin+q,{waitUntil:'domcontentloaded'});
 const tap=async(selector,after=130)=>{await p.locator(selector).first().tap();await p.waitForTimeout(after);await p.waitForFunction(()=>!document.querySelector('.syncing'))};
 const act=(a,v)=>tap('[data-a="'+a+'"]'+(v===undefined?'':'[data-v="'+v+'"]')+':visible');
 const state=()=>p.evaluate(()=>GardenDoor.post({room:'LOCAL',op:'join'}).then(r=>r.me));
 const debug=async()=>console.log(await p.evaluate(()=>[document.querySelector('dialog[open]')?.innerText.slice(0,139),Array.from(document.querySelectorAll('button')).filter(e=>e.offsetWidth).map(e=>e.dataset.a||e.dataset.door||e.id||e.innerText.slice(0,10)).slice(-33),document.body.innerText.slice(-104)]));
 return {p,errors,calls,go,tap,shot,act,state,debug}
}
module.exports={launch,attach,origin,site,files};
if(require.main===module)(async()=>{
 const b=await launch(),g=await attach(b);
 try{
  await g.go('?welcome');await g.p.waitForTimeout(510);await g.shot('home');
  await g.tap('[data-door=garden].enter',2150);await g.debug();await g.shot('open');
  if(g.errors.length||g.calls.length)throw Error(JSON.stringify(g.calls));
  console.log((await g.state()).cash)
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
