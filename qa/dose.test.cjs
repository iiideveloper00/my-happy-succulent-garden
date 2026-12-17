'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../src/model.js'),fixture=require('./water-fixture.cjs');
const garden=()=>fixture(G,1,false);

test('按住的時間只控制給水，沒有改變花園時鐘',()=>{
 for(const tool of ['hose','can']){
  const s=garden(),p=s.plants[0],before=s.epoch;
  const a=G.pourPlan(p,tool,130),b=G.pourPlan(p,tool,1250),c=G.pourPlan(p,tool,9000);
  assert(a.amount<b.amount&&b.amount<c.amount);
  assert.equal(c.band,'pool');assert.equal(before,s.epoch)
 }
});
const give=(s,p,ms,tool='hose',t=s.epoch)=>G.timed(s,p,`irrigate:${tool}:ms:${ms}`,t);
test('短按只潤表土，不長新葉。補水須用原始期限，過期與重送不算',()=>{
 const s=garden(),p=s.plants[0],old=[p.size,p.cycles,p.flush],start=s.epoch;
 assert(give(s,p,300));assert(G.valid(s));assert(G.canFinishPour(p));assert.equal(p.dose.amount,13);
 const one=structuredClone(s),a=one.plants[0],due=p.due;G.sync(one,due);
 assert.equal(a.wet,0);assert.deepEqual([a.size,a.cycles,a.flush],old);assert(!a.dose);assert(G.valid(one));
 const command=`irrigate:can:ms:3000:add:${due}`;
 assert(!G.timed(s,p,command+'1',start));assert(!G.timed(s,p,command,due));assert(!G.timed(s,p,command.replace('can','hose'),start));
 assert(G.timed(s,p,command,start+1));assert(!G.timed(s,p,command,start+2));assert.equal(p.dose.amount,82);
 assert(p.due>due);assert(G.valid(s));assert(!G.canFinishPour(p));
 G.sync(s,p.due);assert.equal(p.cycles,old[1]+1);assert(G.valid(s));
});
test('泡盆入水、重開、提起分開保存。只按花園時鐘計時，一次只能泡一盆',()=>{
 let s=fixture(G,2,false),[p,q]=s.plants,t=s.epoch;
 assert(G.timed(s,p,'irrigate:basin:in',t));assert(G.valid(s));
 assert(!G.timed(s,q,'irrigate:basin:in',t));assert(!G.timed(s,p,'water',t));
 assert(G.saleBlock(p));assert(!G.canTake(s,p));assert(!p.due);assert(!p.dose);
 s=JSON.parse(JSON.stringify(s));p=s.plants[0];G.sync(s,t+6900);assert.equal(p.dipAt,t);
 assert(!G.timed(s,p,'irrigate:basin:out',t-1));assert(G.timed(s,p,'irrigate:basin:out',t+8200));
 assert.equal(p.dose.ms,8200);assert.equal(p.dose.amount,82);assert(!p.dipAt);
 assert(!G.timed(s,p,'irrigate:basin:out',t+9000));assert.equal(p.log.filter(x=>x.startsWith('泡盆 · ')).length,1);
 assert(G.valid(s));assert(G.canTake(s,p));assert(G.canTop(s,p));
});
test('回乾受水量影響，顯示與結算的積水界線一致，及時排水能化解風險',()=>{
 for(const pot of [0,1,2])for(const mix of [0,1,2])for(const shell of [0,1]){
  const s=garden(),p=s.plants[0],t=s.epoch;Object.assign(p,{pot,mix,shell,size:pot===0?2:4});
  const limit=G.poolLimit(p);assert.equal(G.waterBand(p,limit),'pool');assert.equal(G.waterBand(p,limit-1),'heavy');
  const d=G.pourPlan(p,'can',50000);assert.equal(d.amount,200);
  if(G.wateringReason(s,p,t))continue;
  assert(give(s,p,50000));assert.equal(p.wet,2);assert.equal(p.floodDue,G.waterDeadline(p));assert(G.valid(s));
  const last=p.floodDue;assert(!G.timed(s,p,'water',last-1));assert(G.timed(s,p,'drain',last-1));assert(!G.timed(s,p,'drain',last-1));
  G.sync(s,last);assert(!p.rot);assert(!p.floodDue);assert.equal(p.wet,1);assert(p.due>last);assert(G.valid(s));
 }
 const s=garden(),clone=structuredClone(s),a=s.plants[0],b=clone.plants[0];assert(give(s,a,1750));assert(give(clone,b,2700));
 assert(b.due>a.due);assert.equal(G.waterBand(b,b.dose.amount),'heavy');
});
test('濕盆再澆按剩餘水量計算。禁止拿舊期限重送，不重複結算成長',()=>{
 for(const first of ['water','irrigate:hose:ms:1940']){
  const s=garden(),p=s.plants[0],t=s.epoch;s.roomOnly=true;
  assert(G.timed(s,p,first,t));const due=p.due,cycle=p.cycles;
  const action=`irrigate:can:ms:300:again:${due}`;
  const init=G.retained(p,t+10);assert(init>=70);
  assert(G.canRewater(s,p,t+10));assert(!G.canRewater(s,p,due));
  for(const bad of [action+'4',action.replace('can','hose'),action.replace('again','add')])assert(!G.timed(s,p,bad,t+10));
  assert(!G.timed(s,p,action,due));
  const fresh=structuredClone(s),other=fresh.plants[0];
  assert(G.timed(s,p,action,t+10));assert.equal(p.dose.amount,init+7);
  assert.equal(p.wet,1);assert(p.due>due);assert(!G.timed(s,p,action,t+11));assert(!p.floodDue);
  assert(G.valid(s));G.sync(s,p.due);assert.equal(p.cycles,cycle+1);
  assert(G.timed(fresh,other,action,due-1));assert(other.dose.amount<70);assert(!G.sipPot(other));
  assert(other.due>due);assert(G.valid(fresh));G.sync(fresh,other.due);assert.equal(other.cycles,cycle+1)
 }
});
test('只有細嘴壺可刻意再澆。再澆過量能排水',()=>{
 const s=garden(),p=s.plants[0],t=s.epoch;s.roomOnly=true;
 assert(give(s,p,190));assert(!G.canRewater(s,p,t));assert(!G.timed(s,p,`irrigate:can:ms:3500:again:${p.due}`,t+1));
 assert(G.timed(s,p,`irrigate:can:ms:3400:add:${p.due}`,t+2));const first=p.due;
 assert(!G.timed(s,p,'irrigate:hose:ms:4000',t+3));
 assert(G.timed(s,p,`irrigate:can:ms:4300:again:${first}`,t+5));
 assert.equal(p.wet,2);assert(p.floodDue&&!p.due);assert(G.valid(s));
 assert(G.timed(s,p,'drain',t+6));assert(G.valid(s));assert(!p.floodDue&&!p.rot)
});
test('連線花園從工作室再澆也有排水期限，舊的濕盆待玩家操作才啟用',()=>{
 for(const first of ['water','irrigate:hose:ms:1530']){
  const s=garden(),p=s.plants[0],t=s.epoch;s.roomOnly=true;
  assert(G.timed(s,p,first,t));assert.equal(p.wet,1);assert(!p.floodDue);
  const old=structuredClone(s);G.sync(old,t+2);assert(!old.plants[0].floodDue);
  assert(G.timed(s,p,'water',t+4));assert.equal(p.wet,2);assert(p.floodDue>t+4);assert(!p.due);
  assert(G.valid(s));assert(!G.timed(s,p,'water',t+5));
  const bad=structuredClone(s);bad.plants[0].dose.amount=135;assert(!G.valid(bad));
  const due=G.waterDeadline(p);assert(G.timed(s,p,'drain',due-1));
  assert(!p.floodDue);assert(!p.dose);assert(!G.timed(s,p,'drain',due));
  G.sync(s,due);assert(!p.rot);assert.equal(p.wet,1);assert(G.valid(s))
 }
});
test('忘記提盆和久積水各自只結算一次，能自然退水或根腐。可隔離、換土與複查',()=>{
 for(const bath of [false,true]){
  const seen=new Set();
  for(let look=1;look<=120&&seen.size<2;look++){
   const s=garden(),p=s.plants[0],t=s.epoch;p.look=look;
   assert(bath?G.timed(s,p,'irrigate:basin:in',t):give(s,p,5000));
   const due=G.waterDeadline(p);assert(due>t);G.sync(s,due-1);assert(!p.rot);
   const copy=structuredClone(s);G.sync(s,due);G.sync(copy,due);
   assert.deepEqual(p,copy.plants[0]);assert(!p.floodDue);assert(!p.dipAt);assert(G.valid(s));
   const n=p.log.length;G.sync(s,due+1);assert.equal(p.log.length,n);
   seen.add(!!p.rot);
   if(p.rot){
    const act=(a,x=due)=>G.timed(s,p,'clinic:'+a,x);
    assert.equal(p.rot,1);assert(G.saleBlock(p));assert(act('see:3'));assert(act('hold'));
    for(const i of [0,1,2])act('see:'+i);
    assert(!act('replace'));assert(G.supply(s,1));assert(G.supply(s,2));
    assert(act('replace'));const later=p.exam.until;assert(later>due);G.sync(s,later);
    for(const i of [0,1,2,3])act('see:'+i,later);
    assert(act('close',later));assert(!p.rot);assert.equal(p.lastExam.kind,'root');assert(G.valid(s))
   }else{assert.equal(p.wet,1);assert(p.due>due)}
  }
  assert.equal(seen.size,2)
 }
});
test('畸形給水指令與不一致的存檔不能覆蓋盆況',()=>{
 const s=garden(),p=s.plants[0],original=structuredClone(s);
 for(const bad of ['can:23','hose:ms:000','can:ms:1.5','hose:ms:-40','can:ms:60001','can:ms:32:add:1','basin:ms:4000','hose:ms:10:cash:600','basin:out','can:ms:4\n']){
  assert(!G.timed(s,p,'irrigate:'+bad,s.epoch),bad);assert.deepEqual(s,original)
 }
 assert(give(s,p,1000));const copy=structuredClone(s);
 p.dose.amount=NaN;assert(!G.valid(s));p.dose.amount=400;assert(!G.valid(s));
 copy.plants[0].dipAt=s.epoch;assert(!G.valid(copy))
});
for(const [roll,outcome] of [[0,'dry'],[15,'idle']])test('澆後拔葉，'+(outcome==='dry'?'完整葉基另計傷口時間':'破損葉基不進育苗盤')+'，回乾不給輕澆獎勵',ctx=>{
 const s=garden(),p=s.plants[0],t=s.epoch,before=p.cycles;
 assert(give(s,p,400));const due=p.due;
 // Restrict the controlled branch to this test. The original drip timer
 // stays on the mother if a damaged base yields no new propagation task.
 ctx.mock.method(crypto,'getRandomValues',arr=>arr.fill(roll));
 assert(G.timed(s,p,'pluck:'+G.leaves(p)[0],t+1));assert.equal(p.phase,outcome);
 if(outcome==='dry')assert.equal(p.waterDue,due);
 else {assert.equal(p.due,due);assert.equal(p.waterDue,undefined);assert(!p.trayIds?.length)}
 assert(G.valid(s));G.sync(s,due);assert.equal(p.cycles,before);assert.equal(p.wet,0);assert(!p.dose);assert(G.valid(s))
});
