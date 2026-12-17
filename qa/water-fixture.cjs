 'use strict';
 const assert=require('node:assert/strict');
 function benchFixture(G,n=10,special=true){
  const now=Date.now(),s=G.openGarden(now);
  assert(G.move(s,1,0,now));
  Object.assign(s,{gardenSeed:0x3fb0e,firstSpecies:1,roof:1,guide:false});
  const species=[1,0,69,38,2,35,44,4,61,24];
  for(let i=0;i<n;i++){
   const sp=species[i%species.length],kind=G.flora[sp].kind;
   if(i)G.birth(s,kind,i,0,'母株',4);
   const p=s.plants[i];Object.assign(p,{sp,kind,pot:1,size:4,heads:1,paint:i%6,ink:78730+12139*i,look:141217+i*187,angle:i%5,phase:'idle',since:now,wet:0});
   delete p.juvenile;delete p.arrivalAt;delete p.site;p.adapt=1;
   if(sp===69)p.blush=.68;
   if(i===4){p.mix=1;p.shell=1}
  }
  if(special&&n>6)assert(G.timed(s,s.plants[6],'water',now));
  assert(G.valid(s));return s
 }
 module.exports=benchFixture;
