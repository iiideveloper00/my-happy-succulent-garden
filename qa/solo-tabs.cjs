'use strict';
// Isolated contexts only. The browser helper accepts only the same-origin
// static GET manifest. All writes are to a brand-new local IndexedDB.
const {launch,attach,site}=require('./solo-browser.cjs');
const assert=require('node:assert/strict');
const G=require('../src/model');
const send=(g,body)=>g.p.evaluate(async x=>{
 try{const result=await GardenDoor.post(x);return {ok:true,cash:result.me.cash,rev:result.me.rev}}
 catch(e){return {ok:false,reason:e?.safe?e.message:'unexpected'}}
},body);
async function check(browser,locks){
 const a=await attach(browser,320,568);
 const ctx=a.p.context();
 try{
  if(!locks)await ctx.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  const b=await attach(browser,320,568,ctx),both=[a,b];
  await Promise.all(both.map(g=>g.go('?welcome')));
  assert.equal(await b.p.evaluate(()=>!!navigator.locks),locks);
  const initial=await Promise.all(both.map(g=>send(g,{op:'join'})));
  assert(initial.some(r=>r.ok));
  let me=await a.state();assert.equal(me.cash,150);assert.equal(me.plants.length,1);
  assert((await send(a,{op:'move',id:1,to:7,rev:me.rev})).ok);
  me=await b.state();assert.equal(me.plants[0].slot,7);
  const claim={op:'claim',category:'check',index:0,day:G.civilDay(me.savedAt),rev:me.rev};
  const competing=async op=>{
   const results=await Promise.all(both.map((g,i)=>send(g,{...op,receipt:String(i).repeat(32)})));
   assert.equal(results.filter(x=>x.ok).length,1,JSON.stringify(results));
   assert(!results.some(x=>x.reason==='unexpected'));return results
  };
  const claimed=await competing(claim);
  me=await a.state();assert.equal(me.cash,155);
  assert(!(await send(b,{...claim,rev:me.rev})).ok);
  const checkout={op:'orderBatch',item:'plant',index:0,kind:0,page:0,qty:4,layout:'house',to:0,price:100,rev:me.rev};
  const buys=await Promise.all(both.map((g,i)=>send(g,{...checkout,receipt:(i?'d':'c').repeat(32)})));
  assert.equal(buys.filter(x=>x.ok).length,1,JSON.stringify(buys));
  assert(!buys.some(r=>r.reason==='unexpected'));
  const winner=buys[0].ok?'c':'d';
  const retry=await send(b,{...checkout,receipt:winner.repeat(32)});
  assert.equal(retry.cash,55);
  assert.equal(retry.rev,buys.find(r=>r.ok).rev);
  await a.p.close();await b.go('?welcome');
  const end=await b.state();
  assert.equal(end.cash,55);assert.equal(end.plants.length,5);
  assert.equal(new Set(end.plants.map(x=>x.origin)).size,5);
  for(const g of both){assert.deepEqual(g.calls,[]);assert.deepEqual(g.errors,[])}
  console.log(JSON.stringify({site,locks,claimOnce:claimed.some(x=>x.ok),batchOnce:true,retrySafe:true,cash:end.cash,pots:end.plants.length,api:0}))
 }finally{await ctx.close()}
}
(async()=>{const browser=await launch();try{await check(browser,true);await check(browser,false)}finally{await browser.close()}})()
 .catch(e=>{console.error(e);process.exitCode=1});
