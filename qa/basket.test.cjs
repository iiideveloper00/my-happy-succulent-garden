'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../src/model.js'),{marketHarness}=require('./market-memory.cjs');
const now=1800000000000;
const seed=()=>{
 const s=G.openGarden(now);s.roomOnly=true;assert(G.move(s,1,0,now));return s
};
const pack=(args={})=>({item:'plant',index:0,kind:69,layout:'table',qty:6,to:0,page:0,price:150,...args});
const ready=(ids,seats,layout='table',price=0,to=0)=>({item:'ready',index:0,qty:ids.length,to,page:0,layout,price,ids:ids.join(','),seats:seats.join(',')});
test('The counter uses the same unit price for any number of plants, including the four-pot preset, and leaves every origin unique',()=>{
 for(const i of [0,2,3,4,5]){
  const a=seed(),unit=G.lot(69,i);a.cash=unit.price*6;
  assert.equal(G.counter(a,pack({index:i})).cap,6);
  assert(G.orderBatch(a,pack({index:i,price:a.cash}),now));
  assert.equal(a.cash,0);assert(G.valid(a));assert.equal(new Set(a.plants.map(G.accession)).size,7);
  for(const p of a.plants.slice(1)){
   assert.equal(p.sp,69);assert.equal(G.grade(p),unit.tier);assert.equal(G.ageDays(p,now),unit.years*365);
   assert.equal(p.arrivalAt,now+180000)
  }
 }
 assert.equal(G.lot(69,1).price,G.lot(69,0).price*4);
 const s=seed();assert(!G.orderBatch(s,pack({index:1}),now));assert.equal(s.cash,150)
});
test('150 coins buys six plants on the table or five with a new shelf, with one opening fee and no second charge on that shelf',()=>{
 const s=seed(),x=pack({qty:5,price:145,layout:'rack',to:1});
 assert.equal(G.counter(s,x).cap,5);assert.equal(G.counter(s,pack()).cap,6);
 assert(G.orderBatch(s,x,now));assert.equal(s.cash,5);assert.equal(s.shelves.length,1);
 assert.deepEqual(s.plants.slice(1).map(p=>p.slot),[1,19,37,55,73]);assert.deepEqual(s.ledger.map(q=>q.amount),[-125,-20]);
 s.cash+=25;assert(G.orderBatch(s,{...x,qty:1,price:25},now));assert.equal(s.cash,5);
 assert.equal(G.by(s,7).slot,91);assert.equal(s.shelves.length,1);assert(G.valid(s))
});
test('No money is needed to place a hand-picked batch using free positions, with no swaps or overwritten decorations',()=>{
 const s=seed();s.land[2].decor='tree';
 assert(G.orderBatch(s,pack({layout:'house'}),now));assert.equal(s.cash,0);
 const q=ready([4,2,6],[16,7,13]);
 for(const bad of [{ids:'4,4,4'},{ids:'4,2,1'},{seats:'16,0,13'},{seats:'16,2,13'},{seats:'16,16,13'},{seats:'16,8,18'},{seats:'3-8'},{page:1},{price:1}]){
  const old=structuredClone(s);assert(!G.orderBatch(s,{...q,...bad},now));assert.deepEqual(s,old)
 }
 for(const field of [{offer:{}},{park:[1,9]},{exam:{isolate:true}},{dipAt:now}]){
  const copy=structuredClone(s);Object.assign(G.by(copy,2),field);assert(!G.orderBatch(copy,q,now))
 }
 s.invite={id:6};assert(!G.orderBatch(s,q,now));delete s.invite;
 assert(G.orderBatch(s,q,now));assert.equal(s.cash,0);assert.deepEqual([4,2,6].map(i=>G.by(s,i).slot),[16,7,13]);
 assert(!G.orderBatch(s,q,now));assert(G.valid(s))
});
test('Reserved nursery and auction capacity, rack limits, selected gardens and already occupied positions constrain MAX',()=>{
 const s=seed();s.bidHolds=1;s.cash=99999;
 assert.equal(G.counter(s,pack()).cap,48);
 assert(!G.orderBatch(s,pack({qty:49,price:49*25}),now));
 delete s.bidHolds;
 assert(G.trade(s,'expand',0,now));assert.equal(s.page,1);
 const more=pack({layout:'rack',page:1,qty:52,price:52*25+20});
 assert(G.orderBatch(s,more,now));assert.equal(G.zone(s,0).length,50);
 assert.equal(s.plants.filter(p=>G.canArrange(s,p)).length,2);
 assert(!G.orderBatch(s,more,now));assert.equal(s.plants.length,53);
 assert.equal(G.counter(s,{...more,layout:'house'}).cap,47);assert(G.valid(s))
});
test('MAX respects material pack sizes and inventory caps. Empty pots, soil, and repotting kits are distinct items.',()=>{
 const s=seed(),buy={page:0,item:'supply',index:1,qty:3,price:120};
 assert.equal(G.counter(s,buy).cap,3);assert(G.orderBatch(s,buy));assert.equal(s.goods[1],30);
 assert.equal(s.cash,30);assert(G.orderBatch(s,{...buy,item:'pot',qty:1,price:30}));assert.equal(s.stock[1],1);assert.equal(s.cash,0);
 s.cash=150;s.goods[1]=9988;
 assert.equal(G.counter(s,buy).cap,1);assert(!G.orderBatch(s,buy));
 assert(G.orderBatch(s,{...buy,qty:1,price:40}));
 const kit={page:0,item:'kit',index:0,qty:1,price:16};
 assert.equal(G.counter(s,kit).cap,1);assert(G.orderBatch(s,kit));assert.equal(s.goods[1],9999);
 assert.deepEqual(s.goods.slice(0,3),[1,9999,1]);assert(!G.orderBatch(s,kit));assert(G.valid(s))
});
test('Room API checks all quantities, positions, and costs, then recovers a committed checkout without a second debit',async()=>{
 const m=marketHarness(),a=m.player(11);
 await a.send('join');const first=a.data.me.plants[0];
 await a.send('move',{id:first.id,to:0});
 const receipt='12341234'.repeat(4),order=pack({seats:'1,2,3,4,5,6',receipt,rev:a.data.me.rev});
 for(const change of [{price:0},{qty:-1},{qty:6.1},{qty:'6'},{qty:0},{qty:9999999},{cash:150},{seats:'1,1,2,3,4,5'},{seats:'0,2,3,4,5,6'},{seats:undefined},{page:2},{layout:'field'}])await a.send('orderBatch',{...order,...change},409);
 const paid=await a.send('orderBatch',order);assert.equal(paid.me.cash,0);assert.equal(paid.me.plants.length,7);
 const view=q=>q.me.plants.map(p=>[G.accession(p),p.slot]);
 assert.deepEqual(view(await a.send('orderBatch',order)),view(paid));
 await a.send('orderBatch',{...order,kind:1},409);
 const back=await a.send('join',{checkReceipt:receipt});
 assert(back.confirmed);assert.deepEqual(view(back),view(paid));assert.equal(back.me.cash,0);assert.equal(back.me.ledger.length,1)
});
