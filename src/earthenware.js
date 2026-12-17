// One Three scene for the tabletop, the editor and photographs. All plant
// meshes are grown from the current specimens; a dish is only a removable
// display sleeve. No inventory or plant state lives inside these meshes.
const GardenCraft=(()=>{
 const ware=[['#40766c','#6ca496','#bfcaab','#315d53'],['#af5a3f','#d38160','#f3cd90','#8d452d'],['#c8c8b5','#f3edd7','#718c8a','#929984']];
 const woods=[['#a96d44','#d69b63','#efd198'],['#386952','#689685','#b3c89c'],['#928169','#f3e4c5','#fff1dc']];
 function sown(i,k){
  let n=Math.imul(i+1959,2246822519)^Math.imul(k+34,1597334677);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296
 }
 const level=.435;
 const rimPoint=i=>[Math.sin(i*TAU/16)*1.093,Math.cos(i*TAU/16)*1.093];
 const potScale=(q,n)=>[0,.92,.575,.50,.445,.418][n]*(q.heads>1?.74:1)*(Garden.flap(q)?.86:1);
 const branchHeight=(q,n)=>level-.67*(.79+q.pot*.15)*potScale(q,n);
 function plate(a,tone,detail){
  const [foot,edge,inlay,base]=ware[tone],count=detail?88:40;
  cyl(a,0,.052,0,.94,.915,.071,base,count);
  cyl(a,0,.095,0,1.027,.94,.036,inlay,count);
  cyl(a,0,.243,0,1.20,1.018,.29,foot,count);
  cyl(a,0,.404,0,1.211,1.20,.045,edge,count);
  cyl(a,0,.422,0,1.157,1.158,.017,'#745039',count);
  function lip(y,r,t,col){
   if(!detail)return ring(a,0,y,0,r,t,col);
   const geo=cached('studio rim'+r+'/'+t,()=>new T.TorusGeometry(r,t,7,112));
   shape(a,geo,col,0,y,0).rotation.x=Math.PI/2
  }
  lip(.437,1.19,.037,edge);lip(.434,.969,.033,inlay);lip(.392,1.20,.012,inlay);
  for(let i=0;i<(detail?365:36);i++){
   const r=.93*Math.sqrt(sown(i,4)),j=i*2.399+sown(i,11)*.16,size=.011+.032*sown(i,0)**1.7;
   const b=gem(a,r*Math.cos(j),level-.002,r*Math.sin(j),size*(.77+sown(i,5)*.6),size*.58,size,
    ['#ac8962','#70513a','#604431','#ad9670','#86735d','#654331','#bd956b','#664632','#dac8a6','#8c6240'][i%10]);
   b.rotation.y=j;b.rotation.z=sown(i,7)*.6
  }
  for(let i=0;i<16;i++){
   const g=group(a);g.rotation.y=i*TAU/16;
   soft(g,0,.442,1.077,.012,.014,.174,'#b28e5d',.005);
   if(!detail&&i%2)continue;
   gem(g,0,.285,1.14,.036,.047,.024,inlay);
   if(detail){
    for(const dir of [-1,1]){
     const leaf=gem(g,.065*dir,.25,1.116,.079,.017,.016,inlay);
     leaf.rotation.z=-dir*.4
    }
   }
  }
 }
 // Curled strands share a small set of meshes. A painted patch is baked
 // once, so dragging the brush doesn't regenerate its neighbouring tufts.
 function filament(n){
  return cached('sphagnum '+n,()=>{
   const knots=[];
   for(let j=0;j<=6;j++)knots.push(new T.Vector3((j-3)*.021,
    Math.sin(j+n*5)*.009+.008*sown(n,j+7),
    Math.cos(j*1.5+n)*.018+.025*(sown(n+84,j)-.5)));
   return new T.TubeGeometry(new T.CatmullRomCurve3(knots),10,.0048,3,false)
  })
 }
 function fibre(a,i,value,detail=true){
  const wet=value>2,red=value%2===0;
  const hues=red?wet?['#513224','#6c412c','#966143','#af7852','#cf9a68']:['#86593f','#aa7148','#c98850','#e0af75','#f8d099']:
   wet?['#645234','#897042','#a4824c','#c6a973','#e7c38d']:['#a88545','#c39f63','#dec080','#e9d197','#f8e7b1'];
  const g=group(a);g.rotation.y=i*TAU/16;
  const random=k=>sown(i+381,k+27);
  for(let j=0;j<(detail?12:5);j++){
   const x=(j%(detail?6:5)-(detail?2.5:2))*(detail?.061:.077)+.03*(random(j)-.5);
   const z=1.073-x*x*.48+(j<6?-.037:.037)+.022*random(j+48);
   const h=.466+random(j+70)*.018;
   const core=gem(g,x,h,z,.069,.037+.009*random(50+j),.054,hues[j%2]);
   core.rotation.y=j*.77
  }
  if(!detail)return;
  for(let j=0;j<46;j++){
   const x=(random(300+j)-.5)*.379,z=1.075-.45*x*x+(random(490+j)-.5)*.148;
   const depth=1-Math.abs(z-1.07)*5.7;
   const y=.484+depth*.03+random(610+j)*.024;
   const k=(.48+random(811+j)*.71)*(wet?1.06:1);
   const curl=shape(g,filament((i+j)%12),hues[1+Math.floor(random(87+j)*4)],x,y,z,k,1,k);
   curl.rotation.y=(random(512+j)-.5)*4.2;
   curl.rotation.z=(random(831+j)-.5)*.42
  }
  if(wet)for(let j=0;j<3;j++){
   const x=(j-1)*.10+.038*(random(j+900)-.5),z=1.08+.11*(random(705+j)-.5),k=.009+.012*random(953+j);
   const y=.547-Math.abs(z-1.08)*.14;
   ball(g,x,y,z,k,k*.62,k*.87,'#8eb1a1');
   ball(g,x-.23*k,y+.43*k,z+.15*k,.43*k,.29*k,.52*k,'#def9ed')
  }
 }
 function railFrame(a,style,mask=31,detail=true){
  const [shadow,tone,cap]=woods[style%3],rail=group(a);
  rail.rotation.y=Math.floor(style/3)*TAU/4;
  for(const y of [.23,.5]){
   soft(rail,0,y,-.835,1.695,.083,.075,shadow,.013);
   if(detail)box(rail,0,y+.037,-.83,1.56,.011,.042,cap)
  }
  for(let j=0;j<5;j++){
   const x=(j-2)*.312;
   if(!(mask&1<<j)){
    cyl(rail,x,.071,-.748,.079,.095,.051,shadow);
    ring(rail,x,.104,-.748,.08,.012,'#eab960');continue
   }
   const y=.717+.032*(j%2);
   soft(rail,x,y*.5,-.756,.223,y,.087,tone,.03);
   const top=soft(rail,x,y-.024,-.756,.154,.154,.082,tone,.018);top.rotation.z=Math.PI/4;
   if(detail){
    stick(rail,[x-.107,y-.024,-.712],[x,y+.078,-.712],.009,cap);
    stick(rail,[x,y+.078,-.712],[x+.107,y-.024,-.712],.009,cap);
    for(let n=0;n<3;n++){
     const v=x+.063*(n-1);
     stick(rail,[v,.072+sown(n,j)*.16,-.711],[v+.006,.597+sown(j,n)*.077,-.711],.0049,n%2?shadow:cap)
    }
    for(const v of [.23,.5])ball(rail,x,v,-.707,.023,.023,.012,'#776348')
   }
  }
  return rail
 }
 function barrier(a,q,detail=false){
  if(q.fence)railFrame(a,q.rail||0,31,detail)
 }
 function setPlant(g,q,n,angle,detail){
  const scale=potScale(q,n),b=group(g,0,branchHeight(q,n),0,scale);
  b.rotation.y=(q.angle+angle)*TAU/12;
  // A low insert collar separates the root balls under the display layer.
  cyl(b,0,.67*(.79+q.pot*.15),0,.405,.425,.023,'#593d2e',detail?40:16);
  plant(b,{...q,bareRoots:true,guard:false,style:0,mix:0,shell:0,preview:false});
  if(q.fence)railFrame(group(g,0,level,0,scale*.72),q.rail||0,31,detail)
 }
 function mount(a,s,d,detail){
  plate(a,d.tone,detail);
  for(let i=0;i<16;i++)if(+d.moss[i])fibre(a,i,+d.moss[i],detail);
  for(const [id,x,z,angle] of d.rows){
   const q=Garden.by(s,id);if(!q)continue;
   setPlant(group(a,x/100,0,z/100),q,d.rows.length,angle,detail)
  }
 }
 function desk(root,schedule,cam,board){
  const base=group(root,0,.083,0);
  const models=new Map(),ray=new T.Raycaster();
  let w=1,h=1,kind='dish',top=false,yaw=0,offset=0,span=3.4;
  const center=new T.Vector3(),surface=new T.Plane(new T.Vector3(0,1,0),-.083-level);
  function update(s,state){
   kind=state.tab;top=state.top;yaw=state.yaw;offset=state.pad;
   const alive=new Set(),picket=kind==='picket';
   // Independent batches avoid rebuilding all the leaves on each stroke.
   function item(id,stamp,draw,x=0,z=0){
    alive.add(id);let old=models.get(id);
    if(!old||old.stamp!==stamp){
     if(old)disposeModel(old.mesh);
     const objects=group();draw(objects);const mesh=bake(objects);base.add(mesh);
     models.set(id,old={stamp,mesh})
    }
    old.mesh.position.set(x,0,z);
    return old.mesh
   }
   if(picket){
    const q=Garden.by(s,state.id);
    item('solo',q.id,g=>plant(group(g,0,0,0,1.12),{...q,guard:false,fence:false}));
    item('rail',state.rail+':'+state.mask,g=>railFrame(group(g,0,0,0,1.19),state.rail,state.mask))
   }else{
    const d=state.form,n=d.rows.length;
    item('plate',d.tone,g=>plate(g,d.tone,true));
    for(let i=0;i<16;i++)if(+d.moss[i])item('tuft'+i,d.moss[i],g=>fibre(g,i,+d.moss[i]));
    for(const [id,x,z,turn] of d.rows){
     const q=Garden.by(s,id);
     const m=item('pot'+id,n,g=>setPlant(g,q,n,0,true),x/100,z/100);
     m.rotation.y=turn*TAU/12
    }
   }
   for(const [key,value] of models)if(!alive.has(key)){disposeModel(value.mesh);models.delete(key)}
   schedule()
  }
  function frame(W,H,photoMode=false){
   w=W;h=H;
   const side=kind==='picket',tilt=top?1.51:side?.71:.68;
   // Keep the full circular rim between the header and the thumb controls.
   const sideDock=!photoMode&&offset<0,wide=sideDock?w+offset:w;
   const height=photoMode?h:Math.max(116,h-(sideDock?46:offset)-64);
   span=Math.max(3.12*w/wide,w*(side?2.78:top?2.88:2.72)/height);
   const lift=photoMode?0:((sideDock?46:offset)-64)*.5*span/w;
   cam.left=-span*.5*wide/w;cam.right=cam.left+span;cam.top=span*h/w*.5-lift;cam.bottom=cam.top-span*h/w;
   center.set(0,side?.77:.568,0);
   cam.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(32).add(center);
   cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   if(board){board.visible=true;board.material.opacity=1}
   return span
  }
  function floor(x,y){
   ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),cam);
   const v=ray.ray.intersectPlane(surface,new T.Vector3());
   return v&&{x:Math.round(v.x*100),z:Math.round(v.z*100)}
  }
  function point(x,y,z){
   const v=new T.Vector3(x,y+.083,z).project(cam);
   return {x:(v.x+1)*w/2,y:(1-v.y)*h/2}
  }
  function peg(rail,j){
   const u=new T.Vector3((j-2)*.312,0,-.756).applyAxisAngle(new T.Vector3(0,1,0),Math.floor(rail/3)*TAU/4);
   return point(u.x*1.19,.3,u.z*1.19)
  }
  function tuft(j){const [x,z]=rimPoint(j);return point(x,.51,z)}
  return {frame,update,peg,tuft,floor,plant:(x,z)=>point(x/100,.71,z/100),lift:(id,on)=>{const o=models.get('pot'+id);if(o)o.mesh.position.y=on?.16:0;schedule()}}
 }
 return {desk,barrier,railFrame,mount}
})();
