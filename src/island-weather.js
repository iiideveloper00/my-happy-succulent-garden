// Physical racks share the same plan and light schedule as the projected daily strips.
function awning(a,o,sky){
 const indoors=Garden.indoor(o),lit=Garden.lightPlan(o,sky).lit;
 const frame=indoors?'#346f70':'#98603c';
 if(indoors||o.lamp||o.shade||o.cover||o.air){
  for(const sign of [-1,1]){
   soft(a,sign*.875,.78,-.665,.084,1.58,.087,frame,.027);
   box(a,sign*.875,1.53,-.44,.088,.08,.51,frame);
  }
  soft(a,0,1.52,-.665,1.85,.106,.09,frame,.025);
 }
 if(indoors){
  soft(a,0,.92,-.686,1.72,1.18,.083,sky.night?'#424f85':o.place===2?'#cae9df':'#98d5ee',.05);
  for(let x of [-.291,.291])box(a,x,.92,-.61,.045,1.14,.05,'#fff2da');
  box(a,0,1.09,-.61,1.72,.043,.051,'#fff2da');
  box(a,0,.355,-.598,1.82,.088,.228,'#e2b177')
 }
 if(!indoors&&o.cover){
  for(let i=0;i<9;i++)soft(a,-.86+.215*i,1.616,-.394,.216,.065,.85,i%2?'#6dafc7':'#cef3f5',.021).rotation.x=.18;
  box(a,0,1.564,.018,1.978,.114,.076,'#437d9a');
  for(let k=0;k<4&&sky.kind>=2;k++)ball(a,.88-(k%2)*1.76,1.46-Math.floor(k/2)*.37,.036,.035,.092,.035,'#a7edff')
 }
 if(o.shade){
  for(let i=0;i<8;i++){
   const strip=soft(a,-.86+.246*i,1.49,-.35,.245,.078,.71,i%2?'#44a485':'#246658',.024);strip.rotation.x=.12;
   soft(a,-.86+.246*i,1.374,-.011,.246,.171,.085,i%2?'#6db798':'#408267',.039)
  }
 }
 if(o.lamp){
  soft(a,0,1.36,-.265,1.62,.13,.304,'#48516b',.04);
  soft(a,0,1.29,-.152,1.53,.109,.269,lit?'#fff099':'#9ba1b5',.04);
  for(let i=0;i<5;i++)ball(a,-.61+i*.3,1.311,-.008,.046,.044,.02,lit?'#fffbe9':'#d2d9d9')
 }
 if(o.air){
  const fan=group(a,.777,1.064,-.413);
  ring(fan,0,0,0,.203,.041,'#344959').rotation.x=Math.PI/2;
  for(let j=0;j<4;j++){
   const t=group(fan);t.rotation.z=j*Math.PI*.5;
   ball(t,.107,0,.027,.094,.047,.039,'#e8fff1').rotation.z=.52
  }
  ball(fan,0,0,.043,.063,.063,.039,'#569a91')
 }
 if(o.tie){
  for(let sign of [-1,1])soft(a,sign*.899,.22,.11,.084,.12,1.32,'#305654',.025);
  soft(a,0,.204,.724,1.965,.056,.076,'#325e61',.024);
  for(let x of [-.78,.78])box(a,x,.25,.728,.123,.13,.07,'#ffe095')
 }
}
// Each weed is rooted to an individual, persistent, indexed spot at the pot rim.
function wildSprigs(a,p,scale,y){
 for(const id of Garden.weeds(p)){
  const {x,z,kind}=Garden.weedSpot(p,id),b=group(a,.552*scale*x,y,.552*scale*z);
  const pos=Math.atan2(x,z);
  b.rotation.y=pos;
  const age=Garden.weedAge(p,id);
  b.scale.setScalar([.78,1,1.18][age]);
  if(p.picking==='weed'){
   for(let i=0;i<4;i++){
    const x=(i-1.5)*.031,z=(i%2?1:-1)*.029;
    stick(b,[0,0,0],[x,-.08,z],.009,'#cca476');
    stick(b,[x,-.08,z],[x*.7,-.145-.02*i,z*1.5],.006,'#d8b684')
   }
   gem(b,0,-.053,0,.068,.047,.063,'#94633c')
  }
  const top=.32+.035*(id%4),r=.082+.023*kind;
  stick(b,[0,-.012,0],[0,top,.114],.014,'#407326');
  if(kind===0){
   for(let k=-2;k<=2;k++){
    const t=group(b);t.rotation.y=k*.72;
    gem(t,0,.163,.084,.024,.224-.018*Math.abs(k),.025,k%2?'#758e14':'#96ad23').rotation.x=.48+.11*Math.abs(k)
   }
   if(age>0)for(let j=0;j<5;j++)ball(b,0,top-.022+j*.032,.092+j*.017,.024,.042,.025,'#c5b85b');
  }else{
   const c=kind===1?'#66952b':'#419440';
   for(const sign of [-1,1]){
    const y=top*(sign>0?.70:.49);
    stick(b,[0,y,.075],[.108*sign,y+.043,.13],.009,c);
    ball(b,.136*sign,y+.053,.128,r*.68,.033,r*.48,c).rotation.z=.47*sign
   }
   for(let k=0;k<3;k++){
    const t=group(b,0,top,.11);t.rotation.y=k*TAU/3;
    ball(t,0,.033,.055,.048,.024,.076,c).rotation.x=-.35
   }
   if(kind===2&&age>0){
    for(let l=0;l<5;l++)ball(b,.044*Math.sin(l*TAU/5),top+.085,.113+.044*Math.cos(l*TAU/5),.033,.023,.036,'#fff7c9');
    ball(b,0,top+.106,.113,.035,.022,.036,'#efaa34')
   }
  }
  if(age===2){
   const stalk=top+.205;
   stick(b,[0,top,.11],[.041,stalk,.135],.011,'#728040');
   for(let i=0;i<6;i++){
    const x=.041+.047*Math.sin(i*TAU/6),z=.135+.052*Math.cos(i*TAU/6);
    gem(b,x,stalk+.014*(i%2),z,.029,.059,.026,i%2?'#d18f36':'#e8bc62')
   }
  }
 }
}