'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {marketHarness,returningHarness}=require('./market-memory.cjs');
const G=require('../src/model.js');
const room='PUBLIC',closed='自由市場尚未開放，敬請期待';
test('Public list, barter, take and cancellation are refused even with a valid session and an eligible plant',async()=>{
 const m=returningHarness(),a=m.player(1),b=m.player(2);
 await a.send('join',{room});await b.send('join',{room});
 const before=structuredClone(a.data.me),written=m.stats.writes;
 assert(G.listable(a.data.me.plants[0]));
 for (const [account,op,payload] of [
  [a,'list',{id:1,price:25}],[a,'list',{id:1,price:0,kind:0,tier:0}],
  [b,'take',{token:'former-listing'}],[a,'cancel',{id:1,token:'former-listing'}]
 ]){
  const reply=await account.send(op,payload,409);assert.equal(reply.error,closed);
 }
 assert.equal(m.stats.writes,written);
 await a.send('join');await b.send('join');assert.deepEqual(a.data.offers,[]);assert.deepEqual(b.data.offers,[]);
 assert.deepEqual(a.data.me.plants,before.plants);assert.equal(before.cash,a.data.me.cash);
 assert.equal(a.data.me.rev,before.rev)
});
test('A legacy reservation is released once with no cash, movement or change to its provenance',async()=>{
 const m=marketHarness({model:{...G,openGarden(t){
  const s=G.initial(t);s.guide=false;s.breeding=true;
  for(const [i,p] of s.plants.slice(0,2).entries())p.offer={price:30,token:'reservation-'+i,kind:0,tier:0};
  return s
 }}}),a=m.player('old');
 await a.send('join',{room});
 const s=a.data.me,original=G.initial(a.data.now);
 assert.equal(s.cash,original.cash);assert.equal(s.plants.length,5);
 assert(!s.plants.some(p=>p.offer));assert.deepEqual(s.plants.map(p=>p.slot),original.plants.map(p=>p.slot));
 assert(s.plants.every(p=>G.transfers(p)===0));assert.deepEqual(a.data.offers,[]);
 assert.equal(s.history[0],'自由市場暫停 · 已收回 2 盆');
 const seals=s.plants.map(G.accession);await a.send('join');await a.send('join');
 assert.equal(a.data.me.history.filter(x=>x.includes('已收回')).length,1);
 assert.deepEqual(a.data.me.plants.map(G.accession),seals);
 await a.send('act',{id:1,action:'water'});assert.equal(a.data.me.plants[0].wet,1)
});
