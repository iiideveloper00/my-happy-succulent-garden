function View(canvas){
 const detail=GardenDoor.quality();
 const engine=new T.WebGLRenderer({canvas,antialias:detail!=='low',alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
 engine.setPixelRatio(Math.min(detail==='low'?1:detail==='mid'?1.5:2,window.devicePixelRatio||1));
 engine.shadowMap.enabled=detail!=='low';engine.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,8,-8,.1,120);
 const sun=new T.DirectionalLight(0xfff1dc,2.12);sun.position.set(-7,14,6);sun.castShadow=true;
 const resolution=detail==='high'?1024:512;sun.shadow.mapSize.set(resolution,resolution);sun.shadow.bias=-.00032;sun.shadow.normalBias=.022;
 const fill=new T.HemisphereLight(0xfff9ed,0xffeadb,1.84);scene.add(sun,fill);
 const rim=new T.DirectionalLight(0xc6f4ff,.68);rim.position.set(1,4,-6);scene.add(rim);
 let town=null,bench=null,contents=group(scene),scaleW=0,scaleH=0,view='island',yaw=.132,zoom=1,focus=new T.Vector3(0,.12,-.43),spin=-.18;
 let thing=null,projected=[],activeAnim=0,rootMap=new Map(),lastRoof=-1,activeID=0,updateUI=()=>{},nextFrame=0;
 const scenery=SeaCourt.scenery(scene,cam,schedule);
 const wideRack=()=>scaleW>=scaleH*1.15&&closeSlot===null&&!isBench()&&!!canvas.parentElement?.querySelector('.quietGarden,.quietWork,.quietArrival');
 const rackYaw=()=>wideRack()?Math.PI/2+yaw*.38:yaw;
 const isBench=()=>view==='bench';
 let wateringRig=null,craftRig=null;
 function craftStage(){
  clear();orbitId++;activeID=0;editing=null;cutting=null;transitY=null;
  if(!bench){bench=studio();scene.add(bench)}
  switchScene('bench');
  craftRig=GardenCraft.desk(contents,schedule,cam,bench.userData.board);
  resize();return craftRig
 }
 function waterStage(pots,tool,detail){
  clear();orbitId++;activeID=0;editing=null;cutting=null;transitY=null;
  switchScene('bench');if(bench)bench.visible=false;
  wateringRig=Waterworks(contents,pots,tool,detail,schedule,project);
  resize();return wateringRig
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(scaleW!==w||scaleH!==h){scaleW=w;scaleH=h;engine.setSize(w,h,false)}
  render();
 }
 function project(x,y,z){
  const v=new T.Vector3(x,y,z).project(cam);
  return {x:(v.x+1)*scaleW/2,y:(1-v.y)*scaleH/2};
 }
 let closeSlot=null,framing=false,tableTilt=.439;
 function tableLens(slot,photo=false,high=false){
  if(!photo&&!framing&&closeSlot===slot)return false;
  framing=photo;tableTilt=high?.894:photo?.64:.439;
  closeSlot=slot;zoom=1;yaw=.132;focus.set(0,.12,-.43);
  return true
 }
 let cutCenter=1.64,pose='side',cutFull=false,transitY=null;
 function flowerBounds(){
  if(!thing?.userData.blossom)return;
  thing.updateMatrixWorld(true);
  return thing.userData.blossom.clone().applyMatrix4(thing.matrixWorld)
 }
 function flowerHit(x,y){
  const b=flowerBounds();if(!b||editing||thing.userData.fixed)return false;
  const box=b.applyMatrix4(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  return x>=scaleW*(1+box.min.x)/2-13&&x<=scaleW*(1+box.max.x)/2+13&&y>=scaleH*(1-box.max.y)/2-14&&y<=scaleH*(1-box.min.y)/2+14
 }
 let tilt=.48,closeZoom=1,editing=null,exhibit=false,centerY=.89,topY=1.4;
 function render(photoMode=false){
  if(!scaleH)return;
  if(craftRig){
   const span=craftRig.frame(scaleW,scaleH,photoMode===true);scenery.frame(1,span,scaleW/scaleH);
   engine.render(scene,cam);updateUI();return
  }
  if(wateringRig){
   const stage=wateringRig.frame(cam,scaleW,scaleH,performance.now());
   scenery.frame(stage.wall,stage.span,scaleW/scaleH);
   engine.render(scene,cam);updateUI();return
  }
  const ratio=scaleW/scaleH,studio=isBench();
  const detail=!studio&&closeSlot!==null;
  if(town?.userData.roller)town.userData.roller.visible=!detail;
  const across=wideRack(),angle=studio?0:rackYaw(),elev=studio?tilt:detail?tableTilt:across?.995:.866;
  let span=studio?Math.max(4.1,ratio*6.6)/closeZoom:Math.max(9.7,ratio*18.65)/zoom;
  if(across)span=Math.max(15.3,ratio*(scaleH<480?12.9:11.85))/zoom;
  const at=studio?new T.Vector3(0,exhibit?centerY:['cut','bottom','tip','yard'].includes(editing)?cutCenter:editing==='weed'?1.05:editing==='cluster'?1.25:editing==='loose'?.44:editing?1.64:thing?.userData.floral?1.85:.89,0):across?focus.clone().add(new T.Vector3(0,.18,1.08)):focus;
  if(detail){
   const i=closeSlot,{x,z}=spot(i),o=rootMap.get(i),dx=o?.dx||0,dz=o?.dz||0;
   const model=o?.bounds,foot=model?.getSize(new T.Vector3());
   span=Math.max(3.15,ratio*5.48,(foot?.x||0)*1.48,(foot?.z||0)*1.48,ratio*(foot?.y||0)*2.57)/zoom;
   // The lens moves, not the specimen. Keep the real table coordinates, including nudges.
   at.set(x+dx,Math.max(framing&&o?.rack?.825:.58,(model?.max.y||0)*.47),z+dz);
  }
  if(studio&&transitY!=null)at.y=transitY;
  if(studio&&editing==='cut'&&cutting&&!cutFull)sliceView(at,span);
  if(studio&&editing==='cut'&&cutFull)at.y=thing?.userData.floral?1.85:.89;
  if(studio&&(!editing||editing==='cut'&&cutFull)&&!thing?.userData.fixed&&thing?.userData.blossom){
   const b=flowerBounds(),c=b.getCenter(new T.Vector3()),dim=b.getSize(new T.Vector3());
   if(exhibit&&pose==='flower'){
    at.copy(c);
    span=Math.max(1.42,dim.x+.4,dim.z+.4,ratio*dim.y*1.6)/closeZoom
   }else if(!exhibit){
    // Reserve space beside the specimen for thumb controls. Center the asymmetrical part.
    at.x=T.MathUtils.clamp(.45*c.x,-.68,.68);
    at.y=thing.userData.floral?Math.max(1.62,thing.userData.high*.49):1.02;
    const edge=Math.max(Math.abs(b.max.x-at.x),Math.abs(b.min.x-at.x));
    const horizontal=2*(edge+.09)/Math.max(.5,1-134/scaleW);
    span=Math.max(4.1,horizontal,ratio*thing.userData.high*1.99,2*(Math.abs(at.x)+thing.userData.foot+.08))/closeZoom
   }
  }
  cam.left=-span*.5;cam.right=-cam.left;cam.top=.5*span/ratio;cam.bottom=-cam.top;
  if(exhibit&&thing?.userData.catalogue){
   const lift=Math.min(34,scaleH*.056)*span/scaleW;
   cam.top-=lift;cam.bottom-=lift
  }
  cam.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(32).add(at);
  cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  if(bench?.userData.board){
   const f=studio&&bench.visible?T.MathUtils.smoothstep(tilt,.58,.885):0;
   bench.userData.board.visible=f>0;bench.userData.board.material.opacity=f
  }
  if(studio&&editing==='cut')displaySection();
  scenery.frame(studio?(bench?.visible?1:-1):0,span,ratio);
  engine.render(scene,cam);
  projected=studio?[]:Array.from({length:Garden.N},(_,i)=>{
   const {x,z}=spot(i),o=rootMap.get(i);
   const pos=project(x+(o?.dx||0),o?.y??.09,z+(o?.dz||0));
   if(detail&&o?.bounds){
    const b=o.bounds.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    pos.top=scaleH*(1-b.max.y)/2;pos.bottom=scaleH*(1-b.min.y)/2;pos.width=scaleW*(b.max.x-b.min.x)/2;
    pos.y=.5*(pos.bottom+pos.top)
   }
   return pos;
  });
  updateUI();
 }
 function schedule(){
  if(!nextFrame)nextFrame=requestAnimationFrame(()=>{nextFrame=0;render()});
 }
 let gardenTiles=null;
 function clear(){
  gardenTiles=null;
  craftRig=null;
  if(wateringRig){wateringRig.close();wateringRig=null;tilt=.48;closeZoom=1}
  if(exhibit){tilt=.48;closeZoom=1;exhibit=false;orbitId++}
  activeAnim++;
  disposeModel(contents);contents=group(scene);rootMap.clear();thing=null;
 }
 function lighting(sky){
  scenery.tint(sky);
  const night=sky?.night,rain=sky?.kind>=2,dusk=sky&&(sky.hour===6||sky.hour===17),wind=sky?.kind===3;
  sun.intensity=night?.87:wind?.80:rain?1.02:dusk?1.7:2.12;
  fill.intensity=night?1.28:wind?1.48:rain?1.64:1.84;
  sun.color.setHex(night?0xaabaff:rain?0xdbedff:dusk?0xffcf8c:0xfff1dc);
  fill.color.setHex(night?0x92b7f6:rain?0xd4eafa:0xfff9ed);fill.groundColor.setHex(night?0x9184ac:rain?0xe9e3e1:0xffeadb);
  rim.intensity=night?.91:.68;
  sun.position.set(sky?.hour>=12?7:-7,night?10:dusk?8:14,6);
  if(sky)scene.background.set(night?'#304b6c':wind?'#558799':rain?'#83b4bb':dusk?'#ffc690':'#87d5d6')
 }
 function switchScene(where){
  view=where;
  const dim=isBench()?4.3:11.45;
  Object.assign(sun.shadow.camera,{left:-dim,right:dim,top:dim,bottom:-dim,near:.1,far:50});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=isBench()?.005:.025;
  scene.background=new T.Color(isBench()?'#b1e1d5':'#87d5d6');
  if(town)town.visible=!isBench();
  if(isBench())lighting(null);
  if(bench)bench.visible=isBench();
 }
 function garden(s){
  // Keep only the visible table. Moving one pot shouldn't rebuild every leaf
  // and upload every other pot's geometry again.
  const prev=gardenTiles||new Map();
  for(const old of prev.values())old.mesh?.removeFromParent();
  clear();gardenTiles=new Map();
  const place=[s.roof,s.page||0,s.practice?'demo':Garden.gardenDesign(s).n].join(':');
  if(!town||lastRoof!==place){
   if(town)disposeModel(town);town=SeaCourt.resort(s);lastRoof=place;scene.add(town);
  }
  switchScene('island');activeID=0;
  const sky=Garden.weather(s);lighting(sky);
  seed=717;
  let extraDetail=Math.max(0,18-new Set(s.plants.filter(q=>q.slot>=0&&!q.park).map(q=>q.slot%Garden.N)).size);
  s.land.forEach((cell,i)=>{
   const pots=Garden.zone(s,i),p=pots[0],rack=p&&(pots.length>1||!s.roomOnly&&s.firstSpecies===undefined)&&!(pots.length===1&&p.display&&Garden.large(p,Date.now()));
   const old=prev.get(i),quality=rack?Math.min(extraDetail,Math.min(15,pots.length)-1):0;
   const signature=JSON.stringify([place,cell,rack,quality,pots,closeSlot===i,sky?.kind,sky?.hour,sky?.night]);
   if(old?.signature===signature){
    if(old.mesh)contents.add(old.mesh);
    rootMap.set(i,old.info);gardenTiles.set(i,old);
    extraDetail-=old.used;seed=old.after;
    return
   }
   if(old?.mesh)disposeModel(old.mesh);
   const startDetail=extraDetail,items=group();
   seed=717+i*32771;
   const {x,z}=spot(i),t=group(items,x,0,z),y=fixture(t,cell.plan&&[2,3].includes(cell.base)?1:cell.base);
   if(cell.plan&&!cell.decor)awning(group(t,0,y,0),cell.indoor?Garden.preset(2):cell.plan,sky);
   let bounds;
   if(cell.decor)prop(group(t,0,y,0),cell.decor);
   const dist=[1,2,3,4].includes(cell.base)?.062:.148;
   const dx=cell.dish?0:(p?.dx||0)*dist,dz=cell.dish?0:(p?.dz||0)*dist;
   if(p){
    if(cell.dish){
     const vessel=group(t,0,y,0,.825);
     GardenCraft.mount(vessel,s,cell.dish,i===closeSlot);
     if(i===closeSlot){
      vessel.updateWorldMatrix(true,true);bounds=new T.Box3().setFromObject(vessel,true)
     }
    }else if(rack){
     const frame=group(t,0,y,0);
     SeaCourt.shelving(frame);
     for(let row=0;row<3;row++){
      const h=.16+row*.23,z=.49-row*.49;
      SeaCourt.shelf(frame,h,z);
      for(let j=0;j<5;j++){
       const q=pots[row*5+j];if(!q)continue;
       const cols=Math.min(5,pots.length-row*5),spread=Math.min(.59,1.8/cols);
       const pot=group(frame,(j-(cols-1)/2)*spread,h+.045,z,cols===1?.5:cols===2?.39:cols===3?.32:.20);
       if(q.tipped||q.askew)pot.rotation.z=-.52;
       pot.rotation.y=q.angle*TAU/12;pot.position.x+=q.dx*.026;pot.position.z+=q.dz*.026;
       const lead=row===0&&j===0;
       if(lead||extraDetail>0){
        if(!lead)extraDetail--;
        plant(pot,{...q,guard:false})
       }else SeaCourt.miniature(pot,q);
       GardenCraft.barrier(pot,q);
      }
     }
    }else{
    const lift=!cell.base&&!p.tipped&&!Garden.isolateHere(p)?SeaCourt.trivet(t,y,dx,dz,p):0;
     const individual=group(t,dx,y+lift,dz);individual.rotation.y=p.angle*TAU/12;
    if(p.tipped)individual.rotation.z=-.44;plant(individual,p);GardenCraft.barrier(individual,p,i===closeSlot);
     if(i===closeSlot){
      individual.updateWorldMatrix(true,true);bounds=new T.Box3().setFromObject(individual,true);
      individual.traverse(o=>{if(o.isMesh&&o.geometry.userData.lamina)o.geometry=macroSurface(o.geometry)})
     }
    }
   }
   const info={rack,bounds,pot:p?.pot>=0?(.79+.15*p.pot):0,y:y+(rack?.36:p?.75:cell.decor?.36:0),dx:rack?0:dx,dz:rack?0:dz};
   const mesh=t.children.length?bake(items):null;
   if(mesh)contents.add(mesh);
   rootMap.set(i,info);gardenTiles.set(i,{mesh,info,signature,used:startDetail-extraDetail,after:seed});
  });
  for(const [i,old] of prev)if(!gardenTiles.has(i)&&old.mesh)disposeModel(old.mesh);
  SeaCourt.tableShadows(town,s,sky,rootMap);
  resize();
 }
 function cutCrown(parent,p,height,scale){
  const kind=Garden.profile(p).kind,f=p.size/Garden.limits[kind];
  crown(parent,0,height,0,(.33+f*(Garden.flap(p)?.89:.59))*scale,kind,p.size<3,(p.look%33)*2,p.gene,p.look,f,0,p)
 }
 function paperBlade(g,q,id,stage){
  const arch=Garden.sprig(q);
  const form=arch?twigBlade(q,arch.form,id%3):Garden.flap(q)?paddleGeo(q.blush,q.look%3):leafGeo(q.kind,false,q.gene,q.look%24,q.sp,mutationTint(q,id));
  const model=stage==='mature'?form:witheredBlade(form,id,q.look,stage);
  const b=group(g,stage==='dry'?.409:.517,0,0);
  b.rotation.y=-Math.PI*.5;
  const tissue=shape(b,model,0xffffff,0,0,0,1,stage==='mature'&&Garden.thin(q,id)?.69:1,1);
  if(arch&&stage!=='dry')pads(tissue,q,id,arch.form)
 }
 function nurseryBed(g,r){
  // Use the same ground plane for a fallen leaf, drying paper and a nursery tray.
  let h=(r.seed>>>0)||1;
  const pick=()=>((h=Math.imul(h,22695477)+1>>>0)/4294967296);
  const floor=r.onFloor,paper=!floor&&['dry','ready','broken','unverified','damaged','dryLeaf'].includes(r.step);
  if(floor){
   soft(g,0,-.157,0,1.68,.178,1.23,'#875835',.036);
   for(let i=-1;i<=1;i++){
    const plank=soft(g,0,-.074,i*.402,1.68,.077,.397,r.wet?['#6d4a36','#735038','#644633'][i+1]:['#ae8053','#b5845c','#a17650'][i+1],.012);
    plank.userData.clay=6
   }
  }else{
   const glaze=o=>{o.userData.clay=3;o.userData.glaze=(r.seed%191)/191;return o};
   const tray=(name,w,d,height,radius,edge,y,paint)=>glaze(shape(g,cached('nursery:'+name,()=>{
    function outline(path,x,z,rad){
     path.moveTo(-x+rad,-z);path.lineTo(x-rad,-z);path.quadraticCurveTo(x,-z,x,-z+rad);
     path.lineTo(x,z-rad);path.quadraticCurveTo(x,z,x-rad,z);
     path.lineTo(-x+rad,z);path.quadraticCurveTo(-x,z,-x,z-rad);
     path.lineTo(-x,-z+rad);path.quadraticCurveTo(-x,-z,-x+rad,-z);path.closePath();return path
    }
    const face=outline(new T.Shape(),w/2,d/2,radius);
    if(edge)face.holes.push(outline(new T.Path(),w/2-edge,d/2-edge,radius-edge));
    const bevel=edge?.009:.014;
    return new T.ExtrudeGeometry(face,{depth:height,curveSegments:7,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel}).rotateX(-Math.PI/2)
   }),paint,0,y,0));
   tray('foot',1.43,.991,.054,.135,0,-.232,'#734730');
   tray('basin',1.62,1.145,.105,.152,0,-.18,'#28564d');
   tray('line',1.646,1.171,.009,.165,.055,-.088,'#cb9c5d');
   tray('lip',1.68,1.205,.077,.174,.067,-.065,'#507c68');
   tray('lineTop',1.659,1.184,.003,.164,.019,.011,'#b2b990');
   const bed=tray('soil',1.526,1.051,.039,.102,0,-.088,paper?'#e6cf9e':'#634436');
   if(!paper){bed.userData.clay=4;bed.userData.grit=pick()}
   else{
    const pad=soft(g,0,-.035,0,1.385,.011,.935,'#f4ead1',.005);pad.rotation.y=.056;
    soft(g,-.62,-.028,.03,.009,.003,.87,'#ccba9e',.001).rotation.y=.056
   }
  }
  if(!paper){
   const paints=floor?['#7b5738','#93704a','#b98b5b']:['#dfc99e','#af814b','#6b5140','#aa835c','#936d4e','#e0bf88','#92684b','#846c52'];
   for(let i=0;i<(floor?21:216);i++){
    const x=(pick()-.5)*1.437,z=(pick()-.5)*.98,k=.007+.029*pick()**1.85;
    if(!floor&&Math.abs(x)>.641&&Math.abs(z)>.448||x>.27&&x<.65&&Math.abs(z+.06)<.24&&k>.02)continue;
    const pebble=gem(g,x,-.036+.004*pick(),z,k*(1+.26*pick()),k*.61,k,paints[Math.floor(pick()*paints.length)]);
    pebble.rotation.set(pick()*.45,i*2.4,pick()*.33);pebble.userData.clay=5
   }
  }
  return pick
 }
 function nurseryRoots(g,pick,bud,base){
  const n=bud?7:5;
  for(let i=0;i<n;i++){
   const a=(i/(n-1)-.5)*3.68+(pick()-.5)*.31,len=(.21+pick()*.146)*(bud?1.08:1);
   const dx=Math.cos(a),dz=Math.sin(a),phase=pick()*4;
   let q=[.33,base,-.06];
   for(let j=1;j<=9;j++){
    const t=j/9,d=t*len,wave=Math.sin(8*t+phase)*.029*t;
    const next=[.33+dx*d-dz*wave,base*(1-t)**4-.012*t-.033*t**7,-.06+dz*d+dx*wave];
    const color=t<.3?'#cd8d6e':t<.56?'#e1ad81':'#f2d7ab';
    stick(g,q,next,.016-.01*t,color);
    if(j===4||j===6){
     const f=j===4?-1:1;
     stick(g,next,[next[0]+.058*dx-.052*f*dz,-.025,next[2]+.058*dz+.052*f*dx],.0055,'#eed6ac')
    }
    q=next
   }
  }
 }
 function singleBlade(g,p,r){
  const src=Garden.looseSource(p,r),broken=r.step==='broken',rotted=r.step==='rot',dry=['spent','dryLeaf','rootOnly'].includes(r.step),rooted=['roots','rootOnly','bud'].includes(r.step);
  const arch=Garden.sprig(src),id=r.leaf,pick=nurseryBed(g,r);
  const base=rooted?.061:rotted||dry?-.014:.008;
  const petal=group(g,.33,base,-.06);petal.rotation.y=-1.42;
  const form=arch?twigBlade(src,arch.form,id%3):Garden.flap(src)?paddleGeo(src.blush):leafGeo(src.kind,false,src.gene,src.look%24,src.sp,mutationTint(src,id));
  const leaf=shape(petal,dry?witheredBlade(form,id,src.look,'dry',true):form,rotted?'#50312e':0xffffff,0,0,0,dry?.98:r.thin?.74:1,rotted?.24:dry?1:r.thin?.59:.95,.95);
  leaf.rotation.x=rotted?.04:dry?.013:-.10;
  livingBlade(leaf,src,id,{dry:rotted||dry,still:true});
  if(arch&&!rotted&&!dry)pads(leaf,src,id,arch.form);
  if(r.budCheck&&!r.onFloor&&!dry&&!rotted&&!rooted){
   ball(petal,0,.031,.012,.115,.048,.055,'#ddbc97');
   if(r.step!=='noBud')ball(petal,0,.078,.022,.047,.028,.035,'#f6e5a4')
  }
  if(broken)for(let i=0;i<4;i++)ball(petal,.07*i-.109,.08,.092+(i%2?.04:0),.052,.048,.046,'#723826');
  if(rotted)for(let i=0;i<6;i++)ball(petal,Math.sin(i*1.8)*.13,.047,.14+.114*i,.11,.039,.077,'#4b302b');
  if(rooted)nurseryRoots(g,pick,r.step==='bud',base);
  if(r.step==='bud'){
   const bud={...src,...Garden.seedlingInfo(src,id,'leaf')};
   if(arch)sprigPlant(group(g,.365,.052,-.06),bud,.03,.25);
   else crown(g,.365,.072,-.06,.33,bud.kind,true,0,bud.gene,bud.look,1,0,bud)
  }
 }
  function yardView(p,leaves,animate=false){
  orbitId++;clear();switchScene('bench');editing='yard';transitY=null;
  if(bench)bench.visible=false;
  tilt=.574;closeZoom=1;cutCenter=.91;activeID=p.id;
  const e=p.lastVisit,wet=e?.wet;
  if(wet)lighting({kind:2,hour:14});else scene.background.set('#97dcd3');
  const area=terraceStage(p,e);contents.add(area);
  const actor=e&&yardPet(e.cause),flying=e?.cause==='bird',wind=e?.cause==='wind';
  if(actor)contents.add(actor);
  const pot=bare=>{
   const parcel=group(),q={...p,peck:false,askew:false,bloom:null,missing:bare?p.missing?.filter(i=>!leaves.some(l=>i===l.leaf)):p.missing};
   plant(parcel,q,true);
   const shape=bake(parcel);
   shape.scale.setScalar(1.016);shape.rotation.y=p.angle*TAU/12-.26;
   shape.position.set(.778,.511,-.544);contents.add(shape);return shape
  };
  thing=pot(false);thing.userData.fixed=true;
  const start=animate&&e?.count>0&&leaves.length?pot(true):null;
  const pieces=leaves.map((r,i)=>{
   const leaf=groundBlade(p,r),x=(i-(leaves.length-1)/2)*1.04,z=1.21+.143*(i%2);
   contents.add(leaf);return {leaf,x,z,i,id:r.id,angle:[.32,-.73,.14][i]}
  });
  const mark=++activeAnim,begin=performance.now(),duration=1410;
  function move(t){
   const bounce=Math.max(0,1-Math.abs(t-.36)*5),f=Math.max(0,1-t*2.78),arc=Math.sin(t*Math.PI);
   if(actor){
    const height=wind?.01:flying?.288+.34*arc:.037;
    actor.position.set((wind?-.819:-.914)-f*1.91+bounce*(e.blocked?.087:.43),height+(flying||wind?0:.049*Math.abs(Math.sin(4*f*Math.PI))),wind?-.355:flying?-.187:-.314);
    actor.rotation.y=wind?0:.395+.52*bounce;
    actor.rotation.z=wind?.18*arc:.11*f*Math.sin(3*TAU*f)-.184*bounce;
    actor.scale.setScalar(flying?.875:wind?1:.898)
   }
   if(start)start.visible=t<.36;
   thing.visible=!start||!start.visible;
   thing.rotation.z=(p.tipped||p.askew?-.35:0)-(e?.blocked?.014:.24)*bounce;
   for(const {leaf,i,x,z,angle} of pieces){
    const k=Math.min(1,Math.max(0,(t-.36-i*.067)/.461)),v=1-k,h=Math.sin(k*Math.PI);
    leaf.visible=k>0;
    leaf.position.set(.67*v+x*k,.042+1.57*v+.28*h,-.465*v+z*k);
    leaf.rotation.y=angle+v*2.6;leaf.rotation.z=h*(i%2?-3.11:3.11);
    leaf.scale.setScalar(.98+.049*k)
   }
  }
  function frame(t){
   if(activeAnim!==mark)return;
   const k=Math.min(1,Math.max(0,(t-begin)/duration));
   move(k);render();if(k<1)requestAnimationFrame(frame)
  }
  move(animate&&e?0:1);resize();
  if(animate&&e)requestAnimationFrame(frame)
 }
 function yardTarget(i,n){
  return project((i-(n-1)/2)*1.04,.145,1.21+.143*(i%2))
 }
 function crownFragment(p,pick=null){
  const r=Garden.latestCut(p),q={...Garden.crownPiece(p),...pick},base=Garden.pieceRatio(r);
  const piece=group(),height=Math.max(0,(1-base)*r.height),damage=r.after.top;
  cyl(piece,0,height/2,0,.06,.065,height+.007,'#82985e',28).userData.clay=6;
  cutSurface(piece,0,damage,-1);
  cutCrown(piece,q,height-(q.crownFrom?Garden.cutAxis(q).collar:0),1);
  for(const [j,h] of Garden.upperNodes(p)){
   const b=group(piece,0,r.height*(h-base),0);b.rotation.y=2.4*j;
   const l=shape(b,leafGeo(0,false,q.gene,q.look%24),0xffffff,0,0,0,.59,.46,.48);l.rotation.x=-.15;livingBlade(l,q,Garden.nodeKey+j);
   if(q.picking==='leaf'){
    const id=Garden.nodeKey+j;l.userData.part=id;l.userData.node=true;
    if(q.selected?.includes(id))l.material=material('#ffaf35');else if(q.target===id)l.material=material('#ffe888')
   }
  }
  if(damage==='rooted')roots(piece,0,0,0,.78);
  return piece
 }
 function setApart(p,mother,head,bed,t,start){
  const k=t*t*(3-2*t),arc=Math.sin(t*Math.PI),r=Garden.latestCut(p),y=.076+1.45*(.67*(.79+p.pot*.15)+(r.foot||0)+Garden.cutAtRecord(r));
  const stop=p.phase==='rooted'?.784:.438;
  if(!mother.userData.cutPair){
   // Fit both pieces at the same scale. No change to the number of leaves,
   // their attachments, the length of a cut stem or the selected layer.
   const outer=o=>{
    const b=o.geometry.boundingBox;
    return Math.max(Math.abs(b.min.x),Math.abs(b.max.x),Math.abs(b.min.z),Math.abs(b.max.z))
   };
   mother.geometry.computeBoundingBox();head.geometry.computeBoundingBox();
   const size=Math.min(1.225,.869/outer(mother),.821/outer(head));
   mother.userData.cutPair={bed,head,size,ready:false}
  }
  const {size}=mother.userData.cutPair;
  mother.userData.cutPair.ready=t===1;
  mother.position.set(-.955*k,.076,-.13*k);mother.scale.setScalar(1.45*(1-k)+size*k);
  mother.rotation.y=spin;
  head.position.set(.799*k,y*(1-k)+stop*k+.63*arc,.109*k);
  head.scale.setScalar(1.45*(1-k)+size*k);head.rotation.y=spin;
  bed.visible=k>.1;bed.scale.setScalar(.8+.2*k);bed.position.set(.799,.10,.109+1.72*(1-k));
  if(start){
   tilt=start.tilt*(1-k)+.48*k;closeZoom=start.zoom*(1-k)+k;
   transitY=start.y*(1-k)+.89*k;
   if(t===1)transitY=null
  }
 }
 function separateCut(p,mother,head,bed,start){
  const mark=++activeAnim,began=performance.now();
  function frame(now){
   if(mark!==activeAnim)return;
   const t=Math.max(0,Math.min(1,(now-began)/640));
   setApart(p,mother,head,bed,t,start);render();if(t<1)requestAnimationFrame(frame)
  }
  frame(began)
 }
 // Match the hit test to the rendered camera. A centimetre-like scale here would be misleading.
 let cutting=null;
 function beginSlice(p){
  const axis=Garden.cutAxis(p),radius=Garden.crownRadius(p),bottom=.076+1.45*(.67*(.79+p.pot*.15)+axis.start);
  const fit=T.MathUtils.clamp(1.24/(radius||.5),1.45,3);
  cutting={axis,bottom,fit,aim:p.target,focus:bottom+axis.total*1.45/2};
  cutFull=false;tilt=.11;closeZoom=fit;cutCenter=cutting.focus
 }
 function sliceBounds(){
  const top=Math.min(scaleH*.25,92),low=Math.max(top+80,scaleH-Math.min(184,scaleH*.34));
  return {top,low,center:(low+top)*.5}
 }
 function sliceView(at,span){
  const {axis,aim}=cutting;
  const px=scaleW*Math.cos(tilt)/span;
  const {top,low,center}=sliceBounds();
  // Direct touches are measured against a stationary camera, even at the edge of the viewport.
  if(aim!=null&&cutting.follow!==false){
   const target=focusHeight(Garden.axisHeight(axis,aim));
   const half=Math.max(0,(low-top)*.5-14)/px;
   cutting.focus=T.MathUtils.clamp(cutting.focus,target-half,target+half)
  }
  at.y=cutCenter=cutting.focus+(center-scaleH/2)/px
 }
 function cutAim(level,onPlant=false){
  if(!cutting||editing!=='cut')return;
  cutting.aim=level;cutting.follow=!onPlant;
  schedule()
 }
 function cutZoom(factor,full=false){
  if(!cutting||editing!=='cut')return;
  const {bottom,axis,aim,fit}=cutting;
  cutting.follow=true;cutFull=full;tilt=full?.48:.11;
  closeZoom=full?1:factor?T.MathUtils.clamp(closeZoom*factor,1,16):fit;
  cutting.focus=focusHeight(aim==null?(axis.stem+axis.span)*.5:Garden.axisHeight(axis,aim));
  schedule()
 }
 // Cut view is a temporary section through the player's mesh. The saved leaves never change.
 function openSection(open){
  if(editing!=='cut'||!cutting)return;
  cutting.open=open;
  schedule()
 }
 function displaySection(){
  const plates=thing?.userData.panels;
  if(!plates||!cutting)return;
  const index=thing.geometry.index;
  if(!cutting.open){
   if(cutting.saved){
    index.array.set(cutting.saved);index.needsUpdate=true;
    delete cutting.saved;delete cutting.spin;
    for(const leaf of plates)delete leaf.away
   }
   return
  }
  const angle=thing.rotation.y;
  if(cutting.spin===angle)return;
  cutting.spin=angle;
  cutting.saved??=index.array.slice();
  const c=Math.cos(angle),s=Math.sin(angle);
  let changed=false;
  for(const leaf of plates){
   const front=leaf.z*c-leaf.x*s,side=leaf.x*c+leaf.z*s;
   const away=front>Math.abs(side)*.25;
   if(away===!!leaf.away)continue;
   leaf.away=away;changed=true;
   if(away)index.array.fill(0,leaf.from,leaf.to);
   else index.array.set(cutting.saved.subarray(leaf.from,leaf.to),leaf.from)
  }
  if(changed)index.needsUpdate=true
 }
 function axisPoint(h){
  const {axis,bottom}=cutting;
  const d=thing?.userData.upright;
  const y=bottom+h*1.45;
  if(!d||!axis.span||h<=axis.stem)return {x:0,y,z:0};
  const k=(h-axis.stem+axis.collar)*1.45;
  const c=Math.cos(thing.rotation.y),s=Math.sin(thing.rotation.y);
  return {x:(c*d.x+s*d.z)*k,y,z:(c*d.z-s*d.x)*k}
 }
 function focusHeight(h){
  const {y,z}=axisPoint(h);return y-Math.tan(tilt)*z
 }
 function axisProjection(h){
  const {x,y,z}=axisPoint(h);return project(x,y,z)
 }
 function cutMark(p,n){
  if(cutting)return axisProjection(Garden.axisHeight(cutting.axis,n));
  return project(0,.076+1.45*(.67*(.79+p.pot*.15)+Garden.cutAxis(p).start+Garden.axisHeight(Garden.cutAxis(p),n)),0)
 }
 function cutProjection(){
  if(!cutting||editing!=='cut')return;
  const {axis,aim}=cutting;
  const base=axisProjection(0),neck=axisProjection(axis.stem),tip=axisProjection(axis.total);
  // Once a detached cutting is replanted its rosette can have a nonzero collar.
  const dw=axisProjection(axis.stem+1e-7),unit=(base.y-neck.y)/axis.stem;
  return {base,tip,neck,upperOrigin:dw,pos:aim==null?null:axisProjection(Garden.axisHeight(axis,aim)),
   full:cutFull,zoom:closeZoom,unit,innerUnit:axis.span?(dw.y-tip.y)/axis.span:0}
 }
 // Movement on the plant is measured on its real projected axis. The visible
 // leaf silhouette extends beyond the highest safe stem point. Never snap that
 // entire silhouette to the apical limit or reuse an earlier selection.
 function cutPick(y){
  const v=cutProjection();if(!v||v.unit<=0)return;
  const axis=cutting.axis;
  const h=axis.span&&y<v.upperOrigin.y?axis.stem+(v.upperOrigin.y-y)/v.innerUnit:(v.base.y-y)/v.unit;
  const level=Garden.levelAt(axis,h,10);
  const projected=axisProjection(Garden.axisHeight(axis,level));
  return Math.abs(projected.y-y)<=1.25?level:null
 }
 function cutCloseup(){
  if(!cutting)return;
  const a=cutting.axis,range=a.span||a.stem;
  cutFull=false;tilt=.11;
  const fit=Math.min(230,Math.max(110,(scaleH-240)*.52));
  const span=Math.max(4.1,scaleW/scaleH*6.6);
  closeZoom=Math.max(closeZoom,Math.min(16,fit*span/(range*1.45*scaleW*Math.cos(tilt))));
  cutting.focus=focusHeight(a.span?a.stem+a.span*.5:a.stem*.5);schedule()
 }
 function cutTap(x,y){
  if(!thing||!cutting||editing!=='cut')return;
  const frame=cutProjection();
  if(Math.abs(x-frame.base.x)<27&&y>=frame.tip.y-5&&y<=frame.base.y+6)return cutPick(y);
  if(frame.pos&&Math.abs(frame.pos.y-y)<10)return cutPick(y);
  if(y>frame.base.y+15)return null;
  const ray=new T.Raycaster();
  ray.setFromCamera({x:x/scaleW*2-1,y:1-y/scaleH*2},cam);
  if(ray.intersectObject(thing,false).length)return cutPick(y);
  return null
 }
 function observe(p,effect){
  const separating=effect==='cut'&&!GardenDoor.reduced(),depart={tilt,zoom:closeZoom,y:editing==='cut'&&!cutFull?cutCenter:thing?.userData.floral?1.85:.89};
  transitY=null;
  const separated=Garden.topLive(p)&&!p.stalk&&!p.picking&&['dry','tray','root','rooted'].includes(p.phase);
  let detached,looseTray;
  const before=activeID;clear();if(!bench){bench=studio();scene.add(bench)}
  if(p.picking==='cut'){
   beginSlice(p)
  }else if(p.picking&&(editing!==p.picking||before!==p.id)){
   tilt=p.picking==='cluster'?1.36:p.picking==='weed'?1.27:p.picking==='tidy'?(p.topOnly?-1.13:.17):p.picking==='leaf'?1.22:p.picking==='paper'?.823:p.picking==='tip'?-1.08:p.picking==='loose'?.92:p.picking==='bottom'?1.13:.16;
   closeZoom=p.picking==='cluster'?1.48:p.picking==='weed'?1.52:p.picking==='leaf'?(p.basalPick?1.58:1.35):p.picking==='paper'?1.077:p.picking==='tip'?(Garden.flap(p)?1.14:1.48):p.picking==='bottom'?1.74:1.32
  }
  if(editing==='paper'&&p.picking!=='paper')spin=-.18+(p.angle||0)*TAU/12;
  if(editing&&!p.picking){tilt=.48;closeZoom=1}
  editing=p.picking||null;
  if(editing==='bottom')cutCenter=.076+1.45*(.67*(.79+p.pot*.15)+Garden.trunk(p)+Garden.stumpHeight(p));
  if(editing==='tip')cutCenter=1.43;
  if(editing!=='cut')cutting=null;
  switchScene('bench');if(before!==p.id){spin=-.18+p.angle*TAU/12;if(!p.picking){tilt=.48;closeZoom=1}}if(p.phase!=='idle'&&!p.picking){tilt=.48;closeZoom=1}activeID=p.id;
  const a=group(),phase=p.phase;
  const small=['dry','tray','root','rooted','bud','splitdry','splittray','splitroot','splitready'].includes(phase);
  const selecting=p.phase==='select';
  const specimen=separated?group(a):group(a,small?-.99:0,.076,selecting?-1.54:small?-.27:0,small||selecting?.88:1.45);
  if((p.tipped||p.askew)&&!p.picking&&p.phase==='idle')specimen.rotation.z=-.34;
  const examSpots=p.clinicLens==null?null:clinicalModel(specimen,p);
  if(p.topOnly||p.paper){bench.visible=false;setBackdrop()}
  if(p.paper){
   specimen.position.y=1.64;specimen.scale.setScalar(2.77);
   if(before!==p.id||depart.zoom<=1.07||!Number.isFinite(spin))spin=.06;
   paperBlade(specimen,p.paper.source,p.paper.id,p.paper.stage)
  }else if(p.looseView){specimen.position.y=.076+1.45*.246;singleBlade(specimen,p,p.looseView)}else if(p.topOnly){
   const piece=crownFragment(p,{picking:p.picking,selected:p.selected,target:p.target,allowed:p.allowed});
   specimen.position.y=1.43;specimen.add(piece)
  }else if(!examSpots)plant(specimen,p.picking==='weed'?{...p,grass:[]}:p,true);
  if(selecting){
   for(const sign of [-1,1]){
    const good=sign===(p.id%2?-1:1);
    const pair=group(a,sign*.78,.17,1.36);
    pair.rotation.x=-.6;pair.rotation.y=-sign*.24;
    const cuts=[[-.24,.04],[-.12,.18],[0,.08],[.09,.22],[.23,.04]];
    const outline=new T.Shape();
    outline.moveTo(-.24,.04);
    if(good){outline.quadraticCurveTo(-.05,-.4,.08,-.32);outline.lineTo(.24,.04)}
    else for(const v of cuts.slice(1))outline.lineTo(...v);
    outline.bezierCurveTo(.55,.56,.31,.81,0,1.02);
    outline.bezierCurveTo(-.3,.82,-.55,.56,-.24,.04);
    const geo=cached('leaf-cut'+good,()=>new T.ExtrudeGeometry(outline,{depth:.08,bevelSize:.052,bevelThickness:.044,bevelSegments:3,curveSegments:10}));
    shape(pair,geo,'#c1a6ce',0,0,0);
    ball(pair,0,.47,.119,.303,.417,.103,'#d2b7db');
    ball(pair,-.15,.58,.202,.032,.14,.018,'#f4ddd8').rotation.z=-.26;
    if(good)ball(pair,.025,-.30,.114,.107,.04,.046,'#f9e9b6');
    else for(let i=0;i<4;i++)stick(pair,[...cuts[i],.136],[...cuts[i+1],.136],.024,'#79442d');
   }
  }
  if(small){
   const split=phase.startsWith('split'),rooted=['rooted','bud','splitready'].includes(phase);
   const bed=separated?group():group(a,.63,.10,.18);
   const waterlogged=Garden.route(p)===0&&!p.stalk&&!split&&['tray','root'].includes(phase)&&Garden.latestCut(p)?.bed==='wet';
   Workshop.nurseryTray(bed,phase.endsWith('dry'),waterlogged);
   if(separated){detached=bake(crownFragment(p),true);looseTray=bake(bed)}
   const count=separated?0:p.trayIds?.length||(split?p.batch:1),cols=count===4?2:Math.ceil(Math.sqrt(count*1.4)),rows=Math.ceil(count/cols);
   for(let i=0;i<count;i++){
    const rawPick=p.trayIds?.[i]??p.picked,picked=p.stalk&&p.cutRise&&rawPick>=6?rawPick-6:rawPick;
    const spread=Math.min(cols,count-Math.floor(i/cols)*cols);
    const g=p.trayIds&&count>1?group(bed,((i%cols-(spread-1)/2)*1.36+.32)/cols,.32+(rooted?.49:.03)/cols,((Math.floor(i/cols)+.5)/rows-.5)*.98,1.16/cols):group(bed,count===1?0:(i%3-1)*.466,rooted?(count>1?.55:.83):.328,count>1?(i<3?-.19:.22):0,count>1?.46:1);
    if(Garden.route(p)===1||p.stalk){
     const arch=Garden.sprig(p),leaf=shape(g,arch?twigBlade(p,arch.form,(picked||0)%3):Garden.flap(p)?paddleGeo(p.blush):leafGeo(p.kind,false,p.gene,p.look%24,p.sp,mutationTint(p,picked??0)),0xffffff,0,0,0,Garden.thin(p,picked)?.79:1.12,Garden.thin(p,picked)?.52:1.2,picked>=32?.68:1.1);leaf.rotation.order='YXZ';leaf.rotation.y=-1.71;leaf.rotation.x=.055;
     const many=count>1;
     g.position.y=.431;
     if(!many)g.position.x=.278;
     leaf.scale.multiplyScalar(many?.785:.887);
     livingBlade(leaf,p,picked??0,{still:true});
     if(rooted)leafRootFan(g,1,Garden.species(p));
     if(arch)pads(leaf,p,picked||0,arch.form);
     if(phase==='bud'){
      const young={...p,...Garden.seedlingInfo(p,picked??0,'leaf'),missing:[],burnt:[],stretch:0,growing:0,carryGrowth:0};
      if(arch)sprigPlant(g,young,.15,.24);
      else crown(g,.105,.15,0,.34,p.kind,true,0,young.gene,young.look,1,0,young)
     }
    }else{
     const length=Garden.route(p)===0&&!split?Math.max(.001,(p.cutHeight??.41)*(1-(p.level??60)/100)):.25;
     cyl(g,0,length/2,0,.054,.056,length,'#a4b364');
     if(Garden.route(p)===0&&!split){
      cutCrown(g,p,length,.65);
      for(let j=0;j<(p.cutNodes??0);j++){
       const y=p.cutHeight*(Garden.nodeRatio(j)-p.level/100);
       if(y<=0||p.stripped?.includes(j))continue;
       const b=group(g,0,y,0,.65);b.rotation.y=2.4*j;
       shape(b,leafGeo(0,false,p.gene,p.look%24),0xffffff,0,0,0,.59,.46,.48).rotation.x=-.15
      }
     }
     else {
       const key=split?(p.separated?.[i]??i)+1:0;
       const child=Garden.seedlingInfo(p,key,split?'side':'offset');
       crown(g,0,length,0,p.kind===2?.35:.475,p.kind,true,i,child.gene,child.look,1,0,child)
      }
    }
    if(rooted&&Garden.route(p)!==1&&!p.stalk)roots(g,0,0,0,1);
   }
  }
  thing=bake(a,true);
  if(editing==='tip'&&p.topOnly){
   thing.geometry.computeBoundingBox();
   const b=thing.geometry.boundingBox;
   const radius=Math.max(.152,Math.abs(b.min.x),Math.abs(b.min.z),Math.abs(b.max.x),Math.abs(b.max.z),(b.max.y-specimen.position.y)*.6);
   closeZoom=thing.userData.tipFit=T.MathUtils.clamp(1.079/radius,.84,4.35)
  }
  if(examSpots)thing.userData.examSpots=examSpots;
  if(p.picking==='weed'){
   const scale=.79+p.pot*.15;
   const items=thing.userData.grasses=new Map();
   for(const i of Garden.weeds(p)){
    const parts=group();
    wildSprigs(parts,{...p,grass:[i]},scale,.67*scale);
    const mesh=bake(parts);
    mesh.scale.setScalar(1.45);mesh.position.y=.076+(p.loosened?.includes(i)?.087:0);
    mesh.userData.rest=mesh.position.y;thing.add(mesh);items.set(i,mesh)
   }
  }
  if(thing.userData.blossom){
   thing.geometry.computeBoundingBox();
   const bounds=thing.geometry.boundingBox;
   thing.userData.high=bounds.max.y;
   thing.userData.foot=1.45*(Garden.flap(p)?1.26:1.02)
  }
  thing.userData.floral=['bud','rising','open','faded'].includes(p.bloom)&&!small&&!['tail','stone','pearl'].includes(Garden.flower(p)?.[0]);contents.add(thing);thing.userData.fixed=small||selecting;thing.rotation.y=thing.userData.fixed?0:spin;
  if(separated){
   contents.add(detached,looseTray);
   if(separating)separateCut(p,thing,detached,looseTray,depart);
   else setApart(p,thing,detached,looseTray,1)
  }
  resize();
  if(effect&&!separating&&!separated)animate(effect,p);
 }
 function animate(effect,p){
  if(GardenDoor.reduced())return;
  const mark=++activeAnim,start=performance.now(),target=thing;
  const drops=group(contents);
  const pour=effect==='water'?wateringCan(drops,p):null;
  function frame(now){
   if(mark!==activeAnim)return;
   const t=Math.min(1,(now-start)/(pour?1070:660)),w=Math.sin(t*Math.PI);
   if(effect==='drain')target.rotation.z=-w*.48;
   if(pour)pour(t);
   if(effect==='grow')target.scale.setScalar(.86+.14*t+.13*w);
   if(t===1)disposeModel(drops);
   render();if(t<1)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 }
 function pan(dx,dz){
  const d=(wideRack()?Math.max(15.3,scaleW/scaleH*11.85):9.7)/(scaleW*zoom),bearing=rackYaw();
  focus.x=T.MathUtils.clamp(focus.x-d*(Math.cos(bearing)*dx+Math.sin(bearing)*dz),-4,4);
  focus.z=T.MathUtils.clamp(focus.z-d*(-Math.sin(bearing)*dx+Math.cos(bearing)*dz),-7,7);schedule();
 }
 let orbitId=0;
 function orbit(){
  if(!isBench()||!thing||thing.userData.fixed)return;
  const id=++orbitId,object=thing,initial=spin,begin=performance.now();
  function frame(t){
   if(id!==orbitId||object!==thing||!isBench())return;
   const f=Math.min(1,Math.max(0,(t-begin)/5200));
   spin=initial+TAU*f;object.rotation.y=spin;render();
   if(f<1)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 function drag(dx,dy){
  orbitId++;
  if(isBench()){if(thing&&!thing.userData.fixed){spin+=dx*TAU/Math.max(235,scaleW*.82);if(editing!=='cut')tilt=T.MathUtils.clamp(tilt+dy*.005,editing==='tip'||editing==='paper'||editing==='tidy'&&bench&&!bench.visible?-1.42:.14,editing==='cut'&&!cutFull?.42:1.36);thing.rotation.y=spin;schedule()}}
  else if(framing&&closeSlot!==null){
   yaw+=dx*TAU/Math.max(272,scaleW*.98);
   tableTilt=T.MathUtils.clamp(tableTilt+dy*.0041,.37,1.31);schedule()
  }else if(zoom>1.04&&closeSlot===null)pan(dx,dy);
  else {yaw=T.MathUtils.clamp(yaw+dx*.0028,-.54,.54);schedule()}
 }
 function magnify(factor,anchorY){
  if(isBench()&&editing==='cut'){
   if(cutFull||!Number.isFinite(anchorY))return cutZoom(factor);
   // Keep the stem under the midpoint of the two fingers or the cursor during magnification.
   const old=closeZoom,center=sliceBounds().center,px=scaleW*Math.cos(tilt)/Math.max(4.1,scaleW/scaleH*6.6);
   closeZoom=T.MathUtils.clamp(closeZoom*factor,1,16);
   const offset=(center-anchorY)*(1/old-1/closeZoom)/px;
   cutting.focus=T.MathUtils.clamp(cutting.focus+offset,cutting.bottom,cutting.bottom+cutting.axis.total*1.45);
   schedule();return
  }
  if(isBench()){if(thing&&!thing.userData.fixed){closeZoom=T.MathUtils.clamp(closeZoom*factor,.8,exhibit?3:editing==='tip'?7:editing==='bottom'?4.5:2);schedule()}return}
  zoom=T.MathUtils.clamp(zoom*factor,1,2.25);if(zoom<=1.04)reset();else schedule();
 }
 function reset(){if(isBench()&&thing){tilt=.48;closeZoom=1;spin=thing.rotation.y=0;schedule();return}zoom=1;yaw=.132;focus.set(0,.12,-.43);schedule()}
 // A separate still of the current 3D view. No DOM, names, currencies,
 // network, device camera or file handles are involved. Always restore the
 // screen resolution, even if a browser declines the larger drawing buffer.
 function still(){
  if(!craftRig&&!(isBench()?exhibit:framing)||!scaleW||!scaleH)return '';
  const ratio=engine.getPixelRatio(),limit=Math.min(1680,engine.capabilities.maxTextureSize);
  const target=limit/Math.max(scaleW,scaleH);
  try{
   engine.setPixelRatio(target);render(true);
   const pixels=canvas.toDataURL('image/png');
   return pixels.startsWith('data:image/png;')?pixels:''
  }catch{return ''}
  finally{engine.setPixelRatio(ratio);render()}
 }
 function photo(size=350){
  activeAnim++;
  if(thing){thing.scale.setScalar(1);thing.rotation.z=0}
  for(const el of [...contents.children])if(el!==thing&&!el.userData.display)disposeModel(el);
  render();
  const w=canvas.width,h=canvas.height,b=Math.min(w,h),c=document.createElement('canvas');c.width=c.height=size;
  c.getContext('2d').drawImage(canvas,(w-b)/2,(h-b)/2,b,b,0,0,size,size);
  return c.toDataURL('image/webp',.87);
 }
 function pairHit(x,y){
  const pair=thing?.userData.cutPair;
  if(!pair?.ready||!isBench())return '';
  const ray=new T.Raycaster();
  ray.setFromCamera({x:x/scaleW*2-1,y:1-y/scaleH*2},cam);
  const first=ray.intersectObjects([thing,pair.head,pair.bed],false)[0];
  return !first?'':first.object===thing?'base':'top'
 }
 function hit(p,x,y){
  if(!thing||!editing)return;
  if(editing==='cut')return cutPick(y);
  const ray=new T.Raycaster();
  ray.setFromCamera({x:x/scaleW*2-1,y:1-y/scaleH*2},cam);
  const point=ray.intersectObject(thing,false).find(hit=>thing.userData.parts.some(r=>hit.faceIndex>=r.first&&hit.faceIndex<r.last));
  return point&&thing.userData.parts.find(r=>point.faceIndex>=r.first&&point.faceIndex<r.last)?.id;
 }
 let backdrop;
 function showEnd(){
  if(editing==='tip'||editing==='bottom'){
   const fromTip=editing==='tip',close=!thing.userData.endMacro;
   thing.userData.endMacro=close;
   closeZoom=close?(fromTip?6.2:4.1):fromTip?thing.userData.tipFit||1.22:1.55;
   tilt=(fromTip?-1:1)*(close?1.36:1.11);render()
  }
 }
 // Fit a full revolution using the actual leaf tips. A fitted view should
 // remain steady while a long shoot swings from the rear to the foreground.
 function turntableZoom(mesh){
  const p=mesh.geometry.attributes.position.array;
  let r2=0;
  for(let i=0;i<p.length;i+=3)r2=Math.max(r2,p[i]*p[i]+p[i+2]*p[i+2]);
  return Math.min(mesh.userData.blossom?.92:1.22,4.1*.44/Math.sqrt(Math.max(.01,r2)))
 }
 function angle(next){
  pose=next;
  if(!exhibit)return;
  orbitId++;
  tilt=pose==='top'?1.47:pose==='macro'?1.02:pose==='flower'?.32:.42;
  centerY=pose==='macro'?topY*.82:topY*.50;
  closeZoom=pose==='macro'?2.045:pose==='flower'?1:thing?.userData.turnZoom??1.22;
  render()
 }
 function setBackdrop(){
  if(!backdrop){
   const c=document.createElement('canvas');c.width=512;c.height=960;
   const ctx=c.getContext('2d'),g=ctx.createRadialGradient(262,404,40,268,430,560);
   g.addColorStop(0,'#566c5c');g.addColorStop(.32,'#364d40');g.addColorStop(.65,'#203a31');g.addColorStop(1,'#10261f');
   ctx.fillStyle=g;ctx.fillRect(0,0,512,960);
   // This linen is a backdrop beneath the real mesh. Fixed fibres avoid
   // shimmering when the turntable moves or the player zooms.
   let state=478991;const grain=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)-.5;
   const cloth=ctx.getImageData(0,0,512,960),a=cloth.data;
   const runs=Array.from({length:512},()=>grain()*3.4);
   for(let y=0;y<960;y++){
    const across=grain()*2.7;
    for(let x=0;x<512;x++){
     const offset=(512*y+x)*4;
     const dy=grain()*7.4+runs[x]+across+((y+x)%2===0?.64:-.64);
     a[offset]+=dy*.87;a[offset+1]+=dy;a[offset+2]+=dy*.86
    }
   }
   ctx.putImageData(cloth,0,0);
   backdrop=new T.CanvasTexture(c);backdrop.colorSpace=T.SRGBColorSpace;
  }
  scene.background=backdrop
 }
 function expose(p,keep=false){
  const previous=[tilt,closeZoom,centerY,spin];
  observe({...p,guard:false});
  exhibit=true;bench.visible=false;thing.userData.turnZoom=turntableZoom(thing);thing.userData.catalogue=!!p.catalogueView;
  const bounds=new T.Box3().setFromObject(thing);
  topY=bounds.max.y;
  setBackdrop();
  const stand=group();
  const level=(y,a,b,h,c)=>cyl(stand,0,y,0,a,b,h,c,112).userData.clay=5;
  level(-.106,1.23,1.204,.046,'#30231d');level(-.082,1.281,1.23,.052,'#583726');
  level(-.021,1.282,1.28,.079,'#5a3926');level(.019,1.3,1.28,.017,'#b89458');
  level(.039,1.296,1.299,.029,'#935533');level(.065,1.265,1.295,.025,'#794c31');
  level(.081,1.21,1.218,.016,'#434239');
  const inlay=(r,t,y,c)=>{shape(stand,cached('specimen-desk'+r,()=>new T.TorusGeometry(r,t,6,112)),c,0,y,0).rotation.x=Math.PI/2};
  inlay(1.28,.006,-.045,'#d3a866');inlay(1.212,.006,.089,'#f1cf8d');inlay(1.11,.003,.089,'#bb9960');
  for(let i=0;i<72;i++){
   const a=TAU*i/72,r=i%6?1.17:1.154;
   const mark=box(stand,r*Math.sin(a),.09,r*Math.cos(a),i%6?.0055:.011,.002,i%6?.036:.068,i%6?'#ad8a55':'#e3c489');
   mark.rotation.y=a
  }
  const plinth=bake(stand);plinth.userData.display=true;contents.add(plinth);
  SeaCourt.halo(plinth,.046,.094,.027,2.29,2.30,.70);
  if(keep){[tilt,closeZoom,centerY,spin]=previous;thing.rotation.y=spin;render()}else angle('side')
 }
 function examine(p,lens,keep=false){
  const q={...p,clinicLens:lens,phase:'idle',bloom:null,guard:false,peck:false};
  expose(q,keep);
  if(!keep){
   spin=thing.rotation.y=lens===1?0:-.12;
   tilt=[.62,.08,1.24,.135][lens];
   centerY=lens===1?1.24:topY*.50;
   closeZoom=[1.22,1.35,1.37,1.03][lens];
   if(lens===3){
    // Fit the living and damaged roots in the space above the touch controls.
    const span=Math.max(4.1,6.6*scaleW/scaleH),h=Math.max(2.55,topY);
    closeZoom=T.MathUtils.clamp(span*(scaleH-307)/(scaleW*(h+.34)),.83,1.44);
    centerY=h*.50-40*span/(scaleW*closeZoom)
   }
  }
  const k=Garden.caseKind(p);
  if(lens===0&&Garden.cases[k]?.ants&&p.exam?.phase==='survey'){
   const parent=thing,ants=[inspectionAnt(),inspectionAnt(),inspectionAnt(),inspectionAnt()];
   const radius=(.79+p.pot*.15)*1.45;
   const still=GardenDoor.reduced();
   for(const ant of ants){ant.scale.setScalar(1.48);parent.add(ant)}
   let previous=0;
   function march(t){
    if(thing!==parent||!exhibit)return;
    if(!document.hidden&&t-previous>45){
     previous=t;
     ants.forEach((ant,i)=>{
      const angle=t*.00061+i*.51-1.35;
      ant.position.set(.608*radius*Math.sin(angle),.076+.713*radius+.01*Math.cos(39*angle),.608*radius*Math.cos(angle));
      ant.rotation.y=angle+Math.PI*.5
     });
     render()
    }
    if(!still)requestAnimationFrame(march)
   }
   march(650)
  }
  render()
 }
 // Localized deflection of the inspected roots or growing point, with a smaller displacement on firm tissue.
 let currentPress=0;
 function feelTissue(lens,soft,point=0){
  if(!thing||!thing.userData.examSpots||lens<2||GardenDoor.reduced())return;
  const host=thing,attr=host.geometry.attributes.position,xyz=attr.array;
  const serial=++currentPress;
  host.userData.basePose??=xyz.slice();xyz.set(host.userData.basePose);
  const [px,py,pz]=host.userData.examSpots[point]||host.userData.examSpots[0],x=px*1.45,y=.076+py*1.45,z=pz*1.45;
  const move=[],r=lens===3?host.userData.examSpots.length===2?.34:.70:.515;
  for(let a=0;a<xyz.length;a+=3){
   const dx=xyz[a]-x,dy=xyz[a+1]-y,dz=xyz[a+2]-z,weight=1-(dx*dx+dy*dy+dz*dz)/(r*r);
   if(weight<=0)continue;
   move.push([a,xyz[a],xyz[a+1],xyz[a+2],weight*weight*(soft?.21:.046)])
  }
  const start=performance.now();
  function squeeze(t){
   if(host!==thing||serial!==currentPress)return;
   const f=Math.max(0,Math.min((t-start)/(soft?780:405),1)),s=Math.sin(Math.PI*Math.sqrt(f));
   for(const [a,x0,y0,z0,w] of move){
    xyz[a]=x0+(x0-x)*w*s*.46+(lens===3?(point?-.24:.24)*w*s:0);
    xyz[a+1]=y0-w*s*(lens===2?1:.60);
    xyz[a+2]=z0-w*s*(lens===3?1:.3)
   }
   attr.needsUpdate=true;schedule();if(f<1)requestAnimationFrame(squeeze)
  }
  requestAnimationFrame(squeeze)
 }
 function examPoint(id=0){
  const pt=thing?.userData.examSpots?.[id];
  if(!pt)return {x:scaleW*.5,y:scaleH*.50};
  thing.updateMatrixWorld(true);
  const v=new T.Vector3(1.45*pt[0],.076+1.45*pt[1],1.45*pt[2]).applyMatrix4(thing.matrixWorld);
  return project(v.x,v.y,v.z)
 }
 // A true model preview. Use the same two meshes and a common orthographic
 // scale, with neither the plant save nor the live camera participating.
 function slicePictures(q,detail=null){
  const prior=seed,scene2=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,40);
  const mother=group(),top=crownFragment(q),saved=engine.getViewport(new T.Vector4()),alpha=engine.getClearAlpha();
  plant(mother,{...q,picking:null,guard:false},true);
  const meshes=[bake(mother,true),bake(top,true)];
  seed=prior;
  const sun=new T.DirectionalLight(0xfff3dc,2.5);sun.position.set(-3,6,5);
  scene2.add(sun,new T.HemisphereLight(0xfffced,0xffebc4,1.86));
  const close=detail!=null,angle=spin+(detail?.turn||0)*Math.PI/6;
  const slope=detail?.face?(detail.part===0?3.2:-3.2):.31;
  camera.position.set(0,0,0);camera.lookAt(0,-slope,-1);camera.updateMatrixWorld();
  const boxes=meshes.map(mesh=>{
   mesh.rotation.y=angle;mesh.updateMatrixWorld();
   const pos=mesh.geometry.attributes.position,pt=new T.Vector3(),b=new T.Box3();
   const matrix=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
   for(let j=0;j<pos.count;j++)b.expandByPoint(pt.fromBufferAttribute(pos,j).applyMatrix4(matrix));
   return b
  });
  const bounds=close?[boxes[detail.part]]:boxes;
  const size=Math.max(close?.08:.85,...bounds.flatMap(b=>[b.max.x-b.min.x,b.max.y-b.min.y]));
  const limit=Math.min(canvas.width,canvas.height,close?500:296);
  camera.zoom=1.82/size;camera.updateProjectionMatrix();
  const c=document.createElement('canvas');c.width=c.height=limit;
  const ctx=c.getContext('2d'),dir=new T.Vector3(0,slope,1).normalize();
  try{
   engine.setClearAlpha(0);engine.setViewport(0,0,limit/engine.getPixelRatio(),limit/engine.getPixelRatio());
   return meshes.map((mesh,i)=>{
    if(close&&i!==detail.part)return null;
    const center=boxes[i].getCenter(new T.Vector3()).applyQuaternion(camera.quaternion);
    camera.position.copy(center).addScaledVector(dir,9);camera.lookAt(center);camera.updateMatrixWorld();
    scene2.add(mesh);engine.render(scene2,camera);scene2.remove(mesh);
    ctx.clearRect(0,0,limit,limit);ctx.drawImage(canvas,0,canvas.height-limit,limit,limit,0,0,limit,limit);
    return c.toDataURL('image/png')
   })
  }finally{
   for(const mesh of meshes)disposeModel(mesh);engine.setClearAlpha(alpha);engine.setViewport(saved);render()
  }
 }
 const shots=new Map();
 function portrait(p,overhead=false){
  const key=p.looseView?'leaf-'+JSON.stringify(p.looseView):p.furniture?'supply-'+p.furniture:p.planterOnly?'planter-'+p.style:JSON.stringify([overhead,!!p.catalogueView,p.ink,p.exam?.kind,p.exam?.phase,p.exam?.removed,p.morph,p.ivory,p.whiteSize,p.grassStages,p.headOrder,p.grass,p.tipped,p.offsetWait,p.spentStem,p.bloom,p.blush,p.bractTaken,p.rest,p.sp,p.look,p.kind,p.size,p.heads,p.phase,p.pot,p.paint,p.style,p.scar,p.stretch,p.cutHeight,p.cutNodes,p.cutRise,p.cutStem,p.wood,p.closedCrown,p.carryGrowth,p.originalFlush,p.stemNodes,p.crownFrom,p.baseSource||p.cutRise&&Garden.latestCut(p)?.after?.source,p.flush,p.juvenile,p.burnt,p.growing,p.missing,p.level,p.stripped,p.mix,p.shell,p.gene,p.rot,p.peck,p.wet]);
  if(shots.has(key))return shots.get(key);
  const scene2=new T.Scene(),camera=new T.OrthographicCamera(-1.26,1.26,1.26,-1.26,.01,50);
  camera.position.set(0,overhead?8:4.3,overhead?.025:7);camera.lookAt(0,.86,0);
  const light=new T.DirectionalLight(0xfff2dc,2.1);light.position.set(-3,6,5);
  scene2.add(new T.HemisphereLight(0xfff9eb,0xffd4ba,1.95),light);
  const root=group(),prior=seed;
  if(p.furniture){
   camera.position.set(2,5.68,7);camera.lookAt(0,.54,0);
   if(Number.isInteger(p.furniture))fixture(root,p.furniture);else prop(root,p.furniture)
  }else if(p.looseView){
   const r=p.looseView;
   seed=(r.seed>>>0)||1;
   singleBlade(root,p,r);
   camera.position.set(.52,7.5,4.5);camera.lookAt(0,.01,0);
   camera.zoom=1.35;camera.updateProjectionMatrix()
  }else if(p.planterOnly){
   clay(root,0,0,0,1,[0,1,4,2][p.style],0,p,true);
   camera.position.set(1,3.6,7.5);camera.lookAt(0,.33,0);
   camera.zoom=1.68;camera.updateProjectionMatrix()
  }else plant(root,{...p,guard:false,picking:null},false);
  const mesh=bake(root);scene2.add(mesh);seed=prior;
  if(p.furniture||!p.looseView&&!p.planterOnly&&(overhead||p.bloom||Garden.special(p)||Garden.flap(p)||Garden.sprig(p)?.form==='tail')){
   const bounds=new T.Box3().setFromObject(mesh),center=bounds.getCenter(new T.Vector3());
   camera.lookAt(center);camera.updateMatrixWorld();
   const extent=bounds.applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3());
   camera.zoom=(p.furniture?2.64:2.35)/Math.max(overhead?1.13:2.1,extent.x,extent.y);camera.updateProjectionMatrix()
  }
  if(p.catalogueView&&!overhead&&!p.bloom){
   // Fit the real projected silhouette. A world-axis box overestimates drooping
   // tips and leaves an empty strip over compact, low-growing specimens.
   if([2,38,39,40,41,42,43,44,61].includes(p.sp)){
    camera.position.set(0,7.9,7);camera.lookAt(0,.65,0)
   }
   camera.updateMatrixWorld(true);
   const m=camera.matrixWorldInverse.elements,xyz=mesh.geometry.attributes.position.array;
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(let i=0;i<xyz.length;i+=3){
    const x=xyz[i]*m[0]+xyz[i+1]*m[4]+xyz[i+2]*m[8]+m[12];
    const y=xyz[i]*m[1]+xyz[i+1]*m[5]+xyz[i+2]*m[9]+m[13];
    x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)
   }
   if(x1>x0&&y1>y0){
    camera.translateX((x0+x1)*.5);camera.translateY((y0+y1)*.5);
    camera.zoom=2.08/Math.max(x1-x0,y1-y0);camera.updateProjectionMatrix()
   }
  }
  const c=document.createElement('canvas');c.width=c.height=208;
  const dim=Math.min(208,canvas.width,canvas.height),vp=engine.getViewport(new T.Vector4());
  try{
   engine.setViewport(0,0,dim/engine.getPixelRatio(),dim/engine.getPixelRatio());
   engine.setClearAlpha(0);engine.render(scene2,camera);
   c.getContext('2d').drawImage(canvas,0,canvas.height-dim,dim,dim,0,0,208,208);
  }finally{disposeModel(mesh);engine.setClearAlpha(1);engine.setViewport(vp);render()}
  const url=c.toDataURL('image/png');
  if(shots.size>96)shots.delete(shots.keys().next().value);
  shots.set(key,url);return url
 }
 function liftWeed(id,amount){
  const sprig=thing?.userData.grasses?.get(id);if(!sprig||sprig.userData.done)return;
  sprig.position.y=sprig.userData.rest+Math.min(.39,amount*.007);schedule()
 }
 function releaseWeed(id,loosen){
  const sprig=thing?.userData.grasses?.get(id);if(!sprig)return;
  const host=thing,start=performance.now(),height=sprig.position.y;
  const reduced=GardenDoor.reduced();
  sprig.userData.done=!loosen;sprig.userData.rest=.163;
  const seq=sprig.userData.seq=(sprig.userData.seq||0)+1;
  function step(t){
   if(host!==thing||sprig.userData.seq!==seq)return;
   const f=reduced?1:Math.max(0,Math.min((t-start)/(loosen?190:340),1));
   if(loosen){
    sprig.position.y=height+(.163-height)*f+.065*Math.sin(f*Math.PI);
    sprig.rotation.z=.065*Math.sin(f*4*Math.PI)
   }else{
    sprig.position.y=height+1.14*f-.38*f*f;
    sprig.rotation.z=f*.34;sprig.position.x=.27*f;
    sprig.scale.setScalar(1.45*Math.min(1,(1-f)*2.5));
    if(f===1)sprig.visible=false
   }
   schedule();if(f<1)requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
 }
 function weedPoint(p,id){
  if(!thing)return {x:0,y:0};
  thing.updateMatrixWorld(true);
  const spot=Garden.weedSpot(p,id),k=.79+p.pot*.15,d=(.552*k+.148)*1.45;
  const v=new T.Vector3(spot.x*d,.076+1.45*(.67*k+[.30,.39,.54][Garden.weedAge(p,id)]+(p.loosened?.includes(id)?.06:0)),spot.z*d).applyMatrix4(thing.matrixWorld);
  return project(v.x,v.y,v.z)
 }
 function lowerPoint(id){
  const part=thing?.userData.parts?.find(e=>e.id===id&&e.point);
  if(!part)return;
  thing.updateMatrixWorld(true);
  const v=part.point.clone().applyMatrix4(thing.matrixWorld);
  return project(v.x,v.y,v.z)
 }
 function headPoint(p,key){
  if(!thing)return {x:0,y:0};
  thing.updateMatrixWorld(true);
  const index=Garden.heads(p).indexOf(key),center=!index&&p.heads!==2;
  const turn=TAU*index/(p.heads===2?2:p.heads-1)+.3;
  const f=p.size/Garden.limits[p.kind];
  const d=center?0:(.278+.30*f)*1.45;
  const y=.076+1.45*(.67*(.79+p.pot*.15)+.12+(p.stretch||0)*.15+(center?.14:.03)+index%2*.075+.13);
  const v=new T.Vector3(d*Math.cos(turn),y,d*Math.sin(turn)).applyMatrix4(thing.matrixWorld);
  return project(v.x,v.y,v.z)
 }
 function lattice(){
  // Same camera projection as the pot targets, before individual nudges.
  const ref=i=>{const {x,z}=spot(i);return project(x,0,z)};
  const a=ref(0),b=ref(1),c=ref(3);
  const col=Math.hypot(b.x-a.x,b.y-a.y),row=Math.hypot(c.x-a.x,c.y-a.y),wide=wideRack();
  return {w:scaleW,h:scaleH,column:wide?row:col,row:wide?col:row,wide,turn:yaw}
 }
 const viewAPI={craftStage,waterStage,lattice,tableLens,still,pairHit,isClose:()=>closeSlot!==null&&!isBench(),cutCloseup,slicePictures,yardView,yardTarget,showEnd,cutMark,cutAim,cutProjection,cutPick,cutTap,cutZoom,openSection,axisProjection,lowerPoint,feelTissue,examine,examPoint,headPoint,weedPoint,liftWeed,releaseWeed,expose,angle,flowerHit,portrait,hit,garden,observe,orbit,resize,drag,magnify,reset,photo,project,targets:()=>projected,zoom:()=>zoom,onRender:fn=>{updateUI=fn}};
 window.addEventListener('resize',resize);
 if(typeof ResizeObserver!=='undefined'){
  const fit=new ResizeObserver(()=>{if(canvas.isConnected&&(scaleW!==canvas.clientWidth||scaleH!==canvas.clientHeight))resize();else if(!canvas.isConnected)fit.disconnect()});
  fit.observe(canvas)
 }
 return viewAPI;
}
