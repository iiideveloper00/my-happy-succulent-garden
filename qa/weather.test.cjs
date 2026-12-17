const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../src/model');
const t=1797462400000,D=G.dayMs;
const area=6;
function pots(){
 const s=G.initial();s.epoch=t;
 const p=s.plants[1],q=s.plants[0];
 for(const pot of [p,q])Object.assign(pot,{kind:1,sp:1,pot:2,size:4,look:492,site:0,guard:true,adapt:1});
 return {s,p,q}
}
const check=s=>assert(G.valid(JSON.parse(JSON.stringify(s))));
test('10× days, midnight boundary, warning with no lookahead mutation, preview isolation',()=>{
 const {s,p}=pots();
 assert.equal(G.weather(s,t+60000).minute,10);assert.equal(G.weather(s,t+16*360000-1).hour,23);assert.equal(G.weather(s,t+16*360000).day,2);
 assert.equal(G.weather(s,t+24*360000).hour,8);
 assert.equal(G.outlook(s,t+4*D).index,2);
 const info=G.outlook(s,t+5*D);
 assert(info.warning);assert(!info.storm);
 assert.equal(G.weather(s,info.arrival-1).kind,1);assert.equal(G.weather(s,info.arrival).kind,3);
 assert(!G.setDemoSky(s,2));G.sync(s,info.arrival);
 assert(!p.wet&&!p.tipped&&!p.grass);check(s);
});
test('Direct sun and lamps across midnight. Light intensity, duration and acclimation change outcomes independently',()=>{
 const {p,s}=pots(),sky=G.weather(s,t);
 const l={...G.preset(2),start:22,hours:6,lamp:1};
 assert.deepEqual(G.lightPlan(l,sky).lamp,[0,1,2,3,22,23]);
 assert.equal(G.planLight(p,l,sky),'dim');
 assert.equal(G.planLight(p,{...l,lamp:3},sky),'fit');
 assert.equal(G.planLight(p,{...l,lamp:2,hours:14},sky),'fit');
 assert(!G.lightPlan(l,sky).lit);assert(G.lightPlan(l,{...sky,hour:22}).lit);
 const wall=G.preset(1);assert.equal(G.planLight({...p,adapt:0},wall,sky),'hot');
 assert.equal(G.planLight(p,wall,sky),'fit');
 assert.equal(G.planLight(p,G.preset(0),sky),'fit');
 assert.equal(G.lightPlan(G.preset(3),sky).sun.length,9);
 assert.equal(G.lightPlan({...wall,shade:true},sky).direct,false);
 assert(G.install(s,6,l,t));const v=s.cash;assert.equal(v,115);
 assert(G.install(s,6,{...l,start:6,hours:14},t));assert.equal(s.cash,v);
 const span=G.duration(s,p,t);assert(G.install(s,6,{...l,air:true},t));assert(G.duration(s,p,t)<span);
 assert(G.construct(s,6,4));assert(s.land[6].plan.air);
 const short=structuredClone(s);short.cash=0;assert(!G.install(short,6,{...l,cover:true}));assert(!short.land[6].plan.cover);
 for(const bad of [{hours:0},{hours:13},{start:-1},{lamp:9},{place:7},{tie:'false'}]){
  const fake=structuredClone(s);Object.assign(fake.land[6].plan,bad);assert(!G.valid(fake))
 }
 check(s)
});
test('One storm wets exposed pot, protected twin stays dry. Shelter releases hold without erasing moisture or duplicating a cycle.',()=>{
 const {p,q,s}=pots(),a=t+3*D;
 G.install(s,6,G.preset(3),t);G.install(s,7,{...G.preset(3),cover:true},t);
 assert(!p.wet&&!q.wet);
 G.sync(s,a);assert.equal(p.wet,1);assert.equal(q.wet,0);const end=p.due;
 const until=p.soaked;assert.equal(G.moisture(p,until-5),1);assert(end>until);assert.equal(G.sync(s,a+20000),false);
 const garden=structuredClone(s),r=garden.plants[1];
 G.sync(garden,a+D);assert.equal(r.due,end);
 G.sync(garden,end);G.sync(garden,end+6000);assert.equal(r.cycles,1);
 assert(G.rescuePot(s,p,true,a+60000));assert(!p.soaked);assert.equal(G.moisture(p,a+60000),1);
 const due=p.due;assert(due<end);assert(Math.abs(G.moisture(p,(a+60000+due)/2)-.5)<.01);
 assert(!G.rescuePot(s,p,true,a+90000));assert.equal(p.due,due);
 assert(G.rescuePot(s,p,false,a+122000));assert.equal(p.soaked,until);assert.equal(p.due,end);check(s);
});
test('A roof stops rain. A tie prevents wind damage. Righting a pot or moving inside is idempotent.',()=>{
 const {s,p,q}=pots();Object.assign(s,{practice:true,weatherDemo:true,demoSky:0});
 G.install(s,6,{...G.preset(3),cover:true},t);G.install(s,7,{...G.preset(3),tie:true},t);
 assert(G.setDemoSky(s,4,t));assert(G.outlook(s,t).warning);
 assert(!p.tipped&&!p.wet);assert(G.setDemoSky(s,3,t));assert(p.tipped&&!p.wet);
 assert(q.wet&&!q.tipped);assert(!G.act(s,q,'clock',t));assert(G.secure(s,p));assert(!G.secure(s,p));
 assert(!G.setDemoSky(s,3,t));G.sync(s,t+500);assert(!p.tipped);
 assert(G.shelterArea(s,7,true,t));assert(q.wet&&!q.soaked);assert(G.act(s,q,'clock',t));assert(!q.wet);
 check(s);
});
test('Weed placement persists, growth slows only under crowding, plucking cannot be duplicated or counted twice',()=>{
 const {p,q,s}=pots();
 G.install(s,6,G.preset(3),t);G.sync(s,t+3*D);assert(G.weeds(p).length>=2);const id=p.grass[0];
 check(s);assert.deepEqual(G.weedSpot(p,id),G.weedSpot(structuredClone(p),id));
 assert(G.removeWeed(s,p,id));assert(!G.removeWeed(s,p,id));assert.equal(p.pulled,1);
 const sz=G.weeds(p).length;assert.equal(G.clearBed(s,6),sz);assert.equal(G.clearBed(s,6),0);
 assert.equal(G.weeds(p).length,0);G.sync(s,t+3*D+1);assert.equal(G.weeds(p).length,0);
 G.growGrass(q,4);assert.equal(G.weeds(q).length,4);Object.assign(q,{site:2});
 G.timed(s,q,'water',t+3*D);G.sync(s,q.due);assert.equal(q.size,4);G.clearBed(s,7);
 G.timed(s,q,'water',t+4*D);G.sync(s,q.due);assert.equal(q.size,5);check(s);
});
test('Weather plan follows the original rack through garden switching, never the active page by mistake',()=>{
 const {s,p}=pots();
 G.install(s,6,G.preset(3),t);assert(G.trade(s,'expand',0));assert(p.park);
 G.sync(s,t+3*D);assert(p.soaked);assert(!s.land[6].plan);assert(G.cellOf(s,p).plan);
 check(s);G.visit(s,0);assert(!p.park);assert.equal(G.cellOf(s,p),s.land[6]);check(s)
});