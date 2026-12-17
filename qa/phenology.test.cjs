const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const minute=60000,day=8640000,now=Date.now();
function specimen(i,size=4){
 const s=G.initial();s.epoch=now;
 // The flowering trial is indoors. An outdoor control has separate visit-day coverage.
 for(const starter of s.plants)starter.site=2;
 const p=G.birth(s,G.flora[i].kind,-1,0,'測試苗',size);
 Object.assign(p,{sp:i,pot:2,site:2,guard:true});
 return {s,p}
}
const ok=s=>assert(G.valid(structuredClone(s)));
function grow(s,p,t){
 assert(G.timed(s,p,G.profile(p).shape==='stones'?'molt':'water',t));
 const end=p.due;assert(end>t);G.sync(s,end);ok(s);
 return end
}
test('Every flowering species: formal 10×, timed open, delayed return, recorded once and separate from practice',()=>{
 for(const i of Object.keys(G.flowers).map(Number)){
  const {s,p}=specimen(i);
  const t=grow(s,p,grow(s,p,now));assert.equal(p.bloom,'bud',G.flora[i].name);
  assert(G.timed(s,p,'keepFlower',t));assert(!G.timed(s,p,'openDemo',t));
  assert(!G.timed(s,p,'keepFlower',t));assert.equal(p.flowerAt-t,120*minute);
  G.sync(s,p.flowerAt-1);assert.equal(p.bloom,'rising');assert(!s.flowers);
  const other=structuredClone(s);
  G.sync(s,p.flowerAt);assert.equal(p.bloom,'open');assert.equal(s.flowers.length,1);
  const end=p.fadeAt;
  G.sync(s,end-1);assert.equal(p.bloom,'open');assert.equal(s.flowers[0].rounds,1);
  G.sync(s,end);G.sync(s,end+day);G.sync(other,end+day);
  assert.equal(p.bloom,'faded');assert.deepEqual(s,other);
  assert(G.timed(s,p,'flowerDone',end+day));assert(!G.timed(s,p,'flowerDone',end+day));ok(s);
  if(i===69)assert.equal(p.bloom,'spent');else assert(!p.bloom);
 }
});
test('Only prolific echeveria can use a bract. No second claim when a tray or a cut is active.',()=>{
 for(const i of Object.keys(G.flowers).map(Number)){
  const {s,p}=specimen(i,6);p.bloom='bud';
  assert.equal(G.timed(s,p,'water',now),i!==61);const waterDue=p.due;
  assert.equal(G.timed(s,p,'bract',now),i===73);
  if(i===73){
   assert.equal(p.waterDue,waterDue);
   assert(!G.timed(s,p,'bract',now));assert.equal(p.trayIds[0],90000000);
   G.sync(s,p.due);assert(G.timed(s,p,'tray',now+day));G.sync(s,now+3*day);
   if(p.phase==='bud')assert(G.timed(s,p,'pot',now+4*day));
   assert(!G.timed(s,p,'bract',now+4*day))
  }
  ok(s)
 }
});
test('Topping a budding E. secunda does not create a floating inflorescence or a phantom second generation',()=>{
 const {s,p}=specimen(0,6);p.bloom='bud';
 assert(G.timed(s,p,'keepFlower',now));assert(G.timed(s,p,'snip:50',now+2));
 G.sync(s,now+day);assert(!p.bloom&&!p.flowerAt&&!s.flowers);
 ok(s)
});
test('Kalanchoe rosette senescence: in-place and division exclude each other, empty pot returned once',()=>{
 for(const reuse of [false,true]){
  const {s,p}=specimen(69,7);p.bloom='open';p.style=2;p.cycles=3;
  const number=s.plants.length;
  assert(G.timed(s,p,'flowerDone',now));assert.equal(G.quote(p),0);assert(!G.timed(s,p,'feed',now));assert(!G.timed(s,p,'water',now));
  if(reuse){
   s.goods.fill(0);assert(!G.timed(s,p,'savePup',now));
   assert(G.timed(s,p,'reusePup',now));assert(!G.timed(s,p,'savePup',now));assert.equal(s.plants.length,number);assert.equal(p.style,2);
   assert(!G.retire(s,p));assert.equal(p.size,1)
  }else{
   assert(G.timed(s,p,'savePup',now));assert(!G.timed(s,p,'reusePup',now));assert.equal(s.goods[0],7);assert.equal(s.plants.length,number+1);
   assert(G.timed(s,p,'lock',now));assert(!G.retire(s,p));assert(G.timed(s,p,'lock',now));
   assert(G.retire(s,p));assert(!G.retire(s,p));assert.equal(s.goods[0],8);assert.equal(s.stock[2],1);assert.equal(s.plants.length,number)
  }
  ok(s)
 }
});
test('Paddle leaf scars follow stable opposite leaf IDs, including during fractional growth',()=>{
 const {p}=specimen(69,6);p.burnt=[16];G.growLeaves(p);assert(G.rankLeaves(p).find(a=>a.id===16).burn);
 assert(G.rankLeaves(p,0,.8).every(({id})=>Number.isInteger(id)));G.growLeaves(p);assert.equal(p.scar,0);
});
test('Etiolation alone cannot qualify for healthy prize',()=>{
 const {s,p}=specimen(1,7);p.site=4;let t=grow(s,p,now);
 assert(!G.giant(p));p.site=2;t=grow(s,p,t);assert(!G.giant(p));t=grow(s,p,t);grow(s,p,t);assert(G.giant(p));assert(p.oldStretch)
});
test('Ordinary formal offset propagation can fail as well as succeed and uses material only once',()=>{
 const orig=crypto.getRandomValues,events=new Set();
 try{
  for(let k=0;k<100;k++){
   const {s,p}=specimen(2);crypto.getRandomValues=a=>a.fill(k);
   assert(G.timed(s,p,'offset',now));assert.equal(p.seed,k);const t=p.due;
   assert(!G.timed(s,p,'pot',t-1));G.sync(s,t);
   const state=structuredClone(s);assert(G.timed(s,p,'pot',t));events.add(p.offspring.length);
   assert(!G.timed(s,p,'pot',t));assert.equal(s.goods[0],7);ok(s);
   const q=G.by(state,p.id);assert(G.timed(state,q,'pot',t));assert.equal(q.offspring.length,p.offspring.length)
  }
 }finally{crypto.getRandomValues=orig}
 assert.equal(events.size,2)
})
