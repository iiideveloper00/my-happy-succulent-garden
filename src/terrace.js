// A real nursery bench. The room is a fixed painted background, never used to
// decide what can be picked. Models, tray, light, shadows and tools are in 3D.
const SeaCourt=(()=>{
 const ink='#243f38',oak='#825335',wood='#b28253',gold='#c19957',bone='#ead4ab';
 const stock=[['#924d34','#cc8152'],['#23534c','#608178'],['#743f4a','#ac7571'],['#957042','#c19c5e']];
 const slides={},refreshes=new Set();
 for(const key of ['veranda','bower','timber']){
  const t=new T.TextureLoader().load(AtelierArt[key],()=>{for(const redraw of refreshes)redraw()});
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;slides[key]=t
 }
 document.documentElement.style.setProperty('--atelier',`url("${AtelierArt.veranda}")`);
 document.documentElement.style.setProperty('--room',`url("${AtelierArt.bower}")`);
 function scenery(scene,cam,onload){
  scene.add(cam);refreshes.add(onload);
  const layers=['bower','veranda'].map(key=>{
   const m=new T.MeshBasicMaterial({map:slides[key],depthWrite:false,depthTest:false,fog:false,toneMapped:false});
   const sheet=new T.Mesh(new T.PlaneGeometry(1,1),m);
   sheet.position.z=-80;sheet.renderOrder=-4096;sheet.visible=false;sheet.frustumCulled=false;
   cam.add(sheet);return sheet
  });
  let mood='#ffffff';
  const tint=w=>mood=!w?'#ffffff':w.night?'#7890b3':w.kind>=3?'#a5b7c0':w.kind>=2?'#c0ced2':w.hour===6||w.hour===17?'#ffcea8':'#ffffff';
  function frame(index,span,ratio){
   const height=span/ratio;
   for(let i=0;i<2;i++){
    const o=layers[i];o.visible=i===index;
    if(!o.visible)continue;
    o.material.color.set(i?'#ffffff':mood);
    // Use the original image ratio even on a very narrow phone.
    const w=Math.max(span,height*9/16);
    o.scale.set(w,w*16/9,1);
    o.position.y=(height-w*16/9)*.5
   }
  }
  return {tint,frame}
 }
 function shadowPlane(root,y,opacity=.28,size=42){
  const o=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShadowMaterial({color:0x23160e,opacity,depthWrite:false}));
  o.rotation.x=-Math.PI/2;o.position.y=y;o.receiveShadow=true;o.userData.handpainted=true;root.add(o);return o
 }
 function medallion(root,y,r,tone){
  const a=group(root);
  cyl(a,0,y-.02,0,r,r,.04,tone,80);
  ring(a,0,y+.002,0,r*.989,.012,oak);
  ring(a,0,y+.003,0,r*.955,.008,gold);
  return a
 }
 function halo(root,x,y,z,w,d,opacity=.35){
  const map=cached('bench-halo',()=>{
   const el=document.createElement('canvas');el.width=el.height=128;
   const c=el.getContext('2d'),g=c.createRadialGradient(64,64,2,64,64,63);
   g.addColorStop(0,'rgba(31,18,7,1)');g.addColorStop(.41,'rgba(31,16,8,.86)');
   g.addColorStop(.68,'rgba(39,26,11,.32)');g.addColorStop(1,'rgba(67,40,17,0)');
   c.fillStyle=g;c.fillRect(0,0,128,128);return new T.CanvasTexture(el)
  });
  const item=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}));
  item.position.set(x,y,z);item.rotation.x=-Math.PI/2;item.userData.handpainted=true;root.add(item);return item
 }
 function cork(){
  return cached('press-cork',()=>{
   const e=document.createElement('canvas');e.width=e.height=632;
   const g=e.getContext('2d');g.translate(316,316);
   let s=7453;const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
   g.fillStyle='#96653e';g.fillRect(-316,-316,632,632);
   for(let i=0;i<1300;i++){
    const a=random()*TAU;
    g.beginPath();g.arc(5,12,random()*338,a,a+random()*2);
    g.strokeStyle=i%2?'#653f271e':'#efca8928';g.lineWidth=.42+random()*1.75;g.stroke()
   }
   const colors=['#452d217d','#c9885159','#dca77296','#ac633895','#ebc5909c'];
   for(let i=0;i<20000;i++){
    const x=(random()-.5)*632,y=(random()-.5)*632,n=random()*2.2;
    g.fillStyle=colors[i%5];g.beginPath();g.moveTo(x,y);g.lineTo(x+n,y-n*.14);g.lineTo(x+n*.67,y-n*.87);g.lineTo(x-n*.24,y-n*.52);g.fill()
   }
   for(let rr of [241,252,276,307,311]){
    g.beginPath();g.arc(0,0,rr,0,TAU);g.strokeStyle='#e0af6e';g.lineWidth=1.55;g.stroke()
   }
   for(let i=0;i<120;i++){
    g.fillStyle=i%5?'#ebd2a1':'#feeac4';g.fillRect(-1,280,2,i%5?7:18);g.rotate(TAU/120)
   }
   const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
  })
 }
 function tabletop(){
  const root=group(),a=group();
  // The work turntable is set just beneath the pot. Its scale marks turn with
  // the real camera projection. No other specimen sits on the cutting desk.
  cyl(a,0,.007,0,1.52,1.486,.064,'#523f2a',80);
  cyl(a,0,.039,0,1.49,1.52,.025,'#b08a50',80);
  medallion(a,.072,1.474,'#a07e55');
  const surface=new T.Mesh(new T.CircleGeometry(1.437,80),new T.MeshPhongMaterial({map:cork(),shininess:5,specular:0x111010}));
  surface.userData.handpainted=true;surface.rotation.x=-Math.PI/2;surface.position.y=.073;
  surface.receiveShadow=true;root.add(surface);
  // A top-down view looks at the desk, never at a window behind the leaves.
  const top=new T.Mesh(new T.PlaneGeometry(9.88,17.57),new T.MeshPhongMaterial({
   color:'#b6ac9f',map:slides.timber,specular:0x151412,transparent:true,depthWrite:false,shininess:4
  }));
  top.userData.handpainted=true;top.rotation.x=-Math.PI/2;top.position.y=-.024;
  top.receiveShadow=true;top.renderOrder=-3;root.userData.board=top;root.add(top);
  root.add(bake(a));shadowPlane(root,-.022,.29);halo(root,.04,-.015,.012,4.46,4.46,.72);
  halo(root,0,.082,0,2.156,2.156,.36);
  return root
 }
 function hardware(g,z,dir,finish){
  const face=group(g,0,-.24,z);if(dir<0)face.rotation.y=Math.PI;
  box(face,0,-.008,0,7.397,.394,.147,finish);
  box(face,0,.169,.066,7.410,.036,.072,'#c0996a');
  box(face,0,-.196,.038,7.392,.039,.076,'#523d29');
  for(const x of [-2.44,0,2.44]){
   const draw=group(face,x,0,.101);
   box(draw,0,0,0,2.397,.306,.043,ink);
   box(draw,0,0,.019,2.34,.277,.038,finish);
   for(let side of [-1,1])ball(draw,side*.224,.024,.055,.046,.045,.023,gold);
   stick(draw,[-.217,.02,.082],[.217,.02,.082],.022,gold)
  }
 }
 function shade(b,finish,edge,page){
  // The stowed fabric and the bench share a finish. The rolled shade doesn't
  // change light or rain exposure. Those are set at each rack.
  const upper=group(b,0,0,-6.516);
  for(const sign of [-1,1]){
   const a=group(upper,sign*3.546,0,0);
   cyl(a,0,1.077,0,.036,.044,2.154,finish,10);
   cyl(a,0,.104,0,.088,.113,.207,oak,10);
   cyl(a,0,2.115,0,.067,.067,.156,gold,12);
   stick(a,[0,1.605,0],[-sign*.532,2.118,0],.018,gold);
   ball(a,0,2.256,0,.068,.072,.068,gold)
  }
  const roller=group(upper,0,2.155,0);roller.rotation.z=Math.PI/2;
  cyl(roller,0,0,0,.047,.047,7.435,ink,12);
  cyl(roller,0,0,0,.128,.128,6.864,finish,20);
  for(const sign of [-1,1]){
   cyl(roller,0,sign*3.645,0,.081,.081,.097,gold,12);
   cyl(roller,0,sign*3.429,0,.133,.133,.078,oak,14);
   cyl(roller,0,sign*2.78,0,.143,.143,.098,'#523620',14);
   cyl(roller,0,sign*2.78,0,.146,.146,.042,gold,14);
   for(let j=0;j<3;j++)cyl(roller,0,sign*(3.002+.082*j),0,.13,.13,.03,bone,14)
  }
  const fabric=group(upper,0,2.081,.114);fabric.rotation.x=-.28;
  box(fabric,0,0,0,6.72,.129,.022,finish);
  box(fabric,0,-.054,.013,6.72,.023,.013,edge);
  for(let i=0;i<page+1;i++){
   const x=(i-page*.5)*.152;
   box(fabric,x,-.015,.031,.076,.076,.027,bone).rotation.z=.785
  }
  for(const x of [3.125,3.157])stick(upper,[x,2.074,.011],[x,1.363,.025],.009,'#debf87');
  cyl(upper,3.141,1.306,.026,.034,.065,.12,gold,10)
 }
 // Diffuse shadow of the greenhouse rafters and climbing plants. The texture
 // lives on the planks so it stays put during a pan. The tighter shadows at the
 // feet are redrawn from the occupied locations, never from an inventory count.
 function shadeMap(){
  return cached('greenhouse-light',()=>{
   const a=document.createElement('canvas'),o=document.createElement('canvas');
   a.width=o.width=844;a.height=o.height=1536;
   const g=a.getContext('2d'),ctx=o.getContext('2d');
   let n=14653;const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
   ctx.fillStyle='#fff';ctx.fillRect(0,0,844,1536);
   const grad=ctx.createRadialGradient(355,667,57,430,703,974);
   grad.addColorStop(0,'#eee9e200');grad.addColorStop(.47,'#65665e45');grad.addColorStop(1,'#283636df');
   ctx.fillStyle=grad;ctx.fillRect(0,0,844,1536);
   g.save();g.translate(384,845);g.rotate(.52);g.fillStyle='#1b343abe';
   for(const x of [-725,-268,334,926]){g.fillRect(x,-1600,25,3200);g.fillRect(x+30,-1600,9,3200)}
   for(const y of [-734,-144,472])g.fillRect(-1500,y,3000,16);
   g.restore();
   const sprig=(x,y,t,k)=>{
    g.save();g.translate(x,y);g.rotate(t);g.scale(k,k);
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(35,17,-36,160,0,296);
    g.strokeStyle='#152e35d6';g.lineWidth=5;g.stroke();
    for(let i=0;i<12;i++){
     const sign=i%2?1:-1;
     g.save();g.translate(Math.sin(i*.65)*11,21*i+r()*18+8);
     g.rotate(sign*(.54+r()*.58));g.scale(.48+r()*.84,.46+r()*.67);
     g.beginPath();g.moveTo(0,0);g.bezierCurveTo(37,22,19,58,0,86);
     g.bezierCurveTo(-16,56,-38,26,0,0);g.fillStyle=r()<.4?'#1036378c':'#233632e3';g.fill();g.restore()
    }
    g.restore()
   };
   for(let j=0;j<14;j++)sprig(j%2?779+r()*124:-98+r()*166,j*117+r()*91-198,(j%2?1:-1)*(.4+r()*1.1),.69+r()*.54);
   for(let j=0;j<5;j++)sprig(r()*800,-218+r()*175,.33-r()*.94,.72+r()*.44);
   ctx.filter='blur(9px)';ctx.globalAlpha=.69;ctx.drawImage(a,0,0);
   ctx.filter='blur(22px)';ctx.globalAlpha=.48;ctx.drawImage(a,-8,16);
   const t=new T.CanvasTexture(o);t.anisotropy=4;return t
  })
 }
 function underfoot(){
  return cached('stand-contact',()=>{
   const c=document.createElement('canvas');c.width=636;c.height=1136;
   const t=new T.CanvasTexture(c);t.anisotropy=2;return t
  })
 }
 function tableShadows(bench,s,sky,sites){
  const t=underfoot(),c=t.image,g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  const contact=(x,z,a,b,p)=>{
   g.save();g.translate((.5+x/7.526)*c.width,(.5+(z-.65)/13.434)*c.height);
   g.scale(a*c.width/7.526,b*c.height/13.434);
   const shade=g.createRadialGradient(0,0,.01,0,0,1);
   shade.addColorStop(0,'rgba(5,5,5,'+p+')');shade.addColorStop(.55,'rgba(25,20,15,'+(p*.89)+')');
   shade.addColorStop(.77,'rgba(25,20,15,'+(p*.28)+')');shade.addColorStop(1,'#0000');
   g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
  };
  for(const [i,o] of sites){
   const {x,z}=spot(i),c=s.land[i];
   if(c.base===5&&!c.decor){for(let j=-1;j<=1;j++)contact(x+.32*j,z+.573*j,.83,.414,.91)}
   else if(c.base||c.decor||o.rack)contact(x,z,1.46,1.12,.84);
   else if(o.pot)contact(x+o.dx,z+o.dz,.94*o.pot,.94*o.pot,.97)
  }
  t.needsUpdate=true;
  const f=bench.userData.daylight;
  f.value=!sky?.night&&!(sky?.kind>=2)?1:.36
 }
 function frenchPolish(mat,time){
  const sun=shadeMap(),feet=underfoot();
  mat.onBeforeCompile=program=>{
   Object.assign(program.uniforms,{glassMap:{value:sun},feetMap:{value:feet},clearDay:time});
   program.fragmentShader='uniform sampler2D glassMap,feetMap; uniform float clearDay;\n'+program.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 windowLight=texture2D(glassMap,vMapUv).rgb;
    vec3 base=texture2D(feetMap,vMapUv).rgb;
    diffuseColor.rgb*=mix(vec3(.87,.86,.95),vec3(.22,.30,.42)+windowLight*vec3(.86,.74,.54),clearDay);
    diffuseColor.rgb*=.13+.87*base;
   `)
  };
  mat.customProgramCacheKey=()=>'nursery-wood-v1'
 }
 function resort(s){
  const room=group(),a=group(),page=s.page||0;
  const [rim,trim]=stock[s.roof]||stock[1];
  const b=group(a,0,0,.65);
  const board=group(room,0,0,.65);
  // Preserve all eighteen registered centres, with a hand-finished table edge.
  soft(b,0,-.198,0,7.537,.386,13.502,oak,.087);
  soft(b,0,-.102,0,7.615,.174,13.572,rim,.044);
  soft(b,0,-.078,0,7.563,.083,13.524,trim,.035);
  for(let side of [-1,1]){
   hardware(b,6.725*side,side,rim);
   box(b,side*3.735,-.309,0,.09,.288,13.142,rim);
   box(b,side*3.776,-.22,0,.039,.043,13.369,gold);
   for(let end of [-1,1]){
    const g=group(b,side*3.416,0,end*6.388);
    box(g,0,-.932,0,.228,1.405,.259,rim);
    box(g,0,-1.574,0,.241,.146,.268,oak);
    for(let y of [-.556,-1.422])box(g,0,y,0,.24,.058,.276,gold);
    stick(g,[0,-.859,0],[-side*.78,-.218,0],.059,rim);
    stick(g,[0,-.859,0],[0,-.218,-end*.78],.06,rim)
   }
  }
  const table=new T.Mesh(new T.PlaneGeometry(7.526,13.434),new T.MeshPhongMaterial({
   map:slides.timber,color:['#c5c7c5','#ddc0ad','#a9b5c4'][page],specular:0x151613,shininess:4
  }));
  table.position.y=.003;table.rotation.x=-Math.PI/2;table.userData.handpainted=true;table.receiveShadow=true;
  room.userData.daylight={value:1};frenchPolish(table.material,room.userData.daylight);
  board.add(table);
  // The original roof switch now controls the frame lacquer and matching slim
  // sliding shade. These are cosmetic. Climate changes still require a fixture.
  for(const side of [-1,1]){
   const q=group(b,side*3.71,-.009,0);
   box(q,0,0,0,.061,.046,13.21,rim);
   for(let j of [-5.904,-3.16,0,3.16,5.904])cyl(q,0,.031,j,.041,.041,.021,gold,12)
  }
  for(let j=0;j<=64;j++){
   const tick=j%8===0?.132:j%2===0?.077:.037;
   for(const side of [-1,1])box(b,(j-32)*.109,.017,side*(6.604-tick/2),.012,.011,tick,gold)
  }
  for(const side of [-1,1]){
   for(const end of [-1,1]){
    const g=group(b,side*3.493,.011,end*6.396);
    ring(g,0,.009,0,.12,.011,gold);
    for(let i=0;i<6;i++){
     const o=group(g);o.rotation.y=i*TAU/6;
     gem(o,0,.01,.058,.018,.005,.047,gold)
    }
   }
   box(b,side*3.615,.016,0,.014,.009,12.76,'#b38b50')
  }
  const roller=group();shade(roller,rim,trim,page);
  const fabric=bake(roller);fabric.position.z=.65;room.userData.roller=fabric;room.add(fabric);
  room.add(bake(a));shadowPlane(room,-1.643,.37);
  return room
 }
 function trivet(t,y,x,z,p){
  // A low saucer, never an extra useable pot.
  const k=.79+.15*p.pot,g=group(t,x,y,z,k);
  const c=['#8a4b36','#3b625a','#80683f','#aa885b','#945945','#415845'][p.paint%6]||oak;
  cyl(g,0,.033,0,.731,.641,.068,c,44);ring(g,0,.071,0,.718,.026,c);
  ring(g,0,.077,0,.685,.009,bone);cyl(g,0,.072,0,.633,.633,.004,'#654534',44);
  return .081*k
 }
 function shelving(frame){
  for(let x of [-.857,.857]){
   for(let z of [-.481,.481]){
    box(frame,x,.32,z,.072,.64,.093,ink);
    cyl(frame,x,.659,z,.052,.054,.043,gold,10)
   }
   stick(frame,[x,.066,.49],[x,.546,-.526],.022,oak)
  }
 }
 function shelf(frame,h,z){
  for(let k=-1;k<=1;k++)box(frame,0,h,z+k*.159,1.913,.081,.147,k?'#ad7d4e':'#b98456');
  box(frame,0,h+.01,z+.224,1.943,.095,.059,ink);
  box(frame,0,h+.052,z+.256,1.908,.018,.012,bone);
  for(const side of [-1,1])gem(frame,.86*side,h+.014,z+.264,.032,.032,.022,gold)
 }
 // A rack preview may show hundreds of plants across the room. At a distance,
 // sample each plant's actual whorls and colours instead of duplicating five
 // identical leaf blobs. The selected pot and the rack catalogue use full meshes.
 function miniature(parent,q){
  const data=Garden.profile(q),leaf=Garden.leafTraits(q),kind=data.kind;
  const shapeName=data.shape||'',c=q.style?[0,1,4,2][q.style]:q.paint;
  const paintCol=paint[c%6]||paint[0],k=.79+.15*q.pot;
  const pot=group(parent,0,0,0,k);
  cyl(pot,0,.328,0,.611,.44,.61,paintCol,10);
  cyl(pot,0,.588,0,.652,.652,.102,paintCol,10);
  cyl(pot,0,.646,0,.548,.543,.018,q.wet?'#433027':'#88543a',10);
  if(Garden.finished(q)&&!q.spentStem)return;
  const base=data.c||['#61ac96','#bf9fae','#8abb6d'][kind],H=.64*k;
  const leaves=Garden.rankLeaves(q,0,q.growing||0);
  const paired=shapeName==='flap'||['paw','rabbit','bean','club'].includes(shapeName);
  const upright=kind===2||['spear','rose','zebra','band','drum','fan'].includes(shapeName);
  const fleshy=['egg','club','bean','paw','stones','rice'].includes(shapeName);
  const nodes=Math.min(12,leaves.length),top=q.size/(Garden.limits[kind]||7);
  const lim=1+Math.min(2,Math.max(0,(q.heads||1)-1));
  const swell=lim===1?1:.695;
  for(let r=0;r<lim;r++){
   const angle=TAU*r/lim,rad=lim===1?0:.329;
   const root=group(parent,Math.sin(angle)*rad,H,Math.cos(angle)*rad,swell);
   root.rotation.y=q.look%113+.523*r;root.rotation.z=.15*leaf.twist;
   const stem=paired?.48:.265;
   if(paired||q.flush)cyl(root,0,stem*.5,0,.042,.064,stem,base,6);
   for(let j=0;j<nodes;j++){
    const n=leaves[Math.floor(j*leaves.length/nodes)],f=j/nodes;
    const rot=paired?n.rank*Math.PI+Math.floor(n.rank/2)*1.57:n.i*TAU/n.n+n.j*2.38;
    const g=group(root,0,stem*f,0);g.rotation.y=rot;
    if(shapeName==='fan'){g.rotation.y=j%2?0:Math.PI;g.position.x=(f-.5)*.734}
    const length=(.413+.392*top)*(1-.45*f)*leaf.length;
    const col=n.burn?'#a27954':n.stage==='dry'?'#9b6d46':q.ivory?'#efddbc':
     q.gene?['#77bda1','#b68dc5','#db928a','#dd9c5d','#71acb9','#a4bd67'][q.gene.hue]:j%5===1&&data.d?data.d:base;
    const b=group(g);b.rotation.x=-.191-(upright?.53:0)-.572*f-.085*leaf.rise;
    gem(b,0,0,length*.49,length*(shapeName==='flap'?.59:fleshy?.353:.271)*leaf.wide,length*(fleshy?.25:.127)*leaf.thick,length*.545,col)
   }
  }
 }
 return {timber:slides.timber,resort,tableShadows,trivet,tabletop,shelving,shelf,scenery,shadowPlane,halo,miniature}
})();