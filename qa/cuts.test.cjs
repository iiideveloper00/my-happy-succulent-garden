const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model'),clone=s=>JSON.parse(JSON.stringify(s));
test('Controlled demonstration: a damaged cut, a viable crown and excess moisture. Save the mother even after both failures.',()=>{
 for(const [level,bed,end] of [[85,'airy','wound'],[50,'airy','rooted'],[50,'wet','decay'],[15,'airy','failed']]){
  let s=G.initial();Object.assign(s,{practice:true,cutsDemo:true,breeding:true});let p=s.plants[0];
  assert(G.act(s,p,'snip:'+level));let r=G.latestCut(p);assert.equal(r.level,level);
  assert.equal(r.step,'dry');assert.equal(r.after.top,'fresh');assert.equal(r.after.bottom,'fresh');assert(G.act(s,p,'clock'));
  if(end!=='wound'){
   if(bed==='wet')assert(G.act(s,p,'bed:wet'));
   assert(G.act(s,p,'tray'));assert(!G.act(s,p,'bed:airy'));assert(G.act(s,p,'clock'))
  }
  assert.equal(r.step,end);assert(G.cutDetails(r).why);if(end==='failed')assert(G.cutDetails(r).why.includes('沒有額外病因'));
  assert(G.valid(s));s=clone(s);p=s.plants[0];
  if(end==='rooted'){assert(G.act(s,p,'pot'));assert.equal(G.latestCut(p).step,'saved')}
  if(end!=='rooted'){
   assert.equal(p.phase,'tray');assert(G.topTrouble(p));assert(!G.act(s,p,'tray'));
   assert(G.act(s,p,'wound:finishTop'));assert(!G.act(s,p,'wound:finishTop'))
  }
  assert.equal(p.phase,'stump');assert(G.act(s,p,'clock'));assert(G.act(s,p,'clock'));
  assert.equal(p.heads,level<25?3:5);assert(G.valid(s))
 }
});
test('For 256 ordinary draws, only losses changed by watering are attributed to water. First decision survives clock + reload.',()=>{
 const t=1800000000000;
 const choices=new Set();
 for(let i=0;i<256;i++){
  const s=G.initial();s.epoch=t;const p=s.plants[0];Object.assign(p,{method:'top',phase:'tray',level:50,cutHeight:.29,cutNodes:6,seed:i,variant:true});
  p.cutNotes=[{level:50,sp:0,size:4,heads:1,flush:0,stretch:0,missing:[],burnt:[],wound:6,root:80,bed:'airy',step:'tray'}];
  const pair=[s,clone(s)].map((garden,k)=>{
   let q=garden.plants[0];
   if(k)assert(G.timed(garden,q,'bed:wet',t));
   assert(G.timed(garden,q,'tray',t));assert(!G.timed(garden,q,'bed:airy',t));
   const due=q.due;G.sync(garden,due-5);assert.equal(q.phase,'root');
   garden=clone(garden);q=garden.plants[0];G.sync(garden,due);assert(G.valid(garden));return G.latestCut(q).step
  });
  const outcome=pair.join(' → ');choices.add(outcome);
  assert(['rooted → rooted','rooted → decay','failed → failed'].includes(outcome),outcome)
 }
 assert.equal(choices.size,3)
})