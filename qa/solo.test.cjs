'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{randomBytes}=require('node:crypto');
const G=require('../src/model'),{createKeeper}=require('../lib/solo');
const make=()=>createKeeper(G,require('../lib/notebook'));
const seedTime=Date.parse('2026-12-18T08:10:00+08:00');
function home(){
 const logic=make();let state,now=seedTime;
 function send(op,rest={}){
  const x={room:'LOCAL',op,rev:state?.me.rev,...rest};
  if(!['join','registry','lineage','trail'].includes(op)&&!x.receipt)x.receipt=randomBytes(16).toString('hex');
  const r=logic.apply(structuredClone(state),x,now);
  if(r.changed)state=r.db;
  logic.validateTransfer(JSON.parse(JSON.stringify(state)));
  return r.data
 }
 send('join');
 return {send,clock:n=>{now=n},get save(){return state},get me(){return state.me},logic}
}
test('No server identity, a distinct seedling, 150 starting coins, and no duplicate startup grant',()=>{
 const dbs=new Set();
 for(let i=0;i<10;i++){
  const a=home();dbs.add(a.save.account);
  const first=a.me.plants[0];
  assert.equal(a.me.plants.length,1);assert.equal(a.me.cash,150);assert(first.inTray);assert.equal(first.slot,-1);
  const copy=a.send('join').me;assert.equal(copy.plants[0].origin,first.origin);assert.equal(copy.cash,150);
  assert.throws(()=>a.logic.apply(null,{op:'join',returning:1},seedTime))
 }
 assert.equal(dbs.size,10)
});
test('A batch purchase, moving, adjusting and cutting keep the same pots; replay or an old revision cannot charge twice',()=>{
 const a=home();a.send('move',{id:1,to:7});
 const receipt='e'.repeat(32),rev=a.me.rev;
 const order={item:'plant',page:0,kind:0,index:0,qty:4,layout:'house',to:0,price:100,rev,receipt};
 const r=a.send('orderBatch',order);
 assert.equal(r.me.cash,50);assert.equal(r.me.plants.length,5);
 const again=a.send('orderBatch',order);
 assert(again.confirmed);assert.equal(again.me.cash,50);assert.equal(again.me.plants.length,5);
 assert.throws(()=>a.send('orderBatch',{...order,price:1}));
 const origin=a.me.plants[1].origin;
 a.send('move',{id:2,to:2});a.send('adjust',{id:2,action:'left,turn,up,right'});
 assert.equal(a.me.plants[1].dz,-1);
 assert.throws(()=>a.send('orderBatch',order));
 a.send('act',{id:2,action:'snip:50'});
 assert.equal(a.me.plants[1].phase,'dry');assert.equal(a.me.plants[1].origin,origin);
 assert.equal(a.send('lineage',{seal:origin}).tree.plant.sp,0);
 assert.equal(a.me.cash,50);
 const resumed=make().apply(JSON.parse(JSON.stringify(a.save)),{op:'join'},seedTime+30);
 assert.equal(resumed.data.me.plants[1].cut,1);assert.equal(resumed.data.me.cash,50)
});
test('The renderer cannot overwrite gold, introduce inventory or purchases, change time, restore trading or replay check-in',()=>{
 const a=home();a.send('move',{id:1,to:7});
 const x={category:'check',index:0,day:G.missionPage(a.me,seedTime).day};
 a.send('claim',x);assert.equal(a.me.cash,155);assert.throws(()=>a.send('claim',x));
 const prior=structuredClone(a.save);
 for(const op of ['list','take','cancel','play','playPurchase','credit','deposit','transfer','bid','invite','friend','visit','pass','withdraw','useKey','session','archive','restore']){
  assert.throws(()=>a.send(op))
 }
 for(const body of [{cash:1},{me:{cash:1}},{now:seedTime+86400000},{goods:[1]},{orders:{}},{amount:9},{price:1},{rev:-1},{step:5},{coins:8},{room:'PUBLIC'}])
  assert.throws(()=>a.send('join',body));
 for(const bad of [-1,'30',.5,[],{},null,Number.MAX_SAFE_INTEGER])
  assert.throws(()=>a.send('orderBatch',{item:'pot',page:0,qty:bad,index:1,price:0}));
 assert.throws(()=>a.send('adjust',{id:1,action:'left,credit'}));
 assert.throws(()=>a.send('wholesale',{id:1,seal:a.me.plants[0].origin,price:1000}));
 assert.deepEqual(a.save,prior)
});
test('Buy-back is fixed by grade, withholding the last plant and locked or unready plants, with the styled pot returned once',()=>{
 const a=home();a.send('move',{id:1,to:7});a.send('purchase',{kind:0,index:0,to:4});
 const p=()=>G.by(a.me,2);
 assert.equal(G.fixedQuote(p()),0);
 a.send('pot',{index:1});a.send('equip',{id:2,index:1});
 const seal=G.accession(p());
 // Deterministic mature-and-healthy fixture for pricing, independent of the
 // arrival inspection and randomly generated garden weather.
 delete p().arrivalAt;p().cycles=1;p().wet=0;
 for(const [tier,price] of [[0,20],[1,40],[2,160],[3,160]]){
  for(const heads of [1,5])for(const size of [1,4,7]){
   const clone={...p(),heads,size,pot:2,gene:{tier}};assert.equal(G.fixedQuote(clone),price)
  }
 }
 assert.equal(G.fixedQuote({...p(),keepSafe:true}),0);
 assert.throws(()=>a.send('wholesale',{id:2,price:40,seal}));
 const cash=a.me.cash;
 const command={id:2,price:20,seal};
 a.send('wholesale',command);assert.equal(a.me.cash,cash+20);
 assert.equal(a.me.plants.length,1);assert.equal(a.me.stock[1],1);
 assert.throws(()=>a.send('wholesale',command));
 assert.equal(a.send('trail',{seal}).trail.moves[0].price,20);
 assert.equal(a.send('registry',{page:0,all:false}).registry.total,1);
 const q=a.me.plants[0];q.cycles=1;
 assert.throws(()=>a.send('wholesale',{id:1,price:20,seal:q.origin}));
 assert.equal(a.me.cash,cash+20)
});
test('Native-only payment accepts a matching verified receipt once, preserves its identity on reload and binds the amount',()=>{
 const a=home(),proof={account:a.save.account,id:'c'.repeat(64),amount:3000};
 assert.throws(()=>a.send('play',proof));
 assert.throws(()=>a.logic.credit(a.save,{...proof,account:'0'.repeat(64)},seedTime));
 assert(a.logic.credit(a.save,proof,seedTime));assert.equal(a.me.cash,3150);
 assert(!a.logic.credit(a.save,proof,seedTime+1));assert.equal(a.me.cash,3150);
 const db=JSON.parse(JSON.stringify(a.save));assert(!make().credit(db,proof,seedTime+2));
 assert.throws(()=>make().credit(db,{...proof,amount:1000},seedTime+3));
 assert.equal(a.send('join').play.thanks.coins,3000);assert.equal(a.me.cash,3150)
});

