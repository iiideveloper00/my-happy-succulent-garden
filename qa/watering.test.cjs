'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const bench=require('./water-fixture.cjs');
const G=require(process.env.WATER_DRAFT==='1'?'./runnel/model.js':'../src/model.js');
const methods=['hose','basin','can'],irrigate=(s,p,k,t=s.epoch)=>G.timed(s,p,'irrigate:'+k,t);

for(const k of methods)test('澆水台 · '+G.waterTools[k]+' 和工作室共用回乾時間、同一盆與同一獎勵',()=>{
 const s=bench(G,1),control=structuredClone(s),t=s.epoch,p=s.plants[0];
 assert.equal(G.wateringReason(s,p,t),'');assert.equal(G.missionPage(s,t).daily[2].done,false);
 assert(irrigate(s,p,k));assert(G.timed(control,control.plants[0],'water',t));
 assert.equal(p.wet,1);assert.equal(p.due,t+p.span);assert(p.span>0);assert.equal(p.size,4);
 const journal=p.log.pop();assert(journal.startsWith(G.waterTools[k]+' · '));
 assert.deepEqual(s,control);p.log.push(journal);assert(G.valid(s));
 const g=G.missionPage(s,t);assert(g.daily[2].done);assert(!g.daily[2].paid);
 assert(G.claim(s,'daily',2,g.day,t));const once=structuredClone(s);
 for(let i=0;i<60;i++)assert.equal(irrigate(s,p,methods[i%3],t+i),false);
 assert.equal(G.claim(s,'daily',2,g.day,t),false);assert.deepEqual(s,once);
 const restored=JSON.parse(JSON.stringify(s)),q=restored.plants[0];
 G.sync(restored,q.due-1);assert.equal(q.wet,1);
 const end=q.due;G.sync(restored,end);assert.equal(q.wet,0);
 const atEnd=q.cycles;G.sync(restored,end+1);assert.equal(q.cycles,atEnd);assert(G.valid(restored))
});

test('澆水台 · 拒絕非工具名稱與未放上桌的開園幼苗',()=>{
 const s=G.openGarden(),p=G.firstSeedling(s);
 const initial=structuredClone(s);for(const k of methods)assert.equal(irrigate(s,p,k),false);
 assert.deepEqual(s,initial);assert(G.move(s,p.id,0));
 const onBench=structuredClone(s);
 for(const key of ['','__proto__','valueOf','constructor','can:2','basin ','HOSE','hose\n','hose:2','water'])assert.equal(irrigate(s,p,key),false);
 assert.deepEqual(s,onBench);assert(irrigate(s,p,'can'));assert(G.valid(s));
});

test('澆水台 · 停售、隔離、傷口、育苗、傾倒和待換盆等狀態都先略過',()=>{
 const s=bench(G,1);
 for(const flags of [{park:[1,0]},{slot:-1},{offer:1},{wet:2},{rot:1},{exam:{isolate:true}},{peck:1},{tipped:true},{askew:true},{bloom:'spent'},{bloom:'retired'},{sp:61,kind:G.flora[61].kind},{phase:'stump'},{phase:'dry'},{stalk:{phase:'tray'}},{pending:[1]},{wet:1},{due:s.epoch+1234},{waterDue:s.epoch+1234},{pot:0},{ivory:1}]){
  const c=structuredClone(s),q=Object.assign(c.plants[0],flags),before=structuredClone(c);
  assert(G.wateringReason(c,q,c.epoch),JSON.stringify(flags));
  for(const k of methods)assert.equal(irrigate(c,q,k),false);
  assert.deepEqual(c,before);
 }
 assert(G.wateringReason(s,undefined,s.epoch));s.practice=true;assert(!irrigate(s,s.plants[0],'hose'))
});

test('澆水台 · 連雨只略過淋雨的盆，雨棚下乾盆仍可由玩家決定',()=>{
 const s=bench(G,3),out=G.preset(3);
 for(const [i,plan] of [out,{...out,cover:true},G.preset(2)].entries())assert(G.install(s,i,plan,s.epoch));
 const t=s.epoch+G.dayMs*3;assert.equal(G.weather(s,t).kind,2);
 const [a,b,c]=s.plants;assert(G.raining(s,a,t));assert(!G.raining(s,b,t));assert(!G.raining(s,c,t));
 assert.equal(G.wateringReason(s,a,t),'正在淋雨');for(const k of methods)assert(!irrigate(s,a,k,t));
 assert(irrigate(s,b,'basin',t));assert(irrigate(s,c,'can',t));assert.equal(a.wet,0);
 G.sync(s,t);assert.equal(a.wet,1);assert(a.soaked>t);assert(!b.soaked);assert(!c.soaked);assert(G.valid(s))
});

test('澆水台 · 素燒顆粒盆和釉陶保水盆回乾有別，換工具不改倍率',()=>{
 const sample=bench(G,1),result=[];
 for(const [shell,mix] of [[0,1],[1,2]]){
  const spans=methods.map(k=>{
   const s=structuredClone(sample),p=Object.assign(s.plants[0],{shell,mix});
   assert(irrigate(s,p,k));assert.equal(p.span,G.duration(s,p,s.epoch));return p.span
  });
  assert.equal(new Set(spans).size,1);result.push(spans[0])
 }
 assert(result[0]<result[1])
});

test('澆水台 · 工作室刻意再澆仍會積水，可排水，工具不會代替排水',()=>{
 const s=bench(G,1),p=s.plants[0],t=s.epoch;
 assert(irrigate(s,p,'hose'));assert(!irrigate(s,p,'basin'));assert.equal(p.stress,0);
 assert(G.timed(s,p,'water',t+3000));assert.equal(p.wet,2);assert.equal(p.stress,1);
 assert.equal(G.wateringReason(s,p,t+3010),'先排積水');
 assert(!irrigate(s,p,'can',t+3020));assert(G.timed(s,p,'drain',t+3100));assert.equal(p.wet,1);
 assert(p.due>t+3100);assert(!irrigate(s,p,'hose',t+3200));assert(G.valid(s))
});

test('澆水台 · 40 種開園幼苗依序放上桌，三種工具都能使用且保留植株特徵',()=>{
 const s=G.openGarden();assert.equal(G.starterPool.length,40);
 for(const sp of G.starterPool)for(const k of methods){
  const c=structuredClone(s),p=c.plants[0];c.firstSpecies=sp;p.sp=sp;p.kind=G.flora[sp].kind;
  const traits=[p.origin,p.ink,p.look,p.angle];assert(G.move(c,p.id,0,c.epoch));
  assert(irrigate(c,p,k),G.flora[sp].name+' '+k);assert.equal(c.plants.length,1);
  assert.deepEqual([p.origin,p.ink,p.look,p.angle],traits);assert(G.valid(c))
 }
})
