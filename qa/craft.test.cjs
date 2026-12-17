'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../src/model.js'),{marketHarness}=require('./market-memory.cjs');
const T=1800000000000;
function home(n=4){
 const s=G.openGarden(T);s.roomOnly=true;assert(G.move(s,1,0,T));
 for(let i=1;i<n;i++)G.birth(s,i%3,i);
 assert(G.valid(s));return s
}
function form(ids,over={}){
 return {tone:1,moss:'0123401234012340',rows:G.dishAuto(ids),...over}
}
function offer(s,ids,index=0,edit=false,over={}){
 const proposal=form(ids,over),q=G.dishQuote(s,index,proposal,edit);
 assert(q,'expected a valid proposal');
 return {page:s.page,index,tone:proposal.tone,moss:proposal.moss,layout:proposal.rows.map(r=>r.join(',')).join('|'),
  price:q.cost,step:edit?'edit':'new',back:q.back.join(',')}
}
function reject(s,op,x){
 const before=structuredClone(s);assert.equal(op(s,x,T),false);
 assert.deepEqual(s,before);assert(G.valid(s))
}
test('A single pot needs no new shelf on the home table. A group opens at most one, keeps the actual plants, never waters them and splits without a refund or a second fee',()=>{
 for(let n=1;n<=5;n++){
  const s=home(5),ids=s.plants.slice(0,n).map(p=>p.id);
  const track=()=>s.plants.map(q=>[G.accession(q),q.since,q.wet,q.cycles,q.gene?.gen,q.parent]);
  const before=track(),x=offer(s,ids);
  assert.equal(x.price,n===1?0:20);
  s.cash=x.price;
  assert(G.plantDish(s,x,T));assert.equal(s.cash,0);assert(G.valid(s));
  assert.deepEqual(G.zone(s,0).map(p=>p.id),ids);assert.deepEqual(track(),before);
  reject(s,G.plantDish,x);reject(s,G.plantDish,offer(s,ids,0,true));
  assert(G.splitDish(s,{page:0,index:0}));assert.equal(s.cash,0);
  assert.deepEqual(G.zone(s,0).map(p=>p.id),ids);assert.deepEqual(track(),before);
  assert(G.plantDish(s,offer(s,ids),T));assert.equal(s.cash,0);assert(G.valid(s))
 }
});
test('A locked, parked, sick, listed or isolated plant cannot be silently displaced. Editing must specify exactly which members return to the nursery',()=>{
 const s=home(5);
 assert(!G.dishQuote(s,0,form([2,3])));
 assert(G.plantDish(s,offer(s,[1,2,3]),T));
 assert(!G.dishQuote(s,4,form([1,5])));
 const x=offer(s,[3,4],0,true);
 assert.equal(x.back,'1,2');
 for(const back of ['','2','2,1','1,2,5'])reject(s,G.plantDish,{...x,back});
 for(const patch of [{dipAt:T},{offer:15},{rot:1},{exam:{isolate:true}},{phase:'leaf'},{park:[0,1]},{floodDue:T+10000}]){
  const other=structuredClone(s);Object.assign(G.by(other,1),patch);
  assert(!G.plantDish(other,x,T))
 }
 assert(G.plantDish(s,x,T));assert(G.valid(s));
 assert.deepEqual([1,2,3,4,5].map(id=>G.by(s,id).slot),[-1,-1,0,18,4]);
 assert.equal(G.by(s,3).log.filter(s=>s.startsWith('加入第')).length,1);
 assert.deepEqual(s.land[0].dish,form([3,4]))
});
test('Overlaps, out of range positions, unknown plant IDs and unquoted prices leave every object and ledger entry untouched',()=>{
 const s=home(6),x=offer(s,[1,2]);
 for(const bad of [
  {tone:-1},{tone:3},{tone:'0'},{moss:'5'.repeat(16)},{moss:[]},{moss:'0'.repeat(17)},
  {layout:'1,0,0,0|1,0,62,0'},{layout:'1,0,0,0|2,0,51,0'},{layout:'1,0,66,0'},
  {layout:'1,0,-61,12'},{layout:'1,,0,2'},{layout:'1,1.2,5,1'},{layout:'1,0,0,01'},
  {layout:'1,0,0,-1'},{layout:'999,0,0,0'},{layout:{}},{layout:''},{layout:'1'.repeat(160)},
  {price:0},{price:19},{price:21},{price:'20'},{step:'edit'},{page:1},{index:3},{index:-1}
 ])reject(s,G.plantDish,{...x,...bad});
 s.cash=19;reject(s,G.plantDish,x);assert.equal(s.shelves.length,0);
 s.cash=20;assert(G.plantDish(s,x,T));assert.equal(s.cash,0)
});
test('A grouped rack survives a garden switch and an individual move or sale. Adding an unrelated member restores a regular rack without evicting anyone',()=>{
 const s=home(4);s.cash=900;
 assert(G.plantDish(s,offer(s,[1,2,3]),T));
 assert(G.trade(s,'expand',0,T));assert.equal(s.page,1);
 assert(!G.syncDishes(s));assert(G.valid(s));assert.deepEqual(s.fields[0].land[0].dish,form([1,2,3]));
 assert(!G.dishQuote(s,0,form([1,2])));G.visit(s,0);assert(!G.syncDishes(s));
 assert(G.move(s,2,7,T));assert(G.syncDishes(s));assert(G.valid(s));
 assert.deepEqual(s.land[0].dish.rows.map(r=>r[0]),[1,3]);
 s.plants=s.plants.filter(p=>p.id!==1);assert(G.syncDishes(s));
 assert.deepEqual(s.land[0].dish.rows.map(r=>r[0]),[3]);
 assert(G.move(s,4,0,T));assert(G.syncDishes(s));assert(!s.land[0].dish);
 assert.deepEqual(G.zone(s,0).map(p=>p.id),[4,3]);assert(G.valid(s))
});
test('Picket previews are unpaid. The animal guard costs its existing price once, follows the same plant and re-installs for free',()=>{
 const s=home(2),x={page:0,id:1,step:'build',rail:5,price:G.safetyKit.pets.cost};
 for(const bad of [{page:1},{id:500},{price:0},{step:'remove'},{rail:-1},{rail:12},{rail:'4'},{rail:4.25}])reject(s,G.setFence,{...x,...bad});
 s.cash=0;reject(s,G.setFence,x);s.cash=24;
 assert(G.setFence(s,x));assert.equal(s.cash,0);assert(G.valid(s));reject(s,G.setFence,x);
 const q=G.by(s,1);assert(q.fence);assert(G.paidFor(q,'pets'));assert.equal(q.rail,5);
 assert(G.setFence(s,{...x,step:'remove',price:0}));assert(!q.fence);
 assert(G.move(s,1,2,T));assert(G.setFence(s,{...x,rail:10,price:0}));
 assert(q.fence);assert.equal(q.rail,10);assert.equal(s.cash,0);assert.equal(s.ledger.length,1);assert(G.valid(s))
});
test('Room receipts guard both purchases against a retried write and a stale view',async()=>{
 const a=marketHarness().player(37);
 await a.send('join');await a.send('move',{id:1,to:0});
 await a.send('orderBatch',{item:'plant',kind:69,index:0,qty:2,to:1,seats:'1,2',layout:'table',page:0,price:50});
 const x={...offer(a.data.me,[1,2,3]),receipt:'12584aec'.repeat(4),rev:a.data.me.rev};
 for(const bad of [{price:0},{layout:'1,0,0,0|2,0,40,0'},{back:'1'},{moss:'forged'},{page:1},{cash:1000}])await a.send('plantDish',{...x,...bad},409);
 const state=q=>[q.me.cash,q.me.ledger.length,q.me.land[0].dish,q.me.plants.map(p=>[p.slot,p.origin,!!p.fence])];
 const save=await a.send('plantDish',x);assert.equal(save.me.cash,80);
 assert.deepEqual(state(await a.send('plantDish',x)),state(save));
 await a.send('plantDish',{...x,tone:2},409);
 const rail={page:0,id:2,step:'build',rail:2,price:24,receipt:'acbd1234'.repeat(4),rev:a.data.me.rev};
 await a.send('setFence',{...rail,price:0},409);
 const paid=await a.send('setFence',rail);assert.equal(paid.me.cash,56);
 assert.deepEqual(state(await a.send('setFence',rail)),state(paid));
 const reload=await a.send('join',{checkReceipt:rail.receipt});
 assert(reload.confirmed);assert.deepEqual(state(reload),state(paid));
 await a.send('splitDish',{page:0,index:0});assert(!a.data.me.land[0].dish);assert(G.valid(a.data.me))
});

