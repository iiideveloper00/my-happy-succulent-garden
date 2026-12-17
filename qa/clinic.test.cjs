const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model'),T=1800000000000;
const init=()=>Object.assign(G.initial(),{epoch:T});
const clone=s=>JSON.parse(JSON.stringify(s));
test('Hands-on removal requires a confirmed spot and isolation. No repeated picks, growth or sale while treating.',()=>{
 for(const kind of ['meal','shield']){
  let s=init(),p=s.plants[0];p.cycles=3;
  assert(G.patient(s,p,kind,'arrival',T));assert(G.valid(s));assert(!G.canTake(s,p));assert(!G.canTop(s,p));assert(!G.quote(p));
  const a=(name,t=T)=>G.timed(s,p,'clinic:'+name,t);
  assert(!a('lift:1'));assert(a('see:0'));assert(!G.caseReady(p.exam));assert(a('see:1'));assert(G.caseReady(p.exam));assert(!a('lift:0'));
  assert(a('hold'));assert(!a('hold'));assert(a('lift:1'));assert(!a('lift:1'));assert(!a('lift:9'));assert(!a('replace'));assert(!a('close'));
  s=clone(s);p=s.plants[0];assert(a('lift:0'));assert(a('lift:2'));assert(!a('later'));assert(!a('close'));assert(G.valid(s));
  const review=p.exam.until;G.sync(s,review-1);assert.equal(p.exam.phase,'watch');G.sync(s,review);assert.equal(p.exam.phase,'recheck');
  assert(!a('close',review));assert(a('see:1',review));assert(a('close',review));assert(!a('close',review));assert(G.valid(s));assert(G.quote(p));
  assert.deepEqual(s.goods,[8,8,8,0]);assert(G.canTop(s,p))
 }
});
test('Ants alone are not an infestation; corrective supplies cannot be spent just because ants are present.',()=>{
 let s=init(),p=s.plants[1];assert(G.patient(s,p,'ants','outdoor',T));
 const a=v=>G.timed(s,p,'clinic:'+v,T);
 assert(a('see:0'));assert(!a('close'));assert(!a('replace'));assert(!a('heart'));assert(!a('lift:0'));
 assert(a('see:1'));assert(!a('close'));assert(a('see:3'));assert(a('close'));assert.deepEqual(s.goods,[8,8,8,0]);assert(!p.exam);assert(G.valid(s))
});
test('Repeated waterlogging supports direct root examination, materials once. Different observations and recovery for heart and root wax.',()=>{
 for(const kind of ['root','heart','soilBug']){
  const s=init(),p=s.plants[0];
  if(kind==='root'){
   for(const op of ['water','water','drain','water','drain'])assert(G.timed(s,p,op,T));
   assert.equal(p.rot,1);assert(!p.exam)
  }else assert(G.patient(s,p,kind,'damp',T));
  const a=(v,t=T)=>G.timed(s,p,'clinic:'+v,t),i=kind==='heart'?2:3,fix=i===2?'heart':'replace';
  assert(a('see:'+i));assert(!a(fix));assert(a('hold'));assert(!a(i===2?'replace':'heart'));assert(a(fix));assert(!a(fix));
  const end=p.exam.until;G.sync(s,end);assert(!a('close',end));assert(a('see:'+i,end));assert(a('close',end));assert(!p.rot);
  assert.deepEqual(s.goods,kind==='heart'?[8,8,8,0]:kind==='root'?[8,7,7,0]:[7,7,7,0]);
  assert(G.valid(s));assert.equal(p.lastExam.kind,kind)
 }
});
test('New stock may or may not show signs. The same plant never rerolls during reload.',()=>{
 const counts=new Set();
 for(let look=0;look<260;look++){
  const s=init();assert(G.purchase(s,1,0));let q=s.plants.at(-1);q.look=look;
  const t=q.arrivalAt;G.sync(s,t-1);assert(!q.exam);G.sync(s,t);counts.add(q.exam?.kind||'clear');
  const r=clone(s);G.sync(r,t+5);assert.deepEqual(r.plants.at(-1).exam,q.exam);assert(G.valid(s))
 }
 assert.deepEqual(counts,new Set(['meal','shield','soilBug','ants','clear']))
})