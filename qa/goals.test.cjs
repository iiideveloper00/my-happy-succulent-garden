const test=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const T=Date.UTC(2026,11,14,17),DAY=86400000,D=G.civilDay(T);
const game=()=>{const s=G.initial();s.epoch=T;s.plants.forEach(p=>Object.assign(p,{site:2,since:T,registeredAt:T}));return s};
const reload=s=>{const copy=JSON.parse(JSON.stringify(s));assert(G.valid(copy));return copy};
const cant=(s,...args)=>{const snap=JSON.stringify(s);assert.equal(G.claim(s,...args),false);assert.equal(JSON.stringify(s),snap)};
test('Taipei sign-in, daily progress and calendar gates work independently of growth time',()=>{
 const s=game(),midnight=T+23*3600000;
 assert.equal(G.civilDay(midnight-1),D);assert.equal(G.civilDay(midnight),D+1);
 assert.equal(G.missionPage(s,T).date,'2026-12-15');
 const cash=s.cash;
 cant(s,'daily',0,D,T);cant(s,'check',-1,D,T);cant(s,'check',0,D-1,T);
 assert(G.claim(s,'check',0,D,T));assert.equal(s.cash,cash+5);
 cant(reload(s),'check',0,D,midnight-1);assert(G.study(s,'look',1,midnight-1));
 const after=G.missionPage(s,midnight);assert(!after.daily[0].done&&after.narrative[0].done&&!after.signed);
 cant(s,'daily',0,D,midnight);cant(s,'check',0,D,midnight);
 assert(G.claim(s,'check',0,D+1,midnight));assert.equal(s.goals.series,2);
 assert.equal(G.missionPage(s,T),null);cant(s,'check',0,D,T);assert(!G.study(s,'read',2,T));
 assert(G.claim(reload(s),'check',0,D+3,T+DAY*3));assert(G.claim(s,'check',0,D+3,T+DAY*3));assert.equal(s.goals.series,1);
 assert(G.valid(s));
 const village=game();village.practice=true;assert.equal(G.missionPage(village,T),null);cant(village,'check',0,D,T);
 assert(!G.study(village,'read',3,T));assert.equal(village.goals,undefined);
});
test('Ten different objectives give ten single-use rewards from actual care, a sale and an offset',()=>{
 let s=game();
 assert(!G.study(s,'look',999,T));assert(!G.study(s,'read',-1,T));assert(!G.study(s,'money',1,T));
 for(const id of [1,1,1])assert(G.study(s,'look',id,T));assert.equal(G.missionPage(s,T).daily[4].count,1);
 for(const id of [2,3])assert(G.study(s,'look',id,T));assert(G.study(s,'read',1,T));
 for(const [i,a] of [[4,'lock'],[1,'water'],[2,'water'],[3,'offset']])assert(G.timed(s,G.by(s,i),a,T));
 G.by(s,3).seed=4;
 assert.equal(G.missionPage(s,T).daily[6].done,false);cant(s,'daily',9,D,T);cant(s,'narrative',1,D,T);
 const t=1+Math.max(...s.plants.map(p=>p.due||T));assert(G.sync(s,t));assert(G.timed(s,G.by(s,3),'pot',t));
 assert(G.trade(s,'sell',1,t));assert(!G.trade(s,'sell',1,t));assert.equal(s.departures[0].how,'wholesale');
 let m=G.missionPage(s,t);assert.equal(m.daily.length,10);assert(m.daily.every(a=>a.done&&!a.paid));
 assert.equal(m.route,'分株');assert.equal(m.channel,'批發市場');
 const funds=s.cash,fert=s.goods[3],size=s.plants.length;
 for(let i=0;i<m.daily.length;i++){
  const r=G.claim(s,'daily',i,D,t);assert(r);s=reload(s);cant(s,'daily',i,D,t);
  if(i===9)assert(G.by(s,r.newId).arrivalAt>t)
 }
 assert.equal(s.cash,funds+35);assert.equal(s.goods[3],fert+2);assert.equal(s.plants.length,size+1);
 for(let i=0;i<6;i++){assert(G.claim(s,'narrative',i,D,t));cant(s,'narrative',i,D,t)}
 assert.equal(s.goals.chapter,6);assert(G.valid(s));assert(G.missionPage(s,t).daily.every(r=>r.paid));
});
test('Atlas rewards use actual species, including species already sold, with no duplicate credit',()=>{
 const s=game();
 cant(s,'shelf',0,D,T);assert(G.purchase(s,3,0,-1,T));assert(G.purchase(s,3,0,-1,T));
 assert.equal(G.missionPage(s,T).have,4);cant(s,'shelf',0,D,T);
 assert(G.purchase(s,4,0,-1,T));assert(G.claim(s,'shelf',0,D,T));
 cant(reload(s),'shelf',0,D+1,T+DAY);assert.equal(G.missionPage(s,T).have,5);
 const bad=reload(s);bad.goals.paid=1023;assert(!G.valid(bad));
});
test('Individually named plants keep their code, parentage, species and markings when moved, renamed and sold',()=>{
 let s=game(),p=G.by(s,1),u=G.accession(p),ink=p.ink;
 for(const invalid of [null,{},'一二三四五六七八九十甲乙丙','<b>','害" onload=', 'A\u202eb','🪴<script>'])assert(!G.rename(s,1,invalid,u));
 assert(!G.rename(s,1,'別株',G.accession(G.by(s,2))));
 assert(G.rename(s,1,'  小 滿🌿  ',u));assert(G.move(s,1,9));
 s=reload(s);p=G.by(s,1);assert.equal(p.given,'小 滿🌿');assert.equal(p.ink,ink);
 const kid=G.birth(s,p.kind,-1,p.id,'葉插');assert.equal(kid.ancestor,u);assert.notEqual(kid.origin,u);assert.equal(kid.given,undefined);
 assert(G.rename(s,1,'',u));assert.equal(p.given,'');assert(G.rename(s,1,'荷葉',u));
 p.cycles=1;assert(G.trade(s,'sell',1,T));assert.equal(reload(s).departures[0].u,u);assert.equal(s.departures[0].given,'荷葉');assert.equal(kid.ancestor,u)
});