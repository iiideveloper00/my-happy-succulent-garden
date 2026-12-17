const wood='#734432',cream='#f1e5c4',plank='#a57048',soil='#70503c';
function spot(i){return {x:(i%3-1)*2.2,z:Math.floor(i/3)*2.1-4.6}}
// Architectural models. They are also used as the shop specimens.
const Workshop=(()=>{
 const verde='#244439',green='#3a695c',brass='#c99a53',copper='#a0643f',ebony='#4b3326',wax='#d9b782',celadon='#7aa298';
 const touch=o=>{o.userData.clay=5;return o};
 function castIron(a,y,r,c){
  cyl(a,0,y,0,r+.005,r,.041,c,28);
  ring(a,0,y+.02,0,r,.009,brass)
 }
 function tub(a,x,z,w,y,c){
  const g=group(a,x,0,z);g.scale.set(w,y,w);
  touch(cyl(g,0,.49,0,.904,.71,.92,c,28));
  cyl(g,0,.054,0,.762,.747,.093,ebony,28);
  ring(g,0,.729,0,.86,.022,brass);
  touch(cyl(g,0,.868,0,.948,.936,.175,c,28));
  ring(g,0,.95,0,.925,.036,wax);ring(g,0,.93,0,.828,.049,ebony);
  cyl(g,0,.93,0,.826,.824,.04,soil,24);
  for(let i=0;i<21;i++){
   const p=group(g);p.rotation.y=2.39996*i;
   gem(p,0,.966,.18+(i*17%13)*.05,.037+i%4*.009,.034,.067,['#987557','#c3a16f','#675039'][i%3])
  }
  return g
 }
 // Flowers are decorative miniatures, separate from the living succulents.
 function petals(g,x,y,z,scale,color,tilt){
  const f=group(g,x,y,z,scale);f.rotation.x=-tilt;
  f.rotation.y=x+z*2;
  for(let i=0;i<5;i++){
   const petal=group(f);petal.rotation.y=i*TAU/5;
   ball(petal,0,.02,.085,.072,.036,.101,color).rotation.x=-.32
  }
  ball(f,0,.054,0,.065,.05,.065,'#ca8e2e')
 }
 function stem(g,x,y,z,k,blossom,index){
  const a=group(g,x,y,z,k);a.rotation.y=index*2.4;
  const c=['#4c7046','#729458','#436c4a','#7d9250','#66946d'];
  for(let i=0;i<9;i++){
   const k=group(a);k.rotation.y=i*TAU/9;
   const length=.167+.016*((i*7)%5),h=.08+.039*(i%4);
   const b=ball(k,0,h,.147,.092,.041,length,c[(index+i)%c.length]);b.rotation.x=-.27-i%3*.29;
  }
  if(blossom){
   const h=.352+index%4*.042;
   stick(a,[0,.067,0],[.025,h,.011],.017,'#50743d');
   petals(a,.025,h,.011,.91,blossom,.07+.136*(index%3))
  }
 }
 function orchard(g){
  tub(g,0,0,.55,.38,verde);
  const arc=[[0,.29,0],[-.17,.68,.11],[-.063,.999,.115],[.117,1.212,0],[.064,1.553,0]];
  for(let i=0;i<arc.length-1;i++){
   const r=.097-i*.018;stick(g,arc[i],arc[i+1],r,wood);
   ball(g,...arc[i],r,r,r,wood)
  }
  for(let i=0;i<8;i++){
   const phi=i*2.4,rad=i===7?.02:.46+.12*(i%2),x=Math.cos(phi)*rad,z=Math.sin(phi)*rad;
   const h=1.18+i*.102+(i%3)*.073;
   const origin=arc[Math.min(4,1+Math.floor(i/2))];
   const tip=[x*.84,h-.18,z*.85];
   stick(g,origin,tip,.037-i*.002,wood);stick(g,tip,[x,h,z],.017,wood);
   const a=group(g,x,h,z);
   for(let j=0;j<7;j++){
    const b=group(a);b.rotation.y=2.398*j;
    gem(b,0,.04*(j%4),.152,.103,.056,.227,['#526f52','#778356','#5c8045','#6e9b69'][(i+j)%4]).rotation.x=-.37
   }
   const pink=['#d67774','#f0a08f','#ebbfaa','#e08d91'];
   petals(a,-.031,.241,.11,.98,pink[i%4],.49);
   petals(a,.139,.183,-.067,.79,pink[(i+2)%4],.1);
   for(let j=0;j<4;j++)gem(a,.27*Math.sin(j*2.4),.117+j*.017,.23*Math.cos(j*2.4),.061,.078,.06,pink[(j+i)%4])
  }
 }
 function posy(g){
  tub(g,0,0,.73,.324,'#a36043');
  for(let i=0;i<10;i++){
   const x=.48*Math.cos(i*2.4),z=.48*Math.sin(i*2.4),d=i>.1?.98:0;
   stem(g,x*d,.31+((i*7)%5)*.031,z*d,i===0?1.47:.808+(i%3)*.11,['#fff1cf','#dd8c72','#db7d5f','#e2bd7b','#fff4c9'][i%5],i)
  }
 }
 function visitor(a,x,y,z,k){
  const b=group(a,x,y,z,k);b.rotation.y=-.317;
  ball(b,0,.297,-.03,.249,.254,.332,'#986648');
  ball(b,0,.29,.082,.216,.225,.265,'#e0bd8e');
  ball(b,0,.54,.1,.228,.21,.241,'#925437');
  ball(b,0,.482,.193,.216,.148,.159,'#f0ddaf');
  for(const m of [-1,1]){
   ball(b,.137*m,.564,.281,.034,.04,.039,'#2c241d');ball(b,.138*m,.579,.317,.009,.01,.006,'#fff6d6');
   ball(b,.157*m,.441,.257,.057,.041,.02,'#66372a');
   const wing=group(b,m*.183,.309,-.101);wing.rotation.x=.196;
   for(let j=0;j<3;j++)ball(wing,j*m*.022,.063-j*.073,-.055*j,.052,.077,.246,['#6e4734','#b68a5b','#6e4831'][j]);
   stick(b,[m*.106,.04,.03],[m*.104,.172,0],.021,'#7e4f35');
   ball(b,.105*m,.022,.097,.042,.022,.092,brass)
  }
  cyl(b,0,.498,.371,.009,.061,.11,'#ba7932',6).rotation.x=Math.PI/2;
  for(let j=-1;j<2;j++)ball(b,j*.053,.32,-.387,.048,.038,.214,ebony).rotation.x=.22
 }
 function swing(a){
  for(let m of [-1,1]){
   for(let n of [-1,1]){
    stick(a,[m*.68,0,n*.463],[m*.68,1.533,0],.055,verde);
    cyl(a,m*.68,.061,n*.447,.071,.078,.113,brass,12)
   }
   stick(a,[m*.68,.45,-.316],[m*.68,.45,.316],.034,green);
   stick(a,[m*.682,1.013,.151],[m*.344,1.511,0],.032,verde);
   for(let n of [-1,1])stick(a,[m*.433,.432,.066+n*.174],[m*.433,.789,.067],.015,brass);
   stick(a,[m*.433,.789,.067],[m*.433,1.535,0],.017,'#af885b');
   const stop=group(a,.433*m,1.534,0);stop.rotation.z=Math.PI/2;
   cyl(stop,0,0,0,.083,.083,.077,brass,16);
   ball(a,m*.851,1.534,0,.078,.084,.081,brass);
   box(a,.422*m,.63,-.148,.054,.409,.038,ebony)
  }
  cyl(a,0,1.534,0,.066,.066,1.741,verde,16).rotation.z=Math.PI/2;
  for(let j=0;j<3;j++)soft(a,0,.436,.169*j-.099,1.018,.069,.155,j%2?copper:plank,.021);
  for(let i=0;i<2;i++)soft(a,0,.669+i*.141,-.167,1.018,.128,.052,i?plank:copper,.012);
  for(let i=-1;i<=1;i++)gem(a,.407*i,.81,-.128,.023,.024,.013,brass);
  visitor(a,0,.47,.152,.96)
 }
 function water(a){
  const stone='#779487',dark='#2a544d',rim='#b7ad84';
  cyl(a,0,.064,0,.708,.762,.126,dark,32);
  touch(cyl(a,0,.21,0,.811,.671,.246,stone,32));
  ring(a,0,.151,0,.728,.019,brass);
  castIron(a,.34,.807,dark);
  ring(a,0,.365,0,.773,.036,rim);
  cyl(a,0,.353,0,.729,.727,.026,'#408284',40);
  ring(a,0,.367,0,.555,.008,'#6ea6a3');
  cyl(a,0,.471,0,.18,.275,.26,dark,24);
  cyl(a,0,.683,0,.105,.131,.398,stone,24);
  ring(a,0,.564,0,.147,.024,brass);
  cyl(a,0,.841,0,.446,.173,.203,dark,32);
  ring(a,0,.949,0,.442,.027,rim);
  cyl(a,0,.942,0,.426,.385,.037,'#648f89',32);
  for(let i=0;i<5;i++){
   const o=group(a);o.rotation.y=i*TAU/5;
   const pts=[[.37,.964,0],[.43,.978,0],[.47,.939,0],[.506,.812,0],[.528,.638,0],[.545,.377,0]];
   for(let j=1;j<pts.length;j++)stick(o,pts[j-1],pts[j],.014+(i%3)*.004,j%2?'#b0d8d1':'#88beba');
   gem(o,.545,.371,0,.08,.027,.058,'#9eccbd');
   box(o,.072,.166,.709,.057,.166,.06,dark)
  }
  cyl(a,0,1.013,0,.081,.144,.12,dark,22);
  ball(a,0,1.136,0,.121,.146,.121,brass);
  ring(a,0,1.068,0,.09,.026,dark)
 }
 function trestle(a,base){
  const k=base===1?.412:.19;
  for(const m of [-1,1]){
   for(const sign of [-1,1]){
    const x=m*.721,z=sign*.532;
    box(a,x,k*.44,z,.105,k*.88,.094,verde);
    box(a,x,.037,z,.118,.062,.111,brass)
   }
   box(a,m*.735,k-.117,0,.129,.113,1.405,green);
   box(a,0,k-.09,.646*m,1.716,.116,.053,verde);
   box(a,0,k-.084,.679*m,1.541,.015,.006,brass)
  }
  for(let j=-3;j<=3;j++){
   const z=j*.194;
   touch(soft(a,0,k-.048,z,1.786,.096,.184,[plank,'#bc885b','#9a6e4f','#aa754a'][(j+3)%4],.023));
   for(const s of [-1,1])cyl(a,.739*s,k,z,.021,.021,.01,brass,8)
  }
  if(base!==1)canopy(a,base);
  return k
 }
 function canopy(a,id){
  for(const side of [-1,1]){
   const b=group(a,side*.816,0,-.621);
   cyl(b,0,1.042,0,.04,.043,2.041,verde,10);
   for(const y of [.256,1.801,2.026])cyl(b,0,y,0,.058,.059,.073,brass,10);
   stick(b,[0,1.65,0],[0,1.996,.434],.02,green);stick(b,[0,2.001,-.124],[0,2.001,.581],.035,verde)
  }
  if(id===2){
   const a1=group(a,0,2.047,-.398);a1.rotation.x=.163;
   for(let j=-4;j<=4;j++){
    const x=j*.209,c=j%2?'#c3b79a':'#39675c';
    touch(soft(a1,x,0,0,.204,.053,.771,c,.021));
    box(a1,x,-.058,.374,.203,.125,.024,c);
    ball(a1,x,-.103,.374,.102,.081,.013,c)
   }
   for(const end of [-1,1])stick(a1,[-.96,0,.376*end],[.96,0,.376*end],.023,brass)
  }else{
   const a1=group(a,0,1.978,-.292);
   soft(a1,0,0,0,1.924,.162,.407,verde,.038);
   soft(a1,0,-.031,0,1.952,.034,.425,brass,.012);
   for(const side of [-1,1])box(a1,0,-.118,.096*side,1.802,.084,.125,'#fff1b8');
   for(let j=-4;j<=4;j++)box(a1,j*.152,.085,0,.066,.015,.21,ebony);
   for(const x of [-.886,.886])cyl(a1,x,.092,0,.035,.031,.045,brass,8);
   stick(a1,[.862,0,.203],[.862,-.436,.203],.009,ebony);
   gem(a1,.862,-.453,.203,.034,.064,.034,brass)
  }
 }
 function bed(a){
  cyl(a,0,.112,0,.926,.865,.204,ebony,32);cyl(a,0,.239,0,.881,.88,.044,soil,32);
  for(let i=0;i<24;i++){
   const b=group(a);b.rotation.y=TAU*i/24;
   touch(box(b,0,.169,.922,.241,.302,.069,i%2?plank:'#9a6043'));
   if(i%4===0)stem(b,0,.26,.822,.424,i%8?'#ffebbf':'#e39472',i)
  }
  ring(a,0,.264,0,.952,.021,verde);ring(a,0,.083,0,.95,.019,brass);
  return .275
 }
 function tiles(a){
  for(const j of [-1,0,1]){
   const g=group(a,j*.231,0,j*.568);g.rotation.y=j*.088;
   touch(soft(g,0,.035,0,1.18,.079,.511,'#584b3c',.053));
   touch(soft(g,0,.073,0,1.135,.035,.461,j?'#75807b':'#9a9b86',.032));
   for(const x of [-.464,.464])gem(g,x,.096,0,.031,.004,.044,brass);
   for(let i=0;i<7;i++)gem(g,.286*Math.cos(i*13+j),.092,.133*Math.sin(i*5),.046,.004,.022,i%2?'#655e52':'#b6ac8e')
  }
  return .093
 }
 // A draining wood insert while cuts dry, then a filled propagation pan.
 function nurseryTray(a,dry,wet){
  const rim='#315446',inside='#4e4437';
  touch(soft(a,0,.126,0,1.566,.198,1.015,rim,.063));
  touch(soft(a,0,.209,0,1.638,.121,1.092,'#476e5d',.052));
  soft(a,0,.258,0,1.644,.018,1.103,brass,.019);
  soft(a,0,.273,0,1.559,.027,1.033,inside,.024);
  for(const m of [-1,1]){
   for(const side of [-1,1]){
    cyl(a,.667*m,.018,.397*side,.058,.048,.036,ebony,10);
    cyl(a,.758*m,.327,.486*side,.016,.016,.011,brass,10)
   }
   touch(soft(a,.789*m,.292,0,.084,.074,1.094,rim,.022));
   touch(soft(a,0,.292,.507*m,1.574,.074,.082,rim,.023));
   stick(a,[.818*m,.282,-.197],[.897*m,.319,-.197],.016,brass);
   stick(a,[.818*m,.282,.197],[.897*m,.319,.197],.016,brass);
   stick(a,[.897*m,.319,-.197],[.897*m,.319,.197],.024,brass);
   for(let j=0;j<4;j++)box(a,m*(.597-j*.041),.166,.533,.017,.082,.018,brass)
  }
  soft(a,0,.166,.548,.411,.133,.019,ebony,.012);
  soft(a,0,.166,.563,.373,.102,.014,brass,.015);
  for(const side of [-1,1])gem(a,.146*side,.166,.576,.014,.013,.006,inside);
  if(dry){
   for(let i=-6;i<=6;i++){
    touch(soft(a,.112*i,.294,0,.1,.046,.943,[plank,'#b38962','#9b7353'][(i+6)%3],.014));
    for(const end of [-1,1])cyl(a,i*.112,.318,.403*end,.009,.009,.004,'#765536',8)
   }
  }else{
   touch(soft(a,0,.284,0,1.522,.054,.941,'#684a38',.025));
   for(let j=0;j<122;j++){
    const k=.021+.022*rand();
    gem(a,(rand()-.5)*1.432,.31+rand()*.012,(rand()-.5)*.86,k,k*.509,k*.84,
     ['#8d674a','#c1aa7e','#795337','#a16f4e','#c0a38a','#543625'][j%6]).rotation.y=2.44*j
   }
   if(wet){
    soft(a,0,.327,0,1.49,.041,.914,'#648a85',.021);
    for(let i=0;i<7;i++){
     const u=group(a,Math.sin(i*2.38)*.533,.348,.309*Math.cos(i*.91));
     ball(u,0,0,0,.037,.006,.018,'#c7ece3');ring(u,0,.001,0,.071,.004,'#90bdb9')
    }
   }
  }
 }
 return {posy,swing,water,orchard,trestle,bed,tiles,nurseryTray}
})();
function prop(a,id){
 if(id==='flowers')Workshop.posy(a);
 if(id==='tree')Workshop.orchard(a);
 if(id==='swing')Workshop.swing(a);
 if(id==='fountain')Workshop.water(a)
}
function fixture(a,id){
 return [1,2,3].includes(id)?Workshop.trestle(a,id):id===4?Workshop.bed(a):id===5?Workshop.tiles(a):.022
}
function studio(){return SeaCourt.tabletop()}