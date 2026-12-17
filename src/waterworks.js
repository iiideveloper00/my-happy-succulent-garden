// Props are temporary supports. Plants keep their registered slot, angle and identity.
function Waterworks(root,pots,tool,detail,requestFrame,project){
 const isBath=detail&&tool==='basin',precision=detail&&tool==='can';
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const calm=GardenDoor.reduced(),lightEffects=GardenDoor.quality()==='low';
 const brass='#bd8d55',bright='#eed397',dark='#173e35',jade='#477269',thread='#805729';
 const panels=group(root),plantBox=group(root),hardware=group(root);
 const spec=[],count=pots.length,cols=count===1?1:count<=4?2:3,rows=Math.ceil(count/cols);
 const width=cols*2.01+.48,length=rows*2.32+.46,normalBase=detail?.084:.052;
 let bath,can,hose,liquid,level=0,transition=null,angle=.68,fineAngle=.68;
 let phase='ready',start=performance.now(),aiming=false,aimX=0,aimZ=0,flight=null;
 let units=1,wall=detail?1:0;
 const coat=o=>{o.userData.handpainted=true;return o};
 function turned(g,points,col,n=64){
  const geo=cached('w-turn-'+n+'-'+points.flat().join(','),()=>new T.LatheGeometry(points.map(k=>new T.Vector2(...k)),n));
  return shape(g,geo,col,0,0,0)
 }
 function pipe(a,points,color,radius){
  const geo=cached('w-curve-'+radius+points.flat().join(','),()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(k=>V(...k))),40,radius,10,false));
  return shape(a,geo,color,0,0,0)
 }
 function plaque(g,x,y,z){
  const o=group(g,x,y,z);cyl(o,0,0,0,.065,.071,.024,brass,16);
  ring(o,0,.014,0,.053,.006,bright);
  box(o,0,.013,0,.065,.008,.008,thread).rotation.y=.63
 }
 function rack(){
  const deck=group(),w=width,d=length;
  // A drainage trough under individually spaced cedar slats.
  soft(deck,0,-.182,0,w,.236,d,dark,.089);
  soft(deck,0,-.08,0,w-.08,.064,d-.10,'#172e29',.028);
  const planks=rows*6+2,gap=.039,pitch=(d-.34)/planks,xyz=[],uv=[],index=[];
  for(let i=0;i<planks;i++){
   const z=-d*.5+.17+pitch*(i+.5),l=pitch-gap;
   soft(deck,0,-.031,z,w-.27,.125,l,i%3===0?'#966540':'#7d4b2d',.026);
   const x=(w-.29)*.5,k=xyz.length/3,z0=z-l*.5+.012,z1=z+l*.5-.012;
   xyz.push(-x,.034,z0,x,.034,z0,x,.034,z1,-x,.034,z1);
   const u0=i%2?.025:.1,v0=.03+i*.937/planks,v1=v0+.90/planks;
   uv.push(u0,v1,u0+.84,v1,u0+.84,v0,u0,v0);index.push(k,k+2,k+1,k,k+3,k+2);
   for(const side of [-1,1])if(i%3===1)plaque(deck,side*(x-.105),.04,z)
  }
  const grain=new T.BufferGeometry();grain.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  grain.setAttribute('uv',new T.Float32BufferAttribute(uv,2));grain.setIndex(index);grain.computeVertexNormals();
  const slats=coat(new T.Mesh(grain,new T.MeshPhongMaterial({map:SeaCourt.timber,color:'#d6c0a4',shininess:6,specular:0x26190b})));
  slats.receiveShadow=true;panels.add(slats);
  for(const side of [-1,1]){
   const x=(w*.5-.066)*side,z=(d*.5-.071)*side;
   soft(deck,x,-.009,0,.116,.232,d-.04,jade,.034);
   box(deck,x,.111,0,.031,.006,d-.12,brass);
   soft(deck,0,.001,z,w-.102,.228,.14,dark,.035);
   box(deck,0,.118,z,w-.17,.009,.014,bright);
   for(const sx of [-1,1]){
    const ox=(w*.5-.14)*sx;
    soft(deck,ox,.031,z,.251,.218,.148,brass,.021);
    plaque(deck,ox,.147,z);box(deck,x,-.088,z*.91,.139,.32,.212,brass)
   }
  }
  const edge=d*.5;
  for(const k of [-1,1])box(deck,k*.256,-.163,edge,.06,.145,.04,brass);
  soft(deck,0,-.157,edge+.023,.49,.084,.045,'#0f2721');
  for(let i=-3;i<=3;i++)box(deck,i*.064,-.163,edge+.048,.012,.098,.012,brass);
  panels.add(bake(deck));SeaCourt.shadowPlane(panels,-.47,.23,15);
  SeaCourt.halo(panels,0,-.31,0,w*1.42,d*1.36,.42)
 }
 function makePot(q){
  const base=group();plant(base,q,detail);const model=bake(base,detail);
  model.geometry.computeBoundingBox();model.rotation.y=-.18+(q.angle||0)*TAU/12;
  return model
 }
 function prepare(q,i){
  const line=Math.floor(i/cols),items=Math.min(cols,count-line*cols);
  const x=detail?0:(i%cols-(items-1)*.5)*2.01,z=detail?0:(line-(rows-1)*.5)*2.32;
  const body=group(plantBox,x,normalBase,z),mesh=makePot(q),b=mesh.geometry.boundingBox;
  const radius=Math.max(.52,...[b.min.x,b.min.z,b.max.x,b.max.z].map(Math.abs));
  const k=detail?Math.min(1.50,1.31/radius,3.04/b.max.y):Math.min(1.16,.871/radius,1.86/b.max.y);
  body.scale.setScalar(k);body.add(mesh);
  const size=(.79+q.pot*.15)*k;
  spec.push({q,body,mesh,x,z,k,size,h:b.max.y*k,soil:.65*size});
  if(!detail)SeaCourt.halo(panels,x,.041,z,size*1.64,size*1.6,.39)
 }
 function refresh(q){
  const st=spec.find(r=>r.q.id===q.id);if(!st)return;
  const next=makePot(q);disposeModel(st.mesh);st.body.add(next);st.mesh=next;st.q=q;
  requestFrame()
 }
 function makeBath(){
  // Open porcelain profile. The free surface always stays well below the pot rim.
  const sink=group(),d=group(sink,0,.083,0);
  turned(d,[[.01,.01],[1.174,.01],[1.213,.033],[1.229,.10],[1.32,.377],[1.323,.412],[1.304,.43],[1.25,.43],[1.216,.357],[1.148,.116],[1.13,.091],[.01,.091]],'#54897f',80).userData.clay=3;
  turned(d,[[1.239,.381],[1.188,.174],[1.144,.094],[.01,.094]],'#c6d8c3',80);
  ring(d,0,.414,0,1.29,.036,'#ebdfb8');ring(d,0,.378,0,1.317,.009,brass);
  ring(d,0,.128,0,1.244,.009,'#30594f');ring(d,0,.061,0,1.221,.01,'#e6cf98');
  for(let i=0;i<46;i++){
   const g=group(d);g.rotation.y=TAU*i/46;
   const f=group(g,0,.251,1.286);f.rotation.x=.27;
   ball(f,0,0,0,.013,i%2?.021:.015,.008,'#dbc58c');
   if(i%2===0)for(const sign of [-1,1])ball(f,.044*sign,0,0,.015,.052,.009,'#e1edda').rotation.z=sign*-.78
  }
  for(const side of [-1,1]){
   const a=group(d);if(side<0)a.rotation.y=Math.PI;
   pipe(a,[[1.226,.288,-.308],[1.46,.306,-.288],[1.543,.316,0],[1.46,.306,.288],[1.226,.288,.308]],brass,.035);
   for(const k of [-1,1])ball(a,1.25,.287,k*.298,.065,.057,.049,bright)
  }
  const base=bake(sink);panels.add(base);
  const waterDisc=new T.CircleGeometry(1.212,76),waterTint=[];
  for(let i=0;i<waterDisc.attributes.position.count;i++){
   const y=waterDisc.attributes.position.getY(i);
   const hue=new T.Color(i?y>0?'#438687':'#65a0a0':'#164d57');
   waterTint.push(hue.r,hue.g,hue.b)
  }
  waterDisc.setAttribute('color',new T.Float32BufferAttribute(waterTint,3));
  const water=coat(new T.Mesh(waterDisc,new T.MeshPhongMaterial({vertexColors:true,shininess:90,specular:0xc0f5ff,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide})));
  water.position.y=.357;water.rotation.x=-Math.PI/2;water.renderOrder=2;panels.add(water);
  const ripples=Array.from({length:3},(_,i)=>{
   const o=coat(new T.Mesh(new T.RingGeometry(.985,1,68),new T.MeshBasicMaterial({color:0xc8fbff,transparent:true,depthWrite:false})));
   o.position.y=.371+i*.002;o.rotation.x=-Math.PI/2;o.renderOrder=4;panels.add(o);return o
  });
  const edge=group();
  for(let i=0;i<12;i++){
   const t=.31+i*TAU/12,r=.99+.12*Math.sin(i*13);
   ball(edge,Math.cos(t)*r,.368,Math.sin(t)*r,.084+.035*Math.cos(i),.003,.009,'#f9ffe3').rotation.y=Math.PI*.5-t
  }
  const lip=bake(edge);lip.castShadow=false;panels.add(lip);
  const pot=spec[0];pot.body.position.y=1.09;
  const foot=group();cyl(foot,0,.008,0,.104,.101,.021,'#302119');
  pot.body.add(bake(foot));return {water,ripples,lip,pot}
 }
 function makeHose(){
  const all=group(),f=group(all);
  // Perforated brass rose, turned collar, lever and trailing green hose.
  turned(f,[[.016,.011],[.31,.011],[.36,.04],[.363,.117],[.303,.186],[.165,.262],[.122,.35]],'#af8647',56);
  cyl(f,0,.01,0,.313,.313,.023,'#534938',48);
  ring(f,0,.038,0,.339,.026,bright);ring(f,0,.117,0,.35,.011,'#674025');
  for(let j=0;j<3;j++)for(let i=0;i<6*(j+1);i++){
   const a=i*TAU/(6*(j+1));
   cyl(f,Math.cos(a)*(.071+.089*j),-.009,Math.sin(a)*(.071+.089*j),.022,.021,.021,'#dbc18a',8)
  }
  cyl(f,0,.322,0,.112,.144,.187,dark,24);
  for(const h of [.263,.315,.376])ring(f,0,h,0,.129,.016,bright);
  pipe(all,[[0,.39,0],[.04,.591,0],[.32,.69,0],[.72,.69,-.027],[1.57,.69,-.075]],'#a17c43',.092);
  const grip=group(all,.944,.69,-.037);grip.rotation.z=-Math.PI/2;grip.rotation.y=.045;
  cyl(grip,0,0,0,.14,.145,.719,dark,24);
  for(let i=-4;i<5;i++)ring(grip,0,i*.064,0,.14,.012,'#46786a');
  for(const z of [-.367,.371])cyl(grip,0,z,0,.152,.152,.073,bright,28);
  soft(all,.935,.885,-.012,.469,.06,.089,brass,.028).rotation.z=.144;
  cyl(grip,0,.5,0,.126,.136,.169,'#76472b',20);
  pipe(all,[[1.514,.69,-.075],[2.26,.58,-.165],[2.92,.68,-.34],[4.74,1.98,-1],[6.78,2.21,-1],[10,1.46,-2]],'#236352',.109);
  const obj=bake(all);hardware.add(obj);obj.visible=false;return obj
 }
 function stream(){
  const drop=new T.SphereGeometry(1,7,5);
  const mat=new T.MeshPhongMaterial({color:0xccf7ff,emissive:0x17414a,specular:0xffffff,shininess:98,transparent:true,opacity:.90,depthWrite:false});
  const sprites=new T.InstancedMesh(drop,mat,188);sprites.frustumCulled=false;sprites.userData.handpainted=true;
  sprites.renderOrder=8;root.add(sprites);
  const tmp=new T.Object3D(),Y=V(0,1,0),dir=V(),color=new T.Color();
  let i=0;
  const put=(x,y,z,r,h,dx,dy,dz,shine)=>{
   tmp.position.set(x,y,z);tmp.scale.set(r,h,r);dir.set(dx,dy,dz).normalize();
   tmp.quaternion.setFromUnitVectors(Y,dir);tmp.updateMatrix();
   sprites.setMatrixAt(i,tmp.matrix);sprites.setColorAt(i++,color.setHex(shine?0xffffff:0x78e4fe))
  };
  return {put,start(){i=0},end(){
   sprites.count=i;sprites.visible=i>0;sprites.instanceMatrix.needsUpdate=true;
   if(sprites.instanceColor)sprites.instanceColor.needsUpdate=true
  },close(){sprites.dispose()}}
 }
 function hitPoint(rec,a=.49){
  const r=rec.size*.467;
  return V(rec.x+r*Math.sin(a),rec.body.position.y+rec.soil,rec.z+r*Math.cos(a))
 }
 function hits(){
  return spec.map(st=>{
   const pt=project(st.x,st.body.position.y+st.soil,st.z),arc=hitPoint(st,angle);
   return {id:st.q.id,x:pt.x,y:pt.y,w:Math.max(46,Math.min(1.81/units,st.size*1.56/units)),
    reach:.47*st.size/units,tip:project(arc.x,arc.y,arc.z),z:st.z}
  })
 }
 function bathPose(t){
  let animate=false;
  if(transition){
   const f=calm?1:clamp((t-transition.t)/475);
   level=transition.from+(transition.to-transition.from)*smooth(f);
   if(f>=1)transition=null;else animate=true
  }
  const st=bath.pot;st.body.position.y=1.09-.905*level;
  st.body.rotation.z=phase==='up'&&!calm?-.075*Math.sin((1-level)*Math.PI):0;
  const surface=.358+.024*level;
  bath.water.position.y=surface;bath.lip.position.y=surface+.008;
  const age=t-start,still=phase==='ready'||age>2450;
  bath.ripples.forEach((o,i)=>{
   const f=(i/3+clamp(age/1900)*2)%1;
   o.visible=phase!=='ready'&&f<.988;
   o.scale.setScalar(.44+.75*f);o.position.y=surface+.005+i*.002;
   o.material.opacity=(.55-.39*f)*(still?.39:1)
  });
  if(phase==='down'&&age<1970){
   for(let i=0;i<13;i++){
    const f=(i/13+age/1050)%1,t=i*2.39,k=.515*st.size+f*.075;
    const r=.005+.024*Math.sin(f*Math.PI);
    liquid.put(Math.sin(t)*k,surface+.012+.073*f,Math.cos(t)*k,r,r,0,1,0,i%3===0)
   }
  }
  if(phase==='up'&&age>=170&&age<2130&&level<.64){
   const h=st.body.position.y-surface;
   for(let i=0;i<17;i++){
    const f=(age-183-54*i)/365;
    if(f<0||f>1)continue;
    const k=.016+Math.sin(i*40)**2*.01;
    liquid.put(.063*Math.cos(i*51),surface+h*(1-f*f),.035*Math.sin(i*26),k,k*(1.45+f),0,-1,0,i%4===0)
   }
  }
  if(animate||!calm&&!still)requestFrame()
 }
 function jets(a,b,t,head,many){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const jets=many?(lightEffects?6:14):1,parts=many?(lightEffects?7:10):(lightEffects?18:35);
  for(let j=0;j<jets;j++){
   const az=j*2.4,r=many?.218*Math.sqrt((j+.26)/jets):0,wx=r*Math.cos(az),wz=r*Math.sin(az);
   for(let i=0;i<parts;i++){
    const f=(i/parts+(t%304)/304+j*.32)%1;
    if(f>head||f<head-1&&head>1)continue;
    const d=.26*f+.74*f*f;
    const thin=many?.012+.005*(j%3):.016;
    const da=dy*(.26+f*1.48),h=Math.hypot(dx,da,dz)/parts*(many?.286:.615);
    liquid.put(a.x+dx*f+wx*(.58+f*.38),a.y+dy*d,a.z+dz*f+wz*(.58+f*.38),thin,h,dx,da,dz,(i+j)%8===0)
   }
  }
  if(head<.88)return;
  for(let i=0;i<(lightEffects?5:14);i++){
   const f=(i*.317+(t%268)/268)%1,rad=(many?.17:.026)+.157*f,o=i*2.399,k=.017*(1-.68*f);
   liquid.put(b.x+rad*Math.sin(o),b.y+.028+.109*4*f*(1-f),b.z+rad*Math.cos(o),k,k*1.44,.46*Math.sin(o),1-2*f,.46*Math.cos(o),i%3===0)
  }
 }
 let pouring=false;
 function flow(on){if(precision&&pouring!==on){pouring=on;requestFrame()}}
 function spoutPose(t){
  const hand=precision?can:hose;
  if(!hand)return;
  const st=flight?.rec||spec.find(p=>p.q.id===aiming)||spec[0];
  const f=flight?clamp((t-flight.start)/flight.duration):0;
  const moving=!!flight&&f<1;
  const side=precision?(fineAngle<-.18?-1:1):st.x>.5?-1:1;
  const k=precision?.66:count===1?.52:count<=4?.78:1.04;
  const target=hitPoint(st,precision?angle:side*.79);
  if(!precision&&aiming==='free'&&!moving)target.set(aimX,.765,aimZ);
  const parked=!precision&&!aiming&&!moving;
  if(parked)target.set(width*.5-.94,.4,-length*.5+.56);
  const pulse=pouring?1:moving?Math.min(smooth(f/.14),smooth((1-f)/.18)):0;
  if(precision&&moving){
   const a=fineAngle-.23*Math.sin(f*Math.PI);
   target.copy(hitPoint(st,a));angle=a
  }
  const drop=precision?.885:count===1?.8:1.37;
  const x=target.x+side*(precision?.238-.09*pulse:.41*k),z=target.z+(precision?.066:-.148*k);
  hand.visible=phase!=='done'||moving;
  hand.position.set(x,target.y+drop+(parked?.48:.12*(1-pulse)),z);
  hand.scale.set(side*k,k,k);
  hand.rotation.z=side*(precision?.38*pulse-.157:-.26);
  hand.rotation.x=precision?.03:-.29;hand.rotation.y=precision?side*(.788+Math.abs(target.x)*.53):-.21*side;
  if(!precision&&parked){
   hand.position.x=width*.5-.80;hand.position.y=.74;hand.position.z=-length*.5+.24;hand.rotation.y=-.22;
   hand.scale.setScalar(k*.884)
  }
  if(!calm&&(pouring||moving||!precision&&Number.isInteger(aiming)&&aiming>0)){
   const streamHead=moving?flight.tail?1+f:f<.21?f/.21:f>.74?1+(f-.74)/.26:1:1;
   jets(hand.position,target,t,streamHead,!precision);requestFrame()
  }
  if(flight&&!moving){flight=null;if(precision){phase='done';angle=fineAngle}requestFrame()}
 }
 function frame(camera,w,h,t){
  const tilted=detail?(isBath?.478:.955):1.022;
  const mid=detail?(isBath?1.074:.981):.455;
  const upper=h<650?64:82,lower=h<650?139:176,ratio=w/h;
  const height=detail?Math.max(3.45,(isBath?1.09:.08)+spec[0].h+.55):length*Math.sin(tilted)+1.27;
  const span=Math.max(detail?3.87:width+.276,height*w/Math.max(h-upper-lower,h*.48));
  units=span/w;
  const offset=(lower-upper)*.5*units;
  camera.left=-span*.5;camera.right=span*.5;
  camera.top=span*.5/ratio-offset;camera.bottom=-span*.5/ratio-offset;
  camera.position.set(0,mid+32*Math.sin(tilted),32*Math.cos(tilted));camera.lookAt(0,mid,0);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  liquid.start();if(isBath)bathPose(t);else spoutPose(t);liquid.end();
  return {span,wall}
 }
 function aim(id,px,py){
  aiming=id;
  if(aiming==='free'){
   const p=project(0,.765,0);aimX=(px-p.x)*units;aimZ=(py-p.y)*units/Math.sin(1.022)
  }
  requestFrame()
 }
 function nozzle(a){
  if(precision&&!flight&&phase!=='done'){
   angle=fineAngle=Math.max(-1.263,Math.min(1.263,a));requestFrame()
  }
 }
 function sprinkle(id,duration,tail=false){
  const rec=spec.find(r=>r.q.id===id);if(!rec)return;
  aiming=false;flight={rec,tail,duration:calm?1:duration,start:performance.now()};requestFrame()
 }
 function soak(down){
  start=performance.now();phase=down?'down':'up';
  transition={from:level,to:down?1:0,t:start};requestFrame()
 }
 function raise(fraction){
  if(!bath)return;
  level=clamp(fraction);transition=null;requestFrame()
 }
 if(detail){
  const bench=SeaCourt.tabletop();panels.add(bench);
  bench.userData.board.visible=!isBath;bench.userData.board.material.opacity=1;
  if(!isBath)wall=0
 }else rack();
 pots.forEach(prepare);
 if(isBath)bath=makeBath();
 if(precision)can=brassGooseneck(hardware);
 if(tool==='hose')hose=makeHose();
 liquid=stream();
 return {frame,hits,refresh,aim,nozzle,sprinkle,soak,raise,flow,close(){liquid.close()}}
}
