const assert=require('node:assert/strict'),test=require('node:test'),G=require('../src/model');
const T=1800000000000,clone=s=>JSON.parse(JSON.stringify(s));
function pick(s,p,cmd,t,seed){
 const old=crypto.getRandomValues;
 try{crypto.getRandomValues=x=>x.fill(seed);return G.timed(s,p,cmd,t)}
 finally{crypto.getRandomValues=old}
}
function pair(seed=203,withWater=false){
 const s=Object.assign(G.initial(),{epoch:T,breeding:true}),p=s.plants[0];
 p.guard=true;
 if(withWater)assert(G.timed(s,p,'water',T));
 assert(pick(s,p,'snip:50',T,203));assert.equal(p.phase,'dry');assert.equal(p.due,T+360000);assert.deepEqual(G.basal(p),[0,1,2,3,4,5]);
 const free=G.space(s);
 assert(pick(s,p,'base:0,1,5',T+60000,seed));assert(G.valid(s));assert(p.stalk);
 assert.equal(G.space(s),free-p.trayIds.length);
 assert.equal(p.stalk.due,T+360000);assert.equal(p.due,T+420000);
 assert.equal(p.slip.kind,'base');assert(!p.stalk.slip);assert.deepEqual(p.stripped,[0,1,5]);assert(!G.timed(s,p,'base:0',T+61000));
 return s
}
test('A soaking crown tray cannot be changed by actions on basal leaves',()=>{
 const s=pair(),p=s.plants[0],t=T+420000;G.sync(s,t);
 assert.equal(p.phase,'tray');assert.equal(p.stalk.phase,'tray');
 assert(!G.timed(s,p,'bed:wet',t));assert.equal(G.latestCut(p).bed,'airy');
 assert(G.timed(s,p,'nextBatch',t));assert(G.timed(s,p,'bed:wet',t));assert(G.timed(s,p,'nextBatch',t));
 assert(!G.timed(s,p,'bed:airy',t));assert.equal(G.latestCut(p).bed,'wet');
 assert(G.timed(s,p,'tray',t));assert.equal(G.latestCut(p).step,'tray');assert(G.valid(s))
});
test('A cut and three basal leaves in parallel, with a third watering timer. Switching, reloading and potting the crown do not reset the other timer.',()=>{
 let s=pair(203,true),p=s.plants[0];assert(p.waterDue);const watering=p.waterDue;
 const move=ms=>{G.sync(s,T+ms);assert(G.valid(s));s=clone(s);p=s.plants[0]};
 const doAt=(cmd,ms)=>{assert(G.timed(s,p,cmd,T+ms),cmd);assert(G.valid(s))};
 move(360000);assert.equal(p.stalk.phase,'tray');assert.equal(p.phase,'dry');
 doAt('nextBatch',360000);assert.equal(p.baseTray.due,T+420000);assert.equal(p.phase,'tray');
 doAt('tray',360000);const crown=p.due;move(420000);assert.equal(p.baseTray.phase,'tray');
 doAt('batch:1',420000);doAt('tray',420000);
 const leaves=p.due;assert.equal(crown+60000,leaves);assert.equal(p.stalk.due,crown);
 move(crown-T);assert.equal(p.stalk.phase,'rooted');assert.equal(p.phase,'root');assert.equal(p.due,leaves);
 if(watering<=crown)assert.equal(p.cycles,1);
 doAt('nextBatch',crown-T);doAt('pot',crown-T);assert.equal(p.phase,'stump');assert.equal(p.baseTray.due,leaves);
 const mother=p.due;assert.equal(s.plants.length,6);assert.equal(s.plants[5].look,p.look);assert.equal(G.latestCut(p).step,'saved');
 move(leaves-T);assert.equal(p.baseTray.phase,'rooted');assert.equal(p.due,mother);
 move(leaves-T+1080000);assert.equal(p.baseTray.phase,'bud');
 doAt('nextBatch',leaves-T+1080000);const n=p.trayIds.length;doAt('pot',leaves-T+1080000);
 assert.equal(p.phase,'stump');assert.equal(p.due,mother);assert.equal(s.plants.length,6+n);
 assert.deepEqual(s.goods,[7-n,7-n,7-n,0]);assert(!p.stalk&&!p.baseTray);
 move(mother-T+1440000);assert.equal(p.heads,5);assert.equal(p.phase,'choice');doAt('keep',mother-T+1440000);
 assert.equal(p.growNotes[0].planted.length,n);assert.equal(p.growNotes[0].kind,'base');assert(!p.slip);
 assert.deepEqual(G.basal(p),[2,3,4]);assert.equal(G.space(s),G.capacity(s)-s.plants.length)
});
test('A hidden crown can fail from standing water even when the leaves are foregrounded. It still buds, and only the independent survivors use a pot.',()=>{
 const s=pair(),p=s.plants[0];G.sync(s,T+420000);
 for(const cmd of ['tray','nextBatch','bed:wet','tray','nextBatch'])assert(G.timed(s,p,cmd,T+420000),cmd);
 const end=p.due;G.sync(s,end);assert.equal(G.latestCut(p).step,'decay');assert(G.unreadCut(p));assert.equal(p.stalk.phase,'tray');assert(G.topTrouble(p));assert(!G.timed(s,p,'wound:finishTop',end));
 assert(G.timed(s,p,'nextBatch',end));assert(G.readCut(p));assert(!G.readCut(p));assert(G.timed(s,p,'wound:finishTop',end));
 assert(G.timed(s,p,'nextBatch',end));assert.equal(p.stalk.phase,'stump');
 const away=clone(s),q=away.plants[0];G.sync(away,end+4320000);
 assert.equal(q.stalk.phase,'choice');assert.equal(q.heads,5);assert.equal(q.phase,'bud');assert(G.valid(away));
 const n=q.trayIds.length;assert(G.timed(away,q,'pot',end+4320000));assert.equal(q.phase,'choice');assert.equal(q.heads,5);
 assert(!G.readCut(q));assert(!G.unreadCut(q));assert.deepEqual(away.goods,[8-n,8-n,8-n,0]);assert(G.valid(away))
});
test('Across 100 paired trays a failed leaf does not kill the crown, duplicate a result or release the wrong space. Independent of the tray left visible.',()=>{
 const outcomes=new Set();
 for(let i=0;i<100;i++){
  const a=Object.assign(G.initial(),{epoch:T}),p=a.plants[0];
  assert(pick(a,p,'snip:50',T,203));assert(pick(a,p,'base:0',T,i));
  if(!p.stalk){outcomes.add('torn');assert.equal(p.due,T+360000);assert(!G.basal(p).includes(0));continue}
  G.sync(a,T+360000);assert(G.timed(a,p,'tray',T+360000));assert(G.timed(a,p,'nextBatch',T+360000));assert(G.timed(a,p,'tray',T+360000));
  const b=clone(a),q=b.plants[0];assert(G.timed(b,q,'nextBatch',T+360000));
  for(const s of [a,b]){
   const r=s.plants[0];G.sync(s,T+4000000);assert(G.valid(s),'seed '+i);
   if(r.stalk)assert(G.timed(s,r,'nextBatch',T+4000000));
   assert.equal(r.phase,'rooted');assert.equal(G.latestCut(r).step,'rooted');
   if(r.baseTray)assert.equal(r.baseTray.phase,'bud');
   outcomes.add(r.baseTray?'rooted':'lost');assert.equal(G.space(s),G.capacity(s)-6-Number(!!r.baseTray));
   const before=clone(s);G.sync(s,T+4000001);assert.deepEqual(clone(s),before)
  }
  assert.deepEqual(clone(p.baseTray||null),clone(q.baseTray||null))
 }
 assert.deepEqual(outcomes,new Set(['torn','lost','rooted']))
});
test('Room inventory reserves one slot per cut or retained leaf and rejects an overcommitted tray before touching the mother.',()=>{
 const s=Object.assign(G.initial(),{roomOnly:true,epoch:T}),p=s.plants[0];while(s.plants.length<G.capacity(s)-2)G.birth(s,1,-1);
 assert(pick(s,p,'snip:65',T,203));assert.equal(G.space(s),1);
 const before=clone(s);assert(!pick(s,p,'base:0,1',T,9));assert.deepEqual(clone(s),before);
 const torn=clone(s);assert(pick(torn,torn.plants[0],'base:0',T,203));assert(!torn.plants[0].stalk);
 assert.equal(G.space(torn),1);assert.deepEqual(torn.plants[0].stripped,[0]);assert(!pick(torn,torn.plants[0],'base:0',T,492));
 assert(pick(s,p,'base:0',T,492));assert.equal(G.space(s),0);assert(G.valid(s));
 assert(G.timed(s,p,'nextBatch',T));assert.equal(G.space(s),0);
 const bad=clone(s);bad.plants[0].baseTray.trayIds=[1];assert(!G.valid(bad))
})