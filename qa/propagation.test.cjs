const assert=require('node:assert/strict'),test=require('node:test'),G=require('../src/model');
const T=1800000000000,copy=x=>JSON.parse(JSON.stringify(x));
function run(seed,callback){
 const original=crypto.getRandomValues;
 try{crypto.getRandomValues=a=>a.fill(seed);return callback()}finally{crypto.getRandomValues=original}
}
function take(seed,k=6){
 const s=Object.assign(G.initial(),{epoch:T,breeding:true}),p=s.plants[1];p.guard=true;
 const ids=G.leaves(p).slice(0,k);
 assert(run(seed,()=>G.timed(s,p,'pluck:'+ids.join(','),T)));
 assert(G.valid(s));
 return {s,p,ids}
}
function verify(s,p,r){
 assert(G.valid(copy(s)));assert(r);
 assert.deepEqual([...r.broken,...r.lost,...r.planted.map(a=>a[0])].sort((a,b)=>a-b),r.ids.slice().sort((a,b)=>a-b));
 for(const [id,q] of r.planted){
  const child=G.by(s,q);assert.equal(child.parent,p.id);assert(p.offspring.includes(q));
  if(r.kind==='head')assert.equal(child.branchFrom,id);
  if(r.kind==='leaf')assert(child.reason.includes(G.labelLeaf(id)))
 }
}
test('Individual leaf, six at once, incomplete bases, non-rooting and potted children are accounted for once. Older trays remain loadable.',()=>{
 let intact=0,broken=0,unrooted=0,partial=0,allFail=0;
 for(let i=0;i<100;i++){
  const {s,p,ids}=take(i,i<45?1:6);
  const r=p.slip||p.growNotes[0];assert.deepEqual(r.ids,ids);
  assert.deepEqual(r.thin,ids.filter(x=>G.thin(p,x)));
  const initial=copy(s);delete initial.plants[1].slip;delete initial.plants[1].growNotes;assert(G.valid(initial));
  intact+=r.ids.length-r.broken.length;broken+=r.broken.length;
  if(p.slip){
   G.sync(s,T+360000);assert(G.timed(s,p,'tray',T+360000));
   G.sync(s,T+3600000);assert(G.valid(s));
   if(p.slip){
    assert.equal(p.phase,'bud');assert(r.tested);
    if(G.benchCount(p)>1){assert(G.timed(s,p,'potOne',T+3600000));assert.equal(r.planted.length,1);assert(G.valid(s));partial++}
    assert(G.timed(s,p,'pot',T+3600000));
   }else allFail++
  }
  unrooted+=r.lost.length;assert(!p.slip);assert.equal(p.growNotes.length,1);assert.deepEqual(p.growNotes[0],r);
  verify(s,p,r);const before=copy(s.goods);G.sync(s,T+3601000);assert(!G.timed(s,p,'pot',T+3601000));assert.deepEqual(s.goods,before)
 }
 assert(intact&&broken&&unrooted&&partial&&allFail)
});
test('Sibling batches stay on separate clocks. A hidden failure or partial loss cannot overwrite the front slip. Six archived batches kept.',()=>{
 const {s,p}=take(492,3);
 assert(p.slip);const id0=p.slip.ids[0];G.sync(s,T+360000);assert(G.timed(s,p,'tray',T+360000));
 const ids=G.leaves(p).slice(0,3);
 assert(run(203,()=>G.timed(s,p,'pluck:'+ids.join(','),T+420000)));assert(G.valid(s));assert.equal(p.pending[0].slip.ids[0],id0);
 G.sync(s,T+850000);assert(G.timed(s,p,'tray',T+850000));
 assert.deepEqual(p.slip.ids,ids);assert(G.timed(s,p,'nextBatch',T+850000));assert.equal(p.slip.ids[0],id0);
 G.sync(s,T+4110000);assert(G.valid(copy(s)));
 while(p.phase==='bud')assert(G.timed(s,p,'pot',T+4110000));
 assert.equal(p.growNotes.length,2);for(const entry of p.growNotes)verify(s,p,entry);
 for(let i=0;i<7;i++){
  const time=T+5000000*(i+1);const id=G.leaves(p)[0];if(id===undefined||G.leaves(p).length<5)break;
  assert(run(11,()=>G.timed(s,p,'pluck:'+id,time)));G.sync(s,time+360000);
  if(p.phase==='tray')assert(G.timed(s,p,'tray',time+360000));
  G.sync(s,time+3600000);if(p.phase==='bud'){
   if(!s.goods[0]){const before=copy(p.slip);assert(!G.timed(s,p,'pot',time+3600000));assert.deepEqual(p.slip,before);assert(G.potKit(s))}
   assert(G.timed(s,p,'pot',time+3600000))
  }
  assert(G.valid(s))
 }
 assert.equal(p.growNotes.length,6)
});
test('A split maps the original head numbers to either a real child or a missed root. An offset failure is not recorded as broken leaf tissue.',()=>{
 let offLost=0,headLost=0;
 for(let i=0;i<40;i++){
  const s=Object.assign(G.initial(),{epoch:T,breeding:true}),p=s.plants[0],q=s.plants[2];p.heads=5;
  assert(run(i,()=>G.timed(s,p,'branches:4,2,0',T)));assert(run(i,()=>G.timed(s,q,'offset',T)));
  G.sync(s,T+720000);assert(G.timed(s,p,'tray',T+720000));assert(G.timed(s,q,'pot',T+720000));
  G.sync(s,T+3000000);if(p.phase==='splitready')assert(G.timed(s,p,'pot',T+3000000));
  for(const v of [p,q])verify(s,v,v.growNotes[0]);
  assert.deepEqual(p.growNotes[0].ids,[4,2,0]);assert.deepEqual(p.headOrder,[1,3]);assert.equal(q.growNotes[0].kind,'offset');
  assert.deepEqual(q.growNotes[0].broken,[]);offLost+=q.growNotes[0].lost.length;headLost+=p.growNotes[0].lost.length
 }
 assert(offLost>0&&headLost>0)
});
test('Malformed history, forged HTML, duplicate outcomes and missing ids cannot be imported.',()=>{
 const {s}=take(492);
 for(const modify of [r=>r.kind='<b>',r=>r.ids.push(r.ids[0]),r=>r.lost.push(100000000),r=>r.planted.push([r.ids[0],-1]),r=>r.planted.push([r.ids[0],'<b>']),r=>r.foreign='true']){
  const plan=copy(s);modify(plan.plants[1].slip);assert(!G.valid(plan))
 }
});