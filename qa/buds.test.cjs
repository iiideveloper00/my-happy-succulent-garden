'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const T=1800000000000,clone=a=>JSON.parse(JSON.stringify(a));
const check=(s,where='')=>assert(G.valid(clone(s)),where);
function setup(){
 const s=Object.assign(G.initial(T),{epoch:T,roomOnly:true,breeding:true});
 for(const p of s.plants)p.guard=true;
 return s
}
function finish(s,p,verify=true){
 let t=T;
 function step(a){
  assert(G.timed(s,p,a,t),a);if(verify)check(s,a)
 }
 function wait(){
  assert(p.due>t);t=p.due;
  G.sync(s,t);if(verify)check(s,p.phase)
 }
 if(p.phase==='dry')wait();
 if(p.phase==='tray')step('tray');
 if(p.phase==='root')wait();
 const roots=p.phase==='rooted'?[...(p.trayIds||[p.picked])]:[];
 if(p.phase==='rooted')wait();
 const live=p.phase==='bud'?[...(p.trayIds||[p.picked])]:[];
 if(live.length>1)step('potOne');
 if(live.length)step('pot');
 assert(!G.timed(s,p,'pot',t));
 if(verify)check(s,'end');
 return {live,roots,note:p.growNotes[0]}
}
test('Every leaf has one outcome. Excluding failed bases and recording root-only leaves never changes final offspring or supplies across 512 matching batches',ctx=>{
 let seed=6;
 ctx.mock.method(crypto,'getRandomValues',a=>a.fill(seed));
 const fixture=setup(),free=G.space(fixture),seen=new Set();
 for(const cmd of ['pluck:0','pluck:0,1,2,3,4,5'])for(seed=0;seed<256;seed++){
  const s=clone(fixture),legacy=clone(s),p=s.plants[1],q=legacy.plants[1];legacy.roomOnly=false;
  for(const [garden,mother] of [[s,p],[legacy,q]])assert(G.timed(garden,mother,cmd,T));
  assert.equal(p.seed,seed);
  const r=p.slip||p.growNotes[0];assert(G.checkedBases(r));
  assert.equal(G.space(s),free-r.ids.length+r.noBud.length+r.broken.length);
  check(s,'after pluck');
  const active=p.trayIds||(!p.slip?[]:[p.picked]);
  for(const i of r.noBud.concat(r.broken))assert(!active.includes(i));
  const reloaded=clone(s),out=finish(s,p),old=finish(legacy,q,false),again=finish(reloaded,reloaded.plants[1],false);
  assert.deepEqual(again,out);
  assert.deepEqual(out.live,old.live,cmd+' @ '+seed);
  assert.deepEqual(s.goods,legacy.goods);
  const {note}=out;
  assert.equal(s.plants.length,fixture.plants.length+out.live.length);
  assert.equal(note.planted.length+G.lostBases(note),note.ids.length);
  assert.deepEqual(note.planted.map(x=>x[0]),out.live);
  for(const i of note.rootOnly){assert(out.roots.includes(i));assert(!out.live.includes(i))}
  for(const k of ['broken','noBud','lost','rootOnly','planted'])if(note[k].length)seen.add(cmd+'-'+k);
 }
 assert.equal(seen.size,10,[...seen].join(' '))
});
test('Bud flags cannot duplicate a leaf or silently put a rejected base back into the active tray. Prior versions remain readable',ctx=>{
 ctx.mock.method(crypto,'getRandomValues',a=>a.fill(6));
 const s=setup(),p=s.plants[1];
 assert(G.timed(s,p,'pluck:0,1,2,3,4,5',T));check(s);
 assert.deepEqual(p.slip.noBud,[0]);assert.deepEqual(p.slip.broken,[3]);
 for(const change of [q=>q.slip.noBud.push(0),q=>q.slip.lost.push(0),q=>q.slip.rootOnly.push(0),q=>q.trayIds.push(0),q=>q.trayIds.shift(),q=>q.slip.noBud=null]){
  const bad=clone(s);change(bad.plants[1]);assert.equal(G.valid(bad),false)
 }
 delete p.slip.noBud;delete p.slip.rootOnly;
 p.trayIds.unshift(0);check(s);
 const {note}=finish(s,p);assert.equal(G.checkedBases(note),false);assert(note.lost.includes(0));
});
test('Lower leaves retain their own fates beside an independent detached crown',ctx=>{
 let seed=203;ctx.mock.method(crypto,'getRandomValues',a=>a.fill(seed));
 const s=setup(),p=s.plants[0];assert(G.timed(s,p,'snip:50',T));seed=6;
 assert(G.timed(s,p,'base:0,1,2,3,4,5',T+5));check(s);assert.deepEqual(p.slip.noBud,[0]);
 const stamp=p.stalk.due;assert(G.timed(s,p,'nextBatch',T+6));check(s);
 assert.equal(p.due,stamp);assert.deepEqual(p.baseTray.slip.noBud,[0]);
 assert(G.timed(s,p,'nextBatch',T+7));check(s);
 const {note}=finish(s,p);assert(!note.planted.some(x=>x[0]===0||x[0]===4));assert.deepEqual(note.rootOnly,[4]);
 assert.equal(p.phase,'tray');assert(G.afterCut(p))
});
test('Crown leaves and a recovered fallen leaf must also pass the bud check. Root-only and missing bud tissue cannot be potted or retried',ctx=>{
 let seed=1;ctx.mock.method(crypto,'getRandomValues',a=>a.fill(seed));
 const seen=new Set();
 for(seed=0;seed<100&&seen.size<3;seed++){
  const s=setup(),p=s.plants[0];Object.assign(p,{sp:0,kind:0,site:2,adapt:1,look:15938,size:5,pot:1,flush:4});
  assert(G.timed(s,p,'snip:85',T));assert(G.timed(s,p,'topLeaf:8,11',T));
  for(const r of p.loose){
   if(r.step==='noBud'){
    seen.add('noBud');
    const floor=clone(s),q=floor.plants[0],f=q.loose.find(l=>l.id===r.id);
    Object.assign(f,{onFloor:true,step:'floor',cause:'wind',quality:'whole',until:T+300000});
    check(floor);assert(G.timed(floor,q,'loose:pick:'+r.id,T+1));assert.equal(f.step,'noBud');check(floor);
    assert(!G.timed(floor,q,'loose:pick:'+r.id,T+2));assert(!G.timed(floor,q,'loose:plant:'+r.id,T+3));seen.add('picked')
   }
  }
  G.sync(s,T+360000);check(s);
  for(const r of p.loose)if(r.step==='ready')assert(G.timed(s,p,'loose:plant:'+r.id,T+360000));
  G.sync(s,T+2520000);check(s);G.sync(s,T+3600000);check(s);
  for(const r of [...p.loose])if(['noBud','rootOnly'].includes(r.step)){
   seen.add(r.step);
   for(const a of ['pot','plant','pick'])assert(!G.timed(s,p,'loose:'+a+':'+r.id,T+3600001));
   assert(G.timed(s,p,'loose:clear:'+r.id,T+3600002));check(s)
  }
 }
 assert.equal(seen.size,3)
});
