const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model.js');
const {marketHarness}=require('./market-memory.cjs');
const room='PUBLIC',T=1800000000000;
const sorted=xs=>xs.slice().sort((x,y)=>x-y);
const leafSide=(p,top)=>sorted(top?[...G.rankLeaves(G.crownPiece(p)).map(l=>6+l.id),...G.upperNodes(p).map(([i])=>i)]:G.basal(p));
function splitOf(p){return {top:leafSide(p,true),base:leafSide(p,false)}}
test('Line preview and cut preserve the same living leaf IDs on both sides for every available cutting species',()=>{
 const applicable=G.flora.map((sp,i)=>sp.dual?i:null).filter(i=>i!==null);
 assert.deepEqual(applicable,[0,1,3,4,5,69]);
 for(const i of applicable){
  for(const level of [5,10.8,43.6,50,50.1,92.7,95,101,113.7,149.9,150,150.1,198.9,199]){
   const s=G.openGarden(T);G.purchase(s,i,0,7,T);
   const p=s.plants[1];assert.equal(G.canTop(s,p),true);
   const axis=G.cutAxis(p);
   assert(axis.span>0&&axis.stem>0);
   const plan=G.cutPreview(axis,level),cmd=G.lineCommand(axis,level);
   const snapshot=JSON.stringify(s),preview=G.cutStudy(p,level);
   assert.equal(JSON.stringify(s),snapshot);assert.equal(G.latestCut(preview).line,true);
   assert.equal(G.levelAt(axis,plan.height,10),level);
   assert.equal(G.timed(s,p,cmd,T),true);assert.equal(p.level,level);
   const note=G.latestCut(p);
   assert.equal(note.below,plan.bottom);assert.equal(note.above,plan.top);
   assert.equal(note.level,level);assert.equal(note.line,true);
   const actual=splitOf(p);assert.deepEqual(actual,splitOf(preview));
   assert.equal(actual.top.length,plan.top);assert.equal(actual.base.length,plan.bottom);
   const all=[...actual.top,...actual.base];
   assert.equal(all.length,new Set(all).size);assert.deepEqual(sorted(all),sorted([...axis.nodes.map(n=>n.id),...axis.rows.map(l=>6+l.id)]));
   assert.equal(G.stumpHeight(p),plan.height);
   const save=JSON.parse(JSON.stringify(s));assert(G.valid(save));assert.deepEqual(splitOf(save.plants[1]),actual);
   assert.equal(save.plants[1].cut,1);assert.equal(save.plants[1].level,level)
  }
 }
});
test('Coordinates outside the two selectable ranges cannot create a line command',()=>{
 const s=G.openGarden(T);G.purchase(s,1,0,4,T);const p=s.plants[1],axis=G.cutAxis(p);
 for(const n of [null,undefined,NaN,Infinity,-5,0,4.9,45.05,95.1,99,100,100.9,199.1,200,'50',500])assert.equal(G.lineCommand(axis,n),'');
 assert.equal(G.lineCommand({...axis,span:0},150),'')
});
test('The room validates the exact preview on a newly bought plant before saving, including while being watered',async()=>{
 for(const level of [35.4,50.2,149.8,150.1,163.7]){
  const m=marketHarness(),a=m.player(1),b=m.player(1);
  await a.send('join',{room});await a.send('move',{id:1,to:7});
  await a.send('purchase',{kind:1,index:0,to:6});await a.send('act',{id:2,action:'water'});
  const p=a.data.me.plants[1],axis=G.cutAxis(p),cmd=G.lineCommand(axis,level);
  const shown=G.cutStudy(p,level),rev=a.data.me.rev,commits=m.stats.writes;
  assert.equal(p.wet,1);
  const wrong=cmd.split(':');wrong[3]=Number(wrong[3])+1;
  await a.send('act',{id:2,action:wrong.join(':')},409);
  await a.send('act',{id:2,action:cmd+'x'},409);
  assert.equal(m.stats.writes,commits);
  await a.send('act',{id:2,action:cmd});
  await b.send('act',{id:2,room,action:cmd,rev},409);
  await b.send('join',{room});const q=b.data.me.plants[1];
  assert.equal(q.level,level);assert.equal(q.cut,1);assert.equal(G.latestCut(q).level,level);
  assert.equal(q.waterDue,p.due);assert.deepEqual(splitOf(q),splitOf(shown));assert.equal(m.stats.writes,commits+1)
 }
})