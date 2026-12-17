const G=require('../src/model'),assert=require('node:assert/strict');
function previousMother(passes=1,start=1800000000000){
 const original=crypto.getRandomValues;let t=start;
 try{
  crypto.getRandomValues=buffer=>buffer.fill(0);
  const s=Object.assign(G.initial(t),{focus:1,epoch:t,breeding:true,guide:false}),p=s.plants[0];
  Object.assign(p,{look:59134,guard:true,ink:182632});
  const rows=[];
  for(const n of [147,141,144].slice(0,passes)){
   const a=G.cutAxis(p),before=G.basal(p),preview=G.cutPreview(a,n);
   assert.equal(before.length,a.retained.count);
   assert(G.timed(s,p,G.innerCommand(a,n),t));
   const r=G.latestCut(p);
   assert.equal(r.below,preview.bottom);assert.equal(r.above,preview.top);assert.equal(G.basal(p).length,r.below);
   assert.equal(G.woodLeaves(p).count,before.length);
   assert(G.valid(s));
   rows.push({above:r.above,below:r.below,retained:before.length});
   t=p.due;G.sync(s,t);assert.equal(r.after.top,'firm');assert.equal(r.after.bottom,'firm');
   assert(G.timed(s,p,'tray',t));t=p.due;G.sync(s,t);assert.equal(p.phase,'rooted');
   assert(G.timed(s,p,'pot',t));t=p.due;G.sync(s,t);assert.equal(p.heads,1);
   t=p.due;G.sync(s,t);assert.equal(p.phase,'idle');assert(G.valid(s));
  }
  p.guard=false;return {s,t,rows}
 }finally{crypto.getRandomValues=original}
}
module.exports={previousMother}