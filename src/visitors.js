// Rigid meshes for the open terrace. Leaf keys belong to their source, including
// leaves photographed as they fall and the same individual observed at ground level.
function terraceStage(p,incident){
 const floor=group(),wet=incident?.wet;
 seed=89431;
 soft(floor,0,-.22,0,14,.26,16,'#719b66');
 const terracotta=wet?['#936c58','#8c6f61','#957365']:['#dfb88e','#dbac7c','#e6bc8d','#e6b080'];
 for(let j=-4;j<9;j++)for(let i=-3;i<=3;i++){
  const z=j*.79,x=i*.99+.492*(j%2);
  soft(floor,x,-.067,z,.97,.119,.772,terracotta[Math.floor(rand()*terracotta.length)],.047);
  if(rand()<.4)for(let k=0;k<3;k++)ball(floor,x-.29+rand()*.56,0,z+rand()*.37-.18,.045,.007,.022,wet?'#6d5144':'#cc9872')
 }
 for(let i=-7;i<=7;i++){
  const x=i*.51;
  soft(floor,x,.96,-3.48,.47,2.15,.11,i%2?'#efd0a8':'#e9bc8a');
  ball(floor,x,2.02,-3.48,.235,.149,.055,i%2?'#efd0a8':'#e9bc8a');
  for(let n=0;n<4;n++)gem(floor,x+rand()*.29,1.75+rand()*1.1,-4.44-rand()*.78,.8,.78,.7,['#548e50','#4d975a','#98b857','#77aa56'][n])
 }
 for(const y of [.27,1.54])soft(floor,0,y,-3.36,8,.23,.133,'#f4d9b8');
 soft(floor,0,.17,-2.81,7,.46,.92,'#b96448');
 soft(floor,0,.41,-2.81,6.9,.087,.82,'#693b2e');
 soft(floor,0,.39,-2.33,6.9,.129,.09,'#ef9763');
 for(let i=0;i<40;i++){
  const x=rand()*6-3,z=-3.24+rand()*.81,h=.6+rand()*.7;
  ball(floor,x,.56,z,.29,.22,.36,['#739a39','#7eb37d','#8ac354','#406f45'][i%4]);
  if(i%2===0){
   stick(floor,[x,.52,z],[x-.04,h,z],.014,'#487848');
   const d=group(floor,x-.04,h,z);d.rotation.x=-.6;
   for(let n=0;n<6;n++)ball(d,.095*Math.sin(n*TAU/6),.095*Math.cos(n*TAU/6),0,.063,.061,.057,['#ffe4c3','#f49379','#ffbc53'][i%3]);
   ball(d,0,0,.046,.078,.073,.05,'#fb963a')
  }
 }
 for(const side of [-1,1]){
  const edge=group(floor,2.35*side,0,1.33);
  soft(edge,0,.13,0,.69,.32,7.28,'#8d6242');
  for(let j=0;j<22;j++)gem(edge,.36*rand()*-side,.32+rand()*.09,j*.31-3.25,.237,.23,.3,['#6d9849','#5e9050','#83ac59','#b2cf76'][j%4])
 }
 const plinth=group(floor,.805,0,-.62);
 for(const x of [-.66,.66])for(const z of [-.43,.43])soft(plinth,x,.19,z,.13,.38,.146,'#955431');
 soft(plinth,0,.32,0,1.81,.127,1.36,'#a96b3e');soft(plinth,0,.393,0,1.88,.12,1.39,'#f7c38e');
 for(let i=-2;i<=2;i++)soft(plinth,i*.364,.476,0,.339,.069,1.35,i%2?'#d4864b':'#ecac68');
 if(p.fence){
  const rail=group(floor,-.185,0,-.43);
  for(let i=-2;i<=2;i++){
   soft(rail,0,.47,i*.335,.115,1.01,.25,'#518d7a');
   ball(rail,0,.99,i*.335,.054,.095,.119,'#90af88')
  }
  for(const h of [.24,.65])soft(rail,-.067,h,0,.087,.15,1.77,'#d9eab9');
  for(const x of [.51,.9,1.29,1.68])soft(floor,x,.185,.164,.25,.502,.093,'#6ea58d');
  soft(floor,1.095,.33,.235,1.56,.107,.077,'#e6edbb')
 }
 if(p.windNet){
  for(const x of [-.14,1.718])stick(plinth,[x-.805,.46,-.64],[x-.805,2.76,-.64],.041,'#3f8067');
  for(let i=0;i<=10;i++)stick(plinth,[-.94,.66+i*.204,-.64],[.91,.66+i*.204,-.64],.019,'#8fc57e');
  for(let i=0;i<=9;i++)stick(plinth,[-.89+i*.197,.55,-.64],[-.89+i*.197,2.74,-.64],.012,'#35705d')
 }
 if(wet){
  for(const [x,z,k] of [[-1.44,.93,.34],[1.06,1.88,.74],[-.49,2.35,.63],[-.45,-1.1,.36]]){
   ball(floor,x,.009,z,k,.015,k*.52,'#75abb7');ball(floor,x-.21*k,.023,z+.31*k,.31*k,.008,.066*k,'#d1f8ef')
  }
 }
 if(incident?.cause==='wind'){
  const pin=group(floor,-1.15,.98,-.93);
  stick(pin,[0,-.98,0],[0,.69,0],.047,'#fbecd6');
  for(const [x,y,k] of [[-.19,.31,1],[.54,-.52,.5],[-.42,-.27,.58]]){
   const swirl=group(pin,x,y,.12,k);
   const path=[[-.56,.23,0],[.27,.23,0],[.43,.29,0],[.44,.45,0],[.34,.52,0],[.21,.46,0]];
   for(let j=1;j<path.length;j++)stick(swirl,path[j-1],path[j],.033,'#e4ffff');
   stick(swirl,[-.65,.11,0],[.02,.11,0],.027,'#d6ffff')
  }
 }
 return bake(floor)
}
function yardPet(cause){
 const bird=cause==='bird',dog=cause==='dog',cat=cause==='cat',guest=group();
 const cream='#fff1d6',ink='#382527',nose=cat?'#b55349':'#3a2528';
 const coat=dog?'#ce8546':cat?'#f0a036':'#b07850',stripe=cat?'#b85b29':'#92512f';
 const face=group(guest,0,bird?1.04:dog?1.01:1.13,.076);
 face.rotation.x=-.32;
 if(cause!=='wind')for(const side of [-1,1]){
  const x=side*.235;
  ball(face,x,bird?.025:.064,bird?.368:.50,.064,.083,.052,ink);
  ball(face,x-.013,bird?.049:.092,bird?.408:.548,.024,.027,.013,'#fffefb');
  ball(face,.343*side,-.065,bird?.291:.447,.07,.033,.04,'#e99975')
 }
 if(bird){
  ball(guest,0,.585,-.087,.51,.54,.437,'#9e5b35');
  ball(guest,0,.603,.047,.48,.491,.42,'#ece1bf');
  for(const side of [-1,1]){
   const f=group(guest,side*.487,.53,0);
   ball(f,0,0,0,.156,.33,.47,'#814a31').rotation.x=.39;
   for(let n=0;n<3;n++)ball(f,.024*side,.186-.11*n,.106-.06*n,.149,.066,.28,n===1?'#ffebc6':'#a9724e').rotation.x=.36;
   for(let j=-1;j<=1;j++)stick(guest,[side*.155,.12,.042],[side*.155+.1*j,.04,.267-Math.abs(j)*.036],.023,'#cf7237')
  }
  ball(face,0,0,0,.483,.425,.417,'#bb7946');ball(face,0,-.108,.061,.446,.341,.367,'#fff4d9');
  ball(face,0,-.211,.369,.124,.128,.079,ink);
  for(const side of [-1,1])ball(face,.36*side,-.097,.25,.077,.089,.075,'#5b3525');
  cyl(face,0,-.047,.524,.008,.12,.207,'#fba63d',5).rotation.x=1.67
 }else if(cat||dog){
  const tail=group(guest,-.27,.49,-.37);
  const points=dog?[[0,0,0],[-.41,.15,-.05],[-.51,.48,-.13],[-.37,.67,-.11],[-.215,.54,-.084]]:[[0,0,0],[-.38,.015,-.03],[-.58,.275,-.05],[-.63,.65,-.08],[-.58,.95,-.06],[-.43,1.096,-.039]];
  for(let i=1;i<points.length;i++){
   const col=i===points.length-1?cream:i%2===0?stripe:coat;
   stick(tail,points[i-1],points[i],.101,col);
   ball(tail,...points[i],.103,.104,.108,col)
  }
  ball(guest,0,.59,-.263,.49,.534,.617,coat);
  ball(guest,0,.52,.08,.404,.463,.401,cream);
  for(const side of [-1,1]){
   const x=.264*side;
   ball(guest,x,.324,.197,.185,.309,.174,coat);
   ball(guest,x,.117,.271,.205,.131,.222,cream);
   for(const d of [-1,1])ball(guest,x+d*.07,.128,.472,.013,.05,.009,'#c89a78');
   ball(guest,x*1.3,.285,-.508,.198,.24,.219,coat)
  }
  ring(guest,0,.775,.03,.42,.066,cat?'#2d746f':'#cd4750');
  ball(guest,0,.718,.492,.096,.101,.053,'#ffbf33');
  ball(face,0,0,0,.652,.553,.54,coat);
  ball(face,0,-.157,.117,.593,.365,.416,cream);
  ball(face,0,.047,.421,dog?.132:.09,.291,.127,cream);
  for(const side of [-1,1]){
   ball(face,side*.118,-.133,.495,.188,.155,.139,cream);
   if(cat){
    const ear=group(face,side*.4,.326,0);ear.rotation.z=-side*.3;
    cyl(ear,0,.147,0,.04,.269,.5,coat,5);
    cyl(ear,0,.14,.086,.009,.164,.354,'#e8867c',4);
    for(let i=0;i<3;i++)stick(face,[side*.172,-.154,.596],[side*(.535+i*.029),-.21+.097*i,.551],.009,'#795346');
    for(const n of [-1,1])ball(face,side*.55,.025+n*.118,.192,.099,.051,.176,stripe).rotation.z=side*n*.31
   }else{
    ball(face,side*.609,.006,.003,.215,.426,.274,'#7e462f').rotation.z=.339*side;
    ball(face,side*.224,.205,.492,.086,.04,.038,'#ffe2b8').rotation.z=-.36*side
   }
   stick(face,[0,-.142,.642],[side*.069,-.189,.638],.014,ink);
   stick(face,[side*.069,-.189,.638],[side*.124,-.159,.632],.013,ink)
  }
  if(cat)for(let i=-1;i<=1;i++)ball(face,.158*i,.381,.328,.055,.16,.07,stripe).rotation.x=-.73;
  else ball(face,0,-.251,.583,.077,.119,.052,'#e56b6e');
  ball(face,0,-.091,.638,dog?.108:.071,dog?.079:.046,.061,nose);
  ball(face,-.017,-.07,.692,.022,.012,.008,cream)
 }else if(cause==='wind'){
  for(let i=0;i<6;i++){
   const sock=group(guest,-.33+i*.149,1.57-Math.sin(i*.45)*.073,-.53);
   cyl(sock,0,0,0,.195-i*.024,.214-i*.024,.16,i%2?'#fcefd6':'#dc5847',12).rotation.z=-1.55
  }
 }else{
  ball(guest,0,.603,-.017,.473,.536,.381,'#30977f');
  for(const k of [-1,1]){
   ball(guest,.201*k,.154,.054,.16,.145,.27,'#784433');
   ball(guest,.46*k,.675,.035,.147,.241,.16,'#fbce80');
   ball(guest,.433*k,.597,.174,.126,.124,.121,'#ffdaaa')
  }
  ball(face,0,.054,-.035,.584,.597,.532,'#634034');ball(face,0,.015,.106,.512,.452,.416,'#ffdaaa');
  for(const i of [-1,0,1])ball(face,.28*i,.324,.351,.208,.102,.122,'#604032').rotation.z=i*.5;
  for(const i of [-1,1])stick(face,[0,-.167,.51],[.096*i,-.098,.492],.016,'#943f2e');
  cyl(face,0,.414,.006,.719,.723,.09,'#f8be59',28);ball(face,0,.464,0,.481,.281,.479,'#f6b143');
  ring(face,0,.521,0,.469,.035,'#327c66');
  for(const k of [-1,1])ball(face,k*.094,.766,.017,.148,.062,.084,'#5b974e').rotation.z=k*.52
 }
 return bake(guest)
}
function groundBlade(p,r){
 const g=group(),src=Garden.looseSource(p,r),arch=Garden.sprig(src),id=r.leaf;
 const kind=arch?twigBlade(src,arch.form,id%3):Garden.flap(src)?paddleGeo(src.blush):leafGeo(src.kind,false,src.gene,src.look%24,src.sp,mutationTint(src,id));
 const dry=['spent','dryLeaf'].includes(r.step),wet=r.step==='rot',tip=group(g,.245,.066,0);
 tip.rotation.y=-1.47;
 const leaf=shape(tip,dry?witheredBlade(kind,id,src.look,'dry',true):kind,wet?'#613329':0xffffff,0,0,0,.694,wet?.12:.61,.61);
 leaf.rotation.x=-.11;
 livingBlade(leaf,src,id,{dry:dry||wet,still:true});
 if(arch&&!dry&&!wet)pads(leaf,src,id,arch.form);
 if(r.step==='broken'||r.step==='damaged')for(let i=0;i<4;i++)ball(tip,.04*i-.069,.054,.042+(i%2?.044:0),.036,.04,.056,'#723826');
 if(r.step==='roots'||r.step==='bud')roots(g,.207,.169,0,.41);
 if(r.step==='bud'){
  const q={...src,...Garden.seedlingInfo(src,id,'leaf')};
  if(arch)sprigPlant(group(g,.223,.12,0),q,.016,.18);
  else crown(g,.219,.12,0,.244,q.kind,true,0,q.gene,q.look,1,0,q)
 }
 return bake(g)
}