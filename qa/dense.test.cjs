'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model'),{returningHarness:marketHarness}=require('./market-memory.cjs');
const T=1800000000000,clone=q=>JSON.parse(JSON.stringify(q)),species=[0,1,3,4,5,69];
function make(sp=0,look=15938,size=4){
 const s=Object.assign(G.initial(T),{epoch:T,breeding:true}),p=s.plants[0];
 Object.assign(p,{sp,kind:G.flora[sp].kind,site:2,adapt:1,look,size,pot:size<3?0:size<6?1:2,guard:true});
 return {s,p}
}
function seeded(seed,fn){
 const old=crypto.getRandomValues;
 try{crypto.getRandomValues=a=>a.fill(seed);return fn()}finally{crypto.getRandomValues=old}
}
function cut(s,p,n=147,seed=203,at=T){
 const axis=G.cutAxis({...p,growing:G.cutProgress(p,at)});assert(axis.span>0,G.species(p)+' '+n);
 const result=G.cutPreview(axis,n);
 assert(seeded(seed,()=>G.timed(s,p,G.innerCommand(axis,n),at)));
 return {axis,result,at,r:G.latestCut(p)}
}
function roundtrip(s,label='restore'){const q=clone(s);assert(G.valid(q),label);return q}
const sorted=ids=>ids.slice().sort((a,b)=>a-b);
const leaves=p=>G.rankLeaves(p,0,p.growing||0).map(l=>l.id);
test('Cutting through a rosette conserves individually identified leaves, shape, tiers, live tips and old dry leaves',()=>{
 let checked=0;
 for(const sp of species)for(const size of [1,4,6])for(const flush of [0,3,8])for(const n of [101,113,125,137,150,163,175,188,199]){
  const {s,p}=make(sp,15938+size+flush,size);p.flush=flush;p.stretch=flush%3;p.blush=.64;
  const living=G.rankLeaves(p).filter(l=>l.stage==='mature');p.burnt=[living[1].id];p.scar=1;p.missing=[living[2].id];
  const before=clone(p),{axis,result,r}=cut(s,p,n,sp+size+flush);
  const desc=JSON.stringify({sp,size,flush,n});
  assert.equal(p.phase,'dry');assert.equal(r.level,n);assert.equal(p.cut,1);assert.equal(r.after.top,'fresh');assert.equal(r.after.bottom,'fresh');
  assert.equal(G.levelAt(axis,G.axisHeight(axis,n)),n,desc);
  assert.equal(G.cutAtRecord(r),result.height);assert.equal(G.stumpHeight(p),result.height);
  const q=G.crownPiece(p),lower=G.lowerCrown(p);
  assert.equal(r.above,result.top);assert.equal(r.below,result.bottom);assert.equal(r.above+r.below,axis.rows.length+axis.nodes.length);
  assert.equal(G.upperNodes(p).length,0);assert.equal(leaves(q).length,result.top);
  const basal=lower?leaves(lower.plant):[];
  assert.deepEqual(sorted(basal),sorted(result.below),desc);assert.deepEqual(sorted(leaves(q).concat(basal)),sorted(leaves(before)),desc);
  assert.equal(G.basal(p).length,result.usable);assert(G.topLeaves(p).length>=2,desc);
  assert.equal(q.look,before.look);assert.equal(q.flush,flush);assert.equal(q.size,size);assert.equal(q.stretch,p.stretch);
  assert(!G.topLeaves(p).includes(p.burnt[0]));assert(!G.basal(p).includes(p.burnt[0]+6));
  const copy=roundtrip(s,desc).plants[0];
  assert.deepEqual(leaves(G.crownPiece(copy)),leaves(q));
  assert.deepEqual(G.basal(copy),G.basal(p));assert(!p.log.some(l=>/莖高 1\d\d%/.test(l)));
  checked++
 }
 assert.equal(checked,486)
});
test('Selection is a preview. Disallow stale geometry, crafted coordinates, crested fans and unsupported species',()=>{
 const {s,p}=make(),axis=G.cutAxis(p),cmd=G.innerCommand(axis,150),old=clone(s);
 for(const invalid of ['snip:150','snip:100','snip:96','snip:inner:25','snip:inner:-1','snip:inner:0:0:0:0',cmd+'0',G.innerCommand(axis,200)])assert(!G.timed(s,p,invalid,T),invalid);
 assert.deepEqual(clone(s),old);
 p.missing=[axis.rows[0].id];assert(!G.timed(s,p,cmd,T));assert.equal(p.cut,0);
 assert(G.timed(s,p,'snip:50',T));assert(!G.timed(s,p,cmd,T));assert.equal(p.level,50);assert(!G.latestCut(p).rise);roundtrip(s);
 const crest=make();crest.p.morph='crest';assert.equal(G.cutAxis(crest.p).span,0);assert(!G.timed(crest.s,crest.p,cmd,T));
 const other=make(2);assert.equal(G.cutAxis(other.p).span,0);assert(!G.timed(other.s,other.p,cmd,T));
 for(const n of [5,15,50,75,95])assert.equal(G.levelAt(axis,G.axisHeight(axis,n)),n);
});
test('The two rescue trays can take different original leaves from the top and mother after a wet cut',()=>{
 for(const sp of species){
  const {s,p}=make(sp,3412);
  assert(G.timed(s,p,'water',T));
  const at=T+150000,{axis,r,result}=cut(s,p,133,203,at);
  assert.equal(r.after.wet,1);assert(result.top>=5);assert.equal(result.top+result.bottom,axis.rows.length+axis.nodes.length);
  const top=G.topLeaves(p)[0],base=G.basal(p).find(i=>i>=6);
  assert.notEqual(base,undefined);assert(!G.topLeaves(p).includes(base-6));
  assert(G.timed(s,p,'topLeaf:'+top,at));assert(!G.timed(s,p,'topLeaf:'+top,at));
  const time=p.due;
  assert(seeded(203,()=>G.timed(s,p,'base:'+base,at+1)));
  const copy=roundtrip(s,sp+' after lower selection').plants[0];
  assert(!G.lowerCrown(copy)?.retained.some(l=>l.id===base-6));assert(!leaves(G.crownPiece(copy)).includes(top));
  assert.equal(copy.loose[0].leaf,top);assert(copy.stripped.includes(base));assert.equal((copy.stalk||copy).due,time);
  assert(!G.timed(s,p,'base:'+base,at+2));
  G.sync(s,time+1);roundtrip(s,sp+' after wet tray progress')
 }
});
test('Actual leaf loss on trimming agrees with the warning. The other side stays unchanged',()=>{
 const actions=new Set();
 for(const sp of species)for(let seed=0;seed<72;seed++){
  const {s,p}=make(sp),{r}=cut(s,p,153,seed);
  G.sync(s,p.due);const t=T+360000;
  for(const top of [false,true]){
   if((top?r.after.top:r.after.bottom)!=='soft')continue;
   const countTop=()=>leaves(G.crownPiece(p)).length+G.upperNodes(p).length;
   const countBase=()=>(G.lowerCrown(p)?.retained.length||0)+G.lowerLeaves(p).length;
   const count=top?countTop:countBase,other=top?countBase:countTop;
   const a=count(),b=other(),predicted=G.trimLeaves(p,top),action=top?'wound:trimTop':'wound:trimBase';
   assert(G.timed(s,p,action,t),sp+' '+seed+' '+action);
   assert.equal(a-count(),predicted,sp+' '+seed+' '+action);assert.equal(b,other());actions.add(action);
   roundtrip(s,'trim '+sp+' '+seed+' '+action);assert(!G.timed(s,p,action,t+1))
  }
 }
 assert.equal(actions.size,2)
});
test('Replant a rooted high cutting, let the mother branch and cut the new crown again without inventing a long stem',()=>{
 for(const sp of species){
  let grown=false;
  for(let seed=0;seed<90&&!grown;seed++){
   const {s,p}=make(sp,3483),{r}=cut(s,p,132,seed);
   G.sync(s,p.due);if(r.after.top!=='firm'||r.after.bottom!=='firm')continue;
   const time=T+360000;assert(G.timed(s,p,'tray',time));const t=p.due;G.sync(s,t);if(p.phase!=='rooted')continue;
   const head=G.crownPiece(p),keep=G.basal(p);
   assert(G.timed(s,p,'pot',t));const top=s.plants.at(-1);
   assert.equal(top.id,r.after.child);assert.equal(top.look,head.look);
   assert.deepEqual(leaves(top),leaves(head));assert(G.stemHeight(top)<.02);
   assert.deepEqual(G.basal(p),keep);roundtrip(s);G.sync(s,p.due);assert.equal(p.phase,'shoot');
   G.sync(s,p.due);if(p.phase==='choice')assert(G.timed(s,p,'keep',t+6000000));
   assert.equal(p.phase,'idle');assert.deepEqual(G.basal(p),keep);roundtrip(s);
   const next=G.cutAxis(top);
   if(next.span){
    const again=G.innerCommand(next,139);
    assert(G.timed(s,top,again,t+6000000));roundtrip(s);
    assert.equal(leaves(G.crownPiece(top)).length+G.lowerCrown(top).retained.length,leaves(head).length)
   }
   grown=true
  }
  assert(grown,'no successful seed for '+sp)
 }
});
test('Isolated market service accepts the same dense cut once and rejects stale or duplicated requests',async()=>{
 const m=marketHarness(),a=m.player(1),b=m.player(2);
 const {room}=await a.send('join');await b.send('join',{room});
 const before=a.data.me.plants[0],axis=G.cutAxis(before),action=G.innerCommand(axis,163);
 await a.send('act',{id:1,action:action+'1'},409);
 await a.send('act',{id:1,action});
 const rec=G.latestCut(a.data.me.plants[0]);assert.equal(rec.above,G.cutPreview(axis,163).top);
 await a.send('act',{id:1,action},409);await a.send('join');await b.send('join');
 assert.equal(a.data.me.plants[0].cut,1);assert.equal(b.data.me.plants[0].cut,0);
 assert.deepEqual(G.latestCut(a.data.me.plants[0]),rec)
});
test('A partially emerging leaf survives a cut while wet and subsequent repotting, even on the next growth cycle',()=>{
 for(const sp of [0,1]){
  let repotted=false;
  for(let seed=0;seed<64&&!repotted;seed++){
   const {s,p}=make(sp,15417);assert(G.timed(s,p,'water',T));
   const time=T+300000,progress=G.cutProgress(p,time);assert(progress>0&&progress<1);
   const {r}=cut(s,p,147,seed,time);
   G.sync(s,time+360000);if(r.after.top!=='firm'||r.after.bottom!=='firm')continue;
   assert(G.timed(s,p,'tray',time+360000));const t=p.due;G.sync(s,t);if(p.phase!=='rooted')continue;
   const q=G.crownPiece(p),before=G.rankLeaves(q,0,q.growing);
   assert(G.timed(s,p,'pot',t));const top=roundtrip(s).plants.at(-1);
   assert.equal(top.carryGrowth,progress);assert.deepEqual(G.rankLeaves(top),before);
   assert.equal(G.cutAxis(q).span,G.cutAxis(top).span);
   const preview=G.rankLeaves(top,0,.5);assert(preview.length>=before.length);assert(preview.at(-1).id>=before.at(-1).id);
   top.carryGrowth=1;const broken=clone(s);broken.plants[broken.plants.length-1]=top;assert(!G.valid(broken));
   repotted=true
  }
  assert(repotted)
 }
})

