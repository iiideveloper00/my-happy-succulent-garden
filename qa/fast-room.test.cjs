'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createRooms}=require('../lib/rooms.js');
const {marketHarness,returningHarness}=require('./market-memory.cjs');
const room='PUBLIC',seal='0123456789abcdef0123456789abcdef';

test('Warm placement, adjustment and care use one conditional write each, without listing or rereading the room',async()=>{
 const m=marketHarness(),a=m.player(1);await a.send('join',{room});
 const before={...m.stats};
 await a.send('move',{id:1,to:5,receipt:seal});
 await a.send('adjust',{id:1,action:'left'});
 await a.send('act',{id:1,action:'water'});
 assert.equal(m.stats.writes-before.writes,3);assert.equal(m.stats.reads,before.reads);assert.equal(m.stats.lists,before.lists);
 assert.equal(a.data.me.plants[0].slot,5);assert.equal(a.data.me.plants[0].wet,1);
 const lists=m.stats.lists;
 await a.send('join',{checkReceipt:seal});assert(a.data.confirmed);assert(m.stats.lists>lists);
 m.advance(91000);const cold={...m.stats};await a.send('move',{id:1,to:9});
 assert(m.stats.reads>cold.reads);assert(m.stats.lists>cold.lists);assert.equal(a.data.me.plants[0].slot,9)
});
test('Two warm phones moving the same pot never commit both placements, same receipt is safe to replay',async()=>{
 const m=returningHarness(),a=m.player(7),b=m.player(7);await a.send('join',{room});await b.send('join',{room});
 const rev=a.data.me.rev,prior=m.stats.writes;
 const result=await Promise.allSettled([a.send('move',{id:1,to:1,receipt:seal}),b.send('move',{id:1,to:2,receipt:'a'.repeat(32)})]);
 assert.equal(result.filter(v=>v.status==='fulfilled').length,1);assert(m.stats.collisions>0);
 assert.equal(m.stats.writes,prior+1);
 const first=result[0].status==='fulfilled',to=first?1:2,receipt=first?seal:'a'.repeat(32);
 await a.send('move',{id:1,to,receipt,rev});assert.equal(a.data.confirmed,true);
 assert.equal(a.data.me.plants[0].slot,to);assert.equal(m.stats.writes,prior+1);
 await b.send('move',{id:1,to:4,rev},409)
});
test('Two independent instances with different committed parents resynchronise after a collision',async()=>{
 const files=new Map(),io={
  async list(){return {blobs:[...files.keys()].map(pathname=>({pathname}))}},
  async get(path){return {stream:new Response(files.get(path)).body}},
  async put(path,text,settings){
   assert.equal(settings.allowOverwrite,false);if(files.has(path))throw Error('conflict');files.set(path,text)
  }
 };
 const l=createRooms(io),r=createRooms(io),game={room,members:{a:{rev:1,cash:0},b:{rev:1,cash:0}}};
 await l.commit(room,0,game,5);await r.read(room,6);
 const stale=r.propose(room,'a',{op:'move',rev:1},8);
 const update=l.propose(room,'b',{op:'act',rev:1},7);
 update.db.members.b.cash=1000;update.db.members.b.rev++;
 await l.commit(room,update.version,update.db,9);
 await assert.rejects(r.commit(room,stale.version,stale.db,10),/conflict/);
 assert.equal(r.propose(room,'a',{op:'move',rev:1},11),undefined);
 assert.equal((await r.read(room,12)).db.members.b.cash,1000);
 for(const op of ['claim','purchase','recover','join','bid','take','playPurchase']){
  assert.equal(l.propose(room,'a',{op,rev:1},14),undefined)
 }
});

test('A burst of directional presses preserves order and clamping and is atomic on rejection or replay',async()=>{
 const m=returningHarness(),a=m.player(9);await a.send('join',{room});
 const first=()=>a.data.me.plants.find(q=>q.id===1),v=a.data.me.rev,b=m.stats.writes;
 const action='center,left,left,left,right,up,turn,down,turn';
 const angle=first().angle;
 await a.send('adjust',{id:1,action,receipt:seal});await a.send('adjust',{id:1,action,rev:v,receipt:seal});
 assert.deepEqual([first().dx,first().dz,first().angle],[-1,0,(angle+2)%12]);
 assert.equal(m.stats.writes,b+1);
 for(const bad of ['up,water','right,','left,turn,move','center,turn,constructor',Array(17).fill('up').join(','),null,['left','up'],12]){
  await a.send('adjust',{id:1,action:bad},409)
 }
 assert.equal(m.stats.writes,b+1);
 await a.send('join',{room});assert.deepEqual([first().dx,first().dz,first().angle],[-1,0,(angle+2)%12])
});
