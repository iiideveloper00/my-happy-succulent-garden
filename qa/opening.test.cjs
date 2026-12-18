const test=require('node:test'),assert=require('node:assert/strict');
const {marketHarness,returningHarness}=require('./market-memory.cjs'),G=require('../src/model.js');
const T=1800000000000,room='PUBLIC';
function empty(s){
 assert(G.valid(structuredClone(s)));
 assert.equal(s.plants.length,1);assert.equal(s.land.length,18);
 assert(s.land.every(x=>x.base===0&&!x.decor&&!x.plan));
 assert.deepEqual(s.goods,[0,0,0,0]);assert.deepEqual(s.stock,[0,0,0,0]);assert.deepEqual(s.shelves,[]);
 assert.equal(s.cash,150);assert.equal(s.fields.length,0);
 const p=G.firstSeedling(s);
 assert.equal(p,s.plants[0]);assert.equal(p.slot,-1);assert.equal(p.size,1);assert.equal(p.heads,1);
 assert.equal(p.juvenile,true);assert.equal(p.cycles,0);assert.equal(p.since,T);assert.equal(G.species(p),s.firstSpecies);
 assert.equal(G.profile(p).locked||false,false);assert.equal(G.lot(G.species(p),0).price,25);assert(!G.listable(p))
}
test('An empty 18-place garden has a single unplaced seedling. All 40 starters can be placed, watered and grown',()=>{
 const neighbors=[];
 for(let i=0;i<40;i++){
  const s=G.openGarden(T,neighbors);
  empty(s);neighbors.push(s);
  const p=s.plants[0],garden=G.gardenDesign(s),seal=G.accession(p);
  assert.equal(G.move(s,1,-1,T),false);assert.equal(G.firstSeedling(s),p);
  assert(G.move(s,1,i%18,T));assert.equal(G.firstSeedling(s),null);assert.equal(p.inTray,undefined);
  assert(G.listable(p));assert.equal(s.cash,150);assert.equal(p.slot,i%18);
  assert(G.timed(s,p,'water',T));const end=p.due;assert(end>T);
  G.sync(s,end-1);assert.equal(p.size,1);
  G.sync(s,end);assert.equal(p.size,2);assert.equal(p.cycles,1);
  G.sync(s,end);assert.equal(p.size,2);assert.equal(p.cycles,1);
  const read=JSON.parse(JSON.stringify(s));
  assert(G.valid(read));assert.deepEqual(G.gardenDesign(read),garden);assert.equal(G.accession(read.plants[0]),seal)
 }
 assert.deepEqual(new Set(neighbors.map(s=>s.firstSpecies)),new Set(G.starterPool));
 assert.equal(new Set(neighbors.map(s=>G.gardenDesign(s).name)).size,40)
});
test('Joining from two tabs cannot reroll an unplaced seedling or reissue it after a move',async()=>{
 const m=marketHarness(),a=m.player(1),b=m.player(1);
 await Promise.all([a.send('join',{room}),b.send('join',{room})]);
 empty(a.data.me);assert.deepEqual(a.data.me,b.data.me);
 const seal=G.accession(a.data.me.plants[0]),rev=a.data.me.rev;
 await a.send('join',{firstSpecies:2},409);
 await a.send('join',{firstPot:1,gardenSeed:1},409);
 await b.send('list',{id:1,price:25},409);
 await a.send('move',{id:1,to:7});
 await b.send('move',{id:1,to:8,rev},409);
 await b.send('join');assert.deepEqual(a.data.me,b.data.me);
 assert.equal(a.data.me.firstPot,undefined);assert.equal(b.data.me.plants[0].slot,7);
 await b.send('list',{id:1,price:25},409);
 await b.send('shelve',{id:1});await a.send('join');
 assert.equal(G.firstSeedling(a.data.me),null);assert.equal(a.data.me.plants.length,1);
 assert.equal(G.accession(a.data.me.plants[0]),seal);assert.equal(a.data.me.cash,150)
});
test('A second plant bought with starting funds enables one sale. A returning seller does not receive a replacement',async()=>{
 const m=marketHarness(),a=m.player('seller'),b=m.player('buyer');
 const privateRoom=(await a.send('join')).room;await b.send('join',{room:privateRoom});
 empty(a.data.me);empty(b.data.me);
 assert.notEqual(G.gardenDesign(a.data.me).name,G.gardenDesign(b.data.me).name);
 assert.notEqual(a.data.me.firstSpecies,b.data.me.firstSpecies);
 const seed=G.accession(a.data.me.plants[0]),name=G.gardenDesign(a.data.me).name;
 await a.send('purchase',{kind:1,index:0,to:6});assert.equal(a.data.me.cash,125);
 await a.send('list',{id:1,price:35},409);
 await a.send('move',{id:1,to:7});await b.send('move',{id:1,to:3});
 await a.send('list',{id:1,price:35});
 const old=a.data.me.plants[0].offer.token;await a.send('cancel',{id:1,token:old});
 await b.send('take',{token:old},409);
 await a.send('list',{id:1,price:35});const token=a.data.me.plants[0].offer.token;
 await b.send('take',{token});await b.send('take',{token},409);
 await a.send('join');await b.send('join');
 assert.equal(a.data.me.cash,160);assert.equal(b.data.me.cash,115);
 assert.equal(a.data.me.plants.length,1);assert.equal(b.data.me.plants.length,2);
 assert.equal(a.data.me.plants[0].slot,6);assert.equal(G.firstSeedling(a.data.me),null);
 assert.equal(G.gardenDesign(a.data.me).name,name);
 const received=b.data.me.plants.find(p=>G.accession(p)===seed);
 assert(received);assert.equal(G.transfers(received),1);assert(!received.inTray);
 await a.send('list',{id:a.data.me.plants[0].id,price:35},409);
 m.advance(180001);await a.send('join');assert(!a.data.me.plants[0].arrivalAt);assert.equal(a.data.me.plants.length,1)
});
test('Old five-plant rooms keep their shape, assets and garden name after selling their original first plant',async()=>{
 const m=returningHarness(),a=m.player(1),b=m.player(2);
 const privateRoom=(await a.send('join')).room;await b.send('join',{room:privateRoom});
 const saved=a.data.me,design=G.gardenDesign(saved);
 assert.equal(saved.firstPot,undefined);assert.deepEqual(saved.plants.map(p=>p.slot),[7,6,8,12,14]);
 await a.send('list',{id:1,price:35});await b.send('take',{token:a.data.me.plants[0].offer.token});
 await a.send('join');assert.equal(a.data.me.plants.length,4);
 assert.deepEqual(G.gardenDesign(a.data.me),design);assert.deepEqual(a.data.me.land,saved.land);
 assert.deepEqual(a.data.me.goods,saved.goods);assert.deepEqual(a.data.me.stock,saved.stock)
});
test('A saved tray cannot refer to a plant already in the garden, missing or for sale',()=>{
 const s=G.openGarden(T);
 for(const [k,v] of [['slot',2],['inTray',false],['offer',{token:'bogus'}]]){
  const q=structuredClone(s);q.plants[0][k]=v;assert(!G.valid(q))
 }
 const q=structuredClone(s);delete q.firstPot;assert(!G.valid(q));
 s.plants=[];assert(!G.valid(s))
});