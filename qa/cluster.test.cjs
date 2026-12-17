const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const clone=x=>JSON.parse(JSON.stringify(x)),t=1797450000000;
test('Keep and split a colony later, non-sequential identities survive potting, no duplicate or negative claims',()=>{
 for(const kind of [0,1,3,4,5,69]){
  const s=G.initial(),p=s.plants[0];
  Object.assign(p,{sp:kind,kind:G.flora[kind].kind,heads:5,phase:'choice',method:'top'});
  assert(G.act(s,p,'keep'));assert(G.clusterable(p));
  for(const a of ['branches:','branches:1,1','branches:5','branches:1,-1','branches:0,1,2,3,4','branches:1,3,9']){
   const before=clone(s);assert(!G.act(s,p,a));assert.deepEqual(clone(s),before);
  }
  assert(G.timed(s,p,'branches:4,1,3',t));assert(!G.timed(s,p,'branches:2',t));
  p.seed=3;assert.deepEqual(p.headOrder,[0,2]);G.sync(s,p.due);
  assert(G.timed(s,p,'tray',t+360000));G.sync(s,p.due);
  assert.equal(p.batch,3);assert.equal(G.benchCount(p),3);assert(G.valid(clone(s)));
  s.goods=[1,1,1,0];const saved=clone(s);
  assert(!G.timed(s,p,'pot',t+5000000));assert.deepEqual(clone(s),saved);
  assert(G.timed(s,p,'potOne',t+5000000));assert.equal(p.batch,2);assert.equal(s.goods[0],0);
  assert(!G.act(s,p,'potOne'));s.cash=31;assert(G.potKit(s));assert(!G.potKit(s));
  assert(G.act(s,p,'potOne'));assert.equal(p.batch,1);
  s.cash=16;assert(G.potKit(s));assert.equal(s.cash,0);
  assert(G.act(s,p,'pot'));assert(!G.act(s,p,'pot'));assert(!G.act(s,p,'potOne'));
  assert.deepEqual(s.plants.slice(-3).map(q=>q.branchFrom),[4,1,3]);assert(s.plants.slice(-3).every(q=>q.sp===kind));
  assert.equal(p.heads,2);assert(G.clusterable(p));assert(G.valid(clone(s)));
 }
});
test('Both successes and lost shoots occur. Failed pots cannot return to the tray. Splitting a damp pot preserves its own clock.',()=>{
 const counts=[0,0,0,0];
 for(let i=0;i<240;i++){
  const s=G.initial(),p=s.plants[0];s.epoch=t;
  Object.assign(p,{heads:4,guard:true,site:2});assert(G.timed(s,p,'water',t));const water=p.due;
  assert(G.timed(s,p,'branches:1,2,3',t+1000));assert.equal(p.waterDue,water);p.seed=i;
  G.sync(s,p.due);assert(G.timed(s,p,'tray',p.waterDue-1));G.sync(s,p.due);
  assert.equal(p.cycles,1);counts[p.batch]++;
  if(p.batch)assert(G.timed(s,p,'pot',water+2900000));assert(!G.timed(s,p,'pot',water+2900001));
  assert.equal(p.heads,1);assert.equal(p.phase,'idle');assert(G.valid(clone(s)));
 }
 assert(counts.every(n=>n>0),counts.join(','))
});
test('An offset is a finite shoot. Two healthy cycles only, not overwatering or repeated clicks, renew the option.',()=>{
 const s=G.initial(),p=s.plants[2];p.site=2;p.guard=true;
 assert(G.act(s,p,'offset'));assert(G.act(s,p,'pot'));assert(!G.act(s,p,'offset'));
 for(let i=0;i<2;i++){
  assert(G.act(s,p,'water'));assert(G.act(s,p,'clock'));assert.equal(G.ready(p),i===1)
 }
 assert(G.act(s,p,'repot'));assert(G.act(s,p,'offset'));assert.equal(p.offsetWait,2);assert(G.valid(clone(s)))
});
test('A large leaf propagation tray supports one by one potting with correct kit charges and no duplicated clones',()=>{
 const s=G.initial(),p=s.plants[1];s.breeding=true;
 const ids=G.leaves(p).slice(0,12);
 Object.assign(p,{seed:49,phase:'bud',method:'leaf',trayIds:ids.slice(),missing:ids.slice(),harvest:12,variant:true});
 const free=G.space(s);
 for(let i=0;i<12;i++){
  if(!s.goods[0])assert(G.potKit(s));assert(G.act(s,p,i<11?'potOne':'pot'));
  assert.equal(s.plants.length,6+i);assert.equal(G.space(s),free);assert(G.valid(clone(s)));
 }
 assert.equal(new Set(s.plants.slice(-12).map(q=>q.gene.code)).size,12);
 assert.equal(p.phase,'idle');assert(!G.act(s,p,'pot'));assert.equal(s.cash,86)
});