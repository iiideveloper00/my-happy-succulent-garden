const T=THREE,TAU=2*Math.PI;
let seed=34;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const group=(parent,x=0,y=0,z=0,k=1)=>{const a=new T.Group();a.position.set(x,y,z);a.scale.setScalar(k);if(parent)parent.add(a);return a};
const cache=new Map(),cached=(key,fn)=>{if(!cache.has(key))cache.set(key,fn());return cache.get(key)};
const finishMat=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x161818,side:T.DoubleSide});
const material=col=>cached('c'+col,()=>new T.MeshBasicMaterial({color:col}));
function shape(par,geometry,col,x,y,z,w=1,h=w,l=w){
 const o=new T.Mesh(geometry,material(col));par.add(o);o.position.set(x,y,z);o.scale.set(w,h,l);return o;
}
function box(a,x,y,z,w,h,l,col){return shape(a,cached('b',()=>new T.BoxGeometry()),col,x,y,z,w,h,l)}
function soft(a,x,y,z,w,h,l,col,r=.08){
 const geo=cached(['s',w,h,l,r].join(),()=>{
  const q=new T.BoxGeometry(w,h,l,4,4,4),p=q.attributes.position,n=q.attributes.normal;
  r=Math.min(w/2,h/2,l/2,r);const v=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);b.set(w/2-r,h/2-r,l/2-r);const o=v.clone().clamp(b.clone().negate(),b);
   b.copy(v).sub(o).normalize();o.addScaledVector(b,r);p.setXYZ(i,o.x,o.y,o.z);n.setXYZ(i,b.x,b.y,b.z);
  }
  return q;
 });return shape(a,geo,col,x,y,z)
}
const ball=(a,x,y,z,w,h,l,col)=>shape(a,cached('ball',()=>new T.SphereGeometry(1,12,8)),col,x,y,z,w,h,l);
const gem=(a,x,y,z,w,h,l,col)=>shape(a,cached('gem',()=>new T.DodecahedronGeometry(1,0)),col,x,y,z,w,h,l);
const cyl=(a,x,y,z,top,bot,h,col,n=16)=>shape(a,cached('cyl'+[top/bot,n].join(),()=>new T.CylinderGeometry(top/bot,1,1,n)),col,x,y,z,bot,h,bot);
function ring(a,x,y,z,R,t,col){
 const mesh=shape(a,cached('ring'+R+'/'+t,()=>new T.TorusGeometry(R,t,6,28)),col,x,y,z);
 mesh.rotation.x=Math.PI/2;return mesh;
}
function stick(a,A,B,w,c){
 const start=new T.Vector3(...A),end=new T.Vector3(...B),p=end.clone().add(start).multiplyScalar(.5),axis=end.sub(start);
 const o=cyl(a,p.x,p.y,p.z,w,w,axis.length(),c,8);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());return o;
}
// Batch every rigid assembly into a single indexed mesh, retaining per-vertex paint.
function bake(src,detail=false){
 if(detail)src.traverse(o=>{if(o.isMesh&&o.geometry.userData.lamina)o.geometry=macroSurface(o.geometry)});
 src.updateMatrixWorld(true);
 let count=0,idx=0;
 src.traverse(o=>{if(o.isMesh){count+=o.geometry.attributes.position.count;idx+=o.geometry.index?.count||o.geometry.attributes.position.count}});
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3),norm=new T.BufferAttribute(new Float32Array(count*3),3),color=new T.BufferAttribute(new Float32Array(count*3),3);
 const surface=new T.BufferAttribute(new Float32Array(count*4),4);
 const indices=count>65534?new Uint32Array(idx):new Uint16Array(idx);
 const parts=[],panels=[],blossom=new T.Box3();let upright;let j=0,k=0;const p=new T.Vector3(),nm=new T.Matrix3();
 src.traverse(o=>{
  if(o.userData.precisionStem){
   const v=o.matrixWorld.elements;
   upright={x:v[4]/v[5],z:v[6]/v[5]}
  }
  if(!o.isMesh)return;
  const a=o.geometry.attributes,c=o.material.color,index=o.geometry.index?.array;
  const plate=o.parent?.userData.cutPlate?o.parent:o.parent?.parent?.userData.cutPlate?o.parent.parent:null;
  if(plate){
   const v=plate.matrixWorld.elements;
   panels.push({x:v[8],z:v[10],from:k,to:k+(index?.length||a.position.count)})
  }
  const petal=o.parent?.userData.floret||o.parent?.parent?.userData.floret;
  if(o.userData.part!==undefined)parts.push({id:o.userData.part,point:o.userData.node?new T.Vector3(0,.128,.91).applyMatrix4(o.matrixWorld):null,first:k/3,last:(k+(index?.length||a.position.count))/3});
  nm.getNormalMatrix(o.matrixWorld);
  for(let t=0;t<(index?.length||a.position.count);t++)indices[k++]=j+(index?index[t]:t);
  for(let i=0;i<a.position.count;i++,j++){
   p.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld);pos.setXYZ(j,p.x,p.y,p.z);if(petal)blossom.expandByPoint(p);
   p.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();norm.setXYZ(j,p.x,p.y,p.z);
   paintLivingVertex(a,i,c,o.userData.skin,color,j);ConservatoryFinish.vertex(surface,j,o,a,i,p);
  }
 });
 geo.setAttribute('position',pos);geo.setAttribute('normal',norm);geo.setAttribute('color',color);geo.setAttribute('greenhouse',surface);geo.setIndex(new T.BufferAttribute(indices,1));
 const mesh=new T.Mesh(geo,finishMat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.baked=true;mesh.userData.parts=parts;if(panels.length)mesh.userData.panels=panels;if(upright)mesh.userData.upright=upright;if(!blossom.isEmpty())mesh.userData.blossom=blossom;return mesh;
}
function disposeModel(node){
 node.traverse(o=>{
  if(o.userData.baked||o.userData.handpainted)o.geometry.dispose();
  if(o.userData.handpainted)o.material.dispose()
 });node.removeFromParent();
}
const paint=['#ae6040','#517c72','#c58e48','#e2ccb0','#ad6760','#486958'];
function clay(a,x,y,z,k,i,wet=0,p,large=false){
 const b=group(a,x,y,z,k);
 ConservatoryFinish.pot(b,p?.style||0,paint[i%6],((p?.ink??p?.look??i)%203)/203);
 ConservatoryFinish.dressing(b,wet,p,large);
 // Retain the original downstream sequence of decorative seeds.
 for(let j=0;j<48;j++)rand()
}
// A continuous fan with two undulating edges and radial ribs. The leaf base lies on the ridge.
function crestPath(info,u){
 const seed=info.look>>>0,phase=seed%211*.026;
 const wave=3.3+((seed>>>9)%7)*.48;
 const d=Math.sin(wave*u+phase),h=Math.cos(wave*u+phase);
 const width=.73+.29*Math.min(1,info.size/7);
 return [width*u,.35+.12*h+.046*Math.sin(10*u+phase)+.12*u*u+(info.stretch||0)*.105,.16*d+.04*Math.sin(u*9-phase)]
}
function crestRidge(o,p){
 const parts=28,verts=[],idx=[],colors=[];
 const add=(x,y,z,t)=>{
  verts.push(x,y,z);const c=new T.Color(t);colors.push(c.r,c.g,c.b)
 };
 for(let j=0;j<=parts;j++){
  const u=j/parts*2-1,[x,y,z]=crestPath(p,u);
  for(const side of [-1,1]){
   add(x*.085,0,side*.043,'#7d8753');
   add(x*.65,y*.52,z*.56+.052*side,j%2?'#84ad68':'#98be74');
   add(x,y,z+.056*side,'#9dcc7b');
  }
  if(j){
   const a=6*(j-1);
   for(const [i,k] of [[0,1],[1,2],[2,5],[5,4],[4,3],[3,0]])idx.push(a+i,a+k,a+k+6,a+i,a+k+6,a+i+6)
   if(j%2){
    for(const dir of [-1,1]){
     stick(o,[x*.08,0,.046*dir],[x*.65,y*.52,z*.56+.052*dir],.012,'#84aa5d');
     stick(o,[x*.65,y*.52,z*.56+.052*dir],[x,y,z+.056*dir],.015,'#91bb71')
    }
   }
  }
  if(j===0||j===parts){
   const a=6*j;idx.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5)
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
 shape(o,geo,0xffffff,0,0,0)
}
function crestBlade(g,l,info,blade,trait){
 const {id,i,j,n,depth}=blade,added=id>=80;
 const part=added?(i*.6180339+.23)%1:(i+.38+trait(140+id)*.22)/n;
 const u=part*2-1;
 const [x,y,z]=crestPath(info,u),dir=(added?Math.floor(i/2):j)%2?-1:1;
 const inner=depth>.62,raise=blade.stage==='new'?1.43:.51+.94*depth;
 g.position.set(x,y-.03+.062*depth,z+(inner?.008:.042)*dir);
 g.rotation.y=(dir>0?0:Math.PI)+dir*(.5*u+.38*(trait(545+id)-.5));
 g.rotation.z=-.47*u+.13*(trait(345+id)-.5);
 l.rotation.x=-raise+.18*(trait(256+id)-.5)+(blade.stage==='dry'?.57:0);
 const k=(info.sp===3?.82:.78)*(inner?1.32:1);
 l.scale.multiplyScalar(k);l.scale.x*=.85
}
function mutationTint(info,id){
 if(info.whiteDisplay)return info.whiteDisplay;
 if(info.morph==='sector')return 1+((Math.imul(info.look^(id+7),1274126177)>>>8)%12);
 if(info.morph==='crest')return 30;
 return 0
}
function whitePup(a,p,height){
 const detached=Garden.apart(p),spent=p.ivory==='lost',thin=p.ivory==='faint';
 const x=detached?.84:.424,z=detached?.49:.36;
 const y=detached?.08:height+.05;
 const scale=(.20+.068*(p.whiteSize||1))*(thin?.8:spent?.5:1);
 if(detached){
  cyl(a,x,.04,z,.372,.33,.067,'#9f6946',26);cyl(a,x,.071,z,.34,.32,.025,'#70462d',26);
  ring(a,x,.079,z,.357,.018,'#e6ab72')
 }else stick(a,[.03,height+.04,.025],[x,y,z],.043,'#93b275');
 const bud={...p,kind:2,size:1,heads:1,flush:0,juvenile:true,missing:[],burnt:[],stretch:0,growing:0,picking:null,whiteDisplay:spent?22:thin?21:20};
 const plant=crown(a,x,y,z,scale,2,true,.17,null,p.look^876,1,0,bud);
 if(thin||spent){plant.scale.y*=thin?.6:.3;plant.rotation.z=-.27}
}
// Resample only a close view. All original attachment points, rings and part
// identifiers survive. Picking and the visible mesh use the same index array.
// Keep this cache bounded: a collection may contain thousands of inherited skins.
const smoothBlades=new Map();
function macroSurface(source){
 if(smoothBlades.has(source))return smoothBlades.get(source);
 const {sides,steps}=source.userData.lamina,A=source.attributes;
 const j2=steps*2,n2=sides*2,normalised=new T.BufferGeometry(),tris=[];
 // A closed transverse curve and open longitudinal curve. Interpolate pigment
 // linearly so a sector never paints past its two neighbours.
 for(const key of ['position','color']){
  const src=A[key].array,soft=key==='position',linear=(a,b)=>.5*(a+b);
  const mid=(a,b,c,d)=>soft?(-a+9*b+9*c-d)/16:linear(b,c);
  const rows=new Float32Array((steps+1)*n2*3),field=new Float32Array((j2+1)*n2*3);
  for(let j=0;j<=steps;j++)for(let i=0;i<sides;i++)for(let l=0;l<3;l++){
   const sample=m=>src[(j*sides+(i+m+sides)%sides)*3+l],dest=(j*n2+i*2)*3+l;
   rows[dest]=sample(0);rows[dest+3]=mid(sample(-1),sample(0),sample(1),sample(2))
  }
  for(let j=0;j<=steps;j++)for(let i=0;i<n2*3;i++){
   const at=k=>rows[(j+k)*n2*3+i],offset=2*j*n2*3+i;
   field[offset]=at(0);
   if(j<steps)field[offset+n2*3]=j===0||j===steps-1?linear(at(0),at(1)):mid(at(-1),at(0),at(1),at(2))
  }
  normalised.setAttribute(key,new T.BufferAttribute(field,3))
 }
 for(let j=1;j<=j2;j++)for(let i=0;i<n2;i++){
  const a=(j-1)*n2+i,b=(j-1)*n2+(i+1)%n2;
  tris.push(a,a+n2,b,b,a+n2,b+n2)
 }
 normalised.setIndex(tris);normalised.computeVertexNormals();
 if(source.userData.fenestra)normalised.userData.fenestra={rows:source.userData.fenestra.rows*2,sides:n2};
 if(smoothBlades.size>=72)smoothBlades.delete(smoothBlades.keys().next().value);
 smoothBlades.set(source,normalised);return normalised
}
function leafSectors(color,tint,u,t,i){
    if(tint>0&&tint<20){
     // Irregular cream and pink sectors bounded along the leaf. The same leaf keeps the same markings.
     const edge=u*(tint%2?1:-1),boundary=.055+.16*Math.sin(t*8+.93*tint)+.07*Math.sin(t*19+tint);
     const band=tint%4===0?Math.abs(edge+.04)>.52+boundary:tint%4===1?Math.abs(edge+.14)<.27+boundary:edge>boundary+(tint%3-1)*.25;
     const center=new T.Color('#548579').lerp(new T.Color('#b0d0c8'),t*.98);
     const rim=new T.Color('#fff4aa').lerp(new T.Color('#ffb0a6'),t*t*.96);
     color.copy(center).lerp(rim,band?(tint===6?.5:.98):.015);
     if(t>.95)color.lerp(new T.Color('#fb998b'),.52)
    }else if(tint>=20&&tint<30){
     const pearl=tint===20;
     color.copy(new T.Color(pearl?'#ecd8b7':tint===21?'#b89175':'#7e5034'));
     color.lerp(new T.Color(pearl?'#fffdf1':tint===21?'#f3d8a4':'#b87941'),Math.min(1,t*1.66));
     if(pearl&&t>.56){color.lerp(new T.Color('#efe9ff'),.42);if(i%4===0)color.lerp(new T.Color('#cbacbc'),.42)}
    }
}
function leafGeo(kind,baby=false,g=null,pattern=0,sp=0,tint=0){
 if(kind===2&&paneSpecies[sp])return paneBlade(sp,g,pattern,tint);
 const d=Garden.flora[sp],style=d?.shape;
 return cached('petal'+sp+'_'+kind+baby+pattern+'_'+tint+ (g?':'+[g.hue,g.tier,g.stripe]:''),()=>{
  // Haworthia cooperi var. pilifera only. The awn and the upper window
  // are integral to this leaf. They survive rotation, drying and ID picking.
  const windowLeaf=kind===2&&sp===2;
  const points=[],cols=[],idx=[],steps=windowLeaf?19:16,sides=kind===2||['bean','club','egg','paw','rabbit','rice','freckle'].includes(style)?24:12;
  const palettes=[['#274754','#4e877d','#87b9ad','#b9d6bc','#db8382'],['#5e6060','#848499','#b3a3b2','#dac3b8','#d88278'],['#266742','#5cb454','#a6de6c','#dbf29b','#faffbf']];
  if(windowLeaf)palettes[2]=['#174b39','#31613a','#5e964c','#7faf73','#91bf99'];
  const palette=palettes[kind].map(v=>new T.Color(v));
  const base=style&&new T.Color(d.c),tip=style&&new T.Color(d.d);
  const blunt=['fan','drum','window','net'].includes(style),round=['bean','club','egg','paw','rabbit','freckle','mat','rice','flap'].includes(style),spike=['zebra','band','ridge','spear','hair','tip'].includes(style);
  for(let j=0;j<=steps;j++){
   const t=windowLeaf?Math.min(j/16,1):j/steps,rad=Math.sin(Math.PI*Math.pow(t,kind===2?1.46:kind===0?1.42:style?.97:1.18));
   const width=.006+Math.pow(Math.max(0,rad),kind===0?.65:kind===1?.85:.42)*[.33,.28,.35][kind];
   for(let i=0;i<sides;i++){
    const theta=i*TAU/sides,u=Math.sin(theta),v=Math.cos(theta);
    const y=kind===2?.49*t*t+.11*u*u*rad+.255*v*rad:
     .139*t*t+.062*u*u*rad+v*(kind===1?.119:.084)*rad+
     .009*Math.sin(t*5+pattern)*u*rad-.018*v*(1-u*u)*rad+.023*t**8;
    if(windowLeaf){
     const spike=Math.max(0,j-16)/3,body=.82*t+.18*(1-Math.cos(t*Math.PI))*.5;
     const transition=Math.sin(Math.PI*(.046+.954*t**1.34));
     const arc=t<1?Math.max(0,transition)**.47:0;
     const width=.29*arc*(.62+.44*t)+.005*(1-spike);
     const pad=.166*arc*(.72+.42*t)+.0047*(1-spike);
     const crest=.037*Math.abs(u)**2*arc-.018*(v>0?1:0)*v*v*arc;
     const tip=spike*(.083+.022*Math.sin(pattern*5));
     const curve=.173*t*t+.132*t**6+.18*tip+tip*spike*.18;
     points.push(width*u+.004*spike*Math.sin(pattern),curve+v*pad+crest,.947*body+.017*v*arc*t+tip-.037*t**4);
    }else if(style){
     const radius=blunt?Math.min(1,t*5)*(1-.22*t)*(t===1?0:1):round?Math.pow(Math.sin(Math.PI*t**1.45),.53):spike?(1-t**1.4)*Math.min(1,t*8):Math.pow(rad,.64);
     const wave=style==='wave'?.06*Math.sin(t*26)*u*u:0;
     const wide=({fan:.3,drum:.245,egg:.34,bean:.19,club:.15,paw:.34,rabbit:.2,tail:.18,broad:.45,zebra:.21,band:.18,ridge:.23})[style]||.29;
     const thick=blunt?.205:round?(style==='paw'?.13:wide*.84):style==='tail'?.15:style==='broad'?.052:.095;
     const z=blunt&&t>.87?.87+.045*v:t;
     points.push(u*radius*wide,wave+v*radius*thick+(round||blunt?.03:.16)*t*t+(!round&&!blunt&&!spike?.048*u*u*radius:0),z)
    }else points.push(u*width,y,kind===2?t*(1-.105*t*t):t);
    const q=Math.min(3.99,t*(kind===2?3.8:3.15)+.16*v+.08);
    const color=palette[Math.max(0,q|0)].clone().lerp(palette[Math.max(0,q|0)+1],Math.max(0,q%1));
    if(t===1&&kind!==2)color.copy(palette[4]);
    if(i===2||i===6)color.lerp(palette[3],.043);
    if(g){
     const hue=[.46,.77,.97,.08,.57,.25][g.hue];
     color.lerp(new T.Color().setHSL(hue,.58,.27+.49*t),.75);
     if(g.tier>=1&&(i===g.stripe||i===8-g.stripe))color.lerp(new T.Color('#fff4ba'),.78);
     if(g.tier>=2&&t>.76)color.lerp(new T.Color('#ff7eac'),.8);
     if(g.tier===3&&j%3===1)color.lerp(new T.Color('#ffdf71'),.79);
    }
    const motif=pattern%6,cream=new T.Color('#fff4bd');
    const band=Math.abs(u),h=pattern>>3;
    if(motif===0&&band>.92||motif===1&&band<.18||motif===2&&(j+h)%4===0||motif===3&&(j*7+i*3+h)%11===0||motif===4&&Math.abs(u-.42*Math.sin(t*8+h))<.24||motif===5&&t>.76-.12*band)color.lerp(cream,windowLeaf?.065:g||kind===2?.56:.10+.022*(pattern%4));
    color.offsetHSL(((pattern>>2)%7-3)*.012,0,0);
    if(windowLeaf){
     const pale=new T.Color('#daf0c4');
     color.lerp(new T.Color('#31754f'),g?.16:.40);
     if(j>15)color.lerp(pale,.79+.055*(j-16))
    }else if(kind===2&&t>.58){
     const glass=Math.min(1,(t-.58)*4);
     color.lerp(new T.Color('#85c9a0'),glass*.76);
     if(i%4===0&&t<.98)color.lerp(new T.Color('#387342'),.68*glass);
     if(i===2&&j===13)color.lerp(new T.Color('#ffffff'),.96)
    }
    if(style){
     const margin=Math.abs(u)>.83,front=v>0;
     const accent=style==='spot'||style==='freckle'?(i*7+j*13)%17<3:style==='paint'?margin||Math.abs(u)<.1&&t>.3:style==='zebra'?j%3===0:style==='band'?j%3===0&&!front:style==='ridge'?j%2===0:style==='rabbit'?t>.55&&margin&&j%3===0:blunt?t>.86||style==='net'&&i%4===0:style==='rim'||style==='wave'?margin||t>.96:style==='facet'?j===10||i%4===0:t>(style==='bean'||style==='club'||style==='flame'||style==='flap'?.72:.9);
     color.lerp(accent?tip:base,g?.tier?.65:.94);
     color.multiplyScalar(.68+.32*t);
     if(blunt&&t>.87&&i%5===0)color.multiplyScalar(.52);
    }
    if(tint>0&&tint<30)leafSectors(color,tint,u,t,i);
    else if(tint===30){
     const pale=sp===8?'#9eb9a7':sp===17?'#96c6b5':'#9cc84a';
     color.lerp(new T.Color(pale),.34);
     if(t>.85||Math.abs(u)>.92&&t>.43)color.lerp(new T.Color(sp===8?'#eab7af':'#ce4055'),t>.93?.96:.41)
    }
    color.multiplyScalar(.81+.22*v+.065*Math.sin(theta*2));
    cols.push(color.r,color.g,color.b);
    if(j){
     const a=(j-1)*sides+i,b=(j-1)*sides+(i+1)%sides;
     idx.push(a,a+sides,b,b,a+sides,b+sides);
    }
   }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.setAttribute('color',new T.Float32BufferAttribute(cols,3));geom.setIndex(idx);geom.computeVertexNormals();
  if(windowLeaf)geom.userData.fenestra={sides,rows:16};
  if(!blunt&&style!=='facet')geom.userData.lamina={steps,sides};return geom;
 });
}
// Reuse the original species' blade sections. Losing volume changes the silhouette
// and the folded margins even in greyscale. This is visual storytelling, not diagnosis.
function witheredBlade(live,id,look,stage='dry',resting=false){
 const dry=stage!=='fading',tone=((id*13+look)%11+11)%11;
 return cached(['wilt',live.id,tone,dry,resting].join(':'),()=>{
  const old=live.attributes.position,total=old.count;
  const sides=live.userData.pane?.sides||live.userData.lamina?.sides||(total===31*24?24:total===19*16?16:total===17*24?24:12);
  const rows=Math.round(total/sides)-1,twist=(tone-5)/5,phase=tone*1.771;
  const position=[],color=[],indices=[];
  const umber=new T.Color(dry?'#66341f':'#ba732f'),straw=new T.Color(dry?'#d68444':'#f2ce7d'),light=new T.Color(dry?'#f6c083':'#ffe199');
  const steps=48,n=24;
  for(let j=0;j<=steps;j++){
   const t=j/steps,u=t*rows,near=Math.min(rows-1,u|0),mix=u-near;
   const sample=(a,k)=>a.call(old,near*sides+k)*(1-mix)+a.call(old,(near+1)*sides+k)*mix;
   const right=sample(old.getX,sides/4),left=sample(old.getX,sides*3/4),ext=(right-left)/2;
   const mid=(sample(old.getY,0)+sample(old.getY,sides/2))*.5;
   const flesh=Math.abs(sample(old.getY,0)-sample(old.getY,sides/2))*.5;
   const end=sample(old.getZ,0),r=Math.sin(t*Math.PI);
   const pull=Math.sin(19*t+phase)*.023+Math.sin(46*t+1.42*phase)*.009;
   const bow=twist*(.061*r+.037*t*t)+.016*Math.sin(t*11+phase)*r;
   for(let i=0;i<n;i++){
    const a=i*TAU/n,b=Math.sin(a),side=Math.cos(a),m=Math.abs(b);
    const rib=Math.cos(3.47*Math.PI*b+.31*Math.sin(15*t+phase));
    const wave=.78*Math.sin(22*t+b*3+phase)+.51*Math.cos(38*t-b*1.4+phase*.7);
    const curl=(.87+.21*Math.sin(11*t+phase)+.17*b*twist);
    const fold=Math.min(ext,.276)*(.28*m**2.4*curl+.041*rib+.054*wave*m**2+.105*twist*b*Math.cos(9*t+phase));
    const taper=dry?.612-.134*m**3+.046*wave-.062*Math.pow(t,3):.89-.073*m**2+.017*wave;
    const x=ext*b*taper+bow*(dry?1:.37)+(right+left)*.34;
    const thin=(dry?.0095:Math.max(.012,flesh*.45))*(.18+.82*r);
    const base=dry?(resting?.024+.031*r+.092*t**5:-.115*t*t+.144*t**7):mid*.72-.05*t*t;
    const y=base+thin*side+(dry?1:.42)*fold+pull*r*(dry?.51:.21);
    const z=end*(dry?.791-.065*t**4:.952)+ext*m*.038*wave;
    position.push(x,y,z);
    const c=straw.clone().lerp(umber,Math.min(1,.11+.29*(1-r)+.41*m**3+.18*(1-rib)+.031*wave));
    c.lerp(light,m<.04?.74:Math.max(0,rib*.28+side*.088+.055*wave));
    c.multiplyScalar(.9+.09*side+.079*Math.cos(11*t+phase));color.push(c.r,c.g,c.b);
    if(j){const h=(j-1)*n+i,k=(j-1)*n+(i+1)%n;indices.push(h,h+n,k,k,h+n,k+n)}
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo
 })
}
function paddleGeo(blush=0,tone=0){
 return cached('paddle:'+Math.round(blush*20)+':'+tone,()=>{
  const points=[],cols=[],idx=[],N=24;
  for(let j=0;j<=30;j++)for(let i=0;i<N;i++){
   const t=j/30,u=Math.sin(TAU*i/N),v=Math.cos(TAU*i/N),r=Math.sqrt(Math.sin(Math.PI*t**1.48));
   points.push(.48*u*r,.12*t*t+.075*u*u*r+.065*v*r,t-.024*Math.exp(-100*(1-t)-18*u*u));
   const green=new T.Color('#639879').lerp(new T.Color('#c1d9ba'),.55*t+.09*tone+.12*v);
   const red=Math.max(0,Math.min(1,(t*.86+Math.abs(u)**5*.37+blush*.94-1.03)*2.15))*Math.min(1,blush*3);
   green.lerp(new T.Color('#e64438'),red);cols.push(green.r,green.g,green.b);
   if(j){const a=j*N+i,b=j*N+(i+1)%N;idx.push(a-N,a,b,b,b-N,a-N)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();return g;
 })
}
function lowerBlade(l,info,id){
 if(!info.basalPick)return;
 const key=info.woodTags?info.woodTags.find(row=>row[0]===id)?.[1]:id+6;
 if(key==null||!info.allowed?.includes(key))return;
 l.userData.part=key;l.userData.node=true;
 if(info.selected?.includes(key))l.material=material('#ffaf35');else if(info.target===key)l.material=material('#ffe888')
}
function crown(a,x,y,z,r,kind,young=false,spin=0,gene=null,look=0,age=1,branch=0,plantInfo=null){
 const o=group(a,x,y,z,r);o.rotation.y=spin+(look%360)*.01745;
 const {trait,lean,scale,vertical}=Garden.crownScale(plantInfo||{look,kind},branch,look,age);
 o.rotation.z=lean;o.scale.multiplyScalar(scale);o.scale.y*=vertical;
 const info=plantInfo||{kind,look,size:young?1:4,heads:1};
 const style=Garden.profile(info)?.shape;
 const blades=visibleRanks(info,branch);
 const precision=info.picking==='cut'&&!info.motherSlice&&info.morph!=='crest';
 if(precision)o.userData.precisionStem=true;
 if(Garden.profile(info)?.dual&&info.morph!=='crest'&&!info.motherSlice&&blades.length){
  const h=Math.max(...blades.map(l=>Garden.leafRise(info,l))),foot=info.crownFrom?Garden.cutAxis(info).collar/(Math.cos(lean)*r*scale*vertical):0;
  if(h>foot+.00001)cyl(o,0,(foot+h)/2,0,.044,.075,h-foot+.006,'#8d9b63',24).userData.clay=6
 }
 if(info.morph==='crest'){o.rotation.y=.16+(look%29)*.007;crestRidge(o,info)}
 if(style==='flap'){
  o.rotation.y=spin+(info.flush||0)*Math.PI/2+.32+(look%13)*.029;
  for(const {j,i,id,burn,stage} of blades){
   const dry=stage==='dry',fade=stage==='fading';
   const g=group(o,0,Garden.leafRise(info,{j}),0);g.rotation.y=i*Math.PI+j*Math.PI/2;
   if(precision)g.userData.cutPlate=true;
   const k=(dry?.94:fade?1.02:[1.07,1,.85,.68,.49][j])*(.96+trait(id+8)*.08);
   const l=shape(g,paddleGeo((info.blush||0)*(1-.13*j),look%3),0xffffff,0,0,.02,k);
   l.material=burn?material('#b58656'):finishMat;l.rotation.x=-(.12+j*.266+trait(id)*.09);
   livingBlade(l,info,id,{dry:dry||fade,burn,outer:j<=1});
   if(dry||fade){l.geometry=witheredBlade(l.geometry,id,look,stage);l.rotation.x=dry?.09:.031}
   if(info.motherSlice)lowerBlade(l,info,id);
   else if((info.picking==='watch'||(info.picking==='tidy'?dry:info.picking==='leaf'&&!dry&&!fade))&&(!info.allowed||info.allowed.includes(id))){l.userData.part=info.picking==='watch'?branch*100000000+id:id;
    if(info.selected?.includes(id))l.material=material('#ffaf35');else if(info.target===id)l.material=material('#ffe888')}
  }
  return o
 }
 if(style==='fan')o.rotation.y=.24;
 if(style==='tail'){
  o.rotation.y=-.55;
  stick(o,[0,0,0],[.98,.32,.65],.052,'#558655');
  stick(o,[.98,.32,.65],[1.12,-.63,.78],.05,'#558655')
 }
 if(['bean','club','paw','rabbit'].includes(style))stick(o,[0,0,0],[0,1.07,0],.06,'#69844c');
 let seq=-1;
 for(const blade of blades){
  seq++;const {id,j,i,n,depth:f,stage,burn}=blade,variant=id>=80?id:j*20+i;
  const g=group(o,0,Garden.leafRise(info,blade),0);
  if(precision)g.userData.cutPlate=true;
  g.rotation.y=id>=80?i*2.39996+.4:TAU*i/n+(2.22+.32*trait(2))*j+.12*trait(10+variant);
  const dry=stage==='dry',fade=stage==='fading',newborn=stage==='new';
  const k=(1-f*.62)*(.87+trait(100+variant)*.23)*(1-(1-age)*.17*trait(320+variant))*(dry?.94:fade?.97:newborn?(.54+.115*blade.age)*Math.min(1,blade.age):1);
  const slim=plantInfo?.kind===1&&Garden.thin(plantInfo,id);
  const w=(young?1.25:1)*(.9+trait(9)*.2)*k*(gene?[.84,1,1.18][gene.form]:1);
  const l=shape(g,leafGeo(kind,false,gene,look%24,info.sp,mutationTint(info,id)),0xffffff,0,0,.035,w*(slim&&!dry?.72:1),k*(slim&&!dry?.45:1),k*(slim&&!dry?.86:1));
  l.rotation.x=-.02-f*.95-trait(8)*.16+.12*trait(200+variant)-(kind===2?.32:0)+(dry?.297:fade?.15:0);
  if(kind===2&&info.sp===2){
   // A compact fan of ascending leaves. Keep the helix, phyllotaxis and
   // the same individual offsets used by the simulation for each rosette.
   l.rotation.x-=.031+.105*f;l.scale.z*=.948-.068*f;l.scale.x*=.973
  }
  if(info.morph==='crest')crestBlade(g,l,info,blade,trait);
  if(paneSpecies[info.sp]>=12&&info.morph!=='crest')panePose(l,g,blade,info,blades,seq,trait);
  if(style==='rose')l.rotation.x-=.64;
  if(style==='flame'||style==='serrate'){ 
   g.rotation.y=Math.PI*(blade.rank%2)+Math.floor(blade.rank/2)*1.57;
   g.position.y=seq/Math.max(1,blades.length)*.77;
   l.rotation.x-=.31;
   if(style==='serrate'){l.scale.x*=.54;for(let i=1;i<7;i++)for(let v of [-1,1])gem(l,v*.23,.09,i*.12,.062,.052,.055,'#854634')}
  }
  if(['zebra','ridge','band','hair'].includes(style))l.rotation.x-=.22;
  if(['paw','rabbit','club','bean','tail'].includes(style)){
   const pair=style==='paw'||style==='rabbit';
   g.rotation.y=pair?Math.PI*(blade.rank%2)+Math.floor(blade.rank/2)*1.57:blade.rank*2.4;
   const h=seq/Math.max(1,blades.length-1);
   g.position.y=style==='tail'?-.64+h*.78:h*1.06;
   if(style==='tail'){
    if(h<.43)g.position.set(.98*h/.43,.32*h/.43,.65*h/.43);
    else{const u=(h-.43)/.57;g.position.set(.98+.14*u,.32-.95*u,.65+.13*u)}
    l.scale.multiplyScalar(.82)
   }
   l.rotation.x=style==='tail'?(h<.43?-.6:.69):-.24-h*.33;
   l.scale.multiplyScalar((pair?.84:.63)/Math.max(.47,1-f*.55))
  }
  if(style==='paw'&&!dry){
   for(let side of [-1,1])for(let k=0;k<10;k++)stick(l,[side*.18,.069,.36+.045*k],[side*.215,.098,.38+.045*k],.005,'#fafcea');
   for(let k=-2;k<=2;k++)ball(l,k*.104,.015,.99-.023*k*k,.048,.05,.074,'#a54224')
  }
  if(info.sp===45&&!dry&&!fade){
   const fringe=shape(l,paneFringe((id+look)%7),0xfff8dd,0,0,0);
   if(info.picking==='watch')fringe.userData.part=branch*100000000+id
  }else if(['fuzz','hair','rabbit'].includes(style)&&!dry){
   for(let k=0;k<6;k++)stick(l,[(k%2?1:-1)*.16,.06,.26+.1*k],[(k%2?1:-1)*.24,.14,.34+.1*k],.008,'#fff2d1')
  }
  livingBlade(l,info,id,{dry:dry||fade,burn,outer:f<.67});
  if([38,39].includes(info.sp)&&info.morph!=='crest')panePose(l,g,blade,info,blades,seq,trait);
  if(dry||fade)l.geometry=witheredBlade(l.geometry,id,look,stage);
  else if(slim||newborn)l.material=material(newborn?'#f7ffd9':'#e4bd96');
  if(info.heartScar&&f>.43&&f<.67&&i%4===1&&!dry){l.material=material('#ab916d');l.scale.y*=.68}
  if((info.heartSign||info.exam?.kind==='heart'&&info.exam.phase==='survey')&&f>.51&&!dry){
   l.material=material(i%2?'#a06042':'#70504a');
   l.scale.y*=.31;l.rotation.x+=.37
  }
  if(burn&&!dry){
   const flat=[38,39].includes(info.sp);
   const mark=group(g,0,0,.035);mark.rotation.x=l.rotation.x;
   if(flat){
    mark.position.copy(l.position);mark.rotation.copy(l.rotation);mark.scale.copy(l.scale)
   }
   const y=kind===2?.43:kind===1?.207:.167;
   if(flat){
    const sz=info.sp===38?.048:.093;
    ball(mark,0,.026,1.023,.119,sz,.022,'#8e5432');
    ball(mark,.005,.027,1.033,.083,sz*.79,.022,'#ecc988')
   }else{
    ball(mark,0,y*k,.64*k,.128*k,.044*k,.15*k,'#935b42');
    ball(mark,.005*k,(y+.017)*k,.635*k,.109*k,.04*k,.127*k,'#ffdda1')
   }
  }
  const watching=info.picking==='watch';
  if(info.motherSlice)lowerBlade(l,info,id);
  else if(watching||((info.picking==='tidy'?dry:info.picking==='leaf'&&!dry&&!fade)&&(!info.allowed||info.allowed.includes(id)))){
   l.userData.part=watching?branch*100000000+id:id;
   if(info.selected?.includes(l.userData.part)){
    if(!watching&&!dry)l.material=material('#ffb22e');
    const mark=group(g,0,0,.035);mark.rotation.x=l.rotation.x;
    const size=watching?.049:k*.15;
    if(watching&&[38,39].includes(info.sp)){
     // Follow the selected window itself, including small, fresh inner leaves.
     const centre=new T.Vector3(0,.036,1.03).multiply(l.scale).applyEuler(l.rotation).add(l.position);
     mark.position.copy(centre);mark.rotation.set(0,0,0);
     stick(mark,[0,0,0],[0,.17,0],.009,'#ffdb67');
     ball(mark,0,.17,0,.045,.045,.045,'#fff5a0');ring(mark,0,.17,0,.071,.009,'#ffc139')
    }else if(watching){
     const h=(kind===2?.54:.28)*k+.04;
     stick(mark,[0,h,k*.68],[0,h+.12,k*.68],.009,'#ffdb67');
     ball(mark,0,h+.12,k*.68,size,size,size,'#fff5a0');
     ring(mark,0,h+.12,k*.68,.076,.012,'#ffc139');
    }else{
     ball(mark,0,k*.24,k*.73,size,size*.42,size,'#fffef4');
     stick(mark,[-.08*k,.31*k,.74*k],[0,.31*k,.68*k],k*.023,'#265846');
     stick(mark,[0,.31*k,.68*k],[.08*k,.31*k,.80*k],k*.023,'#265846');
    }
   }else if(info.target===l.userData.part&&!dry)l.material=material('#ffe7aa');
  }
 }
 return o;
}
function roots(a,x,y,z,k){
 const h=group(a,x,y,z,k);
 for(let i=0;i<7;i++){
  const v=group(h);v.rotation.y=i*2.4;
  const t=.4+rand()*.27;
  stick(v,[0,0,0],[.14,-t*.4,.02],.025,'#fff3d7');stick(v,[.14,-t*.4,.02],[.1,-t,0],.017,'#fee5ad');
  stick(v,[.14,-t*.4,.02],[.245,-t*.75,.05],.012,'#fff5da');
 }
}
function specialPlant(parent,p,base,radius){
 const d=Garden.profile(p),s=d.shape;
 if(!Garden.special(p))return false;
 const a=group(parent,0,base,0,radius),green=d.c,accent=d.d;
 const m=p.look%29/29,stem='#6b8842',count=Math.max(2,p.size+1);
 a.rotation.y=(m-.5)*.72;
 const dot=(x,y,z,w,h,l,c)=>ball(a,x,y,z,w,h,l,c);
 const line=(v,w,r,c=stem)=>stick(a,v,w,r,c);
 if(['pearls','hearts','coins'].includes(s)){
  trailingPlant(a,p,radius,s)
 }else if(s==='stones'){
  stonePair(a,p,count)
 }else if(s==='toes'){
  const n=count*2;
  for(let i=0;i<n;i++){
   const t=i*2.4,f=Math.sqrt(i/n)*.74,x=Math.cos(t)*f,z=Math.sin(t)*f;
   const y=.5+.26*Math.sin(t+1.1);
   {
    const b=group(a,x,0,z);b.rotation.y=t;
    const u=0,w=.142;
    ball(b,u,y*.44,0,w,y*.72,.23,green);
    ball(b,u,y*1.03,0,w,.07,.21,accent);

   }
   if(p.rest)dot(x,.15,z,.1,.17,.15,'#94b462')
  }
 }else if(s==='paddle'){
  for(let j=0;j<Math.min(5,count);j++){
   const x=[0,-.38,.36,-.6,.55][j],y=[.29,.8,.85,1.21,1.38][j];
   const pad=dot(x,y,0,.34,.46,.14,j%2?green:accent);
   pad.rotation.z=-x*.83;
   for(let i=-1;i<=1;i++)for(let k=-2;k<=2;k++)for(const v of [-1,1])ball(pad,.51*i,.34*k,v*Math.sqrt(1-.26*i*i-.1156*k*k),.067,.05,.085,'#f0c873')
  }
 }else if(s==='barrel'||s==='finger'){
  const globe=s==='barrel';
  for(let j=0;j<(globe?1:count);j++){
   const t=j*2.4,x=j?.49*Math.cos(t):0,z=j?.49*Math.sin(t):0,w=globe?.7:.24,h=globe?.65:j?.38+.11*Math.cos(t):.68;
   dot(x,h*.78,z,w,h,w,green);
   for(let k=0;k<(globe?16:7);k++){
    const u=k*TAU/(globe?16:7),c=Math.cos(u),v=Math.sin(u);
    if(globe){const rib=dot(x+c*w*.08,h*.78,z+v*w*.08,w,h,.15,k%2?'#689b30':green);rib.rotation.y=-u}
    for(let i=0;i<5;i++){
     const b=i*(globe?.46:.35)-.44,R=w*Math.cos(b)*(globe?1.08:1),y=h*(.78+Math.sin(b)),X=x+c*R,Z=z+v*R;
     for(const sign of [-1,1])line([X,y,Z],[X+c*.09+sign*v*.085,y+.1,Z+v*.09-sign*c*.085],.012,accent)
    }
   }
  }
 }else if(['shrub','jade'].includes(s)){
  for(let j=0;j<4;j++){
   const u=j*2.4,r=j?.58:0;
   const x=r*Math.cos(u),z=r*Math.sin(u),y=j?.87:1.25;
   line([0,0,0],[x,y,z],.057,'#965333');
   for(let k=0;k<6;k++){
    const t=k*1.57,w=s==='jade'?.21:.135;
    dot(x+.18*Math.cos(t),y-k*.095,z+.18*Math.sin(t),w,.07,.23,k%2?green:accent).rotation.y=t
   }
  }
 }else if(s==='tree'){
  for(let j=0;j<(p.size>=5?3:1);j++){
   const x=[0,-.53,.51][j],y=[1,.53,.68][j];
   line([0,0,0],[x,y,0],.055,'#956542');
   if(!j&&p.spentStem){cyl(a,0,y,0,.06,.06,.03,'#bb9465');continue}
   crown(a,x,y,0,j?.42:.78,1,false,j,p.gene,p.look,1,j,p)
  }
 }else{
  const mat=['rice','mini','carpet','mat'].includes(s);
  for(let j=0;j<(mat?count+2:3);j++){
   const t=j*2.4,r=mat?.73*Math.sqrt(j/(count+2)):j?.45:0,x=r*Math.cos(t),z=r*Math.sin(t),y=mat?.05+.09*Math.sin(t):j?.86:1.2;
   if(mat){
    crown(a,x,y,z,.35,1,true,t,p.gene,p.look,1,j,{...p,size:1,juvenile:true,flush:0});
    if(s==='rice'&&j===1){
     for(let i=0;i<5;i++)dot(x+.115*Math.cos(i*1.257),y+.24,z+.115*Math.sin(i*1.257),.102,.061,.14,accent).rotation.y=1.57-i*1.257;
     dot(x,y+.31,z,.06,.043,.06,'#ffb527')
    }
   }else{
    line([x,0,z],[x,y,z],.036);
    for(let i=0;i<9;i++){
     const b=group(a,x,y*i/9,z);b.rotation.y=i*1.57+t;
     const w=s==='buttons'?.167:.234;
     for(const sign of [-1,1]){
      const leaf=gem(b,0,0,.114*sign,w,.086,w,green);leaf.rotation.x=-sign*.32;
      gem(b,0,.064,sign*(w+.075),w*.52,.027,.08,accent)
     }
    }
   }
  }
 }
 specialFinish(a,p);
 return true
}
function cutSurface(parent,y,status,dir){
 const softEnd=status==='soft',fresh=status==='fresh'||status==='watch';
 const color=softEnd?'#4a2920':fresh?'#d9f786':'#ffe5b0';
 cyl(parent,0,y,0,.074,.074,.026,color,24);
 ring(parent,0,y+dir*.013,0,.063,.009,softEnd?'#8c412a':fresh?'#94b041':'#cc9253');
 if(softEnd){
  for(let i=0;i<7;i++)ball(parent,Math.sin(i*1.92)*.04,y+dir*(i%2?.01:.006),Math.cos(i*1.92)*.04,.038,.026,.035,i%2?'#4e302a':'#704329');
  cyl(parent,0,y-dir*.031,0,.073,.073,.06,'#7d5236',20)
 }else{
  ball(parent,0,y+dir*.015,0,.028,.004,.028,fresh?'#a9ce54':'#c78955');
  for(let i=0;i<6;i++)ball(parent,Math.sin(i*1.047)*.046,y+dir*.015,Math.cos(i*1.047)*.046,.005,.005,.005,fresh?'#779450':'#bb8a54')
 }
}
function plant(a,p,macro=false){
 seed=3321*(p.look??p.id)+14;
 const k=p.kind,l=Garden.limits[k],f=p.size/l;
 const scale=.79+p.pot*.15;
 const height=.67*scale;
 if(!p.bareRoots&&Garden.isolateHere(p)&&p.clinicLens==null){
  soft(a,0,.03,0,1.57*scale,.097,1.45*scale,'#62a19c');
  for(const sign of [-1,1]){
   soft(a,0,.083,.679*scale*sign,1.57*scale,.12,.065,'#87c1b9');
   soft(a,.748*scale*sign,.083,0,.067,.12,1.41*scale,'#87c1b9')
  }
 }
 if(!p.bareRoots)clay(a,0,0,0,scale,p.style?[0,1,4,2][p.style]:p.paint,p.wet,p,macro||p.preview);
 if(Garden.weeds(p).length)wildSprigs(a,p,scale,height);
 if(p.shell)ring(a,0,.61*scale,0,.635*scale,.035*scale,'#e3f7f1');
 if(p.mix)for(let i=0;i<26;i++){
  const angle=i*2.4,d=.19+.063*(i%6);
  gem(a,Math.cos(angle)*d*scale,height+.02,Math.sin(angle)*d*scale,.052,.039,.057,p.mix===1?['#f0d6af','#b58563','#efe4db'][i%3]:'#603f2d')
 }
 if(p.style){
  const g=group(a,0,0,0,scale);
  ring(g,0,.23,0,.48,.03,'#fff3cf');
  for(let i=0;i<12;i++){
   const o=group(g);o.rotation.y=i*TAU/12;
   if(p.style===1)ball(o,0,.4,.53,.065,.065,.04,'#fff7df');
   if(p.style===2)for(let j=0;j<5;j++)ball(o,.06*Math.sin(j*TAU/5),.39+.06*Math.cos(j*TAU/5),.535,.045,.046,.046,'#fff4e1');
   if(p.style===3){ball(o,0,.4,.54,.08,.105,.05,i%2?'#ef8144':'#37ae99');ball(o,0,.71,.59,.066,.09,.066,'#ffd775')}
  }
 }
 if(macro&&p.phase==='idle'){
  if(Garden.needsPot(p)){
   for(let i=0;i<5;i++){
    const b=group(a);b.rotation.y=-1+i*.48;
    stick(b,[0,.062,.41*scale],[.07,.057,.56*scale],.021,'#efd5a2');
    stick(b,[.07,.057,.56*scale],[.018,.021,.70*scale],.015,'#e7c798');
   }
  }
  if(p.wet===2){
   const saucer=group(a);saucer.scale.set(scale,1,scale);
   cyl(saucer,0,.026,0,.795,.758,.046,'#614334',96).userData.clay=5;
   cyl(saucer,0,.057,0,.798,.794,.034,'#92573a',96).userData.clay=5;
   cyl(saucer,0,.074,0,.758,.758,.009,'#5b93a0',96).userData.clay=8;
   shape(saucer,cached('water-saucer',()=>new T.TorusGeometry(.776,.029,8,96)),'#c58353',0,.078,0).rotation.x=Math.PI/2;
   shape(saucer,cached('water-bead',()=>new T.TorusGeometry(.786,.0065,6,96)),'#e5c182',0,.1,0).rotation.x=Math.PI/2;
   for(let i=0;i<3;i++)ball(saucer,.245-i*.093,.08,.63-i*.012,.033-i*.006,.0036,.013,'#d1eff3');
  }
 }
 const plantStage=p.stalk?.phase||p.phase;
 const stump=['dry','tray','root','rooted','stump','shoot','choice','divide','splitdry','splittray','splitroot','splitready'].includes(plantStage)&&(Garden.route(p)===0||p.stalk);
 const retained=!stump&&!!p.level&&p.cutNodes!==0&&k===0;
 const cluster=p.heads>1,cuttable=!Garden.flap(p)&&k===0&&p.size>=4&&!cluster;
 const stem=stump?(p.cutHeight??.41):Garden.stemHeight(p);
 const wood=Garden.trunk(p),regrown=!stump&&Garden.regrowth(p);
 const rootedLow=p.sp===61||[55,56,67].includes(p.sp)||paneSpecies[p.sp]!==undefined;
 const base=!cluster&&!stump&&!regrown&&rootedLow?.626*scale+.15*(p.stretch||0):height+wood+(regrown?Garden.stumpHeight(p):0)+(stump?Garden.stumpHeight(p):regrown&&cluster?.052:(k===0||Garden.profile(p).dual)&&!cluster?stem:Garden.sprig(p)?.025:.12+(p.stretch||0)*.15);
 // The live cut line is projected by the studio. Do not re-bake meshes during a drag.
 const collar=p.crownFrom&&!cluster&&!stump?Garden.cutAxis(p).collar:0;
 if(base>.638*scale)cyl(a,0,(base+height)/2,0,.06,.07,Math.max(.018,base-height+.02),Garden.sprig(p)?.form==='jade'?'#946951':'#82985e',28).userData.clay=6;
 if(p.rot){
  for(let i=0;i<8;i++)ball(a,.22*Math.cos(i),height+.06,.26*Math.sin(i),.17,.16,.14,'#402b32');
  for(let i=0;i<4;i++)ball(a,.16*i-.25,height+.08,.39-.03*i,.11,.085,.125,'#4c3531');
  ring(a,0,.15,0,.55,.034,p.rot===1?'#eb7145':'#94b1ed')
 }
 if(p.guard&&!p.picking&&!p.bloom){
  const guardTop=p.bloom?3.42:2;
  for(const x of [-.76,.76])for(const z of [-.68,.68])stick(a,[x,0,z],[x,guardTop,z],.019,'#578b80');
  for(let i=0;i<7;i++){
   stick(a,[-.76,guardTop,i*.226-.68],[.76,guardTop,i*.226-.68],.012,'#a7cfbd');
   stick(a,[i*.253-.76,guardTop,-.68],[i*.253-.76,guardTop,.68],.012,'#a7cfbd');
  }
 }
 if(p.peck){
  const bird=group(a,.69,height+.31,.27,.9);
  ball(bird,0,0,0,.27,.22,.19,'#80524a');ball(bird,-.14,.17,.04,.18,.18,.17,'#cc8752');
  ball(bird,-.18,.2,.19,.035,.035,.035,'#2c2020');ball(bird,.04,.03,.15,.2,.095,.075,'#e0b888');
  stick(bird,[-.29,.13,.07],[-.42,.07,.07],.046,'#ffc33f');
  stick(bird,[.18,0,0],[.45,.13,0],.07,'#694740')
 }
 if(stump||retained||cuttable){
  for(let i=0;i<6;i++){
   if(p.stemNodes&&!p.stemNodes.some(n=>n[0]===i))continue;
   if((stump||retained)&&(i>=(p.cutNodes??6)||Garden.nodeRatio(i,p)>(p.level??40)/100||p.stripped?.includes(i)))continue;
   const b=group(a,0,height+Garden.nodeRatio(i,p)*(retained&&!p.cutRise?Math.min(p.cutHeight??stem,(base-height)/Math.max(.1,p.level/100)):p.cutRise?p.cutHeight:stem),0);b.rotation.y=2.4*i;
   const leaf=shape(b,leafGeo(k,false,p.gene,p.look%24),0xffffff,0,0,0,.59,.46,.48);leaf.rotation.x=-.15;
   if(p.picking==='cut')b.userData.cutPlate=true;
   livingBlade(leaf,p,Garden.nodeKey+i);
   if(p.picking==='leaf'&&p.basalPick){leaf.userData.part=i;leaf.userData.node=true;if(p.selected?.includes(i))leaf.material=material('#ffaf35');else if(p.target===i)leaf.material=material('#ffe888')}
  }
  if(stump)cutSurface(a,base+.013,Garden.afterCut(p)?.bottom,1);
 }
 if(p.wood){
  const prior=Garden.woodLeaves(p),pick=!!p.basalPick&&!p.showCanopy;
  const allowed=pick?Garden.basal(p):[];
  for(const [id,y] of prior.nodes){
   const b=group(a,0,height+y,0);b.rotation.y=2.4*id;
   const leaf=shape(b,leafGeo(0,false,p.gene,p.look%24),0xffffff,0,0,0,.59,.46,.48);leaf.rotation.x=-.15;
   livingBlade(leaf,p,Garden.nodeKey+id);
   if(pick&&allowed.includes(id)){leaf.userData.part=id;leaf.userData.node=true;if(p.selected?.includes(id))leaf.material=material('#ffaf35');else if(p.target===id)leaf.material=material('#ffe888')}
  }
  for(const layer of prior.layers){
   const q=pick?{...layer.plant,basalPick:true,allowed,selected:p.selected,target:p.target,woodTags:layer.tags}:layer.plant;
   crown(a,0,height+layer.at,0,Garden.crownRadius(q),q.kind,q.size<3,(q.look%33)*2,q.gene,q.look,q.size/Garden.limits[q.kind],0,q)
  }
 }
 const remaining=Garden.lowerCrown(p);
 if(remaining){
  const original=remaining.plant,at=height+wood+p.cutHeight-original.fixedCollar;
  const pick=!!p.basalPick&&!p.showCanopy;
  const q=pick?{...original,basalPick:true,allowed:Garden.basal(p),selected:p.selected,target:p.target}:original;
  crown(a,0,at,0,Garden.crownRadius(q),q.kind,q.size<3,(q.look%33)*2,q.gene,q.look,q.size/Garden.limits[q.kind],0,q)
 }
 if(p.basalPick){
  if(!p.showCanopy)return;
  p={...p,picking:null,selected:[],target:null}
 }
 if(macro&&p.clinicLens==null&&p.exam?.phase==='survey'&&Garden.handClean(p.exam.kind)){
  for(let j=0;j<3;j++)if(!(p.exam.removed&(1<<j))){
   const wax=group(a,-.153+.129*j,base+.017,.24+.075*j);wax.rotation.x=-.72;
   inspectionBug(wax,p.exam.kind,.40)
  }
 }
 const radius=.33+f*(Garden.flap(p)?.89:.59);
 if(!stump&&p.bloom&&Garden.flowering(p)&&(!p.picking||p.picking==='cut')){
  if(['spent','retired'].includes(p.bloom)){
   stick(a,[0,height,0],[0,base+.52,0],.05,'#926647');
   for(let j=0;j<4;j++){const g=group(a,0,base,0);g.rotation.y=j*1.57;ball(g,0,0,.29,.21,.05,.32,'#ae8056')}
   if(p.bloom==='spent')crown(a,.33,height+.09,.32,.37,k,true,0,p.gene,p.look,.2,0,{...p,size:1,blush:0,missing:[]});
   return
  }
  spike(a,p,base,radius)
 }
 if(!stump&&Garden.sprig(p)){
  sprigPlant(a,p,base,radius);return
 }
 if(!stump&&specialPlant(a,p,base,radius))return;
 if(stump&&!['shoot','choice','divide','splitdry','splittray','splitroot','splitready'].includes(plantStage))return;
 if(cluster||stump){
  const spread=stump?(plantStage==='shoot'?.205:.33):.26+.3*f;
  const size=stump?(plantStage==='shoot'?.125:.225):.24+f*.215;
  for(let i=0;i<p.heads;i++){
   const center=i===0&&p.heads!==2,t=TAU*i/(p.heads===2?2:p.heads-1)+.3;
   const x=center?0:Math.cos(t)*spread,z=center?0:Math.sin(t)*spread,y=base+(center?.14:.03)+i%2*.075;
   stick(a,[0,height+.05,0],[x,y,z],.051,'#658659');
   const branch=p.headOrder?.[i]??i;
   crown(a,x,y,z,size*(center?1.18:1),k,stump||f<.42,branch*1.4,p.gene,p.look,f,i,p);
   if(p.picking==='cluster'&&p.selectedHeads?.includes(branch))ring(a,x,y+.05,z,size*.96,.022,'#ffd754');
  }
 }else{
  crown(a,0,base-collar,0,radius,k,p.size<3,(p.look%33)*2,p.gene,p.look,f,0,p);
  if(p.ivory)whitePup(a,p,height);
  if(k===2&&Garden.ready(p)&&p.phase!=='bud')crown(a,p.ivory?-.39:.39,rootedLow?.628*scale:height+.05,.32,.25,2,true,0,p.gene,p.look,f,0,{...p,size:1,juvenile:true,flush:0,picking:null});
 }
 if(Garden.giant(p)&&!macro)ring(a,0,.13,0,.51,.036,'#ffcf48');
}

// Distinct, per-species leaf sections. The ring at the top of the fan or
// column folds over to become its window, never a cylinder with an open end.
// A rosette still gets one mesh for each real ranked leaf in the saved plant.
const paneSpecies={38:10,39:11,40:12,42:13,43:14,44:15,41:16,45:16,46:15};
function paneFringe(variant){
 // Short tapering blades of white tissue, placed along the curving leaf edges.
 return cached('bristle/'+variant,()=>{
  const xy=[],tri=[];
  const filament=(x,y,z,dx,dy,dz,r)=>{
   const n=xy.length/3;
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const u=i*TAU/3,t=j*.5,w=r*(1-t+.01);
    xy.push(x+dx*t+Math.cos(u)*w,y+dy*t+.016*Math.sin(t*Math.PI)+Math.sin(u)*w,z+dz*t+.5*w*Math.cos(u));
    if(j){const a=n+(j-1)*3+i,b=n+(j-1)*3+(i+1)%3;tri.push(a,a+3,b,b,a+3,b+3)}
   }
  };
  for(const sign of [-1,1])for(let j=0;j<14;j++){
   const t=.314+.049*j+.006*Math.sin(j+variant);
   const q=Math.max(0,Math.sin(Math.PI*t**.836))**.77;
   const noise=.56+.241*Math.cos(j*2.7+variant*4.3)+.179*Math.sin(j*6+variant);
   const height=.095*t*t+.289*t**3+.083*q;
   filament(sign*.155*q,height,t,sign*(.045+.097*noise)*(1.27-.48*t),.05+.082*noise,.031+.139*t*noise,.0079)
  }
  filament(0,.377,.984,0,.107,.113,.008);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xy,3));g.setIndex(tri);g.computeVertexNormals();return g
 })
}
function paneBlade(sp,g,pattern,colour=0){
 const bristle=sp===45,purple=sp===46;
 const section=paneSpecies[sp],fan=section===10,tube=section===11,flat=fan||tube,boat=section===16;
 const marker='pane/'+[sp,pattern,g?.hue,g?.tier,g?.stripe,colour].join('/');
 return cached(marker,()=>{
  const sides=32,steps=24,pts=[],colors=[],idx=[];
  const [base,face]=({
   10:['#315c42','#84a78c'],11:['#395643','#a2afa0'],
   12:['#537f32','#a0c260'],13:['#2f493f','#708385'],
   14:['#455737','#788960'],15:['#565e42','#968c72'],16:['#63994e','#98c880']
  })[section].map(x=>new T.Color(x));
  if(purple){base.set('#303b37');face.set('#825d70')}
  if(bristle){base.set('#2f604e');face.set('#9ccbaf')}
  const tint=g?new T.Color().setHSL([.46,.77,.97,.08,.57,.25][g.hue],.45,.47):null;
  const twist=((pattern*13)%23-11)/11,wave=(pattern%7-3)/3;
  for(let j=0;j<=steps;j++){
   const t=j/steps,leg=Math.min(j/16,1),faceT=Math.max(0,(j-16)/8);
   for(let i=0;i<sides;i++){
    const a=TAU*i/sides,u=Math.sin(a),v=Math.cos(a),edge=Math.abs(u);
    let x,y,z,top;
    if(flat){
     // A broad two-ranked blade in truncata. The maughanii section is
     // instead almost circular, with a very slightly depressed crown.
     const us=fan?Math.sign(u)*Math.pow(edge,.72):u;
     const vs=fan?Math.sign(v)*Math.pow(Math.abs(v),.81):v;
     const wall=.428+.57*Math.sin(leg*1.56)**.74;
     const lip=(1-.068*leg**14)*Math.max(.0001,1-faceT);
     const radius=wall*lip;
     const grooves=.012*Math.cos(a*(fan?5:7)+wave)+.016*Math.sin(a*3+twist);
     x=(fan?.336:.202)*us*radius*(1+grooves);
     y=(fan?.058:.181)*vs*radius*(1+grooves+(fan?.17*us*us:0))+(fan?.048:.019)*leg*leg;
     z=leg+.013*Math.sin(a*4+wave)*leg**3*lip+.028*faceT-.009*faceT**3;
     z+=(fan?.02*us*us:.014*vs)*leg**3*lip;
     top=Math.min(1,faceT*13);
    }else{
     const span=purple?.328:bristle?.161:({12:.291,13:.352,14:.278,15:.324,16:.246})[section];
     const pivot=purple?.427:({12:.525,13:.489,14:.51,15:.505,16:.64})[section];
     const toe=Math.max(0,(t-pivot)/(1-pivot));
     const bulb=.47+.53*Math.sin(1.566*Math.min(t/pivot,1))**.82;
     const tip=bristle?Math.max(.0001,Math.sin(Math.PI*t**.836))**.77:boat?Math.max(.0001,Math.sin(Math.PI*t**1.24))**.61:Math.max(.0001,1-toe**1.29)**.89;
     const width=boat?tip:bulb*tip;
     const dorsal=bristle?.093:boat?.158:.197;
     const arch=bristle?.095*t*t+.289*t**3:boat?.16*t*t:.20*Math.sin(Math.min(1,t/pivot)*1.57)-toe*(section===14?.30:section===13?.14:.198);
     const faceV=v>0&&!boat?Math.pow(v,.25):v;
     const thickness=dorsal*width*(boat?.88:.85+.15*t);
     const apex=boat?.119*edge*edge*width:.031*edge*edge*width;
     x=span*width*u+.012*wave*Math.sin(3*t);
     y=arch+faceV*thickness+apex+.012*u*twist*width;
     if(v>0&&!boat)y+=.106*toe*(1-toe);
     z=t+.018*twist*u*width;
     top=(boat?.68+.32*v:Math.max(0,v)**.13)*T.MathUtils.smoothstep(t,pivot-.04,pivot+.069);
    }
    pts.push(x,y,z);
    const hue=base.clone().lerp(face,top).multiplyScalar((.53+.51*Math.min(1,t*1.63))*(.975+wave*.055));
    if(tint)hue.lerp(tint,.44);
    if(g&&g.tier>0&&Math.abs(u-(g.stripe-4)*.125)<.125)hue.lerp(new T.Color('#fff1bc'),.69);
    if(colour)leafSectors(hue,colour,u,t,i);
    colors.push(hue.r,hue.g,hue.b);
    if(j){
     const a=(j-1)*sides+i,b=(j-1)*sides+(i+1)%sides;
     idx.push(a,a+sides,b,b,a+sides,b+sides)
    }
   }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(idx);geom.computeVertexNormals();
  geom.userData.pane={sides,steps,section};return geom
 })
}
// The common simulation has a high-resolution sequence of growth positions.
 // In the two offset-only window species the larger blades cover 3 or 2
 // consecutive positions. Work against fixed ranks, never live array indices.
 // Visible leaves keep their real IDs and injury or cleanup targets are retained.
 function visibleRanks(p,branch=0){
  const all=Garden.rankLeaves(p,branch,p.growing||0);
  if(p.morph==='crest'||![38,39].includes(p.sp))return all;
  const span=p.sp===38?3:2;
  const main=all.filter(l=>l.rank%span===0||l.burn||l.stage==='dry'||l.stage==='fading');
  return main.length?main:all
 }
function panePose(leaf,group,blade,info,list,ordinal,trait){
 const sp=info.sp,depth=blade.depth,id=blade.id;
 const dry=blade.stage==='dry'||blade.stage==='fading';
 if(sp===38){
  // Leaf bases stack in two opposite ranks, not two detached fences.
  const side=blade.rank%2?1:-1;
  const rank=list.filter(l=>l.rank%2===blade.rank%2),pairs=rank.length,step=rank.indexOf(blade);
  const f=1-(step+.48)/pairs;
  const span=Math.min(.617,pairs*.151),end=f*span;
  const dy=(.371+.101*Math.cos(f*Math.PI*.66)+.081*(trait(id+63)-.5))*(dry?.65:1);
  const dx=end*.68,thick=.964*(span/pairs)/.116;
  const length=blade.stage==='new'?Math.min(1,.44+blade.age*.26):1;
  group.position.set(side*end*.32,-.025,(trait(id+97)-.5)*.036);
  group.rotation.y=side*Math.PI/2+(trait(id+78)-.5)*.042;
  leaf.position.z=.002;
  leaf.rotation.x=-Math.PI/2+Math.atan2(dx+.046*thick,dy);
  leaf.rotation.z*=.3;
  leaf.scale.set((.62+.237*f+.121*trait(id+36))*length,thick*length,(Math.hypot(dx+.046*thick,dy)-.01)*length)
 }else if(sp===39){
  // Separate exposed windows while leaving the base of each column buried.
  const n=list.length,ageRatio=Math.sqrt(Math.max(.013,(n-ordinal-.49)/n));
  const r=.531*ageRatio;
  group.rotation.y=2.399963*blade.rank*.5+.52*trait(2);
  const depthRadius=Math.min(.174,.486/Math.sqrt(n))*(.81+.24*ageRatio);
  const width=depthRadius*1.047;
  const scale=(blade.stage==='new'?Math.min(1,.45+blade.age*.26):1)*(dry?.69:1);
  const offset=r*.73,delta=r-offset+.019*depthRadius/.181;
  const high=.34+.077*depth+.069*trait(id+98);
  group.position.set(offset*Math.sin(group.rotation.y),-.035,offset*Math.cos(group.rotation.y));
  leaf.position.z=.003;leaf.rotation.x=-Math.PI/2+Math.atan2(delta,high);
  leaf.rotation.z*=.29;
  leaf.scale.set(width/.202*(.968+.059*trait(id+20))*scale,depthRadius/.181*scale,Math.hypot(high,delta)*scale)
 }else{
  group.position.y=-.012+.219*depth;
  leaf.rotation.x=-(sp===41?.37:.203)-depth*(sp===41?.91:.75)-(trait(51+id)-.43)*.077+(dry?.3:0);
  leaf.scale.x*=.85+.12*depth;leaf.scale.z*=.899;
  if(sp===46){group.position.y-=.102*depth;leaf.rotation.x+=.109;leaf.scale.z*=.956}
  if(sp===45){leaf.rotation.x=-.503-.766*depth-.095*trait(id);leaf.scale.z*=1.067;leaf.scale.x*=.918}
 }
}
// A pair of joined leaves with a single fissure and two outward-rounded faces.
// Direction, surface channels and the shape of every head depend on the saved plant.
function stonePair(root,p,count){
 const geometry=cached('lithops-half-r1',()=>{
  const pts=[],col=[],idx=[],sides=42,steps=24;
  for(let j=0;j<=steps;j++){
   const t=Math.min(1,j/15),cap=Math.max(0,(j-15)/9);
   const width=(.53+.47*Math.sin(t*1.59)**.75)*(1-.055*t**9)*Math.max(.0001,1-cap);
   for(let i=0;i<sides;i++){
    const a=i*TAU/sides,u=Math.sin(a),v=Math.cos(a);
    // The inner wall is flatter than the outside of each lobe.
    const side=(u>0?u:Math.max(-.22,u*.34)),w=width*(1+.021*Math.sin(a*4+.41));
    const x=.057+.244*w*side;
    const y=-.074+.346*t+.039*Math.sin(Math.min(1,cap*3.3)*1.57)-.012*cap**2-.026*t**8*width*u*u;
    const z=.275*v*w;
    pts.push(x,y,z);
    const c=new T.Color('#816550').lerp(new T.Color('#be936e'),.42+.56*t);
    if(j>=15)c.lerp(new T.Color('#97634d'),Math.min(.76,cap*5.3));
    const shadow=u<0?(.36+.5*t):1;
    col.push(c.r*shadow,c.g*shadow,c.b*shadow);
    if(j){
     const m=(j-1)*sides+i,n=(j-1)*sides+(i+1)%sides;
     idx.push(m,n,m+sides,n,n+sides,m+sides)
    }
   }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  shape.setAttribute('color',new T.Float32BufferAttribute(col,3));shape.setIndex(idx);shape.computeVertexNormals();
  shape.userData.lithops=true;return shape
 });
 const n=Math.max(1,Math.ceil(count/3));
 for(let j=0;j<n;j++){
  const az=j*TAU/n+.34+(p.look%13)*.062,k=n===1?1.10:n===2?.85:.733;
  const r=n===1?0:n===2?.262:.293;
  const head=group(root,r*Math.sin(az),-.007,r*Math.cos(az),k*(.986+.041*Math.cos(az*3)));
  head.rotation.y=az+.185+Math.sin(j*11+p.look)*.73;
  const row=(sub,len,separation,lift,old)=>{
   for(const sign of [0,1]){
    const pair=group(sub,0,lift,0,len);
    pair.rotation.y=sign*Math.PI;
    const m=shape(pair,geometry,old?'#bd9161':'#fff8ef',separation,0,0);
    m.userData.islands=(p.look%29)*.13+j*1.53+sign*.71;
    m.rotation.z=old?-.43:sign*.018-.016
   }
  };
  if(p.rest){row(head,.87,.072,-.028,true);row(head,.597,0,.104,false)}
  else row(head,1,0,0,false)
 }
}