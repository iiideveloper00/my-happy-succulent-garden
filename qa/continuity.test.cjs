const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model.js');
const t=1800000000000;
function fixed(seed,fn){const old=crypto.getRandomValues;try{crypto.getRandomValues=a=>a.fill(seed);return fn()}finally{crypto.getRandomValues=old}}
test('The hand-selected crown and its nursery preview preserve markings, grade and existing wounds with or without a gene card',()=>{
 for(const sp of [0,1,3,4,5,69]){
  for(const gene of [undefined,{tier:2,hue:3,form:1,stripe:2,code:37823,gen:2}]){
   const s=G.initial(),q=s.plants[0];Object.assign(s,{breeding:true,epoch:t,practice:true});
   Object.assign(q,{kind:G.flora[sp].kind,sp,gene,look:1128,flush:3,missing:[4],burnt:[1],scar:1,morph:G.forms[sp]});
   const info=G.seedlingInfo({...q,seed:2,variant:true},0,'top');
   assert.equal(info.look,q.look);assert.deepEqual(info.gene,gene);
   fixed(3,()=>assert(G.act(s,q,'snip:50')));
   if(q.phase!=='dry')throw Error('fixture requires an undamaged cut');
   assert(G.act(s,q,'clock'));assert(G.act(s,q,'tray'));
   for(let i=0;i<100;i++){
    const variant=structuredClone(s),mother=variant.plants[0];mother.seed=i;
    assert(G.act(variant,mother,'clock'));
    if(mother.phase!=='rooted')continue;
    assert(G.act(variant,mother,'pot'));
    const top=variant.plants.at(-1);assert.equal(top.look,1128);
    assert.deepEqual(top.gene,gene);if(gene)assert.notStrictEqual(top.gene,mother.gene);
    assert.deepEqual(top.missing,[4]);assert.deepEqual(top.burnt,[1]);assert.equal(top.morph,G.forms[sp]);assert.equal(top.flush,3);
    assert.equal(G.species(top),sp);assert(G.valid(variant))
   }
  }
 }
});
test('Same side shoots keep the same rooting draw and patterns regardless of order of selection. Older batches retain their original draw.',()=>{
 for(let seed=0;seed<80;seed++){
  function split(order,legacy=false){
   const s=Object.assign(G.initial(),{epoch:t,breeding:true}),p=s.plants[0];
   Object.assign(p,{heads:5,size:5,pot:1,look:302});
   fixed(seed,()=>assert(G.act(s,p,'branches:'+order.join(','))));
   if(legacy)delete p.rollByHead;
   for(const a of ['clock','tray','clock'])assert(G.act(s,p,a),a);
   if(p.phase==='splitready')assert(G.act(s,p,'pot'));
   assert(G.valid(s));return s.plants.slice(5).map(q=>[q.branchFrom,q.look,q.gene]).sort((x,y)=>x[0]-y[0])
  }
  const a=split([4,0,1]),b=split([1,4,0]);assert.deepEqual(a,b);
  if(seed===1){assert.deepEqual(a.map(q=>q[0]),[1,4]);assert.deepEqual(split([4,0,1],true).map(q=>q[0]),[0])}
 }
});
test('The lower node list is not refilled by another cut on a single recovered crown.',()=>{
 const s=G.initial(),p=s.plants[0];Object.assign(p,{size:4,level:35,cutHeight:.29,cutNodes:6,stripped:[1]});
 const before=G.basal(p);assert.deepEqual(before,[0,2,3]);assert.deepEqual(G.lowerLeaves(p),before);
 fixed(3,()=>assert(G.act(s,p,'snip:75')));assert.deepEqual(G.basal(p),before);assert(G.valid(s))
})