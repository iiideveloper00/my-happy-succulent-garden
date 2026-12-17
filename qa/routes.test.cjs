const G=require('../src/model'),assert=require('node:assert/strict'),test=require('node:test');
const original=crypto.getRandomValues;
const valid=s=>assert(G.valid(JSON.parse(JSON.stringify(s))));
function prepare(sp,size=4){
 const s=G.initial(),p=G.birth(s,G.flora[sp].kind,-1,0,'QA',size);
 Object.assign(p,{sp,look:492,site:2,guard:true,pot:2});
 return {s,p}
}
test('Every dual-route specimen retains species, original crown gaps, leaf identity, independent water and progress',()=>{
 try{
  for(const sp of [0,1,3,4,5,69])for(const cutting of [false,true]){
   const events=new Set();
   for(let seed=0;seed<50;seed++){
    crypto.getRandomValues=a=>a.fill(seed);
    const {s,p}=prepare(sp),kind=p.kind,waterAt=Date.now();
    const start=a=>{assert(G.timed(s,p,a,waterAt),a+' '+sp);valid(s)};
    p.missing=[1];start('water');const due=p.due;
    assert(G.canTake(s,p)&&G.canTop(s,p));start(cutting?'snip:50':'pluck:0');
    assert.equal(p.kind,kind);assert.equal(G.species(p),sp);assert.equal(p.waterDue??p.due,due);
    if(p.phase!=='dry'){assert(!cutting);events.add('wound');continue}
    if(cutting)assert.equal(G.afterCut(p).top,'fresh');
    G.sync(s,p.due);assert.equal(p.phase,'tray');valid(s);
    if(cutting&&G.topTrouble(p)){events.add('wound');assert(!G.timed(s,p,'tray',waterAt+360000));continue}
    assert(G.timed(s,p,'tray',waterAt+360000));const t=p.due;
    G.sync(s,t);valid(s);
    if(p.phase!=='rooted'){events.add('lost');continue}
    if(!cutting){G.sync(s,p.due);assert.equal(p.phase,'bud')}
    assert(G.timed(s,p,'pot',t+1080000));valid(s);const child=G.by(s,p.offspring[0]);assert(child);
    events.add('ok');assert.equal(G.species(child),sp);assert.equal(child.kind,kind);
    if(cutting){
     assert.equal(child.look,492);assert.deepEqual(child.missing,[1]);assert.equal(p.phase,'stump');
     for(let retry=0;G.baseTrouble(p)&&retry<2;retry++){
      assert(G.timed(s,p,'wound:trimBase',t+1080000+retry*360000));G.sync(s,G.afterCut(p).until);valid(s)
     }
     assert(!G.baseTrouble(p));G.sync(s,p.due);assert.equal(p.phase,'shoot');G.sync(s,p.due);
     if(p.phase==='choice')assert(G.timed(s,p,'keep',t+12000000));
     assert.equal(p.phase,'idle');assert(!p.method);assert.equal(p.kind,kind);assert.equal(p.missing,undefined)
    }else{assert(!G.leaves(p).includes(0));assert.equal(p.phase,'idle');assert(!p.method)}
    valid(s)
   }
   assert.equal(events.size,3,'missing branch '+sp+' '+cutting+' '+[...events])
  }
 }finally{crypto.getRandomValues=original}
});
test('Single and batch leaf trays can coexist on the same topped species. No accidental re-cut.',()=>{
 try{
  crypto.getRandomValues=a=>a.fill(492);
  const {s,p}=prepare(0,8);p.look=492;
  assert(G.timed(s,p,'pluck:0',100));
  assert(G.timed(s,p,'pluck:1,2,3',101));assert.equal(p.pending.length,1);valid(s);
  assert(!G.timed(s,p,'snip:50',105));assert(G.timed(s,p,'nextBatch',109));assert.equal(G.route(p),1);
  G.sync(s,400000);assert.equal(p.phase,'tray');assert.equal(p.pending[0].phase,'tray');valid(s)
 }finally{crypto.getRandomValues=original}
});
test('No species changes, and every pickable leaf ID is unique for all 74 profiles',()=>{
 for(let sp=0;sp<G.flora.length;sp++){
  const {s,p}=prepare(sp);
  for(let j=0;j<25;j++){
   const ids=G.leaves(p);assert.equal(new Set(ids).size,ids.length);
   assert(!ids.some(id=>!Number.isSafeInteger(id)));
   if(G.profile(p).locked){assert(!G.canTake(s,p));assert(!G.canTop(s,p))}
   G.growLeaves(p)
  }
 }
});
test('Capped and depleted flowering plants do not award duplicates',()=>{
 const {s,p}=prepare(69,7);p.bloom='spent';s.goods.fill(0);assert(!G.act(s,p,'savePup'));
 assert(!G.canTop(s,p));assert(!G.canTake(s,p));assert(!G.ready(p));assert(!G.giant(p));
 assert(G.act(s,p,'reusePup'));assert(!G.act(s,p,'reusePup'));assert.equal(p.size,1);valid(s)
});