test('Buying one grouped plant transfers only that plant, never its neighbours, garden, moss sleeve or a second credit',async()=>{
 const m=marketHarness({existingFive:true}),seller=m.player(41),buyer=m.player(42);
 const {room}=await seller.send('join');await buyer.send('join',{room});
 const s=seller.data.me,ids=[1,2,3],area=s.plants[0].slot%G.N,origin=s.plants[0].origin;
 const x=offer(s,ids,area);
 await seller.send('plantDish',x);
 const cash=seller.data.me.cash,others=seller.data.me.plants.slice(1).map(q=>q.origin);
 await seller.send('list',{id:1,price:50});
 await seller.send('splitDish',{page:0,index:area},409);
 const token=seller.data.offers[0].offer.token;
 await buyer.send('join');await buyer.send('take',{token});
 await seller.send('join');
 const kept=seller.data.me;
 assert.deepEqual(kept.land[area].dish.rows.map(r=>r[0]),[2,3]);assert.equal(kept.land[area].dish.moss,x.moss);
 assert.equal(kept.cash,cash+50);assert.deepEqual(kept.plants.map(q=>q.origin),others);
 assert.equal(buyer.data.me.plants.filter(q=>q.origin===origin).length,1);assert.equal(buyer.data.me.cash,100);
 assert(!buyer.data.me.land.some(c=>c.dish));await buyer.send('take',{token},409);
 await seller.send('join');assert.equal(seller.data.me.cash,cash+50)
});
