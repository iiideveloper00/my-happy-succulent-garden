'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model.js');
const {marketHarness,returningHarness}=require('./market-memory.cjs'),bench=require('./water-fixture.cjs');
const same=seed=>marketHarness({model:{...G,openGarden:()=>structuredClone(seed)}});
const raw=s=>s.split('-').slice(2).join('');
const receipt='f42a8a32'.repeat(4);

test('Self-lift for all pot / media combinations uses the existing dose law and the server clock, no free second cycle',()=>{
 for(const pot of [0,1,2])for(const mix of [0,1,2])for(const shell of [0,1]){
  const s=bench(G,1,false),p=s.plants[0],t=s.epoch;
  Object.assign(p,{pot,mix,shell,size:pot?4:2});
  assert(G.timed(s,p,'irrigate:basin:auto',t));
  const due=p.liftAt;
  assert.equal(due-t,G.liftDelay(p));assert(due<t+G.dipLimit(p));assert(G.valid(s));
  const copy=structuredClone(s);copy.plants[0].liftAt++;assert(!G.valid(copy));
  G.sync(s,due-1);assert.equal(p.dipAt,t);G.sync(s,due+1);
  assert.equal(p.dose.amount,85);assert.equal(p.dose.ms,due-t);assert.equal(s.lastLift.at,due);assert(!p.liftAt&&!p.dipAt);
  const count=p.cycles;G.sync(s,p.due);G.sync(s,due+86400000);
  assert.equal(p.cycles,count+1);assert(G.valid(s));assert(!p.rot&&!p.floodDue)
 }
});
test('Assisted bath after disconnect, exact lift boundary, reload, early exit and deliberate manual overflow',async()=>{
 const store=same(bench(G,3,false)),a=store.player(1);
 await a.send('join',{room:'PUBLIC'});
 const act=(id,mode)=>a.send('act',{id,action:'irrigate:basin:'+mode});
 const first=await act(1,'auto');store.advance(first.me.plants[0].liftAt-first.now);
 await act(1,'out');await a.send('join');
 assert.equal(a.data.me.plants[0].dose.amount,85);
 await act(2,'auto');store.advance(1000);await act(2,'out');
 assert.equal(a.data.me.plants[1].dose.amount,10);assert(!a.data.me.plants[1].liftAt);
 await act(3,'in');store.advance(20000);await act(3,'out');assert(a.data.me.plants[2].floodDue);
 await a.send('act',{id:3,action:'drain'});assert(!a.data.me.plants[2].floodDue)
});
test('Recovery is room-scoped, one-use, revocable, and never overwrites another keeper or discloses its digest',async()=>{
 const m=marketHarness(),a=m.player(1),b=m.player(2),c=m.player(3);
 const {room,me}=await a.send('join');await b.send('join',{room});await a.send('join');
 const gift=G.accession(me.plants[0]);
 const old=raw((await a.send('issueCode')).rescueCode);
 const issue=await a.send('issueCode'),code=raw(issue.rescueCode);
 assert.equal(code.length,40);assert.notEqual(old,code);assert(issue.protection.rescueUntil>issue.now);
 const normal=JSON.stringify(await a.send('join'));assert(!normal.includes('digest')&&!normal.includes('rescueCode')&&!normal.includes(code));
 await b.send('recover',{room,code},409);await c.send('recover',{room:'PUBLIC',code},409);await c.send('recover',{room,code:old},409);
 const after=await c.send('recover',{room,code});
 assert.equal(after.count,2);assert.equal(after.me.no,me.no);assert.equal(after.me.cash,me.cash);assert.equal(G.accession(after.me.plants[0]),gift);
 assert.equal(after.protection.rescueUntil,0);await a.send('join',{},409);await a.send('recover',{room,code},409);
 const later=raw((await c.send('issueCode')).rescueCode);await c.send('revokeCode');await a.send('recover',{room,code:later},409);
 const last=raw((await c.send('issueCode')).rescueCode);
 m.advance(365*86400000);await a.send('recover',{room,code:last},409);
 assert.equal((await c.send('join')).protection.rescueUntil,0)
});
test('Concurrent redemption transfers only one existing garden and its inventory',async()=>{
 const m=marketHarness(),a=m.player(1),room='PUBLIC';
 await a.send('join',{room});await a.send('supply',{index:1});
 const code=raw((await a.send('issueCode')).rescueCode),before=a.data.me;
 const calls=await Promise.all([m.client(2),m.client(3)]);
 const out=await Promise.all(calls.map(cookie=>m.post({op:'recover',room,code},{cookie})));
 assert.deepEqual(out.map(x=>x.code).sort(),[200,409]);const win=out.find(x=>x.code===200).json;
 assert.equal(win.count,1);assert.equal(win.me.cash,before.cash);assert.deepEqual(win.me.goods,before.goods);
 await a.send('purchase',{kind:1,index:0},409)
});
test('Replaying a committed sale returns only a receipt and current snapshot; conflicting use, stale credentials and double debit fail',async()=>{
 const m=returningHarness(),a=m.player(1),b=m.player(2);
 const {room}=await a.send('join');await b.send('join',{room});
 await a.send('list',{id:1,price:50});await b.send('join');
 const fields={token:a.data.offers[0].offer.token,receipt,rev:b.data.me.rev};
 const first=await b.send('take',fields),second=await b.send('take',fields);
 assert(first.confirmed&&second.confirmed);assert.equal(first.me.rev,second.me.rev);
 assert.equal(second.me.cash,100);assert.equal(second.me.plants.length,6);
 await b.send('kit',{receipt},409);await b.send('kit',{receipt:'bad'},409);
 assert((await b.send('join',{checkReceipt:receipt})).confirmed);
 assert.equal((await b.send('join',{checkReceipt:'a'.repeat(32)})).confirmed,false);
 await a.send('join');assert.equal(a.data.me.cash,200);assert.equal(a.data.me.plants.length,4);
 assert(!JSON.stringify(a.data).includes(receipt));assert.equal(a.data.me.history.length,1)
});
test('Room invitation preview grants no starter and never returns member state',async()=>{
 const m=marketHarness(),a=m.player(1);const {room}=await a.send('join');
 const before=m.stats.writes,cookie=await m.client(2),out=await m.post({op:'peek',room},{cookie});
 assert.deepEqual(out.json,{room,count:1,joined:false});assert.equal(m.stats.writes,before);
 assert.equal((await m.post({op:'peek',room:'PUBLIC'},{cookie})).code,409)
});
test('Quote, buy missing bags, and consume materials in a single conditional write; invalid prices and unsuitable plants spend nothing',async()=>{
 const seed=bench(G,2,false),p=seed.plants[0];seed.goods=[0,0,0,0];
 p.rot=1;p.stress=2;
 const m=same(seed),a=m.player(1);await a.send('join',{room:'PUBLIC'});
 const act=action=>a.send('act',{id:1,action:'clinic:'+action});
 await act('see:3');await act('hold');
 const q=G.missingMix(a.data.me,a.data.me.plants[0],'clinic:replace');
 assert.deepEqual(q,{need:[0,1,1,0],buy:[0,1,1,0],cost:85,left:65,stock:[0,9,9,0]});
 const ask={id:1,action:'clinic:replace',price:85,receipt};
 await a.send('careKit',{...ask,id:2},409);await a.send('careKit',{...ask,price:1},409);
 await a.send('join');assert.equal(a.data.me.cash,150);
 const oldRev=a.data.me.rev;
 await a.send('careKit',ask);await a.send('careKit',{...ask,rev:oldRev});
 assert.equal(a.data.me.cash,65);assert.deepEqual(a.data.me.goods,[0,9,9,0]);assert.equal(a.data.me.plants[0].exam.phase,'watch')
});

