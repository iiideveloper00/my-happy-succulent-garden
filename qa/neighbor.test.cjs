const assert=require('node:assert/strict'),test=require('node:test'),G=require('../src/model.js');
const T=1770000000000,D=G.dayMs;
test('No money or plants left: a job pays for one common plant. No double pay across reload or switching days mid-job',()=>{
 let s=G.initial();s.epoch=T;s.cash=0;s.plants=[];
 assert(G.valid(s));let q=G.startShift(s,T);assert(q);
 assert.equal(G.grassReport(q)[2],2);
 let id=q.grass[2];assert.equal(G.tend(s,q,id,T),'loose');assert(G.grassHard(q,id)===false);
 let stale=q;s=JSON.parse(JSON.stringify(s));q=G.startShift(s,T+D);
 assert(G.valid(s));assert(q!==stale);assert(!G.tend(s,stale,id,T+D));assert.equal(s.cash,0);
 let actions=1;while(q.grass.length){assert(G.tend(s,q,q.grass[0],T+D));actions++;assert(G.valid(s))}
 assert.equal(actions,7);assert.equal(s.cash,G.shiftPay);assert(!G.tend(s,q,id,T+D));assert(!G.startShift(s,T+D));
 s=JSON.parse(JSON.stringify(s));assert(!G.startShift(s,T));assert(!G.startShift(s,T+D));assert.equal(s.ledger.length,1);
 assert(G.purchase(s,1,0));assert.equal(s.cash,0);assert.equal(s.plants.length,1);assert(G.valid(s));assert(G.startShift(s,T+2*D));
 for(const k of ['practice','roomOnly']){const t=G.initial();t.epoch=T;t[k]=true;assert(!G.startShift(t,T))}
});
test('Seedheads need a second tap. A single spill per plant and day is persistent. Hiring help requires a current quote',()=>{
 const s=G.initial();s.epoch=T;const q=s.plants[1];G.install(s,6,G.preset(3),T);q.weedDay=12;
 G.growGrass(q,1);const id=q.grass[0];G.sync(s,T);assert.equal(G.weedAge(q,id),0);
 G.sync(s,T+D);assert.equal(G.weedAge(q,id),1);assert.equal(G.weeds(q).length,1);
 G.sync(s,T+2*D);G.sync(s,T+2*D+101);assert.equal(G.weedAge(q,id),2);assert.equal(G.weeds(q).length,2);
 assert.equal(G.tend(s,q,id,T+2*D),'loose');assert(G.valid(s));assert.equal(G.tend(s,q,id,T+2*D),'cleared');
 const {fee}=G.bedQuote(s,6);assert.equal(fee,2);s.cash=1;assert(!G.hireBed(s,6,fee));assert.equal(q.grass.length,1);
 s.cash=180;G.growGrass(q,1);assert(!G.hireBed(s,6,fee));assert(G.hireBed(s,6,3));assert(!G.hireBed(s,6,3));
 assert.equal(s.cash,177);assert(G.valid(s));assert.equal(q.grass.length,0);assert(!q.loosened);assert(!q.grassStages);
});