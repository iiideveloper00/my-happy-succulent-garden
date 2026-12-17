const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model'),{returningHarness:marketHarness}=require('./market-memory.cjs');
test('Listed plant identity, proceeds, duplicate purchase, stale balance and a two-way swap across three isolated players',async()=>{
 const m=marketHarness(),a=m.player(1),b=m.player(2),c=m.player(3);
 const {room}=await a.send('join');await b.send('join',{room});await c.send('join',{room});
 const specimen=a.data.me.plants[0];
 assert.equal(a.data.me.cash,150);await a.send('list',{id:1,price:50});
 const token=a.data.offers[0].offer.token;
 await a.send('act',{id:1,action:'water'},409);
 await b.send('join');await c.send('join');
 const results=await Promise.allSettled([b.send('take',{token}),c.send('take',{token})]);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 const winner=results[0].status==='fulfilled'?b:c,other=winner===b?c:b;
 assert.equal(winner.data.me.plants.at(-1).look,specimen.look);
 assert.equal(winner.data.me.cash,100);assert(m.stats.collisions);
  const raceFailure=results.find(x=>x.status==='rejected').reason;
  assert.equal(raceFailure.actual,409);assert.equal(winner.data.me.ledger[0].amount,-50);
 await other.send('take',{token},409);await winner.send('take',{token},409);
 await a.send('kit',{},409);await a.send('join');assert.equal(a.data.me.cash,200);
 assert.equal(a.data.me.ledger[0].amount,50);assert.equal(a.data.me.plants.length,4);assert.equal(a.data.me.history.length,1);
 const want=a.data.me.plants[0],give=other.data.me.plants[2];
 await a.send('list',{id:want.id,price:0,kind:2,tier:0});
 const swap=a.data.offers[0].offer.token;
 await other.send('take',{token:swap,id:1},409);
 await other.send('take',{token:swap,id:give.id});
 await a.send('join');assert.equal(a.data.me.plants.at(-1).look,give.look);
 assert.equal(other.data.me.plants.at(-1).look,want.look);assert.equal(other.data.me.cash,150);
 assert.equal(a.data.me.cash+winner.data.me.cash+other.data.me.cash,450);
 assert.equal(new Set([a,winner,other].flatMap(x=>x.data.me.plants.map(q=>q.look))).size,15);
 assert.deepEqual(Object.keys(winner.data.offers),[])
});
test('Appropriate room-only clock, kit, double-order protection, cancellation and no tutorial bypass',async()=>{
 const m=marketHarness(),a=m.player(1),b=m.player(2);
 const {room}=await a.send('join');await b.send('join',{room});
 const before=a.data.me.rev;await a.send('kit');
 await a.send('kit',{rev:before},409);
 await a.send('act',{id:2,action:'clock'},409);await a.send('join');
 assert.deepEqual(a.data.me.goods,[9,9,9,0]);assert.equal(a.data.me.cash,134);
 await a.send('act',{id:2,action:'guard'},409);await a.send('act',{id:2,action:'kit:bird:buy'});await a.send('act',{id:2,action:'water'});const due=a.data.me.plants[1].due;
 await a.send('list',{id:2,price:50},409);m.advance(due-a.data.now);
 await a.send('join');assert.equal(a.data.me.plants[1].cycles,1);
 await a.send('list',{id:2,price:200});const token=a.data.offers[0].offer.token;
 await b.send('take',{token},409);await a.send('cancel',{id:2,token});await b.send('take',{token},409);
 assert.equal(b.data.me.cash,150);assert.equal(a.data.me.cash,116);assert(G.valid(a.data.me))
});
test('New room stock has a real 3 minute arrival window, a clean plant and an affected plant cannot be confused. Treatment survives a second client refresh.',async()=>{
 const t=1800000000000,chosen={};
 for(let id=0;id<300;id++){
  const s=Object.assign(G.initial(),{epoch:t});
  G.purchase(s,1,0,-1,t);
  const p=s.plants.at(-1);p.look=id;G.sync(s,p.arrivalAt);
  chosen[p.exam?.kind||'clean']=id
 }
 assert(Number.isInteger(chosen.clean)&&Number.isInteger(chosen.soilBug));
 const m=marketHarness({random:[1,2,3,4,5,chosen.soilBug,chosen.clean,1,2,3,4,5]}),a=m.player(5),b=m.player(6);
 const {room}=await a.send('join');
 for(let j=0;j<2;j++)await a.send('purchase',{kind:1,index:0});
 await b.send('join',{room});
 const pot=()=>a.data.me.plants[5];
 assert.equal(pot().arrivalAt-a.data.now,180000);
 await a.send('list',{id:6,price:25},409);
 m.advance(179999);await a.send('list',{id:7,price:25},409);
 m.advance(1);await a.send('list',{id:7,price:25});
 assert.equal(pot().exam.kind,'soilBug');
 await a.send('list',{id:6,price:25},409);
 await b.send('join');assert.equal(b.data.offers.length,1);assert.equal(b.data.offers[0].look,chosen.clean);
 const act=(op,code=200)=>a.send('act',{id:6,action:'clinic:'+op},code);
 await act('see:0');await act('hold');await act('replace',409);
 await act('see:3');await act('replace');await act('replace',409);
 await act('later',409);await act('close',409);await act('see:1',409);
 assert.deepEqual(a.data.me.goods,[7,7,7,0]);
 m.advance(720000);await act('see:3');await act('close');
 assert(!pot().exam);assert.equal(pot().lastExam.kind,'soilBug');
 await a.send('list',{id:6,price:25});await b.send('join');assert.equal(b.data.offers.length,2);
 await b.send('take',{token:b.data.offers.find(x=>x.look===chosen.soilBug).offer.token});
 assert.equal(b.data.me.plants.at(-1).lastExam.kind,'soilBug');assert(G.valid(b.data.me))
})