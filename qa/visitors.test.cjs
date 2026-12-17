const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const T=1800000000000,day=8640000,clone=s=>JSON.parse(JSON.stringify(s));
// Run cash/stock assertions with the live game's budget. Switch back to the fixed
// visitor fixture only to inject the documented one-off incident.
function paidAction(s,p,a,t){
 const {practice,visitDemo,goals}=s;delete s.visitDemo;delete s.practice;
 try{return G.act(s,p,a,t)}finally{Object.assign(s,{practice,visitDemo});if(!goals)delete s.goals;else s.goals=goals}
}
function scene(which){
 const s=Object.assign(G.initial(),{practice:true,visitDemo:true,breeding:true}),p=s.plants[1];
 Object.assign(p,{look:8203,sp:1,site:1,flush:which==='dry'?4:0});return {s,p}
}
test('The same wind-dropped leaf can rot on wet ground or root in a separate tray. No duplicate pot, spend or sale.',()=>{
 const {s,p}=scene();assert(G.act(s,p,'visit:wind',T));assert(G.valid(s));assert(p.tipped);
 const leaf=p.loose[0];assert(leaf.onFloor&&leaf.wet);assert(p.missing.includes(leaf.leaf));
 assert(!G.leaves(p).includes(leaf.leaf));assert(!G.listable(p));assert.equal(G.quote(p),0);
 const same=clone(s),q=same.plants[1];
 const doA=a=>{assert(G.act(s,p,'loose:'+a+':1',T),a);assert(G.valid(clone(s)))};
 doA('wait');assert.equal(leaf.step,'rot');assert(!G.act(s,p,'loose:pot:1',T));assert(!G.act(s,p,'loose:pick:1',T));
 doA('clear');assert(!G.act(s,p,'loose:clear:1',T));
 const before=same.goods.slice();
 for(const step of ['pick','wait','plant','wait','wait']){
  assert(G.act(same,q,'loose:'+step+':1',T),step);assert(G.valid(clone(same)))
 }
 assert.equal(q.loose[0].step,'bud');assert.equal(q.loose[0].leaf,leaf.leaf);
 same.goods[1]=0;assert(!paidAction(same,q,'loose:pot:1',T));assert.equal(q.loose[0].step,'bud');
 same.goods[1]=before[1];assert(paidAction(same,q,'loose:pot:1',T));assert(!paidAction(same,q,'loose:pot:1',T));
 assert.deepEqual(same.goods,before.map((a,i)=>a-(i<3)));const child=same.plants.at(-1);
 assert.equal(child.parent,p.id);assert.equal(G.species(child),1);assert.deepEqual(child.fromLoose,{cause:'wind',leaf:leaf.leaf});
 assert(G.valid(clone(same)))
});
test('An old, already dried blade does not regenerate when it falls. Broken and unsupported leaves can only be cleared.',()=>{
 for(const [name,variant] of [['dry','dryLeaf'],['dog','broken'],['cat','unverified']]){
  const {s,p}=scene(name);if(variant==='unverified')Object.assign(p,{kind:2,sp:2});
  assert(G.act(s,p,'visit:'+name,T));
  const r=p.loose.find(r=>r.step===variant);assert(r,variant);
  for(const cmd of ['plant','pick','pot','wait'])assert(!G.act(s,p,'loose:'+cmd+':'+r.id,T));
  assert(G.act(s,p,'loose:clear:'+r.id,T));assert(p.missing.includes(r.leaf));assert(G.valid(s))
 }
});
test('A fence is bought once for one pot, can be put away and reused, may fail, never debits below zero. Protection and cleanup differ.',()=>{
 for(const [actor,blocked] of [['cat',true],['dog',false]]){
  const {s,p}=scene();s.cash=23;assert(!paidAction(s,p,'kit:pets:buy',T));
  assert(!paidAction(s,p,'kit:pets:on',T));assert.equal(s.cash,23);s.cash=24;
  assert(paidAction(s,p,'kit:pets:buy',T));assert.equal(s.cash,0);assert.equal(s.ledger[0].amount,-24);
  assert(!paidAction(s,p,'kit:pets:buy',T));assert(!paidAction(s,p,'visit:hire',T));
  for(const a of ['off','on'])assert(paidAction(s,p,'kit:pets:'+a,T));
  assert(!G.paidFor(s.plants[2],'pets'));assert(G.act(s,p,'visit:'+actor,T));
  assert.equal(p.lastVisit.blocked,blocked);assert.equal(!G.hasLoose(p),blocked);assert(G.valid(s));
  assert.equal(s.ledger.length,1);if(p.tipped)assert(G.act(s,p,'visit:steady',T))
 }
 const {s,p}=scene();s.cash=0;assert(!G.act(s,p,'guard',T));assert(G.act(s,p,'visit:bird',T));assert(p.peck);
 assert(G.act(s,p,'protect',T));assert(!p.peck&&!p.guard);assert.equal(s.cash,0);
 p.guard=true;assert(G.act(s,p,'guard',T));assert(!p.guard);assert(G.act(s,p,'guard',T));assert(p.guard);
});
test('Hired caretaker does not renew, survives a blocked visit, and picks at most one viable blade',()=>{
 let {s,p}=scene();
 assert(paidAction(s,p,'kit:pets:buy',T));assert(paidAction(s,p,'visit:hire',T));assert(!paidAction(s,p,'visit:hire',T));
 assert.equal(s.cash,118);assert(G.act(s,p,'visit:cat',T));assert(p.caretaker&&!p.loose);
 s=clone(s);p=s.plants[1];assert(G.act(s,p,'visit:dog',T));assert(!p.caretaker&&!p.tipped);
 assert.equal(s.cash,118);assert.deepEqual(p.loose.map(l=>l.step),['dry','broken','floor']);
 assert(paidAction(s,p,'visit:help',T));assert.equal(s.cash,112);assert.equal(p.loose.filter(l=>l.step==='dry').length,2);
 assert(G.valid(s))
});
test('10x formal garden: checking again across players or reloading does not re-drop or advance a waiting decision',()=>{
 const kinds=new Set(),results=new Set();
 for(let i=0;i<100;i++){
  const t=T+i,s=Object.assign(G.initial(),{epoch:t,breeding:true}),p=s.plants[1];p.look=8203;
  for(const x of s.plants)x.site=x===p?1:2;
  assert(!G.timed(s,p,'visit:wind',t));G.sync(s,t+2*360000);assert(!p.lastVisit);
  const arrival=t+10*360000;G.sync(s,arrival);assert(G.valid(s));if(!p.lastVisit){results.add('quiet');continue}
  kinds.add(p.lastVisit.cause);assert.equal(s.visits.length,1);const n=p.leafSerial;
  assert.equal(new Set(p.missing).size,n);const other=clone(s);G.sync(other,arrival);G.sync(other,arrival+1000);
  assert.equal(other.visits.length,1);assert.equal(other.plants[1].leafSerial,n);
  const whole=p.loose.find(l=>l.step==='floor');
  if(whole){
   assert.equal(whole.until,arrival+420*6000);assert(!G.timed(s,p,'loose:wait:'+whole.id,arrival));
   const due=whole.until;G.sync(s,due-1);assert.equal(whole.step,'floor');G.sync(s,due);
   results.add(whole.step);
   if(whole.step==='roots'){const next=whole.until;assert.equal(next,due+180*6000);G.sync(s,next);assert.equal(whole.step,'bud')}
   assert(G.valid(s))
  }
 }
 assert.deepEqual([...kinds].sort(),['bird','cat','dog']);for(const x of ['quiet','rot','spent','roots'])assert(results.has(x),x)
});
test('Wind uses the current island day and stays off indoor, listed and recovering specimens. One new incident after a long absence.',()=>{
 for(const setting of ['outside','indoor','offer','exam','cut','rescued']){
  const s=Object.assign(G.initial(),{epoch:T}),p=s.plants[1];
  for(const q of s.plants)q.site=q===p?1:2;
  const t=T+6*day+2*360000;
  if(setting==='indoor')p.site=2;
  if(setting==='offer')p.offer={token:'not-a-real-trade'};
  if(setting==='exam')assert(G.patient(s,p,'meal','outdoor',t));
  if(setting==='cut')assert(G.timed(s,p,'snip:50',t-2000));
  if(setting==='rescued')p.rescued=true;
  G.sync(s,t);assert.equal(s.visits?.length||0,setting==='outside'?1:0,setting);
  if(setting==='outside'){assert.equal(s.visits[0].cause,'wind');assert(p.loose.every(l=>l.wet));G.sync(s,t+4000);assert.equal(s.visits.length,1)}
 }
});