test('Signed checkpoints also reconcile balance, expenses, paid task evidence and each unique sale',()=>{
 const a=home();a.send('move',{id:1,to:7});
 a.send('claim',{category:'check',index:0,day:G.civilDay(seedTime)});
 a.send('purchase',{kind:0,index:0,to:4});
 const p=G.by(a.me,2);delete p.arrivalAt;p.cycles=1;
 a.send('wholesale',{id:p.id,price:20,seal:p.origin});
 const unchanged=structuredClone(a.save);
 for(const change of [
  db=>db.me.cash++,
  db=>{db.audit.spent=-100;db.me.cash+=125},
  db=>{db.me.cash+=5;db.audit.rewards['check/0/'+(G.civilDay(seedTime)+1)]=5},
  db=>{db.me.cash+=25;db.audit.rewards['weed/0/'+G.civilDay(seedTime)]=25},
  db=>{db.me.cash+=50;db.audit.rewards['daily/0/'+G.civilDay(seedTime)]=50},
  db=>{db.me.cash+=5;db.me.goals.signed=false},
  db=>{db.me.cash+=10;db.registry[p.origin].moves[0].price+=10},
  db=>{db.me.cash+=20;db.registry[p.origin].moves.push({...db.registry[p.origin].moves[0]})},
  db=>{db.me.cash+=20;db.me.sold.push(p.id)},
  db=>{db.me.rev++},
  db=>{delete db.registry[p.origin]},
  db=>{db.me.cash+=10;db.orders.forged=10}
 ]){
  const next=structuredClone(unchanged);change(next);
  assert.throws(()=>a.logic.validate(next));assert.throws(()=>a.logic.validateTransfer(next))
 }
 assert.deepEqual(a.save,unchanged)
});
test('A weed task cannot pay until the last weed, remains paid on reload and becomes available on the next Taipei date',()=>{
 const a=home();a.send('move',{id:1,to:7});
 for(let i=0;i<2;i++){
  a.clock(seedTime+i*86400000);
  a.send('handWeed',{step:'start',id:0});const cash=a.me.cash;
  while(a.me.handBed.pot){
   const pot=a.me.handBed.pot,index=G.weeds(pot)[0];
   assert.equal(a.me.cash,cash);
   if(G.grassHard(pot,index))a.send('handWeed',{step:'loosen',index,id:0});
   a.send('handWeed',{step:'pull',index,id:0})
  }
  assert.equal(a.send('join').me.cash,cash+25);
  assert.throws(()=>a.send('handWeed',{step:'start',id:0}))
 }
});
test('Retiring a spent rosette after division returns the pot exactly once, never a sale',()=>{
 const a=home();a.send('move',{id:1,to:7});
 a.send('purchase',{kind:1,index:0,to:4});
 const p=G.by(a.me,2);delete p.arrivalAt;p.sp=69;p.size=7;p.cycles=3;p.bloom='open';p.pot=2;
 a.save.registry[p.origin].sp=p.sp;
 a.send('kit');
 a.send('act',{id:2,action:'flowerDone'});a.send('act',{id:2,action:'savePup'});
 const cash=a.me.cash,items=a.me.goods[0];a.send('retire',{id:2});
 assert.equal(a.me.plants.length,2);assert.equal(a.me.cash,cash);assert.equal(a.me.goods[0],items+1);
 assert.equal(a.send('trail',{seal:p.origin}).trail.moves[0].price,0);
 assert.throws(()=>a.send('retire',{id:2}));assert.equal(a.me.cash,cash)
});