test('Lineage follows permanent identity through a transfer, limits other gardens, and never exposes a diary or private owner data in an offer',async()=>{
 const shared=bench(G,2,false),mother=G.by(shared,1);
 const child=G.birth(shared,mother.kind,5,1,'葉插',4);child.sp=mother.sp;
 const seal=G.accession(child),root=G.accession(mother);
 const m=same(shared),a=m.player(1),b=m.player(2),c=m.player(3);
 const {room}=await a.send('join');await b.send('join',{room});await c.send('join',{room});
 const tree=(await a.send('lineage',{seal})).tree;
 assert.equal(tree.generation,2);assert.equal(tree.ancestors[0].seal,root);
 assert.equal((await a.send('lineage',{seal:root})).tree.children[0].seal,seal);
 await b.send('lineage',{seal},409);
 await a.send('list',{id:child.id,price:50});const {offers}=await b.send('join');
 assert(!Object.hasOwn(offers[0],'gardenDiary'));assert(!Object.hasOwn(offers[0],'records'));
 await b.send('take',{token:offers[0].offer.token});
 const mine=(await b.send('lineage',{seal})).tree;
 assert.equal(mine.ancestors.length,0);assert.equal(mine.generation,null);
 assert.notEqual(mine.plant.held,child.id);assert.equal(mine.plant.transfers,1);
 assert.equal(G.accession(G.by(b.data.me,mine.plant.held)),seal);
 await b.send('lineage',{seal:root},409);await c.send('lineage',{seal},409);
 await a.send('join');const old=(await a.send('lineage',{seal:root})).tree.children[0];
 assert.equal(old.seal,seal);assert.equal(old.held,0);assert.equal(old.owner,b.data.me.no)
});
test('Dated observations only change on actual events; skipped visits add no fake diary history',async()=>{
 const m=marketHarness(),a=m.player(1),{me}=await a.send('join',{room:'PUBLIC'}),seal=G.accession(me.plants[0]);
 const rows=()=>a.data.me.plants[0].gardenDiary;
 assert.equal(rows().length,1);const stamp=rows()[0].at;
 m.advance(3600000);await a.send('join');assert.equal(rows().length,1);
 await a.send('move',{id:1,to:7});assert.equal(rows()[1].text,'安置在花架上');
 await a.send('rename',{id:1,name:'朝露',seal});assert.equal(rows()[2].text,'有了自己的名字');assert(rows()[2].at>stamp);
 const serial=JSON.stringify(rows());await a.send('lineage',{seal});await a.send('join');
 assert.equal(JSON.stringify(rows()),serial);assert(!serial.includes('朝露'))
});
