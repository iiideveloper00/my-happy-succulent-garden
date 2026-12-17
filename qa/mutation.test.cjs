const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const T=1800000000000,clone=s=>JSON.parse(JSON.stringify(s));
test('Five illustrated forms. Seedling events are limited to documented examples; the cosmetic grade never means a white plant.',()=>{
 const s=G.initial(),q=s.plants[1];
 for(let i=0;i<G.flora.length;i++){
  const p={...q,sp:i,variant:true};let n=0;
  for(let t=1;t<=300;t++){
   p.seed=t;const m=G.seedlingForm(p,3,'leaf');if(m)n++;
   assert(!m||G.forms[i]===m)
  }
  if(G.forms[i])assert(n>0&&n<300);else assert.equal(n,0)
 }
 q.gene={hue:5,form:0,stripe:2,code:3,gen:0,tier:3};assert.equal(G.traitName(q),'');
 q.morph='crest';assert(!G.valid(s));q.morph='sector';assert(G.valid(s));
 for(const i of [8,17]){q.sp=i;q.morph='crest';assert(G.canTake(s,q));assert(G.valid(s))}
});
test('One row keeps its observed sectors + phenotype and identity across reload and partial potting. Top cutting keeps the fan.',()=>{
 let s=G.initial(),p=s.plants[1];
 s.breeding=true;
 Object.assign(p,{sp:1,morph:'sector',seed:8,phase:'bud',method:'leaf',trayIds:[1,2,3,4],harvest:4,variant:true,missing:[1,2,3,4]});
 const preview=p.trayIds.map(id=>G.seedlingInfo(p,id,'leaf'));
 assert(G.valid(s));assert(G.act(s,p,'potOne'));s=clone(s);p=s.plants[1];assert(G.act(s,p,'pot'));
 s.plants.slice(5).forEach((child,i)=>{assert.equal(child.look,preview[i].look);assert.equal(child.morph,preview[i].morph);assert.deepEqual(child.gene,preview[i].gene)});
 assert(G.valid(s));assert.equal(new Set(s.plants.slice(5).map(q=>q.look)).size,4);
 p.sp=3;p.morph='crest';const original=p.look;
 Object.assign(p,{phase:'rooted',method:'top',level:50,cutHeight:.22,cutNodes:0,variant:true});
 assert(G.act(s,p,'pot'));assert.equal(s.plants.at(-1).look,original);
 assert.equal(s.plants.at(-1).morph,'crest');assert(!p.morph);assert(G.valid(s))
});
test('The no-chlorophyll pup can persist on its mother, or gradually fail separately. Clock continues across reload and cannot skip or sell it.',()=>{
 let s=G.initial(),p=s.plants[2];s.epoch=T;s.breeding=true;
 Object.assign(p,{guard:true,site:2,ivory:'bud',whiteSize:1,whiteAt:0});
 const before={money:s.cash,n:s.plants.length};
 assert(!G.ready(p));assert(!G.act(s,p,'offset'));
 assert(G.timed(s,p,'whiteKeep',T));assert(!G.timed(s,p,'whiteKeep',T));
 assert(G.timed(s,p,'water',T));G.sync(s,p.due);assert.equal(p.whiteSize,2);
 const start=T+8640000;
 assert(G.timed(s,p,'whiteLift',start));assert.equal(p.ivory,'apart');assert(!G.timed(s,p,'whiteWatch',start));
 assert(!G.quote(p));assert(!G.act(s,p,'whiteKeep'));assert(!G.timed(s,p,'whiteLift',start));assert(G.valid(s));
 s=clone(s);p=s.plants[2];G.sync(s,start+G.whiteInterval-1);assert.equal(p.ivory,'apart');
 G.sync(s,p.whiteDue);assert.equal(p.ivory,'faint');G.sync(s,p.whiteDue);assert.equal(p.ivory,'lost');
 assert(G.timed(s,p,'whiteEnd',start+3*G.whiteInterval));assert(!p.ivory);assert.equal(p.offsetWait,2);
 assert.equal(s.cash,before.money);assert.equal(s.plants.length,before.n);assert(G.valid(s))
});
test('Organic white-pup events are finite per new offset, not retried by watering or reloading',()=>{
 let n=0;for(let look=1;look<=180;look++){
  const s=G.initial();s.breeding=true;const q=s.plants[2];Object.assign(q,{guard:true,site:2,look});
  for(let i=0;i<2;i++){assert(G.act(s,q,'water'));assert(G.act(s,q,'clock'));if(!i&&q.ivory)n++}
  if(q.ivory)assert.equal(q.whiteSize,2);assert.equal(q.whiteAt,0);assert(G.valid(s))
 }assert(n>0&&n<180)
})