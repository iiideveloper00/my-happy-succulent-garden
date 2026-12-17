'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),G=require('../src/model.js'),{returningHarness}=require('./market-memory.cjs');
const T=1800000000000,clone=s=>JSON.parse(JSON.stringify(s));
test('Every stroke, the loose root, and payment survive a rejoin. No repeat payout from replay, multiple joins, clock boost or changing game days',async()=>{
 const m=returningHarness(),a=m.player(1);const room=await a.send('join'),cash=room.me.cash;
 const cmd=(step,index,extra={})=>({id:0,step,index,...extra}),bed=()=>a.data.me.handBed?.pot;
 assert.equal(G.choreState(a.data.me,T),'open');
 for(const q of [cmd('start',1),cmd('start',undefined,{id:1}),cmd('pull',1),cmd('start',undefined,{pay:230}),cmd('finish')])await a.send('handWeed',q,409);
 await a.send('handWeed',cmd('start'));assert.equal(bed().grass.length,5);
 await a.send('handWeed',cmd('start'),409);
 const id=bed().grass.find(n=>G.grassHard(bed(),n));
 await a.send('handWeed',cmd('pull',id),409);await a.send('handWeed',cmd('loosen',id));await a.send('handWeed',cmd('loosen',id),409);
 const left=clone(bed());await a.send('join');assert.deepEqual(bed(),left);
 await a.send('handWeed',cmd('pull',id));await a.send('handWeed',cmd('pull',id),409);
 while(bed().grass.length>1){
  const i=bed().grass[0];await a.send('handWeed',cmd(G.grassHard(bed(),i)?'loosen':'pull',i));assert.equal(a.data.me.cash,cash)
 }
 const last=bed().grass[0];
 if(G.grassHard(bed(),last))await a.send('handWeed',cmd('loosen',last));
 const receipt='ab452816'.repeat(4),once=cmd('pull',last,{receipt,rev:a.data.me.rev});
 const paid=await a.send('handWeed',once);assert.equal(paid.me.cash,cash+G.shiftPay);assert(!bed());
 assert.equal((await a.send('handWeed',once)).me.rev,paid.me.rev);await a.send('handWeed',cmd('pull',last),409);
 m.advance(G.dayMs+1);const back=await a.send('join',{checkReceipt:receipt});assert(back.confirmed);assert.equal(back.me.cash,cash+G.shiftPay);
 assert.equal(G.choreState(back.me,back.now),'paid');await a.send('handWeed',cmd('start'),409);
 assert.equal(back.me.ledger.filter(r=>r.amount===G.shiftPay).length,1);
 m.advance(86400000);await a.send('join');assert.equal(G.choreState(a.data.me,a.data.now),'open');
 await a.send('handWeed',cmd('start'));assert.equal(bed().grass.length,5);assert.equal(a.data.me.cash,cash+G.shiftPay)
});
test('Outdoor pots get a bounded visit, not a backlog on return. Only a real unlisted pot can be weeded and the personal task pays nothing',()=>{
 const s=Object.assign(G.initial(T),{roomOnly:true,epoch:T,breeding:true});
 s.plants.forEach(q=>q.site=2);
 const p=s.plants[1],cash=s.cash;p.site=1;
 G.sync(s,T);assert.equal(G.weeds(p).length,0);
 const t=T+G.dayMs*28;G.sync(s,t);assert.equal(G.weeds(p).length,1);
 G.sync(s,t+1);assert.equal(G.weeds(p).length,1);assert.equal(s.plants.flatMap(G.weeds).length,1);
 const act={id:p.id,index:p.grass[0],step:'pull'};
 for(const props of [{offer:{}},{dipAt:t},{exam:{}},{park:[1,5]}]){
  const copy=clone(s);Object.assign(G.by(copy,p.id),props);
  assert(!G.handWeed(copy,act,t))
 }
 assert(!G.handWeed(s,{...act,id:s.plants[0].id},t));assert(G.handWeed(s,act,t));assert.equal(s.cash,cash);
 assert(!G.handWeed(s,act,t));assert.equal(p.pulled,1);assert(G.valid(clone(s)))
});
test('A new neighbour job may be resumed across Taipei midnight but cannot be paid twice in the same day',()=>{
 const s=Object.assign(G.initial(T),{roomOnly:true,epoch:T}),start={step:'start',id:0};
 assert(G.handWeed(s,start,T));const t=T+86400000;
 assert(!G.handWeed(s,start,t));assert.equal(G.choreState(s,t),'resume');
 while(s.handBed.pot){
  const q=s.handBed.pot,n=q.grass[0];assert(G.handWeed(s,{step:G.grassHard(q,n)?'loosen':'pull',index:n,id:0},t))
 }
 assert.equal(G.choreState(s,t),'paid');assert(!G.handWeed(s,start,t));assert(G.valid(s))
});