test('A shelf bills equipment once, respects the full quote and allows protected vs exposed pots in the same weather',()=>{
 const a=home(),day=8640000;
 a.send('move',{id:1,to:7});a.send('purchase',{kind:0,index:0,to:2});
 const set=(index,settings,price)=>a.send('rackPlan',{index,settings,price,page:0});
 assert.throws(()=>set(7,'3,0,7,12,2',0));
 assert.throws(()=>set(7,'3,0,7,12,21',16));
 assert.throws(()=>set(7,'3,0,7,12,2,1',16));
 assert.throws(()=>set(7,'2,2,7,12,2',51));
 assert.throws(()=>set(7,'2,2,7,25,0',35));
 assert.equal(a.me.cash,125);
 set(7,'3,0,7,12,2',16);assert.equal(a.me.cash,109);
 set(7,'3,0,7,12,0',0);set(7,'3,0,7,12,2',0);
 set(2,'3,0,7,12,0',0);
 const exposed=G.by(a.me,2);delete exposed.arrivalAt;
 exposed.look=274938; // Fixed look for a controlled, otherwise healthy test plant.
 const rain=seedTime+3*day;
 a.clock(rain);a.send('join');
 assert.equal(G.weather(a.me,rain).kind,2);
 assert(!G.raining(a.me,G.by(a.me,1),rain));
 assert(G.raining(a.me,G.by(a.me,2),rain));
 const p=G.by(a.me,2);assert(p.soaked);
 const oldTime=p.due;
 a.send('potWeather',{id:2,action:'rain',page:0});
 assert.equal(G.by(a.me,2).rainChoice,p.rainId);
 a.send('potWeather',{id:2,action:'inside',page:0});
 const after=G.by(a.me,2);assert(after.rescued);assert(!after.soaked);assert(after.due<oldTime&&after.due>rain);assert.equal(after.wet,1);
 assert.throws(()=>a.send('potWeather',{id:2,action:'inside',page:0}));
 a.send('potWeather',{id:2,action:'outside',page:0});
 a.send('rackWeather',{index:2,action:'inside',page:0});
 a.clock(seedTime+5*day);a.send('join');assert(G.outlook(a.me,a.me.savedAt).warning);
 a.send('shelter',{action:'inside',page:0});assert(a.me.land[7].indoor);
 a.clock(seedTime+6*day);a.send('join');assert(G.outlook(a.me,a.me.savedAt).storm);
 assert(!G.by(a.me,2).tipped);assert.equal(a.me.cash,109);
 a.clock(seedTime+7*day);a.send('join');a.send('shelter',{action:'outside',page:0});
 set(2,'2,1,8,14,4',45);assert.equal(a.me.cash,64);
 assert.equal(a.me.land[2].plan.start,8);assert.equal(a.me.land[2].plan.hours,14);
 assert.equal(G.lightPlan(a.me.land[2].plan,G.weather(a.me,a.me.savedAt)).lamp.length,14);
 assert.throws(()=>a.send('hireBed',{index:2,page:0,price:999}));
});

