const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const T=1800000000000,clone=q=>JSON.parse(JSON.stringify(q));
function fresh(sp=0,look=15938){
 const s=Object.assign(G.initial(),{epoch:T,breeding:true}),p=s.plants[0];
 Object.assign(p,{sp,kind:G.flora[sp].kind,site:2,adapt:1,look,size:5,pot:1,flush:4});
 return {s,p}
}
function seeded(seed,act){
 const original=crypto.getRandomValues;
 try{crypto.getRandomValues=a=>a.fill(seed);return act()}
 finally{crypto.getRandomValues=original}
}
test('No cut draw can lose a crown before elapsed time. Six distinct species, central and extreme levels. Both wound outcomes independent.',()=>{
 const pairs=new Set();
 for(const sp of [0,1,3,4,5,69])for(const level of [5,50,95])for(let seed=0;seed<64;seed++){
  const {s,p}=fresh(sp,71823+seed);p.stretch=seed%3;p.blush=.66;
  const before=G.rankLeaves(p);p.missing=[before.at(-6).id];p.burnt=[before[4].id];p.scar=1;
  const live=G.rankLeaves(p),height=G.stemHeight(p);
  assert(seeded(seed,()=>G.timed(s,p,'snip:'+level,T)));assert.equal(s.plants.length,5);
  const after=G.afterCut(p),record=G.latestCut(p);
  assert(G.topLive(p));assert.equal(after.top,'fresh');assert.equal(after.bottom,'fresh');
  assert.equal(record.step,'dry');assert.equal(record.height,height);
  const fragment=G.crownPiece(p);
  assert.equal(G.species(fragment),sp);assert.deepEqual(G.rankLeaves(fragment),live);assert.equal(fragment.look,p.look);
  assert.deepEqual(fragment.burnt,p.burnt);assert.equal(fragment.stretch,p.stretch);assert.equal(fragment.blush,.66);
  assert.equal(p.due,T+360000);G.sync(s,T+359999);assert(!G.topTrouble(p));assert(!G.unreadCut(p));assert(!G.baseTrouble(p));
  assert(!G.timed(s,p,'wound:trimTop',T+359999));assert(!G.timed(s,p,'wound:trimBase',T+359999));
  const copy=clone(s);G.sync(copy,T+360000);G.sync(s,T+360000);
  assert.equal(G.afterCut(copy.plants[0]).top,after.top);assert.equal(G.afterCut(copy.plants[0]).bottom,after.bottom);
  pairs.add([after.top,after.bottom].join());assert(G.valid(s))
 }
 assert.deepEqual([...pairs].sort(),['firm,firm','firm,soft','soft,firm','soft,soft'])
});
test('Losses are selectable holes on the detached crown. Dry, burnt, ineligible and duplicate leaves cannot be converted into offspring.',()=>{
 const {s,p}=fresh();p.burnt=[10];p.missing=[9];
 p.trades=3;p.missCount=4;p.given='七福';assert(seeded(203,()=>G.timed(s,p,'snip:85',T)));const after=G.afterCut(p);
 assert.deepEqual(G.dried(p,true),[4,5]);assert(G.topLeaves(p).includes(11));
 for(const bad of ['topLeaf:4','topLeaf:11,4','topLeaf:11,11','topLeaf:10','topLeaf:9','topDry:11','cleanDry:5','topLeaf:600','topDry:5,5'])assert(!G.timed(s,p,bad,T),bad);
 assert(!G.hasLoose(p));assert(G.timed(s,p,'topDry:4',T));assert(!G.timed(s,p,'topDry:4',T));
 assert(!G.hasLoose(p));assert.equal(G.dried(p,true).length,1);
 G.sync(s,T+360000);assert(G.topTrouble(p));assert(G.timed(s,p,'topLeaf:8,11',T+360000));
 assert(!G.timed(s,p,'topLeaf:11',T+360000));assert.deepEqual(after.removed,[8,11]);assert.deepEqual(after.cleaned,[4]);
 assert.deepEqual(p.loose.map(l=>l.leaf),[8,11]);assert.equal(p.loose[1].until,T+720000);
 assert(G.timed(s,p,'wound:trimTop',T+360000));assert(Math.abs(G.pieceRatio(G.latestCut(p))-.8965)<1e-12);assert.equal(after.bottom,'firm');
 assert(!G.timed(s,p,'wound:trimTop',T+360001));assert(!G.timed(s,p,'loose:wait:2',T+360001));
 G.sync(s,T+720000);assert.equal(after.top,'firm');assert.equal(p.loose[1].step,'ready');
 assert(G.timed(s,p,'tray',T+720000));assert(G.timed(s,p,'loose:plant:2',T+720000));
 G.sync(s,T+2880000);assert.equal(after.top,'rooted');assert.equal(p.loose[1].step,'roots');
 assert(G.timed(s,p,'pot',T+2880000));assert(!G.timed(s,p,'topLeaf:16',T+2880000));
 const child=s.plants.at(-1);assert.equal(child.size,5);assert.equal(child.look,15938);
 assert.equal(child.trades,3);assert.equal(G.misses(child),4);assert.equal(G.misses(p),4);assert.equal(G.remaining(child),0);assert.equal(G.remaining(p),0);
 assert.equal(child.ancestor,p.origin);assert.notEqual(child.origin,p.origin);assert.equal(child.given,undefined);
 assert.equal(p.given,'七福');assert.equal(G.visualSalt(p),G.visualSalt(child));
 assert.deepEqual(child.burnt,[10]);assert.deepEqual(child.missing,[9,8,11,4]);assert.deepEqual(G.dried(child,false),[5]);
 const reload=clone(s),q=reload.plants[0];G.sync(reload,T+3960000);
 assert.equal(q.loose[1].step,'bud');assert(G.timed(reload,q,'loose:pot:2',T+3960000));
 assert.equal(G.remaining(reload.plants.at(-1)),3);assert.equal(G.misses(reload.plants.at(-1)),0);assert.equal(G.misses(q),4);assert.equal(reload.plants.at(-1).ancestor,q.origin);assert(!G.timed(reload,q,'loose:pot:2',T+3960000));
 assert.deepEqual(reload.goods,[6,6,6,0]);assert.equal(reload.plants.length,7);assert(G.valid(reload))
});
test('A short mother base can soften while the crown roots and is potted. Resizing, review, elapsed time and eventual bud growth are independent.',()=>{
 const {s,p}=fresh(69);assert(seeded(192,()=>G.timed(s,p,'snip:50',T)));G.sync(s,p.due);
 const w=G.afterCut(p);assert.equal(w.bottom,'soft');assert.equal(w.top,'firm');
 assert(G.timed(s,p,'tray',T+360000));G.sync(s,T+2520000);
 assert.equal(w.bottom,'soft');
 if(w.top==='rooted')assert(G.timed(s,p,'pot',T+2520000));else assert(G.timed(s,p,'wound:finishTop',T+2520000));
 assert.equal(p.phase,'stump');assert.equal(G.delay(p),0);assert(!p.due);
 const t=T+8640000;G.sync(s,t);assert.equal(p.phase,'stump');assert(G.timed(s,p,'wound:trimBase',t));assert(p.level<50);
 assert(!G.timed(s,p,'wound:checkBase',t));
 G.sync(s,w.until-1);assert.equal(w.bottom,'watch');
 G.sync(s,w.until);assert.equal(w.bottom,'firm');
 assert.equal(p.due,t+360000+480*6000);
 G.sync(s,p.due);assert.equal(p.phase,'shoot');assert(G.valid(s))
});
test('Old saved trays and previous cuts with no dual aftercare data remain usable',()=>{
 const {s,p}=fresh();assert(seeded(203,()=>G.timed(s,p,'snip:50',T)));
 const r=G.latestCut(p);delete r.after;delete r.height;const old=clone(s),q=old.plants[0];
 assert(G.valid(old));G.sync(old,q.due);assert(G.timed(old,q,'tray',T+360000));G.sync(old,q.due);
 assert(G.timed(old,q,'pot',T+2520000));assert.equal(q.phase,'stump');assert(G.valid(old))
});