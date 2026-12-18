const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model'),{returningHarness:marketHarness}=require('./market-memory.cjs');
const hall='PUBLIC',day=86400000;
async function players(n=4,privateRoom=false){
 const m=marketHarness(),p=Array.from({length:n},(_,i)=>m.player(i+1));
 const {room}=await p[0].send('join',privateRoom?{}:{room:hall});
 for(const a of p.slice(1))await a.send('join',{room});
 return [m,...p]
}
async function list(a,id,price=27){
 const d=await a.send('list',{id,price});
 return d.offers.find(p=>p.id===id&&p.no===d.me.no).offer.token
}
const one=(a,id=1)=>G.by(a.data.me,id);
async function recycle(m,a,ids=[1]){
 for(const id of ids)await a.send('act',{id,action:'water'});
 const now=a.data.now;till(m,a,Math.max(...ids.map(id=>one(a,id).due)));
 await a.send('join');
 for(const id of ids){
  if(one(a,id).peck){
   const bird=one(a,id);
   assert.equal(G.quote(bird,a.data.now),0);
   await a.send('wholesale',{id,price:1,seal:bird.origin},409);
   await a.send('act',{id,action:'protect'});
   for(const r of one(a,id).loose||[])await a.send('act',{id,action:'loose:clear:'+r.id})
  }
  const p=one(a,id),price=G.quote(p,a.data.now);assert(price,G.saleBlock(p));
  await a.send('wholesale',{id,price,seal:p.origin})
 }
 return a.data.lots.find(q=>q.item.id===ids[0])
}
function till(m,a,t){m.advance(t-a.data.now)}
const bid=(lot,price=lot.min)=>({seal:lot.u,price,close:lot.close,previous:lot.bid});
test('The public hall has its own identity, distinct from private gardens, and accepts only two-way friendships',async()=>{
 const [m,a,b,c]=await players(3);
 const outside=m.player(1);await outside.send('join');assert.notEqual(outside.data.room,hall);
 assert.notEqual(one(a).origin,one(outside).origin);
 for(const no of [a.data.me.no,8,1.5,'2'])await a.send('friend',{action:'add',no},409);
 await a.send('invite',{visitor:2,id:1,kind:'watch'},409);
 await a.send('friend',{action:'add',no:2});await b.send('join');
 assert.deepEqual(a.data.me.sentTo,[2]);assert.deepEqual(b.data.me.askFrom,[1]);assert.deepEqual(b.data.me.pals,[]);
 await c.send('friend',{action:'accept',no:1},409);await b.send('friend',{action:'add',no:1},409);
 await b.send('friend',{action:'accept',no:1});await a.send('join');
 assert.deepEqual(a.data.me.pals,[2]);assert.deepEqual(b.data.me.pals,[1]);
 await a.send('friend',{action:'remove',no:2});await b.send('join');
 assert.deepEqual(b.data.me.pals,[]);
 await b.send('friend',{action:'add',no:1});await a.send('join');
 await a.send('friend',{action:'decline',no:2});await b.send('join');
 assert.deepEqual(b.data.me.sentTo,[]);
 await a.send('friend',{action:'add',no:2});await a.send('friend',{action:'cancel',no:2});await b.send('join');
 assert.deepEqual(b.data.me.askFrom,[])
});
test('Three successive transfers keep one identity and age; no rename, listing, nickname collision or fourth swap reopens it',async()=>{
 const [m,a,b,c,d,e]=await players(5,true),start=one(a),seal=start.origin,ink=start.ink,price=37;
 await a.send('rename',{id:1,seal:'x',name:'小星'},409);
 await a.send('rename',{id:1,seal,name:'<b>🎯'},409);
 await a.send('rename',{id:1,seal,name:'小星'});
 await e.send('trail',{seal},409);
 for(const n of [-1,2.34,10000,'3',null])await a.send('list',{id:1,price:n},409);
 const cancelled=await list(a,1);assert.equal(a.data.offers[0].given,'小星');
 await a.send('rename',{id:1,seal,name:'偷換'},409);
 await a.send('cancel',{id:1,token:cancelled});assert.equal(G.transfers(one(a)),0);
 let id=1;
 for(const [i,seller,buyer] of [[1,a,b],[2,b,c],[3,c,d]]){
  const token=await list(seller,id,price);
  await buyer.send('trail',{seal});assert.equal(buyer.data.trail.used,i-1);
  assert.equal(buyer.data.offers[0].ink,ink);
  m.advance(8640000);await buyer.send('take',{token});
  const plant=buyer.data.me.plants.find(p=>p.origin===seal);
  assert.equal(plant.given,'小星');assert.equal(plant.ink,ink);assert.equal(plant.since,start.since);
  assert.equal(plant.trades,i);assert.equal(plant.homedAt,buyer.data.now);assert.equal(G.ageDays(plant,buyer.data.now),i);
  assert.equal(G.remaining(plant),3-i);id=plant.id;
  await buyer.send('take',{token},409)
 }
 await d.send('rename',{id,seal,name:'黑糖🌵'});await d.send('list',{id,price:1},409);
 await d.send('wholesale',{id,price:20,seal},409);
 const x=await e.send('list',{id:1,price:0,kind:0,tier:0});await d.send('take',{token:x.offers[0].offer.token,id},409);
 await d.send('act',{id,action:'water'});assert.equal(G.remaining(one(d,id)),0);
 await a.send('join');const archive=await a.send('registry');assert.equal(archive.registry.rows[0].u,seal);
 const trace=(await a.send('trail',{seal})).trail;
 assert.deepEqual(trace.moves.map(x=>[x.from,x.to,x.used,x.age,x.price]),[[1,2,1,1,37],[2,3,2,2,37],[3,4,3,3,37]]);
 assert.equal(trace.owner,4);assert.equal(trace.age,3);
 assert(!JSON.stringify(trace).includes('黑糖'));assert(!/token|secret|ticket|rev"/.test(JSON.stringify(trace)));
 await e.send('trail',{seal},409);
});
test('A reciprocal swap records one debit on each living plant with one shared receipt',async()=>{
 const [,a,b]=await players(2,true),u=one(a).origin,v=one(b).origin;
 const offer=(await a.send('list',{id:1,price:0,kind:0,tier:0})).offers[0];
 await b.send('take',{id:1,token:offer.offer.token});await a.send('join');
 const ab=(await a.send('trail',{seal:u})).trail,ba=(await b.send('trail',{seal:v})).trail;
 assert.equal(ab.used,1);assert.equal(ba.used,1);assert.equal(ab.moves[0].ref,ba.moves[0].ref);
 assert.equal(ab.moves[0].peer,v);assert.equal(ba.moves[0].peer,u);assert.equal(ab.owner,2);assert.equal(ba.owner,1)
});
test('The same lot has five 24-hour rounds at exactly 5× recovery; after the last millisecond the plant cannot be recovered',async()=>{
 const [m,a,b]=await players(2),lot=await recycle(m,a);
 assert(lot);assert.equal(lot.floor,lot.coins*5);assert.equal(lot.min,lot.floor);
 assert.equal(lot.item.trades,1);assert.equal(lot.close,lot.at+day);
 await b.send('join');await b.send('trail',{seal:lot.u});assert.equal(b.data.trail.auction.missed,0);
 for(let i=1;i<=5;i++){
  till(m,a,lot.at+i*day-1);await a.send('join');
  const last=a.data.lots[0];assert.equal(last.missed,i-1);assert.equal(last.round,i);
  assert.equal(last.min,lot.floor);assert.equal(last.u,lot.u);assert.equal(last.close,lot.at+i*day);
  m.advance(1);
  await b.send('bid',bid(last),409);
  await a.send('join');if(i<5)assert.equal(a.data.lots[0].missed,i)
 }
 assert.equal(a.data.lots.length,0);
 const saved=(await a.send('trail',{seal:lot.u})).trail;
 assert.deepEqual(saved.moves.map(v=>v.k),['wholesale','destroy']);assert.equal(saved.owner,0);
 assert.equal(saved.moves[1].missed,5);assert.equal(saved.moves[1].at,lot.at+5*day);
 await a.send('join');assert.equal((await a.send('trail',{seal:lot.u})).trail.moves.length,2);
 await b.send('trail',{seal:lot.u},409)
});
test('Real concurrent bids, one escrow, exact refund, stale bid rejection, one winner even after many days offline',async()=>{
 const [m,a,b,c]=await players(3),lot=await recycle(m,a);const start=b.data.me.cash;
 await b.send('join');await c.send('join');
 for(const value of [0,-1,1.2,lot.floor-1,10000000])await b.send('bid',bid(lot,value),409);
 await b.send('bid',{...bid(lot),close:lot.close+1000},409);
 const results=await Promise.allSettled([b.send('bid',bid(lot)),c.send('bid',bid(lot))]);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 const [first,next]=results[0].status==='fulfilled'?[b,c]:[c,b];assert(m.stats.collisions>0);
 assert.equal(first.data.me.cash,start-lot.floor);
 assert.equal(first.data.me.bidHolds,1);assert.equal(G.space(first.data.me),G.Rack-6);
 await first.send('bid',bid(first.data.lots[0]),409);
 await next.send('join');const n=next.data.lots[0];
 assert.equal(n.min,lot.floor+1);await next.send('bid',bid(n));
 await first.send('join');assert.equal(first.data.me.cash,start);assert.equal(G.space(first.data.me),G.Rack-5);
 assert.equal(first.data.me.bidFunds,0);
 m.advance(7*day);await next.send('join');const pay=next.data.me.cash;
 assert.equal(pay,start-lot.floor-1);assert.equal(next.data.me.bidHolds,0);assert.equal(next.data.lots.length,0);
 const got=next.data.me.plants.find(r=>r.origin===lot.u);
 assert(got);assert.equal(got.trades,1);assert.equal(got.since,lot.item.since);assert.equal(got.homedAt,lot.close);
 await next.send('join');assert.equal(next.data.me.cash,pay);assert.equal(next.data.me.plants.length,6);
 await a.send('join');const trail=(await a.send('trail',{seal:lot.u})).trail;
 assert.deepEqual(trail.moves.map(m=>[m.k,m.used]),[['wholesale',1],['award',1]]);
 assert.equal(trail.moves[0].ref,trail.moves[1].ref);assert.equal(trail.moves[1].at,lot.close)
});
test('Third and last transfer via buyback, then a winning bid at the end of round five, cannot create a fourth transaction',async()=>{
 const [m,a,b,c,d]=await players(4,true);let id=1;
 for(const [x,y] of [[a,b],[b,c]]){await y.send('take',{token:await list(x,id,10)});id=y.data.me.plants.at(-1).id}
 const lot=await recycle(m,c,[id]);assert.equal(lot.item.trades,3);
 m.advance(day*5-1);await d.send('join');const final=d.data.lots[0];
 assert.equal(final.round,5);await d.send('bid',bid(final));m.advance(1);await d.send('join');
 const p=d.data.me.plants.at(-1);assert.equal(p.trades,3);assert.equal(p.origin,lot.u);
 await d.send('list',{id:p.id,price:40},409);const t=(await d.send('trail',{seal:lot.u})).trail;
 assert.equal(t.moves.at(-1).missed,4);assert.equal(t.used,3)
});
test('Local timed buyback never uploads. Saving, returning and settling twice cannot duplicate the plant or the bid',()=>{
 const t=1800000000000,s=G.initial(t),p=G.by(s,1);p.cycles=1;
 assert(G.trade(s,'sell',1,t));const r=G.myLots(s)[0],a=G.auction(r,t);
 assert(G.soloBid(s,r.u,a.floor,a.close,0,t));assert(!G.soloBid(s,r.u,a.floor,a.close,0,t));assert(G.valid(s));
 const x=JSON.parse(JSON.stringify(s));const cash=x.cash;
 assert(!G.settleSolo(x,a.close-1));assert(G.settleSolo(x,a.close));assert(!G.settleSolo(x,a.close+1));assert(G.valid(x));
 assert.equal(x.cash,cash);const q=x.plants.find(r=>r.origin===p.origin);assert(q);assert.equal(q.trades,1);
 assert(G.trade(x,'sell',q.id,a.close));assert(G.valid(x));assert(G.settleSolo(x,a.close+day*5));assert(G.valid(x));
 assert.equal(x.departures.at(-1).result,'destroy');assert.equal(G.myLots(x).length,0);
});
test('Day credit, discovery and rewards are authoritative in a connected garden',async()=>{
 const [m,a]=await players(1),day=G.civilDay(a.data.now),cash=a.data.me.cash;
 const check={category:'check',index:0,day};
 await a.send('claim',{...check,day:day+1},409);
 await a.send('claim',{...check,amount:5000,award:'seed'},409);assert.equal(a.data.me.cash,cash);await a.send('claim',check);assert.equal(a.data.me.cash,cash+5);await a.send('claim',check,409);
 await a.send('claim',{category:'daily',index:0,day},409);
 await a.send('study',{id:9999,kind:'look'},409);
 await a.send('study',{id:1,kind:'look'});
 await a.send('claim',{category:'daily',index:0,day});assert.equal(a.data.me.cash,cash+8);
 await a.send('claim',{category:'daily',index:0,day},409);m.advance(86400000);await a.send('claim',check,409);
 await a.send('claim',{...check,day:day+1});assert.equal(a.data.me.goals.series,2)
});
test('Four missed auctions survive a winning bid, second owner, private sale and a final buyback with only one round left',async()=>{
 const [m,a,b,c]=await players(3,true);const first=await recycle(m,a);
 m.advance(day*4+1);await b.send('join');await b.send('bid',bid(b.data.lots[0]));
 m.advance(day-1);await b.send('join');let p=b.data.me.plants.at(-1);
 assert.equal(G.misses(p),4);assert.equal(p.origin,first.u);
 const token=await list(b,p.id,12);assert.equal(b.data.offers[0].missCount,4);
 await c.send('join');await c.send('take',{token});const q=c.data.me.plants.at(-1);
 assert.equal(q.trades,2);assert.equal(G.misses(q),4);assert.equal(q.origin,first.u);
 await c.send('wholesale',{id:q.id,price:G.quote(q,c.data.now),seal:q.origin});const last=c.data.lots[0];
 assert.equal(last.round,5);assert.equal(last.missed,4);assert.equal(last.close-last.at,day);
 m.advance(day);await a.send('join');let t=(await a.send('trail',{seal:first.u})).trail;
 assert.equal(t.moves.at(-1).k,'destroy');assert.equal(t.moves.at(-1).missed,5);assert.equal(t.used,3);
 assert.equal(a.data.lots.length,0);assert.equal(t.moves.at(-1).at,last.close)
})