test('Starting from nothing but the free seedling, MAX includes the rack and the last five coins can pay for just one acceleration',()=>{
 const a=home();a.send('move',{id:1,to:7});
 const req={item:'plant',page:0,kind:0,index:0,layout:'rack',to:0};
 const counter=G.counter(a.me,req);assert.equal(counter.cap,5);
 const seats=counter.positions.slice(0,5).join(',');
 for(const price of [0,125,140,146])assert.throws(()=>a.send('orderBatch',{...req,qty:5,seats,price}));
 a.send('orderBatch',{...req,qty:5,seats,price:145});
 assert.equal(a.me.cash,5);assert.equal(a.me.plants.length,6);assert.equal(a.save.audit.spent,145);
 a.send('act',{id:3,action:'water'});
 const pending=G.sunChoices(a.me,G.by(a.me,3),seedTime)[0];
 const speed={id:3,key:pending.key,due:pending.at,price:5};
 assert.throws(()=>a.send('useSun',{...speed,price:0}));
 a.send('useSun',speed);
 assert.equal(a.me.cash,0);assert.equal(a.save.audit.spent,150);
 assert.throws(()=>a.send('useSun',speed));assert.throws(()=>a.send('buySun',{qty:1,price:5}));
 assert.equal(a.send('join').me.cash,0)
});
test('All three grades sell once at the fixed buyback amount, even across a saved-game handoff',()=>{
 for(const [index,price,base] of [[0,20,25],[2,40,50],[3,160,200]]){
  const a=home();a.send('move',{id:1,to:7});
  for(let d=0;d<10;d++){
   const t=seedTime+d*86400000;a.clock(t);a.send('claim',{category:'check',index:0,day:G.civilDay(t)})
  }
  assert.equal(a.me.cash,200);
  a.send('purchase',{kind:0,index,to:2});
  const p=G.by(a.me,2);assert.equal(a.me.cash,200-base);
  // Set only the deterministic healthy, post-inspection condition. Opening cash,
  // the ten claims, lot, grade, serial, stock, transactions and account are real.
  delete p.arrivalAt;p.cycles=1;
  const sale={id:2,price,seal:p.origin};
  for(const wrong of [0,price+1,base,999])assert.throws(()=>a.send('wholesale',{...sale,price:wrong}));
  a.send('wholesale',sale);
  assert.equal(a.me.cash,200-base+price);assert.deepEqual(a.me.sold,[2]);
  const restored=JSON.parse(JSON.stringify(a.save));
  const b=make();b.validateTransfer(restored);
  assert.throws(()=>b.apply(restored,{op:'wholesale',...sale,rev:restored.step},a.me.savedAt+1));
  assert.equal(a.send('trail',{seal:p.origin}).trail.moves[0].price,price)
 }
});
