'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model.js'),{returningHarness}=require('./market-memory.cjs');
const T=1800000000000,clone=a=>JSON.parse(JSON.stringify(a));
const fixture=()=>Object.assign(G.initial(T),{epoch:T,roomOnly:true,breeding:true});
const offer=(s,p,t=T,k='main.')=>{
 const row=G.sunChoices(s,p,t).find(o=>o.key.startsWith(k));
 assert(row,'no option for '+k+' '+p.phase);
 return {id:p.id,key:row.key,due:row.at,price:G.sunStock(s)?0:G.sunPrice}
};
test('Sun drops can be bought only with a confirmed quantity and total. Stored stock and the room clock survive rejoin',async()=>{
 const m=returningHarness(),a=m.player(7);await a.send('join');
 const initial=a.data.me,cap=G.sunMax(initial),receipt='b6bdf8aa'.repeat(4);
 for(const extra of [{qty:-1},{qty:0,price:0},{qty:'1'},{qty:1.5},{price:0},{price:4},{qty:cap+1,price:5*(cap+1)},{qty:100,price:500},{id:2},{sunDrops:3}])await a.send('buySun',{qty:1,price:5,...extra},409);
 const q={qty:cap,price:cap*5,receipt,rev:initial.rev};
 const paid=await a.send('buySun',q);
 assert.equal(paid.me.cash,initial.cash%5);assert.equal(G.sunStock(paid.me),cap);
 const duplicate=await a.send('buySun',q);assert.equal(duplicate.me.rev,paid.me.rev);assert.equal(duplicate.me.cash,paid.me.cash);assert.equal(G.sunStock(duplicate.me),cap);
 const back=await a.send('join',{checkReceipt:receipt});assert(back.confirmed);
 assert.equal(back.me.ledger.length,1);assert.equal(G.sunStock(back.me),cap);assert.equal(back.me.epoch,initial.epoch);
 await a.send('buySun',{qty:1,price:5},409);
 for(const n of [100,-1,1.2,'1'])assert(!G.valid({...clone(initial),sunDrops:n}));
 assert(!G.stockSun({...initial,sunDrops:99},1,5));assert(!G.stockSun({...initial,practice:true},1,5));
});
test('A due-specific purchase settles only this batch, including a nonviable leaf, without skipping the tray decision or issuing free children',async()=>{
 const m=returningHarness({random:Array(80).fill(6)}),a=m.player(1);
 await a.send('join');
 await a.send('act',{action:'water',id:1});const water=G.by(a.data.me,1).due;
 await a.send('act',{action:'pluck:0,1,2,3,4,5',id:2});
 const mother=()=>G.by(a.data.me,2),now=a.data.now,cash=a.data.me.cash,ids=mother().trayIds;
 const quote=offer(a.data.me,mother()),receipt='6a5c'.repeat(8);
 for(const o of [{price:0},{due:quote.due-1},{id:9},{key:'flower'},{key:'base'},{id:1},{qty:2},{time:now+1000},{advance:1}])await a.send('useSun',{...quote,...o},409);
 const original=a.data.me.rev;
 await a.send('useSun',{...quote,receipt});assert.equal(mother().phase,'tray');assert(!mother().due);
 assert.equal(a.data.me.cash,cash-5);assert.deepEqual(mother().trayIds,ids);
 const used=a.data.me.rev;await a.send('useSun',{...quote,receipt,rev:original});assert.equal(a.data.me.rev,used);assert.equal(a.data.me.cash,cash-5);
 await a.send('useSun',quote,409);
 const back=await a.send('join',{checkReceipt:receipt});assert(back.confirmed);assert.equal(back.me.cash,cash-5);
 assert.equal(G.sunChoices(a.data.me,mother(),T).length,0);
 await a.send('act',{action:'tray',id:2});
 await a.send('buySun',{qty:2,price:10});
 const root=offer(a.data.me,mother());assert.equal(root.price,0);
 await a.send('useSun',{...root,price:5},409);
 await a.send('useSun',root);assert.equal(mother().phase,'rooted');assert.equal(G.sunStock(a.data.me),1);
 const sprout=offer(a.data.me,mother());assert.equal(sprout.due,T+1080000);
 await a.send('useSun',root,409);await a.send('useSun',sprout);
 assert.deepEqual(mother().slip.rootOnly,[4]);assert.deepEqual(mother().trayIds,[2,5]);
 assert.equal(a.data.me.cash,cash-15);assert.equal(G.sunStock(a.data.me),0);assert.equal(a.data.me.plants.length,5);
 assert.equal(mother().phase,'bud');assert.equal(a.data.now,now);assert.equal(G.by(a.data.me,1).due,water);
 await a.send('act',{action:'pot',id:2});assert.equal(a.data.me.plants.length,7)
});
test('An expired confirmation, flooded tray, dipping pot or other unsupported wait cannot consume money or stock',async()=>{
 const m=returningHarness(),a=m.player(2);await a.send('join');await a.send('buySun',{qty:1,price:5});
 await a.send('act',{action:'water',id:1});
 const state=a.data.me,p=G.by(state,1),q=offer(state,p);
 for(const mod of [{offer:{}},{wet:2,floodDue:T+100},{dipAt:T},{rot:1},{exam:{}},{peck:1},{soaked:T}]){
  const s=clone(state);Object.assign(G.by(s,1),mod);
  const before=JSON.stringify(s);assert(!G.useSun(s,q,T));assert.equal(JSON.stringify(s),before)
 }
 m.advance(q.due-T);await a.send('useSun',q,409);await a.send('join');
 assert.equal(G.sunStock(a.data.me),1);assert.equal(a.data.me.cash,state.cash);
 assert.equal(G.by(a.data.me,1).cycles,p.cycles+1)
});
test('Parallel crown and mother plates, growth, and loose leaves resolve at present time. No age, market, or invitation shortcuts',ctx=>{
 ctx.mock.method(crypto,'getRandomValues',a=>a.fill(6));
 let s=fixture(),p=s.plants[0];
 assert(G.timed(s,p,'water',T));
 const age=G.ageDays(p,T),cycles=p.cycles;assert(G.useSun(s,offer(s,p),T));
 assert.equal(p.cycles,cycles+1);assert.equal(G.ageDays(p,T),age);assert(!p.due);
 s=fixture();p=s.plants[0];p.guard=true;
 assert(G.timed(s,p,'snip:50',T));const crown=p.due;
 assert(G.timed(s,p,'base:0,1,2,3,4,5',T+1));assert(G.useSun(s,offer(s,p,T+1),T+1));
 assert.equal(p.stalk.due,crown);assert.equal(p.phase,'tray');assert(G.valid(clone(s)));
 s=fixture();p=s.plants[0];Object.assign(p,{sp:0,look:15938,size:5,pot:1,flush:4});
 assert(G.timed(s,p,'snip:85',T));assert(G.timed(s,p,'topLeaf:8,11',T));
 const loose=offer(s,p,T,'leaf.');assert(G.useSun(s,loose,T));assert.equal(p.phase,'dry');assert.equal(p.due,T+360000);assert.equal(G.looseItem(p,Number(loose.key.split('.')[1])).step,'ready');assert(G.valid(s));
 assert(!G.sunChoices({...s,invite:{id:p.id}},p,T).length);assert(!G.sunChoices({...s,practice:true},p,T).length)
});
