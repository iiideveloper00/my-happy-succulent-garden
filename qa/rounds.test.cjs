const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const start=Date.UTC(2026,11,15,16),day=86400000;
function reload(s){const copy=JSON.parse(JSON.stringify(s));assert(G.valid(copy));return copy}
function fresh(){
 const s=G.initial(start);s.epoch=start;s.breeding=true;
 s.cash=10000; // ample test balance so that the third bid is independent of plant prices
 const p=s.plants[0];p.cycles=1;
 assert(G.rename(s,p.id,'冬日光影',p.origin));
 return s
}
test('All 35 distributions of zero to four failed auctions across three successful transfers preserve the individual, exact amount and allowance',()=>{
 let count=0;
 for(let first=0;first<=4;first++)for(let second=0;second<=4-first;second++)for(let third=0;third<=4-first-second;third++){
  let s=fresh(),t=start,p=s.plants[0],paid=0,missed=0,trades=0;
  const id=p.origin,skin=G.leafTraits(p),birth=p.since;
  for(const skip of [first,second,third]){
   const amount=G.quote(p,t);assert(amount>0);assert(G.trade(s,'sell',p.id,t));
   trades++;s=reload(s);const r=G.myLots(s)[0];
   assert.equal(r.u,id);assert.equal(r.trades,trades);assert.equal(r.coins,amount);
   for(let k=0;k<skip;k++){
    const prev=G.auction(r,t+day-1);assert.equal(prev.missed,missed);
    t+=day;missed++;assert(!G.settleSolo(s,t));
    assert.equal(G.auction(r,t).missed,missed);
    assert(!G.soloBid(s,id,prev.floor,prev.close,0,t),'old bid cannot roll forward');
   }
   const a=G.auction(r,t);assert.equal(a.round,missed+1);assert.equal(a.floor,amount*5);
   assert.equal(a.finalAt,t+(5-missed)*day);assert.equal(a.close,t+day);
   const price=a.floor+trades;
   assert(G.soloBid(s,id,price,a.close,0,a.close-1));
   paid+=price-amount;s=reload(s);assert.equal(s.cash,10000-paid);
   assert(!G.settleSolo(s,a.close-1));assert(G.settleSolo(s,a.close));assert(!G.settleSolo(s,a.close+1));
   s=reload(s);t=a.close+2;p=s.plants.find(x=>x.origin===id);assert(p);
   assert.equal(p.since,birth);assert.equal(p.homedAt,a.close);assert.equal(p.given,'冬日光影');
   assert.deepEqual(G.leafTraits(p),skin);assert.equal(G.misses(p),missed);assert.equal(p.trades,trades);
   assert.equal(s.cash,10000-paid);assert.equal(s.bidHolds,0);assert.equal(s.bidFunds,0);
   assert.equal(s.departures.length,trades);assert.equal(s.plants.length,5)
  }
  assert.equal(G.remaining(p),0);assert.equal(G.quote(p,t),0);assert(!G.trade(s,'sell',p.id,t));
  assert(!G.listable(p));assert(G.rename(s,p.id,'留下看花',p.origin));assert(G.timed(s,p,'water',t));
  assert(G.valid(s));count++
 }
 assert.equal(count,35)
});
test('For each carried count a no-bid lot is live until the last millisecond and only one destruction receipt survives any long absence',()=>{
 for(let carried=0;carried<5;carried++){
  let s=fresh(),p=s.plants[0];p.missCount=carried;
  assert(G.trade(s,'sell',p.id,start));let r=G.myLots(s)[0];assert(r);
  const close=start+day*(5-carried),end=G.auction(r,close-1);
  assert.equal(end.round,5);assert.equal(end.missed,4);assert.equal(end.close,close);
  assert(!G.settleSolo(s,close-1));s=reload(s);
  assert(!G.soloBid(s,p.origin,end.floor,close,0,close));
  assert(G.settleSolo(s,close+day*120));s=reload(s);
  assert.equal(s.departures.length,1);r=s.departures[0];
  assert.equal(r.close,close);assert.equal(r.result,'destroy');assert.equal(r.missed,5);assert(!r.item);
  const snap=JSON.stringify(s);assert(!G.settleSolo(s,close+day*480));assert.equal(JSON.stringify(s),snap);
  assert(!G.soloBid(s,p.origin,end.floor,close,0,close-1));assert(!s.plants.find(q=>q.origin===p.origin))
 }
});
test('Open and settled lots coexist with different remaining rounds, one cash hold and two independent destruction dates',()=>{
 let s=fresh();const until=start+day*6,ids=[1,2,3],seals=ids.map(id=>G.by(s,id).origin);
 for(const [i,id] of ids.entries()){const p=G.by(s,id);p.cycles=1;p.missCount=i*2;assert(G.trade(s,'sell',id,start))}
 const r=G.myLots(s)[1],a=G.auction(r,start+day);assert.equal(a.round,4);
 assert(G.soloBid(s,seals[1],a.floor,a.close,0,start+day));const cash=s.cash;
 s=reload(s);assert(G.settleSolo(s,start+day));assert.equal(s.bidHolds,1);assert.equal(G.myLots(s).length,2);
 assert.equal(s.departures[2].result,'destroy');assert.equal(s.departures[2].close,start+day);
 s=reload(s);assert(G.settleSolo(s,until));s=reload(s);assert.equal(s.cash,cash);assert.equal(s.bidFunds,0);
 assert.equal(s.departures[0].close,start+day*5);assert.equal(s.departures[0].result,'destroy');
 assert.equal(s.departures[1].close,start+day*2);assert.equal(s.departures[1].result,'award');
 const won=s.plants.find(p=>p.origin===seals[1]);assert.equal(G.misses(won),3);
 assert.equal(G.myLots(s).length,0);assert.equal(s.plants.length,3)
})