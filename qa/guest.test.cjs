const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model'),{returningHarness:marketHarness}=require('./market-memory.cjs');
async function room(){
 const h=marketHarness(),a=h.player(1),b=h.player(2),c=h.player(3);
 const {room}=await a.send('join');await b.send('join',{room});await c.send('join',{room});
 return {h,a,b,c}
}
const accept=(inv,owner=1)=>({token:inv.token,owner,id:inv.id,kind:inv.kind});
test('Room invitations scope player, plant and operation and are one-time, reversible, cash-free',async()=>{
 const {a,b,c}=await room();
 const before=a.data.me.plants[0],money=a.data.me.cash;
 await a.send('invite',{visitor:1,id:1,kind:'prank'},409);
 await a.send('invite',{visitor:7,id:1,kind:'prank'},409);
 await a.send('invite',{visitor:2,id:1,kind:'prank'});
 const v=a.data.me.invite;
 await a.send('list',{id:1,price:50},409);
 await b.send('join');await c.send('join');
 assert.equal(JSON.stringify(c.data).includes(v.token),false);assert.equal(c.data.invitations.length,0);
 assert.equal(b.data.invitations[0].token,v.token);
 assert.deepEqual(Object.keys(b.data.invitations[0]).sort(),['id','kind','owner','sp','token','until']);
 await c.send('visit',accept(v),409);
 for(const bad of [{id:2},{kind:'watch'},{owner:3}]){
  await b.send('visit',{...accept(v),...bad},409)
 }
 await b.send('visit',accept(v));await b.send('visit',accept(v),409);assert.equal(b.data.invitations.length,0);
 await a.send('join');const p=a.data.me.plants[0];
 assert.equal(a.data.me.cash,money);assert.deepEqual(p.missing,before.missing);
 assert.equal(p.look,before.look);assert.equal(p.size,before.size);assert(!p.tipped&&p.askew);
 assert(!G.listable(p));assert(!a.data.me.invite);
 await a.send('act',{id:1,action:'visit:steady'});assert(!a.data.me.plants[0].askew);assert(G.valid(a.data.me));
 await a.send('invite',{visitor:3,id:2,kind:'watch'});
 await c.send('join');await c.send('visit',accept(c.data.invitations[0]));await a.send('join');
 assert(a.data.me.plants[1].caretaker);assert.equal(a.data.me.cash,money);
 await a.send('invite',{visitor:2,id:2,kind:'watch'},409);
 await a.send('act',{id:1,action:'visit:wind'},409)
});
test('Expired, withdrawn, declined, consumed and cancelled invitations never reappear. Lock protects a plant',async()=>{
 const {a,b,h}=await room();
 for(const ending of ['pass','withdraw','expired','lock']){
  await a.send('invite',{visitor:2,id:2,kind:'prank'});
  const v=a.data.me.invite;await b.send('join');assert.equal(v.token,b.data.invitations[0].token);
  if(ending==='pass')await b.send('pass',accept(v));
  if(ending==='withdraw')await a.send('withdraw',{token:v.token});
  if(ending==='expired')h.advance(8640001);
  if(ending==='lock')await a.send('act',{id:2,action:'lock'});
  await b.send('visit',accept(v),409);await b.send('join');assert.equal(b.data.invitations.length,0);
  await a.send('join');assert(!a.data.me.invite&&!a.data.me.plants[1].askew)
 }
 await a.send('invite',{visitor:2,id:2,kind:'prank'},409)
});
test('Conflicting guest response + owner withdrawal commit only one operation against the same invitation',async()=>{
 const {a,b}=await room();
 await a.send('invite',{visitor:2,id:2,kind:'prank'});await b.send('join');
 const v=a.data.me.invite;
 const results=await Promise.allSettled([a.send('withdraw',{token:v.token}),b.send('visit',accept(v))]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 await a.send('join');assert.equal(!!a.data.me.plants[1].askew,results[1].status==='fulfilled');
 assert.equal(a.data.me.invite,undefined)
});