// Independent title scene. It never instantiates a garden or reads a player's collection.
function frontPorch(canvas,village,initial,themeSeed){
 const detail=GardenDoor.quality();
 const renderer=new T.WebGLRenderer({canvas,antialias:detail!=='low',alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(detail==='low'?1:detail==='mid'?1.5:2,window.devicePixelRatio||1));
 renderer.shadowMap.enabled=detail!=='low';renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,8,-8,.1,80);
 const morning=new T.DirectionalLight(0xffefc9,2.35);morning.position.set(-4.9,10,4.4);morning.castShadow=true;
 Object.assign(morning.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:23});
 const resolution=detail==='high'?1024:512;morning.shadow.mapSize.set(resolution,resolution);morning.shadow.bias=-.00032;morning.shadow.normalBias=.022;
 const glow=new T.DirectionalLight(0xffefc7,1.1);glow.position.set(-2,6,-6);
 scene.add(morning,glow,new T.HemisphereLight(0xfffcef,0xffebcb,1.45));
 const deck=group(),left='#795541',sand='#d19864',honey='#e0a269',maple='#bd7a49';
 seed=themeSeed|0;
 for(let i=0;i<9;i++){
  const z=(i-4)*.625-.15;
  soft(deck,0,-.092,z,10,.178,.609,[sand,honey,'#eab57c',honey][(i*3)%4],.043);
  for(let j=0;j<23;j++){
   const y=z+.45*(rand()-.5),x=(rand()-.5)*9;
   ball(deck,x,-.003,y,.08+rand()*.284,.002,.006+rand()*.009,j%3?'#cc8756':'#ffcb8e')
  }
 }
 soft(deck,0,-.45,2.37,10,.59,.17,maple);
 soft(deck,0,-.25,2.45,10,.082,.12,'#efbc7c');
 for(const x of [-3.24,3.24]){
  soft(deck,x,1.13,-3.2,.19,5.7,.19,'#c78855');
  soft(deck,x,1.18,-3.17,.095,5.6,.184,'#ffd691')
 }
 for(let j=0;j<20;j++){
  const x=(j-9.5)*.52;
  soft(deck,x,.15,-3.05,.476,1.79,.125,'#f7c889');
  ball(deck,x,1.038,-3.05,.237,.132,.067,'#f7c889')
 }
 soft(deck,0,.866,-2.92,12,.18,.12,'#dab076');
 // Creeping foliage at the back of the bench.
 for(let i=0;i<35;i++){
  const x=(rand()-.5)*9,y=.45+rand()*.33,c=['#46835d','#5c9958','#87b959','#336f55','#89ac54'][i%5];
  ball(deck,x,y,-2.61,.23+rand()*.26,.24+rand()*.34,.21,c);
  if(i%4!==1)continue;
  const h=y+.34+rand()*.36;
  stick(deck,[x,y,-2.51],[x+.06,h,-2.36],.019,'#6f9d52');
  for(let j=0;j<5;j++){
   const tilt=j*TAU/5;
   ball(deck,x+.06+Math.sin(tilt)*.097,h+Math.cos(tilt)*.097,-2.354,.084,.086,.052,['#fff6ce','#fde78c','#ff9870'][i%3])
  }
  ball(deck,x+.06,h,-2.31,.079,.079,.067,'#faaa33')
 }
 const back=group(deck,0,0,-1.55);
 for(const x of [-3.32,-.97,1.94,3.32])soft(back,x,.359,0,.246,.762,1.03,left);
 for(let k=-1;k<=1;k++)soft(back,0,.75,.425*k,9,.163,.415,k?sand:'#e9b37e',.04);
 soft(back,0,.542,.504,9,.223,.118,maple,.04);
 for(const x of [-3.32,-.97,1.94,3.32])ball(back,x,.534,.571,.052,.052,.027,'#916043');
 function specimen(sp,x,y,z,k,paint,look,size,spin=0,props={},parent=deck){
  const body=group(parent,x,y,z,k);
  body.rotation.y=spin;
  const q={sp,kind:Garden.flora[sp].kind,id:1,look,preview:true,phase:'idle',size,pot:size>=6?2:1,heads:1,angle:0,cycles:3,wet:0,paint,...props};
  plant(body,q)
 }
 if(village){
 specimen(69,-2.45,.84,-1.52,1.03,1,3504,6,-.1,{blush:.89});
 specimen(3,-1.04,.84,-1.51,.74,3,18991,6,.41);
 specimen(53,.27,.84,-1.66,.88,0,8693,6,.26);
 specimen(7,3.39,.84,-1.68,.85,4,1307,6,.26);
 specimen(5,-2.34,.006,.456,1.14,2,3966,7,.5);
 specimen(2,2.275,.007,.515,1.18,0,4031,6,.06);
 if(village)specimen(0,-.056,.007,.846,1.625,3,9256,7,.15,{heads:5});
 }
 let feature;
 function preview(sp){
  if(feature)disposeModel(feature);
  const stand=group();
  const tiny=[34,53].includes(sp),frame=sp===35?1.63:tiny?1.34:sp===69?1.62:sp===2?1.65:1.94;
  const tint=themeSeed>>>15;
  specimen(sp,-.085,.007,.67,frame,(themeSeed>>>6)%6,themeSeed,Math.min(Garden.limits[Garden.flora[sp].kind],6),.14+(tint%9)*.05,{ink:themeSeed^214634,...(sp===69?{blush:.7}:{})},stand);
  feature=bake(stand,true);scene.add(feature)
 }
 if(!village)preview(initial);
 if(village)specimen(1,-1.975,.006,1.99,.627,1,822,4,.31);
 if(village)specimen(10,1.79,.006,2.057,.618,4,449,5,.36);
 for(const side of [-1,1]){
  const r=group(deck,side*3.56,0,2.13,.87);r.rotation.y=-side*.65;
  for(let j=0;j<19;j++){
   const a=j*2.4,t=.41+rand()*.51;
   const twig=group(r);twig.rotation.y=a;
   ball(twig,0,t*.44,.315,t*.184,t*.48,.159,['#4c9661','#88ac46','#3b7855','#609251'][j%4]).rotation.x=.34+rand()*.7
  }
 }
 const baked=village?bake(deck):group();
 if(!village){SeaCourt.shadowPlane(baked,-.01,.31);SeaCourt.halo(baked,-.05,-.006,.671,3.05,3.05,.64)}
 scene.add(baked);
 const side=village||themeSeed%2?1:-1;
 const cat=yardPet('cat');cat.position.set(side*(village?1.874:2.16),.857,-1.525);cat.rotation.y=-.32*side;cat.scale.setScalar(village?.951:1.09);if(village)scene.add(cat);
 const lookAt=new T.Vector3(village?0:-.085,village?.932:1.084,.06);
 let width=0,height=0,pan=.0,pressed=null,raf=0;
 function draw(){
  raf=0;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!(w*h)||document.hidden)return;
  if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false)}
  const span=village?Math.max(6.76,4.86*w/h):Math.max(5.92,5.28*w/h),Y=span*h/w/2,elev=village?.522:.525;
  Object.assign(camera,{left:-span/2,right:span/2,top:Y,bottom:-Y});
  camera.position.set(Math.sin(pan)*18*Math.cos(elev),18*Math.sin(elev),Math.cos(pan)*18*Math.cos(elev)).add(lookAt);
  camera.lookAt(lookAt);camera.updateProjectionMatrix();
  cat.rotation.y=-.32*side+pan*.65;
  renderer.render(scene,camera)
 }
 function frame(){if(!raf)raf=requestAnimationFrame(draw)}
 canvas.addEventListener('pointerdown',e=>{pressed=[e.clientX,pan];canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(!pressed||!canvas.hasPointerCapture(e.pointerId))return;
  pan=village?Math.max(-.195,Math.min(.195,pressed[1]+(pressed[0]-e.clientX)*.65/width)):pressed[1]+(pressed[0]-e.clientX)*TAU/width;frame()
 });
 canvas.addEventListener('lostpointercapture',()=>{pressed=null});
 addEventListener('resize',frame);
 addEventListener('pageshow',frame);
 document.addEventListener('visibilitychange',frame);
 canvas.addEventListener('webglcontextrestored',frame);
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(frame):null;
 observer?.observe(canvas);draw();
 const repaint=sp=>{preview(sp);draw()};
 repaint.dispose=()=>{
  cancelAnimationFrame(raf);observer?.disconnect();removeEventListener('resize',frame);removeEventListener('pageshow',frame);
  document.removeEventListener('visibilitychange',frame);canvas.removeEventListener('webglcontextrestored',frame);
  for(const node of [baked,feature,cat])if(node)disposeModel(node);
  renderer.dispose();renderer.forceContextLoss()
 };
 return repaint
}
