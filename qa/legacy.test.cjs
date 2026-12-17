const test=require('node:test'),assert=require('node:assert/strict');
const Old=require('./model-before-quests-20261216.js'),G=require('../src/model'),{marketHarness}=require('./market-memory.cjs');
const copy=o=>JSON.parse(JSON.stringify(o)),t=1800000000000;
test('Older local save, same 5 living plants, previous age, cash, sold IDs and active leaf, no extra sign-in or payout',()=>{
 const s=Object.assign(Old.initial(),{guide:false,epoch:t,breeding:true});
 for(const p of s.plants){p.since=t-799*8640000;p.site=2}
 const owner=s.plants[1],leaf=Old.leaves(owner)[0];assert(Number.isInteger(leaf));
 assert(Old.timed(s,owner,'pluck:'+leaf,t));s.plants[0].cycles=1;
 assert(Old.trade(s,'sell',1));assert(Old.purchase(s,1,0,-1,t));assert(Old.valid(s));
 const raw=JSON.stringify(s),first=JSON.parse(raw),same=JSON.parse(raw);
 assert(G.valid(first));assert(G.valid(same));assert.equal(first.cash,s.cash);assert.deepEqual(first.sold,s.sold);
 const codes=first.plants.map(p=>G.accession(p));assert.deepEqual(codes,same.plants.map(G.accession));
 assert.equal(codes.length,new Set(codes).size);
 assert.equal(G.ageDays(G.by(first,2),t),799);assert.equal(G.by(first,2).due,owner.due);
 assert.equal(G.by(first,2).seed,owner.seed);assert.deepEqual(G.by(first,2).missing,owner.missing);
 assert.equal(G.by(first,2).phase,owner.phase);assert.equal(first.goals,undefined);
 assert.equal(G.missionPage(first,t).signed,false);assert.equal(G.missionPage(first,t).daily.some(d=>d.done),false);
 const again=copy(first);assert(G.valid(again));assert.deepEqual(again,first);
});
test('Pre-register rooms do not silently reset a previously transferred plant, nickname or sale token',async()=>{
 const old=Object.assign(Old.initial(),{guide:false,epoch:t,roomOnly:true,rev:6,no:1,history:[]});
 for(const p of old.plants)p.since=t-2*8640000;
 old.plants[0].reason='玩家交易';old.plants[0].offer={price:20,kind:0,tier:0,token:'old-listed'};
 old.plants[1].offer={price:35,kind:0,tier:0,token:'old-initial'};
 assert(Old.valid(old));
 const m=marketHarness({legacyGarden:old}),a=m.player(1),b=m.player(2);
 await a.send('join',{room:'0123456789'});const p=G.by(a.data.me,1);
 assert.equal(G.remaining(p),0);assert.equal(G.ageDays(p,t),2);assert.equal(p.unknownTransfers,true);
 assert.equal(p.offer,undefined);assert(!G.listable(p));assert.equal(a.data.me.cash,150);
 await a.send('list',{id:1,price:20},409);await a.send('act',{id:1,action:'water'});
 await a.send('rename',{id:1,seal:p.origin,name:'舊園初見'});
 const r=(await a.send('trail',{seal:p.origin})).trail;
 assert(r.legacy&&r.unknownTransfers);assert.deepEqual(r.moves,[]);
 await b.send('join',{room:'0123456789'});assert.equal(b.data.offers.length,1);
 assert(!JSON.stringify(b.data).includes('舊園初見'));
 await b.send('take',{token:'old-listed'},409);
 const u=b.data.offers[0].origin;await b.send('take',{token:'old-initial'});const q=b.data.me.plants.at(-1);
 assert.equal(q.origin,u);assert.equal(G.transfers(q),1);assert.equal(q.since,t-2*8640000);
 await a.send('join');assert.equal(a.data.me.cash,185);assert.equal(G.by(a.data.me,1).origin,p.origin);
 assert.equal(G.by(a.data.me,1).unknownTransfers,true);
});
test('New plants from store stock carry their pre-existing simulation age without a matching holding period',()=>{
 const s=G.initial(t);s.cash=2000;
 const index=Array.from({length:22},(_,i)=>i).find(i=>G.lot(0,i)?.years>=1);assert(Number.isInteger(index));
 const before=s.cash,stock=G.lot(0,index);assert(G.purchase(s,0,index,-1,t));
 const p=s.plants.at(-1);assert.equal(G.ageDays(p,t),365*stock.years);
 assert.equal(p.registeredAt,t);assert.equal(G.ageDays(p,t+8640000-1),365*stock.years);
 assert.equal(G.ageDays(p,t+8640000),365*stock.years+1);
 assert.equal(s.cash,before-stock.price);assert.equal(G.transfers(p),0);assert.equal(G.remaining(p),3)
});