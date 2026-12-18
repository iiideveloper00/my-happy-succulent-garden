'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {marketHarness}=require('./market-memory.cjs'),G=require('../src/model.js');
const room='PUBLIC',T=1800000000000;
test('An explicit secure first-party browser session is required. Session creation makes no garden or starting funds',async()=>{
 const m=marketHarness(),token=await m.post({op:'session'}),cookie=token['Set-Cookie'];
 assert.equal(token.code,200);assert(token.json.ready);
 assert.match(cookie,/^__Host-[\w-]+=[a-f0-9]{64}; Path=\/; Max-Age=\d+; Secure; HttpOnly; SameSite=Strict$/);
 assert(!JSON.stringify(token.json).includes(cookie.split(';')[0].split('=')[1]));
 const row={op:'join',room};
 assert.equal((await m.post(row)).code,409);
 assert.equal((await m.post({...row,secret:'0'.repeat(64)})).code,409);
 assert.equal((await m.post(row,{cookie:'__Host-yaya-island=invalid'})).code,409);
 assert.equal((await m.post(row,{cookie:cookie.split(';')[0],origin:'https://not-the-game.invalid'})).code,409);
 assert.equal((await m.post(row,{cookie:cookie.split(';')[0],'sec-fetch-site':'cross-site'})).code,409);
 assert.equal(m.stats.writes,0);
 const first=await m.post(row,{cookie:cookie.split(';')[0]});
 assert.equal(first.code,200);assert.equal(first.json.me.cash,150);assert.equal(first.json.me.plants.length,1);assert.equal(first.json.me.plants[0].slot,-1);
 assert(!JSON.stringify(first.json).includes(cookie.split(';')[0].split('=')[1]))
});
test('Changing local balances, stock, garden, time, rolls, ownership or reward amounts cannot change the canonical state',async()=>{
 const m=marketHarness(),a=m.player(1),b=m.player(2);
 await a.send('join',{room});await b.send('join',{room});
 const snapshot=structuredClone(a.data.me),writes=m.stats.writes;
 const bad=[
  ['join',{cash:999999}],['join',{stock:{pots:99}}],['join',{plants:[{id:420}]}],['join',{me:{cash:500}}],
  ['supply',{index:0,amount:400}],['purchase',{kind:0,index:0,price:0}],['purchase',{kind:0,index:-1}],
  ['act',{id:1,action:'water',now:T+864000000}],['act',{id:1,action:'snip:50',seed:99}],
  ['act',{id:1,action:'clock'}],['act',{id:1,action:'openDemo'}],
  ['claim',{category:'check',day:G.civilDay(T),index:0,amount:700}],['list',{id:1,price:-7}],
  ['list',{id:1,price:1,owner:2}],['join',{practice:true}],['load',{id:1}],['join',{rev:1,inventory:[1]}]
 ];
 for(const [type,data] of bad)await a.send(type,data,409);
 await a.send('join');assert.deepEqual(a.data.me,snapshot);assert.equal(m.stats.writes,writes);
 assert.equal(b.data.me.cash,150);
 const before=structuredClone(a.data.me);await a.send('supply',{index:0});
 assert(a.data.me.cash<before.cash);
 await a.send('supply',{index:0,rev:before.rev},409);
 const after=structuredClone(a.data.me);
 await a.send('join');assert.deepEqual(a.data.me,after);
});
test('A saved identity migrates to the original garden. A different browser cannot claim it a second time',async()=>{
 const legacy=G.initial(T);Object.assign(legacy,{roomOnly:true,rev:3,no:1,epoch:T,history:[],cash:89,breeding:true});
 const old=crypto.createHash('sha256').update('local-qa-only-1').digest('hex'),m=marketHarness({legacyGarden:legacy});
 const open={op:'join',room:'0123456789'};
 const a=await m.client(1,old),r=await m.post(open,{cookie:a});assert.equal(r.code,200);
 assert.equal(r.json.me.cash,89);assert.equal(r.json.me.no,1);assert(!JSON.stringify(r.json).includes(old));
 const another=await m.client(2,old),replay=await m.post(open,{cookie:another});
 assert.equal(replay.code,409);
 const restored=await m.post(open,{cookie:a});assert.equal(restored.json.me.cash,89);assert.equal(restored.json.me.no,1)
});
test('Changing the on-screen purchase total cannot obtain an over-budget listing or pay a different amount',async()=>{
 const m=marketHarness({existingFive:true}),a=m.player(1),b=m.player(2);
 const {room}=await a.send('join');await b.send('join',{room});
 await a.send('list',{id:1,price:151});
 const token=a.data.offers[0].offer.token;
 await b.send('take',{token,price:1},409);await b.send('take',{token,cash:1000},409);await b.send('take',{token},409);
 await a.send('join');await b.send('join');assert.equal(a.data.me.cash,150);assert.equal(b.data.me.cash,150);
 await a.send('cancel',{id:1,token});await a.send('list',{id:1,price:35});
 const valid=a.data.offers[0].offer.token;
 await b.send('take',{token:valid});await b.send('take',{token:valid},409);
 await a.send('join');await b.send('join');
 assert.equal(a.data.me.cash,185);assert.equal(b.data.me.cash,115);
 assert.equal(a.data.me.plants.length,4);assert.equal(b.data.me.plants.length,6)
});
test('Paid layout changes, one stock pot, occupied racks and insufficient funds are verified on the server',async()=>{
 const m=marketHarness({existingFive:true}),a=m.player(1);await a.send('join',{room});
 const first=a.data.me;
 assert.equal(G.capacity(first),50);
 for(const [op,data] of [['supply',{index:-2}],['pot',{index:0}],['equip',{id:1,index:1}],['build',{index:3,kind:2,price:0}],['build',{index:7,kind:'tree'}],['move',{id:1,to:G.N*G.Zone}],['adjust',{id:1,action:'other'}],['display',{id:1}]]){
  await a.send(op,data,409)
 }
 await a.send('supply',{index:0});assert.equal(a.data.me.goods[0],9);assert.equal(a.data.me.cash,144);
 await a.send('pot',{index:1});assert.equal(a.data.me.stock[1],1);assert.equal(a.data.me.cash,114);
 const equipAt=a.data.me.rev;
 await a.send('equip',{id:1,index:1});assert.equal(a.data.me.stock[1],0);
 await a.send('equip',{id:2,index:1},409);await a.send('equip',{id:1,index:1,rev:equipAt},409);
 await a.send('build',{index:2,kind:2});assert.equal(a.data.me.cash,96);
 await a.send('move',{id:1,to:2});await a.send('adjust',{id:1,action:'turn'});
 const q=a.data.me.plants[0];assert.equal(q.style,1);assert.equal(q.slot,2);assert.equal(q.angle,(first.plants[0].angle+1)%12);
 await a.send('shelve',{id:1});assert.equal(a.data.me.plants[0].slot,-1);
 const paidPosition=G.N*G.Rack+6;
 await a.send('move',{id:1,to:paidPosition});assert.equal(a.data.me.cash,76);
 await a.send('move',{id:1,to:2});await a.send('move',{id:1,to:paidPosition});assert.equal(a.data.me.cash,76);
 await a.send('expand',{index:0},409);
 await a.send('purchase',{kind:0,index:0,to:6},409);
 await a.send('purchase',{kind:0,index:0,to:2});assert.equal(a.data.me.cash,51);
 await a.send('join');assert.equal(a.data.me.plants.length,6);assert.equal(a.data.me.stock[1],0);assert.equal(a.data.me.land[2].base,2);
 assert.equal(a.data.me.plants[0].slot,paidPosition);
});
test('Purchasing a garden opens it once. A parked offer transfers to its buyer without old location or double cash',async()=>{
 const m=marketHarness({existingFive:true}),a=m.player(1),b=m.player(2);
 const {room}=await a.send('join');await b.send('join',{room});
 await a.send('list',{id:1,price:30});const token=a.data.offers[0].offer.token;
 await a.send('move',{id:1,to:2},409);
 await a.send('expand',{index:0});assert.equal(a.data.me.page,1);assert.equal(G.capacity(a.data.me),100);assert.equal(a.data.me.cash,30);
 await a.send('expand',{index:0},409);await a.send('visitGarden',{index:2},409);
 await b.send('take',{token});assert.equal(b.data.me.plants.at(-1).park,undefined);
 await a.send('join');assert.equal(a.data.me.cash,60);assert.equal(a.data.me.plants.length,4);assert.equal(a.data.me.page,1);
 await a.send('visitGarden',{index:0});assert.equal(a.data.me.page,0);
 assert(!G.by(a.data.me,1));assert.equal(b.data.me.cash,120);assert(G.valid(a.data.me)&&G.valid(b.data.me))
})
