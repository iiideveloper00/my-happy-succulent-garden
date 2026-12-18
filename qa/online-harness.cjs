'use strict';
// The browser loads the publication byte for byte. Every write is intercepted
// and handled by the project's actual API using a new ephemeral store per test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {marketHarness}=require('./market-memory.cjs'),G=require('../src/model.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html')),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const root='https://yaya-succulent-island-test-1214.vercel.app/';
async function attach(page,{site=false,seed,wall=true,legacy,existingFive=false,backend,webkitMockJar=false}={}){
 const origin=site?root:'https://garden.test/';
 const store=backend||marketHarness({existingFive,model:seed?{...G,openGarden:()=>structuredClone(seed)}:G});
 let reference=1800000000000,me,fail='',drop='',firstKey,now;
 const calls=[],unexpected=[];
 await page.addInitScript(([k,data])=>{
  const access=Storage.prototype.getItem,save=Storage.prototype.setItem;
  if(data!==null&&!access.call(localStorage,k))save.call(localStorage,k,data);
  window.legacyGardenCalls=[];
  for(const method of ['getItem','setItem','removeItem']){
   const original=Storage.prototype[method];
   Storage.prototype[method]=function(key,...args){
    if(key===k)window.legacyGardenCalls.push(method);
    return original.call(this,key,...args)
   }
  }
 },[G.key,legacy??null]);
 await page.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url());
  if(req.method()==='GET'&&u.pathname==='/'&&u.origin+'/'===origin&&req.isNavigationRequest()){
   return site?r.continue():r.fulfill({body:html,contentType:'text/html;charset=utf-8'})
  }
  if(req.method()==='GET'&&u.origin+'/'===origin&&/^\/(?:(?:garden|care)\.js|artwork\/(?:rosette|veranda|timber|bower|species|coffee|cover-(?:moonstone|paws|windows|paddles|pearls|nightrose))\.webp|artwork\/NotoSerifTC-600-(?:ui|v37)\.woff2|music\/out\/sounds\.json)$/.test(u.pathname)){
   if(site)return r.continue();
   return r.fulfill({path:path.join(__dirname,'..',u.pathname.slice(1))})
  }
  if(req.url()!==origin+'api/market'||req.method()!=='POST'){
   if(!req.url().endsWith('favicon.ico'))unexpected.push(req.method()+' '+u.pathname);
   return r.abort()
  }
  const m=req.postDataJSON(),h=await req.allHeaders();
  // Windows WebKit stores a fulfilled Set-Cookie but omits Cookie from routed
  // request headers. Only replay the first-party cookie in this isolated API.
  if(webkitMockJar&&!h.cookie&&h.origin===u.origin&&h['sec-fetch-site']==='same-origin'){
   const cookie=(await page.context().cookies(req.url())).find(c=>c.name==='__Host-yaya-island'&&c.secure&&c.httpOnly&&c.path==='/'&&c.domain===u.hostname);
   if(cookie)h.cookie=cookie.name+'='+cookie.value
  }
  const call={op:m.op,action:m.action,id:m.id,version:m.rev};calls.push(call);
  if(fail===m.op){fail='';call.lost='before';return r.abort()}
  if(wall){const t=Date.now();store.advance(t-reference);reference=t}
  const response=await store.post(m,{...h,host:'garden.test',origin:'https://garden.test'});
  if(webkitMockJar&&response['Set-Cookie'])assert.match(response['Set-Cookie'],/; Secure; HttpOnly; SameSite=Strict$/);
  call.code=response.code;
  if(response.json.me){me=response.json.me;now=response.json.now;firstKey??=me.plants[0]?.origin}
  if(drop===m.op){drop='';call.lost='after';return r.abort()}
  return r.fulfill({status:response.code,json:response.json,headers:response['Set-Cookie']?{'set-cookie':response['Set-Cookie']}:{}})
 });
 async function open(suffix=''){
  const r=await page.goto(origin+suffix,{waitUntil:'load',timeout:65000});assert.equal(r.status(),200);
  assert.equal(hash(await r.body()),hash(html));return r
 }
 async function enter(){
  await page.locator('.gatePath.enter').tap();
  await page.waitForFunction(()=>!document.querySelector('.porch,.joining,.syncing,.wateringBusy')&&!!document.querySelector('.quietGarden,.quietArrival,.wetNav,.photoDock,dialog[open]'))
 }
 async function clean(){
  assert.deepEqual(unexpected,[]);assert.deepEqual(await page.evaluate(()=>window.legacyGardenCalls),[]);
  const saved=await page.evaluate(k=>localStorage[k]||null,G.key);
  assert.equal(saved,legacy??null)
 }
 return {store,calls,origin,open,enter,clean,get me(){return me},get now(){return now},get first(){return firstKey},
  fail(op){fail=op},drop(op){drop=op}}
}
module.exports={attach,root,hash,html};