test('Three rounds of new offset tip cuts keep the older basal tiers and original leaf identities in the same pot',()=>{
 const {previousMother}=require('./branch-fixture.cjs');
 const {s,t,rows}=previousMother(3);
 assert.deepEqual(rows.map(r=>r.below),[27,33,39]);const p=roundtrip(s).plants[0];s.plants[0]=p;
 const id=G.basal(p).find(id=>id>=60000000);assert(Number.isInteger(id));
 assert(seeded(203,()=>G.timed(s,p,'base:'+id,t)));roundtrip(s);
 assert(!G.woodLeaves(p).live.includes(id));assert.equal(G.woodLeaves(p).count,32);
 assert(!G.timed(s,p,'base:'+id,t));assert.equal(G.latestCut(p).below,39);
 const corrupt=clone(s);G.latestCut(corrupt.plants[0]).below++;assert(!G.valid(corrupt))
});
test('A secondary low stem cut also leaves all older layers and admits only its new shoot',()=>{
 const {previousMother}=require('./branch-fixture.cjs');
 const {s,t}=previousMother(1),p=s.plants[0],a=G.cutAxis(p);
 const expected=G.cutPreview(a,50);
 assert.equal(expected.bottom,27);assert(G.timed(s,p,'snip:50',t));
 assert.equal(G.latestCut(p).below,27);assert.equal(G.latestCut(p).above,expected.top);roundtrip(s);
 assert.equal(G.basal(p).length,27);assert.equal(G.woodLeaves(p).count,27)
})